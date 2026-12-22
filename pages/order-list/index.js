const ome = require('../../utils/ome');

Page({
  data: {
    tab: 'all',
    tabs: [
      { id: 'all', name: '全部' },
      { id: 'unpaid', name: '待付款' },
      { id: 'shipping', name: '待发货' },
      { id: 'receiving', name: '待收货' },
      { id: 'done', name: '已完成' },
    ],
    list: [],
  },

  onShow() {
    if (!ome.requireLogin()) {
      wx.navigateBack({ fail: () => wx.switchTab({ url: '/pages/my/index' }) });
      return;
    }
    this.refresh();
  },

  refresh() {
    const list = ome
      .loadOrders()
      .map(ome.decorateOrder)
      .filter((item) => this.data.tab === 'all' || item.status === this.data.tab);
    this.setData({ list });
  },

  onTab(e) {
    this.setData({ tab: e.currentTarget.dataset.id }, () => this.refresh());
  },

  onOpen(e) {
    wx.navigateTo({ url: `/pages/order-detail/index?id=${e.currentTarget.dataset.id}` });
  },

  onStop() {},

  patchStatus(id, status, title) {
    ome.saveOrders(ome.loadOrders().map((item) => (item.id === id ? { ...item, status } : item)));
    ome.toast(title);
    this.refresh();
  },

  onPay(e) {
    this.patchStatus(e.currentTarget.dataset.id, 'shipping', '已支付');
  },

  onCancel(e) {
    this.patchStatus(e.currentTarget.dataset.id, 'cancelled', '订单已取消');
  },

  onConfirm(e) {
    this.patchStatus(e.currentTarget.dataset.id, 'done', '已确认收货');
  },

  onLogistics() {
    ome.toast('骑手正在配送');
  },

  onRebuy() {
    ome.toast('请前往对应买菜平台下单');
  },
});
