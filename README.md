# awdec 技术博客

面向算法竞赛选手与机器学习学习者的中文技术博客：Astro 静态站点 + React Islands + Motion，包含「算法竞赛 · 数字终端」与「机器学习 · 未来实验室」两个独立频道。

项目计划与验收记录见 [BLOG_DEVELOPMENT_PLAN.md](./BLOG_DEVELOPMENT_PLAN.md)。当前进度：M0 部署基线、M1 双频道可交互原型、M2 真实文章与阅读体验、M3 筛选与搜索、M4 本地回归与性能验证（跨浏览器、子路径、Lighthouse）。GitHub Pages 线上发布与个人主页外链待执行。

## 环境

- Node.js `24.22.1`（见 `.node-version`），npm `11.x`
- 包管理器：npm（提交 `package-lock.json`）

## 命令

```bash
npm ci                   # 安装锁定依赖
npm run dev              # 开发服务器（草稿、未来文章与原型测试数据全部可见）
npm run check            # astro check
npm run build            # 生产构建（仅公开文章，排除草稿、未来文章与原型数据）
npm run build:prototype  # 原型构建（公开文章 + 原型测试数据，不含普通草稿与未来文章）
npm run preview          # 预览 dist（默认 http://localhost:4321/blog/）
npm run test:unit        # 可见性规则单元测试（ID、北京时间跨日、三种模式）
npm run check:dist       # 生产产物检查（处理 BOM/YAML；页脚标识元素、路由、内容哈希、来源映射与分享图元信息/格式强制校验，隐藏文本与 SVG 分享图仅警告）
npm run test:e2e         # 原型构建 + Playwright 端到端测试（含 dev 保存刷新检查）
npm run test:compat      # 原型构建 + 跨浏览器回归（Chromium/Firefox/WebKit × 360/390/768/1440 布局与键盘）
node scripts/generate-og.mjs  # 根据 src/lib/brand.ts 生成站点图标及三张 1200×630 分享图（需本机 Chrome 或 Edge）
npm test                 # test:unit + test:e2e
```

所有站内路径都带 `/blog/` 基路径，本地访问入口为 `http://localhost:4321/blog/`。线上地址为 `https://awdec.online/blog/`：个人主页仓库（`awdec.github.io`）绑定了自定义域 `awdec.online`，GitHub Pages 会把 `https://awdec.github.io/blog/` 自动 301 跳转到 `https://awdec.online/blog/`，博客直接复用该自定义域，无需在本仓库配置 CNAME 或自定义域，也不影响个人主页；若个人主页仓库以后移除该自定义域，需要把 `astro.config.mjs` 的 `site` 与 `scripts/check-dist.mjs` 的 `SITE_ORIGIN` 改回 `https://awdec.github.io`。端到端测试使用独立端口（预览 `4329`、dev `4330`），compat 使用预览端口 `4331`。预览服务器为单实例：运行 `test:e2e`、`test:compat` 或另起预览前，先停止本机其他 `npm run preview`。`test:compat` 需要 Playwright 的 Firefox 与 WebKit（`npx playwright install firefox webkit`），Chromium 使用本机 Chrome 或 Edge。

## 筛选与搜索

- 算法频道可选标签、来源和难度，机器学习频道可选方向、类型和论文年份。多个条件取交集，复制当前 URL 可分享筛选结果。文章末尾提供同频道的较早和较新文章。
- 点击导航栏搜索或按 Ctrl/Cmd + K 打开搜索框，Esc 关闭。按 Enter 进入 `/blog/search/?q=最短路`，可选 `channel=algorithm` 或 `channel=ml`。
- `npm run dev` 使用本地内容的简单文本匹配，包含草稿。验证 Pagefind 分词和排序请用 `npm run build:prototype` 或 `npm run build` 后运行 `npm run preview`。只有构建出的文章会加入索引。没有文章时跳过索引。
- 订阅地址为 `/blog/rss.xml`，站点地图为 `/blog/sitemap.xml`。页面均输出 canonical、Open Graph 与 Twitter 分享预览元信息（文章页 `og:type=article`，`twitter:card=summary_large_image`）。分享图统一为绝对 URL：首页、算法频道、机器学习频道分别使用 `public/og/default.png`、`algorithm.png`、`ml.png`；文章有 `cover` 时使用封面图片，否则回退所属频道默认图（无封面时 `coverAlt` 不参与分享描述）。`withBase()` 对已包含 `/blog/` 前缀的站内路径原样返回；`check:dist` 会校验每页 `og:image` 与 `twitter:image` 一致且站内分享图片真实存在。部署前使用 `npm run build` 和 `npm run check:dist`，避免上传演示产物。

