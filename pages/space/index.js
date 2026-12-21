const HOME_STORAGE_KEY = 'space_homes_v3';
const DEVICE_STORAGE_KEY = 'space_devices_v3';

const DEFAULT_HOME = { id: 'mine', name: '我家' };

const OME_DEVICE = {
  id: 'ome-fridge',
  name: '元点 Ome',
  online: true,
  room: '厨房',
  homeId: 'mine',
  homeName: '我家',
  kind: 'ome',
  icon: '',
};

const DEFAULT_DEVICES = [
  OME_DEVICE,
  {
    id: 'router-q2s',
    name: '华为路由 Q2S · 母路由',
    online: true,
    room: '客厅',
    homeId: 'mine',
    homeName: '我家',
    icon: '/static/home/device-router.png',
  },
  {
    id: 'camera-living',
    name: '客厅摄像头',
    online: true,
    room: '客厅',
    homeId: 'mine',
    homeName: '我家',
    icon: '/static/home/device-camera.png',
  },
];

function createHomeId(name) {
  return `home-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

Page({
  data: {
    statusBarHeight: 20,
    activeTab: 'device',
    tabs: [],
    homes: [],
    currentHome: { id: '', name: '' },
    networkInfo: {
      level: '优',
      upload: '0.6 KB/s',
      download: '1.2 KB/s',
    },
    deviceList: [],
  },

  onLoad() {
    const { statusBarHeight } = wx.getWindowInfo();
    this.setData({ statusBarHeight });
    this.initData();
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ value: 'space' });
    }
  },

  initData() {
    let homes = wx.getStorageSync(HOME_STORAGE_KEY);
    let devices = wx.getStorageSync(DEVICE_STORAGE_KEY);

    if (!Array.isArray(homes) || !homes.length) {
      homes = [DEFAULT_HOME];
      wx.setStorageSync(HOME_STORAGE_KEY, homes);
    }
    // 保证始终有「我家」
    if (!homes.some((home) => home.id === 'mine')) {
      homes = [DEFAULT_HOME, ...homes];
      wx.setStorageSync(HOME_STORAGE_KEY, homes);
    }

    if (!Array.isArray(devices) || !devices.length) {
      devices = DEFAULT_DEVICES;
    }
    if (!devices.some((item) => item.kind === 'ome' || item.id === 'ome-fridge')) {
      devices = [OME_DEVICE, ...devices];
    }
    wx.setStorageSync(DEVICE_STORAGE_KEY, devices);

    this.applyState(homes, devices, this.data.activeTab);
  },

  /**
   * Tab 规则：
   * - 固定有「设备」
   * - 固定有「我家」
   * - 其他 xx家：仅当已有设备归属到该地点时才出现
   */
  buildTabs(homes, devices) {
    const usedHomeIds = new Set(devices.map((item) => item.homeId));
    const homeTabs = homes
      .filter((home) => home.id === 'mine' || usedHomeIds.has(home.id))
      .map((home) => ({ label: home.name, value: home.id }));
    return [{ label: '设备', value: 'device' }, ...homeTabs];
  },

  applyState(homes, devices, activeTab = 'device') {
    const homeNameMap = {};
    homes.forEach((home) => {
      homeNameMap[home.id] = home.name;
    });

    const deviceList = devices.map((device) => ({
      ...device,
      homeName: homeNameMap[device.homeId] || device.homeName || '我家',
    }));

    const tabs = this.buildTabs(homes, deviceList);
    const tabValues = tabs.map((item) => item.value);
    const nextTab = tabValues.includes(activeTab) ? activeTab : 'device';
    const currentHome =
      homes.find((home) => home.id === nextTab) ||
      homes.find((home) => home.id === 'mine') ||
      DEFAULT_HOME;

    this.setData({
      homes,
      deviceList,
      tabs,
      activeTab: nextTab,
      currentHome,
    });
  },

  onTabChange(e) {
    const { value } = e.currentTarget.dataset;
    if (!value || value === this.data.activeTab) return;

    if (value === 'device') {
      this.setData({ activeTab: 'device' });
      return;
    }

    const currentHome = this.data.homes.find((home) => home.id === value);
    if (!currentHome) return;
    this.setData({ activeTab: value, currentHome });
  },

  onTabLongPress(e) {
    const { value } = e.currentTarget.dataset;
    if (!value || value === 'device' || value === 'mine') return;

    const home = this.data.homes.find((item) => item.id === value);
    if (!home) return;

    wx.showModal({
      title: '命名地点',
      editable: true,
      placeholderText: '例如：父母家',
      content: home.name,
      success: (res) => {
        if (!res.confirm) return;
        const name = (res.content || '').trim();
        if (!name) {
          wx.showToast({ title: '名称不能为空', icon: 'none' });
          return;
        }
        const homes = this.data.homes.map((item) =>
          item.id === home.id ? { ...item, name } : item,
        );
        wx.setStorageSync(HOME_STORAGE_KEY, homes);
        this.applyState(homes, this.data.deviceList, this.data.activeTab);
        wx.showToast({ title: '已更新', icon: 'success' });
      },
    });
  },

  onDeviceTap(e) {
    const { id } = e.currentTarget.dataset;
    const device = this.data.deviceList.find((item) => item.id === id);
    if (!device) return;
    if (device.kind === 'ome') {
      wx.navigateTo({
        url: `/pages/device/index?id=${device.id}&online=${device.online ? '1' : '0'}`,
      });
      return;
    }
    wx.showToast({
      title: device.name,
      icon: 'none',
    });
  },

  /** 添加设备成功后，若填写了新地点名，则新增对应 xx家 Tab */
  onAddDevice() {
    wx.showModal({
      title: '添加设备',
      editable: true,
      placeholderText: '设备名称，例如：门口摄像头',
      success: (nameRes) => {
        if (!nameRes.confirm) return;
        const deviceName = (nameRes.content || '').trim();
        if (!deviceName) {
          wx.showToast({ title: '请输入设备名称', icon: 'none' });
          return;
        }

        wx.showModal({
          title: '所在地点',
          editable: true,
          placeholderText: '默认我家，可填父母家等',
          content: '我家',
          success: (homeRes) => {
            if (!homeRes.confirm) return;
            const homeName = (homeRes.content || '').trim() || '我家';
            this.addDeviceSuccess({
              name: deviceName,
              room: '未分配',
              homeName,
            });
          },
        });
      },
    });
  },

  addDeviceSuccess({ name, room, homeName }) {
    let homes = [...this.data.homes];
    let home = homes.find((item) => item.name === homeName);

    if (!home) {
      home = {
        id: homeName === '我家' ? 'mine' : createHomeId(homeName),
        name: homeName,
      };
      if (home.id === 'mine') {
        // 理论上已存在
        home = homes.find((item) => item.id === 'mine') || home;
      } else {
        homes = [...homes, home];
        wx.setStorageSync(HOME_STORAGE_KEY, homes);
      }
    }

    const device = {
      id: `device-${Date.now()}`,
      name,
      online: true,
      room: room || '未分配',
      homeId: home.id,
      homeName: home.name,
      icon: '/static/home/device-camera.png',
    };

    const devices = [...this.data.deviceList, device];
    wx.setStorageSync(DEVICE_STORAGE_KEY, devices);
    this.applyState(homes, devices, 'device');
    wx.showToast({ title: '设备添加成功', icon: 'success' });
  },

  onFeatureTap(e) {
    const { key } = e.currentTarget.dataset;
    const { currentHome } = this.data;
    if (key === 'replay') {
      wx.navigateTo({
        url: `/pages/replay/index?homeId=${currentHome.id}&homeName=${encodeURIComponent(currentHome.name)}`,
      });
      return;
    }
    if (key === 'network') {
      wx.showToast({ title: '网络情况良好', icon: 'none' });
      return;
    }
    if (key === 'call') {
      wx.showToast({ title: '畅连通话功能开发中', icon: 'none' });
    }
  },
});
