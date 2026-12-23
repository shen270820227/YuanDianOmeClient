const ome = require('../../utils/ome');
const api = require('../../api/ome');
const { getToken } = require('../../utils/request');

Page({
  data: {
    authorized: false,
    list: [],
  },

  onLoad() {
    ome.guardLogin();
  },

  onShow() {
    if (!ome.guardLogin()) {
      this.setData({ authorized: false, list: [] });
      return;
    }
    this.setData({ authorized: true });
    if (!getToken()) {
      this.setData({ authorized: false, list: [] });
      ome.guardLogin();
      return;
    }
    api
      .getCouponList()
      .then((list) => {
        if (!ome.isLoggedIn()) {
          this.setData({ authorized: false, list: [] });
          ome.guardLogin();
          return;
        }
        this.setData({
          list: (list || []).map((item) => ({
            id: String(item.id),
            platform: item.platform,
            title: item.title,
            amount: item.amount,
            threshold: item.threshold,
            status: item.status,
            expire: Array.isArray(item.expireDate)
              ? item.expireDate.join('-')
              : item.expireDate || item.expire || '',
          })),
        });
      })
      .catch(() => {
        if (!ome.isLoggedIn()) {
          this.setData({ authorized: false, list: [] });
          ome.guardLogin();
        }
      });
  },

  onUse(e) {
    ome.toast(e.currentTarget.dataset.status === 'unused' ? '请前往对应买菜平台使用' : '优惠券已失效');
  },
});
