#!/usr/bin/env node
// 点的投影变换：路由、页面结构、一次/二次换面几何不变量与 Canvas 绘制烟测。
const fs = require('fs');
const path = require('path');
const { createSuite } = require('./lib/harness.js');

const ROOT = path.resolve(__dirname, '..');
const suite = createSuite('projection-transform-check');
const read = (relative) => fs.readFileSync(path.join(ROOT, relative), 'utf8')
  .replace(/\r\n/g, '\n');
const appJson = JSON.parse(read('app.json'));
const catalog = require('../config/course-catalog.js');
const model = require('../pages/projection-transform/projection-transform-model.js');
const renderer = require('../pages/projection-transform/projection-transform-render.js');
const videoRefs = require('../pages/projection-transform/projection-transform-video.js');

function distancePointToAxis(point, axisStart, direction) {
  const offset = model.subtract(point, axisStart);
  const along = model.dot(offset, direction);
  const foot = model.add(axisStart, model.scale(direction, along));
  return {
    foot,
    distance: model.length(model.subtract(point, foot))
  };
}

function allFinite(value) {
  if (typeof value === 'number') return Number.isFinite(value);
  if (Array.isArray(value)) return value.every(allFinite);
  if (value && typeof value === 'object') {
    return Object.keys(value).every((key) => allFinite(value[key]));
  }
  return true;
}

function createRecordingContext() {
  const calls = [];
  const context = {
    save() { calls.push('save'); },
    restore() { calls.push('restore'); },
    clearRect() { calls.push('clearRect'); },
    fillRect() { calls.push('fillRect'); },
    strokeRect() { calls.push('strokeRect'); },
    beginPath() { calls.push('beginPath'); },
    closePath() { calls.push('closePath'); },
    rect() { calls.push('rect'); },
    clip() { calls.push('clip'); },
    moveTo(x, y) {
      calls.push(['moveTo', x, y]);
    },
    lineTo(x, y) {
      calls.push(['lineTo', x, y]);
    },
    arc(x, y) {
      calls.push(['arc', x, y]);
    },
    arcTo(x, y) {
      calls.push(['arcTo', x, y]);
    },
    fill() { calls.push('fill'); },
    stroke() { calls.push('stroke'); },
    fillText(text, x, y) {
      calls.push(['fillText', text, x, y]);
    },
    setLineDash(value) {
      calls.push(['setLineDash', value]);
    }
  };
  return { context, calls };
}

suite.section('1. 页面注册与课程入口');
suite.check(appJson.pages.includes('pages/projection-transform/projection-transform'),
  '投影变换页面已注册');
['js', 'json', 'wxml', 'wxss'].forEach((extension) => {
  suite.check(fs.existsSync(path.join(
    ROOT,
    'pages/projection-transform/projection-transform.' + extension
  )), '页面包含 .' + extension);
});
const point = catalog.chapters[0].points.find(
  (item) => item.id === 'projection-transform'
);
suite.check(point && point.availability === 'available',
  '课程目录中的投影变换已开放');
suite.check(point && point.route
  && point.route.path === '/pages/projection-transform/projection-transform'
  && point.route.kind === 'page',
'投影变换映射到独立页面');

suite.section('2. 页面结构与投影展开控制');
const wxml = read('pages/projection-transform/projection-transform.wxml');
const wxss = read('pages/projection-transform/projection-transform.wxss');
suite.check(wxml.includes('<view class="card-heading-copy">'),
  '卡片标题容器使用类选择器');
suite.check(wxss.includes('.card-heading-copy')
  && !wxss.includes('.card-heading > view:first-child'),
'组件 WXSS 不使用标签或伪类复合选择器');
[
  'data-mode="single"',
  'data-mode="double"',
  '一次变换',
  '两次变换',
  'bindtap="handleUnfoldToggle"',
  'bindchanging="handleProgressChanging"',
  'bindchange="handleProgressChange"',
  'id="transformCanvas"',
  '点的投影变换规律'
].forEach((text) => suite.check(wxml.includes(text), '页面包含：' + text));
suite.check(wxml.includes('H₂ 高于 A 点')
  && wxml.includes('一次变换时随 V₁ 同步旋转'),
'页面说明 H₂ 高度及其与 V₁ 的同步旋转');
suite.check(wxml.includes('min="0"') && wxml.includes('max="90"')
  && wxml.includes('value="{{unfoldAngle}}"'),
  '投影面使用 0°–90° 角度滑块控制');
