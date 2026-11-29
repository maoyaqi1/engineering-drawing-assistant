// 点的投影变换 · 独立互动页。
//
// 一次变换：V → V₁，保留 a，求 a₁′并把 V₁ 绕 X₁ 展开到投影图平面。
// 两次变换：先展开 V₁，再让 V₁ 回到原位置，最后展开 H₂ 得到 a₂。
// 页面只维护展开角度和当前模式，几何真值来自 projection-transform-model.js。
const api = require('../../utils/api.js');
const videoLink = require('../../utils/video-link.js');
const model = require('./projection-transform-model.js');
const renderer = require('./projection-transform-render.js');
const videoRefs = require('./projection-transform-video.js');

const UNFOLD_MAX = 90;
const UNFOLD_DURATION = 700;
const UNFOLD_SYNC_INTERVAL = 100;

function easeInOut(progress) {
  const t = model.clamp(progress, 0, 1);
  return t < 0.5
    ? 2 * t * t
    : -1 + (4 - 2 * t) * t;
}

function clampAngle(value) {
  return model.clamp(Number(value), 0, UNFOLD_MAX);
}

function getAnglePhaseText(mode, angle, stage) {
  const value = Math.round(clampAngle(angle));
  if (mode === 'single') {
    if (value <= 0) return 'V 面换成 V₁';
    if (value >= UNFOLD_MAX) return 'V₁ 已展开，得到 a₁′';
    return 'V₁ 展开中 · ' + value + '°';
  }
  const phase = model.getProgressPhaseText(
    'double',
    value / UNFOLD_MAX,
    stage
  );
  return phase + ' · ' + value + '°';
}

