const ome = require('../../utils/ome');
const api = require('../../api/ome');
const sync = require('../../utils/sync');
const { getToken } = require('../../utils/request');

function formatDateTime(value) {
  if (!value) return '';
  if (typeof value === 'string' && value.length >= 16) return value.replace('T', ' ').slice(0, 16);
  if (typeof value === 'number') {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    return `${day} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }
  return String(value).slice(0, 10);
}

Page({
  data: {
    order: null,
    address: null,
  },

  onLoad(query) {
    this.orderId = query.id || '';
    ome.guardLogin();
  },

  onShow() {
    if (!ome.guardLogin()) {
      this.setData({ order: null, address: null });
      return;
    }
    const render = (order) => {
      const addresses = ome.loadAddresses();
      const raw =
        (order && order.addressId && addresses.find((item) => String(item.id) === String(order.addressId))) ||
        addresses.find((item) => item.isDefault) ||
        addresses[0];
      this.setData({
        order,
        address: raw ? { ...raw, phoneText: ome.maskPhone(raw.phone) } : null,
      });
    };
    if (getToken() && this.orderId && /^\d+$/.test(String(this.orderId))) {
      sync
        .syncFromServer()
        .catch(() => null)
        .then(() => api.getOrder(Number(this.orderId)))
        .then((order) => render(ome.decorateOrder({
          id: String(order.id),
          platform: order.platform,
          status: order.status,
          freight: order.freight || 0,
          addressId: order.addressId != null ? String(order.addressId) : '',
          createdAt: formatDateTime(order.createTime),
          items: order.items || [],
        })))
        .catch(() => {
          if (!ome.isLoggedIn()) {
            this.setData({ order: null, address: null });
            ome.guardLogin();
            return;
          }
          render(ome.loadOrders().map(ome.decorateOrder).find((item) => item.id === this.orderId) || null);
        });
      return;
    }
    render(ome.loadOrders().map(ome.decorateOrder).find((item) => item.id === this.orderId) || null);
  },
});
