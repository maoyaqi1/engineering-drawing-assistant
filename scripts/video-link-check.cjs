#!/usr/bin/env node
// 视频号入口防重复打开检查。

const assert = require('node:assert/strict');
const {
  VIDEO_OPEN_COOLDOWN_MS,
  openVideoChannel
} = require('../utils/video-link.js');

let checks = 0;

function check(condition, message) {
  checks += 1;
  assert.ok(condition, message);
}

function main() {
  const calls = [];
  const toasts = [];
  const previousWx = global.wx;
  global.wx = {
    openChannelsActivity(options) {
      calls.push(options);
    },
    showToast(options) {
      toasts.push(options.title);
    }
  };
  try {
    const owner = {};
    const video = {
      finderUserName: 'finder',
      feedId: 'feed-1'
    };
    check(VIDEO_OPEN_COOLDOWN_MS >= 1000,
      '视频打开冷却时间足以覆盖系统拉起等待');
    check(openVideoChannel(owner, video), '首次点击发起视频打开');
    check(calls.length === 1 && calls[0].feedId === 'feed-1',
      '首次点击传入正确视频内容');
    check(!openVideoChannel(owner, video), '冷却期内重复点击被忽略');
    check(calls.length === 1, '重复点击不会堆积多次播放');

    owner._videoOpenLockedUntil = 0;
    check(openVideoChannel(owner, {
      finderUserName: 'finder',
      feedId: 'feed-2'
    }), '冷却结束后允许打开另一条视频');
    check(calls.length === 2 && calls[1].feedId === 'feed-2',
      '冷却结束后不会阻塞后续视频');

    calls[1].fail();
    check(owner._videoOpenLockedUntil === 0
      && toasts.includes('视频打开失败，请稍后重试'),
    '打开失败后立即解除锁并提示重试');

    owner._videoOpenLockedUntil = 0;
    check(!openVideoChannel({}, {
      finderUserName: '',
      feedId: ''
    }), '未配置视频不会发起播放');
    check(toasts.includes('视频号内容待配置'),
      '未配置视频给出明确提示');
  } finally {
    if (previousWx === undefined) delete global.wx;
    else global.wx = previousWx;
  }

  console.log(`video-link-check: ${checks}/${checks} 通过`);
}

try {
  main();
} catch (error) {
  console.error('video-link-check: FAIL');
  console.error(error && error.stack || error);
  process.exitCode = 1;
}
