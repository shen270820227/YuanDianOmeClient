const api = require('../api/ome');
const ome = require('./ome');
const { getToken, appendToken } = require('./request');

function toTime(value) {
  if (!value) return Date.now();
  if (typeof value === 'number') return value;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? Date.now() : time;
}

function mapZone(zone) {
  if (zone === 'cold_front') return 'middle';
  if (zone === 'cold_back') return 'drawer';
  if (['door', 'top', 'middle', 'drawer'].includes(zone)) return zone;
  return 'middle';
}

function mapRisk(item) {
  if (!item.expireAt) return 'safe';
  const expireAt = toTime(item.expireAt);
  const days = (expireAt - Date.now()) / (24 * 3600 * 1000);
  if (days <= 1) return 'high';
  if (days <= 2) return 'soon';
  return 'safe';
}

function portionOf(item) {
  const qty = item.quantityMax || item.quantityMin || 1;
  const amount = Number(qty) % 1 === 0 ? String(Number(qty)) : String(qty);
  return `${amount}${item.unit || '份'}`;
}

const GENERIC_OPTIONS = ['yes', 'no', 'unsure', '对', '不对'];

function parseCandidates(clarification) {
  if (!clarification) return undefined;
  const raw = clarification.candidates != null ? clarification.candidates : clarification.optionsJson;
  if (!raw) return undefined;
  let list;
  if (Array.isArray(raw)) {
    list = raw;
  } else {
    const text = String(raw).trim();
    if (!text) return undefined;
    if (text.charAt(0) === '[') {
      try {
        list = JSON.parse(text);
      } catch (err) {
        list = null;
      }
    }
    if (!Array.isArray(list)) list = text.split(/[\/,，]/);
  }
  const names = list
    .map((name) => String(name == null ? '' : name).trim())
    .filter((name) => name && !GENERIC_OPTIONS.includes(name.toLowerCase()));
  return names.length ? names : undefined;
}

function mapInventory(list, clarifications) {
  const clarifyByBelief = {};
  (clarifications || []).forEach((item) => {
    if (item.beliefId) clarifyByBelief[item.beliefId] = item;
  });
  return (list || []).map((item) => {
    const clarification = clarifyByBelief[item.id];
    const candidates = parseCandidates(clarification);
    return {
      id: String(item.id),
      beliefId: item.id,
      clarificationId: clarification ? clarification.id : '',
      name: item.name,
      zone: mapZone(item.zone),
      portion: portionOf(item),
      pending: item.status === 'pending_confirm',
      risk: mapRisk(item),
      placedAt: toTime(item.addedAt || item.lastSeenAt),
      iconId: ome.iconIdByName(item.name, 'leftover'),
      candidates,
      imageUrl: item.imageUrl
        ? appendToken(item.imageUrl)
        : clarification && clarification.imageUrl
          ? appendToken(clarification.imageUrl)
          : '',
    };
  });
}

function mapHomes(list) {
  return (list || []).map((item) => ({ id: String(item.id), name: item.name }));
}

function mapDevices(list, homes) {
  const homeMap = {};
  (homes || []).forEach((home) => {
    homeMap[String(home.id)] = home.name;
  });
  return (list || [])
    .filter((item) => item.kind !== 'camera')
    .map((item) => ({
    id: String(item.id),
    name: item.name,
    online: item.online !== false,
    room: item.room || '未分配',
    homeId: String(item.homeId),
    homeName: homeMap[String(item.homeId)] || '我家',
    kind: 'ome',
    modelId: item.modelId != null ? String(item.modelId) : '',
    homeDisplay: !!item.homeDisplay,
    status: item.status != null ? item.status : '',
    firmware: item.firmware || '',
    sn: item.sn || '',
    city: item.city || '',
    wifi: item.wifi || '',
    wifiSsid: item.wifiSsid || '',
    provisionStatus: item.provisionStatus || '',
    lens: item.lens || '',
    powerLabel: item.powerLabel || '',
    doorLabel: item.doorLabel || '',
    fridgeName: item.fridgeName || '',
    lastEventAt: item.lastEventAt || '',
    icon: `${ome.ASSET}/device-ome.png`,
  }));
}

function formatDate(value) {
  if (!value) return '';
  if (Array.isArray(value) && value.length >= 3) {
    return `${value[0]}-${String(value[1]).padStart(2, '0')}-${String(value[2]).padStart(2, '0')}`;
  }
  if (typeof value === 'number') {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }
  return String(value).slice(0, 10);
}

