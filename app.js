const ome = require('./utils/ome');

App({
  onLaunch() {
    ome.loadItems();
    ome.loadDevices();
    ome.loadHomes();
    ome.loadUser();
    ome.loadAccounts();
    ome.loadMessages();
    ome.loadSettings();
    ome.loadUserSettings();

    const launchPage = ome.loadUserSettings().launchPage;
    if (launchPage === 'space') {
      wx.switchTab({ url: '/pages/space/index' });
    } else if (launchPage === 'my') {
      wx.switchTab({ url: '/pages/my/index' });
    }

    const updateManager = wx.getUpdateManager();
    updateManager.onUpdateReady(() => {
      wx.showModal({
        title: '更新提示',
        content: '新版本已经准备好，是否重启应用？',
        success(res) {
          if (res.confirm) {
            updateManager.applyUpdate();
          }
        },
      });
    });
  },
  globalData: {
    userInfo: null,
  },
});
