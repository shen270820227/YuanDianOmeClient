const ome = require('../../utils/ome');
const { getToken } = require('../../utils/request');

function safeDecode(value) {
  if (!value) return '';
  try {
    return decodeURIComponent(value);
  } catch (err) {
    return value;
  }
}

const HOME_PRESETS = ['我家', '父母家', '出租屋', '婚房', '宿舍'];

Page({
  data: {
    scanning: true,
    defaultHomeName: '',
    homeOptions: [],
    formOpen: false,
    deviceName: '',
    homeName: '',
    homeMode: 'preset',
    submitting: false,
  },

  // 设备与家庭一一对应：家庭名称选项 = 常用家庭 + 已有未绑定设备的家庭；已被占用的家庭置灰不可选
  buildHomeOptions() {
    const occupiedHomeIds = {};
    ome.loadDevices().forEach((device) => {
      if (device && device.homeId) occupiedHomeIds[String(device.homeId)] = true;
    });
    const homes = ome.loadHomes();
    const occupiedNames = {};
    homes.forEach((home) => {
      if (occupiedHomeIds[String(home.id)]) occupiedNames[home.name] = true;
    });
    const names = [];
    HOME_PRESETS.concat(homes.filter((home) => !occupiedNames[home.name]).map((home) => home.name)).forEach((name) => {
      if (name && names.indexOf(name) < 0) names.push(name);
    });
    return names.map((name) => ({ name, disabled: !!occupiedNames[name] }));
  },

  resolveHomeSelection(passedHomeName, options) {
    const match = options.find((item) => item.name === passedHomeName && !item.disabled);
    if (match) return { homeName: match.name, homeMode: 'preset' };
    const firstAvailable = options.find((item) => !item.disabled);
    if (firstAvailable) return { homeName: firstAvailable.name, homeMode: 'preset' };
    return { homeName: '', homeMode: 'custom' };
  },

  isHomeOccupied(homeName) {
    const target = ome.loadHomes().find((home) => home.name === homeName);
    if (!target) return false;
    return ome.loadDevices().some((device) => String(device.homeId) === String(target.id));
  },

  onLoad(query) {
    const manual = !!(query && query.manual === '1');
    const passedHomeName = safeDecode(query && query.homeName) || '';
    const homeOptions = this.buildHomeOptions();
    const selection = this.resolveHomeSelection(passedHomeName, homeOptions);
    this.setData({
      defaultHomeName: selection.homeMode === 'preset' ? selection.homeName : '',
      homeOptions,
      homeName: selection.homeName,
      homeMode: selection.homeMode,
      ...(manual ? { formOpen: true } : {}),
    });
  },

  onShow() {
    if (!ome.guardLogin()) return;
    this.setData({ homeOptions: this.buildHomeOptions() });
    this.startScan();
  },

  onHide() {
    this.stopDiscovery();
  },

  onUnload() {
    this.stopDiscovery();
  },

  clearScan() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = 0;
    }
  },

  stopDiscovery() {
    this.clearScan();
    if (this.discovering) {
      this.discovering = false;
      if (typeof wx.stopLocalServiceDiscovery === 'function') {
        wx.stopLocalServiceDiscovery({ complete: () => {} });
      }
    }
  },

  startScan() {
    this.clearScan();
    this.setData({ scanning: true });
    this.timer = setTimeout(() => {
      this.timer = 0;
      this.setData({ scanning: false });
    }, 2400);
    this.discoverLocalNetwork();
  },

  // 局域网发现：iOS 会在这里触发“本地网络”权限申请；被拒绝时引导用户去开启
  discoverLocalNetwork() {
    if (typeof wx.startLocalServiceDiscovery !== 'function') return;
    this.discovering = true;
    wx.startLocalServiceDiscovery({
      serviceType: '_http._tcp',
      success: () => {},
      fail: (err) => {
        this.discovering = false;
        const msg = (err && err.errMsg) || '';
        if (msg.indexOf('auth') >= 0 || msg.indexOf('deny') >= 0 || msg.indexOf('permission') >= 0 || msg.indexOf('network') >= 0) {
          this.showLocalNetworkGuide();
        }
      },
    });
  },

  showLocalNetworkGuide() {
    if (this.guideShown) return;
    this.guideShown = true;
    wx.showModal({
      title: '提示',
      content: '请在“元点 Ome”权限管理中开启“本地网络”权限，用于发现设备进行配网注册和管理。',
      cancelText: '取消',
      confirmText: '去开启',
      success: (res) => {
        if (res.confirm) this.openPermissionSetting();
      },
      complete: () => {
        this.guideShown = false;
      },
    });
  },

  openPermissionSetting() {
    if (typeof wx.openAppAuthorizeSetting === 'function') {
      wx.openAppAuthorizeSetting({
        fail: () => wx.openSetting({ complete: () => {} }),
      });
      return;
    }
    wx.openSetting({ complete: () => {} });
  },

  onRescan() {
    this.startScan();
  },

  onScan() {
    ome.toast('演示环境暂不调用摄像头，已模拟扫码添加');
  },

  onManual() {
    const homeOptions = this.buildHomeOptions();
    const selection = this.resolveHomeSelection(this.data.defaultHomeName, homeOptions);
    this.setData({
      formOpen: true,
      deviceName: '',
      homeOptions,
      homeName: selection.homeName,
      homeMode: selection.homeMode,
      submitting: false,
    });
  },

  onCloseForm() {
    if (this.data.submitting) return;
    this.setData({ formOpen: false });
  },

  onNameInput(e) {
    this.setData({ deviceName: e.detail.value });
  },

  onClearName() {
    this.setData({ deviceName: '' });
  },

  onHomeInput(e) {
    this.setData({ homeName: e.detail.value });
  },

  onClearHome() {
    this.setData({ homeName: '' });
  },

  onPickHome(e) {
    const { name, disabled } = e.currentTarget.dataset;
    if (!name) return;
    if (disabled) return ome.toast('该家庭已绑定设备，请选择其他家庭或自定义');
    this.setData({ homeName: name, homeMode: 'preset' });
  },

  onPickCustom() {
    this.setData({ homeMode: 'custom', homeName: '' });
  },

  onConfirmAdd() {
    if (this.data.submitting) return;
    if (!ome.guardLogin() || !getToken()) return;
    const name = String(this.data.deviceName || '').trim();
    const homeName = String(this.data.homeName || '').trim();
    if (!name) return ome.toast('请输入设备名称');
    if (!homeName) {
      return ome.toast(this.data.homeMode === 'custom' ? '请输入家庭名称' : '请选择家庭名称');
    }
    if (this.isHomeOccupied(homeName)) return ome.toast('该家庭已绑定设备，请选择其他家庭或自定义');

    // 设备只有冰箱一种类型，添加后必须完成冰箱选型：带着待创建设备信息进入选型页，确认型号后再创建
    this.setData({ formOpen: false });
    wx.navigateTo({
      url: `/pages/fridge-model/index?mode=add&name=${encodeURIComponent(name)}&homeName=${encodeURIComponent(homeName)}`,
    });
  },
});