suite.check(!wxml.includes('handleReplay') && !wxml.includes('>播放<')
  && !wxml.includes('>重播<'),
  '页面已移除自动播放和重播方式');
const pageSource = read('pages/projection-transform/projection-transform.js');
suite.check(!pageSource.includes('playAnimation')
  && !pageSource.includes('_autoPlayRequested')
  && pageSource.includes('selectTransformStage'),
'页面保留一次/二次变换切换且不自动播放');
suite.check(wxml.includes('与 V₁ 一起向右旋转 90°')
  && wxml.includes('H₂ 反向旋转 90°'),
'页面说明一次、二次变换的独立旋转关系');
suite.check(wxml.includes('H₂ ⟂ V₁、H₂ ∥ H')
  && wxml.includes('X₂ 是 V₁ 内的水平交线'),
'页面明确说明 H₂ 垂直于 V₁、平行于 H，且 X₂ 为水平交线');
suite.check(wxml.includes('data-stage="first"')
  && wxml.includes('data-stage="second"')
  && wxml.includes('二次变换'),
'两次变换保留一次、二次变换切换按钮');
[
  'singleLineToParallelPlane',
  'singlePlaneToPerpendicularPlane',
  'doubleLineToPerpendicularPlane',
  'doublePlaneToParallelPlane'
].forEach((videoKey) => {
  suite.check(wxml.includes('data-video-key="' + videoKey + '"'),
    '页面包含视频入口：' + videoKey);
});
suite.check(
  wxml.includes('将一般位置直线转换为投影面平行线')
  && wxml.includes('将一般位置平面转换为投影面垂直面')
  && wxml.includes('将一般位置直线转换为投影面垂直线')
  && wxml.includes('将一般位置平面转换为投影面平行面'),
  '一次、二次变换分别显示两条对应视频入口'
);
suite.check(Object.keys(videoRefs).length === 4
  && Object.keys(videoRefs).every((key) => (
    videoRefs[key].finderUserName === 'sph0p1STvoCwS9h'
  )),
  '四个视频号入口集中配置且使用已知频道');
suite.check(
  videoRefs.singleLineToParallelPlane.feedId
    === 'export/UzFfBgAAxOmpbDxhPCjskszT4DCatwiU9r8OEkEBmg7V3tszKg'
  && videoRefs.doubleLineToPerpendicularPlane.feedId
    === 'export/UzFfBgAAxOapLGJeKTfskszT4DCaZlKZjM-r1p4dSOEuwlWK2A'
  && videoRefs.doublePlaneToParallelPlane.feedId
    === 'export/UzFfBgAAxPypWF82LSLskszT4DCa4NcLojLpOVq2YFkWspX0BQ'
  && videoRefs.singlePlaneToPerpendicularPlane.feedId
    === 'export/UzFfBgAAxJapdF8cJiHskszT4DCaob8n-WbiSAGfIeTOLGPt-Q',
  '四个换面视频均已配置正确的视频号内容 ID'
);
const videoLinkSource = read('utils/video-link.js');
suite.check(pageSource.includes('handleVideoTap')
  && pageSource.includes('videoLink.openVideoChannel')
  && videoLinkSource.includes('wx.openChannelsActivity')
  && videoLinkSource.includes('视频号内容待配置')
  && videoLinkSource.includes('VIDEO_OPEN_COOLDOWN_MS'),
  '视频入口接入防重复打开能力并处理未配置状态');
suite.check(!wxml.includes('class="video-source"')
  && !wxml.includes('class="video-arrow"')
  && !/<button\s+class="video-button"/.test(wxml)
  && (wxml.match(/role="button"/g) || []).length === 4
  && /\.video-title\s*\{[^}]*white-space:\s*nowrap/s.test(wxss)
  && !/\.video-title\s*\{[^}]*text-overflow:\s*ellipsis/s.test(wxss)
  && /\.video-button\s*\{[^}]*justify-content:\s*flex-start[^}]*min-height:\s*36px/s.test(wxss)
  && /\.video-card\s*\{[^}]*margin:\s*6px 0 10px/s.test(wxss),
'视频入口完整单行显示并取消两侧留白');
suite.check(!wxml.includes('/pages/home/home'),
  '知识点页不重复增加首页入口');
suite.check(wxss.includes('.transform-canvas') && wxss.includes('height: 360px'),
  '手机端画布高度已最大幅度压缩');
