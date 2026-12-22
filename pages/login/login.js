const ome = require('../../utils/ome');

Page({
  data: {
    statusBarHeight: 20,
    phone: '',
    password: '',
    agreed: false,
  },

  onLoad() {
    this.setData({ statusBarHeight: ome.statusBarHeight() });
  },

  onBack() {
    wx.navigateBack({ fail: () => wx.switchTab({ url: '/pages/my/index' }) });
  },

  onPhone(e) {
    this.setData({ phone: e.detail.value });
  },

  onPassword(e) {
    this.setData({ password: e.detail.value });
  },

  onToggleAgree() {
    this.setData({ agreed: !this.data.agreed });
  },

  onRegister() {
    wx.navigateTo({ url: '/pages/register/index' });
  },

  onSubmit() {
    const phone = String(this.data.phone || '').trim();
    const password = this.data.password || '';
    if (!this.data.agreed) return ome.toast('请先同意用户协议');
    if (!ome.isPhone(phone)) return ome.toast('请输入正确的手机号');
    if (password.length < 6) return ome.toast('密码至少 6 位');
    const account = ome.loadAccounts()[phone];
    if (!account || account.password !== password) return ome.toast('手机号或密码不正确');
    ome.startSession(phone, account);
    ome.toast('已登录');
    wx.switchTab({ url: '/pages/my/index' });
  },
});
