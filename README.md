# 小红书自动发布系统

一个基于 Puppeteer 的小红书自动发布系统，支持图文笔记的自动化发布。

## 功能特性

- 自动登录状态管理（Cookie 持久化）
- 图文笔记自动发布
- 支持批量发布
- 简单的 JSON 配置文件

## 安装

```bash
npm install
```

## 使用方法

### 1. 首次登录

首次使用需要先登录小红书账号：

```bash
npm run login
```

或直接运行：

```bash
node src/login.js
```

使用小红书 APP 扫描页面上的二维码完成登录。登录成功后，Cookie 会自动保存到 `./data/cookies.json`。

### 2. 准备文章

在 `./articles/` 目录下创建 JSON 格式的文章配置文件：

```json
{
  "title": "文章标题",
  "content": "文章正文内容",
  "images": ["./images/image1.jpg", "./images/image2.jpg"],
  "topics": ["#话题1", "#话题2"]
}
```

### 3. 发布文章

```bash
npm start ./articles/example.json
```

或直接运行：

```bash
node index.js ./articles/example.json
```

## 项目结构

```
xhs_publisher/
├── articles/          # 文章配置文件目录
│   └── example.json   # 示例文章
├── images/            # 图片资源目录
├── data/              # 数据目录（自动生成）
│   └── cookies.json   # 登录状态
├── screenshots/       # 截图目录（自动生成）
├── src/
│   ├── config.js      # 配置文件
│   ├── auth.js        # 登录状态管理
│   ├── publisher.js   # 发布器
│   └── login.js       # 登录脚本
├── index.js           # 主程序入口
├── package.json
└── README.md
```

## 注意事项

1. **图片要求**：
   - 支持格式：PNG、JPG、JPEG、WEBP
   - 最大大小：32MB
   - 推荐比例：3:4 至 2:1
   - 推荐分辨率：不低于 720×960

2. **标题限制**：最多 20 个字符

3. **正文限制**：最多 1000 个字符

4. **发布间隔**：建议每篇笔记间隔 30 秒以上，避免被限流

## 开发说明

本系统使用 Chrome DevTools MCP 进行页面结构分析，确保与小红书网页版的兼容性。

## 许可证

MIT
