# 河湾镇来信

[打开博客](https://wasteleser.github.io/)　[修改与使用说明](GITHUB_USAGE.md)　[读者指南](https://wasteleser.github.io/guide/)　[部署记录](https://github.com/WasteLeser/WasteLeser.github.io/actions)

| 想做什么 | 从哪里开始 |
| --- | --- |
| 上传文章封面 | [上传同名图片](https://github.com/WasteLeser/WasteLeser.github.io/upload/main/assets/covers) · [命名示例](GITHUB_USAGE.md#上传文章封面) |
| 改首页字幕和以太独白 | [场景顺序与独白](_data/ether.yml) · [原文摘录](_data/fragments.yml) |
| 换首页封面、明信片、唱片图或阅读背景 | [上传图片](https://github.com/WasteLeser/WasteLeser.github.io/upload/main/assets/images/fields)，再改 [appearance.yml](_data/appearance.yml) |
| 改开场文字，或关闭解码动画 | [appearance.yml](_data/appearance.yml) 的 `lines`、`intro`（开场）与 `decode`（逐段解码） |
| 发文章 | 从 [模板](_drafts/) 复制，按 `年-月-日-短名.md` [新建文章](https://github.com/WasteLeser/WasteLeser.github.io/new/main/_posts) |
| 改近况、菜单或地图 | [近况](_data/now.yml)　[导航](_data/navigation.yml)　[地点](_data/places.yml) |
| 加音乐或影像 | [曲库](assets/music/)　[曲名](_data/music.yml)　[照片和视频](assets/gallery/) |
| 管理记忆暗房 | [影像目录](assets/gallery/) |
| 改随身唱机的文字和排版 | [音乐区](_includes/music/listening.html)　[样式](assets/css/disc.css) |
| 改电台摘录 | [fragments.yml](_data/fragments.yml) |

**改好后提交到 `main`**，等 GitHub Actions 的部署任务成功。图片菜单可分别调整动态封面、开场、逐段解码、失真和高光。“更换封面”和“选择背景图”只改变当前浏览器。

日常内容放在 [`_posts`](_posts/) 和 [`_data`](_data/)。独立页面在 [`pages`](pages/)，模板在 [`_layouts`](_layouts/) 和 [`_includes`](_includes/)，样式和脚本在 [`assets`](assets/)。
