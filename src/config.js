// 小红书自动发布系统配置
export const config = {
  // 小红书创作平台URL
  urls: {
    login: 'https://creator.xiaohongshu.com/login',
    publish: 'https://creator.xiaohongshu.com/publish/publish',
    home: 'https://creator.xiaohongshu.com'
  },

  // Cookie存储路径
  cookiePath: './data/cookies.json',

  // 数据目录
  dataDir: './data',

  // 截图目录
  screenshotDir: './screenshots',

  // 浏览器配置
  browser: {
    headless: false, // 登录时需要显示浏览器
    slowMo: 50, // 操作延迟，更人性化
    defaultViewport: {
      width: 1280,
      height: 800
    }
  },

  // 等待时间配置（毫秒）
  waitTime: {
    navigation: 30000,
    element: 10000,
    upload: 5000,
    publish: 3000
  }
};

// 文章数据结构
export class Article {
  constructor({ title, content, images = [], topics = [] }) {
    this.title = title;
    this.content = content;
    this.images = images; // 图片路径数组
    this.topics = topics; // 话题标签数组
  }
}
