const ome = require('../../utils/ome');
const api = require('../../api/ome');
const sync = require('../../utils/sync');
const { getToken } = require('../../utils/request');

const DEFAULT_LATITUDE = 30.259244;
const DEFAULT_LONGITUDE = 120.130196;
const PIN_ICON = '/static/ome/location-pin.png';

// 从微信地图返回的地址中拆分「省市区」与「街道门牌」
function splitRegion(address) {
  const text = String(address || '').trim();
  if (!text) return { region: '', detail: '' };
  const match = text.match(/^(.*?(?:省|自治区|特别行政区))?(.*?(?:市|自治州|地区|盟))?(.*?(?:区|县|旗))?(.*)$/);
  if (!match) return { region: '', detail: text };
  return {
    region: `${match[1] || ''}${match[2] || ''}${match[3] || ''}`,
    detail: match[4] || '',
  };
}

function buildMarkers(latitude, longitude) {
  return [
    {
      id: 1,
      latitude,
      longitude,
      iconPath: PIN_ICON,
      width: 28,
      height: 35,
      anchor: { x: 0.5, y: 1 },
    },
  ];
}

function validCoord(latitude, longitude) {
  if (latitude === null || latitude === undefined || latitude === '') return false;
  if (longitude === null || longitude === undefined || longitude === '') return false;
  return Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude));
}

