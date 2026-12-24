// 线上云服务器部署配置（域名 yuandianome.top，需先完成域名解析与 HTTPS 证书签发）。
// 回看视频服务通过 Nginx 的 /video 路径反向代理到云服务器上的 127.0.0.1:3000。
const config = {
  isMock: false,
  baseUrl: 'https://yuandianome.top',
  apiPrefix: '/app-api',
  videoBaseUrl: 'https://yuandianome.top/video',
  tenantId: '1',
};

module.exports = config;
