const path = require('path');
const express = require('express');
const cors = require('cors');
const videoRoutes = require('./routes/videos');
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

app.use('/api/videos', videoRoutes);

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
});
