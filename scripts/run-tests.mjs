import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const UTILS_DIR = path.join(REPO_ROOT, 'src', 'utils');
const SERVER_TEST_FILE = path.join(REPO_ROOT, 'server', 'server.test.mjs');

async function findUnitTestFiles(dir) {
  let entries;
  try {
    entries = await fs.readdir(dir);
  } catch (err) {
    if (err && err.code === 'ENOENT') {
      return [];
    }
    throw err;
  }

  return entries
    .filter((name) => name.endsWith('.test.ts'))
    .sort((a, b) => a.localeCompare(b))
    .map((name) => path.join(dir, name));
}

async function main() {
  const unitTestFiles = await findUnitTestFiles(UTILS_DIR);
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'chill-coffee-tests-'));

  try {
    const bundledFiles = [];

    for (const entryFile of unitTestFiles) {
      const baseName = path.basename(entryFile, '.ts');
      const outFile = path.join(tmpDir, `${baseName}.mjs`);
      await build({
        entryPoints: [entryFile],
        outfile: outFile,
        bundle: true,
        platform: 'node',
        format: 'esm',
        packages: 'external',
        logLevel: 'silent',
      });
      bundledFiles.push(outFile);
    }

    const testTargets = [...bundledFiles, SERVER_TEST_FILE];
    const result = spawnSync(process.execPath, ['--test', ...testTargets], {
      cwd: REPO_ROOT,
      stdio: 'inherit',
    });

    if (result.error) {
      throw result.error;
    }

    process.exitCode = result.status ?? (result.signal ? 1 : 0);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('Test runner failed:', err);
  process.exit(1);
});
