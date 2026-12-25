const ome = require('../../utils/ome');
const provision = require('../../utils/provision');
const { getToken } = require('../../utils/request');
const config = require('../../config');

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
    scanning: false,
    hasScanned: false,
    autoDiscover: true,
    isIos: false,
    defaultBoardSsid: '',
    scannedDevices: [],
    scanError: '',
    defaultHomeName: '',
    homeOptions: [],
    formOpen: false,
    pendingProvision: null,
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
    const autoDiscover = !!ome.loadUserSettings().autoDiscover;
    this.prevAutoDiscover = autoDiscover;
    this.setData({
      isIos: provision.isIOS(),
      defaultBoardSsid: (config.provision && config.provision.defaultBoardSsid) || 'YuanDianOme-0001',
      autoDiscover,
      defaultHomeName: selection.homeMode === 'preset' ? selection.homeName : '',
      homeOptions,
      homeName: selection.homeName,
      homeMode: selection.homeMode,
      ...(manual ? { formOpen: true } : {}),
    });
  },

  onShow() {
    if (!ome.guardLogin()) return;
    const autoDiscover = !!ome.loadUserSettings().autoDiscover;
    const prevAutoDiscover = this.prevAutoDiscover;
    this.prevAutoDiscover = autoDiscover;
    this.setData({ homeOptions: this.buildHomeOptions(), autoDiscover });
    // 已完成配网正在填写设备信息时不打断；扫描进行中（如 iOS 跳去系统设置后返回）也不重复触发
    if (this.data.formOpen && this.data.pendingProvision) return;
    if (this.scanPending) return;
    // 只在首次进入页面时自动扫描：从系统设置/配网页返回触发 onShow 时不再自动重扫，
    // 否则 iOS 每次返回都会再次跳到系统设置里的微信权限页
    if (!this.autoScanned) {
      this.autoScanned = true;
      // 用户关闭了“自动发现设备”时，不自动发起扫描，需手动点击开始扫描
      if (autoDiscover) this.startScan();
      return;
    }
    // 刚在设置里重新开启自动发现并返回本页时，自动开始扫描
    if (autoDiscover && prevAutoDiscover === false && !this.data.hasScanned) {
      this.startScan();
      return;
    }
    // iOS 每次回到本页时检测当前 Wi-Fi 是否已连接到设备热点（不会跳转系统设置），
    // 方便用户按引导到系统 Wi-Fi 手动连接设备热点后返回时直接识别到设备
    if (provision.isIOS() && autoDiscover && !this.data.formOpen) {
      this.startScan();
    }
  },

  onUnload() {
    this.stopScan();
  },

  clearScan() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = 0;
    }
  },

  stopScan() {
    this.clearScan();
    this.scanPending = false;
    this.scanSeq = (this.scanSeq || 0) + 1;
    if (typeof provision.cancelScan === 'function') provision.cancelScan();
  },

  // 硬件首次上电会开启 WiFi 热点，这里扫描符合前缀的设备热点并展示出来
  // iOS 不调用 wx.getWifiList（会强制跳到系统设置里的微信页面），改为检测当前已连接的 WiFi
  startScan() {
    this.clearScan();
    const seq = (this.scanSeq || 0) + 1;
    this.scanSeq = seq;
    this.scanPending = true;
    this.setData({ scanning: true, scannedDevices: [], scanError: '' });
    let finished = false;
    const finish = (devices, error) => {
      if (finished || seq !== this.scanSeq) return;
      finished = true;
      this.scanPending = false;
      this.clearScan();
      this.setData({
        scanning: false,
        hasScanned: true,
        scannedDevices: devices || [],
        scanError: error || '',
      });
    };
    if (provision.isIOS()) {
      provision
        .detectConnectedDeviceAp()
        .then((list) => finish(list))
        .catch((err) => finish([], (err && err.message) || ''));
      return;
    }
    this.timer = setTimeout(() => finish([], ''), 20000);
    provision
      .scanDeviceAps()
      .then((list) => finish(list))
      .catch((err) => {
        if (err && err.code === 'CANCELLED') return;
        const message = (err && err.message) || '扫描附近设备失败';
        finish([], message);
        if (err && err.code === 'LOCATION_DENIED') this.showLocationGuide();
      });
  },

  showLocationGuide() {
    if (this.guideShown) return;
    this.guideShown = true;
    wx.showModal({
      title: '需要位置权限',
      content: '扫描附近设备热点需要开启“位置信息”权限，请在设置中允许使用位置信息。',
      cancelText: '取消',
      confirmText: '去设置',
      success: (res) => {
        if (res.confirm) this.openPermissionSetting();
      },
      complete: () => {
        this.guideShown = false;
      },
    });
  },

  openPermissionSetting() {
    if (typeof wx.openSetting === 'function') {
      wx.openSetting({ complete: () => {} });
      return;
    }
    if (typeof wx.openAppAuthorizeSetting === 'function') {
      wx.openAppAuthorizeSetting({ fail: () => {} });
    }
  },

  onRescan() {
    this.autoScanned = true;
    this.startScan();
  },

  // iOS 不能在小程序里枚举附近热点；使用固定设备热点名直接连接，再检测当前连接的 WiFi。
  onConnectDefaultBoard() {
    if (this.scanPending || this.connectingBoard) return;
    const ssid = this.data.defaultBoardSsid;
    if (!ssid) return;
    this.autoScanned = true;
    this.connectingBoard = true;
    this.scanPending = true;
    this.setData({ scanning: true, scannedDevices: [], scanError: '', hasScanned: false });
    provision
      .connectToDeviceAp(ssid)
      .then(() => {
        this.connectingBoard = false;
        this.scanPending = false;
        this.startScan();
      })
      .catch((err) => {
        this.connectingBoard = false;
        this.scanPending = false;
        const message = (err && err.message) || '连接设备热点失败，请重试';
        this.setData({ scanning: false, hasScanned: true, scannedDevices: [], scanError: message });
        if (err && err.code === 'LOCATION_DENIED') this.showLocationGuide();
      });
  },

  onOpenSettings() {
    wx.navigateTo({
      url: '/pages/settings/index',
      fail: () => ome.toast('请到“我的-设置”中开启自动发现设备'),
    });
  },

  onPickDevice(e) {
    const ssid = e.currentTarget.dataset.ssid;
    if (!ssid) return;
    wx.navigateTo({
      url: `/pages/device-provision/index?ssid=${encodeURIComponent(ssid)}`,
      events: {
        provisionSuccess: (payload) => {
          if (payload) this.applyProvisionResult(payload);
        },
      },
    });
  },

  applyProvisionResult(payload) {
    const homeOptions = this.buildHomeOptions();
    const selection = this.resolveHomeSelection(this.data.defaultHomeName, homeOptions);
    this.setData({
      pendingProvision: {
        deviceSsid: payload.deviceSsid || '',
        sn: payload.sn || payload.deviceSsid || '',
        wifiSsid: payload.wifiSsid || '',
      },
      formOpen: true,
      deviceName: this.data.deviceName || '',
      homeOptions,
      homeName: selection.homeName,
      homeMode: selection.homeMode,
      submitting: false,
    });
  },

  onScan() {
    ome.toast('演示环境暂不调用摄像头，已模拟扫码添加');
  },

  onManual() {
    const homeOptions = this.buildHomeOptions();
    const selection = this.resolveHomeSelection(this.data.defaultHomeName, homeOptions);
    this.setData({
      formOpen: true,
      pendingProvision: null,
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
    let url = `/pages/fridge-model/index?mode=add&name=${encodeURIComponent(name)}&homeName=${encodeURIComponent(homeName)}`;
    const provisionInfo = this.data.pendingProvision;
    if (provisionInfo) {
      url += '&provisioned=1';
      if (provisionInfo.sn) url += `&sn=${encodeURIComponent(provisionInfo.sn)}`;
      if (provisionInfo.deviceSsid) url += `&deviceSsid=${encodeURIComponent(provisionInfo.deviceSsid)}`;
      if (provisionInfo.wifiSsid) url += `&wifiSsid=${encodeURIComponent(provisionInfo.wifiSsid)}`;
    }
    wx.navigateTo({ url });
  },
});
