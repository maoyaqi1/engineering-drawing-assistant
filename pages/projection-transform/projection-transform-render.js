// 点的投影变换 Canvas 2D 绘制。
//
// 左侧/上方显示空间点、旧投影面和新投影面的展开过程；右侧/下方同步显示
// 展开后的二维投影图。所有几何点来自 projection-transform-model.js。
(function () {
  const model = require('./projection-transform-model.js');
  const drawHelpers = require('../index/draw-helpers.js');

  const COLORS = Object.freeze({
    spatialBackground: '#090d14',
    spatialText: '#eef4fb',
    spatialMuted: '#9aa8b8',
    planBackground: '#f8fbff',
    planText: '#26384d',
    planMuted: '#7b8ca0',
    H: { fill: 'rgba(55, 185, 116, 0.28)', stroke: '#52d48b', text: '#89e4ae' },
    V: { fill: 'rgba(236, 202, 73, 0.25)', stroke: '#e0bd49', text: '#f1d978' },
    W: { fill: 'rgba(75, 139, 237, 0.18)', stroke: '#528de7', text: '#92b9ff' },
    first: { fill: 'rgba(246, 99, 169, 0.17)', stroke: '#ff70b7', text: '#ff9bcf' },
    second: { fill: 'rgba(232, 129, 42, 0.18)', stroke: '#ff9a48', text: '#ffc07d' },
    pointSpace: '#f2a83b',
    point: '#ff4f53',
    equalFirst: '#2f6df6',
    equalSecond: '#ff8a1f',
    oldFront: '#ff4f53',
    retained: '#ff4f53',
    secondPoint: '#ff4f53',
    auxiliary: '#aab6c5',
    rightAngle: '#37536e'
  });

  const SPATIAL_HORIZONTAL_FACTOR = 0.68;
  const SPATIAL_DEPTH_FACTOR = 0.28;
  const SPATIAL_VERTICAL_FACTOR = 0.70;
  const PLAN_VERTICAL_FACTOR = 0.74;

  function rawSpatialPoint(point) {
    return {
      x: (point.y - point.x) * SPATIAL_HORIZONTAL_FACTOR,
      y: (point.x + point.y) * SPATIAL_DEPTH_FACTOR
        - point.z * SPATIAL_VERTICAL_FACTOR
    };
  }

  function createSpatialViewport(points, rect) {
    const mapped = points.map(rawSpatialPoint);
    const minX = Math.min.apply(null, mapped.map((point) => point.x));
    const maxX = Math.max.apply(null, mapped.map((point) => point.x));
    const minY = Math.min.apply(null, mapped.map((point) => point.y));
    const maxY = Math.max.apply(null, mapped.map((point) => point.y));
    const padding = 24;
    const innerWidth = Math.max(1, rect.width - padding * 2);
    const innerHeight = Math.max(1, rect.height - padding * 2);
    const unit = Math.max(1, Math.min(
      innerWidth / Math.max(1, maxX - minX),
      innerHeight / Math.max(1, maxY - minY)
    ));
    return {
      rect,
      unit,
      origin: {
        x: rect.x + rect.width * 0.5 - (minX + maxX) * unit * 0.5,
        y: rect.y + rect.height * 0.5 - (minY + maxY) * unit * 0.5
      }
    };
  }

  function toSpatialScreen(point, viewport) {
    const raw = rawSpatialPoint(point);
    return {
      x: viewport.origin.x + raw.x * viewport.unit,
      y: viewport.origin.y + raw.y * viewport.unit
    };
  }

  function collectSpatialPoints(scene) {
    const points = [];
    for (let index = 0; index <= 12; index += 1) {
      const item = model.createProjectionTransformSceneFromAngle(
        scene.mode,
        index / 12 * 90,
        scene.stage
      );
      points.push(
        item.point,
        item.original.horizontalProjection,
        item.original.verticalProjection,
        ...item.original.horizontalPlaneCorners,
        ...item.original.verticalPlaneCorners,
        ...item.first.planeCorners,
        ...item.first.arcPoints,
        item.first.finalProjection
      );
      if (item.second) {
        points.push(
          ...item.second.planeCorners,
          ...item.second.arcPoints,
          item.second.finalProjection
        );
      }
    }
    return points;
  }

  function outlinedText(context, text, x, y, color, size, weight, halo) {
    if (!text) return;
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach((offset) => {
      drawHelpers.drawText(
        context,
        text,
        x + offset[0],
        y + offset[1],
        halo || '#07101b',
        size,
        weight
      );
    });
    drawHelpers.drawText(context, text, x, y, color, size, weight);
  }

  function drawLabeledPoint(context, point, color, label, offset) {
    drawHelpers.drawPoint(context, point, color, 4.5, '');
    outlinedText(
      context,
      label,
      point.x + (offset && offset.x != null ? offset.x : 8),
      point.y + (offset && offset.y != null ? offset.y : -7),
      color,
      10.5,
      '800'
    );
  }

  function drawPlane(context, viewport, corners, style, alpha, lineWidth) {
    if (!corners || corners.length < 4) return;
    const screen = corners.map((point) => toSpatialScreen(point, viewport));
    context.save();
    context.globalAlpha = model.clamp(alpha == null ? 1 : alpha, 0, 1);
    drawHelpers.drawPolygon(
      context,
      screen,
      style.fill,
      style.stroke,
      lineWidth || 1.1
    );
    context.restore();
  }

  function drawSpatialAxis(context, viewport, start, end, color, label) {
    const screenStart = toSpatialScreen(start, viewport);
    const screenEnd = toSpatialScreen(end, viewport);
    context.save();
    context.strokeStyle = color;
    context.fillStyle = color;
    context.lineWidth = 1.15;
    drawHelpers.drawLine(context, screenStart, screenEnd);
    context.restore();
    if (label) {
      outlinedText(context, label, screenEnd.x + 4, screenEnd.y - 5, color, 9.5, '700');
    }
  }

  function drawArc(context, viewport, points, color, alpha) {
    if (!points || points.length < 2) return;
    context.save();
    context.globalAlpha = model.clamp(alpha, 0, 1);
    context.strokeStyle = color;
    context.lineWidth = 1;
    context.setLineDash([]);
    context.beginPath();
    const first = toSpatialScreen(points[0], viewport);
    context.moveTo(first.x, first.y);
    for (let index = 1; index < points.length; index += 1) {
      const point = toSpatialScreen(points[index], viewport);
      context.lineTo(point.x, point.y);
    }
    context.stroke();
    context.restore();
  }

  function drawProjectionRay(context, viewport, start, end, color) {
    const screenStart = toSpatialScreen(start, viewport);
    const screenEnd = toSpatialScreen(end, viewport);
    context.save();
    context.strokeStyle = color;
    context.lineWidth = 0.9;
    context.setLineDash([]);
    drawHelpers.drawLine(context, screenStart, screenEnd);
    context.restore();
  }

  function drawEmphasisLine(context, viewport, start, end, color, width,
    hasHalo) {
    const screenStart = toSpatialScreen(start, viewport);
    const screenEnd = toSpatialScreen(end, viewport);
    context.save();
    if (hasHalo) {
      context.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      context.lineWidth = (width || 2.6) + 2.2;
      context.setLineDash([]);
      drawHelpers.drawLine(context, screenStart, screenEnd);
    }
    context.strokeStyle = color;
    context.lineWidth = width || 2.6;
    context.setLineDash([]);
    drawHelpers.drawLine(context, screenStart, screenEnd);
    context.restore();
    return { start: screenStart, end: screenEnd };
  }

  function drawSpatialScene(context, rect, scene) {
    context.save();
    context.beginPath();
    context.rect(rect.x, rect.y, rect.width, rect.height);
    context.fillStyle = COLORS.spatialBackground;
    context.fill();
    context.clip();

    const viewport = createSpatialViewport(collectSpatialPoints(scene), rect);
    const firstAlpha = 1 - scene.phases.first * 0.38;
    const secondAlpha = scene.second ? 1 - scene.phases.second * 0.42 : 1;
    drawPlane(
      context,
      viewport,
      scene.original.horizontalPlaneCorners,
      COLORS.H,
      0.9,
      1
    );
    drawPlane(
      context,
      viewport,
      scene.original.verticalPlaneCorners,
      COLORS.V,
      1 - scene.phases.first * 0.35,
      1
    );
    drawPlane(context, viewport, scene.first.planeCorners, COLORS.first, firstAlpha, 1.2);
    if (scene.second) {
      drawPlane(
        context,
        viewport,
        scene.second.planeCorners,
        COLORS.second,
        secondAlpha,
        1.25
      );
    }

    const worldOrigin = toSpatialScreen({ x: 0, y: 0, z: 0 }, viewport);
    const axisX = toSpatialScreen({ x: 8.8, y: 0, z: 0 }, viewport);
    const axisY = toSpatialScreen({ x: 0, y: 8.8, z: 0 }, viewport);
    const axisZ = toSpatialScreen({ x: 0, y: 0, z: 8.8 }, viewport);
    context.save();
    context.strokeStyle = '#cad2dd';
    context.lineWidth = 1;
    drawHelpers.drawLine(context, worldOrigin, axisX);
    drawHelpers.drawLine(context, worldOrigin, axisY);
    drawHelpers.drawLine(context, worldOrigin, axisZ);
    context.restore();
    outlinedText(context, 'X(V/H)', axisX.x + 4, axisX.y + 12, '#d5dde7', 9.5, '700');
    outlinedText(context, 'Y', axisY.x + 4, axisY.y + 12, '#d5dde7', 9.5, '700');
    outlinedText(context, 'Z', axisZ.x + 5, axisZ.y - 4, '#d5dde7', 9.5, '700');
    outlinedText(context, 'O', worldOrigin.x - 11, worldOrigin.y + 13, '#aeb8c5', 9, '600');

    drawSpatialAxis(
      context,
      viewport,
      scene.first.retainedAxis.start,
      scene.first.retainedAxis.end,
      COLORS.first.stroke,
      'X₁(V₁/H)'
    );
    if (scene.second) {
      drawSpatialAxis(
        context,
        viewport,
        scene.second.retainedAxis.start,
        scene.second.retainedAxis.end,
        COLORS.second.stroke,
        'X₂(V₁/H₂)'
      );
    }

    drawProjectionRay(
      context,
      viewport,
      scene.point,
      scene.original.horizontalProjection,
      '#7d8898'
    );
    drawProjectionRay(
      context,
      viewport,
      scene.point,
      scene.original.verticalProjection,
      '#6f7c90'
    );
    if (!(scene.mode === 'double' && scene.stage === 'second')) {
      drawProjectionRay(
        context,
        viewport,
        scene.point,
        scene.first.projection,
        '#7d8898'
      );
    }
    const oldHeightFoot = {
      x: scene.original.verticalProjection.x,
      y: 0,
      z: 0
    };
    const oldHeightLine = drawEmphasisLine(
      context,
      viewport,
      scene.original.verticalProjection,
      oldHeightFoot,
      COLORS.equalFirst,
      2.8
    );
    const newHeightLine = drawEmphasisLine(
      context,
      viewport,
      scene.first.foot,
      scene.first.projection,
      COLORS.equalFirst,
      2.8
    );
    const heightLabel = {
      x: (newHeightLine.start.x + newHeightLine.end.x) * 0.5 + 7,
      y: (newHeightLine.start.y + newHeightLine.end.y) * 0.5 - 5
    };
    outlinedText(
      context,
      'z₁',
      heightLabel.x,
      heightLabel.y,
      COLORS.equalFirst,
      9,
      '800'
    );
    const oldHeightLabel = {
      x: (oldHeightLine.start.x + oldHeightLine.end.x) * 0.5 - 12,
      y: (oldHeightLine.start.y + oldHeightLine.end.y) * 0.5
    };
    outlinedText(
      context,
      'z₁',
      oldHeightLabel.x,
      oldHeightLabel.y,
      COLORS.equalFirst,
      9,
      '800'
    );
    if (scene.second && scene.mode === 'double' && scene.stage === 'second') {
      context.save();
      const secondOldHeightLine = drawEmphasisLine(
        context,
        viewport,
        scene.original.horizontalProjection,
        scene.first.foot,
        COLORS.equalSecond,
        3.8,
        true
      );
      const secondNewHeightLine = drawEmphasisLine(
        context,
        viewport,
        scene.second.foot,
        scene.second.projection,
        COLORS.equalSecond,
        3.8,
        true
      );
      const secondOldLabel = {
        x: (secondOldHeightLine.start.x + secondOldHeightLine.end.x) * 0.5,
        y: (secondOldHeightLine.start.y + secondOldHeightLine.end.y) * 0.5 + 13
      };
      const secondNewLabel = {
        x: (secondNewHeightLine.start.x + secondNewHeightLine.end.x) * 0.5 + 7,
        y: (secondNewHeightLine.start.y + secondNewHeightLine.end.y) * 0.5 - 5
      };
      outlinedText(context, 'z₂(H)', secondOldLabel.x, secondOldLabel.y,
        COLORS.equalSecond, 9.5, '800');
      outlinedText(context, 'z₂(H₂)', secondNewLabel.x, secondNewLabel.y,
        COLORS.equalSecond, 9.5, '800');
      context.restore();
    }

    drawArc(
      context,
      viewport,
      scene.first.arcPoints,
      COLORS.first.stroke,
      scene.phases.first > 0 && scene.phases.first < 1 ? 0.8 : 0
    );
    if (scene.second) {
      drawArc(
        context,
        viewport,
        scene.second.arcPoints,
        COLORS.second.stroke,
        scene.phases.second > 0 && scene.phases.second < 1 ? 0.85 : 0
      );
    }

    const pointScreen = toSpatialScreen(scene.point, viewport);
    const horizontalScreen = toSpatialScreen(scene.original.horizontalProjection, viewport);
    const verticalScreen = toSpatialScreen(scene.original.verticalProjection, viewport);
    const firstScreen = toSpatialScreen(scene.first.projection, viewport);
    drawLabeledPoint(context, pointScreen, COLORS.pointSpace, 'A', { x: 8, y: -8 });
    drawLabeledPoint(context, horizontalScreen, COLORS.point, 'a', { x: 8, y: 13 });
    drawLabeledPoint(context, verticalScreen, COLORS.oldFront, "a′", { x: -18, y: -7 });
    drawLabeledPoint(context, firstScreen, COLORS.retained, 'a₁′', { x: 8, y: -8 });
    if (scene.second) {
      drawLabeledPoint(
        context,
        toSpatialScreen(scene.second.projection, viewport),
        COLORS.secondPoint,
        'a₂',
        { x: 8, y: 13 }
      );
    }

    const firstCenter = toSpatialScreen(scene.first.planeCenter, viewport);
    outlinedText(
      context,
      'V₁',
      firstCenter.x - 8,
      firstCenter.y + 4,
      COLORS.first.text,
      11,
      '800'
    );
    if (scene.second) {
      const secondCenter = toSpatialScreen(scene.second.planeCenter, viewport);
      outlinedText(
        context,
        'H₂',
        secondCenter.x - 8,
        secondCenter.y + 4,
        COLORS.second.text,
        11,
        '800'
      );
    }

    const hCorner = toSpatialScreen({ x: 7.4, y: 7.4, z: 0 }, viewport);
    const vCorner = toSpatialScreen({ x: 7.4, y: 0, z: 7.4 }, viewport);
    outlinedText(context, 'H 面', hCorner.x + 3, hCorner.y + 14, COLORS.H.text, 10, '700');
    outlinedText(context, 'V 面', vCorner.x + 4, vCorner.y - 5, COLORS.V.text, 10, '700');

    outlinedText(context, '空间投影体系', rect.x + 12, rect.y + 21, COLORS.spatialText, 11, '700');
    outlinedText(
      context,
      model.getProgressPhaseText(scene.mode, scene.progress, scene.stage),
      rect.x + 12,
      rect.y + 37,
      COLORS.spatialMuted,
      9.5,
      '600'
    );
    context.restore();
  }

  function planPoint(point) {
    return { x: point.x, y: point.y };
  }

  function collectPlanPoints(scene) {
    const points = [
      scene.original.horizontalProjection,
      { x: scene.original.verticalProjection.x, y: -scene.original.verticalProjection.z },
      scene.first.retainedAxis.start,
      scene.first.retainedAxis.end,
      scene.first.finalProjection,
      scene.first.foot
    ];
    return points.map(planPoint);
  }

  function collectPlanViewportPoints(scene) {
    const points = collectPlanPoints(scene);
    if (scene.mode === 'double') {
      points.push(...collectSecondStagePlanPoints(scene));
    }
    return points;
  }

  function createPlanViewport(points, rect) {
    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y * PLAN_VERTICAL_FACTOR);
    const minX = Math.min.apply(null, xs);
    const maxX = Math.max.apply(null, xs);
    const minY = Math.min.apply(null, ys);
    const maxY = Math.max.apply(null, ys);
    const paddingX = 34;
    const paddingY = 34;
    const innerWidth = Math.max(1, rect.width - paddingX * 2);
    const innerHeight = Math.max(1, rect.height - paddingY * 2);
    const unit = Math.max(1, Math.min(
      innerWidth / Math.max(1, maxX - minX),
      innerHeight / Math.max(1, maxY - minY)
    ));
    return {
      rect,
      unit,
      origin: {
        x: rect.x + rect.width * 0.5 - (minX + maxX) * unit * 0.5,
        y: rect.y + rect.height * 0.5 - (minY + maxY) * unit * 0.5
      }
    };
  }

  function toPlanScreen(point, viewport) {
    return {
      x: viewport.origin.x + point.x * viewport.unit,
      y: viewport.origin.y + point.y * PLAN_VERTICAL_FACTOR * viewport.unit
    };
  }

  function drawPlanAxis(context, viewport, start, end, color, label) {
    const screenStart = toPlanScreen(start, viewport);
    const screenEnd = toPlanScreen(end, viewport);
    context.save();
    context.strokeStyle = color;
    context.lineWidth = 1.35;
    context.setLineDash([]);
    drawHelpers.drawLine(context, screenStart, screenEnd);
    context.restore();
    drawHelpers.drawText(context, label, screenEnd.x + 4, screenEnd.y - 5, color, 9.5, '700');
  }

  function drawPlanPoint(context, point, color, label, offset) {
    drawHelpers.drawPoint(context, point, color, 4.6, '');
    drawHelpers.drawText(
      context,
      label,
      point.x + (offset && offset.x != null ? offset.x : 7),
      point.y + (offset && offset.y != null ? offset.y : -7),
      color,
      10.5,
      '800'
    );
  }

  function drawRightAngle(context, corner, alongPoint, towardsPoint, color) {
    const alongRaw = {
      x: alongPoint.x - corner.x,
      y: alongPoint.y - corner.y
    };
    const towardsRaw = {
      x: towardsPoint.x - corner.x,
      y: towardsPoint.y - corner.y
    };
    const alongLength = Math.hypot(alongRaw.x, alongRaw.y);
    const towardsLength = Math.hypot(towardsRaw.x, towardsRaw.y);
    if (alongLength < 1e-6 || towardsLength < 1e-6) return;
    const along = { x: alongRaw.x / alongLength, y: alongRaw.y / alongLength };
    const towards = { x: towardsRaw.x / towardsLength, y: towardsRaw.y / towardsLength };
    const size = 8;
    context.save();
    context.strokeStyle = color;
    context.lineWidth = 1;
    context.setLineDash([]);
    context.beginPath();
    context.moveTo(corner.x + along.x * size, corner.y + along.y * size);
    context.lineTo(
      corner.x + along.x * size + towards.x * size,
      corner.y + along.y * size + towards.y * size
    );
    context.lineTo(corner.x + towards.x * size, corner.y + towards.y * size);
    context.stroke();
    context.restore();
  }

  function drawPlanEmphasisLine(context, start, end, color, width) {
    context.save();
    context.strokeStyle = 'rgba(255, 255, 255, 0.82)';
    context.lineWidth = width + 2.2;
    context.setLineDash([]);
    drawHelpers.drawLine(context, start, end);
    context.strokeStyle = color;
    context.lineWidth = width;
    drawHelpers.drawLine(context, start, end);
    context.restore();
  }

  function collectSecondStagePlanPoints(scene) {
    return [
      scene.second.plan.axisStart,
      scene.second.plan.axisEnd,
      scene.second.plan.retainedPoint,
      scene.second.plan.projectionPoint,
      scene.second.plan.foot
    ];
  }

  function drawSecondStagePlan(context, rect, scene, viewport) {
    drawPlanAxis(
      context,
      viewport,
      scene.second.plan.axisStart,
      scene.second.plan.axisEnd,
      COLORS.second.stroke,
      'X₂(V₁/H₂)'
    );
    const retainedPoint = toPlanScreen(
      scene.second.plan.retainedPoint,
      viewport
    );
    const projectionPoint = toPlanScreen(
      scene.second.plan.projectionPoint,
      viewport
    );
    const foot = toPlanScreen(scene.second.plan.foot, viewport);
    const oldHPoint = toPlanScreen(
      planPoint(scene.original.horizontalProjection),
      viewport
    );
    const firstFootPoint = toPlanScreen(planPoint(scene.first.foot), viewport);
    drawPlanEmphasisLine(
      context,
      oldHPoint,
      firstFootPoint,
      COLORS.equalSecond,
      3.8
    );
    drawPlanEmphasisLine(
      context,
      foot,
      projectionPoint,
      COLORS.equalSecond,
      3.8
    );
    context.save();
    context.strokeStyle = 'rgba(94, 116, 139, 0.55)';
    context.lineWidth = 0.9;
    context.setLineDash([]);
    drawHelpers.drawLine(context, retainedPoint, projectionPoint);
    context.restore();
    drawRightAngle(
      context,
      foot,
      toPlanScreen(scene.second.plan.axisEnd, viewport),
      projectionPoint,
      COLORS.rightAngle
    );
    drawPlanPoint(context, projectionPoint, COLORS.secondPoint, 'a₂', {
      x: 7,
      y: 13
    });
    drawHelpers.drawText(
      context,
      'z₂(H)',
      (oldHPoint.x + firstFootPoint.x) * 0.5,
      (oldHPoint.y + firstFootPoint.y) * 0.5 + 13,
      COLORS.equalSecond,
      9.5,
      '800'
    );
    drawHelpers.drawText(
      context,
      'z₂(H₂)',
      (foot.x + projectionPoint.x) * 0.5 + 6,
      (foot.y + projectionPoint.y) * 0.5 - 5,
      COLORS.equalSecond,
      9.5,
      '800'
    );
    drawHelpers.drawText(
      context,
      '展开投影图 · 第二次换面',
      rect.x + 12,
      rect.y + 20,
      COLORS.planText,
      11,
      '800'
    );
    drawHelpers.drawText(
      context,
      '复用 a₁′，向下叠加 X₂ 与第二次换面投影',
      rect.x + 12,
      rect.y + 35,
      COLORS.planMuted,
      9.2,
      '500'
    );
  }

  function drawPlanScene(context, rect, scene) {
    context.save();
    context.fillStyle = COLORS.planBackground;
    context.fillRect(rect.x, rect.y, rect.width, rect.height);
    context.strokeStyle = '#d8e2ec';
    context.lineWidth = 1;
    context.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.width - 1, rect.height - 1);

    const viewport = createPlanViewport(
      collectPlanViewportPoints(scene),
      rect
    );
    context.beginPath();
    context.rect(rect.x + 1, rect.y + 1, rect.width - 2, rect.height - 2);
    context.clip();

    const oldAxisStart = toPlanScreen({ x: 0, y: 0 }, viewport);
    const oldAxisEnd = toPlanScreen({ x: 8, y: 0 }, viewport);
    context.save();
    context.strokeStyle = '#31343a';
    context.lineWidth = 1;
    context.setLineDash([]);
    drawHelpers.drawLine(context, oldAxisStart, oldAxisEnd);
    context.restore();
    drawHelpers.drawText(context, 'X(V/H)', oldAxisEnd.x + 4, oldAxisEnd.y - 5,
      COLORS.planMuted, 9, '600');

    const oldH = toPlanScreen(planPoint(scene.original.horizontalProjection), viewport);
    const oldV = toPlanScreen({
      x: scene.original.verticalProjection.x,
      y: -scene.original.verticalProjection.z
    }, viewport);
    const oldVFoot = toPlanScreen({
      x: scene.original.verticalProjection.x,
      y: 0
    }, viewport);
    context.save();
    context.strokeStyle = COLORS.equalFirst;
    context.lineWidth = 2.8;
    context.setLineDash([]);
    drawHelpers.drawLine(context, oldV, oldVFoot);
    context.restore();
    drawHelpers.drawText(
      context,
      'z₁',
      (oldV.x + oldVFoot.x) * 0.5 + 5,
      (oldV.y + oldVFoot.y) * 0.5,
      COLORS.equalFirst,
      9.5,
      '700'
    );
    context.save();
    context.strokeStyle = 'rgba(94, 116, 139, 0.5)';
    context.lineWidth = 0.9;
    context.setLineDash([]);
    drawHelpers.drawLine(context, oldH, oldV);
    context.restore();
    drawPlanPoint(context, oldV, COLORS.oldFront, "a′", { x: 6, y: -7 });
    drawPlanPoint(context, oldH, COLORS.point, 'a', { x: 7, y: 13 });

    drawPlanAxis(
      context,
      viewport,
      planPoint(scene.first.retainedAxis.start),
      planPoint(scene.first.retainedAxis.end),
      COLORS.first.stroke,
      'X₁(V₁/H)'
    );
    const firstAlpha = scene.mode === 'double' && scene.stage === 'second'
      ? 1
      : model.clamp(scene.phases.first * 1.4, 0, 1);
    const firstPoint = toPlanScreen(planPoint(scene.first.finalProjection), viewport);
    const firstFoot = toPlanScreen(planPoint(scene.first.foot), viewport);
    context.save();
    context.globalAlpha = firstAlpha;
    context.strokeStyle = COLORS.planText;
    context.lineWidth = 1;
    context.setLineDash([]);
    drawHelpers.drawLine(context, oldH, firstPoint);
    context.strokeStyle = COLORS.equalFirst;
    context.lineWidth = 2.8;
    drawHelpers.drawLine(context, firstFoot, firstPoint);
    context.restore();
    if (firstAlpha > 0.55) {
      drawRightAngle(
        context,
        firstFoot,
        toPlanScreen(planPoint(scene.first.retainedAxis.end), viewport),
        oldH,
        COLORS.rightAngle
      );
    }
    context.save();
    context.globalAlpha = firstAlpha;
    drawPlanPoint(context, firstPoint, COLORS.retained, 'a₁′', { x: -20, y: -8 });
    context.restore();
    if (firstAlpha > 0.02) {
      context.save();
      context.globalAlpha = firstAlpha;
      drawHelpers.drawText(
        context,
        'z₁',
        (firstFoot.x + firstPoint.x) * 0.5 + 6,
        (firstFoot.y + firstPoint.y) * 0.5 - 5,
        COLORS.equalFirst,
        10,
        '800'
      );
      context.restore();
    }
    if (scene.stage === 'second' || scene.phases.first >= 0.82) {
      context.save();
      context.fillStyle = COLORS.first.stroke;
      context.font = '800 10px sans-serif';
      context.textAlign = 'right';
      context.fillText(
        'V₁ 展开结果',
        rect.x + rect.width - 10,
        rect.y + 52
      );
      context.restore();
    }

    if (scene.mode === 'double' && scene.stage === 'second') {
      drawSecondStagePlan(context, rect, scene, viewport);
    }

    if (!(scene.mode === 'double' && scene.stage === 'second')) {
      drawHelpers.drawText(
        context,
        scene.mode === 'double'
          ? '展开投影图 · 第一次换面'
          : '展开投影图 · 第一角',
        rect.x + 12,
        rect.y + 20,
        COLORS.planText,
        11,
        '800'
      );
      drawHelpers.drawText(
        context,
        scene.mode === 'double'
          ? '只显示投影轴 X₁ 与第一次换面投影'
          : '蓝色等高 z 与垂直关系',
        rect.x + 12,
        rect.y + 35,
        COLORS.planMuted,
        9.2,
        '500'
      );
    }
    context.restore();
  }

  function getLayout(width, height) {
    const split = width >= height * 1.08 || width >= 720;
    if (split) {
      const spatialWidth = Math.round(width * 0.56);
      return {
        split,
        spatial: { x: 0, y: 0, width: spatialWidth, height },
        plan: {
          x: spatialWidth,
          y: 0,
          width: width - spatialWidth,
          height
        }
      };
    }
    const spatialHeight = Math.round(height * 0.55);
    return {
      split,
      spatial: { x: 0, y: 0, width, height: spatialHeight },
      plan: { x: 0, y: spatialHeight, width, height: height - spatialHeight }
    };
  }

  function drawScene(context, width, height, state) {
    if (!context || !Number.isFinite(width) || !Number.isFinite(height)) return;
    const scene = Number.isFinite(state.angle)
      ? model.createProjectionTransformSceneFromAngle(
        state.mode,
        state.angle,
        state.stage
      )
      : model.createProjectionTransformScene(
        state.mode,
        state.progress,
        state.stage
      );
    const layout = getLayout(width, height);
    context.clearRect(0, 0, width, height);
    drawSpatialScene(context, layout.spatial, scene);
    drawPlanScene(context, layout.plan, scene);
  }

  module.exports = {
    COLORS,
    rawSpatialPoint,
    collectSpatialPoints,
    collectPlanViewportPoints,
    createSpatialViewport,
    createPlanViewport,
    toSpatialScreen,
    getLayout,
    drawScene
  };
})();
