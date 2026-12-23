const ome = require('../../utils/ome');
const api = require('../../api/ome');
const { getToken, appendToken } = require('../../utils/request');

function formatSize(size = 0) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    Promise.resolve(promise).then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

Page({
  data: {
    authorized: false,
    homeId: '',
    homeName: '我家',
    loading: true,
    loadError: false,
    videoList: [],
    errorMap: {},
  },

  onLoad(options) {
    const homeId = options.homeId || '';
    const homeName = options.homeName ? decodeURIComponent(options.homeName) : '我家';
    this.setData({ homeId, homeName });
    wx.setNavigationBarTitle({ title: '设备回放' });
    if (!ome.guardLogin()) return;
    this.setData({ authorized: true });
    this.loadVideos();
  },

  onShow() {
    if (!ome.guardLogin()) {
      this.setData({ authorized: false, videoList: [] });
      return;
    }
    this.setData({ authorized: true });
    if (!this.data.loading) {
      this.loadVideos();
    }
  },

  onPullDownRefresh() {
    const done = () => wx.stopPullDownRefresh();
    this.loadVideos().then(done, done);
  },

  loadVideos() {
    if (!ome.guardLogin() || !getToken()) {
      this.setData({ authorized: false, loading: false, videoList: [] });
      return Promise.resolve();
    }
    this.setData({ loading: true, loadError: false, errorMap: {} });
    const render = (list) => {
      this.setData({
        videoList: (list || [])
          .filter((item) => !item.mime || String(item.mime).indexOf('video') === 0 || item.playUrl)
          .map((item) => {
            const ossName = item.ossKey ? String(item.ossKey).split('/').pop() : '';
            return {
              ...item,
              originalName: item.originalName || ossName || item.mediaType || '开门回看',
              playUrl: appendToken(item.playUrl || item.visitUrl || ''),
              sizeText: formatSize(item.size || 0),
              timeText: item.createdAt || item.createTime ? new Date(item.createdAt || item.createTime).toLocaleString() : '',
            };
          }),
        loading: false,
      });
    };

    return withTimeout(
      api.getReplayList(/^\d+$/.test(this.data.homeId) ? this.data.homeId : ''),
      10000,
    )
      .then((list) => render(list))
      .catch(() => {
        if (!ome.isLoggedIn()) {
          this.setData({ authorized: false, loading: false, videoList: [] });
          ome.guardLogin();
          return;
        }
        this.setData({ loadError: true });
        render([]);
      });
  },

  onRetry() {
    this.loadVideos();
  },

  onVideoError(e) {
    const index = e.currentTarget && e.currentTarget.dataset ? e.currentTarget.dataset.index : -1;
    if (index === undefined || index === null || index < 0) return;
    const map = { ...this.data.errorMap, [index]: true };
    this.setData({ errorMap: map });
  },
});
