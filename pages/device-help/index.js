const ome = require('../../utils/ome');
const api = require('../../api/ome');
const { getToken } = require('../../utils/request');

const HELP = {
  legal: {
    title: '法律信息',
    paragraphs: [
      '元点 Ome 仅在开关门时识别冰箱内食材，不上传原始影像，不录人脸。',
      '账号资料、设备信息和识别结果仅用于本机展示与家庭空间管理。你可以在设备设置中关闭识别同意。',
    ],
  },
  faq: {
    title: '常见问题',
    paragraphs: [
      '如何确认识别结果？首页出现待确认时，打开待确认界面，按放入时间核对可能的食材后再确认。',
      '如何修改食材？点开首页展示卡片或食材总览，可直接改名称、分量和位置。',
      '如何更换冰箱外观？进入设备状态页，点冰箱选型后确认即可。',
    ],
  },
  feedback: {
    title: '问题与建议',
    paragraphs: ['欢迎告诉我们使用中遇到的问题，或对冰箱识别的建议。'],
  },
};

function buildDeviceRows(device, shadow) {
  const isCamera = device.kind === 'camera';
  const room = device.room || (isCamera ? '玄关' : '厨房');
  const s = shadow || {};
  const online = s.online !== undefined ? !!s.online && device.online !== false : device.online !== false;
  const rssi = s.wifiRssi;
  const signal = rssi == null ? null : rssi >= -60 ? '良好' : rssi >= -75 ? '一般' : '较差';
  const wifiPrefix = device.wifiSsid ? `${device.wifiSsid} · ` : `${room} 2.4G · `;
  const wifiValue = !online ? `${wifiPrefix}离线` : `${wifiPrefix}${signal || device.wifi || '未检测'}`;
  const rows = [
    { label: '设备名称', value: device.name || (isCamera ? '门口摄像头' : '元点 Ome') },
    {
      label: '型号',
      value: isCamera ? '元点智能摄像头' : device.fridgeName || ome.modelLabel(ome.getFridgeModel(device.modelId)),
    },
    { label: '摆放位置', value: room },
    { label: '在线状态', value: online ? '在线' : '离线' },
    { label: '供电', value: s.powerSource === 'battery' ? '电池供电' : device.powerLabel || 'USB 常供电' },
    { label: 'WiFi', value: wifiValue },
    { label: '镜头洁净度', value: s.cameraStatus || device.lens || '洁净' },
  ];
  if (device.sn) rows.push({ label: '设备序列号', value: device.sn });
  if (device.firmware) rows.push({ label: '固件版本', value: device.firmware });
  if (s.installLabel) rows.push({ label: '安装状态', value: s.installLabel });
  if (s.storagePct != null) rows.push({ label: '存储余量', value: `${s.storagePct}%` });
  if (!isCamera) {
    const tof = s.tofCm != null ? `关门读数 ${s.tofCm} 厘米` : '等待检测';
    rows.push(
      { label: '门开检测', value: `${device.doorLabel || '未知'} · ${tof}` },
      { label: '麦克风', value: s.micStatus || '正常' },
      { label: '扬声器', value: s.speakerStatus || '正常' },
    );
  }
  return rows;
}

Page({
  data: {
    type: 'info',
    id: 'ome-fridge',
    title: '',
    paragraphs: [],
    rows: [],
    feedback: '',
  },

  onLoad(query) {
    const type = query.type || 'info';
    const id = query.id || 'ome-fridge';
    this.setData({ type, id });
    if (type === 'info') {
      const device = ome.loadDevices().find((item) => item.id === id) || ome.homeFridge() || {};
      wx.setNavigationBarTitle({ title: '设备信息' });
      this.setData({ rows: buildDeviceRows(device) });
      if (getToken() && /^\d+$/.test(String(device.id || ''))) {
        api
          .getDeviceShadow(Number(device.id))
          .then((shadow) => {
            if (shadow) this.setData({ rows: buildDeviceRows(device, shadow) });
          })
          .catch(() => {});
      }
      return;
    }
    const help = HELP[type] || HELP.faq;
    wx.setNavigationBarTitle({ title: help.title });
    this.setData({ title: help.title, paragraphs: help.paragraphs });
  },

  onFeedback(e) {
    this.setData({ feedback: e.detail.value });
  },

  onSubmit() {
    if (!String(this.data.feedback || '').trim()) return ome.toast('请输入问题或建议');
    ome.toast('已收到');
    wx.navigateBack();
  },
});
