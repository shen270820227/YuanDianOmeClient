const ome = require('../../utils/ome');

const KIND = {
  milk: { kind: 'carton', h: 50 },
  sauce: { kind: 'bottle', h: 54 },
  egg: { kind: 'eggbox', h: 24 },
  yogurt: { kind: 'cup', h: 34 },
  leftover: { kind: 'box', h: 32 },
  lettuce: { kind: 'leaf', h: 36 },
  apple: { kind: 'fruit', h: 30 },
};

const SLOTS = {
  door: [
    { x: 22, z: 14, base: 86 },
    { x: 22, z: 14, base: 176 },
    { x: 96, z: 14, base: 86 },
  ],
  top: [
    { x: 16, z: -28, base: 76 },
    { x: 108, z: -46, base: 76 },
  ],
  middle: [
    { x: 12, z: -24, base: 152 },
    { x: 104, z: -42, base: 152 },
  ],
  drawer: [
    { x: 18, z: -18, base: 214 },
    { x: 96, z: -36, base: 214 },
  ],
};

function layoutFoods(list, zone) {
  const slots = SLOTS[zone];
  return list.map((food, index) => {
    const spec = KIND[food.id] || { kind: 'box', h: 34 };
    const slot = slots[Math.min(index, slots.length - 1)];
    const shift = index >= slots.length ? (index - slots.length + 1) * 16 : 0;
    return {
      ...food,
      kind: spec.kind,
      x: slot.x + shift,
      y: slot.base - spec.h,
      z: slot.z,
    };
  });
}

const HOME_STORAGE_KEY = 'space_homes_v3';
const DEVICE_STORAGE_KEY = 'space_devices_v3';

function loadHomeTabs() {
  let homes = wx.getStorageSync(HOME_STORAGE_KEY);
  const devices = wx.getStorageSync(DEVICE_STORAGE_KEY);
  if (!Array.isArray(homes) || !homes.length) {
    homes = [{ id: 'mine', name: '我家' }];
  }
  if (!homes.some((home) => home.id === 'mine')) {
    homes = [{ id: 'mine', name: '我家' }, ...homes];
  }
  const deviceList = Array.isArray(devices) ? devices : [];
  const usedHomeIds = new Set(deviceList.map((item) => item.homeId));
  return homes
    .filter((home) => home.id === 'mine' || usedHomeIds.has(home.id))
    .map((home) => ({ label: home.name, value: home.id }));
}

Page({
  data: {
    statusBarHeight: 20,
    activeTab: 'mine',
    tabs: [{ label: '我家', value: 'mine' }],
    doorFoods: [],
    cavityFoods: [],
    pendingCount: 0,
    riskCount: 0,
    itemCount: 0,
    selectedId: '',
    selected: null,
  },

  onLoad() {
    const { statusBarHeight } = wx.getWindowInfo();
    this.setData({ statusBarHeight });
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ value: 'home' });
    }
    const tabs = loadHomeTabs();
    const activeTab = tabs.some((tab) => tab.value === this.data.activeTab) ? this.data.activeTab : 'mine';
    this.setData({ tabs, activeTab }, () => this.refresh());
  },

  onTabChange(e) {
    const { value } = e.currentTarget.dataset;
    if (!value || value === this.data.activeTab) return;
    this.setData({ activeTab: value, selectedId: '' }, () => this.refresh(''));
  },

  refresh(selectedId) {
    const items = this.data.activeTab === 'mine' ? ome.loadItems() : [];
    const view = ome.buildFridge(items);
    const byZone = (zone) => view.items.filter((item) => item.zone === zone);
    const nextId = selectedId === undefined ? this.data.selectedId : selectedId;
    const selected = view.items.find((item) => item.id === nextId) || null;
    this.setData({
      doorFoods: layoutFoods(byZone('door'), 'door'),
      cavityFoods: [
        ...layoutFoods(byZone('top'), 'top'),
        ...layoutFoods(byZone('middle'), 'middle'),
        ...layoutFoods(byZone('drawer'), 'drawer'),
      ],
      pendingCount: view.pendingCount,
      riskCount: view.riskCount,
      itemCount: view.itemCount,
      selectedId: selected ? selected.id : '',
      selected,
    });
  },

  onFoodTap(e) {
    const { id } = e.currentTarget.dataset;
    this.refresh(id);
  },

  onPendingTap() {
    const pending = ome.loadItems().find((item) => item.pending);
    if (!pending) {
      wx.showToast({ title: '没有待确认的物品', icon: 'none' });
      return;
    }
    this.refresh(pending.id);
  },

  onFreezerTap() {
    wx.showToast({ title: '冷冻区目前只保留外形', icon: 'none' });
  },

  onConfirm() {
    const { selected } = this.data;
    if (!selected) return;
    const items = ome.loadItems().map((item) =>
      item.id === selected.id ? { ...item, pending: false } : item,
    );
    ome.saveItems(items);
    this.refresh(selected.id);
    wx.showToast({ title: '已确认', icon: 'success' });
  },

  onEditText(e) {
    const { selected } = this.data;
    if (!selected) return;
    const { field } = e.currentTarget.dataset;
    const isName = field === 'name';
    wx.showModal({
      title: isName ? '改名称' : '改分量',
      editable: true,
      content: selected[field],
      placeholderText: isName ? '例如：牛奶' : '例如：1盒',
      success: (res) => {
        if (!res.confirm) return;
        const value = (res.content || '').trim();
        if (!value) {
          wx.showToast({ title: '内容不能为空', icon: 'none' });
          return;
        }
        const items = ome.loadItems().map((item) =>
          item.id === selected.id ? { ...item, [field]: value, pending: false } : item,
        );
        ome.saveItems(items);
        this.refresh(selected.id);
      },
    });
  },

  onMove() {
    const { selected } = this.data;
    if (!selected) return;
    wx.showActionSheet({
      itemList: ome.ZONES.map((zone) => zone.name),
      success: (res) => {
        const zone = ome.ZONES[res.tapIndex];
        if (!zone) return;
        const items = ome.loadItems().map((item) =>
          item.id === selected.id ? { ...item, zone: zone.id } : item,
        );
        ome.saveItems(items);
        this.refresh(selected.id);
      },
    });
  },

  onFinish() {
    const { selected } = this.data;
    if (!selected) return;
    wx.showModal({
      title: '标记吃完',
      content: `把${selected.name}从冷藏区拿走？`,
      success: (res) => {
        if (!res.confirm) return;
        ome.saveItems(ome.loadItems().filter((item) => item.id !== selected.id));
        this.refresh('');
      },
    });
  },

  onThrow() {
    const { selected } = this.data;
    if (!selected) return;
    wx.showModal({
      title: '标记扔掉',
      content: `把${selected.name}从冷藏区清掉？`,
      success: (res) => {
        if (!res.confirm) return;
        ome.saveItems(ome.loadItems().filter((item) => item.id !== selected.id));
        this.refresh('');
      },
    });
  },

  onPhoto() {
    const { selected } = this.data;
    if (!selected) return;
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: () => {
        const items = ome.loadItems().map((item) =>
          item.id === selected.id ? { ...item, pending: false, placedText: '刚刚补录' } : item,
        );
        ome.saveItems(items);
        this.refresh(selected.id);
        wx.showToast({ title: '已补录', icon: 'success' });
      },
    });
  },

  onReset() {
    ome.resetItems();
    this.refresh('');
  },
});
