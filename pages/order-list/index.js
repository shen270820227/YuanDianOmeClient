const ome = require('../../utils/ome');
const api = require('../../api/ome');
const sync = require('../../utils/sync');
const { getToken } = require('../../utils/request');

Page({
  data: {
    authorized: false,
    tab: 'all',
    tabs: [
      { id: 'all', name: '全部' },
      { id: 'unpaid', name: '待付款' },
      { id: 'shipping', name: '待发货' },
      { id: 'receiving', name: '待收货' },
      { id: 'done', name: '已完成' },
    ],
    list: [],
    loading: false,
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
    this.syncAndRefresh();
  },

  syncAndRefresh() {
    if (!getToken()) {
      this.setData({ authorized: false, list: [] });
      ome.guardLogin();
      return;
    }
    this.setData({ loading: true });
    sync
      .syncFromServer()
      .then(() => this.refresh())
      .catch(() => {
        if (!ome.isLoggedIn()) {
          this.setData({ authorized: false, list: [] });
          ome.guardLogin();
          return;
        }
        this.refresh();
      })
      .then(() => this.setData({ loading: false }));
  },

  refresh() {
    const tab = this.data.tab || 'all';
    const list = ome
      .loadOrders()
      .map(ome.decorateOrder)
      .filter((item) => tab === 'all' || item.status === tab);
    this.setData({ list });
  },

  onTab(e) {
    const tab = (e.currentTarget.dataset.id || 'all');
    this.setData({ tab }, () => {
      this.refresh();
      // 如果本地还没有订单数据（例如首次进入同步未完成），切标签时再拉一次
      if (!this.data.list.length && getToken() && !this.data.loading) {
        this.syncAndRefresh();
      }
    });
  },

  onOpen(e) {
    if (!ome.guardLogin()) return;
    wx.navigateTo({ url: `/pages/order-detail/index?id=${e.currentTarget.dataset.id}` });
  },

  onStop() {},

  patchStatus(id, status, title, remote) {
    const applyLocal = () => {
      ome.saveOrders(ome.loadOrders().map((item) => (item.id === id ? { ...item, status } : item)));
      this.refresh();
    };
    if (!getToken() || !remote) {
      applyLocal();
      ome.toast(title);
      return;
    }
    wx.showLoading({ title: '处理中', mask: true });
    remote(Number(id))
      .then(() => {
        wx.hideLoading();
        // 接口成功就立即更新本地状态与页面，避免后续同步失败时界面无变化
        applyLocal();
        ome.toast(title);
        sync.syncFromServer().then(() => this.refresh()).catch(() => {});
      })
      .catch((err) => {
        wx.hideLoading();
        ome.toast(typeof err === 'string' ? err : '操作失败');
      });
  },

  onPay(e) {
    this.patchStatus(e.currentTarget.dataset.id, 'shipping', '已支付', api.payOrder);
  },

  onCancel(e) {
    this.patchStatus(e.currentTarget.dataset.id, 'cancelled', '订单已取消', api.cancelOrder);
  },

  onConfirm(e) {
    this.patchStatus(e.currentTarget.dataset.id, 'done', '已确认收货', api.confirmOrder);
  },

  onLogistics() {
    ome.toast('骑手正在配送');
  },

  onRebuy() {
    ome.toast('请前往对应买菜平台下单');
  },
});
