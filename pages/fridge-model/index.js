const ome = require('../../utils/ome');

Page({
  data: {
    id: 'ome-fridge',
    selected: {},
    skuId: 'white',
    image: '',
    modelName: '',
    selectedText: '',
    groups: [],
  },

  onLoad(query) {
    const id = query.id || 'ome-fridge';
    const device = ome.loadDevices().find((item) => item.id === id) || ome.homeFridge();
    const selected = ome.selectionFromModel(ome.getFridgeModel((device && device.modelId) || 'white'));
    this.setData({ id, selected }, () => this.refresh());
  },

  refresh() {
    const view = ome.buildSpecView(this.data.selected);
    this.setData({
      selected: view.selected,
      skuId: view.sku.id,
      image: view.sku.image,
      modelName: ome.modelLabel(view.sku),
      selectedText: view.selectedText,
      groups: view.groups,
    });
  },

  onPick(e) {
    const { key, value } = e.currentTarget.dataset;
    const next = ome.applySpec(this.data.selected, key, value);
    this.setData({ selected: next.selected }, () => this.refresh());
  },

  onConfirm() {
    const model = ome.applyFridgeModel(this.data.id, this.data.skuId);
    ome.toast(`已选${ome.modelLabel(model)}`);
    wx.navigateBack();
  },
});
