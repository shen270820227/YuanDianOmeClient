const api = require('../api/ome');
const sync = require('./sync');
const ome = require('./ome');

const DEFAULT_WECHAT_NICKNAME = '微信用户';
// 微信匿名资料返回的默认灰色头像
const DEFAULT_WECHAT_AVATAR_MARK = 'POgEwh4mIHO4nibH0KlMECNjjGxQUq24ZEaGT4poC6icRiccVGKSyXwibcPq4BWmiaIGuG1icwxaQX6grC9VemZoJ8rg';

function randomNickname() {
  return `用户${Math.floor(100000 + Math.random() * 900000)}`;
}

// 微信已收回 wx.login 获取昵称/头像的能力，后端默认昵称为「微信用户」。
// 登录后自动替换为唯一的随机昵称，用户仍可在「个人信息」中自行修改昵称和头像。
function ensureReadableNickname() {
  const user = ome.loadUser();
  if (String((user && user.name) || '').trim() !== DEFAULT_WECHAT_NICKNAME) {
    return Promise.resolve();
  }
  const nickname = randomNickname();
  return api
    .updateUser({ nickname })
    .then(() => {
      ome.saveUser({ name: nickname });
    })
    .catch(() => {
      // 改名失败不影响登录
    });
}

// 调用微信授权获取用户资料（昵称、头像、性别等）
// 注意：wx.getUserProfile 必须在点击事件处理函数中同步调用，每次都会弹出授权窗口
function requestWechatProfile() {
  return new Promise((resolve) => {
    if (typeof wx.getUserProfile !== 'function') {
      resolve(null);
      return;
    }
    wx.getUserProfile({
      desc: '用于完善会员资料',
      success: (res) => resolve((res && res.userInfo) || null),
      fail: () => resolve(null),
    });
  });
}

function isPlaceholderNickname(name) {
  const value = String(name || '').trim();
  return !value || value === DEFAULT_WECHAT_NICKNAME || /^用户\d{6}$/.test(value);
}

// 把微信授权拿到的昵称、头像、性别同步到后端；用户已自定义的资料不覆盖
function applyWechatProfile(userInfo) {
  if (!userInfo) return Promise.resolve();
  const user = ome.loadUser();
  const payload = {};
  const patch = {};

  const nickname = String(userInfo.nickName || '').trim().slice(0, 30);
  if (nickname && nickname !== DEFAULT_WECHAT_NICKNAME && isPlaceholderNickname(user.name)) {
    payload.nickname = nickname;
    patch.name = nickname;
  }

  const avatar = String(userInfo.avatarUrl || '').trim();
  if (
    /^https?:\/\//i.test(avatar) &&
    avatar.indexOf(DEFAULT_WECHAT_AVATAR_MARK) < 0 &&
    !String(user.image || '').trim()
  ) {
    payload.avatar = avatar;
    patch.image = avatar;
  }

  const sex = Number(userInfo.gender);
  const currentSex = Number(user.gender);
  if ((sex === 1 || sex === 2) && currentSex !== 1 && currentSex !== 2) {
    payload.sex = sex;
    patch.gender = sex;
  }

  if (!Object.keys(payload).length) return Promise.resolve();
  return api
    .updateUser(payload)
    .then(() => {
      ome.saveUser(patch);
    })
    .catch(() => {
      // 资料同步失败不影响登录
    });
}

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

// 微信一键登录（openid）：个人主体小程序也可用，无需手机号授权
// userInfo 为点击登录时通过微信授权获取的用户资料，可为空（用户拒绝授权时）
function loginWithWechat(userInfo) {
  return wechatLoginCode()
    .then((code) => api.wechatLogin(code))
    .then(() => sync.afterLogin())
    .then(() => applyWechatProfile(userInfo))
    .then(() => ensureReadableNickname());
}

// 微信 openid 登录的错误提示
function wechatOpenLoginErrorMessage(err) {
  const message = typeof err === 'string' ? err : (err && (err.errMsg || err.msg)) || '';
  if (!message) return '登录失败，请重试';
  if (message.indexOf('未配置') >= 0 || /appid|appsecret|secret/i.test(message)) {
    return '微信登录暂未配置，请联系管理员';
  }
  if (/request:fail|timeout/i.test(message)) return '网络异常，请稍后重试';
  return message;
}

// 账号登录：手机号 + 短信验证码
function loginWithSms(phone, code) {
  return api.smsLogin(phone, code).then(() => sync.afterLogin());
}

module.exports = {
  wechatOpenLoginErrorMessage,
  requestWechatProfile,
  loginWithWechat,
  loginWithSms,
};
