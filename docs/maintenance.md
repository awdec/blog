# 开发与维护

[项目首页](../README.md) · [写作指南](writing.md) · [第一阶段归档](archive/README.md)

## 环境与命令

使用 [.node-version](../.node-version) 指定的 Node.js 和 npm 11.x。依赖版本由 `package-lock.json` 锁定。以下命令均在仓库根目录执行。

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

## 选择测试范围

- **文章改动**：运行 `npm run check`、`npm run build` 和 `npm run check:dist`。用 `npm run preview` 检查正文、图片、公式、代码块与搜索。
- **页面或交互改动**：运行 `npm test`，覆盖单元测试及 Chrome 或 Edge 端到端测试。改动布局、键盘操作或导航时再运行 `npm run test:compat`。首次运行兼容性测试前使用 `npx playwright install firefox webkit` 安装对应浏览器。
- **发布前回归**：依次执行类型检查、单元测试、端到端测试与兼容性测试。最后重新执行生产构建及产物检查。浏览器测试使用原型文章，保留仓库中的四篇测试样例。

预览服务器为单实例。先停止已有的 `npm run preview`，再依次运行浏览器测试。端到端测试默认使用预览端口 `4329`、开发端口 `4330`，兼容性测试使用 `4331`。

## 部署与回滚

