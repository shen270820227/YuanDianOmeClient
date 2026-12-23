// 本机与真机预览共用：使用电脑的局域网 IP（当前 WLAN 为 192.168.3.61，手机需与电脑在同一热点/局域网）。
// 如果电脑 IP 变化，同步修改这里；后端回看代理固定访问本机 127.0.0.1:3000，无需随 IP 改动。
const config = {
  isMock: false,
  baseUrl: 'http://192.168.3.61:48080',
  apiPrefix: '/app-api',
  videoBaseUrl: 'http://192.168.3.61:3000',
  tenantId: '1',
};

module.exports = config;
