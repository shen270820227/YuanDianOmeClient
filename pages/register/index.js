const ome = require('../../utils/ome');
const api = require('../../api/ome');
const sync = require('../../utils/sync');

const SMS_SCENE_REGISTER = 5;
const SMS_COOLDOWN_SECONDS = 60;

Page({
  data: {
    statusBarHeight: 20,
    navBarHeight: 44,
    phone: '',
    code: '',
    agreed: false,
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

  onBack() {
    wx.navigateBack();
  },

  onPhone(e) {
    this.setData({ phone: e.detail.value });
  },

  onCode(e) {
    this.setData({ code: e.detail.value });
  },

  onToggleAgree() {
    this.setData({ agreed: !this.data.agreed });
  },

  onTerms(e) {
    const type = e.currentTarget.dataset.type === 'privacy' ? 'privacy' : 'terms';
    wx.navigateTo({ url: `/pages/agreement/index?type=${type}` });
  },

  onSendCode() {
    if (this.data.smsSending || this.data.smsCooldown > 0) return;
    const phone = String(this.data.phone || '').trim();
    if (!ome.isPhone(phone)) return ome.toast('请输入正确的手机号');
    this.setData({ smsSending: true, smsText: '发送中...' });
    api
      .sendSmsCode(phone, SMS_SCENE_REGISTER)
      .then(() => {
        ome.toast('验证码已发送');
        this.startSmsCooldown();
      })
      .catch((err) => {
        this.setData({ smsSending: false, smsText: '获取验证码' });
        ome.toast(typeof err === 'string' ? err : '验证码发送失败，请重试');
      });
  },

  startSmsCooldown() {
    this.clearSmsTimer();
    let left = SMS_COOLDOWN_SECONDS;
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

  onLogin() {
    wx.navigateBack();
  },

  onSubmit() {
    const phone = String(this.data.phone || '').trim();
    const code = String(this.data.code || '').trim();
    if (!ome.isPhone(phone)) return ome.toast('请输入正确的手机号');
    if (!/^\d{4,6}$/.test(code)) return ome.toast('请输入正确的验证码');
    if (!this.data.agreed) return ome.toast('请先同意用户协议');
    wx.showLoading({ title: '注册中' });
    api
      .register(phone, code)
      .then(() => sync.afterLogin())
      .then(() => {
        wx.hideLoading();
        ome.toast('注册成功');
        wx.switchTab({ url: '/pages/my/index' });
      })
      .catch((err) => {
        wx.hideLoading();
        ome.toast(typeof err === 'string' ? err : '注册失败');
      });
  },
});
