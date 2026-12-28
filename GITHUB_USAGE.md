# WasteLeser 博客 · GitHub 使用文档

仓库：<https://github.com/WasteLeser/WasteLeser.github.io> · 网站：<https://wasteleser.github.io/>

[新建文章](https://github.com/WasteLeser/WasteLeser.github.io/new/main/_posts) · [上传图片](https://github.com/WasteLeser/WasteLeser.github.io/upload/main/assets/images) · [音乐目录](assets/music/) · [背景和材质](#背景和材质) · [查看部署](https://github.com/WasteLeser/WasteLeser.github.io/actions/workflows/jekyll-gh-pages.yml)

这份文档按「我想做什么」来组织。日常改文章、图片和音乐只需要在 GitHub 网页上操作，不需要先在本地装环境。

---

[文章头配置、纯影像上传及更新记录](README.md) · [给读者的站内说明](pages/guide.md)

## 一、在 GitHub 上改东西的基本流程

1. 打开仓库，进入要改的文件夹。
2. **改已有文件**：点文件名 → 右上角铅笔图标（Edit this file）→ 修改 → 点 **Commit changes**。
3. **新建文件**：点 **Add file → Create new file**，写文件名和内容 → **Commit changes**。
4. **上传文件**（图片、音乐等）：进入目标文件夹 → **Add file → Upload files** → 把文件拖进去 → **Commit changes**。
5. 提交后进入仓库顶部的 **Actions**，可以看到自动构建。绿色对勾出现后再刷新网站；通常需要一两分钟。

> 注意：直接建在仓库根目录的文件不一定能成为文章。文章必须放在 `_posts/`，音乐放在 `assets/music/`，图片放在 `assets/images/`。

---

## 二、写一篇日志或随笔

### 1. 新建文章文件

在 `_posts/` 中新建文件，文件名格式：

```text
YYYY-MM-DD-英文短标题.md
```

例如 `_posts/2026-12-28-my-winter-log.md`。文件扩展名也可以是 `.html`（需要写 HTML 正文时使用）。

### 2. 文件开头的 front matter

日志示例：

```markdown
---
title: "寒假第一天"
date: 2026-12-28 21:30:00 +0800
categories: [logs]
tags: [日常, 学校]
description: "首页列表和站内搜索会用到的一句话摘要。"
---

正文从这里开始……

## 一个小标题

普通段落，支持 **粗体**、`行内代码`、列表、表格、引用和图片。
```

随笔只要把分类改成 `essays`：

```yaml
categories: [essays]
```

常用字段：

| 字段 | 作用 |
| --- | --- |
| `title` | 文章标题，建议用引号包住 |
| `date` | 发布时间，带 `+0800` 时区 |
| `categories` | `[logs]` = 日志，`[essays]` = 随笔，`[notes]` = 笔记，`[media]` = 影像 |
| `tags` | 标签数组，例如 `[日常, 代码]` |
| `description` | 分类页等列表中的摘要，首页选读也会使用 |
| `featured: true` | 设为首页顶部「选读」的那篇文章，并隐藏正文顶部摘要 |

文章默认使用普通文章布局，不需要自己写 `layout`。

### 3. 保存和发布

填好 front matter 后提交即可。新文章会自动出现在：

- 首页最新文章列表（每页 5 篇）
- 对应分类页（日志、随笔、笔记或影像）
- `/tags/` 标签页
- `/archive/` 归档页
- 文章固定地址：`/posts/年/月/日/英文短标题/`

### 4. 草稿

`_drafts/` 里的文件不会发布到网站，但公开仓库里的草稿和历史版本可以被查看。私人原稿、聊天记录请留在本地。想正式发布时，把它移动到 `_posts/`，并把文件名补成 `YYYY-MM-DD-标题.md`。

### 5. 插入图片

先把图片上传到 `assets/images/`，然后在文章里引用：

```markdown
![图片说明](/assets/images/我的图片.png)
```

图片路径用站点根路径即可。文件名尽量使用英文、数字、连字符，避免空格和中文标点，减少链接出错。

### 6. 特殊页面

- **《降噪》记忆页**：`_posts/2026-12-27-noise-cancellation.html`，使用 `layout: memory` 和 `memory: true`。修改章节时请同时更新[正文](_posts/2026-12-27-noise-cancellation.html)的标题和[目录](_layouts/memory.html)里的跳转链接。`<p id="line-…">` 让段落可以定位。页面保留边栏插画、贺卡 `#card`、目录、字号、收起插画和磁带播放按钮。
- **圣诞贺卡**：`christmas.html`，独立页面，地址是 `/christmas.html`。
- **关于页**：`pages/about.md`。

---

| 想修改 | 文件和注意事项 |
| --- | --- |
| 正文 | [文章 HTML](_posts/2026-12-27-noise-cancellation.html)。改段落里的文字，保留 `line-…`、章节和贺卡的 `id`，插画切换和跳转会用到。 |
| 封面、版本号、目录 | [memory.html](_layouts/memory.html)。调整章节名称时也要改正文标题，让目录链接与标题的 `id` 一致。 |
| 插画 | [margins.webp](assets/laughter/margins.webp) 是三列两行的拼图。[reader.js](assets/laughter/reader.js) 里的 `scenes` 和 `phases` 控制场景与段落位置，[reader.css](assets/laughter/reader.css) 控制大小和位置。 |
| 贺卡 | 文章加载 [assets/laughter/card.html](assets/laughter/card.html)。根目录的 [christmas.html](christmas.html) 是另一个文件。改其中一个不会同步另一个。只改祝福语时，保留嵌入版的播放联动代码。 |

## 三、音乐播放列表

播放入口在右上角音乐图标（随身听图标）里。播放器会自动读取 `assets/music/` 下支持格式的音频，按文件名排序生成列表，并支持：

- 点击任意曲目播放
- 上一首 / 下一首
- 点最左按钮切换顺序播放、随机播放或单曲循环，进度条下显示当前模式
- 后退/前进 10 秒、静音、音量、进度拖动
- 切换页面或刷新时，在当前浏览器会话里记住当前曲目和播放进度（浏览器可能要求再次点击播放）
- 某首音频损坏时会显示打开原文件的兜底链接

### 添加音乐

1. 进入仓库的 `assets/music/` 文件夹。
2. **Add file → Upload files**，上传音频并提交。
3. 支持格式：`.mp3`、`.m4a`、`.aac`、`.ogg`、`.opus`、`.wav`、`.flac`。
4. 希望固定播放顺序时，在文件名前加序号，例如 `01-youth.m4a`、`02-another.m4a`。

默认显示的是「去掉扩展名的文件名」。想给某首歌改显示名，编辑 `_data/music.yml`：

```yaml
titles:
  youth: 后青春期的诗
  my-second-song: 我的第二首歌
```

`youth` 对应文件 `youth.m4a`；键是文件名去掉扩展名的完整名字，区分大小写。没有配置的曲目会直接把文件名里的 `_` 和 `-` 换成空格显示。

> `assets/music/` 里现有的音频会立即进入歌单；以后上传的新文件也会自动加入，不需要改代码。

---

## 四、设置阅读环境

### 背景和材质

点右上角的**图片图标**。默认选中「跟随文章」，按钮右侧显示本页采用的背景。点任一缩略图可以固定全站背景，点「跟随文章」可取消固定，保留阅读区的材质设置。

#### 用标签指定文章背景

文章头里的 `background` 可以指定场景。留空时按[背景配置](_data/backgrounds.yml)的顺序匹配标签。例如 `tags: [冬天, 圣诞]` 会先匹配六瓣冰晶。读者手选的背景优先。

| 优先顺序 | 场景 | 部分标签 |
| --- | --- | --- |
| 1 | 六瓣冰晶 | 冰晶、雪花、圣诞 |
| 2 | 远山落雪 | 冬天、冬日、雪 |
| 3 | 池底日光 | 文学、河湾镇、夏天 |
| 4 | 极光长夜 | 星空、编程、Go、学习记录 |

在配置中给某一行的 `tags` 添加标签即可扩展匹配。要让某个场景优先，把它的整组 `id`、`title` 和 `tags` 一起移到上面。请保留原来的 `id`，它对应 [着色器](assets/js/scenes.js) 和 [静态图](assets/images/scenes/)。

没有匹配标签时，先用全站默认图片，没有图片则用风吹草浪。浏览器中手动选择的图片、素色、静态草地或动态场景都优先于标签。

#### 阅读和全景

| 背景 | 画面和操作 |
| --- | --- |
| 风吹草浪 | 草叶随风起伏，滚动时视角也会变化。点「展开草地」看全景。 |
| 静态草地 | 保留高清草地图，停止草叶动画。 |
| 素色 | 点色块挑选颜色，自动记住。 |

深色模式会压暗草地，草叶间可以看到萤火。选「静态草地」可让萤火和草叶保持静止。自选图片和素色背景不会出现萤火。

首页和《第八大奇迹》共用[河湾镇插画](assets/images/riverbend.svg)，随主题切换日景和夜景。在文章头部的 YAML 中写入 `cover: riverbend`，就能把这幅图放在标题上方。

点「展开背景」或「展开草地」看全景，点「返回阅读」或按 `Esc` 退出。手机上会降低渲染分辨率和刷新频率。浏览器不支持 WebGL 2 或系统开启「减少动态效果」时，显示对应场景的静态图。

- **选择图片**可用 JPG、PNG、WebP 或 AVIF。图片仅存在当前浏览器。切换到其他背景会替换这项选择，想再用原图时需重新选择。
- **透明度**越高，背景越明显。**模糊度**越高，正文下方的草叶越柔和。两侧仍能看到细节。每种材质分别记住滑杆位置。
- **恢复默认**会清除自选图片和材质调整，恢复「跟随文章」和当前文章的默认材质。

| 材质 | 初始透明度 | 初始模糊度 | 适合 |
| --- | ---: | ---: | --- |
| 纸张 | 5% | 0 px | 长时间读文字 |
| 云母 | 20% | 36 px | 只想透出背景色 |
| 磨砂玻璃 | 32% | 14 px | 想看见草浪起伏 |
| 夹丝玻璃 | 46% | 15 px | 想看见草叶的远近层次和玻璃折光 |

选择**夹丝玻璃**，移动鼠标或在屏幕上滑动，观察压花上的反光。动态草浪使用草叶的位置和高度计算雾度。静态草地和自选图片按画面位置、明暗估算远近。

- **金属丝网**默认开启。关闭后只保留压花纹理。
- **玻璃雨滴**默认关闭。开启后，水珠滑过的地方会短暂变清晰。开启系统的「减少动态效果」后，水珠和光泽保持静止。
- 读长文时可以降低透明度，或者关掉雨滴。点「展开草地」可暂时移开阅读区和玻璃，返回后恢复。

浏览器不支持 WebGL 2 或图片超出设备纹理上限时，会显示简化玻璃。想调整压花、折射或雨滴，可编辑 [wired.js](assets/js/wired.js)。

### 改所有访客的默认背景

上传一张 WebP 图片到 **[assets](assets/)/background.webp**。文件放在 `assets` 这一层，文件名用小写。提交后，跟随文章的读者在首页和没有匹配标签的页面会看到这张图。移走这个文件并重新发布，就恢复默认草浪。

[动态草地脚本](assets/js/meadow.js) 控制草叶、风和画质。[静态草地图](assets/images/meadow.webp) 用于静止模式和动画回退。只替换静态图不会改变动态草地。材质预设在 [wallpaper.js](assets/js/wallpaper.js) 的 `presets`，外观在 [style.css](assets/css/style.css) 的 `#meadow`。

#### 视觉参考

四个主题场景在本地使用 WebGL 2 渲染。雨滴的分层、折射和短暂清雾参考了 Martijn Steinrucken（BigWings）的《Heartfelt》（2017，署名标注为 [CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/)）。这里独立实现水路和光照，未嵌入原作程序或配乐。极光和水池光斑参考了 Hankz 的 Shader 教学，雨滴分层也参考了 Hahn 的解析。

冰晶的分枝与层次参考了 Panteleymonov Aleksandr Konstantinovich 的《Miracle Snowflakes》（2015），飘动的景深参考 Philippe Desgranges 的《Sakura Bliss》。

设计参考链接为 [Xsd3zf](https://www.shadertoy.com/view/Xsd3zf)、[Mdt3Df](https://www.shadertoy.com/view/Mdt3Df)、[7fffWn](https://www.shadertoy.com/view/7fffWn)、[MdfBRX](https://www.shadertoy.com/view/MdfBRX)、[lsVBWy](https://www.shadertoy.com/view/lsVBWy) 和 [ts33DX](https://www.shadertoy.com/view/ts33DX)。

---

## 五、阅读与站点功能

- **搜索**：点右上角放大镜，或按键盘 `/`，搜索标题、标签和正文。
- 点右上角的**太阳或月亮**切换主题。新主题从按下的位置向外展开。键盘操作或开启「减少动态效果」时直接切换。浏览器会记住选择。
- **标签**：`/tags/`，点击标签筛选。
- **归档**：`/archive/`，按年份浏览；可切换「我的收藏」。
- **收藏**：文章卡片和文章页的星标按钮收藏到「归档 → 我的收藏」，仅存在当前浏览器。
- **接着读**：普通文章会记录读到哪，列表里出现「接着读 · xx%」。
- **字号**：普通文章右侧的 `A−` / `A+`，会记住选择。
- **代码复制**：普通文章里的代码块自带「复制代码」按钮。
- **目录**：普通文章写至少两个二级或三级标题，宽屏右侧目录会高亮当前章节；《降噪》使用书签栏里的「目录」。
- **返回顶部、上一篇/下一篇、RSS（`/feed.xml`）**：页面自带。
- **首页选读**：`featured: true` 的文章会在首页顶部展示，并带河湾镇明信片。

### 《降噪》里的操作

- 打开方式：日志 →《降噪》，或直接访问 `/posts/2026/12/27/noise-cancellation/`。
- 「目录」展开章节列表，滚动时章节名同步变化。
- 打开页面尝试以 35% 音量播放《后青春期的诗》。贺卡音乐暂停、卡片合上或离开视口后，仅续播被打断的音乐。
- 「贺卡」跳到卡片；卡片右上角可放大，按 Esc 退出。
- 「字号」可拖动或按一级调节，范围 14–30 px，支持恢复默认。
- 「收起插画」隐藏边栏小人和装饰。
- 左侧/右侧的插画小人是这篇的独占元素，不跟随全站背景设置隐藏。

---

## 六、改站点信息和外观

- 站点标题、描述、作者、分页数量、固定链接格式：`_config.yml`。
- 顶部导航见 _includes/header.html，播放器和背景面板分别见 _includes/music.html、_includes/wallpaper.html 及 assets/js/ 下的同名脚本。
- 底部链接：`_includes/footer.html`。
- 主题色和大部分样式：`assets/css/style.css`。
- 普通文章交互（搜索、主题、目录、收藏、字号、代码复制）：`assets/js/main.js`、`assets/js/reading.js`。
- 《降噪》样式和交互：`assets/laughter/reader.css`、`assets/laughter/reader.js`。
- 草地渲染：`assets/js/meadow.js`。
- 首页的河湾镇插画和明信片：`_layouts/home.html`、`assets/images/riverbend.svg`。

改完后同样提交到 `main` 分支，GitHub Actions 会自动重新生成网站。

---

## 七、目录速查

```text
.
├── _config.yml              # 站点设置
├── _posts/                  # 已发布文章
├── _drafts/                 # 草稿（不发布）
├── _layouts/                # 页面布局（post、home、memory 等）
├── _includes/               # 页头、页脚、文章卡片
├── _data/music.yml          # 音乐显示名
├── assets/
│   ├── gallery/             # 纯照片和视频
│   ├── music/               # 音乐文件，自动生成播放列表
│   ├── images/              # 文章图片、草地、河湾镇插画
│   ├── laughter/            # 《降噪》的样式、交互、边栏插画、贺卡
│   ├── css/style.css        # 全站样式
│   └── js/                  # 全站交互
├── index.html               # 首页
├── pages/                   # 分类、标签、归档、关于、更新日志、使用说明
├── christmas.html           # 圣诞贺卡
├── search.json              # 搜索索引
├── robots.txt               # 爬虫规则
├── GITHUB_USAGE.md          # 本文档
└── .github/workflows/       # GitHub Actions 自动部署
```

---

## 八、本地预览（可选）

需要先安装 Ruby（Windows 建议 RubyInstaller + Devkit）。仓库目前没有 Gemfile，可以直接安装 GitHub Pages 用到的依赖：

```bash
gem install jekyll jekyll-feed jekyll-seo-tag jekyll-sitemap jekyll-paginate
jekyll serve
```

然后访问 <http://localhost:4000>。如果以后添加了 Gemfile，就改用：

```bash
bundle install
bundle exec jekyll serve
```

不装本地环境也没关系，提交到 GitHub 后 Actions 会构建；构建结果以 Actions 页面为准。

---

## 九、部署与排错

推送到 `main` 后，`.github/workflows/jekyll-gh-pages.yml` 会执行构建并部署到 GitHub Pages。

排查顺序：

1. **Actions 页面**：打开仓库顶部的 Actions → 最近一次 workflow → 查看失败步骤的红色日志。
2. **front matter**：`---` 必须成对；字段冒号后要有空格；含特殊符号的值用引号；`tags` 用数组写法。
3. **文件名**：文章必须放在 `_posts/`，并以 `YYYY-MM-DD-` 开头。
4. **Liquid / HTML**：检查 Liquid 的 `if`、`for` 标签是否成对；特殊页的 HTML 标签是否闭合。
5. **音乐**：确认文件在 `assets/music/`，格式受支持；显示名在 `_data/music.yml` 中。
6. **缓存**：部署成功后按 `Ctrl + F5` 强制刷新；手机端可以清除站点缓存或换无痕窗口。
7. **背景设置**：背景和材质只存在浏览器里，其他设备看不到是正常的；需要全站默认图片时请看[背景和材质](#背景和材质)。

---

**误改了文件时**，打开文件的 **History**，查看改动前的原文。回到 `main` 只还原误改的部分，重新提交并检查部署结果。

## 十、常用 Markdown 速查

| 效果 | 写法 |
| --- | --- |
| 二级标题 | `## 小标题` |
| 粗体 | `**粗体**` |
| 行内代码 | `` `code` `` |
| 代码块 | 三个反引号包住代码，第一行可写语言名 |
| 链接 | `[文字](https://example.com)` |
| 引用 | `> 引用内容` |
| 列表 | `- 条目` |
| 分割线 | `---` |
| 图片 | `![说明](/assets/images/图片.png)` |
| 表格 | `\| 列 1 \| 列 2 \|` + 分隔行 |

如需核对 GitHub 页面上的按钮，可查阅官方说明 [创建文件](https://docs.github.com/zh/repositories/working-with-files/managing-files/creating-new-files)、[上传文件](https://docs.github.com/zh/repositories/working-with-files/managing-files/adding-a-file-to-a-repository) 和 [查看工作流记录](https://docs.github.com/zh/actions/monitoring-and-troubleshooting-workflows/monitoring-workflows/viewing-workflow-run-history)。
