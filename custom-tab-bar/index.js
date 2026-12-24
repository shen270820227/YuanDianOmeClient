Component({
  data: {
    value: 'home',
    hidden: false,
    list: [
      { value: 'home', label: '首页', icon: '/static/ome/home.png', iconOn: '/static/ome/home-on.png' },
      { value: 'space', label: '空间', icon: '/static/ome/space.png', iconOn: '/static/ome/space-on.png' },
      { value: 'my', label: '我的', icon: '/static/ome/my.png', iconOn: '/static/ome/my-on.png' },
    ],
  },
  lifetimes: {
    ready() {
      const pages = getCurrentPages();
      const curPage = pages[pages.length - 1];
      if (!curPage) return;
      const nameRe = /pages\/(\w+)\/index/.exec(curPage.route);
      if (nameRe && nameRe[1]) {
        this.setData({ value: nameRe[1] });
      }
    },
  },
  methods: {
    onTap(e) {
      const { value } = e.currentTarget.dataset;
      if (!value || value === this.data.value) return;
      wx.switchTab({ url: `/pages/${value}/index` });
    },
  },
});
