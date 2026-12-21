import request from '~/api/request';
import useToastBehavior from '~/behaviors/useToast';

Page({
  behaviors: [useToastBehavior],

  data: {
    isLoad: false,
    personalInfo: {},
    settingList: [
      { name: '账号资料', icon: 'user', type: 'account' },
      { name: '订阅', icon: 'discount', type: 'subscription', url: '/pages/subscription/index' },
      { name: '订单', icon: 'cart', type: 'orders', url: '/pages/orders/index' },
      { name: '功能设置', icon: 'setting', type: 'feature', url: '/pages/feature-setting/index' },
      { name: '联系客服', icon: 'service', type: 'service' },
    ],
  },

  async onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ value: 'my' });
    }

    const Token = wx.getStorageSync('access_token');
    try {
      const personalInfo = await this.getPersonalInfo();
      if (Token) {
        this.setData({
          isLoad: true,
          personalInfo,
        });
      }
    } catch (e) {
      if (!Token) {
        this.setData({ isLoad: false, personalInfo: {} });
      }
    }
  },

  async getPersonalInfo() {
    const info = await request('/api/genPersonalInfo').then((res) => res.data.data);
    return info;
  },

  onLogin() {
    wx.navigateTo({
      url: '/pages/login/login',
    });
  },

  onNavigateTo() {
    wx.navigateTo({ url: `/pages/my/info-edit/index` });
  },

  onEleClick(e) {
    const { name, url, type } = e.currentTarget.dataset.data;
    if (type === 'account') {
      if (this.data.isLoad) {
        wx.navigateTo({ url: '/pages/my/info-edit/index' });
      } else {
        this.onLogin();
      }
      return;
    }
    if (url) return;
    this.onShowToast('#t-toast', name);
  },
});
