const ITEM_KEY = 'ome_fridge_items_v3';
const ITEM_MAP_KEY = 'ome_fridge_items_by_home_v1';
const CALLOUT_POS_KEY = 'ome_callout_pos_v3';
const SETTING_KEY = 'ome_feature_settings_v1';
const USER_SETTING_KEY = 'ome_user_settings_v1';
const HOME_KEY = 'ome_homes_v1';
const DEVICE_KEY = 'ome_devices_v2';
const USER_KEY = 'ome_user_v2';
const ACCOUNT_KEY = 'ome_accounts_v2';
const MESSAGE_KEY = 'ome_messages_v2';
const ORDER_KEY = 'ome_orders_v2';
const ADDRESS_KEY = 'ome_order_addresses_v2';
const COUPON_KEY = 'ome_order_coupons_v2';
const ORDER_NOTICE_KEY = 'ome_order_notice_v1';
const MODEL_KEY = 'ome_fridge_models_v1';
const ASSET = '/static/ome';

const ZONES = [
  { id: 'door', name: '门上柜' },
  { id: 'top', name: '顶层' },
  { id: 'middle', name: '中层' },
  { id: 'drawer', name: '果蔬抽屉' },
];
const PORTION_AMOUNTS = ['半', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
const PORTION_UNITS = ['个', '盒', '瓶', '杯', '把', '袋', '包', '根', '块', '份'];
const FOOD_IDS = ['milk', 'sauce', 'egg', 'yogurt', 'leftover', 'lettuce', 'apple'];
const FOOD_CANDIDATES = {
  milk: ['牛奶', '酸奶', '豆浆'],
  sauce: ['沙拉酱', '番茄酱', '蛋黄酱'],
  egg: ['鸡蛋', '鸭蛋', '鹌鹑蛋'],
  yogurt: ['酸奶', '牛奶', '奶酪'],
  leftover: ['剩菜', '盒饭', '炒面'],
  lettuce: ['生菜', '油麦菜', '菠菜'],
  apple: ['苹果', '梨', '番茄'],
};
const FOOD_ICON_BY_NAME = {
  牛奶: 'milk',
  沙拉酱: 'sauce',
  鸡蛋: 'egg',
  酸奶: 'yogurt',
  剩菜: 'leftover',
  生菜: 'lettuce',
  苹果: 'apple',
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
const DEFAULT_USER_SETTINGS = {
  notifyDevice: true,
  notifyOrder: true,
  notifySystem: true,
  wechatPush: true,
  videoAutoplay: 'wlan',
  buttonSound: false,
  buttonVibrate: false,
  autoDiscover: true,
  familyRecommend: true,
  launchPage: 'home',
  region: '中国',
  language: 'zh-CN',
  orderNoticeHidden: false,
};
const VIDEO_OPTIONS = [
  { id: 'wlan', name: '仅 WLAN' },
  { id: 'always', name: '移动网络和 WLAN' },
  { id: 'off', name: '关闭' },
];
const LAUNCH_OPTIONS = [
  { id: 'home', name: '首页' },
  { id: 'space', name: '空间' },
  { id: 'my', name: '我的' },
];
const LANGUAGE_OPTIONS = [
  { id: 'zh-CN', name: '简体中文' },
  { id: 'en', name: 'English' },
];
const REMOVED_DEVICE_IDS = ['router-q2s', 'camera-living'];
const DEFAULT_USER = {
  loggedIn: false,
  name: '',
  image: '',
  gender: '',
  birth: '',
  accountNo: '',
  realnameVerified: false,
  childAccount: false,
  region: '',
  introduction: '',
  photos: [],
  city: '',
  star: '',
  phone: '',
};
const ORDER_STATUS = {
  unpaid: '待付款',
  shipping: '待发货',
  receiving: '待收货',
  done: '已完成',
  cancelled: '已取消',
};
const FRIDGE_LOOKS = {
  double: {
    body: { left: 0.182, right: 0.096, top: 0.065, bottom: 0.063 },
    image: `${ASSET}/fridge-white.jpg`,
    slots: {
      door: [{ x: 28, y: 15 }, { x: 28, y: 27 }, { x: 28, y: 45 }],
      top: [{ x: 58, y: 19 }, { x: 70, y: 19 }, { x: 64, y: 19 }],
      middle: [{ x: 58, y: 29 }, { x: 70, y: 29 }, { x: 64, y: 29 }],
      drawer: [{ x: 56, y: 46 }, { x: 68, y: 46 }],
    },
  },
  three: {
    body: { left: 0.125, right: 0.26, top: 0.081, bottom: 0.066 },
    image: `${ASSET}/fridge-steel.png`,
    slots: {
      door: [{ x: 24, y: 16 }, { x: 24, y: 27 }, { x: 24, y: 40 }],
      top: [{ x: 58, y: 21 }, { x: 68, y: 21 }, { x: 63, y: 21 }],
      middle: [{ x: 58, y: 29 }, { x: 68, y: 29 }, { x: 63, y: 29 }],
      drawer: [{ x: 54, y: 38 }, { x: 66, y: 38 }],
    },
  },
  french: {
    body: { left: 0.1, right: 0.017, top: 0.112, bottom: 0.058 },
    image: `${ASSET}/fridge-french.jpg`,
    slots: {
      door: [{ x: 22, y: 16 }, { x: 78, y: 16 }, { x: 22, y: 29 }],
      top: [{ x: 50, y: 22 }, { x: 58, y: 22 }, { x: 42, y: 22 }],
      middle: [{ x: 50, y: 30 }, { x: 58, y: 30 }, { x: 42, y: 30 }],
      drawer: [{ x: 42, y: 51 }, { x: 58, y: 51 }],
    },
  },
};
const FRIDGE_BRANDS = ['元点', '海岚', '澄川'];
const FRIDGE_DOORS = [
  {
    key: 'double',
    doorType: '上下双门',
    colors: ['白色', '不锈钢银'],
    openTypes: ['左开门', '右开门'],
    capacities: [
      { capacity: '186升', fridgeCapacity: '128升', freezerCapacity: '58升', size: '595 × 600 × 1720 毫米' },
      { capacity: '218升', fridgeCapacity: '152升', freezerCapacity: '66升', size: '595 × 630 × 1860 毫米' },
    ],
  },
  {
    key: 'three',
    doorType: '三门',
    colors: ['白色', '不锈钢银'],
    openTypes: ['左开门', '右开门'],
    capacities: [
      { capacity: '256升', fridgeCapacity: '168升', freezerCapacity: '88升', size: '600 × 650 × 1900 毫米' },
      { capacity: '301升', fridgeCapacity: '198升', freezerCapacity: '103升', size: '600 × 680 × 1910 毫米' },
    ],
  },
  {
    key: 'french',
    doorType: '法式多门',
    colors: ['白色', '深灰色'],
    openTypes: ['对开门'],
    capacities: [
      { capacity: '320升', fridgeCapacity: '210升', freezerCapacity: '110升', size: '830 × 700 × 1890 毫米' },
      { capacity: '416升', fridgeCapacity: '268升', freezerCapacity: '148升', size: '830 × 720 × 1910 毫米' },
    ],
  },
];
const SPEC_FIELDS = [
  { key: 'brand', label: '品牌' },
  { key: 'doorType', label: '门体类型' },
  { key: 'color', label: '颜色' },
  { key: 'openType', label: '开门方式' },
];
const LEGACY_IDS = {
  '元点|上下双门|白色|218升|左开门': 'white',
  '海岚|三门|不锈钢银|256升|左开门': 'steel',
  '澄川|法式多门|深灰色|320升|对开门': 'french',
};
const HELP_TOPICS = {
  install: {
    title: '安装进度',
    paragraphs: ['购买设备后，安装安排会显示在这里。', '当前没有进行中的安装单。设备已在家中时，可直接到空间页查看。'],
  },
  online: {
    title: '在线客服',
    paragraphs: ['可咨询食材识别、订单和账号问题。', '服务时间 9:00–21:00。演示环境不会接入真实客服。'],
    action: '发起咨询',
    toast: '客服将尽快回复',
  },
  hotline: {
    title: '服务热线',
    paragraphs: ['服务热线用于安装、维修和识别问题咨询。', '演示环境暂不拨出电话。'],
    action: '拨打热线',
    toast: '演示环境暂不拨出电话',
  },
  login: {
    title: '登录注册',
    paragraphs: ['使用手机号注册，密码至少 6 位。', '登录后可查看冰箱食材、订单和账号资料。'],
  },
  device: {
    title: '设备管理',
    paragraphs: ['在空间页查看已添加的冰箱。', '点进设备后，可修改名称、摆放位置、播报和提醒。'],
  },
  other: {
    title: '其他功能',
    paragraphs: ['首页查看冰箱食材，点开卡片可改名称、分量和位置。', '我的订单可查看买菜平台订单，设置里可调整通知和启动页。'],
  },
};

let pendingPrompted = false;

function pad(value) {
  return String(value).padStart(2, '0');
}

function daysAgoAt(days, hour, minute) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, minute, 0, 0);
  return date.getTime();
}

