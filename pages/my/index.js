const ome = require('../../utils/ome');

Page({
  data: {
    statusBarHeight: 20,
    navBarHeight: 44,
    navRightPad: 96,
    loggedIn: false,
    displayName: '',
    phoneText: '',
    image: '',
  },

  onLoad() {
    this.setData(ome.navMetrics());
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ value: 'my' });
    }
    const info = ome.loadUser();
    this.setData({
      loggedIn: !!info.loggedIn,
      displayName: ome.displayName(info.name),
      phoneText: ome.maskPhone(info.phone),
      image: info.image || '',
    });
  },

  onAccount() {
    wx.navigateTo({ url: '/pages/account/index' });
  },

  onLogin() {
    wx.navigateTo({ url: '/pages/login/login' });
  },

  onSubscription() {
    if (!ome.requireLogin()) return;
    wx.navigateTo({ url: '/pages/subscription/index' });
  },

  onOrders() {
    if (!ome.requireLogin()) return;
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
        ome.logout();
        this.onShow();
      },
    });
  },
});
