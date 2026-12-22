const ome = require('../../utils/ome');

Page({
  data: {
    id: 'ome-fridge',
    tab: 'status',
    name: '元点 Ome',
    room: '厨房',
    online: true,
    modelName: '',
  },

  onLoad(query) {
    this.setData({ id: query.id || 'ome-fridge' });
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const device = ome.loadDevices().find((item) => item.id === this.data.id) || ome.homeFridge() || {};
    const name = device.name || '元点 Ome';
    wx.setNavigationBarTitle({ title: name });
    wx.setNavigationBarColor({
      frontColor: '#000000',
      backgroundColor: this.data.tab === 'device' ? '#f3f4f6' : '#d7ebfb',
    });
    this.setData({
      name,
      room: device.room || '厨房',
      online: device.online !== false,
      modelName: ome.modelLabel(ome.getFridgeModel(device.modelId)),
    });
  },

  onTab(e) {
    this.setData({ tab: e.currentTarget.dataset.tab }, () => this.refresh());
  },

  onPickModel() {
    wx.navigateTo({ url: `/pages/fridge-model/index?id=${this.data.id}` });
  },

  onCalibrate() {
    wx.showModal({
      title: '视角校准',
      content: '开门拍一张后看三件事：门搁架有没有完整入镜，顶层搁架看不看得见，门口有没有被吊柜挡住。',
      confirmText: '记录基线',
      success: (res) => {
        if (res.confirm) ome.toast('已记录基线');
      },
    });
  },

  onDetect() {
    wx.showModal({
      title: '智能检测',
      content: '供电、网络、镜头和门开检测都正常。',
      confirmText: '知道了',
      showCancel: false,
    });
  },

  onNetwork() {
    ome.toast('厨房 2.4G · 良好');
  },

  onName() {
    wx.showModal({
      title: '设备名称',
      editable: true,
      placeholderText: '请输入设备名称',
      content: this.data.name,
      success: (res) => {
        if (!res.confirm) return;
        const name = String(res.content || '').trim();
        if (!name) return ome.toast('请输入设备名称');
        ome.saveDevicePatch(this.data.id, { name });
        this.refresh();
      },
    });
  },

  onRoom() {
    const rooms = ['厨房', '客厅', '餐厅', '阳台', '卧室', '自定义'];
    wx.showActionSheet({
      itemList: rooms,
      success: (res) => {
        const room = rooms[res.tapIndex];
        if (!room) return;
        if (room !== '自定义') {
          ome.saveDevicePatch(this.data.id, { room });
          this.refresh();
          return;
        }
        wx.showModal({
          title: '摆放位置',
          editable: true,
          placeholderText: '例如：厨房',
          content: this.data.room,
          success: (modalRes) => {
            if (!modalRes.confirm) return;
            const nextRoom = String(modalRes.content || '').trim();
            if (!nextRoom) return ome.toast('请输入摆放位置');
            ome.saveDevicePatch(this.data.id, { room: nextRoom });
            this.refresh();
          },
        });
      },
    });
  },

  onHelp(e) {
    wx.navigateTo({ url: `/pages/device-help/index?type=${e.currentTarget.dataset.type}&id=${this.data.id}` });
  },

  onFeature() {
    wx.navigateTo({ url: '/pages/device-feature/index' });
  },

  onUnbind() {
    wx.showModal({
      title: '解绑设备',
      content: '解绑后将无法继续查看该设备，确定解绑吗？',
      confirmText: '解绑',
      success: (res) => {
        if (!res.confirm) return;
        ome.saveDevices(ome.loadDevices().filter((item) => item.id !== this.data.id));
        ome.toast('已解绑');
        wx.switchTab({ url: '/pages/space/index' });
      },
    });
  },
});
