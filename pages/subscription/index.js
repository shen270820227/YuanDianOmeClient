const ome = require('../../utils/ome');
const api = require('../../api/ome');
const { getToken } = require('../../utils/request');

function quotaRow(name, used, total) {
  const safeTotal = Number(total) || 0;
  const safeUsed = Number(used) || 0;
  return {
    name,
    used: safeUsed,
    total: safeTotal,
    percent: safeTotal ? Math.min(100, Math.round((safeUsed / safeTotal) * 100)) : 0,
  };
}

Page({
  data: {
    authorized: false,
    planName: '首年服务',
    planPrice: '已含在设备里',
    planNext: '次年 89.9 元/年，到期前再提醒续费',
    quotas: [
      { name: '云端识别', used: 0, total: 60, percent: 0 },
      { name: '语音开放句', used: 0, total: 60, percent: 0 },
      { name: '菜谱生成', used: 0, total: 25, percent: 0 },
    ],
  },

  onLoad() {
    ome.guardLogin();
  },

  onShow() {
    if (!ome.guardLogin()) {
      this.setData({ authorized: false });
      return;
    }
    if (!getToken()) {
      this.setData({ authorized: false });
      ome.guardLogin();
      return;
    }
    this.setData({ authorized: true });
    Promise.all([
      api.getSubscription().catch(() => null),
      api.getQuota().catch((err) => {
        ome.toast(typeof err === 'string' ? err : '用量加载失败');
        return null;
      }),
    ]).then(([subscription, quota]) => {
      if (!ome.isLoggedIn()) {
        this.setData({ authorized: false });
        ome.guardLogin();
        return;
      }
      const next = {};
      if (subscription) {
        const endTime = subscription.endTime ? String(subscription.endTime).replace('T', ' ').slice(0, 10) : '';
        next.planName = subscription.planName || '首年服务';
        next.planPrice = subscription.status === 'active' ? subscription.priceText || '已含在设备里' : '未开通';
        next.planNext = `${subscription.autoRenew ? '到期自动续费' : '到期前再提醒续费'}${endTime ? ` · 有效期至 ${endTime}` : ''}`;
      }
      if (quota) {
        next.quotas = [
          quotaRow('云端识别', quota.recogUsed, quota.recogLimit || 60),
          quotaRow('语音开放句', quota.asrUsed, quota.asrLimit || 60),
          quotaRow('菜谱生成', quota.recipeUsed, quota.recipeLimit || 25),
        ];
      }
      if (Object.keys(next).length) this.setData(next);
    });
  },
});
