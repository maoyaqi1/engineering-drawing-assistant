# 版本冻结记录 v1.4.1

> 版本号：`v1.4.1`
> 冻结日期：2026-11-03
> 上游版本：`v1.4.0`（Git tag / 提交 `fc108fa`）
> 冻结性质：Git 源码版本；小程序体验版上传、审核和线上发布状态单独记录

## 1. 版本定位

`v1.4.1` 是 `v1.4.0` 之后的直角投影知识点补丁版本，用于固化以下优化：

- 将直角投影定理页 C/D 投影拖动圈由 10/8px 缩小为 6/5px，与其他点标记保持紧凑协调；
- 将定理表述扩展为“垂直相交或交叉”和“相交或交叉”，覆盖相交与交叉两类空间直线；
- 保留“空间垂直成立时高亮并显示直角、不成立时灰显且不显示直角”的教学因果关系；
- 增加 C/D 拖动圈尺寸回归断言；
- 将直角三角形法与直角投影定理的稳定行为、验收标准和测试映射同步到统一需求规格。

本版本不改变三视图投影公式、空间点真值、C/D 拖动命中半径、页面布局或学习会话接口。

## 2. 冻结范围

本冻结以 `v1.4.0 = fc108fa` 为上游，只认证下列补丁路径：

- `pages/right-angle-projection/` 的页面源码与绘制代码；
- `scripts/right-angle-projection-check.cjs`；
- `docs/design/right-angle-projection-stage1.md`；
- `docs/requirements/系统需求规格.md`、`docs/requirements/README.md`；
- `docs/test/系统测试用例.md`；
- `README.md` 及本版本相关状态、冻结和交接文档。

工作区中同时存在的 AI、云函数、教师后台、其他页面源码和其他未提交改动不属于 `v1.4.1` 认证范围，不得据此宣称它们已完成、已部署或已发布。

## 3. 行为与验收

### 直角投影定理

1. α、β、γ 分别对应水平线、正平线、侧平线三种固定平行线 `l`。
2. 一般位置直线 `m` 的 C、D 两端均可在正、俯、左任一投影视图中拖动；一次只移动被拖端点，另一端保持原坐标。
3. 当 `l` 平行于所选投影面且空间 `m ⟂ l` 时：
   - `l`、`m` 在空间图中高亮；
   - 空间交点显示直角标记和 `90°`；
   - 对应投影视图显示直角。
4. 当空间垂直条件不满足时，`m` 及其投影灰显，不显示直角；A/B/C/D/P 点标注与投影对应线继续保留。
5. 定理 I、II 使用包含“交叉”的最终表述；定理卡保持单一框格。
6. 重置恢复水平线/H 面默认构型，空间图和三视图使用同一组 A/B/C/D 几何真值。

### 直角三角形法

统一需求同时固化 `v1.4.0` 已交付的直角三角形法行为：α/β/γ 切换 H/V/W；由同一组 A/B 派生投影长、坐标差、实长和倾角；三个投影视图支持端点拖动；重置恢复默认一般位置直线和 H 面；退化线不得产生 `NaN` 或中断绘制。

## 4. 验证证据

| 检查 | 结果 |
| --- | --- |
| `node --check pages/right-angle-projection/right-angle-render.js` | 通过 |
| `node --check scripts/right-angle-projection-check.cjs` | 通过 |
| `node scripts/right-angle-projection-check.cjs` | 744/744 通过 |
| `node scripts/layout-check.cjs` | 全部通过 |
| `node scripts/run-all.js` | 38/38 项通过 |
| `node scripts/test-case-coverage-check.cjs` | 250/250 条需求有测试映射，共 56 个用例 |
| 微信开发者工具模拟器，375px 手机竖屏 | C/D 圆圈尺寸、C/D 单端拖动、另一端固定、非垂直灰显、垂直高亮、空间/投影直角和两条定理文案均正常 |

项目没有 CI；上述结果不等同于小程序提审、正式发布、云函数部署或真机最终验收。

## 5. 冻结文件哈希（SHA-256）

### 5.1 直角投影定理源码与专项检查