Page({
  data: {
    videoRefs,
    transformMode: 'single',
    transformStage: 'first',
    unfoldAngle: 0,
    phaseText: getAnglePhaseText('single', 0, 'first')
  },

  onLoad() {
    const app = getApp();
    if (!app || !app.globalData || !app.globalData.user) {
      wx.redirectTo({ url: '/pages/login/login' });
      return;
    }
    this._sessionRunning = false;
    this._sessionEnded = false;
    this._interactionCount = 0;
    this._unfoldAngle = 0;
    this._unfoldToken = 0;
    this._isUnloaded = false;
    this._drawScheduled = false;
    this._canvasReady = false;
    this._canvas = null;
    this._context = null;
    this._canvasWidth = 0;
    this._canvasHeight = 0;
  },

  onReady() {
    this.initializeCanvas();
  },

  onResize() {
    this.initializeCanvas();
  },

  onShow() {
    this.startLearningSession();
  },

  onHide() {
    this.stopUnfold();
    this.endLearningSession();
  },

  onUnload() {
    this._isUnloaded = true;
    this.stopUnfold();
    this.endLearningSession();
    this._canvas = null;
    this._context = null;
    this._canvasReady = false;
  },

  onShareAppMessage() {
    return {
      title: '点的投影变换 · 一次与两次换面',
      path: '/pages/projection-transform/projection-transform'
    };
  },

  initializeCanvas() {
    if (this._isUnloaded || typeof this.createSelectorQuery !== 'function') return;
    const query = this.createSelectorQuery();
    query.select('#transformCanvas').fields({ node: true, size: true });
    query.exec((results) => {
      const info = results && results[0];
      if (!info || !info.node || !info.width || !info.height) return;
      const canvas = info.node;
      const context = canvas.getContext('2d');
      const pixelRatio = Math.min(
        (wx.getWindowInfo && wx.getWindowInfo().pixelRatio)
          || (wx.getSystemInfoSync && wx.getSystemInfoSync().pixelRatio)
          || 1,
        3
      );
      canvas.width = Math.round(info.width * pixelRatio);
      canvas.height = Math.round(info.height * pixelRatio);
      context.scale(pixelRatio, pixelRatio);
      this._canvas = canvas;
      this._context = context;
      this._canvasWidth = info.width;
      this._canvasHeight = info.height;
      this._canvasReady = true;
      this.drawScene();
    });
  },

  getLiveUnfoldAngle() {
    const live = Number(this._unfoldAngle);
    if (Number.isFinite(live)) return clampAngle(live);
    return clampAngle(this.data.unfoldAngle);
  },

  drawScene() {
    if (!this._canvasReady || !this._context) return;
    renderer.drawScene(
      this._context,
      this._canvasWidth,
      this._canvasHeight,
      {
        mode: this.data.transformMode,
        angle: this.getLiveUnfoldAngle(),
        stage: this.data.transformStage
      }
    );
  },

  scheduleCanvasDraw() {
    if (this._drawScheduled) return;
    this._drawScheduled = true;
    const run = () => {
      this._drawScheduled = false;
      this.drawScene();
    };
    if (this._canvas && this._canvas.requestAnimationFrame) {
      this._canvas.requestAnimationFrame(run);
    } else {
      setTimeout(run, 16);
    }
  },

  requestNextFrame(callback) {
    if (this._canvas && this._canvas.requestAnimationFrame) {
      return this._canvas.requestAnimationFrame(callback);
    }
    return setTimeout(callback, 16);
  },

  stopUnfold() {
    this._unfoldToken = (this._unfoldToken || 0) + 1;
  },

  setUnfoldAngle(angle, redraw) {
    const value = Math.round(clampAngle(angle));
    this._unfoldAngle = value;
    this.setData({
      unfoldAngle: value,
      phaseText: getAnglePhaseText(
        this.data.transformMode,
        value,
        this.data.transformStage
      )
    }, () => {
      if (redraw !== false) this.scheduleCanvasDraw();
    });
  },

  animateUnfold(from, to) {
    this.stopUnfold();
    const token = this._unfoldToken;
    const start = Date.now();
    let lastSync = 0;
    const step = () => {
      if (this._isUnloaded || token !== this._unfoldToken) return;
      const raw = Math.min(1, (Date.now() - start) / UNFOLD_DURATION);
      const eased = easeInOut(raw);
      this._unfoldAngle = from + (to - from) * eased;
      this.scheduleCanvasDraw();
      if (Date.now() - lastSync >= UNFOLD_SYNC_INTERVAL) {
        lastSync = Date.now();
        this.setData({
          unfoldAngle: Math.round(this._unfoldAngle),
          phaseText: getAnglePhaseText(
            this.data.transformMode,
            this._unfoldAngle,
            this.data.transformStage
          )
        });
      }
      if (raw < 1) {
        this.requestNextFrame(step);
        return;
      }
      this.setUnfoldAngle(to, true);
    };
    step();
  },

  selectTransformMode(event) {
    const transformMode = event.currentTarget.dataset.mode;
    if (!['single', 'double'].includes(transformMode)
      || transformMode === this.data.transformMode) {
      return;
    }
    this.recordInteraction();
    this.stopUnfold();
    this._unfoldAngle = 0;
    this.setData({
      transformMode,
      transformStage: 'first',
      unfoldAngle: 0,
      phaseText: getAnglePhaseText(transformMode, 0, 'first')
    }, () => {
      this.scheduleCanvasDraw();
    });
  },

  selectTransformStage(event) {
    const transformStage = event.currentTarget.dataset.stage;
    if (!['first', 'second'].includes(transformStage)
      || transformStage === this.data.transformStage) {
      return;
    }
    this.recordInteraction();
    this.stopUnfold();
    this._unfoldAngle = 0;
    this.setData({
      transformStage,
      unfoldAngle: 0,
      phaseText: getAnglePhaseText(
        this.data.transformMode,
        0,
        transformStage
      )
    }, () => {
      this.scheduleCanvasDraw();
    });
  },

  handleUnfoldToggle() {
    this.recordInteraction();
    const from = this.getLiveUnfoldAngle();
    const to = from < UNFOLD_MAX / 2 ? UNFOLD_MAX : 0;
    this.animateUnfold(from, to);
  },

  handleProgressChanging(event) {
    this.stopUnfold();
    this._unfoldAngle = clampAngle(event.detail.value);
    this.setData({
      unfoldAngle: Math.round(this._unfoldAngle),
      phaseText: getAnglePhaseText(
        this.data.transformMode,
        this._unfoldAngle,
        this.data.transformStage
      )
    });
    this.scheduleCanvasDraw();
  },

  handleProgressChange(event) {
    this.stopUnfold();
    this.recordInteraction();
    this.setUnfoldAngle(event.detail.value, true);
  },

  handleVideoTap(event) {
    const videoKey = event.currentTarget.dataset.videoKey;
    const video = this.data.videoRefs && this.data.videoRefs[videoKey];
    if (!video) return;
    if (videoLink.openVideoChannel(this, video)) this.recordInteraction();
  },

  recordInteraction() {
    this._interactionCount = (this._interactionCount || 0) + 1;
  },

  startLearningSession() {
    if (this._sessionRunning || !getApp().globalData.user) return;
    this._sessionEnded = false;
    this._sessionRunning = true;
    this._pageVisible = true;
    this._sessionStartPending = true;
    this._sessionCycle = (this._sessionCycle || 0) + 1;
    this._sessionStart = Date.now();
    const sessionCycle = this._sessionCycle;
    api.startSession('projection-transform').then((res) => {
      const sessionId = res && res.ok ? res.session_id : '';
      if (sessionCycle !== this._sessionCycle) {
        if (sessionId) api.endSession(sessionId, 0, 0);
        return;
      }
      this._sessionStartPending = false;
      if (!sessionId) {
        this._sessionRunning = false;
        return;
      }
      if (!this._pageVisible || this._sessionEnded) {
        api.endSession(sessionId, 0, 0);
        this._sessionRunning = false;
        return;
      }
      this._sessionId = sessionId;
      api.recordEvent('chapter_enter', {
        session_id: this._sessionId || '',
        chapter_id: 'projection-transform',
        chapter_name: '投影变换',
        page: 'projection-transform',
        knowledge_point_id: 'G14',
        metadata: {
          transform_mode: this.data.transformMode
        }
      });
    }).catch(() => {
      if (sessionCycle === this._sessionCycle) {
        this._sessionStartPending = false;
        this._sessionRunning = false;
      }
    });
  },

  endLearningSession() {
    this._pageVisible = false;
    if (this._sessionEnded) return;
    if (!this._sessionRunning) return;
    this._sessionEnded = true;
    this._sessionRunning = false;
    if (!this._sessionId) return;
    const duration = Math.max(
      0,
      Math.floor((Date.now() - (this._sessionStart || Date.now())) / 1000)
    );
    api.recordEvent('chapter_exit', {
      session_id: this._sessionId || '',
      chapter_id: 'projection-transform',
      chapter_name: '投影变换',
      page: 'projection-transform',
      knowledge_point_id: 'G14',
      duration,
      metadata: {
        transform_mode: this.data.transformMode,
        unfold_angle: this.data.unfoldAngle,
        interaction_count: this._interactionCount || 0
      }
    });
    api.endSession(this._sessionId, duration, this._interactionCount || 0);
    this._sessionId = null;
  }
});
