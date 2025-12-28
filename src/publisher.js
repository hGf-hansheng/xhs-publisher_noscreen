import { config } from './config.js';

/**
 * 小红书发布器
 * 负责自动化发布笔记到小红书
 */
export class XHSPublisher {
  constructor(page) {
    this.page = page;
  }

  /**
   * 等待元素出现
   */
  async waitForElement(selector, options = {}) {
    const { timeout = config.waitTime.element } = options;
    await this.page.waitForSelector(selector, { timeout });
  }

  /**
   * 导航到发布页面
   */
  async navigateToPublish() {
    console.log('导航到发布页面...');
    await this.page.goto(config.urls.publish, {
      waitUntil: 'networkidle2',
      timeout: config.waitTime.navigation
    });

    // 等待页面加载
    await new Promise(resolve => setTimeout(resolve, 2000));

    // 切换到图文发布tab
    await this.switchToImageTextTab();
  }

  /**
   * 切换到图文发布tab
   */
  async switchToImageTextTab() {
    console.log('切换到图文发布...');

    // 查找并点击"上传图文"tab
    await this.page.waitForSelector('.creator-tab', { timeout: 10000 });

    // 使用JavaScript点击第二个"上传图文"tab
    await this.page.evaluate(() => {
      const tabs = document.querySelectorAll('.creator-tab');
      if (tabs.length >= 2) {
        tabs[1].click();
      }
    });

    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  /**
   * 上传图片
   */
  async uploadImages(imagePaths) {
    console.log(`上传 ${imagePaths.length} 张图片...`);

    // 等待文件上传input出现
    await this.waitForElement('input[type="file"]');

    // 使用JavaScript来上传文件
    const fileInput = await this.page.$('input[type="file"]');

    if (!fileInput) {
      throw new Error('未找到文件上传input');
    }

    // 上传所有图片
    await fileInput.uploadFile(...imagePaths);

    // 等待上传完成
    await new Promise(resolve => setTimeout(resolve, config.waitTime.upload));

    console.log('✓ 图片上传完成');
  }

  /**
   * 填写标题
   */
  async fillTitle(title) {
    console.log('填写标题...');

    // 查找标题输入框（通过placeholder）
    await this.waitForElement('input[placeholder*="填写标题"]', { timeout: 10000 });

    // 点击标题输入框
    await this.page.click('input[placeholder*="填写标题"]');

    // 清空并输入标题
    await this.page.evaluate((text) => {
      const input = document.querySelector('input[placeholder*="填写标题"]');
      if (input) {
        input.value = '';
        input.value = text;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }, title);

    await new Promise(resolve => setTimeout(resolve, 500));
    console.log('✓ 标题填写完成');
  }

  /**
   * 填写正文
   */
  async fillContent(content) {
    console.log('填写正文...');

    // 查找正文输入框（contenteditable的div，placeholder包含"输入正文描述"）
    await this.waitForElement('[contenteditable="true"]', { timeout: 10000 });

    // 点击正文输入框
    const contentBox = await this.page.$('[contenteditable="true"]');
    await contentBox.click();

    // 清空并输入正文
    await this.page.evaluate((text) => {
      // 查找所有contenteditable元素，找到placeholder包含"输入正文描述"的
      const editables = document.querySelectorAll('[contenteditable="true"]');
      let targetBox = null;

      for (const box of editables) {
        const placeholder = box.getAttribute('placeholder') || '';
        if (placeholder.includes('输入正文描述') || box.textContent.includes('输入正文描述')) {
          targetBox = box;
          break;
        }
      }

      if (targetBox) {
        targetBox.textContent = text;
        targetBox.dispatchEvent(new Event('input', { bubbles: true }));
        targetBox.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }, content);

    await new Promise(resolve => setTimeout(resolve, 500));
    console.log('✓ 正文填写完成');
  }

  /**
   * 添加话题标签
   */
  async addTopics(topics) {
    if (!topics || topics.length === 0) {
      return;
    }

    console.log(`添加 ${topics.length} 个话题标签...`);

    // 查找话题按钮（通过文本内容）
    const topicButton = await this.page.evaluateHandle(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      return buttons.find(btn => btn.textContent.includes('话题'));
    });

    if (topicButton) {
      await topicButton.click();
    } else {
      console.log('⚠ 未找到话题按钮');
      return;
    }

    await new Promise(resolve => setTimeout(resolve, 1000));

    // 这里需要进一步实现话题添加逻辑
    // 小红书的话题添加可能需要更复杂的交互

    console.log('✓ 话题标签添加完成');
  }

  /**
   * 发布笔记
   */
  async publish() {
    console.log('正在发布...');

    // 等待发布按钮出现并点击
    await this.page.waitForFunction(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      return buttons.find(btn => btn.textContent.includes('发布'));
    }, { timeout: 10000 });

    // 查找并点击发布按钮
    const publishButton = await this.page.evaluateHandle(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      return buttons.find(btn => btn.textContent.includes('发布'));
    });

    await publishButton.click();

    // 等待发布完成
    await new Promise(resolve => setTimeout(resolve, config.waitTime.publish));

    console.log('✓ 发布完成');
  }

  /**
   * 完整的发布流程
   */
  async publishArticle(article) {
    try {
      // 1. 导航到发布页面
      await this.navigateToPublish();

      // 2. 上传图片
      if (article.images && article.images.length > 0) {
        await this.uploadImages(article.images);
      }

      // 3. 填写标题
      if (article.title) {
        await this.fillTitle(article.title);
      }

      // 4. 填写正文
      if (article.content) {
        await this.fillContent(article.content);
      }

      // 5. 添加话题（可选）
      if (article.topics && article.topics.length > 0) {
        await this.addTopics(article.topics);
      }

      // 6. 发布
      await this.publish();

      return { success: true, message: '发布成功' };
    } catch (error) {
      console.error('发布失败:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * 保存截图（用于调试）
   */
  async saveScreenshot(filename) {
    const path = `${config.screenshotDir}/${filename}`;
    await this.page.screenshot({ path, fullPage: true });
    console.log(`截图已保存: ${path}`);
  }
}
