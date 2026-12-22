const ome = require('../../utils/ome');

Page({
  data: {
    view: 'home',
    devices: [],
    allDevices: [],
    paragraphs: [],
    action: '',
    toastText: '',
    records: [
      { title: '在线咨询', time: '昨天 15:20', desc: '咨询食材识别结果' },
      { title: '服务热线', time: '12-18 10:06', desc: '咨询已结束' },
    ],
  },

  onLoad(query) {
    this.query = query || {};
    this.setData({ view: query.view || 'home' });
  },

  onShow() {
    this.refresh();
  },

  helpDevices() {
    return ome.loadDevices().map((item) => ({
      id: item.id,
      name: item.name || '元点 Ome',
      room: item.room || '',
      icon: item.icon || '/static/ome/device-ome.png',
    }));
  },

  refresh() {
    const view = this.data.view;
    const allDevices = this.helpDevices();
    if (view === 'home') {
      wx.setNavigationBarTitle({ title: '帮助与服务' });
      this.setData({ devices: allDevices.slice(0, 4), allDevices });
      return;
    }
    if (view === 'history') {
      wx.setNavigationBarTitle({ title: '服务记录' });
      return;
    }
    if (view === 'devices') {
      wx.setNavigationBarTitle({ title: '设备问题' });
      this.setData({ allDevices });
      return;
    }
    const type = this.query.type || 'other';
    const name = this.query.name ? decodeURIComponent(this.query.name) : '';
    const topic =
      type === 'device' && name
        ? {
            title: name,
            paragraphs: [
              `${name} 可在开关门时识别冰箱内食材。`,
              '识别不准时，在首页待确认界面按放入时间核对可能的食材后再确认。',
              '网络、镜头和门开检测可在设备状态页查看。',
            ],
          }
        : ome.HELP_TOPICS[type] || ome.HELP_TOPICS.other;
    wx.setNavigationBarTitle({ title: topic.title });
    this.setData({
      paragraphs: topic.paragraphs,
      action: topic.action || '',
      toastText: topic.toast || '',
    });
  },

  onHistory() {
    wx.navigateTo({ url: '/pages/help/index?view=history' });
  },

  onDevices() {
    wx.navigateTo({ url: '/pages/help/index?view=devices' });
  },

  onTopic(e) {
    wx.navigateTo({ url: `/pages/help/index?view=topic&type=${e.currentTarget.dataset.type}` });
  },

  onDeviceTopic(e) {
    const name = encodeURIComponent(e.currentTarget.dataset.name || '元点 Ome');
    wx.navigateTo({ url: `/pages/help/index?view=topic&type=device&name=${name}` });
  },

  onAction() {
    ome.toast(this.data.toastText || '已收到');
  },
});
