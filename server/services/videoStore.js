const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const ROOT = path.join(__dirname, '..');
const UPLOAD_DIR = path.join(ROOT, 'uploads');
const META_FILE = path.join(ROOT, 'data', 'videos.json');

function ensureDirs() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  fs.mkdirSync(path.dirname(META_FILE), { recursive: true });
  if (!fs.existsSync(META_FILE)) {
    fs.writeFileSync(META_FILE, '[]', 'utf8');
  }
}

function readMeta() {
  ensureDirs();
  try {
    return JSON.parse(fs.readFileSync(META_FILE, 'utf8'));
  } catch (err) {
    return [];
  }
}

function writeMeta(list) {
  ensureDirs();
  fs.writeFileSync(META_FILE, JSON.stringify(list, null, 2), 'utf8');
}

function extFromMime(mime = '') {
  const map = {
    'video/mp4': '.mp4',
    'video/webm': '.webm',
    'video/quicktime': '.mov',
    'video/x-msvideo': '.avi',
    'video/x-matroska': '.mkv',
    'application/octet-stream': '.bin',
  };
  return map[mime] || '.mp4';
}

function createRecord({ originalName, mimeType, size, filename }) {
  const list = readMeta();
  const record = {
    id: uuidv4(),
    originalName: originalName || filename,
    filename,
    mimeType: mimeType || 'video/mp4',
    size: size || 0,
    createdAt: new Date().toISOString(),
  };
  list.unshift(record);
  writeMeta(list);
  return record;
}

function listVideos() {
  return readMeta();
}

function getVideo(id) {
  return readMeta().find((item) => item.id === id) || null;
}

function getFilePath(record) {
  return path.join(UPLOAD_DIR, record.filename);
}

function removeVideo(id) {
  const list = readMeta();
  const index = list.findIndex((item) => item.id === id);
  if (index < 0) return null;
  const [record] = list.splice(index, 1);
  writeMeta(list);
  const filePath = getFilePath(record);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
  return record;
}

module.exports = {
  UPLOAD_DIR,
  ensureDirs,
  extFromMime,
  createRecord,
  listVideos,
  getVideo,
  getFilePath,
  removeVideo,
};
