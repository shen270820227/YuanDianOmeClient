Page({
  data: {
    onlineText: '在线',
    rows: [
      { label: '供电', value: '常供电，适配器已连接' },
      { label: 'WiFi', value: '厨房 2.4G · 良好' },
      { label: '镜头洁净度', value: '良好，建议每周擦一次盖子' },
      { label: '门开检测', value: '关门读数 2.4 厘米 · 正常' },
      { label: '麦克风', value: '物理开关开着，录音时指示灯亮' },
      { label: '关节', value: '未松动' },
    ],
  },

  onLoad(query) {
    if (query && query.online === '0') {
      this.setData({ onlineText: '离线' });
    }
  },

  onCalibrate() {
    wx.showModal({
      title: '视角校准',
      content: '开门拍一张后看三件事：门搁架有没有完整入镜，顶层搁架看不看得见，门口有没有被吊柜挡住。',
      confirmText: '记录基线',
      success: (res) => {
        if (res.confirm) {
          wx.showToast({ title: '已记录基线', icon: 'success' });
        }
      },
    });
  },

  onClean() {
    wx.showModal({
      title: '擦镜头盖',
      content: '盖子可以拆下来。厨房油烟大约几周就会糊住画面，每周擦一次。擦完装回去即可。',
      showCancel: false,
    });
  },
});
