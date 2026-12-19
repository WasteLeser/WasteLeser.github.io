# WasteLeser 的个人博客

基于 **Jekyll + GitHub Pages** 搭建的轻量个人博客：记录学习日志、生活随笔和一些技术折腾。
站点地址：<https://wasteleser.github.io/>

## 功能

- **日志 / 随笔** 分类页面：`/logs/`、`/essays/`
- **首页** 最新文章列表与分页
- **标签** 云与按标签筛选：`/tags/`
- **归档** 按年份浏览：`/archive/`
- **全站搜索**：点击右上角放大镜或按 `/`，搜索标题、标签和正文
- **深色 / 浅色主题**：右上角切换，自动记住选择
- **文章目录**：根据 h2/h3 自动生成并高亮当前章节
- **阅读进度条**、**回到顶部**、**上一篇 / 下一篇**、移动端导航
- **RSS**（`/feed.xml`）、**sitemap**（`/sitemap.xml`）、`robots.txt`、404 页面

## 上传日志 / 随笔（无需本地环境）

1. 打开仓库 <https://github.com/WasteLeser/WasteLeser.github.io>
2. 进入 `_posts/` 目录，点击 **Add file → Create new file**
3. 文件名使用 `YYYY-MM-DD-英文短标题.md`，例如：
   `2026-12-20-my-first-log.md`
4. 在文件开头写 front matter，正文用 Markdown：

```markdown
---
title: "这是一篇日志"
date: 2026-12-20 21:30:00 +0800
category: logs        # logs = 日志，essays = 随笔
tags: [学习记录, Docker]
description: "首页显示的摘要，一句话即可。"
---

正文从这里开始……

## 小标题

支持 **粗体**、`行内代码`、代码块、列表、图片、表格等。
```

5. 拉到页面底部点击 **Commit changes**，等待约 1 分钟 GitHub Actions 自动构建并部署。
6. 日志会出现在 <https://wasteleser.github.io/logs/>，随笔出现在 <https://wasteleser.github.io/essays/>。

> 草稿可先放进 `_drafts/` 文件夹（需带 front matter），不会发布到站点。

### 插入图片

把图片放进 `assets/images/`（GitHub 网页上也可以直接 Upload files），文章里引用：

```markdown
![图片说明]({{ '/assets/images/你的图片.png' | relative_url }})
```

### 常用 Markdown

| 效果 | 写法 |
| --- | --- |
| 标题 | `## 二级标题` |
| 粗体 | `**粗体**` |
| 行内代码 | `` `code` `` |
| 代码块 | `` ```go ` 换行 代码 换行 `` ``` `` |
| 链接 | `[文字](https://example.com)` |
| 引用 | `> 引用内容` |
| 列表 | `- 条目` |
| 分割线 | `---` |
| 表格 | `\| 列1 \| 列2 \|` |

## 目录结构

```text
.
├── _config.yml          # 站点配置（标题、简介、分页等）
├── _posts/              # 已发布文章（日志 & 随笔）
├── _drafts/             # 草稿模板（不发布）
├── _layouts/            # 页面布局
├── _includes/           # 页头、页脚、文章卡片等组件
├── assets/
│   ├── css/style.css    # 全部样式
│   ├── js/main.js       # 主题、搜索、目录、标签筛选等交互
│   ├── favicon.svg
│   └── images/          # 文章图片
├── index.html           # 首页
├── logs.md              # 日志列表页
├── essays.md            # 随笔列表页
├── tags.html            # 标签页
├── archive.html         # 归档页
├── about.md             # 关于页
├── 404.html
├── search.json          # 搜索索引（构建时由文章生成）
├── robots.txt
└── .github/workflows/   # GitHub Actions 自动部署
```

## 本地预览（可选）

需要 Ruby 与 Bundler：

```bash
bundle install
bundle exec jekyll serve
```

然后访问 <http://localhost:4000>。本仓库使用 GitHub Pages 默认的 Jekyll 插件（`jekyll-feed`、`jekyll-seo-tag`、`jekyll-sitemap`、`jekyll-paginate`），无需额外配置即可在 GitHub Actions 中构建。

## 修改站点信息

编辑 `_config.yml` 中的 `title`、`description`、`author` 等字段；导航和页脚链接在 `_includes/header.html`、`_includes/footer.html`；主题色变量在 `assets/css/style.css` 顶部。

## 部署

推送到 `main` 分支后，`.github/workflows/jekyll-gh-pages.yml` 会自动构建并部署到 GitHub Pages。
