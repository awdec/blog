# 写作指南

[项目首页](../README.md) · [开发与维护](maintenance.md)

## 新建文章

1. 在 [文章目录](../src/content/posts/) 的 `algorithm/` 或 `ml/` 下新建一个目录，将对应的 [算法模板](../templates/algorithm.md) 或 [机器学习模板](../templates/ml.md) 复制为 `index.md`。
2. 目录名使用小写英文字母、数字和单个连字符。以 `algorithm/shortest-path/index.md` 为例，文章地址为 `/blog/algorithm/shortest-path/`。不要在 frontmatter 中设置 `slug`。发布后改目录名会改变文章地址。
3. 填写标题、摘要、日期、标签和类型。写作时保留 `draft: true`。运行 `npm run dev`，在 [本地博客](http://localhost:4321/blog/) 查看保存后的效果。

## 文章字段

```yaml
---
title: "单源最短路的松弛操作"
description: "用一个小图说明距离数组怎样更新。"
published: "2026-12-31"
tags: ["图论", "最短路"]
kind: "算法专题"
draft: true
---
```

上例六个字段必填。日期请替换为计划发布日期，标签至少填写一个。完整校验规则见 [content.config.ts](../src/content.config.ts)。

| 可选字段 | 用途 |
| --- | --- |
| `updated`、`series`、`seriesOrder` | 更新日期、系列名、从 1 开始的篇序 |
| `cover`、`coverAlt` | 封面及描述。无封面时分享卡片使用频道默认图和对应描述 |
| `platform`、`problemId`、`problemUrl`、`rating` | 题目来源、题号、题目链接、难度 |
| `contest`、`contestDate`、`timeComplexity`、`spaceComplexity` | 比赛及日期、时间和空间复杂度 |
| `direction`、`paperUrl`、`paperYear`、`repoUrl`、`reproductionStatus`、`environment` | 研究方向、论文、代码与复现实验信息 |

算法频道可按标签、来源和难度筛选，机器学习频道可按方向、类型和年份筛选。沿用已有标签和字段写法，避免同一主题分散在多个筛选项中。

## 正文与配图

- 用二、三级标题组织目录。四级标题也有锚点。行内公式用 `$...$`，独立公式用 `$$...$$`。代码块标注语言，例如 `cpp` 或 `python`。
- 正文插图与文章放在同一目录中，单独一段写 `![图 1：松弛后的距离](./figure.svg)`。替代文本也会用作图注。
- 站内封面放在 `public/` 下。例如 `public/images/example.png` 对应 `cover: "/images/example.png"`，已有 `/blog/` 前缀的站内路径也可使用。封面支持 HTTP(S) 地址。分享图优先用 PNG、JPEG 或 WebP。
- 需要交互演示时使用 `index.mdx`，在 frontmatter 后导入组件并使用 `client:visible`。参考 [扩散模型示例](../src/content/posts/ml/diffusion-forward/index.mdx)。

## 提示框与折叠块

提示框使用普通的 Markdown 引用语法，`.md` 与 `.mdx` 都支持。类型关键字不区分大小写，可在关键字后同一行写自定义标题；不写标题时使用默认中文标题。

```markdown
> [!NOTE]
> 注意内容……

> [!TIP] 小技巧
> 支持多行内容、列表、公式与行内代码。
```

支持的类型：`NOTE`（注意）、`TIP`（提示）、`IMPORTANT`（重要）、`WARNING`（警告）、`CAUTION`（危险/谨慎）。也兼容中文关键字 `注意`、`提示`、`重要`、`警告`、`危险`。

折叠块使用原生 `<details>` / `<summary>`，无需 JavaScript，同样适用于 `.md` 与 `.mdx`。HTML 标签之间请保留空行，以便内部 Markdown 正常渲染：

```markdown
<details>
<summary>点击展开证明</summary>

这里可以继续写 Markdown，包括公式 $x_t$、列表和代码块。

</details>
```

## 系列文章

在 frontmatter 中填写 `series` 和 `seriesOrder` 后，文章页会自动生成系列导航卡，按篇序列出同一频道中同一系列的文章，并标出当前篇序。同一系列请使用完全一致的系列名。

## 阅读辅助

文章页会自动提供字号调节（小 / 中 / 大，选择保存在浏览器本地）与返回顶部按钮，无需在正文中额外书写。

## 发布与可见性

| 构建方式 | 已到期的公开文章 | 普通草稿 | 未来文章 | 原型文章 |
| --- | :---: | :---: | :---: | :---: |
| `npm run dev` | ✓ | ✓ | ✓ | ✓ |
| `npm run build:prototype` | ✓ | — | — | ✓ |
| `npm run build` | ✓ | — | — | — |

准备发布时将 `draft` 改为 `false`，确认没有设置 `prototype: true`。发布日按北京时间判断，未来日期到期后需重新构建。按 [发布前确认](../README.md#发布前确认) 预览正式版本，再连同配图一起提交。

**草稿标记只控制站点收录。** 公开仓库中的草稿源码可被读取，`public/` 中的文件也会直接复制到站点。请勿提交私密内容。
