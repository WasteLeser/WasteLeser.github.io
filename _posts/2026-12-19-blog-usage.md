---
art: paper
image: /assets/editions/paper.png
title: "博客使用说明：如何上传日志和随笔"
date: 2026-12-19 12:00:00 +0800
categories: [notes]
tags: [博客, 使用说明]
description: 介绍这个博客的功能，以及如何通过 GitHub 网页上传一篇日志或随笔。
---

想调字号、选背景或听歌，可以看[站内使用说明](/guide/)。

## 这个博客有什么

- 首页最新文章**分页**展示
- **小说 / 日志 / 随笔 / 笔记 / 影像**五个分类
- 按**标签**筛选文章、按**年份归档**
- 右上角**搜索**（快捷键 `/`）
- 浅色 / 深色主题切换
- 文章目录、阅读进度条、上一篇 / 下一篇

## 怎么上传一篇日志

1. 打开 [GitHub 仓库](https://github.com/WasteLeser/WasteLeser.github.io)
2. 点击 **Add file → Create new file**
3. 文件名写成 `_posts/2026-12-20-my-log.md` 这种格式：`_posts/日期-标题.md`
4. 写入下面的内容，然后点击 **Commit changes**

```markdown
---
title: 我的日志
date: 2026-12-20 20:00:00 +0800
categories: [notes]
tags: [日常]
---

正文从这里开始……
```

把 `categories` 改成 `essays` 就是一篇随笔。提交后 GitHub Actions 会自动重新生成网站，等一两分钟刷新即可。

## 上传图片

把图片上传到 `assets/images/` 目录，然后在文章里用：

```markdown
![图片说明](/assets/images/图片名.png)
```

> 完整的写作说明也写在仓库根目录的 `README.md` 里。
