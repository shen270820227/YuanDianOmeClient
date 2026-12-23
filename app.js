const ome = require('./utils/ome');
const sync = require('./utils/sync');
const { getToken } = require('./utils/request');

App({
  onLaunch() {
    if (getToken()) {
      ome.loadItems();
      ome.loadDevices();
      ome.loadHomes();
      ome.loadMessages();
      ome.loadSettings();
      ome.loadUserSettings();
      ome.loadUser();
      ome.loadAccounts();
      sync.syncFromServer().catch(() => {});
    } else {
      // 未登录不读取任何业务缓存，避免旧会话数据在登录前展示
      ome.clearSessionData();
      ome.loadUser();
      ome.loadUserSettings();
    }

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
