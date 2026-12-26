const config = require('../config');

const WIFI_ERROR_TEXT = {
  12000: 'WiFi 模块未初始化，请重试',
  12001: '当前系统不支持 WiFi 相关能力',
  12002: 'WiFi 密码错误，请检查后重试',
  12003: '连接 WiFi 超时，请靠近设备或路由器后重试',
  12004: '重复连接 WiFi，请稍后重试',
  12005: '请先打开手机 WiFi 开关',
  12006: '请先打开手机定位服务（GPS）开关',
  12007: '未授权连接 WiFi，请在设置中允许',
  12008: '系统 WiFi 错误，请重试',
  12010: '无法解析 WiFi 名称，请检查名称是否包含特殊字符',
  12011: '当前系统不支持连接该 WiFi',
};

function provisionConfig() {
  return config.provision || {};
}

let cachedPlatform = '';

function currentPlatform() {
  if (cachedPlatform) return cachedPlatform;
  try {
    if (typeof wx.getDeviceInfo === 'function') {
      cachedPlatform = String((wx.getDeviceInfo() || {}).platform || '').toLowerCase();
    } else if (typeof wx.getSystemInfoSync === 'function') {
      cachedPlatform = String((wx.getSystemInfoSync() || {}).platform || '').toLowerCase();
    }
  } catch (err) {
    cachedPlatform = '';
  }
  return cachedPlatform;
}

function isIOS() {
  return currentPlatform() === 'ios';
}

function isAndroid() {
  return currentPlatform() === 'android';
}

function makeError(message, code) {
  const err = new Error(message || '操作失败');
  if (code !== undefined && code !== null) err.code = code;
  return err;
}

function formatWifiError(err, fallback) {
  const code = err && (err.errCode != null ? err.errCode : err.code);
  if (code != null && WIFI_ERROR_TEXT[code]) return WIFI_ERROR_TEXT[code];
  const raw = (err && (err.errMsg || err.message)) || '';
  if (/auth|authorize|deny|permission/i.test(raw)) return '需要授权位置信息和 WiFi 权限后才能继续';
  if (/timeout/i.test(raw)) return '连接 WiFi 超时，请重试';
  return raw || fallback || 'WiFi 操作失败';
}

// 调用 WiFi 隐私接口前先完成隐私授权（低版本基础库没有该接口时直接跳过）
function ensurePrivacyAuth() {
  return new Promise((resolve, reject) => {
    if (typeof wx.requirePrivacyAuthorize !== 'function') {
      resolve();
      return;
    }
    wx.requirePrivacyAuthorize({
      success: () => resolve(),
      fail: () => reject(makeError('需要同意隐私保护指引后才能扫描和连接 WiFi', 'PRIVACY_DENIED')),
    });
  });
}

// 扫描 / 连接 WiFi 只有 Android 需要位置权限；
// iOS 的 Wi-Fi 接口不需要 scope.userLocation，主动申请反而会跳到系统设置里的微信权限页
function ensureLocationAuth() {
  if (!isAndroid()) return Promise.resolve();
  return new Promise((resolve, reject) => {
    if (typeof wx.getSetting !== 'function') {
      resolve();
      return;
    }
    wx.getSetting({
      success: (res) => {
        const auth = (res.authSetting || {})['scope.userLocation'];
        if (auth === true) {
          resolve();
          return;
        }
        if (auth === false) {
          reject(makeError('需要开启位置权限才能扫描和连接 WiFi，请在设置中允许使用位置信息', 'LOCATION_DENIED'));
          return;
        }
        if (typeof wx.authorize !== 'function') {
          resolve();
          return;
        }
        wx.authorize({
          scope: 'scope.userLocation',
          success: () => resolve(),
          fail: () => reject(makeError('需要开启位置权限才能扫描和连接 WiFi，请在设置中允许使用位置信息', 'LOCATION_DENIED')),
        });
      },
      fail: () => resolve(),
    });
  });
}

function startWifi() {
  return new Promise((resolve, reject) => {
    if (typeof wx.startWifi !== 'function') {
      reject(makeError('当前微信版本不支持 WiFi 配网，请升级微信后重试', 'UNSUPPORTED'));
      return;
    }
    wx.startWifi({
      success: () => resolve(),
      fail: (err) => reject(makeError(formatWifiError(err, '初始化 WiFi 失败'), err && err.errCode)),
    });
  });
}

