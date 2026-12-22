import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStorage, formatLocalDate } from './storage.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const DEFAULT_PORT = 3000;
const DEFAULT_HOST = '0.0.0.0';
const DEFAULT_DATA_DIR = path.join(REPO_ROOT, 'data');
const DEFAULT_DIST_DIR = path.join(REPO_ROOT, 'dist');
const MAX_BODY_BYTES = 10 * 1024 * 1024;
const SSE_HEARTBEAT_MS = 20_000;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

const NOT_BUILT_HTML = `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Chill Coffee POS - Chưa build giao diện</title>
  <style>
    body {
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      background: #f8f5f0;
      color: #2b2118;
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 24px;
    }
    .card {
      max-width: 560px;
      background: #fff;
      border: 1px solid #e7dfd3;
      border-radius: 16px;
      padding: 28px;
      box-shadow: 0 8px 24px rgba(43, 33, 24, 0.08);
    }
    h1 { margin: 0 0 12px; font-size: 22px; }
    p { line-height: 1.6; margin: 8px 0; }
    code {
      display: inline-block;
      background: #f3eee6;
      padding: 2px 8px;
      border-radius: 6px;
      font-family: Consolas, Menlo, monospace;
      font-size: 14px;
    }
  </style>
</head>
<body>
  <main class="card">
    <h1>Chưa tìm thấy bản build giao diện (dist/index.html)</h1>
    <p>Server LAN đã chạy, nhưng ứng dụng chưa được build.</p>
    <p>Vui lòng chạy một trong hai lệnh sau rồi tải lại trang:</p>
    <p>1. <code>npm run build</code></p>
    <p>2. <code>scripts\\windows\\cai-dat-lan-dau.bat</code> (Windows 10)</p>
  </main>
</body>
</html>
`;

function getIpv4Priority(ip) {
  if (ip.startsWith('192.168.')) return 0;
  if (ip.startsWith('10.')) return 1;
  if (ip.startsWith('172.')) {
    const secondOctet = Number(ip.split('.')[1]);
    if (secondOctet >= 16 && secondOctet <= 31) return 2;
  }
  return 3;
}

export function getLanUrls(port) {
  const interfaces = os.networkInterfaces();
  const addresses = new Set();

  for (const entries of Object.values(interfaces)) {
    if (!Array.isArray(entries)) continue;
    for (const info of entries) {
      if (!info) continue;
      const isIpv4 = info.family === 'IPv4' || info.family === 4;
      if (!isIpv4 || info.internal) continue;
      if (typeof info.address !== 'string') continue;
      if (info.address.startsWith('169.254.')) continue;
      addresses.add(info.address);
    }
  }

  return Array.from(addresses)
    .sort((a, b) => {
      const priorityDiff = getIpv4Priority(a) - getIpv4Priority(b);
      if (priorityDiff !== 0) return priorityDiff;
      return a.localeCompare(b, 'en', { numeric: true });
    })
    .map((ip) => `http://${ip}:${port}`);
}

function openBrowser(url) {
  let command;
  let args;

  if (process.platform === 'win32') {
    command = 'cmd';
    args = ['/c', 'start', '', url];
  } else if (process.platform === 'darwin') {
    command = 'open';
    args = [url];
  } else {
    command = 'xdg-open';
    args = [url];
  }

  try {
    const child = spawn(command, args, {
      detached: true,
      stdio: 'ignore',
    });
    child.on('error', () => {
      // Ignore browser launch errors so the server keeps running.
    });
    child.unref();
  } catch {
    // Ignore browser launch errors.
  }
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
    ...extraHeaders,
  });
  res.end(body);
}

function sendText(res, statusCode, text, contentType = 'text/plain; charset=utf-8', extraHeaders = {}, isHead = false) {
  const body = Buffer.from(text, 'utf8');
  res.writeHead(statusCode, {
    'Content-Type': contentType,
    'Content-Length': body.length,
    ...extraHeaders,
  });
  if (isHead) {
    res.end();
  } else {
    res.end(body);
  }
}

