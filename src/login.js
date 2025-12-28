import { AuthManager } from './auth.js';

/**
 * 独立的登录脚本
 * 运行此脚本来登录小红书并保存会话
 */
async function main() {
  const authManager = new AuthManager();

  console.log('');
  console.log('╔══════════════════════════════════════╗');
  console.log('║     小红书自动发布系统 - 登录工具    ║');
  console.log('╚══════════════════════════════════════╝');
  console.log('');

  const result = await authManager.login();

  if (result) {
    console.log('');
    console.log('登录成功！Cookies已保存，现在可以使用自动发布功能了。');
    console.log('');

    // 保持浏览器打开，让用户看到登录后的页面
    console.log('按 Ctrl+C 退出...');
    await new Promise(() => {}); // 保持运行
  } else {
    console.log('');
    console.log('登录失败，请重试。');
    process.exit(1);
  }
}

main().catch(console.error);
