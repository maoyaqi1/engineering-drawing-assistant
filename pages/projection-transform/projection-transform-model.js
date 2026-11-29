// 点的投影变换：一次换面与二次换面的纯几何模型。
//
// 本文件不读取页面、Canvas 或 wx API。世界坐标沿用首页口径：
// H 面 z=0，V 面 y=0，W 面 x=0，第一分角为 x/y/z 均不小于 0。
// 换面过程只改变投影面，不改变空间点 A。
(function () {
  const EPSILON = 1e-8;
  const POINT_MIN = 0;
  const POINT_MAX = 8;

  const DEFAULT_POINT = Object.freeze({
    x: 6.2,
    y: 5.2,
    z: 4.2
  });

  // 新轴 X1 位于 H 面内。它不要求经过世界原点，换面坐标系以 Q1 为原点。
  const FIRST_FRAME = Object.freeze({
    origin: Object.freeze({ x: 2.8, y: 5.6, z: 0 }),
    axisAngleDeg: 32,
    axisHalfLength: 4.2,
    planeHeight: 6.8,
    planeHalfLength: 4.2
  });

  // 第二次换面以 V1 与 H2 的交线 X2 为轴。X2 是 V1 内的水平线，
  // H2 初始平行 H 且垂直于 V1；展开时 H2 绕 X2 向屏幕右侧翻起。
  const SECOND_FRAME = Object.freeze({
    alongOffset: 0.8,
    planeHeight: 5.6,
    planAxisY: 12,
    axisHalfLength: 3.5,
    planeHalfLength: 3.8,
    planeHalfWidth: 2.7
  });

  function clamp(value, min, max) {
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return min;
    return Math.max(min, Math.min(max, numeric));
  }

  function lerp(start, end, progress) {
    const t = clamp(progress, 0, 1);
    return start + (end - start) * t;
  }

  function add(left, right) {
    return {
      x: left.x + right.x,
      y: left.y + right.y,
      z: left.z + right.z
    };
  }

  function subtract(left, right) {
    return {
      x: left.x - right.x,
      y: left.y - right.y,
      z: left.z - right.z
    };
  }

  function scale(vector, factor) {
    return {
      x: vector.x * factor,
      y: vector.y * factor,
      z: vector.z * factor
    };
  }

  function dot(left, right) {
    return left.x * right.x + left.y * right.y + left.z * right.z;
  }

  function cross(left, right) {
    return {
      x: left.y * right.z - left.z * right.y,
      y: left.z * right.x - left.x * right.z,
      z: left.x * right.y - left.y * right.x
    };
  }

  function length(vector) {
    return Math.hypot(vector.x, vector.y, vector.z);
  }

  function normalize(vector) {
    const magnitude = length(vector);
    if (!Number.isFinite(magnitude) || magnitude <= EPSILON) return null;
    return scale(vector, 1 / magnitude);
  }

  function mixVector(start, end, progress) {
    return normalize({
      x: lerp(start.x, end.x, progress),
      y: lerp(start.y, end.y, progress),
      z: lerp(start.z, end.z, progress)
    });
  }

  function rotateVectorAroundAxis(vector, axis, angle) {
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    const parallel = scale(axis, dot(vector, axis));
    return add(
      add(scale(vector, cosine), scale(cross(axis, vector), sine)),
      scale(parallel, 1 - cosine)
    );
  }

  function toDegreesToRadians(angleDeg) {
    return Number(angleDeg) * Math.PI / 180;
  }

  function pointOnHorizontalFrame(origin, direction, along, across) {
    const normal = { x: -direction.y, y: direction.x, z: 0 };
    return add(origin, add(scale(direction, along), scale(normal, across)));
  }

  function createFrameAxis(origin, direction, halfLength) {
    return {
      start: add(origin, scale(direction, -halfLength)),
      end: add(origin, scale(direction, halfLength))
    };
  }

  function createPlaneCorners(origin, firstDirection, secondDirection,
    halfFirst, halfSecond) {
    return [
      add(origin, add(scale(firstDirection, -halfFirst), scale(secondDirection, -halfSecond))),
      add(origin, add(scale(firstDirection, halfFirst), scale(secondDirection, -halfSecond))),
      add(origin, add(scale(firstDirection, halfFirst), scale(secondDirection, halfSecond))),
      add(origin, add(scale(firstDirection, -halfFirst), scale(secondDirection, halfSecond)))
    ];
  }

  function splitProgress(mode, progress, stage) {
    const total = clamp(progress, 0, 1);
    if (mode !== 'double') {
      return {
        first: total,
        second: 0,
        stage: 'first',
        overall: total
      };
    }
    const isSecond = stage === 'second';
    return {
      first: isSecond ? 1 : total,
      second: isSecond ? total : 0,
      stage: isSecond ? 'second' : 'first',
      overall: total
    };
  }

  function getTransformProgressFromAngle(mode, stage, angle) {
    const phases = splitProgress(mode, Number(angle) / 90, stage);
    if (mode !== 'double') return phases.first;
    return stage === 'second' ? phases.second : phases.first;
  }

  function createProjectionTransformSceneWithStages(firstProgress,
    secondProgress, mode, timelineProgress, stage) {
    const point = Object.assign({}, DEFAULT_POINT);
    const first = createFirstTransform(point, firstProgress);
    const second = mode === 'double'
      ? createSecondTransform(first, point, secondProgress)
      : null;
    const phases = {
      first: clamp(firstProgress, 0, 1),
      second: mode === 'double' ? clamp(secondProgress, 0, 1) : 0,
      overall: Math.max(
        clamp(firstProgress, 0, 1),
        mode === 'double' ? clamp(secondProgress, 0, 1) : 0
      )
    };
    return {
      mode: mode === 'double' ? 'double' : 'single',
      progress: Number.isFinite(timelineProgress)
        ? clamp(timelineProgress, 0, 1)
        : phases.overall,
      stage: stage || (mode === 'double' ? 'second' : 'first'),
      phases,
      point,
      original: {
        horizontalProjection: { x: point.x, y: point.y, z: 0 },
        verticalProjection: { x: point.x, y: 0, z: point.z },
        horizontalPlaneCorners: [
          { x: POINT_MIN, y: POINT_MIN, z: 0 },
          { x: POINT_MAX, y: POINT_MIN, z: 0 },
          { x: POINT_MAX, y: POINT_MAX, z: 0 },
          { x: POINT_MIN, y: POINT_MAX, z: 0 }
        ],
        verticalPlaneCorners: [
          { x: POINT_MIN, y: 0, z: POINT_MIN },
          { x: POINT_MAX, y: 0, z: POINT_MIN },
          { x: POINT_MAX, y: 0, z: POINT_MAX },
          { x: POINT_MIN, y: 0, z: POINT_MAX }
        ]
      },
      first,
      second
    };
  }

  function createProjectionTransformSceneFromAngle(mode, angle, stage) {
    const progress = clamp(Number(angle) / 90, 0, 1);
    const phases = splitProgress(mode, progress, stage);
    return createProjectionTransformSceneWithStages(
      phases.first,
      phases.second,
      mode,
      progress,
      phases.stage
    );
  }

  function createFirstTransform(point, firstProgress) {
    const angle = toDegreesToRadians(FIRST_FRAME.axisAngleDeg);
    const direction = { x: Math.cos(angle), y: Math.sin(angle), z: 0 };
    const normal = { x: -direction.y, y: direction.x, z: 0 };
    const origin = FIRST_FRAME.origin;
    const offset = subtract(point, origin);
    const along = dot(offset, direction);
    const across = dot(offset, normal);
    const vertical = { x: 0, y: 0, z: 1 };
    // The new projection lies on the opposite side of X1 from a. This makes
    // the V1 face visibly hinge to screen-right for the configured teaching case.
    const unfoldSign = across >= 0 ? -1 : 1;
    const unfoldedNormal = scale(normal, unfoldSign);
    const planeUp = mixVector(vertical, unfoldedNormal, firstProgress);
    const projection = add(
      origin,
      add(scale(direction, along), scale(planeUp, point.z))
    );
    const finalProjection = add(
      origin,
      add(scale(direction, along), scale(unfoldedNormal, point.z))
    );
    const retainedPoint = {
      x: finalProjection.x,
      y: finalProjection.y,
      z: 0
    };
    const horizontalProjection = {
      x: point.x,
      y: point.y,
      z: 0
    };
    const axis = createFrameAxis(origin, direction, FIRST_FRAME.axisHalfLength);
    const arcPoints = [];
    for (let index = 0; index <= 12; index += 1) {
      const ratio = index / 12;
      const directionAtRatio = normalize({
        x: vertical.x * Math.cos(ratio * Math.PI / 2)
          + unfoldedNormal.x * Math.sin(ratio * Math.PI / 2),
        y: vertical.y * Math.cos(ratio * Math.PI / 2)
          + unfoldedNormal.y * Math.sin(ratio * Math.PI / 2),
        z: vertical.z * Math.cos(ratio * Math.PI / 2)
          + unfoldedNormal.z * Math.sin(ratio * Math.PI / 2)
      });
      arcPoints.push(add(
        origin,
        add(scale(direction, along), scale(directionAtRatio, point.z))
      ));
    }
    const planeCenter = add(
      origin,
      scale(planeUp, FIRST_FRAME.planeHeight / 2)
    );
    const finalPlaneCenter = add(
      origin,
      scale(unfoldedNormal, FIRST_FRAME.planeHeight / 2)
    );
    return {
      origin,
      direction,
      normal,
      unfoldedNormal,
      rotationAngle: -unfoldSign * firstProgress * Math.PI / 2,
      along,
      across,
      planeUp,
      retainedAxis: axis,
      planeCorners: createPlaneCorners(
        planeCenter,
        direction,
        planeUp,
        FIRST_FRAME.planeHalfLength,
        FIRST_FRAME.planeHeight / 2
      ),
      planeCenter,
      finalPlaneCorners: createPlaneCorners(
        finalPlaneCenter,
        direction,
        unfoldedNormal,
        FIRST_FRAME.planeHalfLength,
        FIRST_FRAME.planeHeight / 2
      ),
      finalPlaneCenter,
      projection,
      finalProjection,
      retainedPoint,
      horizontalProjection,
      foot: add(origin, scale(direction, along)),
      arcPoints
    };
  }

  function createSecondTransform(first, point, secondProgress) {
    const vertical = { x: 0, y: 0, z: 1 };
    const progress = clamp(secondProgress, 0, 1);
    const direction = first.direction;
    const finalDirection = first.direction;
    const attachedPerpendicular = normalize(rotateVectorAroundAxis(
      first.normal,
      direction,
      first.rotationAngle
    ));
    const initialPlaneHeight = SECOND_FRAME.planeHeight;
    const planeHeight = initialPlaneHeight;
    // Reverse the second hinge rotation so a2 falls on the opposite side of
    // X2 from the retained a1 projection.
    const openAngle = -progress * Math.PI / 2;
    const perpendicular = normalize(rotateVectorAroundAxis(
      attachedPerpendicular,
      direction,
      openAngle
    ));
    const finalPerpendicular = normalize(rotateVectorAroundAxis(
      attachedPerpendicular,
      direction,
      -Math.PI / 2
    ));
    const finalOrigin = add(
      first.origin,
      scale(first.direction, SECOND_FRAME.alongOffset)
    );
    const origin = add(finalOrigin, scale(first.planeUp, planeHeight));
    const initialOrigin = origin;
    const projectionCoordinates = {
      along: first.along,
      across: first.across
    };
    const initialProjection = add(
      initialOrigin,
      add(
        scale(
          first.direction,
          projectionCoordinates.along - SECOND_FRAME.alongOffset
        ),
        scale(attachedPerpendicular, projectionCoordinates.across)
      )
    );
    const projection = add(
      origin,
      add(
        scale(
          direction,
          projectionCoordinates.along - SECOND_FRAME.alongOffset
        ),
        scale(perpendicular, projectionCoordinates.across)
      )
    );
    const finalProjection = add(
      origin,
      add(
        scale(
          first.direction,
          projectionCoordinates.along - SECOND_FRAME.alongOffset
        ),
        scale(finalPerpendicular, projectionCoordinates.across)
      )
    );
    const foot = add(
      origin,
      scale(
        direction,
        projectionCoordinates.along - SECOND_FRAME.alongOffset
      )
    );
    const finalFoot = add(
      origin,
      scale(finalDirection,
        projectionCoordinates.along - SECOND_FRAME.alongOffset)
    );
    const normal = normalize(cross(direction, perpendicular));
    const axis = createFrameAxis(origin, direction, SECOND_FRAME.axisHalfLength);
    const finalAxis = axis;
    const planeCenter = add(
      origin,
      scale(perpendicular, -SECOND_FRAME.planeHalfWidth)
    );
    const finalPlaneCenter = add(
      origin,
      scale(finalPerpendicular, -SECOND_FRAME.planeHalfWidth)
    );
    const arcPoints = [];
    for (let index = 0; index <= 12; index += 1) {
      const ratio = index / 12;
      const perpendicularAtRatio = rotateVectorAroundAxis(
        attachedPerpendicular,
        direction,
        openAngle * ratio
      );
      arcPoints.push(add(
        initialOrigin,
        add(
          scale(
            first.direction,
            projectionCoordinates.along - SECOND_FRAME.alongOffset
          ),
          scale(
            perpendicularAtRatio,
            projectionCoordinates.across
          )
        )
      ));
    }
    const retainedAlong = dot(
      subtract(first.retainedPoint, origin),
      first.direction
    );
    const planAxisX = first.finalProjection.x;
    const plan = {
      axisStart: {
        x: planAxisX - SECOND_FRAME.axisHalfLength,
        y: SECOND_FRAME.planAxisY
      },
      axisEnd: {
        x: planAxisX + SECOND_FRAME.axisHalfLength,
        y: SECOND_FRAME.planAxisY
      },
      retainedPoint: {
        x: first.finalProjection.x,
        y: first.finalProjection.y
      },
      projectionPoint: {
        x: planAxisX,
        y: SECOND_FRAME.planAxisY - first.across
      },
      foot: {
        x: planAxisX,
        y: SECOND_FRAME.planAxisY
      }
    };
    return {
      origin,
      finalOrigin,
      direction,
      finalDirection,
      perpendicular,
      attachedPerpendicular,
      normal,
      initialNormal: normalize(cross(direction, attachedPerpendicular)),
      planeHeight,
      openAngle,
      projectionCoordinates,
      initialProjection,
      retainedAlong,
      equalDistance: Math.abs(first.across),
      oldAcrossOnFirstAxis: first.across,
      retainedAxis: axis,
      axis,
      finalAxis,
      planeCenter,
      planeCorners: createPlaneCorners(
        planeCenter,
        direction,
        perpendicular,
        SECOND_FRAME.planeHalfLength,
        SECOND_FRAME.planeHalfWidth
      ),
      finalPlaneCenter,
      finalPlaneCorners: createPlaneCorners(
        finalPlaneCenter,
        finalDirection,
        finalPerpendicular,
        SECOND_FRAME.planeHalfLength,
        SECOND_FRAME.planeHalfWidth
      ),
      planeBasis: perpendicular,
      projection,
      finalProjection,
      foot,
      finalFoot,
      plan,
      arcPoints
    };
  }

  function createProjectionTransformScene(mode, progress, stage) {
    const phases = splitProgress(mode, progress, stage);
    return createProjectionTransformSceneWithStages(
      phases.first,
      phases.second,
      mode,
      phases.overall,
      phases.stage
    );
  }

  function getProgressPhaseText(mode, progress, stage) {
    const phases = splitProgress(mode, progress, stage);
    if (mode !== 'double') {
      return phases.first >= 1 ? 'V₁ 已展开，得到 a₁′' : 'V 面换成 V₁';
    }
    if (phases.stage === 'first') {
      return phases.first >= 1
        ? '第一次换面完成：V₁、H₂ 已一起旋转'
        : '第一次换面：V₁、H₂ 一起向右旋转';
    }
    if (phases.second < 1) return '第二次换面：H₂ 反向旋转展开';
    return '两次换面完成，得到 a₂';
  }

  module.exports = {
    EPSILON,
    DEFAULT_POINT,
    clamp,
    add,
    subtract,
    scale,
    dot,
    cross,
    length,
    normalize,
    splitProgress,
    getTransformProgressFromAngle,
    createProjectionTransformSceneFromAngle,
    createProjectionTransformScene,
    getProgressPhaseText
  };
})();
