# awdec 技术博客

[博客首页](https://awdec.online/blog/) · [算法竞赛](https://awdec.online/blog/algorithm/) · [机器学习](https://awdec.online/blog/ml/) · [搜索](https://awdec.online/blog/search/) · [RSS](https://awdec.online/blog/rss.xml)

第一阶段（M0–M4）已于 2026-12-31 完成并上线。首版标签 `v1.0.0` 对应提交 `6b3e297`。站点使用 Astro 静态构建，通过 GitHub Pages 发布到 `awdec.online/blog/`。

## 从这里开始

| 要做什么 | 入口 |
| --- | --- |
| 新建文章、插图、写公式、发布草稿 | [写作指南](docs/writing.md) · [算法模板](templates/algorithm.md) · [机器学习模板](templates/ml.md) |
| 修改页面、运行测试、检查生产包 | [开发与维护](docs/maintenance.md) |
| 发布、回滚或调整域名 | [部署与回滚](docs/maintenance.md#部署与回滚) |
| 回顾首版设计、测试记录和历史决策 | [第一阶段归档](docs/archive/README.md) |

## 本地预览

使用 Node.js `24.22.1`（见 [.node-version](.node-version)）和 npm 11.x。在仓库根目录运行：

```bash
npm ci
npm run dev
```

打开 [localhost:4321/blog/](http://localhost:4321/blog/)。开发服务器会显示草稿、未来文章和演示文章，保存后自动刷新。

## 发布前确认

```bash
npm run check
npm run build
npm run check:dist
npm run preview
```

核对文章、图片与搜索结果，再将准备发布的变更推送到 `main`。**原型构建和浏览器测试也会写入 `dist/`**，本地验证正式版本时请最后执行生产构建。
