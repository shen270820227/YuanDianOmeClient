const ome = require('../../utils/ome');

Page({
  data: {
    statusBarHeight: 20,
    navBarHeight: 44,
    navRightPad: 96,
    tab: 'device',
    tabs: [],
    list: [],
    homes: [],
    homeId: '',
    homeName: '全部家庭',
    homeOpen: false,
    clearConfirm: false,
  },

  onLoad() {
    this.setData(ome.navMetrics());
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const messages = ome.loadMessages();
    const usedHomeIds = new Set(ome.loadDevices().map((item) => item.homeId));
    const homes = ome.loadHomes().filter((item) => usedHomeIds.has(item.id));
    const homeId = homes.some((item) => item.id === this.data.homeId) ? this.data.homeId : '';
    const home = homes.find((item) => item.id === homeId);
    const list = messages.filter((item) => {
      if (item.type !== this.data.tab) return false;
      if (this.data.tab === 'device' && homeId && item.homeId !== homeId) return false;
      return true;
    });
    this.setData({
      homes,
      homeId,
      homeName: home ? home.name : '全部家庭',
      homeOpen: homes.length ? this.data.homeOpen : false,
      list,
      tabs: [
        { id: 'device', name: '设备通知', unread: messages.some((item) => item.type === 'device' && item.unread) },
        { id: 'platform', name: '平台通知', unread: messages.some((item) => item.type === 'platform' && item.unread) },
        { id: 'assistant', name: '数据小助手', unread: messages.some((item) => item.type === 'assistant' && item.unread) },
      ],
    });
  },

  onBack() {
    wx.navigateBack();
  },

  onTab(e) {
    this.setData({ tab: e.currentTarget.dataset.id, homeOpen: false }, () => this.refresh());
  },

  onHomeToggle() {
    this.setData({ homeOpen: !this.data.homeOpen });
  },

  onHomePick(e) {
    this.setData({ homeId: e.currentTarget.dataset.id || '', homeOpen: false }, () => this.refresh());
  },

  onClear() {
    this.setData({ homeOpen: false, clearConfirm: true });
  },

  onClearCancel() {
    this.setData({ clearConfirm: false });
  },

  onStop() {},

  onClearOk() {
    ome.saveMessages(ome.loadMessages().map((item) => ({ ...item, unread: false })));
    this.setData({ clearConfirm: false }, () => this.refresh());
  },

  onOpen(e) {
    const id = e.currentTarget.dataset.id;
    const item = ome.loadMessages().find((msg) => msg.id === id);
    ome.saveMessages(ome.loadMessages().map((msg) => (msg.id === id ? { ...msg, unread: false } : msg)));
    if (item && item.type === 'device' && item.deviceId) {
      wx.navigateTo({ url: `/pages/device/index?id=${item.deviceId}` });
      return;
    }
    if (item) ome.toast(item.title);
    this.refresh();
  },
});
