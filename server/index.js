const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const videoRoutes = require('./routes/videos');
const liveRoutes = require('./routes/live');
const videoStore = require('./services/videoStore');

const PORT = process.env.PORT || 3000;
const app = express();

videoStore.ensureDirs();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/health', (_req, res) => {
  res.json({ code: 200, message: 'ok' });
});

// 关键帧图片（待确认物品抓拍图）
app.get('/api/keyframes/:name', (req, res) => {
  const name = path.basename(req.params.name || '');
  if (!/^[A-Za-z0-9._-]+$/.test(name)) {
    return res.status(400).json({ code: 400, message: '非法文件名' });
  }
  const filePath = path.join(videoStore.UPLOAD_DIR, name);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ code: 404, message: '关键帧不存在' });
  }
  return res.sendFile(filePath);
});

app.use('/api/videos', videoRoutes);
app.use('/api/live', liveRoutes);

/** 简易回看页 */
app.get('/watch/:id', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'watch.html'));
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`视频服务已启动: http://localhost:${PORT}`);
  // eslint-disable-next-line no-console
  console.log(`回看列表: http://localhost:${PORT}/`);
  // eslint-disable-next-line no-console
  console.log(`第三方上传: POST /api/videos/upload 或 PUT /api/videos/stream`);
  // eslint-disable-next-line no-console
  console.log(`开门实时流: PUT /api/live/stream?deviceSn=...&sessionId=... -> ${liveRoutes.LIVE_ROOT}`);
  liveRoutes.startCleanupTimer();
});
