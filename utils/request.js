const config = require('../config');

const TOKEN_KEY = 'ome_access_token';
const REFRESH_KEY = 'ome_refresh_token';

function getToken() {
  try {
    return wx.getStorageSync(TOKEN_KEY) || '';
  } catch (err) {
    return '';
  }
}

function setToken(accessToken, refreshToken) {
  wx.setStorageSync(TOKEN_KEY, accessToken || '');
  wx.setStorageSync(REFRESH_KEY, refreshToken || '');
}

function clearToken() {
  wx.removeStorageSync(TOKEN_KEY);
  wx.removeStorageSync(REFRESH_KEY);
}

const SESSION_DATA_KEYS = [
  'ome_homes_v1',
  'ome_devices_v2',
  'ome_fridge_items_v3',
  'ome_fridge_items_by_home_v1',
  'ome_messages_v2',
  'ome_orders_v2',
  'ome_order_addresses_v2',
  'ome_order_coupons_v2',
  'ome_fridge_models_v1',
  'ome_user_settings_v1',
  'ome_feature_settings_v1',
  'ome_order_notice_v1',
  'ome_callout_pos_v3',
];

function clearSession() {
  clearToken();
  try {
    SESSION_DATA_KEYS.forEach((key) => wx.removeStorageSync(key));
    const user = wx.getStorageSync('ome_user_v2') || {};
    if (user && typeof user === 'object') {
      wx.setStorageSync('ome_user_v2', { ...user, loggedIn: false });
    }
  } catch (err) {
    // ignore
  }
}

function appendToken(url) {
  if (!url) return '';
  const token = getToken();
  if (!token) return url;
  const sep = url.indexOf('?') >= 0 ? '&' : '?';
  return `${url}${sep}token=${encodeURIComponent(token)}`;
}

function request({ url, method = 'GET', data, auth = true, token: explicitToken }) {
  return new Promise((resolve, reject) => {
    const header = {
      'Content-Type': 'application/json',
      'tenant-id': config.tenantId || '1',
    };
    const token = explicitToken !== undefined ? explicitToken : getToken();
    if (auth && token) {
      header.Authorization = `Bearer ${token}`;
    }
    wx.request({
      url: `${config.baseUrl}${config.apiPrefix}${url}`,
      method,
      data,
      header,
      timeout: 15000,
      success(res) {
        const body = res.data || {};
        if (res.statusCode === 401 || body.code === 401) {
          clearSession();
          reject(body.msg || '请先登录');
          return;
        }
        if (res.statusCode >= 200 && res.statusCode < 300 && (body.code === 0 || body.code === 200)) {
          resolve(body.data);
          return;
        }
        reject(body.msg || `请求失败 ${res.statusCode}`);
      },
      fail(err) {
        reject((err && err.errMsg) || '网络异常，请确认后端已启动');
      },
    });
  });
}

module.exports = {
  request,
  getToken,
  setToken,
  clearToken,
  clearSession,
  appendToken,
};