## 内容可见性

`src/lib/content-rules.ts` 定义三种模式（由 `astro.config.mjs` 的 `PROTOTYPE_DEMO` 与 `astro dev` 决定）：

| 模式 | 公开文章 | 原型测试数据（`prototype: true`） | 普通草稿 | 未来日期文章 | 页脚标识 |
| --- | :---: | :---: | :---: | :---: | --- |
| 本地开发 `npm run dev` | 可见 | 可见 | 可见 | 可见 | 开发模式 · 含草稿与原型测试数据 |
| 原型演示 `npm run build:prototype` | 可见 | 可见 | 隐藏 | 隐藏 | 原型演示 · 测试数据不参与发布 |
| 生产发布 `npm run build` | 可见 | 隐藏 | 隐藏 | 隐藏 | 无 |

- 发布时间按北京时间（`Asia/Shanghai`）当天判断：`published` 等于当天即可见。`draft: true` 的普通文章不会进入原型构建与生产构建；`prototype: true` 的文章只用于本地演示，永远不会进入生产构建。
- 可见性过滤发生在内容加载器写入 store 之前（`src/content.config.ts`）：隐藏文章的页面、MDX 模块、相对路径图片与组件脚本都不会进入构建图；即使先运行 `build:prototype` 再运行 `build`，产物中也不会残留原型资源。
- `src/content/posts/` 下当前 4 篇文章均为原型测试数据（`draft: true` + `prototype: true`），生产构建只生成门户、两个频道空列表、搜索和 404 共 5 个 HTML 页面，另生成 RSS 和站点地图。
- 发布工作流 `.github/workflows/deploy.yml` 额外以仓库变量 `PUBLISH_ENABLED=true` 为前提，默认不会发布到 GitHub Pages；`ci.yml` 依次执行类型检查、单元测试、生产构建与 `check:dist` 产物检查。自动部署固定检出触发工作流提交的 SHA（`inputs.ref || github.sha`），`pages: write` 与 `id-token: write` 仅授予 `deploy` 任务（`build` 仅有 `contents: read` + `pages: read`）；需要从上次正常提交重新部署时，手动触发 Deploy to GitHub Pages 并在 `ref` 输入提交 SHA、分支或标签。

## 发布前检查

1. 停止本机其他预览进程，依次运行 `npm run check`、`npm run test:unit`、`npm run test:e2e`、`npm run test:compat`。
2. 运行 `npm run build` 与 `npm run check:dist`，确认仅公开文章进入产物与搜索索引，空频道显示明确空状态。
3. 推送到 `main`，在仓库 Settings → Pages → Source 选择 GitHub Actions，并在 Settings → Variables 设置 `PUBLISH_ENABLED=true`，由 Deploy to GitHub Pages 工作流发布；博客沿用个人主页仓库的自定义域 `awdec.online`（不要在本仓库设置 CNAME 或自定义域），线上地址 `https://awdec.online/blog/`，冒烟通过后再在个人主页添加 Blog 外链。

## 写作流程

1. 从 `templates/algorithm.md` 或 `templates/ml.md` 复制模板到 `src/content/posts/{algorithm,ml}/{slug}/index.md`。目录名必须是英文小写短横线（如 `dijkstra-heap`），频道与 slug 由目录推导，禁止在 frontmatter 写 `slug`。
2. 配图放在文章同目录，用相对路径引用：`![图 1：说明配图内容。](./figure.svg)`。构建时会自动优化图片地址并包成带图注的 `<figure>`，点击可放大。
3. 需要交互演示时把文件改名为 `index.mdx`，在 frontmatter 之后 `import` 岛屿组件并使用 `client:visible`（示例见 `src/content/posts/ml/diffusion-forward/index.mdx`）。只有该文章会加载对应脚本。
4. 运行 `npm run dev`，草稿在本地直接可见；修改 Markdown 保存后页面自动刷新。检查公式、代码复制、图片、目录与手机排版后，把 `draft` 改为 `false`。
5. 运行 `npm run check`、`npm run build`、`npm run preview` 验证生产结果。未来日期文章到期后需要重新构建。公开仓库中的草稿源码仍然可见，私密内容勿提交。

