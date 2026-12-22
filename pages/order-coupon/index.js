const ome = require('../../utils/ome');

Page({
  data: {
    list: [],
  },

  onShow() {
    if (!ome.requireLogin()) {
      wx.navigateBack({ fail: () => wx.switchTab({ url: '/pages/my/index' }) });
      return;
    }
    this.setData({ list: ome.loadCoupons() });
  },

  onUse(e) {
    ome.toast(e.currentTarget.dataset.status === 'unused' ? '请前往对应买菜平台使用' : '优惠券已失效');
  },
});
