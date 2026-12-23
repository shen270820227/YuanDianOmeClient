const ome = require('../../utils/ome');
const api = require('../../api/ome');
const sync = require('../../utils/sync');
const { getToken } = require('../../utils/request');

Page({
  data: {
    authorized: false,
    noticeHidden: false,
  },

  onLoad() {
    ome.guardLogin();
  },

  onShow() {
    if (!ome.guardLogin()) {
      this.setData({ authorized: false });
      return;
    }
    this.setData({ authorized: true });
    const render = () =>
      this.setData({
        noticeHidden: !!ome.loadUserSettings().orderNoticeHidden || ome.loadOrderNoticeHidden(),
      });
    if (getToken()) {
      sync
        .syncFromServer()
        .then(render)
        .catch(() => {
          if (!ome.isLoggedIn()) {
            this.setData({ authorized: false });
            ome.guardLogin();
            return;
          }
          render();
        });
      return;
    }
    render();
  },

  onCloseNotice() {
    ome.hideOrderNotice();
    ome.saveUserSettings({ orderNoticeHidden: true });
    this.setData({ noticeHidden: true });
    if (getToken()) api.updateUserSetting({ orderNoticeHidden: true }).catch(() => {});
  },

  onOpen(e) {
    if (!ome.guardLogin()) return;
    wx.navigateTo({ url: e.currentTarget.dataset.url });
  },
});
