---
art: paper
image: /assets/images/series/paper.webp
title: "博客使用说明：如何上传日志和随笔"
date: 2026-12-19 12:00:00 +0800
categories: [notes]
tags: [博客, 使用说明]
description: 介绍这个博客的功能，以及如何通过 GitHub 网页上传一篇日志或随笔。
---

想找文章、换个人背景或听歌，可以看[读者指南](/guide/)。想改公开封面或开场文字，请看[仓库修改说明](https://github.com/WasteLeser/WasteLeser.github.io/blob/main/GITHUB_USAGE.md)。

## 新建一篇日志

在 GitHub 打开[新建文章](https://github.com/WasteLeser/WasteLeser.github.io/new/main/_posts)，文件名写成 `2026-12-20-my-log.md`。把下面的示例复制进去，改成自己的标题、日期和正文。

```markdown
---
title: "我的第一篇日志"
date: 2026-12-20 20:00:00 +0800
categories: [logs]
tags: [日常]
description: "写给今天的一句话。"
---

在这里写正文。
```

日志用 `logs`，随笔用 `essays`，笔记用 `notes`。日期与文件名保持一致。点 **Commit changes** 提交到 `main`，等待[部署完成](https://github.com/WasteLeser/WasteLeser.github.io/actions)，再去[归档](/archive/)查看。

## 给文章配图

把图片[上传到 images 目录](https://github.com/WasteLeser/WasteLeser.github.io/upload/main/assets/images)。正文里写 `![河堤上的自行车](/assets/images/bike.jpg)`。如果也想把它用作首页照片栏的配图，在文章头的两条横线之间加一行 `still: bike.jpg`。
