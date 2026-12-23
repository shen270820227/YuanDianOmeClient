const ome = require('../../utils/ome');
const api = require('../../api/ome');
const { getToken } = require('../../utils/request');

Page({
  data: {
    id: '',
    broadcastOptions: ome.BROADCAST_OPTIONS,
    broadcast: 'expiry',
    nightMute: true,
    alertDoor: true,
    alertPower: true,
    alertAbnormal: true,
    imageConsent: true,
    voiceConsent: false,
    roommateAck: false,
  },

  onLoad(query) {
    this.setData({ id: (query && query.id) || '' });
  },

  targetDevice() {
    const list = ome.loadDevices();
    return (
      list.find((item) => item.id === this.data.id) ||
      ome.homeFridge()
    );
  },

  onShow() {
    if (!ome.guardLogin()) return;
    this.setData(ome.loadSettings());
    const fridge = this.targetDevice();
    if (getToken() && fridge) {
      api.getDeviceSetting(Number(fridge.id)).then((setting) => {
        if (!ome.isLoggedIn()) return;
        if (!setting) return;
        this.setData(ome.saveSettings({
          broadcast: setting.broadcast,
          nightMute: !!setting.nightMute,
          alertDoor: !!setting.alertDoor,
          alertPower: !!setting.alertPower,
          alertAbnormal: !!setting.alertAbnormal,
          imageConsent: !!setting.imageConsent,
          voiceConsent: !!setting.voiceConsent,
          roommateAck: !!setting.roommateAck,
        }));
      }).catch(() => {
        if (!ome.isLoggedIn()) ome.guardLogin();
      });
    }
  },

  persist(patch) {
    const next = ome.saveSettings({ ...ome.loadSettings(), ...patch });
    this.setData(next);
    const fridge = this.targetDevice();
    if (getToken() && fridge) {
      api.updateDeviceSetting({
        deviceId: Number(fridge.id),
        broadcast: next.broadcast,
        nightMute: next.nightMute,
        alertDoor: next.alertDoor,
        alertPower: next.alertPower,
        alertAbnormal: next.alertAbnormal,
        imageConsent: next.imageConsent,
        voiceConsent: next.voiceConsent,
        roommateAck: next.roommateAck,
      }).catch((err) => {
        ome.toast(typeof err === 'string' ? err : '设备设置保存失败');
      });
    }
  },

  onBroadcast(e) {
    this.persist({ broadcast: e.currentTarget.dataset.id });
  },

  onSwitch(e) {
    const { key } = e.currentTarget.dataset;
    this.persist({ [key]: !this.data[key] });
  },

  onRoommate() {
    wx.showModal({
      title: '同住人告知',
      content: '这台设备会在开关门时拍照识别食材。不上传原始影像，不录人脸。',
      confirmText: '已告知',
      success: (res) => {
        if (res.confirm) this.persist({ roommateAck: true });
      },
    });
  },
});
