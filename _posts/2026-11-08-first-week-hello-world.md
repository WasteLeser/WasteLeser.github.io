---
art: terminal
image: /assets/images/series/terminal.webp
title: "第一周学习记录：Hello World"
date: 2026-11-08 06:18:00 +0800
categories: [notes]
tags: [学习记录, Markdown, Go]
description: 注册 GitHub、学习 Markdown、搭建 GitHub Pages 博客，以及 Go 切片和字符串的第一次练习。
---

## 你好，visitor

第一周主线任务记录。

- [x] 注册 [GitHub](https://github.com/WasteLeser)、ChatGPT 账号并成功访问
- [x] 学会使用 Clash Verge 科学上网
- [x] 学习 Markdown 的写法，重点关注代码块、多级标题、列表、加粗、删除线……
- [x] 用 Markdown 写个人博客，并通过 GitHub Pages 部署
- [x] 学习 Go 的数组、切片

![第一周的图片]({{ '/assets/images/first-week.png' | relative_url }})

## Markdown 练习

学习的 ~~非常好~~ 还算可以。

`int main(void)`

### 标题

#### 标题

- 你好
- **你好**
- ***你好***

> 引用下
>
> `printf("Hello visitor")`

| 类型 | 内容 1 | 内容 2 | 内容 3 |
| --- | --- | --- | --- |
| 网站 | [bilibili](https://www.bilibili.com/) | [知乎](https://www.zhihu.com/) | [GitHub](https://github.com) |
| 字符串 | 请输入文本 | 请输入文本 | 广告位招租 |

## Go 练习

### 切片

给定 `s := make([]byte, 5)`，`len(s)` 和 `cap(s)` 分别是多少？令 `s = s[2:4]` 后呢？

> 回答：`len(s)` 和 `cap(s)` 均为 5；切片后 `len(s)` 为 2，`cap(s)` 为 3。

### 字符串长度

比较字符串 `"hello，世界"` 的长度和 `for range` 该字符串的循环次数。

> 回答：`len("hello，世界")` 为 14，字符长度为 8，`for range` 循环 8 次。

```go
fmt.Println(len("hello，世界"))
```

扩展学习内容未完全完成，继续加油。
