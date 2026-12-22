const ome = require('../../utils/ome');

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function fridgeBox(fridge, board, body) {
  const width = fridge.width;
  const height = fridge.height;
  return {
    left: fridge.left - board.left + width * (body.left || 0),
    right: fridge.right - board.left - width * (body.right || 0),
    top: fridge.top - board.top + height * (body.top || 0),
    bottom: fridge.bottom - board.top - height * (body.bottom || 0),
  };
}

function fridgeExit(foodX, foodY, toX, toY, box) {
  const dx = toX - foodX;
  const dy = toY - foodY;
  const hits = [];
  if (dx !== 0) {
    [box.left, box.right].forEach((edge) => {
      const t = (edge - foodX) / dx;
      const y = foodY + t * dy;
      if (t > 0 && y >= box.top - 0.5 && y <= box.bottom + 0.5) hits.push(t);
    });
  }
  if (dy !== 0) {
    [box.top, box.bottom].forEach((edge) => {
      const t = (edge - foodY) / dy;
      const x = foodX + t * dx;
      if (t > 0 && x >= box.left - 0.5 && x <= box.right + 0.5) hits.push(t);
    });
  }
  const t = hits.length ? Math.min(...hits) : 1;
  return { x: foodX + t * dx, y: foodY + t * dy };
}

function cardAttach(cardLeft, cardTop, cardW, cardH, toX, toY) {
  const cx = cardLeft + cardW / 2;
  const cy = cardTop + cardH / 2;
  const dx = toX - cx;
  const dy = toY - cy;
  if (!dx && !dy) return { x: cx, y: cy };
  const tx = dx ? cardW / 2 / Math.abs(dx) : Infinity;
  const ty = dy ? cardH / 2 / Math.abs(dy) : Infinity;
  const t = Math.min(tx, ty);
  return { x: cx + dx * t, y: cy + dy * t };
}

function leaderOf(food, card, board, fridge, body) {
  const foodX = food.left + food.width / 2 - board.left;
  const foodY = food.top + food.height / 2 - board.top;
  const cardLeft = card.left - board.left;
  const cardTop = card.top - board.top;
  const cardCx = cardLeft + card.width / 2;
  const cardCy = cardTop + card.height / 2;
  const box = fridgeBox(fridge, board, body);
  const exit = fridgeExit(foodX, foodY, cardCx, cardCy, box);
  const attach = cardAttach(cardLeft, cardTop, card.width, card.height, exit.x, exit.y);
  const dx = exit.x - attach.x;
  const dy = exit.y - attach.y;
  return {
    x: attach.x,
    y: attach.y,
    w: Math.sqrt(dx * dx + dy * dy),
    deg: (Math.atan2(dy, dx) * 180) / Math.PI,
  };
}

