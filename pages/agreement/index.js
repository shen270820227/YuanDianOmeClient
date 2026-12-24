const { getAgreement } = require('../../utils/agreements');

Page({
  data: {
    title: '用户协议',
    docTitle: '',
    updatedAt: '',
    effectiveAt: '',
    intro: [],
    sections: [],
  },

  onLoad(query) {
    const type = (query && query.type) || 'terms';
    const doc = getAgreement(type);
    wx.setNavigationBarTitle({ title: doc.title });
    this.setData({
      title: doc.title,
      docTitle: doc.docTitle,
      updatedAt: doc.updatedAt,
      effectiveAt: doc.effectiveAt,
      intro: doc.intro,
      sections: doc.sections,
    });
  },
});
