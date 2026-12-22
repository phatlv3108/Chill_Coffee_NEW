import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { startServer } from './index.mjs';
import { createStorage, formatLocalDate } from './storage.mjs';

function makeSampleState(overrides = {}) {
  return {
    products: [{ id: 'p1', name: 'Cà phê sữa đá', price: 29000 }],
    tables: [{ id: 't1', name: 'Bàn 1', status: 'empty' }],
    kdsTickets: [{ id: 'k1', status: 'pending', items: [] }],
    ...overrides,
  };
}

async function createTempWorkspace() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'chill-coffee-server-test-'));
  const dataDir = path.join(root, 'data');
  const distDir = path.join(root, 'dist');
  await fs.mkdir(path.join(distDir, 'assets'), { recursive: true });
  await fs.writeFile(path.join(distDir, 'index.html'), '<!doctype html><html><body>Chill POS</body></html>', 'utf8');
  await fs.writeFile(path.join(distDir, 'manifest.webmanifest'), '{"name":"Chill Coffee"}', 'utf8');
  await fs.writeFile(path.join(distDir, 'assets', 'app-abc123.js'), 'console.log("ok");', 'utf8');
  await fs.writeFile(path.join(root, 'secret.txt'), 'TOP_SECRET_DATA', 'utf8');
  return { root, dataDir, distDir };
}

function rawHttpGet(port, rawPath) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: rawPath,
        method: 'GET',
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          resolve({
            statusCode: res.statusCode ?? 0,
            headers: res.headers,
            body: Buffer.concat(chunks).toString('utf8'),
          });
        });
      },
    );
    req.on('error', reject);
    req.end();
  });
}

function connectSse(url) {
  return new Promise((resolve, reject) => {
    const events = [];
    let buffer = '';
    const waiters = [];

    const flushWaiters = () => {
      for (let i = waiters.length - 1; i >= 0; i -= 1) {
        const waiter = waiters[i];
        const idx = events.findIndex(waiter.predicate);
        if (idx !== -1) {
          waiters.splice(i, 1);
          clearTimeout(waiter.timer);
          waiter.resolve(events[idx]);
        }
      }
    };

    const req = http.get(url, (res) => {
      if (res.statusCode !== 200) {
        reject(new Error(`Unexpected SSE status: ${res.statusCode}`));
        return;
      }
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        buffer += chunk;
        const blocks = buffer.split('\n\n');
        buffer = blocks.pop() || '';
        for (const block of blocks) {
          const lines = block.split('\n');
          let eventName = 'message';
          const dataLines = [];
          for (const line of lines) {
            if (line.startsWith(':')) continue;
            if (line.startsWith('event:')) {
              eventName = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              dataLines.push(line.slice(5).trim());
            }
          }
          if (dataLines.length > 0) {
            const rawData = dataLines.join('\n');
            events.push({
              event: eventName,
              data: JSON.parse(rawData),
            });
            flushWaiters();
          }
        }
      });

      resolve({
        events,
        waitFor(predicate, timeoutMs = 2000) {
          const existing = events.find(predicate);
          if (existing) {
            return Promise.resolve(existing);
          }
          return new Promise((resWait, rejWait) => {
            const timer = setTimeout(() => {
              const idx = waiters.indexOf(entry);
              if (idx !== -1) waiters.splice(idx, 1);
              rejWait(new Error(`Timed out waiting for SSE event. Received: ${JSON.stringify(events)}`));
            }, timeoutMs);
            const entry = { predicate, resolve: resWait, timer };
            waiters.push(entry);
          });
        },
        close() {
          res.destroy();
          req.destroy();
        },
      });
    });

    req.on('error', (err) => {
      if (err.code !== 'ECONNRESET') {
        reject(err);
      }
    });
  });
}

