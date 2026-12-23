const ome = require('../../utils/ome');
const api = require('../../api/ome');
const { getToken } = require('../../utils/request');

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
    if (!getToken()) return;
    api
      .getUserSetting()
      .then((setting) => {
        if (!setting) return;
        ome.saveUserSettings({
          notifyDevice: !!setting.notifyDevice,
          notifyOrder: !!setting.notifyOrder,
          notifySystem: !!setting.notifySystem,
          wechatPush: !!setting.wechatPush,
          videoAutoplay: setting.videoAutoplay || 'wlan',
          buttonSound: !!setting.buttonSound,
          buttonVibrate: !!setting.buttonVibrate,
          autoDiscover: !!setting.autoDiscover,
          familyRecommend: !!setting.familyRecommend,
          launchPage: setting.launchPage || 'home',
          region: setting.region || '中国',
          language: setting.language || 'zh-CN',
          orderNoticeHidden: !!setting.orderNoticeHidden,
        });
        this.refresh();
      })
      .catch(() => {});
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

  persist(patch) {
    ome.saveUserSettings(patch);
    this.refresh();
    if (!getToken()) return;
    api.updateUserSetting(patch).catch((err) => {
      ome.toast(typeof err === 'string' ? err : '设置保存失败');
    });
  },

  onSwitch(e) {
    const { key } = e.currentTarget.dataset;
    this.persist({ [key]: !this.data[key] });
  },

  onChoice(e) {
    const id = e.currentTarget.dataset.id;
    const key = this.data.choiceType === 'launch' ? 'launchPage' : this.data.choiceType === 'language' ? 'language' : 'videoAutoplay';
    this.persist({ [key]: id });
  },

  onScan() {
    ome.toast('演示环境暂不调用摄像头，已模拟扫一扫');
  },

  onUpdate() {
    ome.toast('已是最新版本');
  },
});
