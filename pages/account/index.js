const ome = require('../../utils/ome');
const api = require('../../api/ome');
const { getToken } = require('../../utils/request');

const TITLES = {
  center: '账号中心',
  profile: '个人信息',
  security: '账号安全',
  mobile: '修改手机号',
  realname: '实名认证',
  about: '关于',
  child: '儿童账号',
};

Page({
  data: {
    authorized: false,
    view: 'center',
    name: '',
    displayName: '',
    image: '',
    accountNo: '',
    realnameVerified: false,
    childAccount: false,
    genderText: '未设置',
    birth: '',
    birthText: '未设置',
    phoneText: '',
    introduction: '',
    newPhone: '',
    smsCode: '',
    smsCooldown: 0,
    smsSending: false,
    submitting: false,
  },

  onUnload() {
    this.clearSmsTimer();
  },

  clearSmsTimer() {
    if (this.smsTimer) {
      clearInterval(this.smsTimer);
      this.smsTimer = null;
    }
  },

  onLoad(query) {
    this.setData({ view: query.view || 'center' });
    ome.guardLogin();
  },

  onShow() {
    if (!ome.guardLogin()) {
      this.setData({ authorized: false });
      return;
    }
    if (!getToken()) {
      this.setData({ authorized: false });
      ome.guardLogin();
      return;
    }
    this.setData({ authorized: true });
    const sync = require('../../utils/sync');
    sync
      .syncFromServer()
      .then(() => this.refresh())
      .catch(() => {
        if (!ome.isLoggedIn()) {
          this.setData({ authorized: false });
          ome.guardLogin();
          return;
        }
        this.refresh();
      });
  },

  refresh() {
    const info = ome.loadUser();
    const view = this.data.view || 'center';
    wx.setNavigationBarTitle({ title: TITLES[view] || '账号中心' });
    this.setData({
      name: info.name || '',
      displayName: ome.displayName(info.name),
      image: info.image || '',
      accountNo: info.accountNo || '未分配',
      realnameVerified: !!info.realnameVerified,
      childAccount: !!info.childAccount,
      genderText: ome.genderLabel(info.gender),
      birth: info.birth || '',
      birthText: ome.birthLabel(info.birth),
      phoneText: ome.maskPhone(info.phone),
      introduction: info.introduction || '',
    });
  },

  onOpen(e) {
    const { view } = e.currentTarget.dataset;
    wx.navigateTo({ url: `/pages/account/index?view=${view}` });
  },

  onLogout() {
    // 先清理本地会话并立即跳转，服务端登出请求异步兜底
    api.logout();
    ome.logout();
    wx.reLaunch({
      url: '/pages/login/login',
      fail: () => wx.switchTab({ url: '/pages/my/index' }),
    });
  },

  saveRemote(patch, payload) {
    const applyLocal = () => {
      ome.saveUser(patch);
      ome.toast('已保存');
      this.refresh();
    };
    if (!getToken()) {
      applyLocal();
      return;
    }
    if (payload) {
      wx.showLoading({ title: '保存中', mask: true });
      api
        .updateUser(payload)
        .then(() => {
          wx.hideLoading();
          applyLocal();
        })
        .catch((err) => {
          wx.hideLoading();
          ome.toast(typeof err === 'string' ? err : '保存失败');
        });
      return;
    }
    applyLocal();
  },

  onAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      success: (res) => {
        const file = res.tempFiles && res.tempFiles[0];
        if (!file) return;
        if (!getToken()) {
          ome.saveUser({ image: file.tempFilePath });
          ome.toast('已更换头像');
          this.refresh();
          return;
        }
        wx.showLoading({ title: '上传中', mask: true });
        api
          .uploadAvatar(file.tempFilePath)
          .then((url) => {
            wx.hideLoading();
            ome.saveUser({ image: url });
            ome.toast('已更换头像');
            this.refresh();
          })
          .catch((err) => {
            wx.hideLoading();
            ome.toast(typeof err === 'string' ? err : '头像上传失败');
          });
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
        const name = String(res.content || '').trim();
        if (!name) {
          ome.toast('请输入昵称');
          return;
        }
        this.saveRemote({ name }, { nickname: name });
      },
    });
  },

  onGender() {
    wx.showActionSheet({
      itemList: ['男', '女', '保密'],
      success: (res) => {
        const sheet = [
          { label: '男', sex: 1 },
          { label: '女', sex: 2 },
          { label: '保密', sex: 0 },
        ][res.tapIndex];
        if (!sheet) return;
        this.saveRemote({ gender: sheet.sex }, { sex: sheet.sex });
      },
    });
  },

  onBirth(e) {
    const birth = e.detail.value || '';
    if (!birth) return;
    const time = new Date(`${birth}T00:00:00`).getTime();
    this.saveRemote({ birth }, Number.isNaN(time) ? {} : { birthday: time });
  },

  onIntroduction() {
    wx.showModal({
      title: '简介',
      editable: true,
      placeholderText: '请输入个人简介',
      content: this.data.introduction,
      success: (res) => {
        if (!res.confirm) return;
        const introduction = String(res.content || '').trim();
        this.saveRemote({ introduction }, { introduction });
      },
    });
  },

  onChangeMobile() {
    this.setData({
      newPhone: '',
      smsCode: '',
      smsCooldown: 0,
      smsSending: false,
      submitting: false,
    });
    this.clearSmsTimer();
    wx.navigateTo({ url: '/pages/account/index?view=mobile' });
  },

  onNewPhone(e) {
    this.setData({ newPhone: e.detail.value });
  },

  onSmsCode(e) {
    this.setData({ smsCode: e.detail.value });
  },

  onSendCode() {
    if (this.data.smsSending || this.data.smsCooldown > 0) return;
    const phone = String(this.data.newPhone || '').trim();
    if (!ome.isPhone(phone)) return ome.toast('请输入正确的手机号');
    const info = ome.loadUser();
    if (phone === String(info.phone || '')) return ome.toast('新手机号不能与当前手机号相同');
    if (!getToken()) return ome.toast('请先登录');
    this.setData({ smsSending: true });
    api
      .sendSmsCode(phone, 2)
      .then(() => {
        this.setData({ smsSending: false, smsCooldown: 60 });
        ome.toast('验证码已发送');
        this.clearSmsTimer();
        this.smsTimer = setInterval(() => {
          const next = this.data.smsCooldown - 1;
          if (next <= 0) {
            this.clearSmsTimer();
            this.setData({ smsCooldown: 0 });
            return;
          }
          this.setData({ smsCooldown: next });
        }, 1000);
      })
      .catch((err) => {
        this.setData({ smsSending: false });
        ome.toast(typeof err === 'string' ? err : '验证码发送失败');
      });
  },

  onSubmitMobile() {
    if (this.data.submitting) return;
    const phone = String(this.data.newPhone || '').trim();
    const code = String(this.data.smsCode || '').trim();
    if (!ome.isPhone(phone)) return ome.toast('请输入正确的手机号');
    if (phone === String(ome.loadUser().phone || '')) return ome.toast('新手机号不能与当前手机号相同');
    if (!/^\d{4,6}$/.test(code)) return ome.toast('请输入正确的验证码');
    if (!getToken()) return ome.toast('请先登录');
    this.setData({ submitting: true });
    wx.showLoading({ title: '提交中', mask: true });
    api
      .updateMobile({ mobile: phone, code })
      .then(() => {
        wx.hideLoading();
        ome.saveUser({ phone });
        const sync = require('../../utils/sync');
        return sync.syncFromServer().catch(() => null);
      })
      .then(() => {
        wx.hideLoading();
        this.setData({ submitting: false });
        ome.toast('手机号已修改');
        wx.navigateBack({
          fail: () => wx.redirectTo({ url: '/pages/account/index?view=security' }),
        });
      })
      .catch((err) => {
        wx.hideLoading();
        this.setData({ submitting: false });
        ome.toast(typeof err === 'string' ? err : '修改失败');
      });
  },

  onVerify() {
    wx.showModal({
      title: '实名认证',
      content: '演示环境将直接标记为已实名，不会采集证件信息。',
      success: (res) => {
        if (!res.confirm) return;
        this.saveRemote({ realnameVerified: true }, { realnameVerified: true });
      },
    });
  },

  onToggleChild() {
    const childAccount = !this.data.childAccount;
    this.saveRemote({ childAccount }, { childAccount });
  },
});
