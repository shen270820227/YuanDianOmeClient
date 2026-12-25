const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const express = require('express');

const router = express.Router();

const LIVE_ROOT = path.resolve(process.env.LIVE_ROOT || '/opt/yuandianome/live');
const RETENTION_DAYS = Number(process.env.LIVE_RETENTION_DAYS || 30);
const SECRET = process.env.LIVE_INGEST_SECRET || '';
const activeUploads = new Set();

function secretMatches(supplied) {
  if (!SECRET) return false;
  const a = crypto.createHash('sha256').update(String(supplied || '')).digest();
  const b = crypto.createHash('sha256').update(SECRET).digest();
  return crypto.timingSafeEqual(a, b);
}

function localDay(date) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function liveFileInfo(deviceSn, sessionId) {
  const allowedSn = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
  const allowedSession = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/;
  if (!allowedSn.test(deviceSn) || !allowedSession.test(sessionId)) return null;
  const dir = path.join(LIVE_ROOT, deviceSn, localDay(new Date()));
  const finalPath = path.join(dir, `${sessionId}.ts`);
  if (!finalPath.startsWith(LIVE_ROOT + path.sep)) return null;
  return { dir, finalPath, partPath: finalPath + '.part', metaPath: finalPath.replace(/\.ts$/, '.json') };
}

function readMetadata(metaPath) {
  try {
    return JSON.parse(fs.readFileSync(metaPath, 'utf8'));
  } catch (_err) {
    return null;
  }
}

