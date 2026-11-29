// 视频号入口共用打开逻辑。
// openChannelsActivity 尚在拉起视频号时，重复点击会被系统排队；短时冷却可避免连续播放。

const VIDEO_OPEN_COOLDOWN_MS = 2000;

function openVideoChannel(owner, video) {
  if (!video) return false;
  const now = Date.now();
  if ((owner._videoOpenLockedUntil || 0) > now) return false;
  if (!video.finderUserName || !video.feedId) {
    wx.showToast({ title: '视频号内容待配置', icon: 'none' });
    return false;
  }
  if (typeof wx.openChannelsActivity !== 'function') {
    wx.showToast({ title: '当前微信版本不支持视频号', icon: 'none' });
    return false;
  }

  owner._videoOpenLockedUntil = now + VIDEO_OPEN_COOLDOWN_MS;
  try {
    wx.openChannelsActivity({
      finderUserName: video.finderUserName,
      feedId: video.feedId,
      fail: () => {
        owner._videoOpenLockedUntil = 0;
        wx.showToast({ title: '视频打开失败，请稍后重试', icon: 'none' });
      }
    });
    return true;
  } catch (error) {
    owner._videoOpenLockedUntil = 0;
    wx.showToast({ title: '视频打开失败，请稍后重试', icon: 'none' });
    return false;
  }
}

module.exports = {
  VIDEO_OPEN_COOLDOWN_MS,
  openVideoChannel
};
