// 动手探索 · 实践探索与验证能力介绍页。
//
// 页面只展示静态育人内容，不创建学习会话，也不写入学习记录。
const abilityPages = require('../../config/ability-pages.js');

Page({
  data: {
    pageContent: abilityPages.exploring,
    themeClass: abilityPages.exploring.themeClass
  }
});
