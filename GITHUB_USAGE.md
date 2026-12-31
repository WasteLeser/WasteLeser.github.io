# 河湾镇来信 · 修改与使用说明

[仓库首页](README.md)　[在线博客](https://wasteleser.github.io/)　[读者指南](https://wasteleser.github.io/guide/)

## 上传文章封面

1. 在 [文章目录](_posts/) 找到正文文件，复制文件名，保留开头的日期。
2. 把横图改成同名图片，只换最后的扩展名。推荐 1600 × 800 像素，主体放在中间，窄屏和折叠卡片会裁切两侧。
3. [点这里上传到 GitHub](https://github.com/WasteLeser/WasteLeser.github.io/upload/main/assets/covers)，将文件放在 `assets/covers/` 第一层。提交到 `main`，等 [Actions](https://github.com/WasteLeser/WasteLeser.github.io/actions) 成功后刷新作品页。

| 文章 | 可直接使用的封面文件名 |
| --- | --- |
| 降噪 | `2026-12-27-noise-cancellation.jpg` |
| 《天使》的下一首 | `2026-12-27-天使的下一首.webp` |
| 第八大奇迹——河湾镇纪事 | `2026-12-19-百年孤独.png` |
| 博客使用说明 | `2026-12-19-blog-usage.jpg` |
| 第一周学习记录 | `2026-11-08-first-week-hello-world.jpg` |

无需编辑文章。文件名以正文源文件为准，和网页标题、发布日期字段无关。同时上传多个格式时，优先顺序为 `.webp`、`.jpg`、`.jpeg`、`.png`、`.avif`，扩展名用小写。删除同名图可恢复文章头 `still`、内置插画或原有图片。`prints/` 存放默认插画。原有 `image` 仍用于分享卡片。

## 电影字幕与以太

[场景表](_data/ether.yml) 中 `thought` 是独白，`excerpt` 是 [摘录表](_data/fragments.yml) 的序号，从 1 开始。首页只轮播摘录。[以太](pages/library/ether.html) 将独白与原文交替显示。调整摘录顺序后，核对配对和跳转位置。雨声由浏览器合成，音乐沿用站点曲库。

## 换图片

**只想自己看**，打开博客首页右上角的图片菜单，点“更换封面”。挑选 JPG、PNG、WebP 或 AVIF。点“还原封面”可恢复博客原图。“选择背景图”用于阅读页，和封面分别保存。图片留在当前浏览器。

**想让所有人看到**，在仓库改默认图片。

1. 把图片[上传到 `assets/images/fields/`](https://github.com/WasteLeser/WasteLeser.github.io/upload/main/assets/images/fields)。建议取新文件名，例如 `evening.jpg`，这样可以随时换回旧图。
2. 打开 [`_data/appearance.yml`](_data/appearance.yml)，点铅笔编辑。把 `cover` 改成 `fields/evening.jpg`，再写一句图片说明。只改所需的行。
3. 点 **Commit changes** 提交到 `main`。在 [Actions](https://github.com/WasteLeser/WasteLeser.github.io/actions) 等待部署完成，再用无痕窗口查看桌面和手机效果。

```yaml
cover: fields/evening.jpg
cover_alt: 晚霞里的河岸和远山
position: "50% 40%"
mobile_position: "70% 50%"
```

图片路径相对于 `assets/images/`，大小写和扩展名要与实际文件一致。封面会裁切到填满屏幕，建议用横图，左侧留出文字空间。第一个百分数控制左右，第二个控制上下。手机上人物靠右时，可增大 `mobile_position` 的第一个数。

| 修改项 | 显示位置 |
| --- | --- |
| `cover`、`cover_alt` | 首页大图和图片说明。选读小图也沿用大图 |
| `postcard`、`postcard_alt`、`caption` | 明信片与选读图注 |
| `record` | 首页唱片中心 |
| `reading` | 文章及普通页面的默认背景。填 `fields/evening.jpg` 或留空 `""` |

读者手动选的背景优先，其次是文章头的 `background`，然后是 `reading` 或默认的 `assets/background.webp`（《河湾晨雾》，可直接上传同名文件替换），再用文章封面或音乐页配图，最后按 [标签配置](_data/backgrounds.yml) 选景。没有匹配时用草地。点“跟随文章”会清除读者固定的阅读背景。

## 调整黑白解码

在 [外观配置](_data/appearance.yml) 分别设置开场和段落动画。`lines` 也用于首页引文，每一行以两个空格和一个短横线开头。

```yaml
intro: true
decode: true
lines:
  - 听见一首歌的结尾，
  - 就已经在等下一首的开头了。
```

把 `decode` 设为 `false` 可关闭逐段解码。默认情况下，首页、文章和独立页面的标题、段落等文字首次进入视野时，从灰白乱码逐字还原。按 `Esc` 可在当前页停止，滚回读过的段落不会重播。菜单、表单和代码保留原样。系统开启减少动态效果时，两种动画都会跳过。

把 `intro` 设为 `false` 可单独关闭开场。开场在直接打开或刷新标准博客页面时出现。站内连续切换、返回历史页、打开带段落锚点的链接或系统开启减少动态效果时跳过。独立贺卡不受影响。

## 发文章

在 [`_posts/`](https://github.com/WasteLeser/WasteLeser.github.io/new/main/_posts) 建 `2026-12-30-evening.md`。把文件名和文章头里的日期都改为实际发布日期。

```markdown
---
title: "傍晚沿河走了一段"
date: 2026-12-30 19:20:00 +0800
categories: [logs]
tags: [散步, 夏天]
description: "天快黑时，桥上来了一辆慢车。"
---

正文从这里开始。
```

分类选一个。`logs` 是日志，`essays` 是随笔，`notes` 是笔记，`stories` 是小说。更多例子在 [草稿模板](_drafts/)。公开仓库的草稿也能被他人看到。

这些行按需写在第二个 `---` 上方。

| 示例 | 用途 |
| --- | --- |
| `still: fields/evening.jpg` | 无同名上传时指定文章配图 |
| `featured: true` | 设为首页选读。多篇选读取最新一篇 |
| `background: snow` | 文章背景，可选 `crystal`、`snow`、`pool`、`aurora`、`wind`、`still`、`plain` |
| `material: glass` | 阅读材质，可选 `paper`、`mica`、`glass`、`wired` |
| `music: youth.m4a` | 关联已有曲目。正在跨页播放时保留当前歌曲 |

[上传正文配图](https://github.com/WasteLeser/WasteLeser.github.io/upload/main/assets/images)后，在正文写 `![河边的树](/assets/images/tree.jpg)`。修改已发布文章时尽量保留原文件名、日期和段落 ID，避免旧链接、续读或摘录失效。

## 管理音乐与影像

首页听歌区和 [唱片店](pages/music/records.html) 共用 [随身唱机模板](_includes/music/listening.html)。这里可以改左栏文字、标题和链接。唱片外观见 [disc.css](assets/css/disc.css)，曲目和音量跟随顶栏播放器。波形是跟随播放时间与音量的动画。

- 把有权发布的音频放进 [`assets/music/`](assets/music/)。[曲名表](_data/music.yml) 用不带扩展名的文件名作键。电台、MP3、首页唱片和顶部播放器共用同一份曲库。
- [电台摘录](_data/fragments.yml) 每条依次填写文章的 `art`、段落 ID 和原文。正文增删段落后，点“读原文”核对位置。
- 上传照片和视频到 [`assets/gallery/`](assets/gallery/) 后，影像页会自动收录。公开前检查定位信息、姓名和聊天记录。

## 暗房与动效

- [记忆暗房](pages/library/media.md) 保留 `/media/`。把图片或视频放进 `assets/gallery/`，按文件名倒序显示，下划线变为空格。相册和影像分类都为空时，页面展示站内配图与文章封面。上传首张照片后样片会自动让位。
- 读者从图片菜单的“封面与文字动效”分别调整动态封面、开场、解码、失真和高光。原图 `fields/summer.webp` 使用配套的稻穗、云和列车。替换默认封面时请使用新文件名，其他图片只显示浮尘和光线。偏好保存在浏览器的 `reader:effects`，不进入仓库。站点关闭 `decode` 时，失真也会关闭。

## 找到要改的文件

| 内容 | 入口 |
| --- | --- |
| 站名、作者、网址、每页文章数 | [`_config.yml`](_config.yml) |
| 近况、顶部导航、分类、地图 | [`_data/`](_data/) 的 `now.yml`、`navigation.yml`、`categories.yml`、`places.yml` |
| 首页编排 | [`_layouts/home.html`](_layouts/home.html)、[首页组件](_includes/home/)、[首页样式](assets/css/fields.css) |
| 顶栏、底栏、开场、图片菜单 | [`_includes/site/`](_includes/site/) |
| 独立页面 | [站点信息](pages/site/)、[文章与归档](pages/library/)、[音乐](pages/music/)、[河湾镇](pages/town/) |
| 文章模板和公共组件 | [`_layouts/`](_layouts/)、[`_includes/`](_includes/) |
| 样式和交互 | [`assets/css/`](assets/css/)、[`assets/js/`](assets/js/) |
| 《降噪》 | [正文](_posts/2026-12-27-noise-cancellation.html)、[章节目录](_layouts/memory.html)、[插画与内嵌贺卡](assets/laughter/) |

移动独立页面时保留文件开头的 `permalink`。《降噪》的章节、`line-…` 和贺卡 ID 用于跳转和插画，请保留。独立的 [圣诞贺卡](christmas.html) 与文章内的版本是两个文件。

## 本地预览与排错

已安装 Ruby、Jekyll 和插件时，在仓库根目录运行 `jekyll serve --future`，打开 [本地预览](http://127.0.0.1:4000/)。首次安装可用下面的命令。

```sh
gem install jekyll jekyll-feed jekyll-seo-tag jekyll-sitemap jekyll-paginate
```

- 图片没换，先点“还原封面”或“跟随文章”，然后检查文件名和配置路径。
- 文章没出现，检查文件名、日期和开头的两行 `---`。尚未到发布日期的文章需要到时重新构建。
- 构建失败，打开 [部署记录](https://github.com/WasteLeser/WasteLeser.github.io/actions)，查看失败步骤。YAML 使用空格缩进，含特殊符号的标题可加双引号。
- [发布工作流](.github/workflows/jekyll-gh-pages.yml) 自动生成更新日志，无需手改 `_data/updates.json`。

## 视觉参考

首页排版参考 [Lily Chou-Chou Fan Tribute](https://twilightdust12.github.io/Lily-Chou-Chou-Fan-Tribute/)。田野、河堤和随身听为本博客生成的配图。

四个主题场景在本地使用 WebGL 2 渲染。雨滴的分层、折射和短暂清雾参考了 Martijn Steinrucken（BigWings）的《Heartfelt》（2017，署名标注为 [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/)）。这里独立实现水路和光照，未嵌入原作程序或配乐。极光和水池光斑参考了 Hankz 的 Shader 教学，雨滴分层也参考了 Hahn 的解析。

冰晶的分枝与层次参考了 Panteleymonov Aleksandr Konstantinovich 的《Miracle Snowflakes》（2015），飘动的景深参考 Philippe Desgranges 的《Sakura Bliss》。

设计参考链接为 [Xsd3zf](https://www.shadertoy.com/view/Xsd3zf)、[Mdt3Df](https://www.shadertoy.com/view/Mdt3Df)、[7fffWn](https://www.shadertoy.com/view/7fffWn)、[MdfBRX](https://www.shadertoy.com/view/MdfBRX)、[lsVBWy](https://www.shadertoy.com/view/lsVBWy) 和 [ts33DX](https://www.shadertoy.com/view/ts33DX)。
