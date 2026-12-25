# 元点 Ome 小程序

冰箱食材识别与家庭空间管理客户端。

## 开发预览

```bash
npm install
```

打开[微信开发者工具](https://mp.weixin.qq.com/debug/wxadoc/dev/devtools/download.html)，导入整个项目即可预览。

回看页依赖本地视频服务，需要时在 `server` 目录启动：

```bash
cd server
npm install
node index.js
```

`server` 同时接收开门期间的实时 MPEG-TS 流：

```text
PUT /api/live/stream?deviceSn=<SN>&sessionId=<ID>
X-Ome-Device-Secret: <设备和云端共享的 ingest secret>
Content-Type: video/mp2t
```

需要设置环境变量 `LIVE_INGEST_SECRET`；可选 `LIVE_ROOT`（默认
`/opt/yuandianome/live`）和 `LIVE_RETENTION_DAYS`（默认 30）。每次开门会话写一个
`.ts` 及同名 `.json`，到期自动清理；不需要在小程序实时播放。运行
`node tests/test_live_ingest.js` 可回归 HTTP 鉴权、落盘、断线重试和清理逻辑。

## 基础库版本

最低基础库版本 `^2.6.5`
