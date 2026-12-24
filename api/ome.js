const config = require('../config');
const { request, getToken, setToken, clearToken } = require('../utils/request');

function login(mobile, password) {
  return request({
    url: '/member/auth/login',
    method: 'POST',
    auth: false,
    data: { mobile, password },
  }).then((data) => {
    setToken(data.accessToken, data.refreshToken);
    return data;
  });
}

// 微信小程序登录：wx.login 获取 loginCode，后端换取 openid 后自动登录/注册
// phoneCode 为可选的小程序手机号快速验证 code（button open-type="getPhoneNumber" 获取）
function wechatLogin(loginCode, phoneCode) {
  const data = { loginCode };
  if (phoneCode) data.phoneCode = phoneCode;
  return request({
    url: '/member/auth/weixin-mini-app-login',
    method: 'POST',
    auth: false,
    data,
  }).then((result) => {
    setToken(result.accessToken, result.refreshToken);
    return result;
  });
}

function register(mobile, code) {
  return request({
    url: '/member/auth/register',
    method: 'POST',
    auth: false,
    data: { mobile, code },
  }).then((data) => {
    setToken(data.accessToken, data.refreshToken);
    return data;
  });
}

function smsLogin(mobile, code) {
  return request({
    url: '/member/auth/sms-login',
    method: 'POST',
    auth: false,
    data: { mobile, code },
  }).then((data) => {
    setToken(data.accessToken, data.refreshToken);
    return data;
  });
}

function logout() {
  const token = getToken();
  clearToken();
  if (!token) return Promise.resolve(null);
  return request({
    url: '/member/auth/logout',
    method: 'POST',
    token,
  }).catch(() => null);
}

function getUser() {
  return request({ url: '/member/user/get' });
}

function updateUser(data) {
  return request({ url: '/member/user/update', method: 'PUT', data });
}

function sendSmsCode(mobile, scene) {
  return request({
    url: '/member/auth/send-sms-code',
    method: 'POST',
    data: { mobile, scene },
  });
}

function updateMobile(data) {
  return request({ url: '/member/user/update-mobile', method: 'PUT', data });
}

function uploadAvatar(filePath) {
  return new Promise((resolve, reject) => {
    const token = getToken();
    wx.uploadFile({
      url: `${config.baseUrl}${config.apiPrefix}/member/user/avatar`,
      filePath,
      name: 'file',
      header: {
        'tenant-id': config.tenantId || '1',
        Authorization: token ? `Bearer ${token}` : '',
      },
      success(res) {
        let body = {};
        try {
          body = JSON.parse(res.data || '{}');
        } catch (err) {
          body = {};
        }
        if (res.statusCode >= 200 && res.statusCode < 300 && (body.code === 0 || body.code === 200)) {
          resolve(body.data);
          return;
        }
        reject(body.msg || body.message || `上传失败 ${res.statusCode}`);
      },
      fail(err) {
        reject((err && err.errMsg) || '上传失败');
      },
    });
  });
}

function getAddressList() {
  return request({ url: '/member/address/list' });
}

function createAddress(data) {
  return request({ url: '/member/address/create', method: 'POST', data });
}

function updateAddress(data) {
  return request({ url: '/member/address/update', method: 'PUT', data });
}

function deleteAddress(id) {
  return request({ url: `/member/address/delete?id=${id}`, method: 'DELETE' });
}

function getHomeList() {
  return request({ url: '/ome/home/list' });
}

function createHome(name) {
  return request({ url: '/ome/home/create', method: 'POST', data: { name } });
}

function getDeviceList() {
  return request({ url: '/ome/device/list' });
}

function createDevice(data) {
  return request({ url: '/ome/device/create', method: 'POST', data });
}

function updateDevice(id, data) {
  return request({ url: `/ome/device/update?id=${id}`, method: 'PUT', data });
}

function deleteDevice(id) {
  return request({ url: `/ome/device/delete?id=${id}`, method: 'DELETE' });
}

function getDeviceSetting(deviceId) {
  return request({ url: `/ome/device/setting?deviceId=${deviceId}` });
}

