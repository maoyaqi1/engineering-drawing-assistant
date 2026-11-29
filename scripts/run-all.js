#!/usr/bin/env node
// 一键运行本仓库全部「只读」开发者检查（不修改任何源文件）。
//
// 运行：node scripts/run-all.js          （失败时打印该步完整输出）
//       node scripts/run-all.js --full   打印每一步的完整输出
//
// 定位：开发者本机工具，不是 CI，也不是自动化测试框架（AGENTS.md C11）。
//       它替代不了真机/模拟器回归，也替代不了云函数部署后的验证（未部署不算验证）。
//
// 注意：scripts/ 下有两个「生成器」（wxss-wide.cjs / wxss-wide-all.cjs 的历史版本）会改写源文件，
//       故意没有放进本仓库，避免被误当作检查脚本运行。

const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const STUB_ROOT = path.join(__dirname, 'offline', 'stub');
const showFull = process.argv.includes('--full');

const STEPS = [
  { name: '几何真值回归', script: 'scripts/geometry-test.js' },
  { name: '直角三角形法检查', script: 'scripts/triangle-method-check.cjs' },
  { name: '直角投影定理检查', script: 'scripts/right-angle-projection-check.cjs' },
  { name: '平面的表示方法检查', script: 'scripts/plane-representation-check.cjs' },
  { name: '最大斜度线检查', script: 'scripts/maximum-slope-line-check.cjs' },
  { name: '投影法基础检查', script: 'scripts/projection-method-check.cjs' },
  { name: '正投影检查', script: 'scripts/orthographic-projection-check.cjs' },
  { name: '点的投影变换检查', script: 'scripts/projection-transform-check.cjs' },
  { name: '视频号防重复打开检查', script: 'scripts/video-link-check.cjs' },
  { name: '两直线位置关系检查', script: 'scripts/two-line-position-check.cjs' },
  { name: '基本立体拆分检查', script: 'scripts/solid-projection-split-check.cjs' },
  { name: '平面与立体相交拆分检查', script: 'scripts/section-solid-split-check.cjs' },
  { name: '线面、面面平行检查', script: 'scripts/parallel-relations-check.cjs' },
  { name: '线面、面面垂直检查', script: 'scripts/perpendicular-relations-check.cjs' },
  { name: '线面、面面相交概览检查', script: 'scripts/intersection-relations-check.cjs' },
  { name: '面面相交求交线检查', script: 'scripts/plane-plane-relation-check.cjs' },
  { name: '直线与平面求交点检查', script: 'scripts/line-plane-relation-check.cjs' },
  { name: '截交三视图等价性守护', script: 'scripts/section-projection-check.cjs' },
  { name: '静态接线检查', script: 'scripts/integrity-check.js' },
  { name: '整体静态检查', script: 'scripts/full-check.cjs' },
  { name: '课程首页骨架检查', script: 'scripts/home-course-check.cjs' },
  { name: '产品介绍与能力页检查', script: 'scripts/info-pages-check.cjs' },
  { name: '版本更新提醒检查', script: 'scripts/update-reminder-check.cjs' },
  { name: 'index 五模式深链检查', script: 'scripts/index-mode-route-check.cjs' },
  { name: '学习页导航迁移检查', script: 'scripts/navigation-migration-check.cjs' },
  { name: '阶段 4 路由与管理检查', script: 'scripts/stage4-route-check.cjs' },
  { name: '问卷邀请状态检查', script: 'scripts/survey-invite-check.cjs' },
  { name: '学习页会话生命周期检查', script: 'scripts/page-session-lifecycle-check.cjs' },
  { name: '首页布局校验', script: 'scripts/layout-check.cjs' },
  { name: '宽屏一屏放下估算', script: 'scripts/pad-fit-check.cjs' },
  { name: '手机端折行估算（仅报告）', script: 'scripts/phone-fit-check.cjs', informational: true },
  { name: '网页版模块加载检查', script: 'scripts/web-loader-check.cjs' },
  { name: 'AI 教师页面结构检查', script: 'scripts/ai-page-check.cjs' },
  { name: '教师驾驶舱失败态检查', script: 'scripts/teacher-dashboard-check.cjs' },
  { name: '需求—测试用例覆盖检查', script: 'scripts/test-case-coverage-check.cjs' },
  { name: '转发能力自测', script: 'scripts/share-selfcheck.cjs' },
  { name: '尺规移除自测', script: 'scripts/ruler-removal-selfcheck.cjs' },
  { name: 'AI 教师知识点路由检查', script: 'scripts/ai-knowledge-routing-check.cjs' }
];

fs.readdirSync(path.join(__dirname, 'offline'))
  .filter((file) => /^run.*\.cjs$/.test(file))
  .sort()
  .forEach((file) => {
    const label = file === 'run.cjs' ? 'class.*' : file.replace(/^run-/, '').replace(/\.cjs$/, '');
    STEPS.push({ name: '离线云函数自测 · ' + label, script: 'scripts/offline/' + file });
  });

function lastMeaningfulLine(output) {
  const lines = String(output || '').split('\n').map((line) => line.trim()).filter(Boolean);
  if (!lines.length) return '';
  return lines[lines.length - 1];
}

function pad(text, width) {
  const visible = text.replace(/[\u4e00-\u9fa5]/g, '  ');
  return text + ' '.repeat(Math.max(0, width - visible.length));
}

const results = [];
STEPS.forEach((step, index) => {
  const absolute = path.join(ROOT, step.script);
  if (!fs.existsSync(absolute)) {
    results.push({ ...step, ok: false, code: 127, detail: '脚本不存在：' + step.script, output: '' });
    return;
  }
  const run = spawnSync(process.execPath, [absolute], {
    cwd: ROOT,
    encoding: 'utf8',
    env: Object.assign({}, process.env, { NODE_PATH: STUB_ROOT })
  });
  const output = (run.stdout || '') + (run.stderr || '');
  const ok = step.informational ? true : run.status === 0;
  results.push({
    ...step,
    ok,
    code: run.status === null ? -1 : run.status,
    detail: lastMeaningfulLine(output),
    output,
    index: index + 1
  });
});

console.log('工程制图学习助手 · 只读检查汇总（' + STEPS.length + ' 项）\n');
results.forEach((result) => {
  const status = result.ok ? 'PASS' : 'FAIL';
  console.log(status + '  ' + pad(result.name, 34) + (result.detail || ''));
  if (showFull || !result.ok) {
    String(result.output || '').split('\n').forEach((line) => {
      if (line.trim()) console.log('        ' + line.trim());
    });
  }
});

const failed = results.filter((result) => !result.ok);
console.log('\n合计 ' + results.length + ' 项，通过 ' + (results.length - failed.length) + '，失败 ' + failed.length);
if (failed.length) {
  console.log('失败项：' + failed.map((item) => item.name).join('、'));
}
process.exitCode = failed.length ? 1 : 0;