test('health, lan-info, and empty state endpoints', async () => {
  const ws = await createTempWorkspace();
  const srv = await startServer({ port: 0, host: '127.0.0.1', dataDir: ws.dataDir, distDir: ws.distDir });
  try {
    const base = `http://127.0.0.1:${srv.port}`;

    const healthRes = await fetch(`${base}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(health.ok, true);
    assert.equal(health.mode, 'lan-server');
    assert.equal(health.version, 0);
    assert.equal(health.connectedClients, 0);
    assert.equal(health.port, srv.port);
    assert.ok(Array.isArray(health.lanUrls));
    assert.equal(health.dataFile, path.join(ws.dataDir, 'chill-coffee-state.json'));
    assert.equal(typeof health.uptimeSeconds, 'number');

    const lanRes = await fetch(`${base}/api/lan-info`);
    assert.equal(lanRes.status, 200);
    const lan = await lanRes.json();
    assert.equal(lan.ok, true);
    assert.equal(lan.port, srv.port);
    assert.equal(lan.localUrl, `http://localhost:${srv.port}`);
    assert.equal(typeof lan.hostname, 'string');
    assert.ok(Array.isArray(lan.lanUrls));

    const stateRes = await fetch(`${base}/api/state`);
    assert.equal(stateRes.status, 200);
    const state = await stateRes.json();
    assert.deepEqual(state, {
      ok: true,
      exists: false,
      version: 0,
      updatedAt: null,
      state: null,
    });

    const missingApi = await fetch(`${base}/api/does-not-exist`);
    assert.equal(missingApi.status, 404);
    const missingBody = await missingApi.json();
    assert.equal(missingBody.ok, false);
  } finally {
    await srv.close();
    await fs.rm(ws.root, { recursive: true, force: true });
  }
});

test('PUT /api/state validation, persistence, and optimistic locking', async () => {
  const ws = await createTempWorkspace();
  const srv = await startServer({ port: 0, host: '127.0.0.1', dataDir: ws.dataDir, distDir: ws.distDir });
  try {
    const base = `http://127.0.0.1:${srv.port}`;

    // Invalid JSON
    const badJson = await fetch(`${base}/api/state`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid json',
    });
    assert.equal(badJson.status, 400);

    // Missing required arrays
    const badShape = await fetch(`${base}/api/state`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: { products: [], tables: 'not-array', kdsTickets: [] } }),
    });
    assert.equal(badShape.status, 400);

    // Initial save succeeds with version 1
    const firstState = makeSampleState();
    const put1 = await fetch(`${base}/api/state`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: firstState, baseVersion: 0, clientId: 'pc-1' }),
    });
    assert.equal(put1.status, 200);
    const put1Body = await put1.json();
    assert.equal(put1Body.ok, true);
    assert.equal(put1Body.version, 1);
    assert.equal(typeof put1Body.updatedAt, 'string');

    const get1 = await (await fetch(`${base}/api/state`)).json();
    assert.equal(get1.exists, true);
    assert.equal(get1.version, 1);
    assert.deepEqual(get1.state, firstState);

    // Stale baseVersion -> 409 conflict with current state
    const staleState = makeSampleState({ products: [{ id: 'p-stale', name: 'Cũ', price: 1000 }] });
    const conflictRes = await fetch(`${base}/api/state`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: staleState, baseVersion: 0, clientId: 'phone-1' }),
    });
    assert.equal(conflictRes.status, 409);
    const conflictBody = await conflictRes.json();
    assert.equal(conflictBody.ok, false);
    assert.equal(conflictBody.conflict, true);
    assert.equal(conflictBody.version, 1);
    assert.deepEqual(conflictBody.state, firstState);

    // Force overwrite -> 200, version 2
    const forcedState = makeSampleState({ products: [{ id: 'p2', name: 'Trà đào cam sả', price: 39000 }] });
    const forceRes = await fetch(`${base}/api/state`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: forcedState, baseVersion: 0, clientId: 'phone-1', force: true }),
    });
    assert.equal(forceRes.status, 200);
    const forceBody = await forceRes.json();
    assert.equal(forceBody.ok, true);
    assert.equal(forceBody.version, 2);

    const get2 = await (await fetch(`${base}/api/state`)).json();
    assert.equal(get2.version, 2);
    assert.deepEqual(get2.state, forcedState);
  } finally {
    await srv.close();
    await fs.rm(ws.root, { recursive: true, force: true });
  }
});