function readBodyWithLimit(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    let settled = false;

    const fail = (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    req.on('data', (chunk) => {
      if (settled) return;
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        const err = new Error('Payload too large');
        err.code = 'PAYLOAD_TOO_LARGE';
        fail(err);
        req.resume();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      resolve(Buffer.concat(chunks).toString('utf8'));
    });

    req.on('error', (err) => {
      fail(err);
    });
  });
}

function formatSseEvent(eventName, data) {
  return `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
}

function getCacheControlForFile(relPosixPath) {
  const lower = relPosixPath.toLowerCase();
  if (lower === 'index.html' || lower === 'manifest.webmanifest') {
    return 'no-cache';
  }
  if (lower.startsWith('assets/')) {
    return 'public, max-age=31536000, immutable';
  }
  return 'public, max-age=3600';
}

export async function startServer(options = {}) {
  const envPort = process.env.PORT !== undefined && process.env.PORT !== '' ? Number(process.env.PORT) : undefined;
  const requestedPort = options.port ?? envPort ?? DEFAULT_PORT;
  const host = options.host ?? process.env.HOST ?? DEFAULT_HOST;
  const dataDir = path.resolve(options.dataDir ?? process.env.DATA_DIR ?? DEFAULT_DATA_DIR);
  const distDir = path.resolve(options.distDir ?? process.env.DIST_DIR ?? DEFAULT_DIST_DIR);

  const storage = createStorage(dataDir);
  const initialSnapshot = await storage.init();

  const startedAtMs = Date.now();
  let actualPort = requestedPort;
  let latestMeta = {
    version: initialSnapshot.version,
    updatedAt: initialSnapshot.updatedAt,
  };

  /** @type {Set<{ id: string | null, res: http.ServerResponse }>} */
  const sseClients = new Set();

  function safeWriteClient(client, chunk) {
    if (client.res.writableEnded || client.res.destroyed) {
      return false;
    }
    try {
      client.res.write(chunk);
      return true;
    } catch {
      return false;
    }
  }

  function broadcastSse(eventName, data, excludeClientId = null) {
    const packet = formatSseEvent(eventName, data);
    const hasExclude = typeof excludeClientId === 'string' && excludeClientId.length > 0;
    for (const client of Array.from(sseClients)) {
      if (hasExclude && client.id === excludeClientId) {
        continue;
      }
      if (!safeWriteClient(client, packet)) {
        sseClients.delete(client);
      }
    }
  }

  const heartbeatInterval = setInterval(() => {
    for (const client of Array.from(sseClients)) {
      if (!safeWriteClient(client, ': ping\n\n')) {
        sseClients.delete(client);
      }
    }
  }, SSE_HEARTBEAT_MS);

  async function serveFile(res, filePath, relPosixPath, isHead) {
    const data = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const cacheControl = getCacheControlForFile(relPosixPath);

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': cacheControl,
      'Content-Length': data.length,
    });
    if (isHead) {
      res.end();
    } else {
      res.end(data);
    }
  }

  async function serveIndexHtml(res, isHead) {
    const indexPath = path.join(distDir, 'index.html');
    try {
      await serveFile(res, indexPath, 'index.html', isHead);
    } catch (err) {
      if (err && err.code === 'ENOENT') {
        sendText(res, 503, NOT_BUILT_HTML, 'text/html; charset=utf-8', { 'Cache-Control': 'no-store' }, isHead);
        return;
      }
      throw err;
    }
  }

  async function handleStatic(req, res, pathname) {
    const isHead = req.method === 'HEAD';
    if (req.method !== 'GET' && !isHead) {
      sendText(res, 405, 'Method Not Allowed', 'text/plain; charset=utf-8', {}, false);
      return;
    }

    let decodedPath;
    try {
      decodedPath = decodeURIComponent(pathname);
    } catch {
      sendText(res, 400, 'Bad Request', 'text/plain; charset=utf-8', {}, isHead);
      return;
    }

    if (decodedPath.includes('\0')) {
      sendText(res, 400, 'Bad Request', 'text/plain; charset=utf-8', {}, isHead);
      return;
    }

    // Normalize Windows backslashes so traversal checks behave identically on all OSes.
    const slashNormalized = decodedPath.replace(/\\/g, '/');
    const relativePath = slashNormalized.replace(/^\/+/, '');
    const candidatePath = path.resolve(distDir, relativePath);
    const isInsideDist =
      candidatePath === distDir || candidatePath.startsWith(distDir + path.sep);

    if (!isInsideDist) {
      sendText(res, 403, 'Forbidden', 'text/plain; charset=utf-8', {}, isHead);
      return;
    }

    if (candidatePath === distDir) {
      await serveIndexHtml(res, isHead);
      return;
    }

    let stat = null;
    try {
      stat = await fs.stat(candidatePath);
    } catch (err) {
      if (!err || err.code !== 'ENOENT') {
        throw err;
      }
    }

    if (stat && stat.isFile()) {
      const relPosixPath = path.relative(distDir, candidatePath).split(path.sep).join('/');
      await serveFile(res, candidatePath, relPosixPath, isHead);
      return;
    }

    if (stat && stat.isDirectory()) {
      const nestedIndex = path.join(candidatePath, 'index.html');
      try {
        const nestedStat = await fs.stat(nestedIndex);
        if (nestedStat.isFile()) {
          const relPosixPath = path.relative(distDir, nestedIndex).split(path.sep).join('/');
          await serveFile(res, nestedIndex, relPosixPath, isHead);
          return;
        }
      } catch (err) {
        if (!err || err.code !== 'ENOENT') {
          throw err;
        }
      }
    }

    if (path.posix.extname(slashNormalized)) {
      sendText(res, 404, 'Not Found', 'text/plain; charset=utf-8', {}, isHead);
      return;
    }

    await serveIndexHtml(res, isHead);
  }

  async function handleApi(req, res, parsedUrl) {
    const { pathname } = parsedUrl;
    const method = req.method || 'GET';

    if (method === 'GET' && pathname === '/api/health') {
      const snapshot = await storage.getSnapshot();
      latestMeta = { version: snapshot.version, updatedAt: snapshot.updatedAt };
      sendJson(res, 200, {
        ok: true,
        mode: 'lan-server',
        version: snapshot.version,
        updatedAt: snapshot.updatedAt,
        connectedClients: sseClients.size,
        port: actualPort,
        lanUrls: getLanUrls(actualPort),
        dataFile: storage.getStateFilePath(),
        uptimeSeconds: Math.floor((Date.now() - startedAtMs) / 1000),
      });
      return;
    }

    if (method === 'GET' && pathname === '/api/lan-info') {
      const snapshot = await storage.getSnapshot();
      latestMeta = { version: snapshot.version, updatedAt: snapshot.updatedAt };
      sendJson(res, 200, {
        ok: true,
        port: actualPort,
        hostname: os.hostname(),
        localUrl: `http://localhost:${actualPort}`,
        lanUrls: getLanUrls(actualPort),
        connectedClients: sseClients.size,
        version: snapshot.version,
        updatedAt: snapshot.updatedAt,
      });
      return;
    }

    if (method === 'GET' && pathname === '/api/state') {
      const snapshot = await storage.getSnapshot();
      latestMeta = { version: snapshot.version, updatedAt: snapshot.updatedAt };
      sendJson(res, 200, {
        ok: true,
        exists: snapshot.exists,
        version: snapshot.version,
        updatedAt: snapshot.updatedAt,
        state: snapshot.state,
      });
      return;
    }

    if (method === 'PUT' && pathname === '/api/state') {
      let rawBody;
      try {
        rawBody = await readBodyWithLimit(req, MAX_BODY_BYTES);
      } catch (err) {
        if (err && err.code === 'PAYLOAD_TOO_LARGE') {
          sendJson(res, 413, { ok: false, error: 'Payload exceeds 10MB limit' });
          return;
        }
        throw err;
      }

      let body;
      try {
        body = JSON.parse(rawBody);
      } catch {
        sendJson(res, 400, { ok: false, error: 'Invalid JSON body' });
        return;
      }

      if (!isPlainObject(body)) {
        sendJson(res, 400, { ok: false, error: 'Request body must be a JSON object' });
        return;
      }

      const { state, baseVersion, clientId, force } = body;
      if (
        !isPlainObject(state) ||
        !Array.isArray(state.products) ||
        !Array.isArray(state.tables) ||
        !Array.isArray(state.kdsTickets)
      ) {
        sendJson(res, 400, {
          ok: false,
          error: 'state must be an object containing products, tables, and kdsTickets arrays',
        });
        return;
      }

      const normalizedClientId =
        typeof clientId === 'string' && clientId.trim().length > 0 ? clientId.trim() : null;

      let saved;
      try {
        saved = await storage.saveState(state, {
          baseVersion: typeof baseVersion === 'number' ? baseVersion : undefined,
          force: force === true,
        });
      } catch (err) {
        if (err && err.code === 'CONFLICT') {
          const current = err.snapshot;
          sendJson(res, 409, {
            ok: false,
            conflict: true,
            version: current.version,
            updatedAt: current.updatedAt,
            state: current.state,
          });
          return;
        }
        throw err;
      }

      latestMeta = {
        version: saved.version,
        updatedAt: saved.updatedAt,
      };

      broadcastSse(
        'state',
        {
          version: saved.version,
          updatedAt: saved.updatedAt,
          clientId: normalizedClientId,
          state: saved.state,
        },
        normalizedClientId,
      );

      sendJson(res, 200, {
        ok: true,
        version: saved.version,
        updatedAt: saved.updatedAt,
      });
      return;
    }

    if (method === 'GET' && pathname === '/api/events') {
      const rawClientId = parsedUrl.searchParams.get('clientId');
      const clientId = rawClientId && rawClientId.trim().length > 0 ? rawClientId.trim() : null;

      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      if (typeof res.flushHeaders === 'function') {
        res.flushHeaders();
      }

      const client = { id: clientId, res };
      sseClients.add(client);

      safeWriteClient(
        client,
        formatSseEvent('connected', {
          clientId,
          connectedClients: sseClients.size,
          version: latestMeta.version,
          updatedAt: latestMeta.updatedAt,
        }),
      );

      broadcastSse('clients', { connectedClients: sseClients.size });

      let cleanedUp = false;
      const cleanup = () => {
        if (cleanedUp) return;
        cleanedUp = true;
        if (sseClients.delete(client)) {
          broadcastSse('clients', { connectedClients: sseClients.size });
        }
      };

      req.on('close', cleanup);
      res.on('close', cleanup);
      return;
    }

    if (method === 'GET' && pathname === '/api/backups') {
      const backups = await storage.listBackups();
      sendJson(res, 200, { ok: true, backups });
      return;
    }

    if (method === 'POST' && pathname === '/api/backups') {
      const backup = await storage.createManualBackup();
      if (!backup) {
        sendJson(res, 409, { ok: false, error: 'Chưa có dữ liệu để sao lưu' });
        return;
      }
      sendJson(res, 200, { ok: true, backup });
      return;
    }

    if (method === 'GET' && pathname === '/api/backup/download') {
      const snapshot = await storage.getSnapshot();
      const filename = `chill-coffee-backup-${formatLocalDate()}.json`;
      const headers = {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      };

      if (snapshot.exists && snapshot.state) {
        const body = JSON.stringify(
          {
            version: snapshot.version,
            updatedAt: snapshot.updatedAt,
            state: snapshot.state,
          },
          null,
          2,
        );
        res.writeHead(200, { ...headers, 'Content-Length': Buffer.byteLength(body) });
        res.end(body);
        return;
      }

      const backups = await storage.listBackups();
      if (backups.length > 0) {
        const backupPath = path.join(dataDir, 'backups', backups[0].name);
        const raw = await fs.readFile(backupPath, 'utf8');
        res.writeHead(200, { ...headers, 'Content-Length': Buffer.byteLength(raw) });
        res.end(raw);
        return;
      }

      sendJson(res, 404, { ok: false, error: 'Chưa có dữ liệu để sao lưu' });
      return;
    }

    sendJson(res, 404, { ok: false, error: 'API endpoint not found' });
  }

  const server = http.createServer(async (req, res) => {
    try {
      const rawUrl = req.url || '/';
      const parsedUrl = new URL(rawUrl, `http://${req.headers.host || 'localhost'}`);
      const pathname = parsedUrl.pathname;

      if (pathname === '/api' || pathname.startsWith('/api/')) {
        await handleApi(req, res, parsedUrl);
      } else {
        await handleStatic(req, res, pathname);
      }
    } catch (err) {
      if (!res.headersSent) {
        sendJson(res, 500, {
          ok: false,
          error: err instanceof Error ? err.message : 'Internal server error',
        });
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });

  await new Promise((resolve, reject) => {
    const onError = (err) => reject(err);
    server.once('error', onError);
    server.listen(requestedPort, host, () => {
      server.removeListener('error', onError);
      resolve();
    });
  });

  const address = server.address();
  actualPort = typeof address === 'object' && address !== null ? address.port : requestedPort;
  const url = `http://localhost:${actualPort}`;
  const lanUrls = getLanUrls(actualPort);

  let closed = false;
  async function close() {
    if (closed) return;
    closed = true;
    clearInterval(heartbeatInterval);

    for (const client of Array.from(sseClients)) {
      sseClients.delete(client);
      try {
        if (!client.res.writableEnded) {
          client.res.end();
        }
      } catch {
        // Ignore errors during shutdown.
      }
    }

    if (typeof server.closeAllConnections === 'function') {
      server.closeAllConnections();
    }

    await new Promise((resolve, reject) => {
      server.close((err) => {
        if (err && err.code !== 'ERR_SERVER_NOT_RUNNING') {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }

  return {
    server,
    url,
    port: actualPort,
    lanUrls,
    storage,
    close,
  };
}

function isExecutedDirectly() {
  if (!process.argv[1]) return false;
  return path.resolve(process.argv[1]) === path.resolve(__filename);
}

if (isExecutedDirectly()) {
  const shouldOpen = process.argv.includes('--open');

  startServer()
    .then(({ url, lanUrls, storage, close }) => {
      const divider = '============================================================';
      console.log('');
      console.log(divider);
      console.log('  CHILL COFFEE POS - LOCAL LAN SERVER');
      console.log(divider);
      console.log(`  May tinh (PC):     ${url}`);
      if (lanUrls.length > 0) {
        console.log('  Dien thoai (Wi-Fi):');
        for (const lanUrl of lanUrls) {
          console.log(`    -> ${lanUrl}`);
        }
      } else {
        console.log('  Dien thoai (Wi-Fi): Chua tim thay dia chi IP LAN');
      }
      console.log(`  Du lieu luu tai:   ${storage.getStateFilePath()}`);
      console.log(divider);
      console.log('  Nhan Ctrl+C de dung server.');
      console.log('');

      if (shouldOpen) {
        openBrowser(url);
      }

      let shuttingDown = false;
      const handleShutdown = async () => {
        if (shuttingDown) return;
        shuttingDown = true;
        console.log('\nDang dong server Chill Coffee POS...');
        await close();
        process.exit(0);
      };

      process.on('SIGINT', handleShutdown);
      process.on('SIGTERM', handleShutdown);
    })
    .catch((err) => {
      console.error('Khong the khoi dong server:', err);
      process.exit(1);
    });
}
