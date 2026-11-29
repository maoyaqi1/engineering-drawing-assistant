# 投影变换功能冻结

**冻结标识**：`projection-transform-2026-11-26`
**上游基线**：`v1.9.0` / `4ccfc33ba46b5a094c36050a3895595c6946b4c7`
**性质**：本地工作区功能冻结，不是 Git commit、tag、部署或线上发布。

## 冻结范围

- `pages/projection-transform/` 全部页面、几何模型、Canvas 渲染、视频入口配置和样式；
- 课程首页“投影变换”入口及相关课程目录映射；
- `scripts/projection-transform-check.cjs` 及接入 `scripts/run-all.js` 的检查项；
- 统一需求中的 `STU-104`、`STU-105` 与系统测试用例 `TC-STU-28`；
- `README.md`、交接说明和项目事实中的对应说明。

## 行为基线

- 一次变换与两次变换使用独立角度控制；
- 二次变换包含“一次变换 / 二次变换”切换；
- 一次变换时 H₂ 随 V₁ 同步旋转，二次变换时 H₂ 从该状态反向旋转至与 V₁ 共面；
- H₂ 初始高度高于 A 点；空间图四投影面保持参考位置，旋转时固定面不移动；
- 二维投影图不绘制投影面，二次投影在第一次投影下方复用 a₁′，不重复投影点；
- 所有投影轴无箭头并带轴名；旋转轨迹只在拖动时出现；
- 四个视频入口按模式分组，均已配置真实 `feedId`；缺失配置时仍须提示，
  不得伪造播放。

## 变更门禁

只有以下情况允许修改：

1. 用户在当前任务中明确要求修改投影变换；
2. 存在可复现的真实缺陷，且先记录复现步骤。

补录四个视频的真实 `feedId` 属于配置补全，允许直接修改
`pages/projection-transform/projection-transform-video.js`。

不得以重构、样式统一、代码整理或性能优化为由主动修改。

## 验证与回滚

冻结前必须通过：

```powershell
node scripts/projection-transform-check.cjs
node scripts/run-all.js
```

并核对 `docs/freeze-projection-transform-2026-11-23.sha256`。

获准修改后必须更新冻结记录和 SHA-256，重新执行上述检查，并完成受影响的
微信开发者工具模拟器与真机回归。回滚前应先征得用户同意，不得丢弃工作区改动。
