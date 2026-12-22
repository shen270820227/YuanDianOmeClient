const ome = require('../../utils/ome');

const TITLES = {
  main: '设置',
  notify: '消息通知',
  wechat: '微信推送信息',
};

Page({
  data: {
    view: 'main',
    choiceType: 'video',
    videoText: '仅 WLAN',
    region: '中国',
    buttonSound: false,
    buttonVibrate: false,
    autoDiscover: true,
    familyRecommend: true,
    notifyDevice: true,
    notifyOrder: true,
    notifySystem: true,
    wechatPush: true,
    choiceOptions: [],
    choiceValue: '',
  },

  onLoad(query) {
    this.setData({
      view: query.view || 'main',
      choiceType: query.type || 'video',
    });
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const s = ome.loadUserSettings();
    const view = this.data.view;
    let title = TITLES[view] || '设置';
    let choiceOptions = [];
    let choiceValue = '';
    if (view === 'choice') {
      if (this.data.choiceType === 'launch') {
        title = '启动页设置';
        choiceOptions = ome.LAUNCH_OPTIONS;
        choiceValue = s.launchPage;
      } else if (this.data.choiceType === 'language') {
        title = '语言';
        choiceOptions = ome.LANGUAGE_OPTIONS;
        choiceValue = s.language;
      } else {
        title = '视频自动播放设置';
        choiceOptions = ome.VIDEO_OPTIONS;
        choiceValue = s.videoAutoplay;
      }
    }
    wx.setNavigationBarTitle({ title });
    this.setData({
      ...s,
      videoText: ome.optionName(ome.VIDEO_OPTIONS, s.videoAutoplay, '仅 WLAN'),
      choiceOptions,
      choiceValue,
    });
  },

  onOpen(e) {
    const { view, type } = e.currentTarget.dataset;
    const query = type ? `view=${view}&type=${type}` : `view=${view}`;
    wx.navigateTo({ url: `/pages/settings/index?${query}` });
  },

  onSwitch(e) {
    const { key } = e.currentTarget.dataset;
    ome.saveUserSettings({ [key]: !this.data[key] });
    this.refresh();
  },

  onChoice(e) {
    const id = e.currentTarget.dataset.id;
    const key = this.data.choiceType === 'launch' ? 'launchPage' : this.data.choiceType === 'language' ? 'language' : 'videoAutoplay';
    ome.saveUserSettings({ [key]: id });
    this.refresh();
  },

  onScan() {
    ome.toast('演示环境暂不调用摄像头，已模拟扫一扫');
  },

  onUpdate() {
    ome.toast('已是最新版本');
  },
});
