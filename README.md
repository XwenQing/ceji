# 侧记 (Ceji)

**把此刻，留在手边**

读到一句好话，划选就能存下。想起它时，从屏幕边缘拉出侧记，原文和出处还在一起。

[访问官网与下载](https://note.mirrorandworld.cc) · [体验随手采](https://note.mirrorandworld.cc/#capture) · [了解本机 MCP](https://note.mirrorandworld.cc/#mcp)

## 从一句摘录到一篇笔记

- **随手采**　360px 侧栏贴靠屏幕边缘，也可以悬浮。选中文字直接摘录，在 Mac 上还能框选图片或字幕，用 Apple Vision 离线 OCR 识别中英文。
- **放在一起**　笔记、摘录、提示词和技能共用一个工作台。阅读时留下的素材，写作时随手就能取用。
- **换个视角**　同一篇笔记，可在阅读、大纲和思维导图三种视图间切换。读全文、调顺序、看脉络，各有合适的视角。

## 记录留在本机

侧记把原始记录保存在本机 SQLite 数据库里，可单向镜像到 Obsidian，在那里直接阅读 Markdown。

## AI 接入（MCP & CLI）

侧记原生提供 **22 个安全工具**。其中 10 个只读工具用于检索和导出，12 个工具用于新建、追加和整理。没有删除或覆盖原文的工具。

**本机直连**　Antigravity、Codex、Claude Desktop 和 Cursor 可按客户端支持的方式接入。使用时，请将 `<…>` 整体替换为本机的实际路径或配对 Token。

- **stdio**　用 `node <侧记目录>/station/cli.mjs mcp --data-dir <资料库目录>` 启动。
- **Streamable HTTP**　连接 `http://127.0.0.1:4318/mcp`，设置请求头 `Authorization: Bearer <本地配对 Token>`。Bearer Token 仅保存在本机私密配置中。

**本地命令行（CLI）**　能调用终端的 AI 助手可用 `ceji` 检索、导出、新建、追加和整理记录。它与 MCP 提供相同的 22 项操作，同样不允许删除或覆盖原文。

## 当前版本

| 平台 | 版本 | 进度 |
| --- | --- | --- |
| macOS · Apple Silicon | v0.3.21 | 支持 macOS 13 及以上版本 |
| Windows · x64 | v0.3.14 | 支持 Windows 10 / 11，正在补齐夜间模式与新版大纲 |
| Android · ARM64 | v0.1.3 | 移动端功能逐步与桌面端对齐 |

## 公开路线图

**P0 · 公测期间**

- 用 ⌘K 一次搜索记录、文件夹和命令，首次打开时提供可操作的示例大纲。
- 为摘录加入图片附件和高清预览，推出 Chrome / Edge 划词扩展。
- 一键复制 Claude、Cursor 和 Codex 的 MCP 配置。

**P1 · 下一阶段**

- 支持跨模块双向链接，让 MCP 查询带回相关记录。
- 增加每日回顾和时间线，按日期重读过去的笔记。
- 补齐 Windows 和 Android 功能，完成 macOS Developer ID 签名与公证。

---

本仓库收录侧记的产品介绍与[官网源码](./website/)。各平台安装包请从[官网](https://note.mirrorandworld.cc/#download)下载。
