const { request } = require('../utils/request');

function login(mobile, password) {
  return request({ url: '/member/auth/login', method: 'POST', data: { mobile, password }, auth: false });
}

function register(mobile, code) {
  return request({ url: '/member/auth/register', method: 'POST', data: { mobile, code }, auth: false });
}

function smsLogin(mobile, code) {
  return request({ url: '/member/auth/sms-login', method: 'POST', data: { mobile, code }, auth: false });
}

function logout() {
  return request({ url: '/member/auth/logout', method: 'POST' });
}

function getUser() {
  return request({ url: '/member/user/get' });
}

function updateUser(data) {
  return request({ url: '/member/user/update', method: 'PUT', data });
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

function getHomeList() {
  return request({ url: '/ome/home/list' });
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

function getInventory(homeId) {
  const query = homeId ? `?homeId=${homeId}` : '';
  return request({ url: `/ome/inventory${query}` });
}

function updateInventory(data) {
  return request({ url: '/ome/inventory/items', method: 'PUT', data });
}

function confirmInventory(id, name) {
  return request({ url: '/ome/inventory/items/confirm', method: 'POST', data: { id, name } });
}

function removeInventory(id) {
  return request({ url: `/ome/inventory/items?id=${id}`, method: 'DELETE' });
}

function getClarifications(homeId) {
  const query = homeId ? `?homeId=${homeId}` : '';
  return request({ url: `/ome/clarifications${query}` });
}

function answerClarification(id, answer) {
  return request({ url: `/ome/clarifications/${id}/answer`, method: 'POST', data: { answer, channel: 'app' } });
}

function getFridgeModels() {
  return request({ url: '/ome/fridge/model/list' });
}

function getMessages() {
  return request({ url: '/ome/message/list' });
}

function readMessage(id) {
  return request({ url: `/ome/message/read?id=${id}`, method: 'PUT' });
}

function readAllMessages() {
  return request({ url: '/ome/message/read-all', method: 'PUT' });
}

function getOrders() {
  return request({ url: '/ome/order/list' });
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

function getCoupons() {
  return request({ url: '/ome/coupon/list' });
}

function getSubscription() {
  return request({ url: '/ome/subscription/current' });
}

function getQuota() {
  return request({ url: '/ome/subscription/quota' });
}

function getReplayList(homeId) {
  const query = homeId ? `?homeId=${homeId}` : '';
  return request({ url: `/ome/media/list${query}` });
}

module.exports = {
  login,
  register,
  logout,
  getUser,
  updateUser,
  getAddressList,
  createAddress,
  updateAddress,
  getHomeList,
  getDeviceList,
  createDevice,
  updateDevice,
  deleteDevice,
  getDeviceSetting,
  updateDeviceSetting,
  getInventory,
  updateInventory,
  confirmInventory,
  removeInventory,
  getClarifications,
  answerClarification,
  getFridgeModels,
  getMessages,
  readMessage,
  readAllMessages,
  getOrders,
  getOrder,
  payOrder,
  cancelOrder,
  confirmOrder,
  getCoupons,
  getSubscription,
  getQuota,
  getReplayList,
};
