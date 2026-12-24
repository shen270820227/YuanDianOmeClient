const ome = require('../../utils/ome');

// 登录统一以底部弹层形式展示在“我的”页，旧登录页入口直接重定向过去
Page({
  onLoad() {
    ome.openLoginSheet();
  },
});
