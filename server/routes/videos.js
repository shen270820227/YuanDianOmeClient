const fs = require('fs');
const path = require('path');
const express = require('express');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const videoStore = require('../services/videoStore');

const router = express.Router();

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    videoStore.ensureDirs();
    cb(null, videoStore.UPLOAD_DIR);
  },
  filename(_req, file, cb) {
    const ext =
      path.extname(file.originalname) || videoStore.extFromMime(file.mimetype);
    cb(null, `${Date.now()}-${uuidv4()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB
  },
  fileFilter(_req, file, cb) {
    if (
      file.mimetype.startsWith('video/') ||
      file.mimetype === 'application/octet-stream'
    ) {
      cb(null, true);
      return;
    }
    cb(new Error('仅支持上传视频文件'));
  },
});

function toPublicVideo(req, record) {
  const base = `${req.protocol}://${req.get('host')}`;
  return {
    ...record,
    playUrl: `${base}/api/videos/${record.id}/play`,
    pageUrl: `${base}/watch/${record.id}`,
  };
}

function handleUploadedFile(req, res) {
  const uploaded =
    req.file ||
    (req.files && (req.files.video?.[0] || req.files.file?.[0]));
  if (!uploaded) {
    return res.status(400).json({
      code: 400,
      message: '未收到视频文件，请使用字段名 video 或 file',
    });
  }

  const record = videoStore.createRecord({
    originalName: uploaded.originalname,
    mimeType: uploaded.mimetype,
    size: uploaded.size,
    filename: uploaded.filename,
  });

  return res.status(201).json({
    code: 200,
    message: '上传成功',
    data: toPublicVideo(req, record),
  });
}

/** 表单上传：multipart/form-data，字段名 video 或 file */
router.post(
  '/upload',
  upload.fields([
    { name: 'video', maxCount: 1 },
    { name: 'file', maxCount: 1 },
  ]),
  handleUploadedFile,
);

/**
 * 原始视频流上传：
 * PUT /api/videos/stream
 * Content-Type: video/mp4（或其他视频类型）
 * 可选 Header：X-Filename
 * Body：二进制视频流
 */
router.put('/stream', (req, res) => {
  const mimeType = req.headers['content-type'] || 'video/mp4';
  if (!mimeType.startsWith('video/') && mimeType !== 'application/octet-stream') {
    return res.status(400).json({ code: 400, message: 'Content-Type 需为视频类型' });
  }

  videoStore.ensureDirs();
  const originalName =
    req.headers['x-filename'] || `stream-${Date.now()}${videoStore.extFromMime(mimeType)}`;
  const filename = `${Date.now()}-${uuidv4()}${
    path.extname(originalName) || videoStore.extFromMime(mimeType)
  }`;
  const filePath = path.join(videoStore.UPLOAD_DIR, filename);
  const writeStream = fs.createWriteStream(filePath);

  let size = 0;
  req.on('data', (chunk) => {
    size += chunk.length;
  });

  req.pipe(writeStream);

  writeStream.on('finish', () => {
    const record = videoStore.createRecord({
      originalName: decodeURIComponent(originalName),
      mimeType,
      size,
      filename,
    });
    res.status(201).json({
      code: 200,
      message: '视频流接收并存储成功',
      data: toPublicVideo(req, record),
    });
  });

  writeStream.on('error', (err) => {
    res.status(500).json({ code: 500, message: '写入失败', error: err.message });
  });
});

/** 视频列表（回看入口） */
router.get('/', (req, res) => {
  const list = videoStore.listVideos().map((item) => toPublicVideo(req, item));
  res.json({ code: 200, data: list, total: list.length });
});

/** 单条元数据 */
router.get('/:id', (req, res) => {
  const record = videoStore.getVideo(req.params.id);
  if (!record) {
    return res.status(404).json({ code: 404, message: '视频不存在' });
  }
  return res.json({ code: 200, data: toPublicVideo(req, record) });
});

/** 播放/回看（支持 Range，便于拖动进度） */
router.get('/:id/play', (req, res) => {
  const record = videoStore.getVideo(req.params.id);
  if (!record) {
    return res.status(404).json({ code: 404, message: '视频不存在' });
  }

  const filePath = videoStore.getFilePath(record);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ code: 404, message: '视频文件缺失' });
  }

  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;

  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Content-Type', record.mimeType || 'video/mp4');
  res.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(record.originalName)}`);

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    if (Number.isNaN(start) || start >= fileSize || end >= fileSize) {
      res.status(416).setHeader('Content-Range', `bytes */${fileSize}`);
      return res.end();
    }
    const chunkSize = end - start + 1;
    res.status(206);
    res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
    res.setHeader('Content-Length', chunkSize);
    fs.createReadStream(filePath, { start, end }).pipe(res);
    return undefined;
  }

  res.setHeader('Content-Length', fileSize);
  fs.createReadStream(filePath).pipe(res);
  return undefined;
});

router.delete('/:id', (req, res) => {
  const removed = videoStore.removeVideo(req.params.id);
  if (!removed) {
    return res.status(404).json({ code: 404, message: '视频不存在' });
  }
  return res.json({ code: 200, message: '已删除', data: removed });
});

router.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ code: 400, message: err.message });
  }
  if (err) {
    return res.status(400).json({ code: 400, message: err.message || '上传失败' });
  }
  return res.status(500).json({ code: 500, message: '服务器错误' });
});

module.exports = router;
