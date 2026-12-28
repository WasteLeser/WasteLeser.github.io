# WasteLeser 的个人博客

基于 **Jekyll + GitHub Pages** 搭建的轻量个人博客：记录学习日志、生活随笔和一些技术折腾。
站点地址：<https://wasteleser.github.io/>

> 完整的功能说明和 GitHub 操作指南见 **[GITHUB_USAGE.md](GITHUB_USAGE.md)**：发文章、传图片、添加音乐、背景设置、部署排错都在里面。

## 功能

- **日志 / 随笔** 分类页面：`/logs/`、`/essays/`
- **首页** 最新文章列表与分页
- **标签** 云与按标签筛选：`/tags/`
- **归档** 按年份浏览：`/archive/`
- **全站搜索**：点击右上角放大镜或按 `/`，搜索标题、标签和正文
- 点右上角的月亮切到深色主题，查看河湾镇的夜景和草叶间的萤火。点太阳返回浅色主题。
- **文章目录**：根据 h2/h3 自动生成并高亮当前章节
- **阅读进度条**、**回到顶部**、**上一篇 / 下一篇**、移动端导航
- **收藏 / 接着读 / 正文字号 / 复制代码**：阅读时的小工具，记录保存在当前浏览器
- 在[背景和材质](GITHUB_USAGE.md#背景和材质)中选择六种动态场景、草浪、静态草地、素色或自选图片。默认跟随文章[标签规则](_data/backgrounds.yml)，可手动固定。阅读区支持纸张、云母、磨砂和夹丝玻璃。
- **音乐播放列表**：`assets/music/` 里的音频自动生成歌单，可切歌、循环、拖动进度
- **《降噪》记忆页**：章节导航、边栏插画、贺卡与磁带播放
- **圣诞贺卡**：`/christmas.html`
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
description: "分类页摘要，一句话即可。"
---

正文从这里开始……

## 小标题

支持 **粗体**、`行内代码`、代码块、列表、图片、表格等。
```

5. 拉到页面底部点击 **Commit changes**，等待约 1 分钟 GitHub Actions 自动构建并部署。
6. 日志会出现在 <https://wasteleser.github.io/logs/>，随笔出现在 <https://wasteleser.github.io/essays/>。

> 草稿可先放进 `_drafts/` 文件夹（需带 front matter），不会发布到站点，但公开仓库中的文件仍可被查看。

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
├── _data/music.yml      # 音乐显示名
├── assets/
│   ├── css/style.css    # 全部样式
│   ├── js/              # 主题、搜索、歌单、草地等交互
│   ├── music/           # 音乐文件（自动生成播放列表）
│   ├── laughter/        # 《降噪》的样式、交互与贺卡
│   ├── favicon.svg
│   └── images/          # 文章图片、草地、河湾镇插画
├── index.html           # 首页
├── logs.md              # 日志列表页
├── essays.md            # 随笔列表页
├── tags.html            # 标签页
├── archive.html         # 归档页
├── about.md             # 关于页
├── christmas.html       # 圣诞贺卡
├── GITHUB_USAGE.md      # 详细使用文档
├── 404.html
├── search.json          # 搜索索引（构建时由文章生成）
├── robots.txt
└── .github/workflows/   # GitHub Actions 自动部署
```

## 本地预览（可选）

需要 Ruby（Windows 建议 RubyInstaller + Devkit）。仓库目前没有 Gemfile，可以直接安装依赖后启动：

```bash
gem install jekyll jekyll-feed jekyll-seo-tag jekyll-sitemap jekyll-paginate
jekyll serve
```

然后访问 <http://localhost:4000>。如果以后添加了 Gemfile，就用 `bundle install` 和 `bundle exec jekyll serve`。本仓库使用 GitHub Pages 默认的 Jekyll 插件，GitHub Actions 不需要额外配置即可构建。

## 修改站点信息

编辑 `_config.yml` 中的 `title`、`description`、`author` 等字段；导航和页脚链接在 `_includes/header.html`、`_includes/footer.html`；主题色变量在 `assets/css/style.css` 顶部。

## 部署

推送到 `main` 分支后，`.github/workflows/jekyll-gh-pages.yml` 会自动构建并部署到 GitHub Pages。
