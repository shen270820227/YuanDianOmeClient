const ome = require('../../utils/ome');

Page({
  data: {
    scanning: true,
  },

  onShow() {
    this.startScan();
  },

  onHide() {
    this.clearScan();
  },

  onUnload() {
    this.clearScan();
  },

  clearScan() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = 0;
    }
  },

  startScan() {
    this.clearScan();
    this.setData({ scanning: true });
    this.timer = setTimeout(() => {
      this.timer = 0;
      this.setData({ scanning: false });
    }, 2400);
  },

  onRescan() {
    this.startScan();
  },

  onScan() {
    ome.toast('演示环境暂不调用摄像头，已模拟扫码添加');
  },

  onManual() {
    wx.showActionSheet({
      itemList: ['冰箱', '其他设备'],
      success: (res) => {
        this.askName(res.tapIndex === 0);
      },
    });
  },

  askName(isFridge) {
    wx.showModal({
      title: '添加设备',
      editable: true,
      placeholderText: isFridge ? '设备名称，例如：厨房冰箱' : '设备名称，例如：门口摄像头',
      success: (res) => {
        if (!res.confirm) return;
        const name = String(res.content || '').trim();
        if (!name) return ome.toast('请输入设备名称');
        this.askPlace(name, isFridge);
      },
    });
  },

  askPlace(name, isFridge) {
    wx.showModal({
      title: '所在地点',
      editable: true,
      placeholderText: '默认我家，可填父母家等',
      content: '我家',
      success: (res) => {
        if (!res.confirm) return;
        ome.addDevice({
          name,
          homeName: String(res.content || '').trim() || '我家',
          isFridge,
        });
        ome.toast('设备添加成功');
        wx.navigateBack();
      },
    });
  },
});