suite.check(wxss.includes('@media (min-width: 700px)'),
  'PAD/宽屏有独立自适应规则');
const renderSource = read('pages/projection-transform/projection-transform-render.js');
suite.check(renderSource.includes('SPATIAL_VERTICAL_FACTOR = 0.70')
  && renderSource.includes('PLAN_VERTICAL_FACTOR = 0.74'),
'空间图与投影图采用压缩后的纵向比例');
suite.check(!/setLineDash\(\s*\[[^\]]*[1-9]/.test(renderSource),
  '投影页不使用虚线样式');
suite.check(!renderSource.includes('drawAxisArrow')
  && renderSource.includes('X(V/H)')
  && renderSource.includes('X₁(V₁/H)')
  && renderSource.includes('X₂(V₁/H₂)'),
'投影轴无端点箭头，并标注上下投影面');
suite.check(!renderSource.includes('finalPlaneCorners'),
  '二维展开图不绘制投影面轮廓');
suite.check(
  (renderSource.match(/drawPlanEmphasisLine\(/g) || []).length === 3,
  '二次变换投影图同时绘制 H 与 H₂ 两段橙色等距线'
);
suite.check(
  renderSource.includes(
    'scene.phases.first > 0 && scene.phases.first < 1 ? 0.8 : 0'
  )
  && renderSource.includes(
    'scene.phases.second > 0 && scene.phases.second < 1 ? 0.85 : 0'
  ),
  '旋转完成后隐藏低透明度的旋转轨迹线'
);

suite.section('3. 一次换面几何真值');
const singleStart = model.createProjectionTransformScene('single', 0);
const singleMid = model.createProjectionTransformScene('single', 0.5);
const singleEnd = model.createProjectionTransformScene('single', 1);
suite.close(singleStart.phases.first, 0, 1e-9, '一次变换起点阶段为 0');
suite.close(singleEnd.phases.first, 1, 1e-9, '一次变换终点阶段为 1');
suite.close(
  model.dot(
    model.subtract(singleStart.point, singleStart.first.projection),
    singleStart.first.direction
  ),
  0,
  1e-8,
  'A 到新投影点的连线位于 V₁ 法向方向'
);
suite.close(
  model.dot(
    model.subtract(singleStart.first.projection, singleStart.first.origin),
    singleStart.first.normal
  ),
  0,
  1e-8,
  '初始新投影点位于 V₁ 平面内'
);
suite.close(singleEnd.first.finalProjection.z, 0, 1e-9,
  '展开完成后新投影落在 H 平面');
suite.close(
  model.dot(
    model.subtract(
      singleEnd.first.horizontalProjection,
      singleEnd.first.finalProjection
    ),
    singleEnd.first.direction
  ),
  0,
  1e-8,
  'a 与 a₁′ 的连线垂直于 X₁'
);
suite.check(
  model.dot(
    model.subtract(
      singleEnd.first.finalProjection,
      singleEnd.first.foot
    ),
    singleEnd.first.normal
  ) * singleEnd.first.across < 0,
  '一次换面后 a₁′ 位于 X₁ 的另一侧，V₁ 向屏幕右侧展开'
);
suite.check(singleEnd.first.finalPlaneCorners.length === 4,
  '一次换面提供可同步绘制的最终 V₁ 平面轮廓');
const firstAxisDistance = distancePointToAxis(
  singleEnd.first.finalProjection,
  singleEnd.first.origin,
  singleEnd.first.direction
).distance;
suite.close(firstAxisDistance, singleEnd.point.z, 1e-8,
  'a₁′ 到 X₁ 的距离等于旧 a′ 到旧 X 的距离');
suite.close(singleMid.first.projection.z, singleEnd.point.z * Math.SQRT1_2,
  1e-7, '中间帧按 90° 圆弧展开新投影面');
suite.check(allFinite(singleMid), '一次变换动画中间态的几何值全部有限');
suite.close(model.getTransformProgressFromAngle('single', 'first', 45),
  0.5, 1e-9, '一次变换 45° 对应一半展开进度');
suite.close(model.getTransformProgressFromAngle('double', 'first', 45),
  0.5, 1e-9, '一次变换按钮控制 V₁ 展开一半');
suite.close(model.getTransformProgressFromAngle('double', 'first', 90),
  1, 1e-9, '一次变换按钮可完成 V₁ 展开');
suite.close(model.getTransformProgressFromAngle('double', 'second', 45),
  0.5, 1e-9, '二次变换按钮控制 H₂ 展开一半');
suite.close(model.getTransformProgressFromAngle('double', 'second', 90),
  1, 1e-9, '二次变换按钮可完成 H₂ 展开');

suite.section('4. 两次换面几何真值');
const doubleFirstStart = model.createProjectionTransformScene(
  'double', 0, 'first'
);
const doubleFirstEnd = model.createProjectionTransformScene(
  'double', 1, 'first'
);
const doubleSecondStart = model.createProjectionTransformScene(
  'double', 0, 'second'
);
const doubleSecondMiddle = model.createProjectionTransformScene(
  'double', 0.5, 'second'
);
const doubleEnd = model.createProjectionTransformScene(
  'double', 1, 'second'
);
suite.close(doubleFirstStart.phases.first, 0, 1e-9,
  '一次变换按钮从 V₁ 原位置开始');
suite.close(doubleFirstEnd.phases.first, 1, 1e-9,
  '一次变换按钮完成 V₁ 展开');
suite.close(doubleFirstEnd.phases.second, 0, 1e-9,
  '一次变换按钮不改变 H₂');
const firstEndV1Normal = model.normalize(model.cross(
  doubleFirstEnd.first.direction,
  doubleFirstEnd.first.planeUp
));
suite.close(
  model.dot(doubleFirstEnd.second.normal, firstEndV1Normal),
  0,
  1e-8,
  'V₁ 旋转时 H₂ 随其转动并保持相互垂直'
);
suite.close(doubleSecondStart.phases.first, 1, 1e-9,
  '切换二次变换时沿用第一次变换的 V₁ 位置');
suite.close(doubleSecondStart.phases.second, 0, 1e-9,
  '切换二次变换时 H₂ 保持初始姿态');
suite.close(doubleSecondMiddle.phases.first, 1, 1e-9,
  '二次变换展开 H₂ 时 V₁ 保持第一次变换完成位置');
suite.close(doubleSecondMiddle.phases.second, 0.5, 1e-9,
  '二次变换按钮控制 H₂ 展开一半');
suite.close(doubleEnd.phases.second, 1, 1e-9,
  '二次变换按钮完成 H₂ 展开');
suite.close(
  model.dot(doubleFirstStart.second.direction, { x: 0, y: 0, z: 1 }),
  0,
  1e-8,
  '第二次换面的 X₂ 初始为 V₁ 内的水平交线'
);
suite.close(
  model.dot(doubleFirstStart.second.normal, doubleFirstStart.first.normal),
  0,
  1e-8,
  'H₂ 初始法向垂直于 V₁ 法向，即 H₂ ⟂ V₁'
);
suite.close(
  doubleFirstStart.second.normal.z,
  1,
  1e-8,
  'H₂ 初始法向竖直，即 H₂ ∥ H'
);
suite.close(
  doubleFirstStart.second.planeCorners[0].z,
  doubleFirstStart.second.planeCorners[1].z,
  1e-8,
  'H₂ 初始姿态保持水平'
);
suite.check(doubleFirstStart.second.planeHeight
  > doubleFirstStart.point.z + 0.5,
'H₂ 投影面高度位于 A 点 Z 坐标之上');
suite.check(Math.abs(doubleFirstStart.first.across) > 1.8,
  '第二次换面等距线具有足够显示长度');
suite.close(
  model.dot(
    model.subtract(
      doubleEnd.second.finalProjection,
      doubleEnd.first.finalProjection
    ),
    doubleEnd.second.finalDirection
  ),
  0,
  1e-8,
  'a₁′ 与 a₂ 的连线垂直于 X₂'
);
const secondAxisDistance = distancePointToAxis(
  doubleEnd.second.finalProjection,
  doubleEnd.second.axis.start,
  doubleEnd.second.direction
).distance;
suite.close(secondAxisDistance, Math.abs(doubleEnd.first.across), 1e-8,
  'a₂ 到 X₂ 的距离等于旧 a 到 X₁ 的距离');
suite.check(doubleEnd.second.finalPlaneCorners.length === 4
  && doubleEnd.second.finalPlaneCorners.every((corner) => (
    Math.abs(corner.z) < 1e-8
  )),
'H₂ 完成态与 V₁ 共面');
suite.close(doubleSecondStart.second.normal.z, 0, 1e-9,
  '第二次换面开始时 H₂ 垂直于已展开的 V₁');
suite.close(doubleEnd.second.normal.z, -1, 1e-9,
  '第二次换面完成时 H₂ 反向旋转 90° 并与 V₁ 平齐');
const secondOpenStart = model.createProjectionTransformSceneFromAngle(
  'double', 0, 'second'
);
const secondOpenMiddle = model.createProjectionTransformSceneFromAngle(
  'double', 45, 'second'
);
suite.close(
  model.dot(secondOpenStart.second.normal, secondOpenMiddle.second.normal),
  Math.SQRT1_2,
  1e-8,
  'H₂ 从垂直于 V₁ 的姿态连续向右翻至与 V₁ 共面'
);
suite.check(allFinite(doubleEnd), '两次变换最终态的几何值全部有限');
suite.check(allFinite(doubleSecondStart.second.plan),
  '第二次换面的二维投影数据完整');
suite.check(
  doubleSecondStart.second.plan.retainedPoint.y
    < doubleSecondStart.second.plan.axisStart.y
  && doubleSecondStart.second.plan.axisStart.y
    < doubleSecondStart.second.plan.projectionPoint.y,
  '第二次换面投影位于第一次投影下方并与 X₂ 保持投影关系'
);

suite.section('5. 展开阶段文字');
suite.equal(model.getProgressPhaseText('single', 1), 'V₁ 已展开，得到 a₁′',
  '一次变换完成提示准确');
suite.equal(model.getProgressPhaseText('double', 0.2, 'first'),
  '第一次换面：V₁、H₂ 一起向右旋转',
  '两次变换第一次按钮提示准确');
suite.equal(model.getProgressPhaseText('double', 1, 'first'),
  '第一次换面完成：V₁、H₂ 已一起旋转',
  '第一次换面完成提示准确');
suite.equal(model.getProgressPhaseText('double', 0.5, 'second'),
  '第二次换面：H₂ 反向旋转展开',
  '两次变换第二次按钮提示准确');
suite.equal(model.getProgressPhaseText('double', 1, 'second'),
  '两次换面完成，得到 a₂',
  '两次变换完成提示准确');

suite.section('6. Canvas 绘制烟测');
[
  [375, 520, '手机竖屏'],
  [768, 520, 'PAD 横屏'],
  [1024, 620, '宽屏']
].forEach(([width, height, label]) => {
  const recording = createRecordingContext();
  let error = null;
  try {
    [
      { mode: 'single', stage: 'first' },
      { mode: 'double', stage: 'first' },
      { mode: 'double', stage: 'second' }
    ].forEach(({ mode, stage }) => {
      [0, 0.25, 0.5, 0.75, 1].forEach((progress) => {
        renderer.drawScene(recording.context, width, height, {
          mode,
          progress,
          stage
        });
      });
    });
  } catch (caught) {
    error = caught;
  }
  suite.check(!error, label + ' 两种模式与五个进度的绘制不抛错',
    error ? String(error && error.stack || error) : '');
  suite.check(recording.calls.filter((item) => Array.isArray(item)
    && item[0] === 'fillText').length > 20,
    label + ' 绘制了空间与二维投影图标签');
  const invalidNumbers = recording.calls.filter((item) => Array.isArray(item)
    && item.slice(1).some((value) => typeof value === 'number'
      && !Number.isFinite(value)));
  suite.check(invalidNumbers.length === 0, label + ' 绘制坐标没有 NaN/Infinity');
});
const firstStageRecording = createRecordingContext();
renderer.drawScene(firstStageRecording.context, 768, 520, {
  mode: 'double',
  angle: 25,
  stage: 'first'
});
const firstStageLabels = firstStageRecording.calls
  .filter((item) => Array.isArray(item) && item[0] === 'fillText')
  .map((item) => item[1]);
suite.check(firstStageLabels.includes('X₁(V₁/H)')
  && firstStageLabels.includes('只显示投影轴 X₁ 与第一次换面投影'),
'第一次换面投影图只显示 X₁ 与第一次换面投影');
const secondStageRecording = createRecordingContext();
renderer.drawScene(secondStageRecording.context, 768, 520, {
  mode: 'double',
  angle: 75,
  stage: 'second'
});
const secondStageLabels = secondStageRecording.calls
  .filter((item) => Array.isArray(item) && item[0] === 'fillText')
  .map((item) => item[1]);
suite.check(secondStageLabels.includes('X₂(V₁/H₂)')
  && secondStageLabels.includes('复用 a₁′，向下叠加 X₂ 与第二次换面投影'),
'第二次换面在第一次投影图上叠加 X₂ 与第二次换面投影');
const secondStageStartRecording = createRecordingContext();
renderer.drawScene(secondStageStartRecording.context, 768, 520, {
  mode: 'double',
  angle: 0,
  stage: 'second'
});
const secondStageStartLabels = secondStageStartRecording.calls
  .filter((item) => Array.isArray(item) && item[0] === 'fillText')
  .map((item) => item[1]);
suite.check(secondStageStartLabels.includes('z₂(H)')
  && secondStageStartLabels.includes('z₂(H₂)'),
'H 面与 H₂ 面的等距高亮在 0° 时同时可见');
suite.equal(
  secondStageLabels.filter((label) => label === 'a₁′').length,
  firstStageLabels.filter((label) => label === 'a₁′').length,
  '二次变换复用第一次的 a₁′，不重复绘制额外投影点'
);
const planRect = { x: 0, y: 0, width: 420, height: 360 };
const firstPlanViewport = renderer.createPlanViewport(
  renderer.collectPlanViewportPoints(
    model.createProjectionTransformScene('double', 0, 'first')
  ),
  planRect
);
const secondPlanViewport = renderer.createPlanViewport(
  renderer.collectPlanViewportPoints(
    model.createProjectionTransformScene('double', 0, 'second')
  ),
  planRect
);
suite.check(
  Math.abs(firstPlanViewport.unit - secondPlanViewport.unit) < 1e-9
  && Math.abs(firstPlanViewport.origin.x - secondPlanViewport.origin.x) < 1e-9
  && Math.abs(firstPlanViewport.origin.y - secondPlanViewport.origin.y) < 1e-9,
  '一次、二次变换的展开投影图使用同一画布坐标系'
);
const spatialRect = { x: 0, y: 0, width: 768, height: 360 };
const firstViewportStart = renderer.createSpatialViewport(
  renderer.collectSpatialPoints(
    model.createProjectionTransformScene('double', 0, 'first')
  ),
  spatialRect
);
const firstViewportEnd = renderer.createSpatialViewport(
  renderer.collectSpatialPoints(
    model.createProjectionTransformScene('double', 1, 'first')
  ),
  spatialRect
);
suite.check(
  Math.abs(firstViewportStart.unit - firstViewportEnd.unit) < 1e-9
  && Math.abs(firstViewportStart.origin.x - firstViewportEnd.origin.x) < 1e-9
  && Math.abs(firstViewportStart.origin.y - firstViewportEnd.origin.y) < 1e-9,
  'V₁ 与 H₂ 一起旋转期间空间视图取景固定'
);
const secondViewportStart = renderer.createSpatialViewport(
  renderer.collectSpatialPoints(
    model.createProjectionTransformScene('double', 0, 'second')
  ),
  spatialRect
);
const secondViewportEnd = renderer.createSpatialViewport(
  renderer.collectSpatialPoints(
    model.createProjectionTransformScene('double', 1, 'second')
  ),
  spatialRect
);
suite.check(
  Math.abs(secondViewportStart.unit - secondViewportEnd.unit) < 1e-9
  && Math.abs(secondViewportStart.origin.x - secondViewportEnd.origin.x) < 1e-9
  && Math.abs(secondViewportStart.origin.y - secondViewportEnd.origin.y) < 1e-9,
  'H₂ 单独旋转期间空间视图取景固定，H、V、V₁ 不移动'
);
const singleResultRecording = createRecordingContext();
renderer.drawScene(singleResultRecording.context, 768, 520, {
  mode: 'single',
  progress: 1
});
const singleResultLabels = singleResultRecording.calls
  .filter((item) => Array.isArray(item) && item[0] === 'fillText')
  .map((item) => item[1]);
suite.check(singleResultLabels.includes('z₁')
  && singleResultLabels.includes('V₁ 展开结果'),
  '一次换面完成态高亮等高 z 并显示最终展开结果');
const equalDistanceRecording = createRecordingContext();
renderer.drawScene(equalDistanceRecording.context, 768, 520, {
  mode: 'single',
  progress: 1
});
const dashedCalls = equalDistanceRecording.calls
  .filter((item) => Array.isArray(item) && item[0] === 'setLineDash')
  .filter((item) => Array.isArray(item[1]) && item[1].length > 0);
suite.equal(dashedCalls.length, 0, '一次换面绘制中没有非实线投影连线');

process.exitCode = suite.finish();