Page({
  data: {
    statusBarHeight: 20,
    navRightPad: 96,
    activeTab: 'mine',
    tabs: [{ label: '我家', value: 'mine' }],
    items: [],
    pendingCount: 0,
    riskCount: 0,
    itemCount: 0,
    selectedId: '',
    selected: null,
    fridgeImage: '/static/ome/fridge-white.jpg',
    fridgeBody: { left: 0.182, right: 0.096, top: 0.065, bottom: 0.063 },
    leaders: [],
    pendingOpen: false,
    pendingGroups: [],
    pendingChoice: {},
    overviewOpen: false,
    pickerOpen: false,
    pickerKind: '',
    pickerTitle: '',
    pickerColumns: [],
    pickerValue: [0],
    draggingId: '',
  },

  onLoad() {
    this.setData({ statusBarHeight: ome.statusBarHeight(), navRightPad: ome.navRightPad() });
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ value: 'home' });
    }
    const tabs = ome.homeTabs();
    const activeTab = tabs.some((tab) => tab.value === this.data.activeTab) ? this.data.activeTab : 'mine';
    this.setData({ tabs, activeTab }, () => {
      this.refresh();
      this.maybePromptPending();
    });
  },

  onHide() {
    ome.setPendingPrompted(false);
  },

  refresh(selectedId) {
    const nextId = selectedId === undefined ? this.data.selectedId : selectedId;
    const view = ome.fridgeView(this.data.activeTab, nextId);
    this.setData(
      {
        items: view.items,
        pendingCount: view.pendingCount,
        riskCount: view.riskCount,
        itemCount: view.itemCount,
        selectedId: view.selected ? view.selected.id : '',
        selected: this.data.pendingOpen || this.data.overviewOpen ? null : view.selected,
        fridgeImage: view.fridgeImage,
        fridgeBody: view.fridgeBody,
        pendingGroups: ome.pendingGroups(view.items, this.data.pendingChoice),
      },
      () => this.layoutBoard(),
    );
  },

  maybePromptPending() {
    if (this.data.activeTab !== 'mine' || ome.getPendingPrompted() || this.data.pendingOpen) return;
    if (!ome.loadItems().some((item) => item.pending)) return;
    ome.setPendingPrompted(true);
    this.openPendingSheet();
  },

  onTabChange(e) {
    const { value } = e.currentTarget.dataset;
    if (!value || value === this.data.activeTab) return;
    this.setData(
      { activeTab: value, selectedId: '', overviewOpen: false, pendingOpen: false, pickerOpen: false },
      () => this.refresh(''),
    );
  },

  onFridgeLoad() {
    this.layoutBoard();
  },

  layoutBoard() {
    if (this.data.activeTab !== 'mine' || !this.data.items.length) {
      this.setData({ leaders: [] });
      return;
    }
    const query = this.createSelectorQuery();
    query.select('#fridge-board').boundingClientRect();
    query.select('#cartoon-fridge').boundingClientRect();
    query.selectAll('.callout').boundingClientRect();
    query.selectAll('.food-pic').boundingClientRect();
    query.exec((res) => {
      const board = res[0];
      const fridge = res[1];
      const cards = res[2] || [];
      const foods = res[3] || [];
      if (!board || !fridge || !board.height || !fridge.height) return;

      const stored = wx.getStorageSync('ome_callout_pos_v2') || {};
      const sample = cards[0];
      const defaults = ome.defaultCalloutPos(this.data.items, {
        fridgeTop: ((fridge.top - board.top) / board.height) * 100,
        fridgeHeight: (fridge.height / board.height) * 100,
        cardH: sample ? (sample.height / board.height) * 100 : 6,
        rightX: sample ? Math.max(0, 100 - (sample.width / board.width) * 100) : 83,
      });
      let changed = false;
      const items = this.data.items.map((item) => {
        const saved = stored[item.id];
        if (saved && typeof saved.x === 'number' && typeof saved.y === 'number') return item;
        const next = defaults[item.id];
        if (!next) return item;
        if (item.calloutX === next.x && item.calloutY === next.y) return item;
        changed = true;
        return { ...item, calloutX: next.x, calloutY: next.y };
      });

      const leaders = foods
        .map((food, index) => {
          const card = cards[index];
          const item = this.data.items[index];
          if (!card || !item) return null;
          const line = leaderOf(food, card, board, fridge, this.data.fridgeBody);
          return { id: item.id, pending: item.pending, ...line };
        })
        .filter(Boolean);

      if (changed) {
        this.setData({ items }, () => this.layoutBoard());
        return;
      }
      this.setData({ leaders });
    });
  },

  onCalloutStart(e) {
    const { id } = e.currentTarget.dataset;
    const touch = e.touches[0];
    this.drag = {
      id,
      startX: touch.clientX,
      startY: touch.clientY,
      moved: false,
      originX: 0,
      originY: 0,
    };
    const item = this.data.items.find((entry) => entry.id === id);
    if (item) {
      this.drag.originX = item.calloutX;
      this.drag.originY = item.calloutY;
    }
    this.createSelectorQuery()
      .select('#fridge-board')
      .boundingClientRect()
      .selectAll('.callout')
      .boundingClientRect()
      .exec((res) => {
        if (!this.drag) return;
        this.drag.board = res[0];
        const cards = res[1] || [];
        const index = this.data.items.findIndex((entry) => entry.id === id);
        this.drag.card = cards[index];
      });
  },

  onCalloutMove(e) {
    if (!this.drag || !this.drag.board || !this.drag.card) return;
    const touch = e.touches[0];
    const dx = touch.clientX - this.drag.startX;
    const dy = touch.clientY - this.drag.startY;
    if (dx * dx + dy * dy > 25) this.drag.moved = true;
    const maxX = 100 - (this.drag.card.width / this.drag.board.width) * 100;
    const maxY = 100 - (this.drag.card.height / this.drag.board.height) * 100;
    const x = clamp(this.drag.originX + (dx / this.drag.board.width) * 100, 0, maxX);
    const y = clamp(this.drag.originY + (dy / this.drag.board.height) * 100, 0, maxY);
    this.drag.x = x;
    this.drag.y = y;
    const items = this.data.items.map((item) => (item.id === this.drag.id ? { ...item, calloutX: x, calloutY: y } : item));
    this.setData({ items, draggingId: this.drag.id }, () => this.layoutBoard());
  },

  onCalloutEnd() {
    if (!this.drag) return;
    if (this.drag.moved) {
      ome.saveCalloutPos(this.drag.id, { x: this.drag.x, y: this.drag.y });
      this.calloutMoved = true;
    }
    this.setData({ draggingId: '' });
    this.drag = null;
  },

  onFoodTap(e) {
    if (this.calloutMoved) {
      this.calloutMoved = false;
      return;
    }
    const { id } = e.currentTarget.dataset;
    const foodItem = ome.loadItems().find((item) => item.id === id);
    if (foodItem && foodItem.pending) {
      this.openPendingSheet();
      return;
    }
    const nextId = this.data.selectedId === id ? '' : id;
    this.setData({ overviewOpen: false, selectedId: nextId }, () => this.refresh(nextId));
  },

  onPendingTap() {
    this.openPendingSheet();
  },

  openPendingSheet() {
    const pending = ome.loadItems().filter((item) => item.pending);
    if (!pending.length) {
      ome.toast('没有待确认的物品');
      return;
    }
    const pendingChoice = { ...this.data.pendingChoice };
    pending.forEach((item) => {
      if (!pendingChoice[item.id]) pendingChoice[item.id] = item.name;
    });
    this.setData({ pendingChoice, pendingOpen: true, overviewOpen: false, selectedId: '', selected: null, pickerOpen: false }, () =>
      this.refresh(''),
    );
  },

  onClosePending() {
    this.setData({ pendingOpen: false }, () => this.refresh(''));
  },

  onPendingChoice(e) {
    const { id, name } = e.currentTarget.dataset;
    this.setData({ pendingChoice: { ...this.data.pendingChoice, [id]: name } }, () => this.refresh(''));
  },

  onPendingConfirm(e) {
    const { id } = e.currentTarget.dataset;
    const name = this.data.pendingChoice[id];
    const next = ome.confirmPendingItem(id, name);
    const pendingChoice = { ...this.data.pendingChoice };
    delete pendingChoice[id];
    this.setData({ pendingChoice, pendingOpen: next.some((item) => item.pending) }, () => this.refresh(''));
  },

  onOverview() {
    this.setData({ overviewOpen: true, selectedId: '', selected: null, pendingOpen: false }, () => this.refresh(''));
  },

  onCloseOverview() {
    this.setData({ overviewOpen: false, pickerOpen: false }, () => this.refresh(''));
  },

  onOverviewItem(e) {
    const { id } = e.currentTarget.dataset;
    const foodItem = ome.loadItems().find((item) => item.id === id);
    if (foodItem && foodItem.pending) {
      this.openPendingSheet();
      return;
    }
    this.setData({ overviewOpen: false, selectedId: id }, () => this.refresh(id));
  },

  onClosePanel() {
    this.setData({ selectedId: '', pickerOpen: false }, () => this.refresh(''));
  },

  onNameBlur(e) {
    const selected = this.data.selected;
    if (!selected) return;
    const next = String(e.detail.value || '').trim();
    if (!next) {
      ome.toast('内容不能为空');
      this.refresh(selected.id);
      return;
    }
    if (next === selected.name) return;
    ome.saveItems(
      ome.loadItems().map((item) =>
        item.id === selected.id ? { ...item, name: next, iconId: ome.iconIdByName(next, item.iconId || item.id), pending: false } : item,
      ),
    );
    this.refresh(selected.id);
  },

  onPickPortion() {
    const selected = this.data.selected;
    if (!selected) return;
    const next = ome.portionColumns(selected.portion);
    this.setData({
      pickerOpen: true,
      pickerKind: 'portion',
      pickerTitle: '选择分量',
      pickerColumns: next.columns,
      pickerValue: next.indices,
    });
  },

  onPickZone() {
    const selected = this.data.selected;
    if (!selected) return;
    this.setData({
      pickerOpen: true,
      pickerKind: 'zone',
      pickerTitle: '选择位置',
      pickerColumns: [ome.ZONES.map((zone) => zone.name)],
      pickerValue: [Math.max(0, ome.ZONES.findIndex((zone) => zone.id === selected.zone))],
    });
  },

  onPickerChange(e) {
    this.setData({ pickerValue: e.detail.value });
  },

  onPickerCancel() {
    this.setData({ pickerOpen: false });
  },

  onPickerOk() {
    const selected = this.data.selected;
    if (!selected) {
      this.setData({ pickerOpen: false });
      return;
    }
    if (this.data.pickerKind === 'portion') {
      const amount = this.data.pickerColumns[0][this.data.pickerValue[0]];
      const unit = this.data.pickerColumns[1][this.data.pickerValue[1]];
      const portion = `${amount}${unit}`;
      if (portion !== selected.portion) {
        ome.saveItems(ome.loadItems().map((item) => (item.id === selected.id ? { ...item, portion, pending: false } : item)));
      }
    } else {
      const zone = ome.ZONES[this.data.pickerValue[0]];
      if (zone && zone.id !== selected.zone) {
        ome.saveItems(ome.loadItems().map((item) => (item.id === selected.id ? { ...item, zone: zone.id, pending: false } : item)));
      }
    }
    this.setData({ pickerOpen: false }, () => this.refresh(selected.id));
  },

  onFreezerTap() {
    ome.toast('冷冻区目前只保留外形');
  },

  onReset() {
    ome.resetItems();
    this.setData({ selectedId: '', pendingOpen: false, pendingChoice: {} }, () => {
      this.refresh('');
      this.maybePromptPending();
    });
  },
});
