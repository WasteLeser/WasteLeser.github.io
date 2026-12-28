# WasteLeser 的博客

[读博客](https://wasteleser.github.io/) · [站内使用说明](pages/guide.md) · [GitHub 操作手册](GITHUB_USAGE.md) · [部署记录](https://github.com/WasteLeser/WasteLeser.github.io/actions)

## 我想发布什么？

| 内容 | 从这里开始 |
| --- | --- |
| 日志、随笔或笔记 | [新建文章](https://github.com/WasteLeser/WasteLeser.github.io/new/main/_posts)，文件名用 `2026-12-28-first-note.md` 这样的格式 |
| 纯照片或视频 | [上传到影像页](https://github.com/WasteLeser/WasteLeser.github.io/upload/main/assets/gallery)，不需要写正文 |
| 文章中的配图 | [上传插图](https://github.com/WasteLeser/WasteLeser.github.io/upload/main/assets/images)，正文写 `![说明](/assets/images/example.webp)` |
| 音乐 | [上传音频](https://github.com/WasteLeser/WasteLeser.github.io/upload/main/assets/music)，在 [music.yml](_data/music.yml) 里写显示名 |
| 暂时不发的文章 | 先在本地写，或参考 [_drafts](_drafts/) 里的模板。公开仓库中的草稿也能被看到 |

## 复制一份文章头

在文件第一行开始写，第二条横线下面是 Markdown 正文。只写标题、日期、分类也能发布。下面的配乐和材质都可以删掉。

```yaml
---
title: "《天使》的下一首"
date: 2026-12-27 23:08:00 +0800
category: essays
tags: [音乐, 感情]
description: "一首歌结束之后。"
music: youth.m4a
music_autoplay: true
music_volume: 35
music_mode: sequence
background: snow
material: wired
material_options:
  transparency: 38
  blur: 15
  mesh: true
  rain: false
---
```

| 字段 | 填法和默认行为 |
| --- | --- |
| `category` | `logs` 日志、`essays` 随笔、`notes` 笔记、`media` 影像。也兼容 `categories: [logs]`，两种写法选一个 |
| `tags` / `description` | 标签列表和简短介绍。标签还会决定默认背景 |
| `featured` / `cover` | `featured: true` 进入首页选读候选，取最新一篇。`cover: riverbend` 在普通文章顶部显示河湾镇插画 |
| `music` | [音乐目录](assets/music/)里的文件名，带扩展名。省略则沿用当前会话的曲目 |
| `music_autoplay` | `true` 打开即尝试播放，`false` 打开时暂停，省略则延续之前的播放状态。浏览器拦截时需手动点播放 |
| `music_volume` | 初始音量 0–100，35 代表 35%。省略会沿用当前会话音量。保留读者的静音选择 |
| `music_mode` | `sequence` 顺序播完停止、`shuffle` 随机播放、`single` 单曲循环。不写就沿用读者选择 |
| `background` | `wind` 风吹草浪、`still` 静态草地、`plain` 素色、`crystal` 六瓣冰晶、`snow` 远山落雪、`pool` 池底日光、`aurora` 极光长夜 |
| `material` | `paper` 纸张、`mica` 云母、`glass` 磨砂玻璃、`wired` 夹丝玻璃。素色下不显示材质 |
| `material_options` | 下一级缩进两个空格。透明度 `transparency` 为 0–100，模糊度 `blur` 为 0–48 px。夹丝玻璃可单独开关 `mesh` 丝网和 `rain` 雨滴 |

读者手动固定的背景优先。点「跟随文章」后，依次使用文章指定的背景、[标签匹配结果](_data/backgrounds.yml)、`assets/background.webp`、默认草地。有材质配置的文章单独保存读者的调整，点「恢复默认」可以重新读取文章设置。

## 影像怎么排

把 JPG、PNG、WebP、AVIF、GIF、MP4、WebM、MOV 或 M4V 上传到 [assets/gallery](assets/gallery/)。文件名是说明文字，下划线变空格，按文件名倒序排列。比如 `2026-12-16_第一场雪.jpg`。视频能否播放取决于浏览器支持的编码，建议用 H.264 视频的 MP4。只发布准备公开的素材。

纯文件只在「影像」展示。想同时出现在首页、归档和搜索里，就写一篇 `category: media` 的文章。给照片配文用 Markdown，视频可写 `<video controls playsinline src="/assets/gallery/walk.mp4"></video>`。

## 更新与维护

提交到 `main` 后，[工作流](.github/workflows/jekyll-gh-pages.yml)获取完整历史，运行 [updates.py](.github/scripts/updates.py) 再构建网站。一次推送中包含的多条提交都会进入[更新日志](pages/updates.html)，不会生成新文章。提交标题会公开显示，写清楚改了什么即可。生成的 `_data/updates.json` 不用提交。

- 写文章主要看 [_posts](_posts/) 和 [_drafts](_drafts/)。修改《降噪》前先看[特殊页面说明](GITHUB_USAGE.md#6-特殊页面)。
- 分类名在 [categories.yml](_data/categories.yml)。顶部导航和列表共用这份配置。独立页面在 [pages](pages/)。
- 播放器和背景面板分别在 [_includes](_includes/) 的 `music.html`、`wallpaper.html`，对应脚本在 [assets/js](assets/js/)。
- 本地预览需要 Git、Python 3 和 Jekyll，安装方法见 [GitHub 操作手册](GITHUB_USAGE.md)。在仓库根目录执行以下命令。

```sh
python .github/scripts/updates.py
jekyll serve --future
```

打开 [本地博客](http://127.0.0.1:4000/)。检查手机布局、音乐和影像后再发布。部署失败时，先看 Actions 中报错的步骤，再检查文章头缩进和文件名大小写。
