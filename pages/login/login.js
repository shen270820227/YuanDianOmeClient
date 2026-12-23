const ome = require('../../utils/ome');
const api = require('../../api/ome');
const sync = require('../../utils/sync');

Page({
  data: {
    statusBarHeight: 20,
    navBarHeight: 44,
    phone: '',
    password: '',
    agreed: false,
    showPassword: false,
  },

  onLoad() {
    this.setData(ome.navMetrics());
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

  onTogglePassword() {
    this.setData({ showPassword: !this.data.showPassword });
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
    wx.showLoading({ title: '登录中' });
    api
      .login(phone, password)
      .then(() => sync.afterLogin())
      .then(() => {
        wx.hideLoading();
        ome.toast('已登录');
        wx.switchTab({ url: '/pages/my/index' });
      })
      .catch((err) => {
        wx.hideLoading();
        ome.toast(typeof err === 'string' ? err : '登录失败');
      });
  },
});
