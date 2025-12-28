import { AuthManager } from './src/auth.js';
import { XHSPublisher } from './src/publisher.js';
import { Article, config } from './src/config.js';
import fs from 'fs/promises';
import path from 'path';

/**
 * 小红书自动发布系统 - 主程序
 */
class XHSAutoPublisher {
  constructor() {
    this.authManager = new AuthManager();
  }

  /**
   * 初始化
   */
  async init() {
    console.log('');
    console.log('╔══════════════════════════════════════╗');
    console.log('║        小红书自动发布系统             ║');
    console.log('╚══════════════════════════════════════╝');
    console.log('');

    // 创建必要的目录
    await this.ensureDirectories();

    // 获取有效的浏览器会话
    const session = await this.authManager.getValidSession();

    if (!session) {
      console.log('请先运行 `node src/login.js` 进行登录');
      process.exit(1);
    }

    this.browser = session.browser;
    this.page = session.page;

    return session;
  }

  /**
   * 确保必要的目录存在
   */
  async ensureDirectories() {
    const dirs = [
      config.dataDir,
      config.screenshotDir,
      './articles',
      './images'
    ];

    for (const dir of dirs) {
      try {
        await fs.mkdir(dir, { recursive: true });
      } catch (error) {
        // 忽略已存在的目录
      }
    }
  }

  /**
   * 从JSON文件加载文章
   */
  async loadArticleFromJson(jsonPath) {
    try {
      const content = await fs.readFile(jsonPath, 'utf-8');
      const data = JSON.parse(content);

      return new Article({
        title: data.title,
        content: data.content,
        images: data.images || [],
        topics: data.topics || []
      });
    } catch (error) {
      console.error('加载文章失败:', error);
      throw error;
    }
  }

  /**
   * 发布单篇文章
   */
  async publishArticle(articleData) {
    const publisher = new XHSPublisher(this.page);

    try {
      console.log('-------------------');
      console.log('开始发布文章...');
      console.log('标题:', articleData.title);
      console.log('-------------------');

      const result = await publisher.publishArticle(articleData);

      if (result.success) {
        console.log('✓ 发布成功!');
      } else {
        console.log('✗ 发布失败:', result.message);
      }

      return result;
    } catch (error) {
      console.error('发布过程出错:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 批量发布文章
   */
  async publishBatch(articlesData) {
    const results = [];

    for (let i = 0; i < articlesData.length; i++) {
      console.log(`\n[第 ${i + 1}/${articlesData.length} 篇]`);

      const result = await this.publishArticle(articlesData[i]);
      results.push(result);

      // 如果不是最后一篇，等待一段时间再发布下一篇
      if (i < articlesData.length - 1) {
        console.log('\n等待 30 秒后发布下一篇...');
        await new Promise(resolve => setTimeout(resolve, 30000));
      }
    }

    return results;
  }

  /**
   * 关闭浏览器
   */
  async close() {
    if (this.browser) {
      await this.browser.close();
      console.log('\n浏览器已关闭');
    }
  }
}

/**
 * 命令行入口
 */
async function main() {
  const app = new XHSAutoPublisher();

  try {
    // 初始化
    await app.init();

    // 从命令行参数获取文章路径
    const args = process.argv.slice(2);

    if (args.length === 0) {
      console.log('用法:');
      console.log('  node index.js <文章JSON文件路径>');
      console.log('');
      console.log('示例:');
      console.log('  node index.js ./articles/example.json');
      console.log('');
      await app.close();
      process.exit(1);
    }

    const articlePath = args[0];

    // 加载文章
    const article = await app.loadArticleFromJson(articlePath);

    // 发布文章
    await app.publishArticle(article);

  } catch (error) {
    console.error('程序出错:', error);
    process.exit(1);
  } finally {
    await app.close();
  }
}

// 运行主程序
main().catch(console.error);
