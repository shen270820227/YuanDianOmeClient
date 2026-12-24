const ome = require('../../utils/ome');
const api = require('../../api/ome');
const sync = require('../../utils/sync');
const login = require('../../utils/login');
const { getToken } = require('../../utils/request');

Page({
  data: {
    statusBarHeight: 20,
    navBarHeight: 44,
    navRightPad: 96,
    loggedIn: false,
    displayName: '',
    phoneText: '',
    image: '',
    showLoginSheet: false,
    agreed: false,
    loading: false,
    phoneMode: false,
    phone: '',
    code: '',
    smsSending: false,
    smsCooldown: 0,
    smsText: '获取验证码',
  },

  onLoad() {
    this.setData(ome.navMetrics());
  },

  onUnload() {
    this.clearSmsTimer();
  },

  clearSmsTimer() {
    if (this.smsTimer) {
      clearInterval(this.smsTimer);
      this.smsTimer = null;
    }
  },

  startSmsCooldown() {
    this.clearSmsTimer();
    let left = 60;
    this.setData({ smsSending: false, smsCooldown: left, smsText: `${left}s 后重新获取` });
    this.smsTimer = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        this.clearSmsTimer();
        this.setData({ smsCooldown: 0, smsText: '重新获取' });
        return;
      }
      this.setData({ smsCooldown: left, smsText: `${left}s 后重新获取` });
    }, 1000);
  },

  refreshUser() {
    const info = ome.loadUser();
    this.setData({
      loggedIn: ome.isLoggedIn(),
      displayName: ome.displayName(info.name),
      phoneText: ome.maskPhone(info.phone),
      image: info.image || '',
    });
  },

  // 登录弹层需要遮挡底部自定义导航栏
  setSheet(visible, extra) {
    const patch = Object.assign({ showLoginSheet: visible }, extra || {});
    this.setData(patch);
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ hidden: visible });
    }
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ value: 'my' });
    }
    const render = () => {
      this.refreshUser();
      // 首次进入“我的”且未登录时，自动弹出底部登录弹层；用户跳过登录后本次会话不再自动弹出
      const app = getApp();
      const g = (app && app.globalData) || {};
      const force = !!g.forceLoginSheet;
      const skipped = !!g.loginPromptSkipped;
      if (app && app.globalData) {
        app.globalData.loginPromptSkipped = false;
        app.globalData.forceLoginSheet = false;
      }
      if (!ome.isLoggedIn() && (force || (!this._autoPrompted && !skipped))) {
        this._autoPrompted = true;
        this.setSheet(true, { phoneMode: false });
      } else if (ome.isLoggedIn()) {
        // 登录/注册成功后关闭登录弹层并恢复底部导航栏
        if (this.data.showLoginSheet) this.setSheet(false, { phoneMode: false, loading: false });
      } else if (!this.data.showLoginSheet) {
        this.setSheet(false);
      } else if (typeof this.getTabBar === 'function' && this.getTabBar()) {
        this.getTabBar().setData({ hidden: true });
      }
    };
    if (getToken()) {
      sync.syncFromServer().then(render).catch(render);
    } else {
      render();
    }
  },

  noop() {},

  onAccount() {
    wx.navigateTo({ url: '/pages/account/index' });
  },

  onLogin() {
    this.setSheet(true, { phoneMode: false });
  },

  onLoginSkip() {
    this._autoPrompted = true;
    this.clearSmsTimer();
    const app = getApp();
    if (app && app.globalData) app.globalData.loginPromptSkipped = true;
    this.setSheet(false, { phoneMode: false, loading: false, smsSending: false, smsCooldown: 0, smsText: '获取验证码' });
  },

  onLoginSuccess() {
    this._autoPrompted = true;
    this.clearSmsTimer();
    const app = getApp();
    if (app && app.globalData) app.globalData.loginPromptSkipped = false;
    this.setSheet(false, { phoneMode: false, loading: false, smsSending: false, smsCooldown: 0, smsText: '获取验证码' });
    this.refreshUser();
  },

  onToggleAgree() {
    this.setData({ agreed: !this.data.agreed });
  },

  onTerms(e) {
    const type = e.currentTarget.dataset.type === 'privacy' ? 'privacy' : 'terms';
    wx.navigateTo({ url: `/pages/agreement/index?type=${type}` });
  },

  onShowPhoneMode() {
    this.setData({ phoneMode: true });
  },

  onShowWechatMode() {
    this.clearSmsTimer();
    this.setData({ phoneMode: false, smsSending: false, smsCooldown: 0, smsText: '获取验证码' });
  },

  onPhoneInput(e) {
    this.setData({ phone: e.detail.value });
  },

  onCodeInput(e) {
    this.setData({ code: e.detail.value });
  },

  onSendCode() {
    if (this.data.smsSending || this.data.smsCooldown > 0) return;
    const phone = String(this.data.phone || '').trim();
    if (!ome.isPhone(phone)) return ome.toast('请输入正确的手机号');
    if (!this.ensureAgreed()) return;
    this.setData({ smsSending: true, smsText: '发送中...' });
    api
      .sendSmsCode(phone, 1)
      .then(() => {
        ome.toast('验证码已发送');
        this.startSmsCooldown();
      })
      .catch((err) => {
        this.setData({ smsSending: false, smsText: '获取验证码' });
        ome.toast(typeof err === 'string' ? err : '验证码发送失败，请重试');
      });
  },

  onRegister() {
    wx.navigateTo({ url: '/pages/register/index' });
  },

  ensureAgreed() {
    if (this.data.agreed) return true;
    ome.toast('请先同意用户协议和隐私政策');
    return false;
  },

  onPhoneLoginTap() {
    if (!this.ensureAgreed()) return;
  },

  onGetPhoneNumber(e) {
    if (this.data.loading) return;
    if (!this.ensureAgreed()) return;
    const detail = (e && e.detail) || {};
    // 微信手机号快速验证组件返回动态 code，由后端调用微信接口换取真实手机号
    const phoneCode = detail.code;
    if (!phoneCode) {
      ome.toast(login.phoneAuthErrorMessage(detail.errMsg));
      return;
    }
    this.setData({ loading: true });
    wx.showLoading({ title: '登录中', mask: true });
    login
      .loginWithPhone(phoneCode)
      .then(() => {
        wx.hideLoading();
        this.setData({ loading: false });
        ome.toast('已登录');
        this.onLoginSuccess();
      })
      .catch((err) => {
        wx.hideLoading();
        this.setData({ loading: false });
        ome.toast(login.wechatErrorMessage(err));
      });
  },

  onPhoneSubmit() {
    if (this.data.loading) return;
    if (!this.ensureAgreed()) return;
    const phone = String(this.data.phone || '').trim();
    const code = String(this.data.code || '').trim();
    if (!ome.isPhone(phone)) return ome.toast('请输入正确的手机号');
    if (!/^\d{4,6}$/.test(code)) return ome.toast('请输入正确的验证码');
    this.setData({ loading: true });
    wx.showLoading({ title: '登录中', mask: true });
    login
      .loginWithSms(phone, code)
      .then(() => {
        wx.hideLoading();
        this.setData({ loading: false });
        ome.toast('已登录');
        this.onLoginSuccess();
      })
      .catch((err) => {
        wx.hideLoading();
        this.setData({ loading: false });
        ome.toast(typeof err === 'string' ? err : '登录失败');
      });
  },

  onSubscription() {
    if (!ome.isLoggedIn()) {
      ome.toast('请先登录后查看订阅');
      return;
    }
    wx.navigateTo({ url: '/pages/subscription/index' });
  },

  onOrders() {
    if (!ome.isLoggedIn()) {
      ome.toast('请先登录后查看订单');
      return;
    }
    wx.navigateTo({ url: '/pages/orders/index' });
  },

  onSettings() {
    wx.navigateTo({ url: '/pages/settings/index' });
  },

  onHelp() {
    wx.navigateTo({ url: '/pages/help/index' });
  },

  onLogoutAsk() {
    wx.showModal({
      title: '退出账号',
      content: '退出后需要重新登录。',
      confirmText: '退出',
      success: (res) => {
        if (!res.confirm) return;
        this.doLogout();
      },
    });
  },

  doLogout() {
    // 清理本地会话后停留在“我的”页（展示未登录态），不自动跳转登录页
    api.logout();
    ome.logout();
    this.setData({ loggedIn: false, displayName: '', phoneText: '', image: '' });
  },
});