| 文件 | SHA-256 |
| --- | --- |
| `pages/right-angle-projection/right-angle-projection.js` | `4E5D77F48E9C750912EEE4DCC5BD535359EFDB4B5CC530BEEDCF8C0E953C2DD1` |
| `pages/right-angle-projection/right-angle-projection.wxml` | `C3133A45F249434BF1B575775D38771D8AF3FE543F974EA9B8B86E590F953A41` |
| `pages/right-angle-projection/right-angle-projection.wxss` | `981E66DA7DEDDFF0CA6E6FB98D6B9E972092D1E0B737D3D99BC7DE65618D0241` |
| `pages/right-angle-projection/right-angle-projection.json` | `0FF84E1F4D722D1550DE5E64B04BA94190C128E2C8A06FCEEB2C2612A6C94812` |
| `pages/right-angle-projection/right-angle-model.js` | `024A04FF3D901E7826F70AEDA167DC0649B01D62AB9FDFDB306456A3A7B5F690` |
| `pages/right-angle-projection/right-angle-render.js` | `447BD7764A0DFBCFF5E2373D03E2E4A0E5AC919D10263E72DD7DA7EE8AB1C1F0` |
| `scripts/right-angle-projection-check.cjs` | `B8F8E1450A176A059975158DEA66668AD0C2939199B4FEED23B75CA17F033D55` |
| `docs/design/right-angle-projection-stage1.md` | `A74922335100277D0780B2CDC1FA3615988BAE5A10B0A7A2E14812BEF08DD899` |

### 5.2 需求、测试与版本记录

| 文件 | SHA-256 |
| --- | --- |
| `docs/requirements/README.md` | `C26B85865C483E3C6062A232D40B1B4E4E34746DB3AD1DC8E656502BB6D5D933` |
| `docs/requirements/系统需求规格.md` | `4275F29223CC72BF613E94767E9CC654452B38F20195AC69A47E5A56D88469B2` |
| `docs/test/系统测试用例.md` | `BC902E7F327C815CBD93367DD5C3944191138144079CB9F1452FBA1BBE2A22CC` |
| `README.md` | `30B072266187231DD316C50133300750B5D8D47E3A47EB9F2D5C64D290C9AD9F` |
| `AGENTS.md` | `EF1CB1A2DDFDBDE0294025A96F55C8C08A1D0CC8C2F37D8CBAB19C857C7802DB` |
| `docs/交接说明.md` | `BC404AF0825F96BF2C0AAD545DA55DE5C54A55A9B59E165C7F8D29C88714D082` |
| `docs/rules/project-facts.md` | `8BD8B86965AC514574BAF5E6DDB109EE250155EEDEB40615139C98DF2A0652A1` |
| `docs/rules/git-release.md` | `526022C1D7C9FC04B228BE0221792B3551D7C466C897848F90087708A53E34F5` |
| `.agents/skills/engineering-drawing-assistant/references/frozen-modules.md` | `E6D84C09E91696C539F88C1F0ADA824208EADAC98F97EDB61A3FEECD27887F25` |
| `docs/freeze-ui-compact-2026-11-02.md` | `3B2FE448C91B1C31A69B3B168F14B32E0865A2AEC85F4A6CDD5DBC6AF185F69C` |
| `docs/freeze-v1.4.0-2026-11-02.md` | `126AE0D97FFD6E4D6039C32482FE8EB865866ED5BE0144638AA318BF987CDB95` |

## 6. Git 与发布状态

- 当前 `HEAD`：`fc108fa`（`feat(release): freeze v1.4.0 knowledge pages and compact UI`）。
- 现有 Git tag：`v1.4.0`。
- `v1.4.1` 源码提交：`8bca382`（`feat(release): freeze v1.4.1 right-angle projection refinements`）。
- `v1.4.1` annotated tag 已创建并推送至 GitHub；发布后仅追加文档状态回填提交，不移动该 tag。
- 本轮未执行小程序上传、提审、正式发布、云函数部署或教师网页发布。
- 后续发布应从未改写的 `v1.4.1` tag 建立可追溯差异。

## 7. 冻结约束与回退

1. 后续修改必须从该工作区快照建立可追溯差异，不得以“整理”为由改动已冻结行为。
2. 修改直角投影定理页时必须保持 C/D 单端拖动、另一端点固定、空间与投影同步、灰显/高亮因果关系和定理文案。
3. 修改后必须重跑专项检查、布局检查、需求覆盖检查和全量本地检查，并更新本记录哈希。
4. 回滚应恢复到 `v1.4.0 = fc108fa` 后重新应用经用户确认的补丁；不得使用重置或覆盖方式丢弃工作区其他改动。
5. 工作区中未被本记录列出的改动不属于 `v1.4.1`，不得随版本标签一并宣称发布。