### 可选 frontmatter 字段

公共必填：`title`、`description`、`published`（YYYY-MM-DD）、`tags`、`draft`、`kind`；`prototype` 默认 `false`。

- 通用：`updated`、`cover`（站内路径或 http(s) URL）、`coverAlt`、`series`、`seriesOrder`。
- 算法：`platform`、`problemId`、`problemUrl`、`rating`、`contest`、`contestDate`、`timeComplexity`、`spaceComplexity`。
- 机器学习：`direction`、`paperUrl`、`paperYear`、`repoUrl`、`reproductionStatus`、`environment`。

## 阅读体验

- 粘性目录（≥1060px）与窄屏可收起目录：由 `render(entry)` 的 `headings` 生成 h2/h3 两级结构，点击平滑定位并用 `replaceState` 同步 URL 哈希（不新增历史记录），滚动时高亮当前章节并更新顶部阅读进度条；滚动到底部时高亮最后章节。
- 返回频道：列表卡片进入文章时把来源和滚动位置写入 `history.state`，点击返回优先使用 `history.back()` 恢复列表滚动位置且不新增历史记录；浏览器后退/前进、直达文章或从其他文章跳转时均能回到当前文章所属频道。
- 标题锚点：h2–h4 自动生成稳定 ID 与 `#` 锚点链接（`src/lib/rehype-content.mjs`）。
- 公式、代码、表格：KaTeX 构建时渲染；Expressive Code 提供高亮与复制按钮；长公式、宽表格与长代码各自横向滚动，整页不横向溢出。
- 图片：独立图片转为 `<figure>` + 图注，JS 可用时通过 `<dialog>` 放大预览（Esc / 遮罩 / 按钮关闭）；关闭 JavaScript 后仍能阅读正文、公式、代码与配图，且不会出现失效按钮。

## 目录

```text
src/
  content.config.ts            文章集合与字段校验
  content/posts/{algorithm,ml}/ 每篇文章独立目录（index.md 或 index.mdx 与配图）
  lib/content-rules.ts         ID 解析、北京时间日期、三种模式可见性（纯函数，可单测）
  lib/posts.ts                 文章取数、排序、阅读时长
  lib/toc.ts                   目录树生成
  lib/rehype-content.mjs       标题 ID/锚点与图片 figure 化
  lib/url.ts                   带 /blog/ 基路径的链接拼接
  lib/xml.ts                   RSS 与站点地图的 XML 转义与响应
  layouts/BaseLayout.astro     公共骨架、分享预览元信息、ClientRouter、返回历史/阅读进度/目录/放大预览脚本
  components/shared/           SiteHeader、Filters
  components/article/          TableOfContents
  components/algorithm/        AlgorithmCard（紧凑单列、切角卡片）
  components/ml/               MlCard（宽松圆角卡片）
  islands/ChannelStage.tsx     双频道 SVG 主视觉与切换动画
  islands/NoiseScheduleDemo.tsx 扩散前向加噪交互演示（client:visible 按需加载）
  pages/                       门户、频道列表、文章详情、搜索、RSS、站点地图和 404
  styles/global.css            Tailwind v4 + 频道主题变量 + 正文/目录/图片预览样式
  styles/discovery.css         搜索框、筛选器、结果与前后篇样式
templates/                     算法与机器学习写作模板（不参与构建）
tests/visibility.mjs           可见性规则单元测试
tests/e2e.mjs                  原型与 dev 端到端测试
tests/compat.mjs               跨浏览器布局与键盘回归（Chromium/Firefox/WebKit）
scripts/build-prototype.mjs    原型构建脚本
scripts/index-search.mjs       Pagefind 搜索索引生成（空库跳过并清理旧索引）
scripts/check-dist.mjs         生产产物隔离检查
scripts/generate-og.mjs        生成 public/og/ 下的默认分享图
public/og/                     首页、算法、机器学习三张 1200×630 默认分享图
```
