import puppeteer from 'puppeteer';
import fs from 'fs/promises';
import path from 'path';
import { config } from './config.js';

/**
 * 登录状态管理
 * 负责保存和加载cookies，实现登录状态持久化
 */
export class AuthManager {
  constructor() {
    this.cookiePath = config.cookiePath;
    this.dataDir = config.dataDir;
  }

  /**
   * 确保数据目录存在
   */
  async ensureDataDir() {
    try {
      await fs.mkdir(this.dataDir, { recursive: true });
    } catch (error) {
      console.error('创建数据目录失败:', error);
    }
  }

  /**
   * 保存cookies到文件
   */
  async saveCookies(page) {
    await this.ensureDataDir();
    const cookies = await page.cookies();
    await fs.writeFile(this.cookiePath, JSON.stringify(cookies, null, 2));
    console.log('✓ Cookies已保存到:', this.cookiePath);
  }

  /**
   * 从文件加载cookies
   */
  async loadCookies(page) {
    try {
      const cookieData = await fs.readFile(this.cookiePath, 'utf-8');
      const cookies = JSON.parse(cookieData);
      await page.setCookie(...cookies);
      console.log('✓ Cookies已加载');
      return true;
    } catch (error) {
      console.log('✗ 未找到保存的Cookies，需要重新登录');
      return false;
    }
  }

  /**
   * 检查是否已登录
   */
  async isLoggedIn(page) {
    try {
      // 导航到发布页面
      await page.goto(config.urls.publish, { waitUntil: 'networkidle2' });

      // 检查是否被重定向到登录页
      const currentUrl = page.url();
      if (currentUrl.includes('login')) {
        return false;
      }

      // 检查页面是否有登录后的元素
      const hasLoggedInElement = await page.$(
        'div[class*="publish"], div[class*="editor"], button[class*="publish"]'
      );
      return !!hasLoggedInElement;
    } catch (error) {
      console.error('检查登录状态失败:', error);
      return false;
    }
  }

  /**
   * 检测登录是否成功
   */
  async detectLoginSuccess(page) {
    // 最多等待5分钟
    const maxAttempts = 60; // 60次 * 5秒 = 5分钟
    let attempts = 0;

    console.log('正在等待登录完成...');

    while (attempts < maxAttempts) {
      attempts++;

      // 检查URL是否变化（不再是登录页）
      const currentUrl = page.url();
      if (!currentUrl.includes('login')) {
        return true;
      }

      // 检查页面上是否有登录后的元素（用户头像、发布按钮等）
      const result = await page.evaluate(() => {
        // 检查是否有用户头像
        const hasAvatar = document.querySelector('img[src*="avatar"]') !== null;
        // 检查是否有发布按钮
        const hasPublish = document.body.textContent.includes('发布笔记');
        return { hasAvatar, hasPublish };
      });

      if (result.hasAvatar || result.hasPublish) {
        return true;
      }

      // 等待5秒后再次检查
      await new Promise(resolve => setTimeout(resolve, 5000));

      // 显示进度
      if (attempts % 6 === 0) {
        console.log(`等待中... (${attempts * 5}秒)`);
      }
    }

    return false;
  }

  /**
   * 启动浏览器并登录
   */
  async login() {
    console.log('正在启动浏览器...');
    const browser = await puppeteer.launch(config.browser);
    const page = await browser.newPage();

    console.log('导航到登录页面...');
    await page.goto(config.urls.login, { waitUntil: 'networkidle2' });

    console.log('');
    console.log('=================================');
    console.log('请使用小红书APP扫描二维码登录');
    console.log('=================================');
    console.log('');

    // 等待登录完成（轮询检测）
    const isLoggedIn = await this.detectLoginSuccess(page);

    if (!isLoggedIn) {
      console.log('');
      console.log('✗ 登录超时（5分钟），请重试');
      await browser.close();
      return false;
    }

    console.log('');
    console.log('✓ 登录成功！');

    // 等待页面完全加载
    await new Promise(resolve => setTimeout(resolve, 2000));

    // 保存cookies
    await this.saveCookies(page);

    return { browser, page };
  }

  /**
   * 使用保存的cookies创建浏览器会话
   */
  async createSession() {
    const browser = await puppeteer.launch({
      ...config.browser,
      headless: true // 使用已保存的cookies时可以无头运行
    });
    const page = await browser.newPage();

    // 先加载cookies
    const hasCookies = await this.loadCookies(page);

    if (hasCookies) {
      // 检查是否有效
      const isValid = await this.isLoggedIn(page);
      if (isValid) {
        console.log('✓ 使用保存的会话登录成功');
        return { browser, page };
      } else {
        console.log('✗ 保存的会话已失效，需要重新登录');
        await browser.close();
        return null;
      }
    }

    await browser.close();
    return null;
  }

  /**
   * 获取有效的浏览器会话
   * 如果cookies无效，会提示用户重新登录
   */
  async getValidSession() {
    // 先尝试使用保存的cookies
    let session = await this.createSession();

    if (!session) {
      console.log('');
      console.log('需要登录小红书账号...');
      console.log('运行 `node src/login.js` 进行登录');
      console.log('');
      return null;
    }

    return session;
  }
}
