const ome = require('../../utils/ome');

const TITLES = {
  center: '账号中心',
  profile: '个人信息',
  security: '账号安全',
  realname: '实名认证',
  about: '关于',
  child: '儿童账号',
};

Page({
  data: {
    view: 'center',
    name: '',
    displayName: '',
    image: '',
    accountNo: 'YD10001',
    realnameVerified: false,
    childAccount: false,
    genderText: '未设置',
    birth: '',
    birthText: '未设置',
    phoneText: '',
  },

  onLoad(query) {
    this.setData({ view: query.view || 'center' });
  },

  onShow() {
    this.refresh();
  },

  refresh() {
    const info = ome.loadUser();
    const view = this.data.view || 'center';
    wx.setNavigationBarTitle({ title: TITLES[view] || '账号中心' });
    this.setData({
      name: info.name || '',
      displayName: ome.displayName(info.name),
      image: info.image || '',
      accountNo: info.accountNo || 'YD10001',
      realnameVerified: !!info.realnameVerified,
      childAccount: !!info.childAccount,
      genderText: ome.genderLabel(info.gender),
      birth: info.birth || '',
      birthText: ome.birthLabel(info.birth),
      phoneText: ome.maskPhone(info.phone),
    });
  },

  onOpen(e) {
    const { view } = e.currentTarget.dataset;
    wx.navigateTo({ url: `/pages/account/index?view=${view}` });
  },

  onLogout() {
    ome.logout();
    wx.switchTab({ url: '/pages/my/index' });
  },

  onAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      success: (res) => {
        const file = res.tempFiles && res.tempFiles[0];
        if (!file) return;
        ome.saveUser({ image: file.tempFilePath });
        ome.toast('已更换头像');
        this.refresh();
      },
    });
  },

  onName() {
    wx.showModal({
      title: '昵称',
      editable: true,
      placeholderText: '请输入昵称',
      content: this.data.name,
      success: (res) => {
        if (!res.confirm) return;
        ome.saveUser({ name: String(res.content || '').trim() });
        this.refresh();
      },
    });
  },

  onGender() {
    wx.showActionSheet({
      itemList: ['男', '女', '保密'],
      success: (res) => {
        const gender = ['男', '女', '保密'][res.tapIndex];
        if (!gender) return;
        ome.saveUser({ gender });
        this.refresh();
      },
    });
  },

  onBirth(e) {
    ome.saveUser({ birth: e.detail.value || '' });
    this.refresh();
  },

  onVerify() {
    wx.showModal({
      title: '实名认证',
      content: '演示环境将直接标记为已实名，不会采集证件信息。',
      success: (res) => {
        if (!res.confirm) return;
        ome.saveUser({ realnameVerified: true });
        ome.toast('已实名');
        this.refresh();
      },
    });
  },

  onToggleChild() {
    ome.saveUser({ childAccount: !this.data.childAccount });
    this.refresh();
  },
});
