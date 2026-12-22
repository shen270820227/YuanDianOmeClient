const ome = require('../../utils/ome');

Page({
  data: {
    statusBarHeight: 20,
    name: '',
    phone: '',
    password: '',
    confirm: '',
    agreed: false,
  },

  onLoad() {
    this.setData({ statusBarHeight: ome.statusBarHeight() });
  },

  onBack() {
    wx.navigateBack();
  },

  onName(e) {
    this.setData({ name: e.detail.value });
  },

  onPhone(e) {
    this.setData({ phone: e.detail.value });
  },

  onPassword(e) {
    this.setData({ password: e.detail.value });
  },

  onConfirm(e) {
    this.setData({ confirm: e.detail.value });
  },

  onToggleAgree() {
    this.setData({ agreed: !this.data.agreed });
  },

  onLogin() {
    wx.navigateBack();
  },

  onSubmit() {
    const nickname = String(this.data.name || '').trim();
    const phone = String(this.data.phone || '').trim();
    const password = this.data.password || '';
    const confirm = this.data.confirm || '';
    if (!this.data.agreed) return ome.toast('请先同意用户协议');
    if (!nickname) return ome.toast('请输入昵称');
    if (!ome.isPhone(phone)) return ome.toast('请输入正确的手机号');
    if (password.length < 6) return ome.toast('密码至少 6 位');
    if (password !== confirm) return ome.toast('两次输入的密码不一致');
    const next = ome.loadAccounts();
    if (next[phone]) return ome.toast('该手机号已注册');
    next[phone] = { password, name: nickname };
    ome.saveAccounts(next);
    ome.startSession(phone, next[phone]);
    ome.toast('注册成功');
    wx.switchTab({ url: '/pages/my/index' });
  },
});