function writeJsonAtomic(filePath, value) {
  const tmp = `${filePath}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2));
  fs.renameSync(tmp, filePath);
}

/**
 * 实时流入口（仅开门期间）：PUT /api/live/stream?deviceSn=...&sessionId=...
 * 请求体为持续到达的 MPEG-TS。一次开门对应一个 .ts 切片，连接结束后
 * 落盘为 <LIVE_ROOT>/<deviceSn>/<YYYY-MM-DD>/<sessionId>.ts，并写同名 .json。
 */
router.put('/stream', (req, res) => {
  if (!SECRET) {
    return res.status(503).json({ code: 503, message: 'LIVE_INGEST_SECRET 未配置' });
  }
  if (!secretMatches(req.get('X-Ome-Device-Secret'))) {
    return res.status(401).json({ code: 401, message: '设备密钥无效' });
  }

  const deviceSn = String(req.query.deviceSn || '');
  const sessionId = String(req.query.sessionId || '');
  const info = liveFileInfo(deviceSn, sessionId);
  if (!info) {
    return res.status(400).json({ code: 400, message: 'deviceSn 或 sessionId 非法' });
  }
  const contentType = String(req.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!['video/mp2t', 'video/mpegts', 'video/x-mpegts'].includes(contentType)) {
    return res.status(415).json({ code: 415, message: 'Content-Type 需为 video/mp2t' });
  }
  if (activeUploads.has(info.finalPath)) {
    return res.status(409).json({ code: 409, message: '该开门会话正在接收' });
  }

  // 同一个 session 已经完整保存时按幂等重试处理，不再覆盖已有录像。
  if (fs.existsSync(info.finalPath)) {
    const existing = readMetadata(info.metaPath);
    if (existing && existing.completed === true) {
      return res.json({ code: 200, message: '实时流已存在', data: existing });
    }
    return res.status(409).json({ code: 409, message: '视频已存在但元数据不完整' });
  }

  fs.mkdirSync(info.dir, { recursive: true });
  activeUploads.add(info.finalPath);
  const startedAt = new Date();
  let bytes = 0;
  let aborted = false;
  const writeStream = fs.createWriteStream(info.partPath, { flags: 'w' });

  const fail = (status, message, error) => {
    activeUploads.delete(info.finalPath);
    if (!res.headersSent) {
      res.status(status).json({ code: status, message, error });
    }
  };

  req.on('data', (chunk) => {
    bytes += chunk.length;
  });
  req.on('aborted', () => {
    aborted = true;
    writeStream.destroy(new Error('client aborted'));
    activeUploads.delete(info.finalPath);
    fs.promises.unlink(info.partPath).catch(() => {});
    console.warn(`[live] upload aborted device=${deviceSn} session=${sessionId} bytes=${bytes}`);
  });
  req.on('error', (err) => {
    aborted = true;
    writeStream.destroy(err);
    activeUploads.delete(info.finalPath);
    console.warn(`[live] request error device=${deviceSn} session=${sessionId}: ${err.message}`);
  });
  writeStream.on('error', (err) => {
    if (!aborted) fail(500, '实时流写入失败', err.message);
  });
  writeStream.on('finish', () => {
    if (aborted) return;
    try {
      fs.renameSync(info.partPath, info.finalPath);
      const endedAt = new Date();
      const metadata = {
        code: 200,
        deviceSn,
        sessionId,
        file: path.relative(LIVE_ROOT, info.finalPath).split(path.sep).join('/'),
        bytes,
        contentType,
        startedAt: startedAt.toISOString(),
        endedAt: endedAt.toISOString(),
        durationMs: endedAt.getTime() - startedAt.getTime(),
        completed: true,
      };
      writeJsonAtomic(info.metaPath, metadata);
      activeUploads.delete(info.finalPath);
      console.log(`[live] saved device=${deviceSn} session=${sessionId} bytes=${bytes} durationMs=${metadata.durationMs}`);
      if (!res.headersSent) {
        res.status(201).json({ code: 200, message: '实时流已保存', data: metadata });
      }
    } catch (err) {
      activeUploads.delete(info.finalPath);
      fail(500, '实时流保存失败', err.message);
    }
  });

  req.setTimeout(0);
  req.pipe(writeStream);
});

/** 清理超过保留期的实时流文件（默认 30 天），返回删除的文件数。 */
function cleanupExpiredLiveFiles(nowMs = Date.now()) {
  if (!Number.isFinite(RETENTION_DAYS) || RETENTION_DAYS <= 0) return 0;
  const cutoff = nowMs - RETENTION_DAYS * 24 * 60 * 60 * 1000;
  let removed = 0;
  function walk(dir, depth) {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch (_err) {
      return;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full, depth + 1);
        try {
          if (fs.readdirSync(full).length === 0) fs.rmdirSync(full);
        } catch (_err) {
          // ignore cleanup races
        }
      } else if (entry.isFile()) {
        try {
          if (fs.statSync(full).mtimeMs < cutoff) {
            fs.unlinkSync(full);
            removed += 1;
          }
        } catch (_err) {
          // ignore a file removed by another path
        }
      }
    }
  }
  walk(LIVE_ROOT, 0);
  return removed;
}

let cleanupTimer = null;
function startCleanupTimer() {
  try {
    const removed = cleanupExpiredLiveFiles();
    if (removed) console.log(`[live] 启动清理过期文件 ${removed} 个`);
  } catch (err) {
    console.error(`[live] 启动清理失败: ${err.message}`);
  }
  if (cleanupTimer) return cleanupTimer;
  cleanupTimer = setInterval(() => {
    try {
      const removed = cleanupExpiredLiveFiles();
      if (removed) console.log(`[live] 清理过期文件 ${removed} 个（保留 ${RETENTION_DAYS} 天）`);
    } catch (err) {
      console.error(`[live] 清理过期文件失败: ${err.message}`);
    }
  }, 6 * 60 * 60 * 1000);
  cleanupTimer.unref();
  return cleanupTimer;
}

router.LIVE_ROOT = LIVE_ROOT;
router.RETENTION_DAYS = RETENTION_DAYS;
router.startCleanupTimer = startCleanupTimer;

module.exports = router;
module.exports.cleanupExpiredLiveFiles = cleanupExpiredLiveFiles;
module.exports.startCleanupTimer = startCleanupTimer;
