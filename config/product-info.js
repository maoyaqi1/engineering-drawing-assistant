// 产品级静态信息集中配置。
//
// 当前版本以 README 和 v2.0.2 冻结记录为准。发布新版本时只修改本文件，
// 并同步更新版本记录；联系渠道未确认时保持空值，页面不会生成可点击入口。
const productInfo = {
  name: '工程制图学习助手',
  version: 'v2.0.2',
  subtitle: '让空间可观察、可操作、可验证。',
  positioning: '交互式工程制图学习工具',
  introduction: '工程制图学习助手是一款以课程结构组织的交互式工程制图学习工具。它将画法几何和工程制图的核心知识转化为可以观察、操作和验证的数字化学习对象，帮助学生理解投影原理、建立空间思维、掌握工程图样的表达方法。',
  problems: [
    {
      key: 'spatial',
      mark: '空',
      title: '空间思维不直观',
      description: '通过动态展示和交互操作，让抽象的空间关系变得直观。'
    },
    {
      key: 'understanding',
      mark: '理',
      title: '知识理解不深入',
      description: '通过自主操作、观察变化和比较结果，帮助学生理解几何原理。'
    },
    {
      key: 'verification',
      mark: '验',
      title: '学习过程缺少验证',
      description: '通过操作结果和投影关系，帮助学生检查自己的理解。'
    }
  ],
  features: [
    '课程化学习导航：以七章课程目录组织知识点、搜索和页面入口。',
    '空间与投影基础：点、直线、平面的空间操作、第一角三视图、投影体系展开和点的投影变换。',
    '位置关系与作图方法：平行、垂直、相交，以及直角三角形法、直角投影定理和最大斜度线等分步演示与视频讲解。',
    '立体投影与截交：平面和曲面立体的投影、平面切割以及平面与立体相交。',
    '学习与教学管理：学习问卷、学习行为记录，以及教师名册、班级和学情管理。'
  ],
  versionHighlights: [
    '产品界面以七章课程结构为主线完成整体重构，知识点、搜索和操作入口统一到课程导航。',
    '新增点的投影变换互动页，支持一次换面、两次换面和投影面展开过程。',
    '补充直角三角形法、直角投影定理、平行、垂直、相交、最大斜度线和投影变换等视频号讲解。'
  ],
  contactChannels: [
    {
      key: 'teaching-feedback',
      title: '教师问题反馈',
      description: '欢迎工程制图教师参与产品共创，根据您的教学经验共同优化产品。如果愿意参与，可加入QQ群，入群请实名。',
      value: 'QQ群：582350202'
    },
    {
      key: 'team-email',
      title: '团队邮箱',
      description: '所有学生和教师均可通过此邮箱反馈问题、提供改进建议。',
      value: 'maoyq@ahjzu.edu.cn'
    },
    {
      key: 'official-account',
      title: '产品动态公众号',
      description: '关注“流金岁月”，查看产品发布与更新信息。',
      action: 'official-account',
      directId: 'gh_00107ceb1e4b',
      value: '流金岁月'
    }
  ]
};

function deepFreeze(value) {
  if (Array.isArray(value)) {
    value.forEach(deepFreeze);
    return Object.freeze(value);
  }
  if (value && typeof value === 'object') {
    Object.keys(value).forEach((key) => deepFreeze(value[key]));
    return Object.freeze(value);
  }
  return value;
}

module.exports = deepFreeze(productInfo);
