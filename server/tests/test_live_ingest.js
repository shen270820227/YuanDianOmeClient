const assert = require('assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const serverDir = path.resolve(__dirname, '..');
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'yuandianome-live-'));
const port = 3199;
const secret = 'test-live-secret';

function request(options, bodyChunks) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => resolve({ status: res.statusCode, json: JSON.parse(data || '{}') }));
    });
    req.on('error', reject);
    (bodyChunks || []).forEach((chunk) => req.write(chunk));
    req.end();
  });
}

function waitForHealth(attempts = 50) {
  return new Promise((resolve, reject) => {
    let n = 0;
    const tick = () => {
      http.get(`http://127.0.0.1:${port}/health`, (res) => {
        res.resume();
        if (res.statusCode === 200) return resolve();
        if (++n >= attempts) return reject(new Error('server did not start'));
        setTimeout(tick, 100);
      }).on('error', () => {
        if (++n >= attempts) return reject(new Error('server did not start'));
        setTimeout(tick, 100);
      });
    };
    tick();
  });
}

(async () => {
  const child = spawn(process.execPath, ['index.js'], {
    cwd: serverDir,
    env: { ...process.env, PORT: String(port), LIVE_ROOT: tempRoot, LIVE_INGEST_SECRET: secret, LIVE_RETENTION_DAYS: '30' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let childLog = '';
  child.stdout.on('data', (c) => { childLog += c; });
  child.stderr.on('data', (c) => { childLog += c; });
  try {
    await waitForHealth();
    const base = `http://127.0.0.1:${port}/api/live/stream?deviceSn=be9045c51a6fdca2&sessionId=live-test-session`;
    const headers = { 'Content-Type': 'video/mp2t', 'X-Ome-Device-Secret': secret };

    const ok = await request({ method: 'PUT', host: '127.0.0.1', port, path: `/api/live/stream?deviceSn=be9045c51a6fdca2&sessionId=live-test-session`, headers }, [Buffer.from([0x47, 1, 2]), Buffer.from([3, 4, 5])]);
    assert.strictEqual(ok.status, 201, JSON.stringify(ok));
    assert.strictEqual(ok.json.data.bytes, 6);
    assert.strictEqual(ok.json.data.completed, true);
    const stored = path.join(tempRoot, ok.json.data.file);
    assert.deepStrictEqual(fs.readFileSync(stored), Buffer.from([0x47, 1, 2, 3, 4, 5]));
    assert.strictEqual(JSON.parse(fs.readFileSync(stored.replace(/\.ts$/, '.json'), 'utf8')).sessionId, 'live-test-session');

    const dup = await request({ method: 'PUT', host: '127.0.0.1', port, path: `/api/live/stream?deviceSn=be9045c51a6fdca2&sessionId=live-test-session`, headers }, [Buffer.from('other')]);
    assert.strictEqual(dup.status, 200);
    assert.strictEqual(dup.json.data.bytes, 6);

    const bad = await request({ method: 'PUT', host: '127.0.0.1', port, path: `/api/live/stream?deviceSn=be9045c51a6fdca2&sessionId=x`, headers: { ...headers, 'X-Ome-Device-Secret': 'wrong' } }, [Buffer.from('x')]);
    assert.strictEqual(bad.status, 401);
    const badType = await request({ method: 'PUT', host: '127.0.0.1', port, path: `/api/live/stream?deviceSn=be9045c51a6fdca2&sessionId=x`, headers: { ...headers, 'Content-Type': 'video/mp4' } }, []);
    assert.strictEqual(badType.status, 415);
    const traversal = await request({ method: 'PUT', host: '127.0.0.1', port, path: `/api/live/stream?deviceSn=..%2Fevil&sessionId=x`, headers }, []);
    assert.strictEqual(traversal.status, 400);

    // A dropped connection must release the session lock so a retry can save it.
    const abortSession = 'aborted-test-session';
    await new Promise((resolve) => {
      const aborted = http.request({ method: 'PUT', host: '127.0.0.1', port, path: `/api/live/stream?deviceSn=be9045c51a6fdca2&sessionId=${abortSession}`, headers }, (res) => res.resume());
      aborted.on('error', () => {});
      aborted.write(Buffer.from('partial-before-network-drop'));
      setTimeout(() => { aborted.destroy(); resolve(); }, 80);
    });
    await new Promise((resolve) => setTimeout(resolve, 200));
    assert.strictEqual(fs.existsSync(path.join(path.dirname(stored), `${abortSession}.ts.part`)), false);
    const retry = await request({ method: 'PUT', host: '127.0.0.1', port, path: `/api/live/stream?deviceSn=be9045c51a6fdca2&sessionId=${abortSession}`, headers }, [Buffer.from('complete-retry')]);
    assert.strictEqual(retry.status, 201, JSON.stringify(retry));
    assert.strictEqual(retry.json.data.bytes, 14);

    // retention cleanup: age this file 31 days, invoke the exported cleanup function
    const old = new Date(Date.now() - 31 * 24 * 3600 * 1000);
    fs.utimesSync(stored, old, old);
    const cleanupCode = `const r=require(${JSON.stringify(path.join(serverDir, 'routes', 'live.js'))}); console.log(r.cleanupExpiredLiveFiles());`;
    const cleanup = spawnSync(process.execPath, ['-e', cleanupCode], { env: { ...process.env, LIVE_ROOT: tempRoot, LIVE_INGEST_SECRET: secret, LIVE_RETENTION_DAYS: '30' }, encoding: 'utf8' });
    assert.strictEqual(cleanup.status, 0, cleanup.stderr);
    assert.strictEqual(cleanup.stdout.trim(), '1');
    assert.strictEqual(fs.existsSync(stored), false);
    console.log('live ingest: OK');
  } catch (err) {
    console.error('SERVER LOG:', childLog);
    console.error(err);
    process.exitCode = 1;
  } finally {
    child.kill();
    try { fs.rmSync(tempRoot, { recursive: true, force: true }); } catch (_err) { /* ignore */ }
  }
})();
