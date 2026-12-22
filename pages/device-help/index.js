const ome = require('../../utils/ome');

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
      this.setData({
        rows: [
          { label: '设备名称', value: device.name || '元点 Ome' },
          { label: '型号', value: ome.modelLabel(ome.getFridgeModel(device.modelId)) },
          { label: '摆放位置', value: device.room || '厨房' },
          { label: '在线状态', value: device.online === false ? '离线' : '在线' },
          { label: '供电', value: '常供电，适配器已连接' },
          { label: 'WiFi', value: '厨房 2.4G · 良好' },
          { label: '镜头洁净度', value: '良好，建议每周擦一次盖子' },
          { label: '门开检测', value: '关门读数 2.4 厘米 · 正常' },
          { label: '麦克风', value: '物理开关开着，录音时指示灯亮' },
        ],
      });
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