function inferPlacedAt(item) {
  if (item.placedAt) return item.placedAt;
  const text = item.placedText || '';
  if (text.includes('刚刚')) return Date.now();
  if (text.includes('昨天')) return daysAgoAt(1, 19, 20);
  if (text.includes('前天')) return daysAgoAt(2, 18, 40);
  const match = text.match(/(\d+)\s*天/);
  if (match) return daysAgoAt(Number(match[1]), 9, 10);
  return Date.now();
}

function formatPlaced(placedAt) {
  const date = new Date(placedAt);
  return {
    placedAt,
    placedTime: `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };
}

function load(key, fallback) {
  try {
    const stored = wx.getStorageSync(key);
    if (stored === '' || stored === undefined || stored === null) return fallback;
    return stored;
  } catch (err) {
    return fallback;
  }
}

function save(key, value) {
  wx.setStorageSync(key, value);
  return value;
}

function defaultCandidates(item) {
  const list = FOOD_CANDIDATES[item.id] || [item.name];
  if (item.name && !list.includes(item.name)) return [item.name].concat(list);
  return list.slice();
}

function iconIdByName(name, fallback) {
  return FOOD_ICON_BY_NAME[name] || fallback || 'leftover';
}

function foodIcon(iconId) {
  return FOOD_IDS.includes(iconId) ? `${ASSET}/food-${iconId}.png` : `${ASSET}/food-leftover.png`;
}

function unknownFoodIcon() {
  return `${ASSET}/food-unknown.png`;
}

function normalizeItem(item) {
  const next = { ...item, ...formatPlaced(inferPlacedAt(item)) };
  if (next.pending) {
    next.candidates = Array.isArray(next.candidates) && next.candidates.length ? next.candidates : defaultCandidates(next);
  }
  if (!next.iconId) next.iconId = iconIdByName(next.name, next.id);
  return next;
}

let activeHomeId = '';

function setActiveHome(homeId) {
  if (homeId != null && homeId !== '') activeHomeId = String(homeId);
  return activeHomeId;
}

function defaultHomeId() {
  const homes = loadHomes();
  return homes[0] ? String(homes[0].id) : 'mine';
}

function resolveItemsHomeId(homeId) {
  if (homeId != null && homeId !== '') return String(homeId);
  return activeHomeId || defaultHomeId();
}

function readItemMap() {
  const stored = load(ITEM_MAP_KEY, null);
  if (stored && typeof stored === 'object' && !Array.isArray(stored)) return { ...stored };
  return {};
}

function writeItemMap(map) {
  save(ITEM_MAP_KEY, map);
}

function loadItems(homeId) {
  const target = resolveItemsHomeId(homeId);
  const map = readItemMap();
  let source = Array.isArray(map[target]) ? map[target] : null;
  if (!source) {
    // 兼容旧版本单家庭缓存：只在存在旧数据且目标为默认冰箱所在家庭时迁移一次
    const legacy = load(ITEM_KEY, null);
    const fridge = homeFridge();
    const legacyHome = fridge && fridge.homeId ? String(fridge.homeId) : defaultHomeId();
    if (Array.isArray(legacy) && target === legacyHome) {
      source = legacy;
    } else {
      source = [];
    }
  }
  const next = source.map(normalizeItem);
  map[target] = next;
  writeItemMap(map);
  return next;
}

function saveItems(items, homeId) {
  const target = resolveItemsHomeId(homeId);
  const map = readItemMap();
  const next = (items || []).map(normalizeItem);
  map[target] = next;
  writeItemMap(map);
  return next;
}

function decorateItem(item, index) {
  const mark = { safe: '✓', soon: '!', high: '!' };
  const statusText = item.pending ? '待确认' : item.risk === 'soon' || item.risk === 'high' ? '临期' : '正常';
  const iconId = item.iconId || item.id;
  return {
    ...item,
    riskMark: item.pending ? '?' : mark[item.risk] || '!',
    riskClass: item.pending ? 'pending' : item.risk,
    statusText,
    photo: item.imageUrl || '',
    icon: item.pending ? unknownFoodIcon() : foodIcon(iconId),
    statusIcon: item.pending
      ? `${ASSET}/status-pending.png`
      : item.risk === 'soon' || item.risk === 'high'
        ? `${ASSET}/status-soon.png`
        : `${ASSET}/status-ok.png`,
    zoneName: (ZONES.find((zone) => zone.id === item.zone) || {}).name || '',
    side: index % 2 ? 'right' : 'left',
  };
}

function skuKey(item) {
  return [item.brand, item.doorType, item.color, item.capacity, item.openType].join('|');
}

function buildFridgeModels() {
  const list = [];
  FRIDGE_BRANDS.forEach((brand) => {
    FRIDGE_DOORS.forEach((door) => {
      const look = FRIDGE_LOOKS[door.key];
      door.colors.forEach((color) => {
        door.capacities.forEach((cap) => {
          door.openTypes.forEach((openType) => {
            const draft = {
              brand,
              doorType: door.doorType,
              color,
              capacity: cap.capacity,
              fridgeCapacity: cap.fridgeCapacity,
              freezerCapacity: cap.freezerCapacity,
              size: cap.size,
              openType,
              body: look.body,
              image: look.image,
              slots: look.slots,
            };
            const key = skuKey(draft);
            list.push({
              ...draft,
              id: LEGACY_IDS[key] || key,
              name: `${cap.capacity}${door.doorType}`,
            });
          });
        });
      });
    });
  });
  return list;
}

const FRIDGE_MODELS = buildFridgeModels();

function doorLookKey(doorType) {
  const text = String(doorType || '');
  if (text.includes('上下') || text.includes('双门')) return 'double';
  if (text.includes('三门')) return 'three';
  return 'french';
}

function serverModelView(model) {
  const key = doorLookKey(model.doorType);
  const look = FRIDGE_LOOKS[key] || FRIDGE_LOOKS.french;
  return {
    id: String(model.id),
    skuCode: model.skuCode || '',
    brand: model.brand || '',
    doorType: model.doorType || '',
    color: model.color || '',
    capacity: model.capacity || '',
    fridgeCapacity: model.fridgeCapacity || '',
    freezerCapacity: model.freezerCapacity || '',
    size: model.size || '',
    openType: model.openType || '',
    imageUrl: model.imageUrl || '',
    image: model.imageUrl || look.image,
    body: look.body,
    slots: look.slots,
    name: `${model.capacity || ''}${model.doorType || ''}`,
  };
}

function loadServerModels() {
  const stored = load(MODEL_KEY, null);
  return Array.isArray(stored) ? stored : [];
}

function saveServerModels(list) {
  return save(MODEL_KEY, Array.isArray(list) ? list : []);
}

function matchFridgeModel(modelId) {
  const local = FRIDGE_MODELS.find((item) => item.id === modelId);
  if (local) return local;
  const server = loadServerModels()
    .map(serverModelView)
    .find((item) => item.id === String(modelId) || (item.skuCode && item.skuCode === modelId));
  return server || null;
}

function isFridgeDevice(device) {
  return !!device && (device.kind === 'ome' || device.kind === 'fridge' || device.id === 'ome-fridge');
}

function getFridgeModel(modelId) {
  return matchFridgeModel(modelId) || FRIDGE_MODELS.find((item) => item.id === 'white') || FRIDGE_MODELS[0];
}

function modelLabel(model) {
  const item = model || getFridgeModel('white');
  return `${item.brand} ${item.doorType}`;
}

function doorSpec(doorType) {
  return FRIDGE_DOORS.find((item) => item.doorType === doorType) || FRIDGE_DOORS[0];
}

function normalizeSelection(selected) {
  const door = doorSpec(selected && selected.doorType);
  const next = {
    brand: FRIDGE_BRANDS.includes(selected && selected.brand) ? selected.brand : FRIDGE_BRANDS[0],
    doorType: door.doorType,
    color: selected && selected.color,
    capacity: selected && selected.capacity,
    openType: selected && selected.openType,
  };
  if (!door.colors.includes(next.color)) next.color = door.colors[0];
  if (!door.openTypes.includes(next.openType)) next.openType = door.openTypes[0];
  return next;
}

function selectionFromModel(model) {
  const item = model || getFridgeModel('white');
  return {
    brand: item.brand,
    doorType: item.doorType,
    color: item.color,
    capacity: item.capacity,
    openType: item.openType,
  };
}

function findSku(selected) {
  const picked = normalizeSelection(selected || {});
  const matched = FRIDGE_MODELS.filter((sku) => SPEC_FIELDS.every((field) => sku[field.key] === picked[field.key]));
  if (!matched.length) return null;
  return matched.find((sku) => sku.capacity === picked.capacity) || matched[0];
}

function applySpec(selected, key, value) {
  const current = normalizeSelection(selected || {});
  const door = doorSpec(current.doorType);
  if (key === 'openType' && !door.openTypes.includes(value)) {
    const sku = findSku(current) || getFridgeModel('white');
    return { selected: selectionFromModel(sku), sku };
  }
  if (key === 'color' && !door.colors.includes(value)) {
    const sku = findSku(current) || getFridgeModel('white');
    return { selected: selectionFromModel(sku), sku };
  }
  const next = normalizeSelection({ ...current, [key]: value });
  const sku = findSku(next) || getFridgeModel('white');
  return { selected: selectionFromModel(sku), sku };
}

function buildSpecView(selected) {
  const current = findSku(selected) || getFridgeModel('white');
  const picked = selectionFromModel(current);
  const door = doorSpec(picked.doorType);
  return {
    sku: current,
    selected: picked,
    selectedText: SPEC_FIELDS.map((field) => picked[field.key]).join(' / '),
    groups: SPEC_FIELDS.map((field) => {
      const values = [];
      if (field.key === 'openType') {
        door.openTypes.forEach((value) => values.push(value));
      } else if (field.key === 'color') {
        door.colors.forEach((value) => values.push(value));
      } else if (field.key === 'doorType') {
        FRIDGE_DOORS.forEach((item) => values.push(item.doorType));
      } else if (field.key === 'brand') {
        FRIDGE_BRANDS.forEach((value) => values.push(value));
      }
      return {
        key: field.key,
        label: field.label,
        options: values.map((value) => ({
          value,
          on: picked[field.key] === value,
          disabled: false,
        })),
      };
    }),
    params: [
      { label: '品牌', value: current.brand },
      { label: '门体类型', value: current.doorType },
      { label: '颜色', value: current.color },
      { label: '冷藏容量', value: current.fridgeCapacity },
      { label: '冷冻容量', value: current.freezerCapacity },
      { label: '外形尺寸', value: current.size },
      { label: '开门方式', value: current.openType },
    ],
  };
}

function loadHomes() {
  const stored = load(HOME_KEY, null);
  if (!Array.isArray(stored) || !stored.length) {
    const next = [{ id: 'mine', name: '我家' }];
    save(HOME_KEY, next);
    return next;
  }
  return stored;
}

function saveHomes(homes) {
  return save(HOME_KEY, homes);
}

function loadDevices() {
  const stored = load(DEVICE_KEY, null);
  let list = Array.isArray(stored) ? stored : [];
  // 产品只有冰箱设备，过滤历史缓存中误添加的摄像头设备
  list = list.filter((item) => !REMOVED_DEVICE_IDS.includes(item.id) && item.kind !== 'camera');
  list = list.map((item) => {
    if (!isFridgeDevice(item)) {
      return { ...item, icon: item.icon || `${ASSET}/device-camera.png` };
    }
    const model = matchFridgeModel(item.modelId);
    return {
      ...item,
      kind: item.kind === 'fridge' ? 'fridge' : 'ome',
      modelId: model ? model.id : item.modelId || 'white',
      icon: `${ASSET}/device-ome.png`,
      homeDisplay: item.homeDisplay === true || (item.homeDisplay !== false && item.id === 'ome-fridge'),
    };
  });
  save(DEVICE_KEY, list);
  return list;
}

function saveDevices(list) {
  return save(DEVICE_KEY, list);
}

function saveDevicePatch(deviceId, patch) {
  return saveDevices(loadDevices().map((item) => (item.id === deviceId ? { ...item, ...patch } : item)));
}

function homeFridge(homeId) {
  const list = loadDevices();
  if (homeId != null && homeId !== '') {
    const inHome = list.filter((item) => isFridgeDevice(item) && String(item.homeId) === String(homeId));
    return inHome.find((item) => item.homeDisplay) || inHome[0];
  }
  return (
    list.find((item) => item.homeDisplay && isFridgeDevice(item)) ||
    list.find((item) => isFridgeDevice(item) && item.homeId === 'mine') ||
    list.find((item) => isFridgeDevice(item))
  );
}

function applyFridgeModel(deviceId, modelId) {
  const model = getFridgeModel(modelId);
  const list = loadDevices();
  const target = list.find((item) => item.id === deviceId);
  const targetHome = target ? String(target.homeId) : '';
  const next = list.map((item) => {
    if (item.id === deviceId) return { ...item, modelId: model.id, homeDisplay: true };
    if (isFridgeDevice(item) && (!targetHome || String(item.homeId) === targetHome)) {
      return { ...item, homeDisplay: false };
    }
    return item;
  });
  saveDevices(next);
  return model;
}

// 首页按家庭展示导航栏：有几个家庭就展示几个标签
function homeTabs() {
  const homes = loadHomes();
  return homes.map((home) => ({ label: home.name, value: String(home.id) }));
}

function spaceTabs() {
  return [
    { label: '设备', value: 'device' },
    ...loadHomes().map((home) => ({ label: home.name, value: home.id })),
  ];
}

function placeFoods(foods, fridge) {
  const used = {};
  const targetFridge = fridge || homeFridge();
  const zoneSlots = getFridgeModel(targetFridge && targetFridge.modelId).slots;
  return foods.map((item) => {
    const zone = item.zone === 'cold_back' ? 'drawer' : item.zone === 'cold_front' ? 'middle' : item.zone;
    const slots = zoneSlots[zone] || zoneSlots.middle;
    const index = used[item.zone] || 0;
    used[item.zone] = index + 1;
    const slot = slots[Math.min(index, slots.length - 1)];
    return { ...item, x: slot.x, y: slot.y };
  });
}

function defaultCalloutPos(foods, metrics) {
  const fridgeTop = metrics && typeof metrics.fridgeTop === 'number' ? metrics.fridgeTop : 22;
  const fridgeHeight = metrics && typeof metrics.fridgeHeight === 'number' ? metrics.fridgeHeight : 56;
  const cardH = metrics && metrics.cardH ? metrics.cardH : 6;
  const gap = cardH + 1.2;
  const rightX = metrics && typeof metrics.rightX === 'number' ? metrics.rightX : 83;
  const groups = { left: [], right: [] };
  const counts = { left: 0, right: 0 };
  [...foods]
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .forEach((item) => {
      const natural = item.x < 50 ? 'left' : 'right';
      const other = natural === 'left' ? 'right' : 'left';
      const side = counts[natural] > counts[other] ? other : natural;
      counts[side] += 1;
      groups[side].push({
        id: item.id,
        target: fridgeTop + (item.y / 100) * fridgeHeight - cardH / 2,
      });
    });
  const minY = Math.max(0, fridgeTop - 1);
  const maxY = Math.min(100 - cardH, fridgeTop + fridgeHeight * 0.66 - cardH);
  const pos = {};
  Object.keys(groups).forEach((side) => {
    const list = groups[side].sort((a, b) => a.target - b.target);
    const ys = list.map((item) => item.target);
    for (let i = 1; i < ys.length; i += 1) {
      if (ys[i] < ys[i - 1] + gap) {
        ys[i - 1] = ys[i] - gap;
        for (let j = i - 1; j > 0; j -= 1) {
          if (ys[j] < ys[j - 1] + gap) ys[j - 1] = ys[j] - gap;
        }
      }
    }
    if (ys.length && ys[0] < minY) {
      const shift = minY - ys[0];
      for (let i = 0; i < ys.length; i += 1) ys[i] += shift;
    }
    for (let i = ys.length - 1; i >= 0; i -= 1) {
      if (ys[i] > maxY) ys[i] = maxY;
      if (i < ys.length - 1 && ys[i] > ys[i + 1] - gap) ys[i] = ys[i + 1] - gap;
    }
    list.forEach((item, index) => {
      pos[item.id] = { x: side === 'left' ? 0 : rightX, y: ys[index] };
    });
  });
  return pos;
}

function loadCalloutPos(foods) {
  const stored = load(CALLOUT_POS_KEY, null);
  const next = defaultCalloutPos(foods);
  if (stored && typeof stored === 'object') {
    foods.forEach((item) => {
      const saved = stored[item.id];
      if (saved && typeof saved.x === 'number' && typeof saved.y === 'number') {
        next[item.id] = { x: saved.x, y: saved.y };
      }
    });
  }
  return next;
}

function saveCalloutPos(id, pos) {
  const stored = load(CALLOUT_POS_KEY, {}) || {};
  const next = stored && typeof stored === 'object' ? { ...stored } : {};
  next[id] = pos;
  save(CALLOUT_POS_KEY, next);
}

function clearCalloutPos(id) {
  const stored = load(CALLOUT_POS_KEY, {}) || {};
  if (!stored || typeof stored !== 'object' || !(id in stored)) return;
  const next = { ...stored };
  delete next[id];
  save(CALLOUT_POS_KEY, next);
}

function unlinkLocalPhoto(url) {
  if (!url) return;
  const text = String(url);
  // 仅处理本地图片文件；网络图片由运行时缓存管理
  if (/^https?:\/\//i.test(text) || text.indexOf('/static/') === 0 || text.indexOf('data:') === 0) return;
  try {
    if (typeof wx !== 'undefined' && wx.getFileSystemManager) {
      const fs = wx.getFileSystemManager();
      fs.unlink({ filePath: text, fail() {} });
    }
  } catch (err) {
    // ignore
  }
}

/**
 * 食材被删除或后端已不存在时，及时清理本地保存的食材数据与图片引用。
 * 传入食材 id 列表，幂等，可重复调用。
 */
function purgeFoodLocal(ids) {
  const set = {};
  (ids || []).forEach((id) => {
    if (id != null && id !== '') set[String(id)] = true;
  });
  const keys = Object.keys(set);
  if (!keys.length) return;
  try {
    const map = readItemMap();
    let mapChanged = false;
    Object.keys(map).forEach((homeKey) => {
      const list = Array.isArray(map[homeKey]) ? map[homeKey] : [];
      const removed = list.filter((item) => item && set[String(item.id)]);
      if (!removed.length) return;
      removed.forEach((item) => unlinkLocalPhoto(item.photo || item.imageUrl || item.localPhoto));
      map[homeKey] = list.filter((item) => !item || !set[String(item.id)]);
      mapChanged = true;
    });
    if (mapChanged) writeItemMap(map);

    // 兼容旧版单家庭缓存，避免已删除食材的图片残留
    const legacy = load(ITEM_KEY, null);
    if (Array.isArray(legacy)) {
      const removed = legacy.filter((item) => item && set[String(item.id)]);
      if (removed.length) {
        removed.forEach((item) => unlinkLocalPhoto(item.photo || item.imageUrl || item.localPhoto));
        save(ITEM_KEY, legacy.filter((item) => !item || !set[String(item.id)]));
      }
    }

    const stored = load(CALLOUT_POS_KEY, null);
    if (stored && typeof stored === 'object') {
      const next = { ...stored };
      let posChanged = false;
      keys.forEach((id) => {
        if (id in next) {
          delete next[id];
          posChanged = true;
        }
      });
      if (posChanged) save(CALLOUT_POS_KEY, next);
    }
  } catch (err) {
    // ignore
  }
}

function getStoredCalloutPos() {
  const stored = load(CALLOUT_POS_KEY, {});
  return stored && typeof stored === 'object' ? stored : {};
}

function fridgeView(homeTab, selectedId) {
  const homes = loadHomes();
  const homeId = homeTab && homes.some((home) => String(home.id) === String(homeTab))
    ? String(homeTab)
    : defaultHomeId();
  setActiveHome(homeId);
  const fridge = homeFridge(homeId);
  const rawItems = fridge ? loadItems(homeId) : [];
  const list = placeFoods(rawItems.map(decorateItem), fridge);
  const calloutPos = loadCalloutPos(list);
  list.forEach((item) => {
    item.calloutX = calloutPos[item.id] ? calloutPos[item.id].x : 0;
    item.calloutY = calloutPos[item.id] ? calloutPos[item.id].y : 0;
  });
  const model = getFridgeModel(fridge && fridge.modelId);
  return {
    homeId,
    fridgeId: fridge ? String(fridge.id) : '',
    hasFridge: !!fridge,
    items: list,
    pendingCount: list.filter((item) => item.pending).length,
    riskCount: list.filter((item) => !item.pending && (item.risk === 'soon' || item.risk === 'high')).length,
    itemCount: list.length,
    selected: list.find((item) => item.id === selectedId) || null,
    fridgeImage: model.image,
    fridgeBody: model.body,
  };
}

function pendingGroups(list, pendingChoice) {
  const pending = list.filter((item) => item.pending).sort((a, b) => (b.placedAt || 0) - (a.placedAt || 0));
  const groups = [];
  pending.forEach((item) => {
    const choice = (pendingChoice && pendingChoice[item.id]) || '';
    const view = {
      ...item,
      choice,
      candidates: (item.candidates || []).map((name) => ({
        name,
        on: name === choice,
      })),
    };
    const last = groups[groups.length - 1];
    if (last && last.placedTime === item.placedTime) last.items.push(view);
    else groups.push({ placedTime: item.placedTime, items: [view] });
  });
  return groups;
}

function confirmPendingItem(id, name) {
  const list = loadItems();
  const item = list.find((entry) => entry.id === id);
  if (!item) return list;
  const nextName = name || item.name;
  return saveItems(
    list.map((entry) =>
      entry.id === id
        ? { ...entry, name: nextName, iconId: iconIdByName(nextName, entry.iconId || entry.id), pending: false }
        : entry,
    ),
  );
}

function splitPortion(portion) {
  const text = String(portion || '').trim();
  const unit = PORTION_UNITS.find((item) => text.endsWith(item));
  if (!unit) return { amount: '1', unit: '份' };
  return { amount: text.slice(0, -unit.length) || '1', unit };
}

function splitPortionValue(portion) {
  const parts = splitPortion(portion);
  const amount = parts.amount === '半' ? 0.5 : Number(parts.amount) || 1;
  return { quantityMin: amount, quantityMax: amount, unit: parts.unit };
}

function portionColumns(portion) {
  const parts = splitPortion(portion);
  const amounts = PORTION_AMOUNTS.includes(parts.amount) ? PORTION_AMOUNTS : [parts.amount].concat(PORTION_AMOUNTS);
  return {
    columns: [amounts, PORTION_UNITS],
    indices: [Math.max(0, amounts.indexOf(parts.amount)), Math.max(0, PORTION_UNITS.indexOf(parts.unit))],
  };
}

function loadSettings() {
  const stored = load(SETTING_KEY, null);
  if (!stored || typeof stored !== 'object') {
    save(SETTING_KEY, DEFAULT_SETTINGS);
    return { ...DEFAULT_SETTINGS };
  }
  return { ...DEFAULT_SETTINGS, ...stored };
}

function saveSettings(settings) {
  const next = { ...DEFAULT_SETTINGS, ...settings };
  save(SETTING_KEY, next);
  return next;
}

function loadUserSettings() {
  return { ...DEFAULT_USER_SETTINGS, ...load(USER_SETTING_KEY, DEFAULT_USER_SETTINGS) };
}

function saveUserSettings(patch) {
  const next = { ...loadUserSettings(), ...patch };
  save(USER_SETTING_KEY, next);
  return next;
}

function optionName(list, id, fallback) {
  const found = list.find((item) => item.id === id);
  return found ? found.name : fallback;
}

function loadUser() {
  return { ...DEFAULT_USER, ...load(USER_KEY, DEFAULT_USER) };
}

function saveUser(patch) {
  const next = { ...loadUser(), ...patch };
  save(USER_KEY, next);
  return next;
}

function loadAccounts() {
  const stored = load(ACCOUNT_KEY, {});
  return stored && typeof stored === 'object' ? { ...stored } : {};
}

function saveAccounts(accounts) {
  return save(ACCOUNT_KEY, accounts);
}

function isPhone(phone) {
  return /^1\d{10}$/.test(String(phone || '').trim());
}

function startSession(phone, account) {
  const current = loadUser();
  return saveUser({
    loggedIn: true,
    name: account.name || current.name || '',
    phone,
    accountNo: current.accountNo || `YD${String(phone).slice(-6)}`,
  });
}

const SESSION_KEYS = [
  HOME_KEY,
  DEVICE_KEY,
  ITEM_KEY,
  ITEM_MAP_KEY,
  MESSAGE_KEY,
  ORDER_KEY,
  ADDRESS_KEY,
  COUPON_KEY,
  MODEL_KEY,
  USER_SETTING_KEY,
  SETTING_KEY,
  ORDER_NOTICE_KEY,
  CALLOUT_POS_KEY,
];

function clearSessionData() {
  try {
    SESSION_KEYS.forEach((key) => wx.removeStorageSync(key));
  } catch (err) {
    // ignore
  }
}

function logout() {
  try {
    require('./request').clearToken();
  } catch (err) {
    // ignore
  }
  clearSessionData();
  return saveUser({ ...DEFAULT_USER, loggedIn: false, name: '', phone: '' });
}

function displayName(name) {
  return String(name || '').trim() || '未设置昵称';
}

function maskPhone(phone) {
  const value = String(phone || '').trim();
  if (!/^1\d{10}$/.test(value)) return '';
  return `${value.slice(0, 3)}****${value.slice(7)}`;
}

function genderLabel(gender) {
  // 后端 SexEnum：1=男、2=女、0=未知；同时兼容旧版本本地缓存的字符串值
  if (gender === 1 || gender === '1' || gender === '男') return '男';
  if (gender === 2 || gender === '2' || gender === '女') return '女';
  if (gender === 0 || gender === '0' || gender === '保密' || gender === '未知') return '保密';
  return '未设置';
}

function birthLabel(birth) {
  if (!birth) return '未设置';
  const parts = String(birth).split('-');
  if (parts.length < 3) return birth;
  return `${parts[0]}年${Number(parts[1])}月${Number(parts[2])}日`;
}

function loadMessages() {
  const stored = load(MESSAGE_KEY, null);
  if (Array.isArray(stored)) return stored;
  save(MESSAGE_KEY, []);
  return [];
}

function saveMessages(list) {
  return save(MESSAGE_KEY, list);
}

function hasUnreadMessage(list = loadMessages()) {
  return (list || []).some((item) => item && !!item.unread);
}

function money(value) {
  return Number(value || 0).toFixed(2);
}

function loadOrders() {
  const stored = load(ORDER_KEY, null);
  if (Array.isArray(stored)) return stored;
  save(ORDER_KEY, []);
  return [];
}

function saveOrders(list) {
  return save(ORDER_KEY, list);
}

function orderAmount(order) {
  return (order.items || []).reduce((sum, item) => sum + Number(item.price) * Number(item.qty), 0) + Number(order.freight || 0);
}

function decorateOrder(order) {
  return {
    ...order,
    statusText: ORDER_STATUS[order.status] || order.status,
    count: (order.items || []).reduce((sum, item) => sum + Number(item.qty), 0),
    amountText: money(orderAmount(order)),
    freightText: money(order.freight),
    items: (order.items || []).map((goods) => ({ ...goods, priceText: money(goods.price) })),
  };
}

function loadAddresses() {
  const stored = load(ADDRESS_KEY, null);
  if (Array.isArray(stored)) return stored;
  save(ADDRESS_KEY, []);
  return [];
}

function saveAddresses(list) {
  return save(ADDRESS_KEY, list);
}

function loadCoupons() {
  const stored = load(COUPON_KEY, null);
  if (Array.isArray(stored)) return stored;
  save(COUPON_KEY, []);
  return [];
}

function loadOrderNoticeHidden() {
  return !!load(ORDER_NOTICE_KEY, false);
}

function hideOrderNotice() {
  save(ORDER_NOTICE_KEY, true);
}

function toast(title) {
  wx.showToast({ title, icon: 'none' });
}

function isLoggedIn() {
  let token = '';
  try {
    token = require('./request').getToken();
  } catch (err) {
    token = '';
  }
  return !!(loadUser().loggedIn && token);
}

function currentRoute() {
  try {
    const pages = getCurrentPages();
    return pages.length ? pages[pages.length - 1].route || '' : '';
  } catch (err) {
    return '';
  }
}

function openLoginPage() {
  const route = currentRoute();
  if (route === 'pages/login/login' || route === 'pages/register/index') return;
  const url = '/pages/login/login';
  const go = () => {
    wx.navigateTo({
      url,
      fail: () => {
        setTimeout(() => {
          wx.navigateTo({ url });
        }, 80);
      },
    });
  };
  try {
    wx.hideToast();
  } catch (err) {
    // ignore
  }
  go();
}

let loginRedirecting = false;

// 受保护页面专用：未登录时直接替换当前页面为登录页，避免停留在受保护页面或返回后仍可访问
function guardLogin() {
  if (isLoggedIn()) return true;
  clearSessionData();
  const route = currentRoute();
  if (route === 'pages/login/login' || route === 'pages/register/index') return true;
  if (loginRedirecting) return false;
  loginRedirecting = true;
  const reset = () => {
    setTimeout(() => {
      loginRedirecting = false;
    }, 600);
  };
  try {
    wx.hideToast();
  } catch (err) {
    // ignore
  }
  const isTabPage = route === 'pages/home/index' || route === 'pages/space/index' || route === 'pages/my/index';
  if (isTabPage) {
    wx.reLaunch({
      url: '/pages/login/login',
      success: reset,
      fail: () => {
        loginRedirecting = false;
      },
    });
    return false;
  }
  wx.redirectTo({
    url: '/pages/login/login',
    success: reset,
    fail: () => {
      loginRedirecting = false;
      wx.reLaunch({ url: '/pages/login/login' });
    },
  });
  return false;
}

function requireLogin() {
  if (isLoggedIn()) return true;
  openLoginPage();
  return false;
}

function statusBarHeight() {
  try {
    return wx.getWindowInfo().statusBarHeight || 20;
  } catch (err) {
    return 20;
  }
}

function navRightPad() {
  return navMetrics().navRightPad;
}

function navMetrics() {
  const bar = statusBarHeight();
  let navBarHeight = 44;
  let rightPad = 96;
  try {
    const windowWidth = wx.getWindowInfo().windowWidth || 375;
    const menu = wx.getMenuButtonBoundingClientRect();
    if (menu && menu.height && menu.left) {
      navBarHeight = Math.max(32, Math.round((menu.top - bar) * 2 + menu.height));
      rightPad = Math.max(12, Math.round(windowWidth - menu.left + 8));
    }
  } catch (err) {
    // keep fallback
  }
  return {
    statusBarHeight: bar,
    navBarHeight,
    navRightPad: rightPad,
  };
}

function getPendingPrompted() {
  return pendingPrompted;
}

function setPendingPrompted(value) {
  pendingPrompted = !!value;
}

function addDevice({ name, homeName, isFridge }) {
  const nextHomeName = homeName || '我家';
  let nextHomes = loadHomes();
  let home = nextHomes.find((item) => item.name === nextHomeName);
  if (!home) {
    home = { id: nextHomeName === '我家' ? 'mine' : `home-${Date.now()}`, name: nextHomeName };
    if (home.id !== 'mine') {
      nextHomes = [...nextHomes, home];
      saveHomes(nextHomes);
    }
  }
  const model = isFridge ? getFridgeModel('white') : null;
  const device = model
    ? {
        id: `device-${Date.now()}`,
        name,
        online: true,
        room: '未分配',
        homeId: home.id,
        homeName: home.name,
        kind: 'fridge',
        modelId: model.id,
        homeDisplay: true,
        icon: `${ASSET}/device-ome.png`,
      }
    : {
        id: `device-${Date.now()}`,
        name,
        online: true,
        room: '未分配',
        homeId: home.id,
        homeName: home.name,
        icon: `${ASSET}/device-camera.png`,
      };
  let nextDevices = [...loadDevices(), device];
  if (model) {
    nextDevices = nextDevices.map((item) =>
      item.id === device.id || !isFridgeDevice(item) || String(item.homeId) !== String(home.id)
        ? item
        : { ...item, homeDisplay: false },
    );
  }
  saveDevices(nextDevices);
  return { home, device };
}

module.exports = {
  ASSET,
  ZONES,
  PORTION_AMOUNTS,
  PORTION_UNITS,
  BROADCAST_OPTIONS,
  VIDEO_OPTIONS,
  LAUNCH_OPTIONS,
  LANGUAGE_OPTIONS,
  HELP_TOPICS,
  ORDER_STATUS,
  loadItems,
  saveItems,
  setActiveHome,
  decorateItem,
  fridgeView,
  pendingGroups,
  confirmPendingItem,
  portionColumns,
  loadCalloutPos,
  saveCalloutPos,
  clearCalloutPos,
  purgeFoodLocal,
  getStoredCalloutPos,
  defaultCalloutPos,
  loadSettings,
  saveSettings,
  loadUserSettings,
  saveUserSettings,
  optionName,
  loadHomes,
  saveHomes,
  loadDevices,
  saveDevices,
  saveDevicePatch,
  homeFridge,
  homeTabs,
  spaceTabs,
  isFridgeDevice,
  getFridgeModel,
  matchFridgeModel,
  loadServerModels,
  saveServerModels,
  serverModelView,
  modelLabel,
  selectionFromModel,
  applySpec,
  buildSpecView,
  applyFridgeModel,
  loadUser,
  saveUser,
  loadAccounts,
  saveAccounts,
  isPhone,
  startSession,
  logout,
  displayName,
  maskPhone,
  genderLabel,
  birthLabel,
  loadMessages,
  saveMessages,
  hasUnreadMessage,
  loadOrders,
  saveOrders,
  decorateOrder,
  loadAddresses,
  saveAddresses,
  loadCoupons,
  loadOrderNoticeHidden,
  hideOrderNotice,
  money,
  toast,
  isLoggedIn,
  clearSessionData,
  requireLogin,
  guardLogin,
  statusBarHeight,
  navRightPad,
  navMetrics,
  getPendingPrompted,
  setPendingPrompted,
  addDevice,
  iconIdByName,
  foodIcon,
  splitPortionValue,
};