function formatDateTime(value) {
  if (!value) return '';
  if (typeof value === 'string' && value.length >= 16) return value.replace('T', ' ').slice(0, 16);
  if (typeof value === 'number') {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const day = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    return `${day} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }
  if (Array.isArray(value) && value.length >= 5) {
    const day = `${value[0]}-${String(value[1]).padStart(2, '0')}-${String(value[2]).padStart(2, '0')}`;
    return `${day} ${String(value[3]).padStart(2, '0')}:${String(value[4]).padStart(2, '0')}`;
  }
  return formatDate(value);
}

function mapUser(user) {
  return {
    loggedIn: true,
    name: user.nickname || user.name || '',
    image: user.avatar || '',
    gender: user.sex,
    birth: formatDate(user.birthday),
    accountNo: user.id ? `YD${user.id}` : '',
    phone: user.mobile || '',
    introduction: user.introduction || '',
    realnameVerified: !!user.realnameVerified,
    childAccount: !!user.childAccount,
  };
}

function mapUserSetting(setting) {
  return {
    notifyDevice: !!setting.notifyDevice,
    notifyOrder: !!setting.notifyOrder,
    notifySystem: !!setting.notifySystem,
    wechatPush: !!setting.wechatPush,
    videoAutoplay: setting.videoAutoplay || 'wlan',
    buttonSound: !!setting.buttonSound,
    buttonVibrate: !!setting.buttonVibrate,
    autoDiscover: !!setting.autoDiscover,
    familyRecommend: !!setting.familyRecommend,
    launchPage: setting.launchPage || 'home',
    region: setting.region || '中国',
    language: setting.language || 'zh-CN',
    orderNoticeHidden: !!setting.orderNoticeHidden,
  };
}

function mapMessages(list) {
  const devices = ome.loadDevices();
  const homes = ome.loadHomes();
  return (list || []).map((item) => {
    const device = devices.find((entry) => String(entry.id) === String(item.deviceId || ''));
    const home = homes.find((entry) => String(entry.id) === String(item.homeId || ''));
    return {
      id: String(item.id),
      type: item.type === 'order' ? 'platform' : item.type,
      title: item.title,
      summary: item.summary,
      unread: !!item.unread,
      homeId: item.homeId ? String(item.homeId) : '',
      deviceId: item.deviceId ? String(item.deviceId) : '',
      deviceName: device ? device.name : '',
      homeName: home ? home.name : device ? device.homeName : '',
      room: device ? device.room : '',
      icon: device ? device.icon : '',
    };
  });
}

function mapOrders(list) {
  return (list || []).map((item) => ({
    id: String(item.id),
    platform: item.platform,
    status: item.status,
    freight: item.freight || 0,
    addressId: item.addressId != null ? String(item.addressId) : '',
    createdAt: formatDateTime(item.createTime),
    items: (item.items || []).map((goods) => ({
      name: goods.name,
      spec: goods.spec,
      qty: goods.qty,
      price: goods.price,
      icon: goods.icon || ome.foodIcon(ome.iconIdByName(goods.name)),
    })),
  }));
}

function stripCompactPrefix(text, compactPrefix) {
  if (!compactPrefix) return text;
  let count = 0;
  let end = 0;
  while (end < text.length && count < compactPrefix.length) {
    if (!/\s/.test(text[end])) count += 1;
    end += 1;
  }
  if (count < compactPrefix.length) return text;
  return text.slice(end).trim();
}

// 后端 areaName 形如「浙江省 杭州市 西湖区」，兼容前端拼接的「浙江省杭州市西湖区 详细地址」
function splitAddressRegion(areaName, detailAddress) {
  const area = String(areaName || '').trim();
  const text = String(detailAddress || '').trim();
  if (!text) return { region: area, detail: '' };
  const compactArea = area.replace(/\s+/g, '');
  const compactText = text.replace(/\s+/g, '');
  if (compactArea && compactText.indexOf(compactArea) === 0) {
    return { region: area, detail: stripCompactPrefix(text, compactArea) };
  }
  const spaceIndex = text.search(/\s/);
  if (spaceIndex > 1) {
    const prefix = text.slice(0, spaceIndex);
    if (/(?:省|市|区|县|旗|盟|自治区|特别行政区)$/.test(prefix)) {
      return { region: prefix, detail: text.slice(spaceIndex).trim() };
    }
  }
  return { region: area, detail: text };
}

function mapAddresses(list) {
  return (list || []).map((item) => {
    const address = splitAddressRegion(item.areaName, item.detailAddress);
    return {
      id: String(item.id),
      name: item.name,
      phone: item.mobile,
      region: address.region,
      detail: address.detail,
      isDefault: !!item.defaultStatus,
      areaId: item.areaId,
      latitude: item.latitude != null && item.latitude !== '' ? Number(item.latitude) : null,
      longitude: item.longitude != null && item.longitude !== '' ? Number(item.longitude) : null,
    };
  });
}

function mapCoupons(list) {
  return (list || []).map((item) => ({
    id: String(item.id),
    platform: item.platform,
    title: item.title,
    amount: item.amount,
    threshold: item.threshold,
    status: item.status,
    expire: formatDate(item.expireDate || item.expire),
  }));
}

function currentHomeId() {
  const homes = ome.loadHomes();
  const fridge = ome.homeFridge();
  if (fridge && fridge.homeId) return fridge.homeId;
  return homes[0] ? homes[0].id : '';
}

let syncingPromise = null;

function syncFromServer() {
  if (!getToken()) return Promise.resolve(false);
  // 多个页面可能同时触发同步（例如登录后立即 switchTab），复用同一个请求避免重复拉取和并发创建默认家庭
  if (syncingPromise) return syncingPromise;
  const task = doSyncFromServer();
  syncingPromise = task;
  const clear = () => {
    if (syncingPromise === task) syncingPromise = null;
  };
  return task.then(
    (result) => {
      clear();
      return result;
    },
    (err) => {
      clear();
      throw err;
    }
  );
}

async function doSyncFromServer() {
  const [user, homes, devices, messages, orders, addresses, coupons, models, userSetting] = await Promise.all([
    api.getUser(),
    api.getHomeList(),
    api.getDeviceList(),
    api.getMessageList(),
    api.getOrderList(),
    api.getAddressList().catch(() => []),
    api.getCouponList().catch(() => []),
    api.getFridgeModels().catch(() => []),
    api.getUserSetting().catch(() => null),
  ]);
  ome.saveServerModels(models);
  if (userSetting) ome.saveUserSettings(mapUserSetting(userSetting));
  const mappedHomes = mapHomes(homes);
  // 没有设备时不保留默认“我家”等家庭占位，家庭只在添加设备后出现
  ome.saveHomes(mappedHomes);
  ome.saveDevices(mapDevices(devices, mappedHomes));
  ome.saveUser(mapUser(user || {}));
  ome.saveMessages(mapMessages(messages));
  ome.saveOrders(mapOrders(orders));
  ome.saveAddresses(mapAddresses(addresses));
  wx.setStorageSync('ome_order_coupons_v2', mapCoupons(coupons));

  // 每个家庭单独同步食材与待确认，首页切换家庭标签时展示对应家庭的数据
  const homesForSync = mappedHomes;
  await Promise.all(
    homesForSync.map((home) =>
      Promise.all([
        api.getInventory(home.id).catch(() => []),
        api.getClarifications(home.id).catch(() => []),
      ]).then(([inventory, clarifications]) => {
        const homeId = String(home.id);
        const previous = ome.loadItems(homeId);
        const next = mapInventory(inventory, clarifications);
        const nextIds = {};
        next.forEach((entry) => {
          nextIds[String(entry.id)] = true;
        });
        const removedIds = previous
          .filter((entry) => !nextIds[String(entry.id)])
          .map((entry) => String(entry.id));
        ome.saveItems(next, homeId);
        if (removedIds.length && typeof ome.purgeFoodLocal === 'function') {
          ome.purgeFoodLocal(removedIds);
        }
      })
    )
  );

  const fridge = ome.homeFridge();
  if (fridge) {
    try {
      const setting = await api.getDeviceSetting(fridge.id);
      if (setting) {
        ome.saveSettings({
          broadcast: setting.broadcast,
          nightMute: !!setting.nightMute,
          alertDoor: !!setting.alertDoor,
          alertPower: !!setting.alertPower,
          alertAbnormal: !!setting.alertAbnormal,
          imageConsent: !!setting.imageConsent,
          voiceConsent: !!setting.voiceConsent,
          roommateAck: !!setting.roommateAck,
        });
      }
    } catch (err) {
      // 设置接口失败时保留本地设置
    }
  }
  return true;
}

async function afterLogin() {
  return syncFromServer();
}

module.exports = {
  syncFromServer,
  afterLogin,
  currentHomeId,
};
