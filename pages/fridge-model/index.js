const ome = require('../../utils/ome');
const api = require('../../api/ome');
const sync = require('../../utils/sync');
const { getToken } = require('../../utils/request');

const SPEC_FIELDS = [
  { key: 'brand', label: '品牌' },
  { key: 'doorType', label: '门体类型' },
  { key: 'color', label: '颜色' },
  { key: 'openType', label: '开门方式' },
];

const FOCUS_HOME_KEY = 'ome_space_focus_home_v1';
const HOME_FOCUS_KEY = 'ome_home_focus_home_v1';

function safeDecode(value) {
  if (!value) return '';
  try {
    return decodeURIComponent(value);
  } catch (err) {
    return value;
  }
}

Page({
  data: {
    id: 'ome-fridge',
    mode: 'edit',
    pendingName: '',
    pendingHomeName: '',
    pendingHomeId: '',
    pendingProvisioned: false,
    pendingSn: '',
    pendingDeviceSsid: '',
    pendingWifiSsid: '',
    submitting: false,
    selected: {},
    skuId: 'white',
    image: '',
    modelName: '',
    selectedText: '',
    groups: [],
    useServer: false,
    serverModels: [],
  },

  onLoad(query) {
    const mode = query && query.mode === 'add' ? 'add' : 'edit';
    const id = (query && query.id) || 'ome-fridge';
    if (mode === 'add') {
      const pendingName = safeDecode(query.name) || '冰箱';
      const pendingHomeName = safeDecode(query.homeName) || '我家';
      const pendingHomeId = safeDecode(query.homeId) || '';
      const pendingDeviceSsid = safeDecode(query.deviceSsid) || '';
      const pendingSn = safeDecode(query.sn) || pendingDeviceSsid;
      const pendingWifiSsid = safeDecode(query.wifiSsid) || '';
      const pendingProvisioned = query.provisioned === '1' || !!pendingSn;
      const selected = ome.selectionFromModel(ome.getFridgeModel('white'));
      this.setData(
        {
          id,
          mode,
          pendingName,
          pendingHomeName,
          pendingHomeId,
          pendingProvisioned,
          pendingSn,
          pendingDeviceSsid,
          pendingWifiSsid,
          selected,
        },
        () => this.refresh(),
      );
      if (getToken()) this.loadServerModels(null);
      return;
    }
    const device = ome.loadDevices().find((item) => item.id === id) || ome.homeFridge();
    const selected = ome.selectionFromModel(ome.getFridgeModel((device && device.modelId) || 'white'));
    this.setData({ id, mode, selected }, () => this.refresh());
    if (getToken()) this.loadServerModels(device);
  },

  loadServerModels(device) {
    api
      .getFridgeModels()
      .then((list) => {
        if (!Array.isArray(list) || !list.length) return;
        ome.saveServerModels(list);
        const models = list.map(ome.serverModelView);
        const current =
          models.find((item) => item.id === String((device && device.modelId) || '')) ||
          models.find((item) => item.skuCode && item.skuCode === (device && device.modelId)) ||
          models[0];
        this.setData(
          {
            serverModels: models,
            useServer: true,
            selected: {
              brand: current.brand,
              doorType: current.doorType,
              color: current.color,
              capacity: current.capacity,
              openType: current.openType,
            },
            skuId: current.id,
          },
          () => this.refresh()
        );
      })
      .catch(() => {});
  },

  refresh() {
    if (this.data.useServer) {
      const models = this.data.serverModels || [];
      const current = models.find((item) => item.id === String(this.data.skuId)) || models[0];
      if (!current) return;
      const picked = {
        brand: current.brand,
        doorType: current.doorType,
        color: current.color,
        capacity: current.capacity,
        openType: current.openType,
      };
      const groups = SPEC_FIELDS.map((field) => {
        const values = [];
        models.forEach((item) => {
          const value = item[field.key];
          if (value && !values.includes(value)) values.push(value);
        });
        return {
          key: field.key,
          label: field.label,
          options: values.map((value) => ({
            value,
            on: picked[field.key] === value,
            disabled: false,
          })),
        };
      });
      this.setData({
        selected: picked,
        skuId: current.id,
        image: current.image,
        modelName: ome.modelLabel(current),
        selectedText: SPEC_FIELDS.map((field) => picked[field.key]).join(' / '),
        groups,
      });
      return;
    }
    const view = ome.buildSpecView(this.data.selected);
    this.setData({
      selected: view.selected,
      skuId: view.sku.id,
      image: view.sku.image,
      modelName: ome.modelLabel(view.sku),
      selectedText: view.selectedText,
      groups: view.groups,
    });
  },

  onPick(e) {
    const { key, value } = e.currentTarget.dataset;
    const group = (this.data.groups || []).find((item) => item.key === key);
    const option = group && (group.options || []).find((item) => item.value === value);
    if (!option || option.disabled || option.on) return;
    if (this.data.useServer) {
      const models = this.data.serverModels || [];
      const next = { ...this.data.selected, [key]: value };
      const pool = models.filter((item) => item[key] === value);
      if (!pool.length) return;
      const exact = pool.filter((item) =>
        SPEC_FIELDS.every((field) => field.key === key || item[field.key] === next[field.key])
      );
      const chosen =
        exact.find((item) => item.capacity === next.capacity) ||
        exact[0] ||
        pool.find((item) => item.capacity === next.capacity) ||
        pool[0];
      this.setData(
        {
          selected: {
            brand: chosen.brand,
            doorType: chosen.doorType,
            color: chosen.color,
            capacity: chosen.capacity,
            openType: chosen.openType,
          },
          skuId: chosen.id,
        },
        () => this.refresh()
      );
      return;
    }
    const next = ome.applySpec(this.data.selected, key, value);
    this.setData({ selected: next.selected }, () => this.refresh());
  },

  onConfirm() {
    if (this.data.mode === 'add') {
      this.confirmAdd();
      return;
    }
    const device = ome.loadDevices().find((item) => item.id === this.data.id) || ome.homeFridge();
    const finishLocal = () => {
      const model = ome.applyFridgeModel(this.data.id, this.data.skuId);
      ome.toast(`已选${ome.modelLabel(model)}`);
      wx.navigateBack();
    };
    const finishRemote = () => {
      const latest = ome.loadDevices().find((item) => item.id === this.data.id) || device || {};
      const model = ome.getFridgeModel(latest.modelId);
      ome.toast(`已选${ome.modelLabel(model)}`);
      wx.navigateBack();
    };
    if (!getToken() || !device || !/^\d+$/.test(String(device.id))) {
      finishLocal();
      return;
    }
    if (this.data.useServer) {
      const modelId = Number(this.data.skuId);
      if (Number.isNaN(modelId)) {
        finishLocal();
        return;
      }
      api
        .updateDevice(Number(device.id), { name: device.name || '厨房冰箱', modelId })
        .then(() => sync.syncFromServer())
        .then(finishRemote)
        .catch((err) => ome.toast(typeof err === 'string' ? err : '选型保存失败'));
      return;
    }
    api
      .getFridgeModels()
      .then((list) => {
        const matched = (list || []).find((item) => item.skuCode === this.data.skuId) || (list || [])[0];
        if (!matched) return null;
        return api.updateDevice(Number(device.id), { name: device.name || '厨房冰箱', modelId: matched.id });
      })
      .then(() => sync.syncFromServer())
      .then(finishRemote)
      .catch((err) => ome.toast(typeof err === 'string' ? err : '选型保存失败'));
  },

  // 从添加设备进入：必须选好型号后才真正创建设备，并绑定到对应家庭
  confirmAdd() {
    if (this.data.submitting) return;
    if (!ome.guardLogin() || !getToken()) return;
    const name = String(this.data.pendingName || '冰箱').trim() || '冰箱';
    const homeName = String(this.data.pendingHomeName || '我家').trim() || '我家';
    const createDevice = (modelId) => {
      const payload = { name, homeName, fridge: true, room: '未分配' };
      if (modelId) payload.modelId = modelId;
      if (this.data.pendingProvisioned) {
        payload.provisioned = true;
        if (this.data.pendingWifiSsid) payload.wifiSsid = this.data.pendingWifiSsid;
        const sn = this.data.pendingSn || this.data.pendingDeviceSsid;
        if (sn) payload.sn = sn;
      }
      return api.createDevice(payload);
    };
    const finish = () => {
      const homes = ome.loadHomes();
      const home = homes.find((item) => item.name === homeName) || homes[0];
      if (home) {
        try {
          wx.setStorageSync(FOCUS_HOME_KEY, { homeId: String(home.id), homeName: home.name });
          wx.setStorageSync(HOME_FOCUS_KEY, { homeId: String(home.id), homeName: home.name });
        } catch (err) {
          // ignore
        }
      }
      this.setData({ submitting: false });
      ome.toast('设备添加成功');
      // 选型并添加成功后直接回到首页对应家庭，立即展示新冰箱
      wx.switchTab({
        url: '/pages/home/index',
        fail: () => wx.switchTab({ url: '/pages/space/index' }),
      });
    };
    const fail = (err) => {
      this.setData({ submitting: false });
      ome.toast(typeof err === 'string' ? err : '添加设备失败');
    };
    this.setData({ submitting: true });
    if (this.data.useServer) {
      const modelId = Number(this.data.skuId);
      (Number.isNaN(modelId) ? createDevice(null) : createDevice(modelId))
        .then(() => sync.syncFromServer())
        .then(finish)
        .catch(fail);
      return;
    }
    api
      .getFridgeModels()
      .then((list) => {
        const matched = (list || []).find((item) => item.skuCode === this.data.skuId) || (list || [])[0];
        return createDevice(matched ? matched.id : null);
      })
      .then(() => sync.syncFromServer())
      .then(finish)
      .catch(fail);
  },
});
