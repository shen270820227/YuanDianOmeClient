const ome = require('../../utils/ome');
const api = require('../../api/ome');
const sync = require('../../utils/sync');
const { getToken } = require('../../utils/request');

Page({
  data: {
    authorized: false,
    list: [],
    editing: false,
    name: '',
    phone: '',
    region: '',
    detail: '',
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
    if (getToken()) {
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
        });
    } else {
      this.setData({ authorized: false, list: [] });
      ome.guardLogin();
    }
  },

  refresh() {
    this.setData({
      list: ome.loadAddresses().map((item) => ({ ...item, phoneText: ome.maskPhone(item.phone) })),
    });
  },

  onDefault(e) {
    const { id } = e.currentTarget.dataset;
    const list = ome.loadAddresses();
    const target = list.find((item) => item.id === id);
    if (!target) return;
    const applyLocal = () => {
      ome.saveAddresses(list.map((item) => ({ ...item, isDefault: item.id === id })));
      this.refresh();
    };
    if (!getToken()) {
      applyLocal();
      return;
    }
    const region = String(target.region || '').trim();
    const detail = String(target.detail || '').trim();
    api
      .updateAddress({
        id: Number(id),
        name: target.name,
        mobile: target.phone,
        areaId: target.areaId || 330106,
        detailAddress: detail.indexOf(region) === 0 ? detail : `${region} ${detail}`.trim(),
        defaultStatus: true,
      })
      .then(() => sync.syncFromServer())
      .then(() => this.refresh())
      .catch((err) => ome.toast(typeof err === 'string' ? err : '设置默认地址失败'));
  },

  onDelete(e) {
    const { id } = e.currentTarget.dataset;
    const target = ome.loadAddresses().find((item) => item.id === id);
    if (!target) return;
    wx.showModal({
      title: '删除地址',
      content: `确定删除「${target.name} ${target.region} ${target.detail}」吗？`,
      confirmText: '删除',
      success: (res) => {
        if (!res.confirm) return;
        if (!getToken()) {
          ome.saveAddresses(ome.loadAddresses().filter((item) => item.id !== id));
          this.refresh();
          return;
        }
        api
          .deleteAddress(Number(id))
          .then(() => sync.syncFromServer())
          .then(() => this.refresh())
          .catch((err) => ome.toast(typeof err === 'string' ? err : '删除失败'));
      },
    });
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
    if (!getToken()) {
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
      return;
    }
    api
      .createAddress({
        name,
        mobile: phone,
        areaId: 330106,
        detailAddress: `${region} ${detail}`.trim(),
        defaultStatus: !ome.loadAddresses().length,
      })
      .then(() => sync.syncFromServer())
      .then(() => {
        this.setData({ editing: false });
        this.refresh();
      })
      .catch((err) => ome.toast(typeof err === 'string' ? err : '保存失败'));
  },
});
