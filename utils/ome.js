const ITEM_KEY = 'ome_fridge_items_v1';
const SETTING_KEY = 'ome_feature_settings_v1';

const ZONES = [
  { id: 'door', name: '门上柜' },
  { id: 'top', name: '顶层' },
  { id: 'middle', name: '中层' },
  { id: 'drawer', name: '果蔬抽屉' },
];

const RISK_MARK = {
  safe: '✓',
  soon: '!',
  high: '!',
};

const BROADCAST_OPTIONS = [
  { id: 'normal', name: '正常播报' },
  { id: 'expiry', name: '只提醒临期' },
  { id: 'quiet', name: '安静' },
  { id: 'off', name: '不主动播报' },
];

const DEFAULT_SETTINGS = {
  broadcast: 'expiry',
  nightMute: true,
  alertDoor: true,
  alertPower: true,
  alertAbnormal: true,
  imageConsent: true,
  voiceConsent: false,
  roommateAck: false,
};

function defaultItems() {
  return [
    { id: 'milk', name: '牛奶', zone: 'door', placedText: '昨天放入', portion: '1盒', risk: 'soon', pending: false },
    { id: 'sauce', name: '沙拉酱', zone: 'door', placedText: '12天前', portion: '半瓶', risk: 'safe', pending: false },
    { id: 'egg', name: '鸡蛋', zone: 'top', placedText: '3天前', portion: '6个', risk: 'safe', pending: false },
    { id: 'yogurt', name: '酸奶', zone: 'top', placedText: '昨天放入', portion: '2杯', risk: 'soon', pending: true },
    { id: 'leftover', name: '剩菜', zone: 'middle', placedText: '前天放入', portion: '1盒', risk: 'high', pending: false },
    { id: 'lettuce', name: '生菜', zone: 'middle', placedText: '3天前', portion: '1把', risk: 'soon', pending: false },
    { id: 'apple', name: '苹果', zone: 'drawer', placedText: '5天前', portion: '3个', risk: 'safe', pending: false },
  ];
}

function loadItems() {
  const stored = wx.getStorageSync(ITEM_KEY);
  if (!Array.isArray(stored)) {
    const items = defaultItems();
    wx.setStorageSync(ITEM_KEY, items);
    return items;
  }
  return stored;
}

function saveItems(items) {
  wx.setStorageSync(ITEM_KEY, items);
  return items;
}

function resetItems() {
  return saveItems(defaultItems());
}

function decorateItem(item) {
  return {
    ...item,
    riskMark: item.pending ? '?' : RISK_MARK[item.risk] || '!',
    riskClass: item.pending ? 'pending' : item.risk,
  };
}

function buildFridge(items) {
  const foods = items.map(decorateItem);
  const byZone = (zone) => foods.filter((item) => item.zone === zone);
  return {
    items: foods,
    doorFoods: byZone('door'),
    shelves: [
      { id: 'top', name: '顶层', drawer: false, foods: byZone('top') },
      { id: 'middle', name: '中层', drawer: false, foods: byZone('middle') },
      { id: 'drawer', name: '果蔬抽屉', drawer: true, foods: byZone('drawer') },
    ],
    pendingCount: foods.filter((item) => item.pending).length,
    riskCount: foods.filter((item) => item.risk === 'soon' || item.risk === 'high').length,
    itemCount: foods.length,
  };
}

function loadSettings() {
  const stored = wx.getStorageSync(SETTING_KEY);
  if (!stored || typeof stored !== 'object') {
    wx.setStorageSync(SETTING_KEY, DEFAULT_SETTINGS);
    return { ...DEFAULT_SETTINGS };
  }
  return { ...DEFAULT_SETTINGS, ...stored };
}

function saveSettings(settings) {
  const next = { ...DEFAULT_SETTINGS, ...settings };
  wx.setStorageSync(SETTING_KEY, next);
  return next;
}

module.exports = {
  ZONES,
  BROADCAST_OPTIONS,
  loadItems,
  saveItems,
  resetItems,
  buildFridge,
  loadSettings,
  saveSettings,
};
