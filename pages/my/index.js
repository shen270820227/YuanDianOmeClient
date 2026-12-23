const ome = require('../../utils/ome');
const api = require('../../api/ome');
const sync = require('../../utils/sync');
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
  },

  onLoad() {
    this.setData(ome.navMetrics());
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ value: 'my' });
    }
    const render = () => {
      const info = ome.loadUser();
      this.setData({
        loggedIn: ome.isLoggedIn(),
        displayName: ome.displayName(info.name),
        phoneText: ome.maskPhone(info.phone),
        image: info.image || '',
      });
    };
    if (getToken()) {
      sync.syncFromServer().then(render).catch(render);
    } else {
      render();
    }
  },

  onAccount() {
    wx.navigateTo({ url: '/pages/account/index' });
  },

  onLogin() {
    wx.navigateTo({ url: '/pages/login/login' });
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
