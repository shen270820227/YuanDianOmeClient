const ome = require('../../utils/ome');

Page({
  data: {
    noticeHidden: false,
  },

  onShow() {
    this.setData({ noticeHidden: ome.loadOrderNoticeHidden() });
  },

  onCloseNotice() {
    ome.hideOrderNotice();
    this.setData({ noticeHidden: true });
  },

  onOpen(e) {
    wx.navigateTo({ url: e.currentTarget.dataset.url });
  },
});
