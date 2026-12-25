const config = require('../../config');
const provision = require('../../utils/provision');
const ome = require('../../utils/ome');

const STEP_DEFS = [
  { key: 'ap', title: '连接设备热点', desc: '手机切换到设备热点' },
  { key: 'send', title: '发送家庭 WiFi 信息', desc: '将 WiFi 名称和密码写入设备' },
  { key: 'home', title: '手机切回家庭 WiFi', desc: '恢复手机网络' },
  { key: 'verify', title: '确认设备联网', desc: '等待设备接入家庭网络' },
];

function safeDecode(value) {
  if (!value) return '';
  try {
    return decodeURIComponent(value);
  } catch (err) {
    return value;
  }
}

function buildSteps(activeIndex, activeState) {
  return STEP_DEFS.map((step, index) => {
    let state = 'pending';
    if (index < activeIndex) state = 'done';
    else if (index === activeIndex) state = activeState || 'active';
    return { ...step, state };
  });
}

Page({
  data: {
    deviceSsid: '',
    homeWifiSsid: '',
    homeWifiPassword: '',
    showPassword: false,
    phase: 'form',
    progressSteps: [],
    errorMessage: '',
    resultSn: '',
    submitting: false,
  },

  onLoad(query) {
    const deviceSsid = safeDecode(query && query.ssid) || '';
    if (!deviceSsid) {
      ome.toast('未识别到设备热点');
      setTimeout(() => wx.navigateBack(), 800);
      return;
    }
    wx.setNavigationBarTitle({ title: '设备配网' });
    this.setData({ deviceSsid, progressSteps: buildSteps(0, 'pending') });
    // 进入页面时手机还连着家庭 WiFi 的话，自动带入 WiFi 名称
    provision.getCurrentWifiSsid().then((ssid) => {
      if (!ssid || !this.data.deviceSsid || this.data.homeWifiSsid) return;
      if (ssid === this.data.deviceSsid || provision.isDeviceAp(ssid)) return;
      this.setData({ homeWifiSsid: ssid });
    });
  },

  onUnload() {
    this.runToken = (this.runToken || 0) + 1;
  },

  onSsidInput(e) {
    this.setData({ homeWifiSsid: e.detail.value });
  },

  onClearSsid() {
    this.setData({ homeWifiSsid: '' });
  },

  onPasswordInput(e) {
    this.setData({ homeWifiPassword: e.detail.value });
  },

  onTogglePassword() {
    this.setData({ showPassword: !this.data.showPassword });
  },

  onStart() {
    if (this.data.submitting) return;
    const ssid = String(this.data.homeWifiSsid || '').trim();
    const password = String(this.data.homeWifiPassword || '');
    if (!ssid) return ome.toast('请输入家庭 WiFi 名称');
    if (!password) return ome.toast('请输入 WiFi 密码');
    if (ssid === this.data.deviceSsid || provision.isDeviceAp(ssid)) {
      return ome.toast('家庭 WiFi 不能是设备热点，请输入家里的 WiFi 名称');
    }
    this.runProvision();
  },

  async runProvision() {
    const token = (this.runToken || 0) + 1;
    this.runToken = token;
    const deviceSsid = this.data.deviceSsid;
    const ssid = String(this.data.homeWifiSsid || '').trim();
    const password = String(this.data.homeWifiPassword || '');
    const settleDelay = (config.provision && config.provision.settleDelay) || 1200;
    const isCurrent = () => token === this.runToken;
    this.setData({
      phase: 'progress',
      submitting: true,
      errorMessage: '',
      resultSn: '',
      progressSteps: buildSteps(0, 'active'),
    });
    try {
      // 1. 手机连接到硬件热点
      await provision.connectToDeviceAp(deviceSsid);
      if (!isCurrent()) return;
      this.setData({ progressSteps: buildSteps(1, 'active') });

      // 2. 通过热点内的 HTTP 接口提交家庭 WiFi 信息，硬件收到后切换到家庭 WiFi
      const res = await provision.sendWifiToDevice({ ssid, password, deviceSsid });
      if (!isCurrent()) return;
      this.setData({ progressSteps: buildSteps(2, 'active') });

      // 3. 手机切回家庭 WiFi，恢复网络以便继续绑定设备
      await provision.wait(500);
      await provision.connectToHomeWifi(ssid, password);
      if (!isCurrent()) return;
      this.setData({ progressSteps: buildSteps(3, 'active') });

      // 4. 等待设备完成联网
      await provision.wait(settleDelay);
      if (!isCurrent()) return;
      const sn = (res && res.sn) || deviceSsid;
      this.setData({
        progressSteps: buildSteps(STEP_DEFS.length, 'done'),
        phase: 'success',
        submitting: false,
        resultSn: sn,
      });
    } catch (err) {
      if (!isCurrent()) return;
      const message = (err && err.message) || '配网失败，请检查后重试';
      const steps = (this.data.progressSteps || []).map((step) =>
        step.state === 'active' ? { ...step, state: 'error' } : step,
      );
      this.setData({
        progressSteps: steps,
        phase: 'error',
        submitting: false,
        errorMessage: message,
      });
      if (err && err.code === 'LOCATION_DENIED') this.showLocationGuide();
    }
  },

  showLocationGuide() {
    wx.showModal({
      title: '需要位置权限',
      content: '连接 WiFi 需要开启“位置信息”权限，请在设置中允许使用位置信息。',
      cancelText: '取消',
      confirmText: '去设置',
      success: (res) => {
        if (res.confirm && typeof wx.openSetting === 'function') {
          wx.openSetting({ complete: () => {} });
        }
      },
    });
  },

  onRetry() {
    if (this.data.submitting) return;
    this.runProvision();
  },

  onBackToScan() {
    wx.navigateBack();
  },

  onSuccessNext() {
    if (this.data.submitting) return;
    const payload = {
      deviceSsid: this.data.deviceSsid,
      sn: this.data.resultSn || this.data.deviceSsid,
      wifiSsid: String(this.data.homeWifiSsid || '').trim(),
      provisioned: true,
    };
    const channel = typeof this.getOpenerEventChannel === 'function' ? this.getOpenerEventChannel() : null;
    if (channel && typeof channel.emit === 'function') {
      channel.emit('provisionSuccess', payload);
    }
    wx.navigateBack();
  },
});