function updateDeviceSetting(data) {
  return request({ url: '/ome/device/setting', method: 'PUT', data });
}

function getDeviceShadow(id) {
  return request({ url: `/ome/devices/${id}/shadow` });
}

function reportInstallCheck(id, data) {
  return request({ url: `/ome/devices/${id}/install-check`, method: 'POST', data });
}

function getUserSetting() {
  return request({ url: '/ome/user/setting' });
}

function updateUserSetting(data) {
  return request({ url: '/ome/user/setting', method: 'PUT', data });
}

function getInventory(homeId, filter) {
  const query = [];
  if (homeId) query.push(`homeId=${homeId}`);
  if (filter) query.push(`filter=${filter}`);
  return request({ url: `/ome/inventory${query.length ? `?${query.join('&')}` : ''}` });
}

function updateInventoryItem(data) {
  return request({ url: '/ome/inventory/items', method: 'PUT', data });
}

function confirmInventoryItem(id, name) {
  return request({ url: '/ome/inventory/items/confirm', method: 'POST', data: { id, name } });
}

function removeInventoryItem(id) {
  return request({ url: `/ome/inventory/items?id=${id}`, method: 'DELETE' });
}

function getClarifications(homeId) {
  return request({ url: `/ome/clarifications${homeId ? `?homeId=${homeId}` : ''}` });
}

function answerClarification(id, answer) {
  return request({
    url: `/ome/clarifications/${id}/answer`,
    method: 'POST',
    data: { answer, channel: 'app' },
  });
}

function getFridgeModels() {
  return request({ url: '/ome/fridge/model/list' });
}

function getMessageList() {
  return request({ url: '/ome/message/list' });
}

function getMessages() {
  return getMessageList();
}

function markMessageRead(id) {
  return request({ url: `/ome/message/read?id=${id}`, method: 'PUT' });
}

function markAllMessagesRead() {
  return request({ url: '/ome/message/read-all', method: 'PUT' });
}

function getOrderList() {
  return request({ url: '/ome/order/list' });
}

function getOrders() {
  return getOrderList();
}

function getOrder(id) {
  return request({ url: `/ome/order/get?id=${id}` });
}

function payOrder(id) {
  return request({ url: `/ome/order/pay?id=${id}`, method: 'PUT' });
}

function cancelOrder(id) {
  return request({ url: `/ome/order/cancel?id=${id}`, method: 'PUT' });
}

function confirmOrder(id) {
  return request({ url: `/ome/order/confirm?id=${id}`, method: 'PUT' });
}

function getCouponList() {
  return request({ url: '/ome/coupon/list' });
}

function getCoupons() {
  return getCouponList();
}

function getReplayList(homeId) {
  return request({ url: `/ome/media/list${homeId ? `?homeId=${homeId}` : ''}` });
}

function getSubscription() {
  return request({ url: '/ome/subscription/current' });
}

function getQuota() {
  return request({ url: '/ome/subscription/quota' });
}

module.exports = {
  login,
  wechatLogin,
  register,
  logout,
  getUser,
  updateUser,
  sendSmsCode,
  smsLogin,
  updateMobile,
  uploadAvatar,
  getAddressList,
  createAddress,
  updateAddress,
  deleteAddress,
  getHomeList,
  createHome,
  getDeviceList,
  createDevice,
  updateDevice,
  deleteDevice,
  getDeviceSetting,
  updateDeviceSetting,
  getDeviceShadow,
  reportInstallCheck,
  getUserSetting,
  updateUserSetting,
  getInventory,
  updateInventoryItem,
  confirmInventoryItem,
  removeInventoryItem,
  getClarifications,
  answerClarification,
  getFridgeModels,
  getMessageList,
  getMessages,
  markMessageRead,
  markAllMessagesRead,
  getOrderList,
  getOrders,
  getOrder,
  payOrder,
  cancelOrder,
  confirmOrder,
  getCouponList,
  getCoupons,
  getReplayList,
  getSubscription,
  getQuota,
};
