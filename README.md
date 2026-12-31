# awdec 技术博客

面向算法竞赛选手与机器学习学习者的中文技术博客：Astro 静态站点 + React Islands + Motion，包含「算法竞赛 · 数字终端」与「机器学习 · 未来实验室」两个独立频道。

项目计划与验收记录见 [BLOG_DEVELOPMENT_PLAN.md](./BLOG_DEVELOPMENT_PLAN.md)。当前进度：M0 部署基线 + M1 双频道可交互原型。

## 环境

- Node.js `24.22.1`（见 `.node-version`），npm `11.x`
- 包管理器：npm（提交 `package-lock.json`）

## 命令

```bash
npm ci                 # 安装锁定依赖
npm run dev            # 开发服务器（含草稿与原型测试数据）
npm run check          # astro check
npm run build          # 生产构建（仅公开文章，排除草稿与原型数据）
npm run build:prototype # 原型构建（本地演示用，包含 prototype 测试数据）
npm run preview        # 预览 dist（默认 http://localhost:4321/blog/）
npm run test:e2e       # 原型构建 + Playwright 冒烟测试（Windows 使用本机 Edge）
```

所有站内路径都带 `/blog/` 基路径，本地访问入口为 `http://localhost:4321/blog/`。

## 原型测试数据的隔离

- `src/content/posts/` 下的 4 篇测试文章同时标记 `draft: true` 与 `prototype: true`。
- `src/lib/posts.ts` 仅在 `astro dev` 或 `PROTOTYPE_DEMO=1`（`npm run build:prototype`）时展示它们；生产构建 `npm run build` 永远不会生成这些页面。
- 发布工作流 `.github/workflows/deploy.yml` 额外以仓库变量 `PUBLISH_ENABLED=true` 为前提，默认不会发布到 GitHub Pages；`ci.yml` 只做检查与构建。

## 目录

```text
src/
  content.config.ts          文章集合与字段校验
  content/posts/{algorithm,ml}/  每篇文章独立目录（index.md）
  lib/                       url 拼接、频道配置、文章过滤排序
  layouts/BaseLayout.astro   公共骨架、ClientRouter、返回/滚动恢复脚本
  components/shared/         SiteHeader
  components/algorithm/      AlgorithmCard（紧凑单列、切角卡片）
  components/ml/             MlCard（宽松圆角卡片）
  islands/ChannelStage.tsx   双频道 SVG 主视觉与切换动画
  pages/                     门户、频道列表、文章详情、404
  styles/global.css          Tailwind v4 + 频道主题变量 + 正文样式
tests/e2e.mjs                原型端到端冒烟测试
```