test('SSE broadcasts state updates without echoing sender and tracks client counts', async () => {
  const ws = await createTempWorkspace();
  const srv = await startServer({ port: 0, host: '127.0.0.1', dataDir: ws.dataDir, distDir: ws.distDir });
  let clientA;
  let clientB;
  try {
    const base = `http://127.0.0.1:${srv.port}`;

    clientA = await connectSse(`${base}/api/events?clientId=pc-A`);
    const connA = await clientA.waitFor((e) => e.event === 'connected');
    assert.equal(connA.data.clientId, 'pc-A');
    assert.equal(connA.data.connectedClients, 1);

    clientB = await connectSse(`${base}/api/events?clientId=phone-B`);
    await clientB.waitFor((e) => e.event === 'connected' && e.data.connectedClients === 2);
    await clientA.waitFor((e) => e.event === 'clients' && e.data.connectedClients === 2);

    const updatedState = makeSampleState({ products: [{ id: 'p-sse', name: 'Bạc xỉu', price: 32000 }] });
    const putRes = await fetch(`${base}/api/state`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: updatedState, baseVersion: 0, clientId: 'pc-A' }),
    });
    assert.equal(putRes.status, 200);

    const stateEventB = await clientB.waitFor((e) => e.event === 'state');
    assert.equal(stateEventB.data.version, 1);
    assert.equal(stateEventB.data.clientId, 'pc-A');
    assert.deepEqual(stateEventB.data.state, updatedState);

    // Give a brief window to confirm sender does not get echoed state event.
    await new Promise((resolve) => setTimeout(resolve, 100));
    const echoedToA = clientA.events.filter((e) => e.event === 'state');
    assert.equal(echoedToA.length, 0);

    clientB.close();
    clientB = null;
    await clientA.waitFor((e) => e.event === 'clients' && e.data.connectedClients === 1);
  } finally {
    if (clientA) clientA.close();
    if (clientB) clientB.close();
    await srv.close();
    await fs.rm(ws.root, { recursive: true, force: true });
  }
});

test('server restart preserves state and version', async () => {
  const ws = await createTempWorkspace();
  const sample = makeSampleState({ tables: [{ id: 't9', name: 'Bàn VIP', status: 'occupied' }] });

  const srv1 = await startServer({ port: 0, host: '127.0.0.1', dataDir: ws.dataDir, distDir: ws.distDir });
  try {
    const putRes = await fetch(`http://127.0.0.1:${srv1.port}/api/state`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: sample }),
    });
    assert.equal(putRes.status, 200);
  } finally {
    await srv1.close();
  }

  const srv2 = await startServer({ port: 0, host: '127.0.0.1', dataDir: ws.dataDir, distDir: ws.distDir });
  try {
    const stateRes = await fetch(`http://127.0.0.1:${srv2.port}/api/state`);
    assert.equal(stateRes.status, 200);
    const body = await stateRes.json();
    assert.equal(body.exists, true);
    assert.equal(body.version, 1);
    assert.deepEqual(body.state, sample);
  } finally {
    await srv2.close();
    await fs.rm(ws.root, { recursive: true, force: true });
  }
});

test('backup APIs create, list, and download backups', async () => {
  const ws = await createTempWorkspace();
  const srv = await startServer({ port: 0, host: '127.0.0.1', dataDir: ws.dataDir, distDir: ws.distDir });
  try {
    const base = `http://127.0.0.1:${srv.port}`;

    // Before any state exists -> 409
    const emptyBackupRes = await fetch(`${base}/api/backups`, { method: 'POST' });
    assert.equal(emptyBackupRes.status, 409);

    const sample = makeSampleState();
    const putRes = await fetch(`${base}/api/state`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: sample }),
    });
    assert.equal(putRes.status, 200);

    const manualRes = await fetch(`${base}/api/backups`, { method: 'POST' });
    assert.equal(manualRes.status, 200);
    const manualBody = await manualRes.json();
    assert.equal(manualBody.ok, true);
    assert.equal(manualBody.backup.type, 'manual');
    assert.match(manualBody.backup.name, /^chill-coffee-manual-\d{4}-\d{2}-\d{2}-\d{6}\.json$/);
    assert.ok(manualBody.backup.sizeBytes > 0);

    const listRes = await fetch(`${base}/api/backups`);
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(listBody.ok, true);
    assert.ok(listBody.backups.some((b) => b.type === 'daily'));
    assert.ok(listBody.backups.some((b) => b.type === 'manual'));

    const downloadRes = await fetch(`${base}/api/backup/download`);
    assert.equal(downloadRes.status, 200);
    assert.match(downloadRes.headers.get('content-type') || '', /application\/json/);
    assert.equal(
      downloadRes.headers.get('content-disposition'),
      `attachment; filename="chill-coffee-backup-${formatLocalDate()}.json"`,
    );
    const downloaded = await downloadRes.json();
    assert.equal(downloaded.version, 1);
    assert.deepEqual(downloaded.state, sample);
  } finally {
    await srv.close();
    await fs.rm(ws.root, { recursive: true, force: true });
  }
});