function isDeviceAp(ssid) {
  const text = String(ssid || '');
  if (!text) return false;
  const prefixes = provisionConfig().apPrefixes || [];
  const upper = text.toUpperCase();
  return prefixes.some((prefix) => {
    const value = String(prefix || '').toUpperCase();
    return value && upper.indexOf(value) === 0;
  });
}

function signalText(strength) {
  if (strength == null || Number.isNaN(Number(strength))) return '';
  const value = Number(strength);
  if (value >= -55) return '信号很强';
  if (value >= -70) return '信号良好';
  if (value >= -85) return '信号一般';
  return '信号较弱';
}

// iOS 上 wx.getWifiList 只会跳到系统设置里的微信权限页，现代 iOS 没有可枚举
// 附近 WiFi 的入口；iOS 不使用此路径，只能读取当前已连接的 WiFi。
const IOS_WIFI_LIST_TIMEOUT = 45000;
const ANDROID_WIFI_LIST_TIMEOUT = 15000;

let activeScan = null;

function cancelActiveScan() {
  const task = activeScan;
  activeScan = null;
  if (task) task.cancel();
}

function cancelScan() {
  cancelActiveScan();
}

function getWifiListRaw(timeout) {
  return new Promise((resolve, reject) => {
    let settled = false;
    let timer = 0;
    let handler = null;
    const cleanup = () => {
      if (timer) clearTimeout(timer);
      timer = 0;
      if (handler && typeof wx.offGetWifiList === 'function') {
        try {
          wx.offGetWifiList(handler);
        } catch (err) {
          // ignore
        }
      }
      handler = null;
      if (activeScan === task) activeScan = null;
    };
    const finish = (err, list) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (err) reject(err);
      else resolve(list || []);
    };
    const task = {
      cancel: () => finish(makeError('已取消扫描', 'CANCELLED')),
    };
    activeScan = task;
    handler = (res) => finish(null, (res && res.wifiList) || []);
    if (typeof wx.onGetWifiList === 'function') wx.onGetWifiList(handler);
    wx.getWifiList({
      success: () => {},
      fail: (err) => finish(makeError(formatWifiError(err, '获取附近 WiFi 列表失败'), err && err.errCode)),
    });
    timer = setTimeout(() => finish(null, []), timeout || (isIOS() ? IOS_WIFI_LIST_TIMEOUT : ANDROID_WIFI_LIST_TIMEOUT));
  });
}

// iOS 禁止调用 wx.getWifiList（会强制跳转到系统设置里的微信页面），
// 只能让用户先在系统 Wi-Fi 中手动连接设备热点，再读取当前已连接的 Wi-Fi
function getConnectedWifiInfo() {
  return new Promise((resolve) => {
    if (typeof wx.getConnectedWifi !== 'function') {
      resolve(null);
      return;
    }
    const read = () => {
      wx.getConnectedWifi({
        partialInfo: true,
        success: (res) => {
          const wifi = (res && res.wifi) || {};
          const ssid = wifi.SSID || '';
          if (!ssid) {
            resolve(null);
            return;
          }
          const strength = wifi.signalStrength != null ? Number(wifi.signalStrength) : -100;
          resolve({ ssid, signalStrength: strength, signalText: signalText(strength) });
        },
        fail: () => resolve(null),
      });
    };
    if (typeof wx.startWifi === 'function') {
      wx.startWifi({ success: read, fail: () => resolve(null) });
      return;
    }
    read();
  });
}

// iOS：检测当前是否已手动连接到设备热点，返回与扫描结果一致的结构
function detectConnectedDeviceAp() {
  return getConnectedWifiInfo().then((wifi) => {
    if (!wifi || !isDeviceAp(wifi.ssid)) return [];
    return [
      {
        ssid: wifi.ssid,
        signalStrength: wifi.signalStrength,
        signalText: wifi.signalText,
        desc: wifi.signalText ? `已连接 · ${wifi.signalText}` : '已连接',
      },
    ];
  });
}

