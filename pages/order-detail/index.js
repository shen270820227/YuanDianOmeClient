const ome = require('../../utils/ome');

Page({
  data: {
    order: null,
    address: null,
  },

  onLoad(query) {
    this.orderId = query.id || '';
  },

  onShow() {
    if (!ome.requireLogin()) {
      wx.navigateBack({ fail: () => wx.switchTab({ url: '/pages/my/index' }) });
      return;
    }
    const order = ome.loadOrders().map(ome.decorateOrder).find((item) => item.id === this.orderId) || null;
    const raw = ome.loadAddresses().find((item) => item.isDefault) || ome.loadAddresses()[0];
    this.setData({
      order,
      address: raw ? { ...raw, phoneText: ome.maskPhone(raw.phone) } : null,
    });
  },
});
