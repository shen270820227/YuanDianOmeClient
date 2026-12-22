const ome = require('../../utils/ome');

Page({
  data: {
    quotas: [
      { name: '云端识别', used: 18, total: 60, percent: 30 },
      { name: '语音开放句', used: 6, total: 60, percent: 10 },
      { name: '菜谱生成', used: 4, total: 25, percent: 16 },
    ],
  },

  onShow() {
    if (ome.requireLogin()) return;
    wx.navigateBack({ fail: () => wx.switchTab({ url: '/pages/my/index' }) });
  },
});
