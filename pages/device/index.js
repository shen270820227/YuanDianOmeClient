const ome = require('../../utils/ome');
const api = require('../../api/ome');
const sync = require('../../utils/sync');
const { getToken } = require('../../utils/request');

function wifiSummary(shadow, online, device, room) {
  const prefix = device && device.wifiSsid ? `${device.wifiSsid} · ` : `${room} 2.4G · `;
  if (!online) return `${prefix}离线`;
  const rssi = shadow && shadow.wifiRssi;
  if (rssi == null) return `${prefix}${(device && device.wifi) || '未检测'}`;
  if (rssi >= -60) return `${prefix}良好`;
  if (rssi >= -75) return `${prefix}一般`;
  return `${prefix}较差`;
}

Page({
  data: {
    id: 'ome-fridge',
    tab: 'status',
    name: '元点 Ome',
    room: '厨房',
    online: true,
    modelName: '',
    kind: 'ome',
    isCamera: false,
    icon: '/static/ome/device-ome.png',
    grade: '优',
    wifiText: '2.4G · 良好',
    lensText: '洁净',
    powerLabel: 'USB 常供电',
    doorLabel: '已关闭',
    shadow: null,
  },

  onLoad(query) {
    this.setData({ id: query.id || 'ome-fridge' });
    ome.guardLogin();
  },

  onShow() {
    if (!ome.guardLogin()) return;
    if (getToken()) {
      sync.syncFromServer().then(() => {
        this.refresh();
        this.loadShadow();
      }).catch(() => {
        if (!ome.isLoggedIn()) {
          ome.guardLogin();
          return;
        }
        this.refresh();
        this.loadShadow();
      });
      return;
    }
    ome.guardLogin();
  },

  currentDevice() {
    return ome.loadDevices().find((item) => item.id === this.data.id) || ome.homeFridge() || {};
  },

  loadShadow() {
    const device = this.currentDevice();
    if (!getToken() || !/^\d+$/.test(String(device.id || ''))) return;
    api
      .getDeviceShadow(Number(device.id))
      .then((shadow) => {
        if (!shadow) return;
        this.setData({ shadow }, () => this.refresh());
      })
      .catch(() => {});
  },

  refresh() {
    const device = this.currentDevice();
    const name = device.name || '元点 Ome';
    const isCamera = device.kind === 'camera';
    const room = device.room || (isCamera ? '玄关' : '厨房');
    const shadow = this.data.shadow;
    const online = shadow && shadow.online !== undefined ? !!shadow.online && device.online !== false : device.online !== false;
    const lens = (shadow && shadow.cameraStatus) || device.lens || '未知';
    const grade = !online ? '离线'
      : (!lens || lens === '未知' || lens === '未检测') ? '未知'
        : (lens === '洁净' || lens === '正常' ? '优' : '良');
    wx.setNavigationBarTitle({ title: name });
    wx.setNavigationBarColor({
      frontColor: '#000000',
      backgroundColor: this.data.tab === 'device' ? '#f3f4f6' : '#d7ebfb',
    });
    this.setData({
      name,
      room,
      online,
      kind: isCamera ? 'camera' : 'ome',
      isCamera,
      icon: isCamera ? '/static/ome/device-camera.png' : '/static/ome/device-ome.png',
      modelName: isCamera ? '元点智能摄像头' : ome.modelLabel(ome.getFridgeModel(device.modelId)),
      grade,
      wifiText: wifiSummary(shadow, online, device, room),
      lensText: lens,
      powerLabel: (shadow && shadow.powerSource === 'battery' ? '电池供电' : device.powerLabel) || 'USB 常供电',
      doorLabel: shadow && shadow.doorState === 'open' ? '开启' : shadow && shadow.doorState === 'closed' ? '已关闭' : device.doorLabel || '未知',
    });
  },

  onTab(e) {
    this.setData({ tab: e.currentTarget.dataset.tab }, () => this.refresh());
  },

  onPickModel() {
    wx.navigateTo({ url: `/pages/fridge-model/index?id=${this.data.id}` });
  },

  onCalibrate() {
    wx.showModal({
      title: '视角校准',
      content: '开门拍一张后看三件事：门搁架有没有完整入镜，顶层搁架看不看得见，门口有没有被吊柜挡住。',
      confirmText: '记录基线',
      success: (res) => {
        if (!res.confirm) return;
        const device = this.currentDevice();
        if (!getToken() || !/^\d+$/.test(String(device.id || ''))) {
          ome.toast('已记录基线');
          return;
        }
        const shadow = this.data.shadow || {};
        api
          .reportInstallCheck(Number(device.id), {
            cameraOk: !shadow.cameraStatus || shadow.cameraStatus === '正常',
            tofOk: shadow.tofCm == null || shadow.tofCm > 0,
            micOk: !shadow.micStatus || shadow.micStatus === '正常',
            speakerOk: !shadow.speakerStatus || shadow.speakerStatus === '正常',
            networkOk: this.data.online,
          })
          .then(() => api.getDeviceShadow(Number(device.id)))
          .then((next) => {
            if (next) this.setData({ shadow: next }, () => this.refresh());
            ome.toast('已记录基线');
          })
          .catch((err) => ome.toast(typeof err === 'string' ? err : '基线记录失败'));
      },
    });
  },

  onDetect() {
    const shadow = this.data.shadow || {};
    const lines = [
      `供电：${this.data.powerLabel}`,
      `网络：${this.data.wifiText}`,
      `镜头：${this.data.lensText}`,
      `门状态：${this.data.doorLabel}`,
    ];
    if (shadow.micStatus) lines.push(`麦克风：${shadow.micStatus}`);
    if (shadow.speakerStatus) lines.push(`扬声器：${shadow.speakerStatus}`);
    if (shadow.installLabel) lines.push(`安装：${shadow.installLabel}`);
    if (shadow.storagePct != null) lines.push(`存储余量：${shadow.storagePct}%`);
    if (shadow.tofCm != null) lines.push(`TOF 读数：${shadow.tofCm}cm`);
    wx.showModal({
      title: '智能检测',
      content: lines.join('\n'),
      confirmText: '知道了',
      showCancel: false,
    });
  },

  onNetwork() {
    const shadow = this.data.shadow || {};
    const extra = shadow.storagePct != null ? ` · 存储余量 ${shadow.storagePct}%` : '';
    ome.toast(`${this.data.wifiText}${extra}`);
  },

  onName() {
    wx.showModal({
      title: '设备名称',
      editable: true,
      placeholderText: '请输入设备名称',
      content: this.data.name,
      success: (res) => {
        if (!res.confirm) return;
        const name = String(res.content || '').trim();
        if (!name) return ome.toast('请输入设备名称');
        ome.saveDevicePatch(this.data.id, { name });
        if (getToken()) {
          api.updateDevice(Number(this.data.id), { name }).then(() => sync.syncFromServer()).then(() => this.refresh());
        }
        this.refresh();
      },
    });
  },

  onRoom() {
    const rooms = ['厨房', '客厅', '餐厅', '阳台', '卧室', '自定义'];
    wx.showActionSheet({
      itemList: rooms,
      success: (res) => {
        const room = rooms[res.tapIndex];
        if (!room) return;
        if (room !== '自定义') {
          ome.saveDevicePatch(this.data.id, { room });
          if (getToken()) api.updateDevice(Number(this.data.id), { name: this.data.name, room }).catch(() => {});
          this.refresh();
          return;
        }
        wx.showModal({
          title: '摆放位置',
          editable: true,
          placeholderText: '例如：厨房',
          content: this.data.room,
          success: (modalRes) => {
            if (!modalRes.confirm) return;
            const nextRoom = String(modalRes.content || '').trim();
            if (!nextRoom) return ome.toast('请输入摆放位置');
            ome.saveDevicePatch(this.data.id, { room: nextRoom });
            if (getToken()) api.updateDevice(Number(this.data.id), { name: this.data.name, room: nextRoom }).catch(() => {});
            this.refresh();
          },
        });
      },
    });
  },

  onHelp(e) {
    wx.navigateTo({ url: `/pages/device-help/index?type=${e.currentTarget.dataset.type}&id=${this.data.id}` });
  },

  onFeature() {
    wx.navigateTo({ url: `/pages/device-feature/index?id=${this.data.id}` });
  },

  onUnbind() {
    wx.showModal({
      title: '解绑设备',
      content: '解绑后将无法继续查看该设备，且该家庭内没有其他设备时会同时删除该家庭，确定解绑吗？',
      confirmText: '解绑',
      success: (res) => {
        if (!res.confirm) return;
        const finish = () => {
          ome.saveDevices(ome.loadDevices().filter((item) => item.id !== this.data.id));
          ome.toast('已解绑');
          wx.switchTab({ url: '/pages/space/index' });
        };
        if (!getToken()) {
          finish();
          return;
        }
        api
          .deleteDevice(Number(this.data.id))
          .then(() => sync.syncFromServer())
          .then(finish)
          .catch((err) => ome.toast(typeof err === 'string' ? err : '解绑失败'));
      },
    });
  },
});