// 扫描附近 WiFi，只返回符合设备热点前缀的 SSID。
// Android 可直接枚举；iOS 受系统限制只能检测当前已连接的设备热点。
// 设备热点名按前缀匹配，不依赖固定的 SSID。
function scanDeviceAps() {
  cancelActiveScan();
  if (isIOS()) return detectConnectedDeviceAp();
  return ensurePrivacyAuth()
    .then(ensureLocationAuth)
    .then(startWifi)
    .then(() => getWifiListRaw(ANDROID_WIFI_LIST_TIMEOUT))
    .then((list) => {
      const found = {};
      (list || []).forEach((item) => {
        const ssid = item && item.SSID;
        if (!ssid || !isDeviceAp(ssid)) return;
        const strength = item.signalStrength != null ? Number(item.signalStrength) : -100;
        if (!found[ssid] || strength > found[ssid].signalStrength) {
          found[ssid] = { ssid, signalStrength: strength };
        }
      });
      return Object.keys(found)
        .map((ssid) => {
          const text = signalText(found[ssid].signalStrength);
          return {
            ssid,
            signalStrength: found[ssid].signalStrength,
            signalText: text,
            desc: text ? `待配网 · ${text}` : '待配网',
          };
        })
        .sort((a, b) => b.signalStrength - a.signalStrength);
    });
}

function connectWifi(ssid, password, timeout) {
  return new Promise((resolve, reject) => {
    if (!ssid) {
      reject(makeError('WiFi 名称为空', 'EMPTY_SSID'));
      return;
    }
    if (typeof wx.connectWifi !== 'function') {
      reject(makeError('当前微信版本不支持连接 WiFi，请升级微信后重试', 'UNSUPPORTED'));
      return;
    }
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(makeError('连接 WiFi 超时，请靠近设备或路由器后重试', 'TIMEOUT'));
    }, timeout || provisionConfig().connectTimeout || 20000);
    const done = (fn) => (arg) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn(arg);
    };
    const options = {
      SSID: ssid,
      forceNewApi: true,
      success: done(() => resolve()),
      fail: done((err) => reject(makeError(formatWifiError(err, `连接 WiFi「${ssid}」失败`), err && err.errCode))),
    };
    if (password) options.password = password;
    wx.connectWifi(options);
  });
}

function getCurrentWifiSsid() {
  return new Promise((resolve) => {
    if (typeof wx.getConnectedWifi !== 'function') {
      resolve('');
      return;
    }
    const read = () => {
      wx.getConnectedWifi({
        partialInfo: true,
        success: (res) => resolve((res && res.wifi && res.wifi.SSID) || ''),
        fail: () => resolve(''),
      });
    };
    // getConnectedWifi 要求先初始化 WiFi 模块
    if (typeof wx.startWifi === 'function') {
      wx.startWifi({ success: read, fail: () => resolve('') });
      return;
    }
    read();
  });
}

function connectToDeviceAp(ssid) {
  const cfg = provisionConfig();
  const password = cfg.apPassword || '';
  // iOS 用户可能已经在系统 Wi-Fi 中手动连上设备热点，此时无需重复连接
  return getConnectedWifiInfo()
    .then((wifi) => {
      if (wifi && wifi.ssid === ssid) return null;
      return ensurePrivacyAuth()
        .then(ensureLocationAuth)
        .then(startWifi)
        .then(() => connectWifi(ssid, password, cfg.connectTimeout || 20000));
    });
}

function waitForConnectedSsid(ssid, deadline) {
  return getConnectedWifiInfo().then((wifi) => {
    if (wifi && wifi.ssid === ssid) return true;
    if (Date.now() >= deadline) return false;
    return wait(250).then(() => waitForConnectedSsid(ssid, deadline));
  });
}

function connectToHomeWifi(ssid, password) {
  const cfg = provisionConfig();
  // 板端切换 WiFi 时手机可能已经被系统自动切回家庭网络；此时无需再调
  // wx.connectWifi（iOS 对已连接的 SSID 仍可能报“无法加入网络”）。
  return getConnectedWifiInfo().then((wifi) => {
    if (wifi && wifi.ssid === ssid) return null;
    return ensurePrivacyAuth()
      .then(ensureLocationAuth)
      .then(startWifi)
      .then(() => connectWifi(ssid, password, cfg.connectTimeout || 20000))
      .catch((err) => {
        // iOS 可能在系统已经连上（或即将自动连上）家庭 WiFi 时仍回调
        // “无法加入网络”。以实际当前 SSID 为准，给系统最多 5 秒确认。
        const verifyMs = Math.max(0, Number(cfg.homeReconnectVerifyMs != null
          ? cfg.homeReconnectVerifyMs : 5000));
        return waitForConnectedSsid(ssid, Date.now() + verifyMs).then((connected) => {
          if (connected) return null;
          throw err;
        });
      });
  });
}

