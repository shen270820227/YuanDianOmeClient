const ome = require('../../utils/ome');

Page({
  data: {
    list: [],
    editing: false,
    name: '',
    phone: '',
    region: '',
    detail: '',
  },

  onShow() {
    if (!ome.requireLogin()) {
      wx.navigateBack({ fail: () => wx.switchTab({ url: '/pages/my/index' }) });
      return;
    }
    this.refresh();
  },

  refresh() {
    this.setData({
      list: ome.loadAddresses().map((item) => ({ ...item, phoneText: ome.maskPhone(item.phone) })),
    });
  },

  onDefault(e) {
    const { id } = e.currentTarget.dataset;
    ome.saveAddresses(ome.loadAddresses().map((item) => ({ ...item, isDefault: item.id === id })));
    this.refresh();
  },

  onAdd() {
    this.setData({ editing: true, name: '', phone: '', region: '', detail: '' });
  },

  onCancel() {
    this.setData({ editing: false });
  },

  onName(e) {
    this.setData({ name: e.detail.value });
  },
  onPhone(e) {
    this.setData({ phone: e.detail.value });
  },
  onRegion(e) {
    this.setData({ region: e.detail.value });
  },
  onDetail(e) {
    this.setData({ detail: e.detail.value });
  },

  onSave() {
    const name = String(this.data.name || '').trim();
    const phone = String(this.data.phone || '').trim();
    const region = String(this.data.region || '').trim();
    const detail = String(this.data.detail || '').trim();
    if (!name || !ome.isPhone(phone) || !region || !detail) return ome.toast('请完整填写收货信息');
    const next = ome.loadAddresses();
    next.push({
      id: `addr-${Date.now()}`,
      name,
      phone,
      region,
      detail,
      isDefault: !next.length,
    });
    ome.saveAddresses(next);
    this.setData({ editing: false });
    this.refresh();
  },
});
