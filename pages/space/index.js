const ome = require('../../utils/ome');

Page({
  data: {
    statusBarHeight: 20,
    navBarHeight: 44,
    navRightPad: 96,
    activeTab: 'device',
    selectedHomeId: 'mine',
    tabs: [],
    deviceList: [],
    plusOpen: false,
    hasUnreadMessage: false,
  },

  onLoad() {
    this.setData(ome.navMetrics());
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ value: 'space' });
    }
    this.refresh();
  },

  refresh() {
    const tabs = ome.spaceTabs();
    const activeTab = tabs.some((tab) => tab.value === this.data.activeTab) ? this.data.activeTab : 'device';
    const homes = ome.loadHomes();
    const selectedHomeId = homes.some((home) => home.id === this.data.selectedHomeId) ? this.data.selectedHomeId : 'mine';
    const deviceList = ome.loadDevices().filter((item) => item.homeId === selectedHomeId);
    this.setData({
      tabs,
      activeTab,
      selectedHomeId,
      deviceList,
      hasUnreadMessage: ome.hasUnreadMessage(),
    });
  },

  onTabChange(e) {
    const { value } = e.currentTarget.dataset;
    if (!value || value === this.data.activeTab) return;
    const patch = { activeTab: value, plusOpen: false };
    if (value !== 'device') {
      patch.selectedHomeId = value;
    }
    this.setData(patch, () => this.refresh());
  },

  onChat() {
    wx.navigateTo({ url: '/pages/message/index' });
  },

  onPlus() {
    this.setData({ plusOpen: !this.data.plusOpen });
  },

  onPlusClose() {
    this.setData({ plusOpen: false });
  },

  onAddDevice() {
    this.setData({ plusOpen: false });
    wx.navigateTo({ url: '/pages/add-device/index' });
  },

  onScan() {
    this.setData({ plusOpen: false });
    ome.toast('演示环境暂不调用摄像头，已模拟扫一扫');
  },

  onDeviceTap(e) {
    const { id } = e.currentTarget.dataset;
    const device = ome.loadDevices().find((item) => item.id === id);
    if (!device) return;
    if (ome.isFridgeDevice(device)) {
      wx.navigateTo({ url: `/pages/device/index?id=${device.id}` });
      return;
    }
    ome.toast(device.name);
  },

  onFeatureTap(e) {
    const { key } = e.currentTarget.dataset;
    if (key === 'replay') {
      const home = ome.loadHomes().find((item) => item.id === this.data.activeTab) || { id: 'mine', name: '我家' };
      wx.navigateTo({
        url: `/pages/replay/index?homeId=${home.id}&homeName=${encodeURIComponent(home.name)}`,
      });
      return;
    }
    if (key === 'network') {
      ome.toast('网络情况良好');
      return;
    }
    if (key === 'more') {
      ome.toast('更多功能即将开放');
      return;
    }
    ome.toast('畅连通话功能开发中');
  },
});
