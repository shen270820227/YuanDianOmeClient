const ome = require('../../utils/ome');
const sync = require('../../utils/sync');
const { getToken } = require('../../utils/request');

const FOCUS_HOME_KEY = 'ome_space_focus_home_v1';

Page({
  data: {
    statusBarHeight: 20,
    navBarHeight: 44,
    navRightPad: 96,
    activeTab: 'device',
    selectedHomeId: '',
    tabs: [],
    deviceList: [],
    hasContent: false,
    hasUnreadMessage: false,
    plusSheetOpen: false,
    currentHomeName: '我家',
  },

  onLoad() {
    this.setData(ome.navMetrics());
  },

  resetView() {
    this.setData({
      tabs: [],
      deviceList: [],
      hasContent: false,
      hasUnreadMessage: false,
      plusSheetOpen: false,
    });
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ value: 'space' });
    }
    const showLocal = () => {
      this.applyFocusHome();
      this.refresh();
    };
    // 未登录时不跳转登录页，仅展示设备标签
    if (!getToken()) {
      showLocal();
      return;
    }
    sync.syncFromServer()
      .then(showLocal)
      .catch(showLocal);
  },

  // 添加设备成功后回到空间页，自动切到设备所属家庭并展示新设备
  applyFocusHome() {
    let focus = null;
    try {
      focus = wx.getStorageSync(FOCUS_HOME_KEY) || null;
      if (focus) wx.removeStorageSync(FOCUS_HOME_KEY);
    } catch (err) {
      focus = null;
    }
    if (!focus || !focus.homeId || !ome.isLoggedIn()) return;
    const homeId = String(focus.homeId);
    const tabs = ome.spaceTabs();
    if (!tabs.some((tab) => tab.value === homeId)) return;
    this.setData({ activeTab: 'device', selectedHomeId: homeId });
  },

  refresh() {
    // 家庭列表来自设备/家庭接口同步，未登录时没有家庭数据，只保留“设备”标签
    const loggedIn = ome.isLoggedIn();
    const allDevices = loggedIn ? ome.loadDevices() : [];
    // 没有设备时不展示“我家”等家庭标签（后端会默认创建“我家”家庭），只保留“设备”
    const tabs = allDevices.length && loggedIn ? ome.spaceTabs() : [{ label: '设备', value: 'device' }];
    const activeTab = tabs.some((tab) => tab.value === this.data.activeTab) ? this.data.activeTab : 'device';
    const homes = loggedIn ? ome.loadHomes() : [];
    const tabHomeIds = tabs.filter((tab) => tab.value !== 'device').map((tab) => tab.value);
    const fallbackHomeId = tabHomeIds[0] || (homes[0] ? homes[0].id : '');
    // 当前选中的家庭标签不存在时，回退到第一个有效家庭
    const selectedHomeId = tabHomeIds.includes(this.data.selectedHomeId) ? this.data.selectedHomeId : fallbackHomeId;
    // “设备”标签展示全部设备；具体家庭标签只展示该家庭的设备
    const deviceList = activeTab === 'device'
      ? allDevices
      : allDevices.filter((item) => item.homeId === activeTab);
    const currentHome = homes.find((home) => home.id === selectedHomeId) || homes[0];
    this.setData({
      tabs,
      activeTab,
      selectedHomeId,
      deviceList,
      hasContent: allDevices.length > 0,
      hasUnreadMessage: loggedIn && ome.hasUnreadMessage(),
      currentHomeName: currentHome ? currentHome.name : '我家',
    });
  },

  onTabChange(e) {
    const { value } = e.currentTarget.dataset;
    if (!value || value === this.data.activeTab) return;
    const patch = { activeTab: value, plusSheetOpen: false };
    if (value !== 'device') {
      patch.selectedHomeId = value;
    }
    this.setData(patch, () => this.refresh());
  },

  onChat() {
    if (!ome.isLoggedIn()) {
      ome.toast('请先登录后查看消息');
      return;
    }
    wx.navigateTo({ url: '/pages/message/index' });
  },

  // 顶部与空态中间的“+”：统一弹出底部菜单选择“添加设备”或“扫一扫”（未登录时仅提示，不跳转登录页）
  onCenterPlusTap() {
    if (!ome.isLoggedIn()) {
      this.setData({ plusSheetOpen: false });
      ome.toast('请先登录后再添加设备');
      return;
    }
    this.setData({ plusSheetOpen: true });
  },

  onPlusSheetClose() {
    this.setData({ plusSheetOpen: false });
  },

  onMenuAddDevice() {
    if (!ome.isLoggedIn()) {
      this.setData({ plusSheetOpen: false });
      ome.toast('请先登录后再添加设备');
      return;
    }
    this.setData({ plusSheetOpen: false });
    const homes = ome.loadHomes();
    const current = homes.find((home) => home.id === this.data.selectedHomeId) || homes[0];
    const homeName = current ? current.name : '我家';
    wx.navigateTo({
      url: `/pages/add-device/index?homeName=${encodeURIComponent(homeName)}`,
    });
  },

  onMenuScan() {
    if (!ome.isLoggedIn()) {
      this.setData({ plusSheetOpen: false });
      ome.toast('请先登录后再添加设备');
      return;
    }
    this.setData({ plusSheetOpen: false });
    ome.toast('演示环境暂不调用摄像头，已模拟扫一扫');
  },

  onDeviceTap(e) {
    if (!ome.guardLogin()) return;
    const { id } = e.currentTarget.dataset;
    const device = ome.loadDevices().find((item) => item.id === id);
    if (!device) return;
    wx.navigateTo({ url: `/pages/device/index?id=${device.id}` });
  },

  onFeatureTap(e) {
    if (!ome.guardLogin()) return;
    const { key } = e.currentTarget.dataset;
    if (key === 'replay') {
      const homes = ome.loadHomes();
      const home = homes.find((item) => item.id === this.data.selectedHomeId)
        || homes.find((item) => item.id === this.data.activeTab)
        || homes[0]
        || { id: '', name: '我家' };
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
