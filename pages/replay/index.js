import { listVideos } from '~/api/video';

function formatSize(size = 0) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

Page({
  data: {
    homeId: '',
    homeName: '我家',
    loading: true,
    videoList: [],
  },

  onLoad(options) {
    const homeId = options.homeId || '';
    const homeName = options.homeName ? decodeURIComponent(options.homeName) : '我家';
    this.setData({ homeId, homeName });
    wx.setNavigationBarTitle({ title: '设备回放' });
    this.loadVideos();
  },

  onShow() {
    if (!this.data.loading) {
      this.loadVideos();
    }
  },

  onPullDownRefresh() {
    this.loadVideos().finally(() => {
      wx.stopPullDownRefresh();
    });
  },

  loadVideos() {
    this.setData({ loading: true });
    return listVideos()
      .then((res) => {
        const list = (res.data || []).map((item) => ({
          ...item,
          sizeText: formatSize(item.size || 0),
          timeText: item.createdAt ? new Date(item.createdAt).toLocaleString() : '',
        }));
        this.setData({ videoList: list, loading: false });
      })
      .catch(() => {
        this.setData({ videoList: [], loading: false });
        wx.showToast({ title: '视频列表加载失败', icon: 'none' });
      });
  },
});