[生产站点](https://awdec.online/blog/) 使用 GitHub Pages。仓库的 Pages 发布源为 GitHub Actions，发布开关为仓库变量 `PUBLISH_ENABLED=true`。

1. [CI](../.github/workflows/ci.yml) 在推送和拉取请求时执行依赖安装、类型检查、单元测试、生产构建和产物检查。浏览器回归由本地运行。
2. 推送到 `main` 后，[发布工作流](../.github/workflows/deploy.yml) 在开关开启时检出触发提交的 SHA，检查并上传 `dist/`。只有部署任务拥有 Pages 写权限。若推送时开关关闭，开启后可手动触发工作流。
3. 发布后检查首页、两个频道、文章直达和刷新、搜索、[RSS](https://awdec.online/blog/rss.xml)、[站点地图](https://awdec.online/blog/sitemap.xml) 和不存在路径的 404 响应。没有公开文章时应显示空状态，搜索页不会加载索引。

**回滚**：从此前成功的部署记录中找到目标提交，在 Actions 中手动运行 **Deploy to GitHub Pages**，将完整提交 SHA 填入 `ref`。该输入也支持分支或标签，留空使用触发提交。确认部署成功并重复线上检查。重新部署不会改变 `main`，下一次推送前仍需修正分支上的问题。

## 域名与品牌

当前博客复用个人主页仓库绑定的 `awdec.online`，本仓库未单独配置 CNAME。博客基路径为 `/blog/`。若以后调整域名或路径，同步核对以下位置：

| 位置 | 需要核对的内容 |
| --- | --- |
| [astro.config.mjs](../astro.config.mjs) | `site`、`base`、生产链接的来源 |
| [url.ts](../src/lib/url.ts) | 站内路径拼接和个人主页外链 |
| [check-dist.mjs](../scripts/check-dist.mjs) | `SITE_ORIGIN` 和 `SHARE_BASE`，站内分享图的路径及格式检查 |
| [generate-og.mjs](../scripts/generate-og.mjs) | 分享图中印出的地址，改后重新生成图片 |
| [端到端测试](../tests/e2e.mjs) 和 [兼容性测试](../tests/compat.mjs) | 测试入口与路径断言 |

导航栏、标签页图标与分享图使用 [brand.ts](../src/lib/brand.ts) 的 AW 路径。改动后运行 `node scripts/generate-og.mjs`，将 `public/favicon.svg` 与 `public/og/` 下三张图片一并提交。文章分享图优先使用封面，其余使用对应频道或首页的默认图。

## 搜索与内容隔离

开发模式使用简单文本匹配，可检索草稿。验证 Pagefind 分词、排序和频道过滤时，先执行原型或生产构建，再运行预览。按 Ctrl/Cmd + K 打开搜索，Esc 关闭。可用 `/blog/search/?q=最短路&channel=algorithm` 验证分享链接。

[内容加载器](../src/content.config.ts) 在写入内容集合前过滤隐藏文章。[文章取数](../src/lib/posts.ts) 统一处理可见性和排序。[索引脚本](../scripts/index-search.mjs) 只处理带正文标记的文章页。空库跳过索引，发现旧索引残留时构建失败。生产检查还会核对索引数量、隐藏资源、RSS、站点地图及分享图。

## 阅读体验

- 粘性目录（≥1060px）与窄屏可收起目录：由 `render(entry)` 的 `headings` 生成 h2/h3 两级结构，点击平滑定位并用 `replaceState` 同步 URL 哈希（不新增历史记录），滚动时高亮当前章节并更新顶部阅读进度条；滚动到底部时高亮最后章节。
- 返回频道：列表卡片进入文章时把来源和滚动位置写入 `history.state`，点击返回优先使用 `history.back()` 恢复列表滚动位置且不新增历史记录；浏览器后退/前进、直达文章或从其他文章跳转时均能回到当前文章所属频道。
- 标题锚点：h2–h4 自动生成稳定 ID 与 `#` 锚点链接（`src/lib/rehype-content.mjs`）。
- 公式、代码、表格：KaTeX 构建时渲染；Expressive Code 提供高亮与复制按钮；长公式、宽表格与长代码各自横向滚动，整页不横向溢出。
- 图片：独立图片转为 `<figure>` + 图注，JS 可用时通过 `<dialog>` 放大预览（Esc / 遮罩 / 按钮关闭）；关闭 JavaScript 后仍能阅读正文、公式、代码与配图，且不会出现失效按钮。
- 内容组件：`src/lib/rehype-callout.mjs` 把 `> [!NOTE|TIP|IMPORTANT|WARNING|CAUTION]` 引用转换为明暗主题适配的 Callout 提示框（`.md` 与 `.mdx` 通用）；原生 `<details>` 折叠块有统一样式；系列文章按 `series`/`seriesOrder` 自动生成同频道导航卡。
- 阅读辅助：文章页提供字号调节（小/中/大，保存在 `localStorage` 的 `awdec:reading-size`，刷新与站内导航后保持）和滚动到一定距离后出现的返回顶部按钮；无 JavaScript 时字号控件与返回顶部按钮保持隐藏。

## 主题（白天 / 夜晚）

- 首次访问默认跟随系统 `prefers-color-scheme`，可通过页眉的太阳/月亮按钮手动切换；手动选择保存在 `localStorage` 的 `awdec:theme`，刷新和站内导航后保持；未手动选择时随系统偏好切换。无 JavaScript 时回退为夜晚模式。
- 两套配色集中在 [global.css](../src/styles/global.css)：`:root` 是夜晚模式（原暗色主题），`html[data-theme="light"]` 是白天模式；`[data-channel="algorithm"]`、`[data-channel="ml"]` 定义频道色，门户页内嵌的频道卡片复用同一组变量。新增颜色请使用变量（`--bg`、`--surface`、`--ink`、`--muted`、`--line`、`--accent`、`--on-accent`、`--scrim` 等），避免写死暗色字面量。
- Expressive Code 在 [astro.config.mjs](../astro.config.mjs) 使用 `github-dark` / `github-light` 双主题，按 `html[data-theme]` 切换；`ChannelStage` 主视觉与门户频道图标通过 `--algo`、`--ml`、`--ml-2` 适配主题。`meta[name="theme-color"]` 随频道与主题更新。
- 标题（`h1`–`h3`）使用 `--app-font-display` 衬线字体栈（Noto Serif SC / 思源宋体 / 宋体等），正文、元信息与界面小字保持无衬线；背景与卡片不使用径向光晕或彩色投影。
- 分享图（`public/og/`）与正文中的 SVG 配图保持自身配色，不随主题切换。

## 目录

```text
src/
  content.config.ts            文章集合与字段校验
  content/posts/{algorithm,ml}/ 每篇文章独立目录（index.md 或 index.mdx 与配图）
  lib/brand.ts                 AW 标志矢量路径
  lib/content-rules.ts         ID 解析、北京时间日期、三种模式可见性（纯函数，可单测）
  lib/posts.ts                 文章取数、排序、阅读时长
  lib/toc.ts                   目录树生成
  lib/rehype-content.mjs       标题 ID/锚点与图片 figure 化
  lib/rehype-callout.mjs       Markdown 引用提示框转换（Callout）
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
scripts/index-search.mjs       Pagefind 搜索索引生成（空库跳过并检查残留）
scripts/check-dist.mjs         生产产物隔离检查
scripts/generate-og.mjs        生成站点图标和默认分享图
public/og/                     首页、算法、机器学习三张 1200×630 默认分享图
```