test('static files, cache headers, SPA fallback, unbuilt 503, and path traversal protection', async () => {
  const ws = await createTempWorkspace();
  const srv = await startServer({ port: 0, host: '127.0.0.1', dataDir: ws.dataDir, distDir: ws.distDir });
  try {
    const indexRes = await rawHttpGet(srv.port, '/');
    assert.equal(indexRes.statusCode, 200);
    assert.equal(indexRes.headers['cache-control'], 'no-cache');
    assert.match(indexRes.body, /Chill POS/);

    const manifestRes = await rawHttpGet(srv.port, '/manifest.webmanifest');
    assert.equal(manifestRes.statusCode, 200);
    assert.equal(manifestRes.headers['cache-control'], 'no-cache');
    assert.match(String(manifestRes.headers['content-type']), /application\/manifest\+json/);

    const assetRes = await rawHttpGet(srv.port, '/assets/app-abc123.js');
    assert.equal(assetRes.statusCode, 200);
    assert.equal(assetRes.headers['cache-control'], 'public, max-age=31536000, immutable');
    assert.match(String(assetRes.headers['content-type']), /javascript/);

    // SPA fallback for extensionless client route
    const spaRes = await rawHttpGet(srv.port, '/orders/123');
    assert.equal(spaRes.statusCode, 200);
    assert.match(spaRes.body, /Chill POS/);

    // Missing static asset with extension returns 404 (not index.html)
    const missingAssetRes = await rawHttpGet(srv.port, '/images/missing.png');
    assert.equal(missingAssetRes.statusCode, 404);

    // Path traversal attempts must not expose files outside dist
    const traversal1 = await rawHttpGet(srv.port, '/../secret.txt');
    assert.ok(traversal1.statusCode === 403 || traversal1.statusCode === 404);
    assert.ok(!traversal1.body.includes('TOP_SECRET_DATA'));

    const traversal2 = await rawHttpGet(srv.port, '/%2e%2e/secret.txt');
    assert.ok(traversal2.statusCode === 403 || traversal2.statusCode === 404);
    assert.ok(!traversal2.body.includes('TOP_SECRET_DATA'));

    const traversal3 = await rawHttpGet(srv.port, '/assets/../../secret.txt');
    assert.ok(traversal3.statusCode === 403 || traversal3.statusCode === 404);
    assert.ok(!traversal3.body.includes('TOP_SECRET_DATA'));
  } finally {
    await srv.close();
  }

  // Unbuilt dist returns 503 Vietnamese guidance page
  const emptyDistDir = path.join(ws.root, 'empty-dist');
  await fs.mkdir(emptyDistDir, { recursive: true });
  const srvUnbuilt = await startServer({ port: 0, host: '127.0.0.1', dataDir: ws.dataDir, distDir: emptyDistDir });
  try {
    const res = await rawHttpGet(srvUnbuilt.port, '/');
    assert.equal(res.statusCode, 503);
    assert.match(res.body, /npm run build/);
    assert.match(res.body, /cai-dat-lan-dau\.bat/);
  } finally {
    await srvUnbuilt.close();
    await fs.rm(ws.root, { recursive: true, force: true });
  }
});

test('storage serializes concurrent saves and prunes daily backups to 30', async () => {
  const ws = await createTempWorkspace();
  try {
    const storage = createStorage(ws.dataDir);
    await storage.init();

    // Pre-create 32 older daily backup files.
    const backupsDir = path.join(ws.dataDir, 'backups');
    for (let i = 1; i <= 32; i += 1) {
      const day = String(i).padStart(2, '0');
      const month = i <= 28 ? '01' : '02';
      const normalizedDay = i <= 28 ? day : String(i - 28).padStart(2, '0');
      await fs.writeFile(path.join(backupsDir, `chill-coffee-2025-${month}-${normalizedDay}.json`), '{}', 'utf8');
    }

    const saves = await Promise.all(
      Array.from({ length: 5 }, (_, idx) => storage.saveState(makeSampleState({ seq: idx }))),
    );
    const versions = saves.map((s) => s.version).sort((a, b) => a - b);
    assert.deepEqual(versions, [1, 2, 3, 4, 5]);

    const backups = await storage.listBackups();
    const dailyBackups = backups.filter((b) => b.type === 'daily');
    assert.equal(dailyBackups.length, 30);
    // Oldest file (2025-01-01) must have been pruned.
    assert.ok(!dailyBackups.some((b) => b.name === 'chill-coffee-2025-01-01.json'));
  } finally {
    await fs.rm(ws.root, { recursive: true, force: true });
  }
});
