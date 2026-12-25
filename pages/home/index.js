const ome = require('../../utils/ome');
const api = require('../../api/ome');
const sync = require('../../utils/sync');
const { getToken } = require('../../utils/request');

const FOCUS_HOME_KEY = 'ome_home_focus_home_v1';
const TRASH_FAB_KEY = 'ome_trash_fab_pos_v1';
const BOOKMARK_DOCK_KEY = 'ome_bookmark_pos_v2';
const FRIDGE_SIZE_KEY = 'ome_fridge_size_v1';
const FRIDGE_SIZE_OPTIONS = [60, 80, 100, 120];
const FRIDGE_BASE_WIDTH = 464;
const FRIDGE_FOOD_SIZE = 40;
const BOOKMARK_SELECTOR = {
  pending: '.bookmark--pending',
  warn: '.bookmark--warn',
  cold: '.bookmark--cold',
};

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
    navBarHeight: 44,
    navRightPad: 96,
    activeTab: '',
    onHomeTab: true,
    tabs: [],
    items: [],
    overviewItems: [],
    pendingCount: 0,
    riskCount: 0,
    itemCount: 0,
    overviewCount: 0,
    hasFridge: false,
    selectedId: '',
    selected: null,
    fridgeImage: '/static/ome/fridge-white.jpg',
    fridgeBody: { left: 0.182, right: 0.096, top: 0.065, bottom: 0.063 },
    fridgeScale: 100,
    fridgeWidth: FRIDGE_BASE_WIDTH,
    foodIconSize: FRIDGE_FOOD_SIZE,
    fridgeSizeArmed: false,
    fridgeSizeOptions: FRIDGE_SIZE_OPTIONS,
    leaders: [],
    pendingOpen: false,
    pendingGroups: [],
    pendingChoice: {},
    overviewOpen: false,
    overviewMode: 'all',
    pickerOpen: false,
    pickerKind: '',
    pickerTitle: '',
    pickerColumns: [],
    pickerValue: [0],
    draggingId: '',
    trashOpen: false,
    trashHover: false,
    trashList: [],
    trashCount: 0,
    trashQueuedIds: [],
    trashSubmitting: false,
    trashFabMoved: false,
    trashFabStyle: '',
    trashFabArmed: false,
    bookmarkStyles: { pending: '', warn: '', cold: '' },
    bookmarkArmedKey: '',
  },

  onLoad() {
    this.setData(ome.navMetrics());
    this.applyFridgeScale();
    this.applyTrashFabPos();
    this.applyBookmarkPos();
  },

  applyFridgeScale() {
    let saved = 100;
    try {
      const val = Number(wx.getStorageSync(FRIDGE_SIZE_KEY));
      if (FRIDGE_SIZE_OPTIONS.indexOf(val) >= 0) saved = val;
    } catch (err) {
      saved = 100;
    }
    this.setData({
      fridgeScale: saved,
      fridgeWidth: Math.round((FRIDGE_BASE_WIDTH * saved) / 100),
      foodIconSize: Math.round((FRIDGE_FOOD_SIZE * saved) / 100),
    });
  },

  applyBookmarkPos() {
    let saved = null;
    try {
      saved = wx.getStorageSync(BOOKMARK_DOCK_KEY) || null;
    } catch (err) {
      saved = null;
    }
    const styles = { pending: '', warn: '', cold: '' };
    const positions = {};
    if (saved && typeof saved === 'object') {
      Object.keys(BOOKMARK_SELECTOR).forEach((key) => {
        const val = saved[key];
        if (typeof val === 'number' && val >= 0) {
          positions[key] = val;
          styles[key] = `bottom:${val}%;`;
        }
      });
    }
    this.bookmarkPositions = positions;
    this.setData({ bookmarkStyles: styles });
  },

  clearBookmarkTimer() {
    if (this.bookmarkTimer) {
      clearTimeout(this.bookmarkTimer);
      this.bookmarkTimer = null;
    }
  },

  onBookmarkStart(e) {
    const key = e.currentTarget && e.currentTarget.dataset ? e.currentTarget.dataset.key : '';
    const touch = e.touches && e.touches[0];
    if (!key || !BOOKMARK_SELECTOR[key] || !touch) return;
    this.clearBookmarkTimer();
    this.bookmarkMovedKey = '';
    this.bookmarkDrag = {
      key,
      startX: touch.clientX,
      startY: touch.clientY,
      moved: false,
      armed: false,
      cancelled: false,
      rect: null,
      page: null,
      header: null,
      originBottom: 0,
      bottom: 0,
      maxBottom: 0,
    };
    this.createSelectorQuery()
      .select(BOOKMARK_SELECTOR[key])
      .boundingClientRect()
      .select('.home-page')
      .boundingClientRect()
      .select('.home-page__header')
      .boundingClientRect()
      .exec((res) => {
        const drag = this.bookmarkDrag;
        if (!drag || drag.key !== key) return;
        drag.rect = res && res[0] ? res[0] : null;
        drag.page = res && res[1] ? res[1] : null;
        drag.header = res && res[2] ? res[2] : null;
        if (!drag.rect || !drag.page) return;
        drag.originBottom = drag.page.bottom - drag.rect.bottom;
        const headerBottom = drag.header ? drag.header.bottom : drag.page.top;
        drag.maxBottom = Math.max(12, drag.page.height - (headerBottom - drag.page.top) - drag.rect.height - 8);
        drag.bottom = clamp(drag.originBottom, 12, drag.maxBottom);
      });
    // 长按 3 秒后进入可拖拽状态
    this.bookmarkTimer = setTimeout(() => {
      this.bookmarkTimer = null;
      const drag = this.bookmarkDrag;
      if (!drag || drag.key !== key || drag.cancelled || drag.moved) return;
      drag.armed = true;
      this.setData({ bookmarkArmedKey: key });
      try {
        wx.vibrateShort({ type: 'medium' });
      } catch (err) {}
    }, 3000);
  },

  onBookmarkMove(e) {
    const drag = this.bookmarkDrag;
    const touch = e.touches && e.touches[0];
    if (!drag || !touch) return;
    const dx = touch.clientX - drag.startX;
    const dy = touch.clientY - drag.startY;
    if (!drag.armed) {
      // 未满 3 秒就明显移动则取消长按，不进入拖拽
      if (dx * dx + dy * dy > 16) {
        drag.cancelled = true;
        this.clearBookmarkTimer();
      }
      return;
    }
    if (!drag.rect || !drag.page) return;
    if (dx * dx + dy * dy > 16) drag.moved = true;
    if (!drag.moved) return;
    // 只允许上下移动，水平方向固定在左侧
    const bottom = clamp(drag.originBottom - dy, 12, drag.maxBottom);
    drag.bottom = bottom;
    this.setData({
      [`bookmarkStyles.${drag.key}`]: `bottom:${bottom}px;`,
    });
  },

  onBookmarkEnd() {
    this.clearBookmarkTimer();
    const drag = this.bookmarkDrag;
    this.bookmarkDrag = null;
    if (!drag) return;
    if (!drag.armed) {
      // 未进入拖拽状态时视为轻点，直接触发对应入口
      if (!drag.cancelled && !drag.moved) {
        if (drag.key === 'pending') this.onPendingTap();
        else if (drag.key === 'warn') this.onRiskTap();
        else if (drag.key === 'cold') this.onOverview();
      }
      return;
    }
    this.setData({ bookmarkArmedKey: '' });
    this.bookmarkMovedKey = drag.key;
    setTimeout(() => {
      if (this.bookmarkMovedKey === drag.key) this.bookmarkMovedKey = '';
    }, 320);
    if (!drag.moved || !drag.page) return;
    const pct = Math.round((drag.bottom / drag.page.height) * 10000) / 100;
    this.bookmarkPositions = { ...(this.bookmarkPositions || {}), [drag.key]: pct };
    try {
      wx.setStorageSync(BOOKMARK_DOCK_KEY, this.bookmarkPositions);
    } catch (err) {}
    this.setData({
      [`bookmarkStyles.${drag.key}`]: `bottom:${pct}%;`,
    });
  },

  onBookmarkCancel() {
    this.clearBookmarkTimer();
    const drag = this.bookmarkDrag;
    this.bookmarkDrag = null;
    if (drag && drag.armed) {
      this.setData({ bookmarkArmedKey: '' });
    }
  },

  applyTrashFabPos() {
    let saved = null;
    try {
      saved = wx.getStorageSync(TRASH_FAB_KEY) || null;
    } catch (err) {
      saved = null;
    }
    if (saved && typeof saved.x === 'number' && typeof saved.y === 'number') {
      this.setData({
        trashFabMoved: true,
        trashFabStyle: `left:${saved.x}%;top:${saved.y}%;`,
      });
    } else {
      this.setData({ trashFabMoved: false, trashFabStyle: '' });
    }
  },

  resetEmpty() {
    this.setData({
      tabs: [],
      items: [],
      overviewItems: [],
      pendingCount: 0,
      riskCount: 0,
      itemCount: 0,
      overviewCount: 0,
      hasFridge: false,
      selectedId: '',
      selected: null,
      leaders: [],
      pendingOpen: false,
      overviewOpen: false,
      pickerOpen: false,
      trashOpen: false,
      trashHover: false,
      trashList: [],
      trashCount: 0,
      trashQueuedIds: [],
      trashSubmitting: false,
    });
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ value: 'home' });
    }
    if (!getToken() || !ome.isLoggedIn()) {
      this.resetEmpty();
      return;
    }
    const apply = () => {
      if (!ome.isLoggedIn()) {
        this.resetEmpty();
        return;
      }
      const tabs = ome.homeTabs();
      let focusHomeId = '';
      try {
        const focus = wx.getStorageSync(FOCUS_HOME_KEY) || null;
        if (focus && focus.homeId) {
          focusHomeId = String(focus.homeId);
          wx.removeStorageSync(FOCUS_HOME_KEY);
        }
      } catch (err) {
        focusHomeId = '';
      }
      const fallback = tabs[0] ? tabs[0].value : '';
      let activeTab = tabs.some((tab) => tab.value === this.data.activeTab) ? this.data.activeTab : fallback;
      if (focusHomeId && tabs.some((tab) => tab.value === focusHomeId)) {
        activeTab = focusHomeId;
      }
      // 没有设备时家庭标签为空，仍展示首页空态（暂无冰箱）
      const onHomeTab = !tabs.length || tabs.some((tab) => tab.value === activeTab);
      ome.setActiveHome(activeTab);
      this.setData({ tabs, activeTab, onHomeTab }, () => {
        this.refresh();
        this.maybePromptPending();
      });
    };
    sync.syncFromServer().then(apply).catch(apply);
  },

  onHide() {
    ome.setPendingPrompted(false);
    this.clearBookmarkTimer();
    this.clearTrashFabTimer();
    this.clearFridgeTimer();
    this.bookmarkDrag = null;
    this.trashFabDrag = null;
    this.fridgeTouch = null;
    this.fridgeJustArmed = false;
    this.setData({ bookmarkArmedKey: '', trashFabArmed: false, fridgeSizeArmed: false });
    if (this.data.trashOpen || this.data.trashHover) {
      this.trashRect = null;
      this.setData({ trashOpen: false, trashHover: false, trashList: [], trashCount: 0, trashSubmitting: false });
    }
  },

  refresh(selectedId) {
    const nextId = selectedId === undefined ? this.data.selectedId : selectedId;
    const view = ome.fridgeView(this.data.activeTab, nextId);
    // 保留当前已布局的卡片位置，避免打开/关闭弹窗刷新时卡片先跳回默认位置再被 layoutBoard 校正
    const storedCallout = typeof ome.getStoredCalloutPos === 'function' ? ome.getStoredCalloutPos() : {};
    const prevItems = {};
    (this.data.items || []).forEach((entry) => {
      prevItems[String(entry.id)] = entry;
    });
    const items = (view.items || []).map((entry) => {
      const key = String(entry.id);
      if (storedCallout && storedCallout[key]) return entry;
      const prev = prevItems[key];
      if (
        prev &&
        typeof prev.calloutX === 'number' &&
        typeof prev.calloutY === 'number' &&
        (prev.calloutX !== 0 || prev.calloutY !== 0)
      ) {
        return { ...entry, calloutX: prev.calloutX, calloutY: prev.calloutY };
      }
      return entry;
    });
    const confirmedItems = items.filter((item) => !item.pending);
    const soonItems = confirmedItems.filter((item) => item.risk === 'soon' || item.risk === 'high');
    const overviewItems = this.data.overviewMode === 'soon' ? soonItems : confirmedItems;
    const patch = {
      items,
      overviewItems,
      pendingCount: view.pendingCount,
      riskCount: view.riskCount,
      itemCount: view.itemCount,
      overviewCount: overviewItems.length,
      hasFridge: !!view.hasFridge,
      fridgeId: view.fridgeId || '',
      selectedId: view.selected ? view.selected.id : '',
      selected: this.data.pendingOpen || this.data.overviewOpen ? null : view.selected,
      fridgeImage: view.fridgeImage,
      fridgeBody: view.fridgeBody,
      pendingGroups: ome.pendingGroups(items, this.data.pendingChoice),
    };
    const validIds = {};
    items.forEach((entry) => {
      validIds[String(entry.id)] = true;
    });
    const queued = (this.data.trashQueuedIds || []).filter((id) => validIds[String(id)]);
    if (queued.length !== (this.data.trashQueuedIds || []).length) {
      patch.trashQueuedIds = queued;
    }
    if (this.data.trashOpen) {
      const onIds = {};
      queued.forEach((id) => {
        onIds[String(id)] = true;
      });
      const nextList = view.items.map((entry) => ({ ...entry, on: !!onIds[String(entry.id)] }));
      patch.trashList = nextList;
      patch.trashCount = nextList.filter((entry) => entry.on).length;
      if (!nextList.length) {
        patch.trashOpen = false;
        patch.trashHover = false;
      }
    }
    if ((!view.items.length || !view.hasFridge) && (this.data.trashOpen || this.data.trashHover)) {
      patch.trashOpen = false;
      patch.trashHover = false;
      this.trashRect = null;
    }
    this.setData(patch, () => this.layoutBoard());
  },

  maybePromptPending() {
    const homeId = this.data.activeTab;
    if (!this.data.onHomeTab || !ome.homeFridge(homeId) || ome.getPendingPrompted() || this.data.pendingOpen) return;
    if (!ome.loadItems(homeId).some((item) => item.pending)) return;
    ome.setPendingPrompted(true);
    this.openPendingSheet();
  },

  onTabChange(e) {
    const { value } = e.currentTarget.dataset;
    if (!value || value === this.data.activeTab) return;
    this.setData(
      {
        activeTab: value,
        onHomeTab: true,
        selectedId: '',
        overviewOpen: false,
        pendingOpen: false,
        pickerOpen: false,
        trashOpen: false,
        trashHover: false,
        trashList: [],
        trashCount: 0,
        trashQueuedIds: [],
        trashSubmitting: false,
      },
      () => this.refresh(''),
    );
  },

  onFridgeLoad() {
    this.layoutBoard();
  },

  clearFridgeTimer() {
    if (this.fridgeTimer) {
      clearTimeout(this.fridgeTimer);
      this.fridgeTimer = null;
    }
  },

  onFridgeStart(e) {
    const touch = e.touches && e.touches[0];
    if (!touch) return;
    this.clearFridgeTimer();
    this.fridgeJustArmed = false;
    this.fridgeTouch = {
      startX: touch.clientX,
      startY: touch.clientY,
      armed: false,
      cancelled: false,
    };
    // 长按 3 秒后进入冰箱大小调整状态
    this.fridgeTimer = setTimeout(() => {
      this.fridgeTimer = null;
      const state = this.fridgeTouch;
      if (!state || state.cancelled) return;
      state.armed = true;
      this.fridgeJustArmed = true;
      this.setData({ fridgeSizeArmed: true });
      try {
        wx.vibrateShort({ type: 'medium' });
      } catch (err) {}
    }, 3000);
  },

  onFridgeMove(e) {
    const state = this.fridgeTouch;
    const touch = e.touches && e.touches[0];
    if (!state || !touch || state.armed) return;
    const dx = touch.clientX - state.startX;
    const dy = touch.clientY - state.startY;
    if (dx * dx + dy * dy > 16) {
      state.cancelled = true;
      this.clearFridgeTimer();
    }
  },

  onFridgeEnd() {
    this.clearFridgeTimer();
    this.fridgeTouch = null;
  },

  closeFridgeSize() {
    if (!this.data.fridgeSizeArmed) return;
    this.setData({ fridgeSizeArmed: false }, () => this.layoutBoard());
  },

  onFridgeTap() {
    if (this.fridgeJustArmed) {
      this.fridgeJustArmed = false;
      return;
    }
    this.closeFridgeSize();
  },

  onFridgeSizeBarTap() {},

  onFridgeSizePick(e) {
    const value = Number(e.currentTarget.dataset.value);
    if (FRIDGE_SIZE_OPTIONS.indexOf(value) < 0) return;
    try {
      wx.setStorageSync(FRIDGE_SIZE_KEY, value);
    } catch (err) {}
    this.setData(
      {
        fridgeScale: value,
        fridgeWidth: Math.round((FRIDGE_BASE_WIDTH * value) / 100),
        foodIconSize: Math.round((FRIDGE_FOOD_SIZE * value) / 100),
      },
      () => this.layoutBoard(),
    );
  },

  layoutBoard() {
    if (!this.data.onHomeTab || !this.data.hasFridge || !this.data.items.length) {
      this.setData({ leaders: [] });
      return;
    }
    if (this.layouting) {
      this.layoutAgain = true;
      return;
    }
    this.layouting = true;
    const query = this.createSelectorQuery();
    query.select('#fridge-board').boundingClientRect();
    query.select('#cartoon-fridge').boundingClientRect();
    query.selectAll('.callout').boundingClientRect();
    query.selectAll('.food-pic').boundingClientRect();
    query.exec((res) => {
      this.layouting = false;
      const finish = () => {
        if (!this.layoutAgain) return;
        this.layoutAgain = false;
        this.layoutBoard();
      };
      const board = res[0];
      const fridge = res[1];
      const cards = res[2] || [];
      const foods = res[3] || [];
      if (!board || !fridge || !board.height || !fridge.height) {
        finish();
        return;
      }
      this.boardRect = board;
      this.cardRects = cards;

      const leaders = foods
        .map((food, index) => {
          const card = cards[index];
          const item = this.data.items[index];
          if (!card || !item) return null;
          const line = leaderOf(food, card, board, fridge, this.data.fridgeBody);
          return { id: item.id, pending: item.pending, ...line };
        })
        .filter(Boolean);

      if (this.drag) {
        this.setData({ leaders }, finish);
        return;
      }

      const stored = ome.getStoredCalloutPos();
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

      if (changed) {
        this.setData({ items }, () => {
          this.layouting = false;
          this.layoutBoard();
        });
        return;
      }
      this.setData({ leaders }, finish);
    });
  },

  clearTrashFabTimer() {
    if (this.trashFabTimer) {
      clearTimeout(this.trashFabTimer);
      this.trashFabTimer = null;
    }
  },

  onTrashFabStart(e) {
    const touch = e.touches && e.touches[0];
    if (!touch) return;
    this.clearTrashFabTimer();
    this.trashFabDrag = {
      startX: touch.clientX,
      startY: touch.clientY,
      originX: 0,
      originY: 0,
      x: 0,
      y: 0,
      moved: false,
      armed: false,
      cancelled: false,
      rect: null,
      page: null,
    };
    this.trashFabMovedFlag = false;
    this.createSelectorQuery()
      .select('.trash-fab')
      .boundingClientRect()
      .select('.home-page')
      .boundingClientRect()
      .exec((res) => {
        const drag = this.trashFabDrag;
        if (!drag) return;
        drag.rect = res && res[0] ? res[0] : null;
        drag.page = res && res[1] ? res[1] : null;
        if (!drag.rect || !drag.page) return;
        drag.originX = drag.rect.left - drag.page.left;
        drag.originY = drag.rect.top - drag.page.top;
        drag.x = drag.originX;
        drag.y = drag.originY;
      });
    // 长按 3 秒后进入可拖拽状态
    this.trashFabTimer = setTimeout(() => {
      this.trashFabTimer = null;
      const drag = this.trashFabDrag;
      if (!drag || drag.cancelled || drag.moved) return;
      drag.armed = true;
      this.setData({ trashFabArmed: true });
      try {
        wx.vibrateShort({ type: 'medium' });
      } catch (err) {}
    }, 3000);
  },

  onTrashFabMove(e) {
    const drag = this.trashFabDrag;
    const touch = e.touches && e.touches[0];
    if (!drag || !touch) return;
    const dx = touch.clientX - drag.startX;
    const dy = touch.clientY - drag.startY;
    if (!drag.armed) {
      if (dx * dx + dy * dy > 16) {
        drag.cancelled = true;
        this.clearTrashFabTimer();
      }
      return;
    }
    if (!drag.rect || !drag.page) return;
    if (dx * dx + dy * dy > 16) drag.moved = true;
    if (!drag.moved) return;
    const maxX = Math.max(0, drag.page.width - drag.rect.width);
    const maxY = Math.max(0, drag.page.height - drag.rect.height);
    const x = clamp(drag.originX + dx, 0, maxX);
    const y = clamp(drag.originY + dy, 0, maxY);
    drag.x = x;
    drag.y = y;
    this.setData({
      trashFabMoved: true,
      trashFabStyle: `left:${x}px;top:${y}px;`,
    });
  },

  onTrashFabEnd() {
    this.clearTrashFabTimer();
    const drag = this.trashFabDrag;
    this.trashFabDrag = null;
    if (!drag) return;
    if (!drag.armed) {
      // 未进入拖拽状态时视为轻点，打开或关闭删除列表
      if (!drag.cancelled && !drag.moved) this.onTrashToggle();
      return;
    }
    this.setData({ trashFabArmed: false });
    this.trashFabMovedFlag = true;
    setTimeout(() => {
      this.trashFabMovedFlag = false;
    }, 400);
    if (!drag.moved || !drag.page || !drag.rect) return;
    const pageW = drag.page.width || 375;
    const pageH = drag.page.height || 600;
    const x = Math.round((drag.x / pageW) * 10000) / 100;
    const y = Math.round((drag.y / pageH) * 10000) / 100;
    try {
      wx.setStorageSync(TRASH_FAB_KEY, { x, y });
    } catch (err) {
      // 存储失败时仅保留当前会话位置
    }
    this.setData({
      trashFabMoved: true,
      trashFabStyle: `left:${x}%;top:${y}%;`,
    });
  },

  onTrashFabCancel() {
    this.clearTrashFabTimer();
    const drag = this.trashFabDrag;
    this.trashFabDrag = null;
    if (drag && drag.armed) {
      this.setData({ trashFabArmed: false });
    }
  },

  onTrashToggle() {
    if (this.trashFabMovedFlag) {
      this.trashFabMovedFlag = false;
      return;
    }
    if (this.data.trashOpen) {
      this.onCloseTrash();
      return;
    }
    this.openTrashSheet();
  },

  openTrashSheet() {
    if (!this.data.items || !this.data.items.length) {
      ome.toast('暂无食材');
      return;
    }
    const queuedIds = (this.data.trashQueuedIds || []).map((id) => String(id));
    const onIds = {};
    queuedIds.forEach((id) => {
      onIds[id] = true;
    });
    const list = (this.data.items || []).map((entry) => ({
      ...entry,
      on: !!onIds[String(entry.id)],
    }));
    this.trashRect = null;
    this.setData(
      {
        trashOpen: true,
        trashHover: false,
        trashList: list,
        trashCount: list.filter((entry) => entry.on).length,
        trashSubmitting: false,
        pendingOpen: false,
        overviewOpen: false,
        pickerOpen: false,
        selectedId: '',
        selected: null,
      },
      () => this.refresh(''),
    );
  },

  queueTrashItem(id) {
    const targetId = String(id);
    const queued = (this.data.trashQueuedIds || []).map((entry) => String(entry));
    if (queued.indexOf(targetId) >= 0) {
      this.setData({ trashHover: false }, () => this.layoutBoard());
      ome.toast('该食材已在删除列表中');
      return;
    }
    const item = (this.data.items || []).find((entry) => String(entry.id) === targetId);
    const name = item && item.name ? item.name : '食材';
    const next = queued.concat(targetId);
    this.setData({ trashQueuedIds: next, trashHover: false }, () => {
      this.layoutBoard();
      ome.toast(`已将${name}加入删除列表`);
    });
  },

  onCloseTrash() {
    if (this.data.trashSubmitting) return;
    this.setData({ trashOpen: false, trashHover: false, trashList: [], trashCount: 0 }, () => this.refresh(''));
  },

  onTrashToggleAll() {
    if (this.data.trashSubmitting) return;
    const list = this.data.trashList || [];
    if (!list.length) return;
    const allOn = this.data.trashCount === list.length;
    const nextList = list.map((entry) => ({ ...entry, on: !allOn }));
    const queued = nextList.filter((entry) => entry.on).map((entry) => String(entry.id));
    this.setData({
      trashList: nextList,
      trashCount: queued.length,
      trashQueuedIds: queued,
    });
  },

  onTrashItemTap(e) {
    if (this.data.trashSubmitting) return;
    const { id } = e.currentTarget.dataset;
    const targetId = String(id);
    const list = (this.data.trashList || []).map((entry) =>
      String(entry.id) === targetId ? { ...entry, on: !entry.on } : entry,
    );
    const queued = list.filter((entry) => entry.on).map((entry) => String(entry.id));
    this.setData({
      trashList: list,
      trashCount: queued.length,
      trashQueuedIds: queued,
    });
  },

  onTrashConfirm() {
    if (this.data.trashSubmitting) return;
    const selected = (this.data.trashList || []).filter((entry) => entry.on);
    if (!selected.length) {
      ome.toast('请先选择要删除的食材');
      return;
    }
    const ids = selected.map((entry) => String(entry.id));
    const finish = () => {
      if (typeof ome.purgeFoodLocal === 'function') {
        ome.purgeFoodLocal(ids);
      } else {
        ids.forEach((id) => {
          if (typeof ome.clearCalloutPos === 'function') ome.clearCalloutPos(id);
        });
      }
      const selectedId = ids.indexOf(String(this.data.selectedId)) >= 0 ? '' : this.data.selectedId;
      this.trashRect = null;
      this.setData(
        {
          trashOpen: false,
          trashHover: false,
          trashList: [],
          trashCount: 0,
          trashQueuedIds: [],
          trashSubmitting: false,
          selectedId,
          selected: null,
        },
        () => this.refresh(selectedId),
      );
      ome.toast(ids.length === 1 ? '已删除1件食材' : `已删除${ids.length}件食材`);
    };
    if (!getToken()) {
      const remaining = (ome.loadItems() || []).filter((entry) => ids.indexOf(String(entry.id)) < 0);
      ome.saveItems(remaining);
      finish();
      return;
    }
    this.setData({ trashSubmitting: true });
    Promise.all(selected.map((entry) => api.removeInventoryItem(Number(entry.id))))
      .then(() => {
        // 服务端删除成功后立即清理本地食材数据与图片
        if (typeof ome.purgeFoodLocal === 'function') ome.purgeFoodLocal(ids);
        return sync.syncFromServer().catch(() => false);
      })
      .then(() => finish())
      .catch((err) => {
        this.setData({ trashSubmitting: false });
        ome.toast(typeof err === 'string' ? err : '删除失败');
      });
  },

  measureTrashTarget() {
    this.createSelectorQuery()
      .select('.trash-fab')
      .boundingClientRect()
      .exec((res) => {
        this.trashRect = res && res[0] ? res[0] : null;
      });
  },

  isPointInTrash(x, y) {
    const rect = this.trashRect;
    if (!rect) return false;
    const pad = 12;
    return x >= rect.left - pad && x <= rect.right + pad && y >= rect.top - pad && y <= rect.bottom + pad;
  },

  onCalloutStart(e) {
    const { id } = e.currentTarget.dataset;
    const touch = e.touches[0];
    const index = this.data.items.findIndex((entry) => entry.id === id);
    const item = index >= 0 ? this.data.items[index] : null;
    this.drag = {
      id,
      index,
      startX: touch.clientX,
      startY: touch.clientY,
      lastX: touch.clientX,
      lastY: touch.clientY,
      overTrash: false,
      moved: false,
      originX: item ? item.calloutX : 0,
      originY: item ? item.calloutY : 0,
      board: this.boardRect || null,
      card: this.cardRects && index >= 0 ? this.cardRects[index] : null,
      x: item ? item.calloutX : 0,
      y: item ? item.calloutY : 0,
    };
    this.measureTrashTarget();
    this.createSelectorQuery()
      .select('#fridge-board')
      .boundingClientRect()
      .selectAll('.callout')
      .boundingClientRect()
      .exec((res) => {
        if (!this.drag || this.drag.id !== id) return;
        this.drag.board = res[0];
        const cards = res[1] || [];
        this.drag.card = cards[index];
        this.boardRect = res[0];
        this.cardRects = cards;
      });
  },

  onCalloutMove(e) {
    if (!this.drag || !this.drag.board || !this.drag.card || this.drag.index < 0) return;
    const touch = e.touches[0];
    this.drag.lastX = touch.clientX;
    this.drag.lastY = touch.clientY;
    const dx = touch.clientX - this.drag.startX;
    const dy = touch.clientY - this.drag.startY;
    if (dx * dx + dy * dy > 25) this.drag.moved = true;
    const hover = this.isPointInTrash(touch.clientX, touch.clientY);
    this.drag.overTrash = hover;
    if (hover !== this.data.trashHover) this.setData({ trashHover: hover });
    const maxX = 100 - (this.drag.card.width / this.drag.board.width) * 100;
    const maxY = 100 - (this.drag.card.height / this.drag.board.height) * 100;
    const x = clamp(this.drag.originX + (dx / this.drag.board.width) * 100, 0, maxX);
    const y = clamp(this.drag.originY + (dy / this.drag.board.height) * 100, 0, maxY);
    if (x === this.drag.x && y === this.drag.y) return;
    this.drag.x = x;
    this.drag.y = y;
    const patch = {
      [`items[${this.drag.index}].calloutX`]: x,
      [`items[${this.drag.index}].calloutY`]: y,
    };
    if (this.data.draggingId !== this.drag.id) patch.draggingId = this.drag.id;
    this.setData(patch, () => this.layoutBoard());
  },

  onCalloutEnd() {
    if (!this.drag) return;
    const drag = this.drag;
    this.drag = null;
    const dropToTrash = drag.moved && (drag.overTrash || this.isPointInTrash(drag.lastX, drag.lastY));
    if (dropToTrash) {
      this.calloutMoved = true;
      this.setData({ draggingId: '' }, () => this.queueTrashItem(drag.id));
      return;
    }
    if (drag.moved) {
      ome.saveCalloutPos(drag.id, { x: drag.x, y: drag.y });
      this.calloutMoved = true;
    }
    this.setData({ draggingId: '', trashHover: false }, () => this.layoutBoard());
  },

  onFoodTap(e) {
    if (this.fridgeJustArmed) return;
    if (this.calloutMoved) {
      this.calloutMoved = false;
      return;
    }
    if (this.data.fridgeSizeArmed) {
      this.closeFridgeSize();
      return;
    }
    const { id } = e.currentTarget.dataset;
    const foodItem = ome.loadItems().find((item) => item.id === id);
    if (foodItem && foodItem.pending) {
      this.openPendingSheet();
      return;
    }
    const nextId = this.data.selectedId === id ? '' : id;
    this.setData(
      { overviewOpen: false, selectedId: nextId, trashOpen: false, trashHover: false, trashList: [], trashCount: 0 },
      () => this.refresh(nextId),
    );
  },

  onPendingTap() {
    if (this.bookmarkMovedKey === 'pending') return;
    this.openPendingSheet();
  },

  openPendingSheet() {
    const pending = ome.loadItems().filter((item) => item.pending);
    if (!pending.length) {
      ome.toast('没有待确认的物品');
      return;
    }
    this.trashRect = null;
    this.setData(
      {
        pendingOpen: true,
        overviewOpen: false,
        selectedId: '',
        selected: null,
        pickerOpen: false,
        trashOpen: false,
        trashHover: false,
        trashList: [],
        trashCount: 0,
        trashQueuedIds: [],
      },
      () => this.refresh(''),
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
    if (!name) {
      ome.toast('请先选择可能的食材');
      return;
    }
    const item = ome.loadItems().find((entry) => entry.id === id) || {};
    const done = () => {
      const next = ome.confirmPendingItem(id, name);
      const pendingChoice = { ...this.data.pendingChoice };
      delete pendingChoice[id];
      this.setData({ pendingChoice, pendingOpen: next.some((entry) => entry.pending) }, () => this.refresh(''));
    };
    if (!getToken()) {
      done();
      return;
    }
    const task = item.clarificationId
      ? api.answerClarification(item.clarificationId, name || 'yes')
      : api.confirmInventoryItem(Number(id), name);
    task
      .then(() => sync.syncFromServer())
      .then(() => {
        const pendingChoice = { ...this.data.pendingChoice };
        delete pendingChoice[id];
        this.setData({ pendingChoice, pendingOpen: ome.loadItems().some((entry) => entry.pending) }, () => this.refresh(''));
      })
      .catch((err) => ome.toast(typeof err === 'string' ? err : '确认失败'));
  },

  onOverview() {
    if (this.bookmarkMovedKey === 'cold') return;
    this.openOverview('all');
  },

  onRiskTap() {
    if (this.bookmarkMovedKey === 'warn') return;
    this.openOverview('soon');
  },

  openOverview(mode) {
    this.trashRect = null;
    this.setData(
      {
        overviewOpen: true,
        overviewMode: mode,
        selectedId: '',
        selected: null,
        pendingOpen: false,
        trashOpen: false,
        trashHover: false,
        trashList: [],
        trashCount: 0,
        trashQueuedIds: [],
      },
      () => this.refresh(''),
    );
  },

  onCloseOverview() {
    this.setData({ overviewOpen: false, pickerOpen: false }, () => this.refresh(''));
  },

  onOverviewItem(e) {
    const { id } = e.currentTarget.dataset;
    const foodItem = ome.loadItems().find((item) => item.id === id);
    if (!foodItem || foodItem.pending) return;
    this.setData({ overviewOpen: false, selectedId: id }, () => this.refresh(id));
  },

  onPreviewPhoto() {
    const selected = this.data.selected;
    if (!selected || !selected.photo) return;
    const urls = [selected.photo];
    if (typeof wx.previewImage === 'function') {
      wx.previewImage({ current: selected.photo, urls });
    }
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
    const applyLocal = () => {
      ome.saveItems(
        ome.loadItems().map((item) =>
          item.id === selected.id ? { ...item, name: next, iconId: ome.iconIdByName(next, item.iconId || item.id), pending: false } : item,
        ),
      );
      this.refresh(selected.id);
    };
    if (!getToken()) {
      applyLocal();
      return;
    }
    api
      .updateInventoryItem({ id: Number(selected.id), name: next, status: 'active' })
      .then(() => sync.syncFromServer())
      .then(() => this.refresh(selected.id))
      .catch((err) => ome.toast(typeof err === 'string' ? err : '保存失败'));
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
    const patch = { id: Number(selected.id), status: 'active' };
    let localPatch = null;
    if (this.data.pickerKind === 'portion') {
      const amount = this.data.pickerColumns[0][this.data.pickerValue[0]];
      const unit = this.data.pickerColumns[1][this.data.pickerValue[1]];
      const portion = `${amount}${unit}`;
      if (portion !== selected.portion) {
        localPatch = { portion, pending: false };
        const qty = Number(amount);
        patch.quantityMin = Number.isNaN(qty) ? 1 : qty;
        patch.quantityMax = Number.isNaN(qty) ? 1 : qty;
        patch.unit = unit;
      }
    } else {
      const zone = ome.ZONES[this.data.pickerValue[0]];
      if (zone && zone.id !== selected.zone) {
        localPatch = { zone: zone.id, pending: false };
        patch.zone = zone.id;
      }
    }
    const applyLocal = () => {
      if (localPatch) {
        ome.saveItems(ome.loadItems().map((item) => (item.id === selected.id ? { ...item, ...localPatch } : item)));
      }
      this.setData({ pickerOpen: false }, () => this.refresh(selected.id));
    };
    if (!getToken() || !localPatch) {
      applyLocal();
      return;
    }
    api
      .updateInventoryItem(patch)
      .then(() => sync.syncFromServer())
      .then(() => {
        this.setData({ pickerOpen: false }, () => this.refresh(selected.id));
      })
      .catch((err) => {
        this.setData({ pickerOpen: false }, () => this.refresh(selected.id));
        ome.toast(typeof err === 'string' ? err : '保存失败');
      });
  },

  onFreezerTap() {
    if (this.fridgeJustArmed) return;
    if (this.data.fridgeSizeArmed) {
      this.closeFridgeSize();
      return;
    }
    ome.toast('冷冻区目前只保留外形');
  },
});
