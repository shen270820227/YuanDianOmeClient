const ome = require('../../utils/ome');

Page({
  data: {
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

  onShow() {
    this.setData(ome.loadSettings());
  },

  persist(patch) {
    const next = ome.saveSettings({ ...ome.loadSettings(), ...patch });
    this.setData(next);
  },

  onBroadcast(e) {
    this.persist({ broadcast: e.currentTarget.dataset.id });
  },

  onSwitch(e) {
    const { key } = e.currentTarget.dataset;
    this.persist({ [key]: e.detail.value });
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
