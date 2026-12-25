// 线上云服务器部署配置（域名 yuandianome.top，需先完成域名解析与 HTTPS 证书签发）。
// 回看视频服务通过 Nginx 的 /video 路径反向代理到云服务器上的 127.0.0.1:3000。
const config = {
  isMock: false,
  baseUrl: 'https://yuandianome.top',
  apiPrefix: '/app-api',
  videoBaseUrl: 'https://yuandianome.top/video',
  tenantId: '1',
  // 设备 AP 配网：硬件首次上电会开启 WiFi 热点，小程序扫描到热点后连上它，
  // 再通过热点内的 HTTP 接口提交家庭 WiFi 的 SSID / 密码。
  provision: {
    // 扫描时用于识别设备热点的 SSID 前缀（匹配时忽略大小写；Ome- 为旧热点兼容）
    apPrefixes: ['YuanDianOme-', 'Ome-'],
    // 设备热点密码；硬件热点为开放热点时留空
    apPassword: '',
    // iOS 不能在小程序内枚举附近热点，用固定设备热点名直接 wx.connectWifi
    defaultBoardSsid: 'YuanDianOme-0001',
    // 设备热点内的配网服务地址与接口路径
    // 请求体：{ ssid, password, sn }，响应：{ code: 0, data: { sn } }
    // 注意：正式版小程序请求非 HTTPS 域名 / IP 受微信域名校验限制，
    // 联调时需在开发者工具勾选“不校验合法域名”，量产建议硬件提供 HTTPS 域名入口。
    deviceBaseUrl: 'http://192.168.4.1',
    provisionPath: '/api/wifi',
    // 连接设备热点 / 连接家庭 WiFi / 请求设备的超时时间（毫秒）
    connectTimeout: 20000,
    requestTimeout: 8000,
    // 设备收到配网信息后，手机切回家庭 WiFi 并等待设备联网的时间（毫秒）
    settleDelay: 1200,
  },
};

module.exports = config;
