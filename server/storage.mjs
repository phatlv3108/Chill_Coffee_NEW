import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_DATA_DIR = path.resolve(__dirname, '..', 'data');

const STATE_FILENAME = 'chill-coffee-state.json';
const MAX_DAILY_BACKUPS = 30;
const RENAME_MAX_RETRIES = 5;
const RENAME_RETRY_DELAY_MS = 50;

const DAILY_BACKUP_RE = /^chill-coffee-(\d{4}-\d{2}-\d{2})\.json$/;

function pad2(value) {
  return String(value).padStart(2, '0');
}

export function formatLocalDate(date = new Date()) {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  return `${year}-${month}-${day}`;
}

export function formatLocalTimestamp(date = new Date()) {
  const datePart = formatLocalDate(date);
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  const seconds = pad2(date.getSeconds());
  return `${datePart}-${hours}${minutes}${seconds}`;
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createTempFilePath(targetPath) {
  const dir = path.dirname(targetPath);
  const base = path.basename(targetPath);
  const rand = crypto.randomBytes(4).toString('hex');
  return path.join(dir, `${base}.tmp.${process.pid}.${Date.now()}.${rand}`);
}

async function safeUnlink(filePath) {
  try {
    await fs.unlink(filePath);
  } catch (err) {
    if (err && err.code !== 'ENOENT') {
      // Ignore cleanup failures so the primary error is preserved.
    }
  }
}

async function writeFileAtomic(targetPath, content) {
  const dir = path.dirname(targetPath);
  await fs.mkdir(dir, { recursive: true });

  const tempPath = createTempFilePath(targetPath);
  try {
    const handle = await fs.open(tempPath, 'w');
    try {
      await handle.writeFile(content, 'utf8');
      await handle.sync().catch(() => {
        // Some filesystems or AV filters do not support fsync cleanly.
      });
    } finally {
      await handle.close();
    }

    let lastError = null;
    for (let attempt = 0; attempt <= RENAME_MAX_RETRIES; attempt += 1) {
      try {
        await fs.rename(tempPath, targetPath);
        return;
      } catch (err) {
        lastError = err;
        const retryable = err && (err.code === 'EPERM' || err.code === 'EBUSY');
        if (!retryable || attempt === RENAME_MAX_RETRIES) {
          throw err;
        }
        await delay(RENAME_RETRY_DELAY_MS);
      }
    }
    throw lastError;
  } catch (err) {
    await safeUnlink(tempPath);
    throw err;
  }
}

function createConflictError(snapshot) {
  const err = new Error('State version conflict');
  err.code = 'CONFLICT';
  err.snapshot = snapshot;
  return err;
}

export function createStorage(dataDir = DEFAULT_DATA_DIR) {
  const resolvedDataDir = path.resolve(dataDir || DEFAULT_DATA_DIR);
  const backupsDir = path.join(resolvedDataDir, 'backups');
  const stateFilePath = path.join(resolvedDataDir, STATE_FILENAME);

  let writeQueue = Promise.resolve();

  function withWriteLock(fn) {
    const run = writeQueue.then(fn, fn);
    writeQueue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  async function ensureDirs() {
    await fs.mkdir(resolvedDataDir, { recursive: true });
    await fs.mkdir(backupsDir, { recursive: true });
  }

  async function readSnapshotFromDisk() {
    let raw;
    try {
      raw = await fs.readFile(stateFilePath, 'utf8');
    } catch (err) {
      if (err && err.code === 'ENOENT') {
        return {
          exists: false,
          version: 0,
          updatedAt: null,
          state: null,
        };
      }
      throw err;
    }

    const parsed = JSON.parse(raw);
    const version =
      typeof parsed?.version === 'number' && Number.isFinite(parsed.version) && parsed.version >= 0
        ? Math.floor(parsed.version)
        : 0;
    const updatedAt = typeof parsed?.updatedAt === 'string' ? parsed.updatedAt : null;
    const state =
      parsed && typeof parsed.state === 'object' && parsed.state !== null && !Array.isArray(parsed.state)
        ? parsed.state
        : null;

    return {
      exists: state !== null,
      version,
      updatedAt,
      state,
    };
  }

  async function pruneDailyBackups() {
    let entries;
    try {
      entries = await fs.readdir(backupsDir);
    } catch (err) {
      if (err && err.code === 'ENOENT') {
        return;
      }
      throw err;
    }

    const dailyFiles = entries
      .filter((name) => DAILY_BACKUP_RE.test(name))
      .sort((a, b) => a.localeCompare(b));

    if (dailyFiles.length <= MAX_DAILY_BACKUPS) {
      return;
    }

    const toDelete = dailyFiles.slice(0, dailyFiles.length - MAX_DAILY_BACKUPS);
    await Promise.all(toDelete.map((name) => safeUnlink(path.join(backupsDir, name))));
  }

  async function init() {
    await ensureDirs();
    return readSnapshotFromDisk();
  }

  async function getSnapshot() {
    return readSnapshotFromDisk();
  }

  async function saveState(nextState, options = {}) {
    const { baseVersion, force = false } = options;

    return withWriteLock(async () => {
      await ensureDirs();
      const current = await readSnapshotFromDisk();

      if (
        !force &&
        current.exists &&
        typeof baseVersion === 'number' &&
        baseVersion !== current.version
      ) {
        throw createConflictError(current);
      }

      const now = new Date();
      const version = current.version + 1;
      const updatedAt = now.toISOString();
      const payload = {
        version,
        updatedAt,
        state: nextState,
      };
      const serialized = JSON.stringify(payload, null, 2);

      await writeFileAtomic(stateFilePath, serialized);

      const dailyBackupPath = path.join(backupsDir, `chill-coffee-${formatLocalDate(now)}.json`);
      await writeFileAtomic(dailyBackupPath, serialized);
      await pruneDailyBackups();

      return payload;
    });
  }

  async function createManualBackup() {
    return withWriteLock(async () => {
      await ensureDirs();
      const current = await readSnapshotFromDisk();
      if (!current.exists || !current.state) {
        return null;
      }

      const now = new Date();
      const fileName = `chill-coffee-manual-${formatLocalTimestamp(now)}.json`;
      const backupPath = path.join(backupsDir, fileName);
      const serialized = JSON.stringify(
        {
          version: current.version,
          updatedAt: current.updatedAt,
          state: current.state,
        },
        null,
        2,
      );

      await writeFileAtomic(backupPath, serialized);
      const stat = await fs.stat(backupPath);

      return {
        name: fileName,
        sizeBytes: stat.size,
        updatedAt: stat.mtime.toISOString(),
        type: 'manual',
      };
    });
  }

  async function listBackups() {
    let entries;
    try {
      entries = await fs.readdir(backupsDir);
    } catch (err) {
      if (err && err.code === 'ENOENT') {
        return [];
      }
      throw err;
    }

    const jsonFiles = entries.filter((name) => name.toLowerCase().endsWith('.json'));
    const results = [];

    for (const name of jsonFiles) {
      const fullPath = path.join(backupsDir, name);
      try {
        const stat = await fs.stat(fullPath);
        if (!stat.isFile()) {
          continue;
        }
        results.push({
          name,
          sizeBytes: stat.size,
          updatedAt: stat.mtime.toISOString(),
          mtimeMs: stat.mtimeMs,
          type: DAILY_BACKUP_RE.test(name) ? 'daily' : 'manual',
        });
      } catch (err) {
        if (!err || err.code !== 'ENOENT') {
          throw err;
        }
      }
    }

    results.sort((a, b) => {
      if (b.mtimeMs !== a.mtimeMs) {
        return b.mtimeMs - a.mtimeMs;
      }
      return b.name.localeCompare(a.name);
    });

    return results.map(({ name, sizeBytes, updatedAt, type }) => ({
      name,
      sizeBytes,
      updatedAt,
      type,
    }));
  }

  function getStateFilePath() {
    return stateFilePath;
  }

  return {
    init,
    getSnapshot,
    saveState,
    createManualBackup,
    listBackups,
    getStateFilePath,
  };
}