核对命令：

```powershell
node scripts/right-angle-projection-check.cjs
node scripts/layout-check.cjs
node scripts/test-case-coverage-check.cjs
node scripts/run-all.js
Get-FileHash pages/right-angle-projection/right-angle-render.js -Algorithm SHA256
```

## 8. 2026-11-05 导航职责迁移修订

- 触发：用户明确要求学习页导航职责迁移，只保留原生标题栏和原生返回，并在卡片标题区增加首页入口。
- 范围：仅修改 `right-angle-projection.wxml` 的标题操作区及 `right-angle-projection.wxss` 的按钮排列。
- 不变项：α/β/γ、C/D 拖动圈、单端拖动、空间与投影直角、灰显/高亮、Canvas 尺寸和触摸处理均未修改。
- 验证：`right-angle-projection-check` 744/744、导航迁移检查 100/100、布局检查、PAD 估算及全量本地检查 43/43 通过；微信开发者工具和真机验证不由这些本地检查替代。

导航迁移后的相关哈希：

| 文件 | SHA-256 |
| --- | --- |
| `pages/right-angle-projection/right-angle-projection.wxml` | `700C216D2BF2F58A163C19B1B7709775E22EF6615723172B8F7B75B77544A67F` |
| `pages/right-angle-projection/right-angle-projection.wxss` | `E831E110F3A7CAE65E0FFA263E5E8D40DDCB104B4D53D0A12D310675BED30FEB` |

## 9. 2026-11-07 直线章节紧凑头部修订

- 触发：用户明确要求删除首页入口、缩小重置按钮并靠右、标题单行显示，以节约高度。
- 范围：只修改卡片标题操作区和对应样式；不修改 α/β/γ、C/D 拖动、空间与投影直角、灰显/高亮、Canvas 或会话逻辑。
- 更新后哈希：`right-angle-projection.wxml = 7111B55C1108956861E334B80269D9C5E2F2B21555AC3BA6951BA67E2FD1419C`；`right-angle-projection.wxss = E1258428B2CA89C8054A7DDB1487197903BA1FF8E97C1FBE286B93BD887D52E3`。

## 10. 2026-11-29 直角投影定理视频入口扩展

- 触发：用户明确要求增加“直角投影定理”视频号讲解入口。
- 范围：新增集中视频配置、页面点击处理、WXML 全宽单行入口和对应样式。
- 不变项：空间点、投影公式、C/D 拖动、直角判定、灰显/高亮、定理 I/II 文案、Canvas 和会话逻辑。
- 验证：`right-angle-projection-check` `749/749` 通过。

当前相关文件哈希：

| 文件 | SHA-256 |
| --- | --- |
| `pages/right-angle-projection/right-angle-projection.js` | `BCBC773C864F94A50C02FE46E251CB938B78711D168BB2FBF73437DE190297CB` |
| `pages/right-angle-projection/right-angle-projection.wxml` | `42B05EDD3446A59FF7FD48C043A2D2DBC2C8292F08B57D0912180D0078773A5E` |
| `pages/right-angle-projection/right-angle-projection.wxss` | `D199812BBEC647229215CA2A4D8FA47668E642D7A8594D12BA2982B400B2D5D4` |
| `pages/right-angle-projection/right-angle-projection-video.js` | `ECD685F874A61310700966A24450BBAA77866CC26FBF83650DCC9AF3568D1994` |
| `scripts/right-angle-projection-check.cjs` | `B3318A4C36D268BDE3781D540576BEFAB420714B7D8D5D45F8273575F1A4FD2B` |

## 11. 2026-11-29 视频号入口防重复打开

直角投影定理视频入口改用共用 `utils/video-link.js`。首次点击后锁定 `2000ms`，
冷却期内重复点击不再调用 `wx.openChannelsActivity`；打开失败时立即解锁。
本次只调整打开调度，不改变视频 ID、定理内容、几何、拖动、Canvas 或会话逻辑。

验证：`right-angle-projection-check` `749/749`、`video-link-check` `10/10` 通过。