Page({
  data: {
    authorized: false,
    list: [],
    editing: false,
    editingId: '',
    name: '',
    phone: '',
    region: '',
    detail: '',
    latitude: DEFAULT_LATITUDE,
    longitude: DEFAULT_LONGITUDE,
    hasLocation: false,
    locationName: '',
    locationAddress: '',
    markers: [],
    isDefault: false,
    submitting: false,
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

  onToggleDefault() {
    if (this.data.isDefault && this.data.editingId) {
      const others = ome.loadAddresses().filter((item) => item.isDefault);
      if (others.length <= 1) {
        ome.toast('至少保留一个默认地址，可先将其他地址设为默认');
        return;
      }
    }
    this.setData({ isDefault: !this.data.isDefault });
  },

  onDefault(e) {
    const { id } = e.currentTarget.dataset;
    const list = ome.loadAddresses();
    const target = list.find((item) => String(item.id) === String(id));
    if (!target) return;
    if (target.isDefault) {
      ome.toast('该地址已是默认地址');
      return;
    }
    const applyLocal = () => {
      ome.saveAddresses(list.map((item) => ({ ...item, isDefault: String(item.id) === String(id) })));
      this.refresh();
    };
    if (!getToken()) {
      applyLocal();
      return;
    }
    const region = String(target.region || '').trim();
    const detail = String(target.detail || '').trim();
    const payload = {
      id: Number(id),
      name: target.name,
      mobile: target.phone,
      areaId: target.areaId || 330106,
      region,
      detailAddress: detail.indexOf(region) === 0 ? detail : `${region} ${detail}`.trim(),
      defaultStatus: true,
    };
    if (validCoord(target.latitude, target.longitude)) {
      payload.latitude = Number(target.latitude);
      payload.longitude = Number(target.longitude);
    }
    api
      .updateAddress(payload)
      .then(() => sync.syncFromServer())
      .then(() => this.refresh())
      .catch((err) => ome.toast(typeof err === 'string' ? err : '设置默认地址失败'));
  },

  onDelete(e) {
    const { id } = e.currentTarget.dataset;
    const target = ome.loadAddresses().find((item) => String(item.id) === String(id));
    if (!target) return;
    wx.showModal({
      title: '删除地址',
      content: `确定删除「${target.name} ${target.region} ${target.detail}」吗？`,
      confirmText: '删除',
      success: (res) => {
        if (!res.confirm) return;
        if (!getToken()) {
          this.removeLocalAddress(target);
          return;
        }
        api
          .deleteAddress(Number(id))
          .then(() => sync.syncFromServer())
          .then(() => {
            const remain = ome.loadAddresses();
            // 删除的是默认地址时，自动把第一条剩余地址设为默认，保证始终有默认地址
            if (target.isDefault && remain.length && !remain.some((item) => item.isDefault)) {
              const first = remain[0];
              const region = String(first.region || '').trim();
              const detail = String(first.detail || '').trim();
              const payload = {
                id: Number(first.id),
                name: first.name,
                mobile: first.phone,
                areaId: first.areaId || 330106,
                region,
                detailAddress: detail.indexOf(region) === 0 ? detail : `${region} ${detail}`.trim(),
                defaultStatus: true,
              };
              if (validCoord(first.latitude, first.longitude)) {
                payload.latitude = Number(first.latitude);
                payload.longitude = Number(first.longitude);
              }
              return api.updateAddress(payload).then(() => sync.syncFromServer());
            }
            return null;
          })
          .then(() => this.refresh())
          .catch((err) => ome.toast(typeof err === 'string' ? err : '删除失败'));
      },
    });
  },

  removeLocalAddress(target) {
    const remain = ome.loadAddresses().filter((item) => String(item.id) !== String(target.id));
    if (target.isDefault && remain.length && !remain.some((item) => item.isDefault)) {
      remain[0].isDefault = true;
    }
    ome.saveAddresses(remain);
    this.refresh();
  },

  onAdd() {
    const list = ome.loadAddresses();
    this.setData({
      editing: true,
      editingId: '',
      name: '',
      phone: '',
      region: '',
      detail: '',
      latitude: DEFAULT_LATITUDE,
      longitude: DEFAULT_LONGITUDE,
      hasLocation: false,
      locationName: '',
      locationAddress: '',
      markers: [],
      // 第一条地址，或当前没有默认地址时，默认勾选「设为默认地址」
      isDefault: !list.length || !list.some((item) => item.isDefault),
      submitting: false,
    });
  },

  onEdit(e) {
    const { id } = e.currentTarget.dataset;
    const target = ome.loadAddresses().find((item) => String(item.id) === String(id));
    if (!target) return;
    const hasLocation = validCoord(target.latitude, target.longitude);
    const latitude = hasLocation ? Number(target.latitude) : DEFAULT_LATITUDE;
    const longitude = hasLocation ? Number(target.longitude) : DEFAULT_LONGITUDE;
    this.setData({
      editing: true,
      editingId: String(target.id),
      name: target.name || '',
      phone: target.phone || '',
      region: target.region || '',
      detail: target.detail || '',
      latitude,
      longitude,
      hasLocation,
      locationName: '',
      locationAddress: '',
      markers: hasLocation ? buildMarkers(latitude, longitude) : [],
      isDefault: !!target.isDefault,
      submitting: false,
    });
  },

  onCancel() {
    this.setData({ editing: false, editingId: '', submitting: false });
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

  onChooseLocation() {
    if (!this.data.editing) return;
    const options = {
      success: (res) => this.applyLocation(res),
      fail: (err) => this.handleLocationFail(err),
    };
    if (this.data.hasLocation) {
      options.latitude = Number(this.data.latitude);
      options.longitude = Number(this.data.longitude);
    }
    wx.chooseLocation(options);
  },

  applyLocation(res) {
    const latitude = Number(res.latitude);
    const longitude = Number(res.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      ome.toast('未获取到有效位置，请重试');
      return;
    }
    const locationName = String(res.name || '').trim();
    const locationAddress = String(res.address || '').trim();
    const parsed = splitRegion(locationAddress);
    const currentRegion = String(this.data.region || '').trim();
    const currentDetail = String(this.data.detail || '').trim();
    const region = parsed.region || currentRegion;
    const street = parsed.detail || locationAddress;
    const poi = locationName && locationName !== region && street.indexOf(locationName) < 0 ? locationName : '';
    const detail = [poi, street].filter(Boolean).join(' ').trim() || currentDetail;
    this.setData({
      latitude,
      longitude,
      hasLocation: true,
      locationName: locationName || region,
      locationAddress,
      markers: buildMarkers(latitude, longitude),
      region,
      detail,
    });
  },

  handleLocationFail(err) {
    const message = String((err && err.errMsg) || '');
    if (message.indexOf('cancel') >= 0) return;
    if (/auth|deny|permission|privacy|authorize/i.test(message)) {
      wx.showModal({
        title: '无法使用地图选点',
        content: '请在设置中允许获取位置信息，用于地图选点选择收货地址。',
        confirmText: '去设置',
        success: (res) => {
          if (res.confirm) wx.openSetting();
        },
      });
      return;
    }
    ome.toast('地图选点失败，请稍后重试');
  },

  onSave() {
    if (this.data.submitting) return;
    const name = String(this.data.name || '').trim();
    const phone = String(this.data.phone || '').trim();
    const region = String(this.data.region || '').trim();
    const detail = String(this.data.detail || '').trim();
    if (!name || !ome.isPhone(phone) || !region || !detail) return ome.toast('请完整填写收货信息');
    const hasLocation = !!this.data.hasLocation;
    const latitude = hasLocation ? Number(this.data.latitude) : null;
    const longitude = hasLocation ? Number(this.data.longitude) : null;
    const editingId = this.data.editingId;
    const list = ome.loadAddresses();
    const isDefault = !!this.data.isDefault || (!editingId && !list.length);

    if (!getToken()) {
      if (editingId) {
        const next = list.map((item) => {
          if (String(item.id) !== String(editingId)) {
            return isDefault ? { ...item, isDefault: false } : item;
          }
          return { ...item, name, phone, region, detail, latitude, longitude, isDefault };
        });
        ome.saveAddresses(next);
      } else {
        const next = list.map((item) => (isDefault ? { ...item, isDefault: false } : item));
        next.push({
          id: `addr-${Date.now()}`,
          name,
          phone,
          region,
          detail,
          latitude,
          longitude,
          isDefault: isDefault || !list.length,
        });
        ome.saveAddresses(next);
      }
      this.setData({ editing: false, editingId: '' });
      this.refresh();
      return;
    }

    let areaId = 330106;
    if (editingId) {
      const target = list.find((item) => String(item.id) === String(editingId));
      if (target && target.areaId) areaId = target.areaId;
    }
    const payload = {
      name,
      mobile: phone,
      areaId,
      region,
      detailAddress: `${region} ${detail}`.trim(),
      defaultStatus: isDefault,
    };
    if (editingId) payload.id = Number(editingId);
    if (hasLocation) {
      payload.latitude = latitude;
      payload.longitude = longitude;
    }
    this.setData({ submitting: true });
    const request = editingId ? api.updateAddress(payload) : api.createAddress(payload);
    request
      .then(() => sync.syncFromServer())
      .then(() => {
        this.setData({ editing: false, editingId: '', submitting: false });
        this.refresh();
      })
      .catch((err) => {
        this.setData({ submitting: false });
        ome.toast(typeof err === 'string' ? err : '保存失败');
      });
  },
});
