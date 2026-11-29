# 版本冻结与正式发布记录 v2.0.2

> 版本号：`v2.0.2`
> 冻结日期：2026-11-30
> Git 上游：`v2.0.1`
> 发布定位：正式发布补丁

## 1. 修复问题

微信开发者工具在投影变换页面报告：

```text
[pages/projection-transform/projection-transform] Some selectors are not allowed
in component wxss, including tag name selectors, ID selectors, and attribute
selectors. (./pages/projection-transform/projection-transform.wxss:173:17)
```

问题选择器为 `.card-heading > view:first-child`。微信小程序组件 WXSS 不支持在
该位置使用标签选择器与伪类组合，规则可能被忽略。

## 2. 修复内容

- 在 `projection-transform.wxml` 中给卡片标题内部容器增加
  `card-heading-copy` 类名；
- 将 `.card-heading > view:first-child` 替换为 `.card-heading-copy`；
- 在 `scripts/projection-transform-check.cjs` 中增加类选择器回归断言；
- 不改变投影变换几何模型、Canvas 绘制、按钮、滑杆、视频入口或学习会话。

## 3. 验证

| 检查 | 结果 |
| --- | --- |
| `node scripts/projection-transform-check.cjs` | `106/106` 通过 |
| `node scripts/run-all.js` | `60/60` 通过 |
| `git diff --check` | 通过 |
| 微信开发者工具投影变换页 | 待上传后复核 |

## 4. 发布边界

- 发布后应确认控制台不再出现 `projection-transform.wxss` 非法选择器警告；
- 微信工具自身的资源预加载提示不属于项目告警；
- 微信体验版上传、审核和正式发布由用户执行；
- 现有 `v2.0.0`、`v2.0.1` tag 与冻结记录保持不变。
