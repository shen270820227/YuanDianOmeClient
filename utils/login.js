const api = require('../api/ome');
const sync = require('./sync');

function wechatLoginCode() {
  return new Promise((resolve, reject) => {
    wx.login({
      success: (res) => {
        const code = res && res.code;
        if (!code) {
          reject('获取微信登录凭证失败，请重试');
          return;
        }
        resolve(code);
      },
      fail: (err) => {
        reject((err && err.errMsg) || '微信登录失败，请重试');
      },
    });
  });
}

function wechatErrorMessage(err) {
  const message = typeof err === 'string' ? err : (err && (err.errMsg || err.msg)) || '';
  if (!message) return '登录失败，请重试';
  if (message.indexOf('未配置') >= 0 || /appid|appsecret|secret/i.test(message)) {
    return '手机号一键登录暂未配置，请联系管理员';
  }
  if (/获得手机号失败|获得手机信息|phone.?code/i.test(message)) {
    return '手机号授权已失效，请重新点击登录';
  }
  if (/request:fail|timeout/i.test(message)) return '网络异常，请稍后重试';
  return message;
}

// 微信手机号快速验证组件回调失败时的错误提示
function phoneAuthErrorMessage(errMsg) {
  const message = String(errMsg || '');
  if (!message) return '获取手机号失败，请重试';
  if (/deny|cancel/i.test(message)) return '已取消手机号授权';
  if (/privacy/i.test(message)) return '请先同意隐私保护指引';
  if (/no permission|not authorized|unauthorized|permission/i.test(message)) {
    return '当前小程序暂未开通手机号快速验证，请联系管理员';
  }
  if (/timeout|network|system error/i.test(message)) return '网络异常，请稍后重试';
  return '获取手机号失败，请重试';
}

// 手机号一键登录：button open-type="getPhoneNumber" 获取 phoneCode，配合 wx.login 的 loginCode 登录
function loginWithPhone(phoneCode) {
  return wechatLoginCode()
    .then((code) => api.wechatLogin(code, phoneCode))
    .then(() => sync.afterLogin());
}

// 账号登录：手机号 + 短信验证码
function loginWithSms(phone, code) {
  return api.smsLogin(phone, code).then(() => sync.afterLogin());
}

module.exports = {
  wechatErrorMessage,
  phoneAuthErrorMessage,
  loginWithPhone,
  loginWithSms,
};