function resolveProvisionUrl(explicitPath) {
  const cfg = provisionConfig();
  const path = explicitPath || cfg.provisionPath || '/api/wifi';
  if (/^https?:\/\//i.test(path)) return path;
  const base = String(cfg.deviceBaseUrl || 'http://192.168.4.1').replace(/\/+$/, '');
  return base + (path.charAt(0) === '/' ? path : `/${path}`);
}

function requestSuccess(statusCode, body) {
  if (statusCode < 200 || statusCode >= 300) return false;
  const hasCode = body && body.code !== undefined && body.code !== null;
  if (hasCode) {
    const code = String(body.code);
    if (code !== '0' && code !== '200') return false;
  }
  if (body && (body.success === false || body.ok === false)) return false;
  return true;
}

// 连上设备热点后，通过设备热点内 HTTP 接口提交家庭 WiFi 信息
function sendWifiToDevice(payload) {
  const cfg = provisionConfig();
  const data = {
    ssid: payload.ssid,
    password: payload.password || '',
    sn: payload.deviceSsid || '',
  };
  return new Promise((resolve, reject) => {
    wx.request({
      url: resolveProvisionUrl(),
      method: 'POST',
      timeout: cfg.requestTimeout || 8000,
      header: { 'content-type': 'application/json' },
      data,
      success: (res) => {
        const statusCode = res.statusCode || 0;
        const body = res.data && typeof res.data === 'object' ? res.data : {};
        if (!requestSuccess(statusCode, body)) {
          const message = body.message || body.msg || `设备返回异常（${statusCode}）`;
          reject(makeError(message, body.code || statusCode));
          return;
        }
        const inner = body.data && typeof body.data === 'object' ? body.data : {};
        const sn = inner.sn || inner.deviceSn || inner.deviceId || body.sn || '';
        resolve({ sn: sn ? String(sn) : '', raw: body });
      },
      fail: (err) => {
        const raw = (err && err.errMsg) || '';
        const message = /timeout/i.test(raw)
          ? '设备响应超时，请确认已连接设备热点后重试'
          : '无法连接设备配网服务，请确认手机已连接设备热点';
        reject(makeError(message, 'DEVICE_UNREACHABLE'));
      },
    });
  });
}

// 手机已连上设备热点后，读取板端扫描到的 2.4GHz WiFi 列表，供用户选择家庭 WiFi。
function getBoardWifiList() {
  const cfg = provisionConfig();
  return new Promise((resolve, reject) => {
    wx.request({
      url: resolveProvisionUrl('/api/scan'),
      method: 'GET',
      timeout: cfg.requestTimeout || 8000,
      success: (res) => {
        const statusCode = res.statusCode || 0;
        const body = res.data && typeof res.data === 'object' ? res.data : {};
        if (!requestSuccess(statusCode, body)) {
          const message = body.message || body.msg || `设备返回异常（${statusCode}）`;
          reject(makeError(message, body.code || statusCode));
          return;
        }
        const rawList = Array.isArray(body.networks) ? body.networks : [];
        const found = {};
        rawList.forEach((item) => {
          const ssid = item && typeof item.ssid === 'string' ? item.ssid : '';
          if (!ssid || isDeviceAp(ssid)) return;
          const parsed = Number(item.signal_dbm);
          const signalDbm = Number.isFinite(parsed) ? parsed : -999;
          if (!found[ssid] || signalDbm > found[ssid].signalDbm) {
            found[ssid] = {
              ssid,
              signalDbm,
              signalText: signalText(signalDbm),
              channel: item.channel,
            };
          }
        });
        resolve(Object.keys(found)
          .map((ssid) => found[ssid])
          .sort((a, b) => b.signalDbm - a.signalDbm));
      },
      fail: (err) => {
        const raw = (err && err.errMsg) || '';
        const message = /timeout/i.test(raw)
          ? '读取设备扫描的 WiFi 超时，请保持连接设备热点后重试'
          : '无法读取设备扫描到的 WiFi，请确认手机仍连接设备热点后重试';
        reject(makeError(message, 'DEVICE_UNREACHABLE'));
      },
    });
  });
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

module.exports = {
  isIOS,
  isAndroid,
  isDeviceAp,
  scanDeviceAps,
  cancelScan,
  getCurrentWifiSsid,
  detectConnectedDeviceAp,
  connectToDeviceAp,
  connectToHomeWifi,
  sendWifiToDevice,
  getBoardWifiList,
  wait,
  formatWifiError,
};
