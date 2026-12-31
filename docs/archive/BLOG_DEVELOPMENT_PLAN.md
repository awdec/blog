# awdec 技术博客开发计划

版本 2.3 · 2026-12-31 · 状态：M0–M4 完成并已部署到 https://awdec.online/blog/，v1.0.0 标签与个人主页外链待收尾

> 本文件可单独迁移。本文件已放入博客仓库根目录，按 M0 → M4 推进；个人主页继续承担个人介绍、项目和竞赛经历展示，博客上线后仅需添加外链。

## 1. 项目目标与范围

建设一个面向算法竞赛选手与机器学习学习者的中文技术博客。读者能在两个风格鲜明的频道中快速找到文章、阅读推导、复制代码并返回原来的浏览位置。作者日常只需编辑 Markdown，保存即可在本地预览。

**已确定**：路线 A，Astro + React + Motion；一个博客、两个独立频道；视觉采用「数字终端 × 神经网络」。优先打磨频道切换、文章展开与长文阅读。

**实施默认值**：独立仓库 `awdec/blog`，GitHub Pages 发布到 `https://awdec.online/blog/`（最初按 `https://awdec.github.io/blog/` 设计，上线时随个人主页仓库的自定义域 `awdec.online` 调整；`awdec.github.io/blog/` 会自动 301 跳转），使用 npm 和 TypeScript。仓库名、路径、颜色与动画时长可在原型评审时调整。下文链接路径均相对于博客根目录。

**首版范围**：门户、双频道列表、文章页、标签筛选、搜索、目录、分享链接、移动端和静态部署。首版暂缓登录、评论、数据库、在线判题、AI 检索、Three.js、第三频道和独立后台。保留 MDX 扩展点，不提前引入整套可视化依赖。

## 2. 页面与用户路径

| 路径 | 页面职责 | 核心交互 |
| --- | --- | --- |
| `/` | 门户，双频道入口、最近更新、个人主页外链 | 点击频道直接进入列表，最近更新可直达文章 |
| `/algorithm/` | 算法竞赛，专题、题解、比赛复盘 | 按标签、题目来源和可用难度筛选 |
| `/ml/` | 机器学习，理论、论文精读、实验复现 | 按研究方向、文章类型和论文年份筛选 |
| `/algorithm/<slug>/`、`/ml/<slug>/` | 文章正文、元数据、目录、同频道前后篇 | 复制代码、跳转小节、返回列表 |
| `/search/` | 全站搜索与结果页 | 支持切换全部、算法、机器学习，搜索词可分享 |
| `/404.html` | 未找到页面 | 提供搜索、频道和博客首页入口 |

- 顶部保持 awdec 标识、频道切换、搜索与个人主页入口。窄屏收起次要操作，保留当前频道标识。
- 文章页切换频道时进入目标列表。浏览器后退应恢复原文位置。直接打开文章时，返回入口默认指向所属频道。
- 筛选写入 URL 查询参数，标签采用多选交集，不同条件同时生效。零结果时保留条件并提供一键清空。前进、后退、刷新均可恢复筛选。
- 文章按发布日期倒序，同日按 slug 稳定排序。文章少时隐藏没有有效选项的筛选器，不用虚构数量填满界面。

## 3. 设计系统

### 3.1 共享骨架与频道差异

在页面根元素上设置 `data-channel="portal|algorithm|ml"`。根据当前路由在构建时输出主题属性，避免直达文章时先闪现其他频道。共用排版、间距、焦点、交互状态与阅读组件，频道分别定义颜色、字形、图案、卡片和动效。门户用中性深色底，让两种强调色只在各自入口出现。

| 设计项 | Algorithm · 数字终端 | Machine Learning · 未来实验室 |
| --- | --- | --- |
| 背景 / 强调 / 辅助 | `#0A1014` / `#52E5B0` / `#FFB454` | `#0B0D19` / `#A78BFA` / `#60A5FA` |
| 主视觉 | 稀疏坐标网格、树与图、清晰折线 | 分层神经网络、连续曲线、柔和蓝紫渐变 |
| 列表 | 紧凑单列，题号、来源、难度便于纵向比较 | 宽松卡片，摘要及研究方向优先，论文信息次之 |
| 卡片 | 6–10px 圆角，细边框，局部切角 | 14–20px 圆角，轻透面板，柔和边缘光 |
| 字体 | 题号、复杂度和代码用 JetBrains Mono | 英文标题与元数据优先用 Inter |
| 动作 | 节点依次激活、边线绘制、短促定位 | 连线渐显、曲线舒展、柔和位移 |

两个频道的中文正文统一使用系统中文无衬线字体，按需提供思源黑体。优先保证公式、代码和长段落的对比度。正文建议 17–18px、行高 1.8、最大宽度约 760px。宽屏提供粘性目录，手机改为可收起的目录面板。代码、宽表格和公式各自横向滚动，整页不横向溢出。

### 3.2 三个优先交互

1. **频道切换**。复用一组 SVG 节点和两套预先计算的坐标。算法图先淡出旧边，再移动节点、渐变主题色，最后绘制神经网络分层连线。反向切换沿相反路径返回。仅在两个频道主视觉均可见时执行完整变换。
2. **卡片展开**。通过文章唯一标识匹配列表标题与详情标题，标题移动到正文起始位置后显示元数据和正文。返回时优先恢复筛选和滚动位置。目标卡片不在视口内时使用淡入。
3. **阅读与筛选**。目录指示条跟随当前章节，筛选后卡片就地重排。正文不使用持续粒子、扫描线、光标跟随或强制滚动。键盘和触摸用户能完成与鼠标相同的操作。

| 场景 | 初始时长 | 实现与降级 |
| --- | --- | --- |
| 门户首次进入 | 500–800ms | 标题和两入口错峰出现，不加阻塞式开场 |
| 频道切换 | 450–650ms | SVG + Motion，复杂编排经验证后才引入 GSAP |
| 列表与详情 | 300–450ms | Astro View Transitions 共享标题，缺少匹配时普通跳转 |
| 普通导航 / 筛选 | 220–320ms | 页面淡入或局部布局过渡 |
| 悬停 / 复制反馈 | 150–220ms | CSS 或 Motion，不依赖悬停传递必要信息 |

同一元素只由一个动画系统控制。快速连续点击以最后一次导航为准，卸载时清理监听器和动画。开启 `prefers-reduced-motion: reduce` 时关闭位移、形变及错峰等待。浏览器不支持转场时仍能通过普通链接完成访问。

## 4. 技术与目录约定

| 模块 | 方案 | 实施边界 |
| --- | --- | --- |
| 页面与构建 | Astro 静态输出、TypeScript | 文章、导航和基本列表输出 HTML，直接访问即可阅读 |
| 内容 | Content Collections、Markdown、MDX | 常规文章使用 Markdown，交互演示才用 MDX |
| 交互 | React Islands + Motion | 筛选、搜索面板、交互图按需加载，避免全站 React 根节点 |
| 样式 | Tailwind CSS + CSS 自定义属性 | 共享布局与语义变量，频道样式单独维护 |
| 导航 | Astro ClientRouter + View Transitions | 管理页面过渡、前进后退与组件生命周期 |
| 公式与代码 | remark-math、rehype-katex、KaTeX、Expressive Code / Shiki | 构建时渲染公式，统一高亮入口，避免重复处理代码块 |
| 搜索 | Pagefind | 生成静态页面后构建索引，仅索引已发布文章正文与必要元数据 |
| 质量与部署 | Astro 检查、Playwright、GitHub Actions、GitHub Pages | 本地和 CI 使用相同构建命令，构建失败不发布 |

以下为博客仓库的建议目录。

| 路径 | 职责 |
| --- | --- |
| `src/content.config.ts` | 文章集合、字段校验及唯一性规则入口 |
| `src/content/posts/{algorithm,ml}/` | 每篇文章独立目录，含 index.md 或 index.mdx 与配图 |
| `src/pages/` | 门户、频道、文章动态路由、搜索和 404 |
| `src/layouts/` | 公共页面骨架、频道布局、阅读布局 |
| `src/components/{shared,algorithm,ml}/` | 共享组件、两套频道特色组件 |
| `src/islands/` | React 动画、筛选、搜索与交互演示 |
| `src/styles/` | 公共变量、频道主题、正文与减少动效样式 |
| `src/lib/` | 路径拼接、文章筛选排序、搜索数据与动效参数 |
| `tests/`、`.github/workflows/` | 测试及静态部署流水线 |

### 4.1 版本基线与公式管线（M0）

2026-12-31 在独立最小工程中验证，以下版本用于复现，升级时重新检查依赖约束。使用 Node.js 24.22.1、npm 11.19.1，提交 `package-lock.json`，CI 执行 `npm ci`。

- Astro 7.5.5、`@astrojs/react` 7.1.11、`@astrojs/mdx` 8.2.1、`@astrojs/markdown-remark` 7.4.0。
- `@astrojs/check` 0.9.12 的 TypeScript peer 范围为 `^5.0.0 || ^6.0.0`。项目执行 `npm install -D -E @astrojs/check@0.9.12 typescript@6.0.3`。6.0.3 是本项目选定的兼容版本。升级到 TypeScript 7 前先用 `npm view @astrojs/check peerDependencies` 复核，禁止用忽略 peer 冲突的方式通过 CI。
- 新增依赖 `remark-math` 6.0.0、`rehype-katex` 7.0.1、`katex` 0.16.47。Astro 7 默认的 Sätteri 不直接运行这些 unified 插件。显式安装并配置 `@astrojs/markdown-remark`，避开已弃用的顶层 `markdown.remarkPlugins` 和 `markdown.rehypePlugins`。
- `tailwindcss` 与 `@tailwindcss/vite` 均用 4.3.5。在 `src/styles/global.css` 写入 `@import "tailwindcss";`，由布局引用。不安装 `@astrojs/tailwind`。KaTeX 样式在文章布局单独引入。

`astro.config.mjs` 最小配置如下。Expressive Code 0.44.4 已与 unified 公式管线同时验证：集成顺序固定为 `[expressiveCode(), react(), mdx()]`，代码块由 Expressive Code 统一接管，不重复高亮。

```js
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

export default defineConfig({
  site: 'https://awdec.online',
  base: '/blog',
  output: 'static',
  integrations: [react(), mdx()],
  vite: { plugins: [tailwindcss()] },
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [rehypeKatex],
    }),
  },
});
```

### 4.2 集合、发布过滤与文章路由（M2）

`src/content.config.ts` 使用以下公共字段。`z.looseObject` 放行频道附加字段；M1 已为原型卡片需要的可选展示字段（`platform`、`problemId`、`rating`、`timeComplexity`、`spaceComplexity`、`direction`、`paperYear`、`paperUrl` 等）补上可选类型，其余字段在 M2 继续补齐。`prototype` 用于标记演示数据。禁止 frontmatter 自定义 `slug`，避免覆盖目录生成的 ID。

```ts
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  loader: glob({ base: './src/content/posts', pattern: '**/*.{md,mdx}' }),
  schema: z.looseObject({
    title: z.string().min(1),
    description: z.string().min(1),
    published: z.iso.date(),
    tags: z.array(z.string().min(1)).min(1),
    draft: z.boolean(),
    kind: z.string().min(1),
    slug: z.never().optional(),
    prototype: z.boolean().default(false),
  }),
});

export const collections = { posts };
```

`src/lib/posts.ts` 统一控制可见性。日期按北京时间取当天，与严格校验的 YYYY-MM-DD 字符串比较。开发服务器展示草稿与未来文章；`__PROTOTYPE_DEMO__` 仅在 `npm run build:prototype`（设置 `PROTOTYPE_DEMO=1`，由 `astro.config.mjs` 注入）为真，供本地演示原型数据；生产构建 `npm run build` 不含草稿、未来日期与 `prototype: true` 的文章。详情页、列表、前后篇、RSS、站点地图和任何客户端数据均从该入口取数，并按发布日期倒序、ID 升序稳定排序。生产构建时禁止先生成隐藏文章再从搜索结果中移除。

```ts
import { getCollection } from 'astro:content';

const showcaseMode = import.meta.env.DEV || __PROTOTYPE_DEMO__;

export async function getPosts() {
  const today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
  const entries = await getCollection('posts', ({ data }) =>
    showcaseMode || (!data.draft && !data.prototype && data.published <= today)
  );
  return [...entries].sort(
    (a, b) => b.data.published.localeCompare(a.data.published) || a.id.localeCompare(b.id)
  );
}
```

`src/pages/[channel]/[slug].astro` 的最小示例将布局内联，后续提取公共布局时保留完整 HTML、语言和索引范围。`algorithm/dijkstra-heap/index.md` 在本配置下生成 `entry.id = "algorithm/dijkstra-heap"`。频道和路由参数从这个 ID 拆出，使用 `render(entry)`，不要访问 `entry.slug` 或调用 `entry.render()`。同一目录只保留一个入口文件，CI 检查重复 ID。

```astro
---
import { render } from 'astro:content';
import { getPosts } from '../../lib/posts';
import '../../styles/global.css';
import 'katex/dist/katex.min.css';

export async function getStaticPaths() {
  return (await getPosts()).map(entry => {
    if (!/^(algorithm|ml)\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.id)) {
      throw new Error(`Invalid post id: ${entry.id}`);
    }
    const [channel, slug] = entry.id.split('/');
    return { params: { channel, slug }, props: { entry } };
  });
}
const { entry } = Astro.props;
const { Content } = await render(entry);
---
<html lang="zh-CN" data-channel={Astro.params.channel}>
  <head><meta charset="utf-8" /><title>{entry.data.title}</title></head>
  <body>
    <article data-pagefind-body>
      <h1 class="text-3xl">{entry.data.title}</h1>
      <Content />
    </article>
  </body>
</html>
```

### 4.3 搜索收录与部署（M3–M4）

1. **先生成公开页面，再建索引。** M0 使用 `astro build`。M3 安装 `pagefind@1.6.0`，有公开文章时将 `npm run build` 对应命令设为 `astro build && pagefind --site dist`。搜索模块从博客基路径下加载 `/blog/pagefind/pagefind.js`。验证搜索结果的链接只包含一次 `/blog/`。
2. **限定索引范围。** 文章与搜索页均采用 `<html lang="zh-CN">`。Pagefind 默认跳过缺少外层 `<html>` 的片段，缺少 `lang` 时可能识别为 `unknown`。仅给文章标题和正文的外层加 `data-pagefind-body`，全站一旦出现该标记，未标记的页面不收录。导航、目录和推荐链接放在标记外。实现频道搜索时另加频道过滤元数据。
3. **处理零文章。** 如果全站没有任何正文标记，Pagefind 默认可能改为收录普通页面。上线前将索引步骤封装为脚本，检查本次干净构建的文章页数量。零篇时跳过建索引、确保无旧索引并显示空状态；有公开文章却缺少正文标记时让构建失败。
4. **只选择一条部署路径。** 默认采用下表的手动流程，方便在上传前验证生成页和索引。两个流程都使用独立的部署任务，依赖构建成功，设置环境 `github-pages`，授予 `contents: read`、`pages: write`、`id-token: write` 所需权限。PR 只检查，主分支才发布。原型阶段已落地的 `.github/workflows/deploy.yml` 以仓库变量 `PUBLISH_ENABLED=true` 为前提，未设置时只有 `ci.yml` 运行类型检查、单元测试、生产构建与 `check:dist` 产物检查，不会对外发布；`npm run build` 的生产产物不包含任何原型数据。

| 路径 | 构建任务（按顺序） | 部署任务 |
| --- | --- | --- |
| 手动编排（默认） | `actions/checkout@v7` → `actions/setup-node@v7`（Node 24）→ `actions/configure-pages@v6` → `npm ci` → `npm run check` → `npm run build` → 验证产物 → `actions/upload-pages-artifact@v5`（path 为 `./dist`） | `actions/deploy-pages@v5` |
| Astro 官方封装（备选） | `actions/checkout@v7` → `withastro/action@v6`（`build-cmd: npm run check && npm run build`，已包含安装、构建与上传） | `actions/deploy-pages@v5` |

**回归样例**：准备公开 MD、公开 MDX、草稿、未来日期文章各一篇和一个未标记的首页。最小工程实测 `astro check` 为 0 错误、0 警告、0 提示。构建得到首页及两篇公开文章，两种格式均生成 KaTeX 行内和块级公式，CSS 包含 Tailwind 工具类和 KaTeX 样式。Pagefind 收录 2 页，语言为 zh-cn。此结果仅覆盖本节最小示例。实际博客的零文章分支、浏览器搜索、频道过滤和 GitHub Actions 发布仍需在对应阶段验收。

**验证补充（2026-12-31）**：

- 搜索验收词「最短路」「Diffusion」来自 frontmatter 标签，而 Pagefind 只索引 `data-pagefind-body` 内的可见文本。文章页必须把摘要与标签渲染在标记区域内（如 4.2 示例的 `<p>`、标签列表），否则仅标题与正文会被收录，标签词零结果。实测补上后四个验收词全部命中且仅返回 `/blog/...` 链接一次。
- Pagefind CLI 没有 `--base-url` 参数。子路径结果前缀由浏览器端 API 设置：搜索模块加载 `/blog/pagefind/pagefind.js` 后调用 `pagefind.options({ baseUrl: '/blog/' })`（Component UI 对应 `base-url` 属性），再执行 `search()`。实测结果为 `/blog/algorithm/dijkstra-heap/`、`/blog/ml/diffusion-forward/`。
- 零文章分支若继续执行 Pagefind，未检出正文标记会退化为收录全部页面（实测首页也被收录），因此 4.3 的封装脚本必须保留。本地演示可用独立的原型数据开关（仅 `npm run build:prototype` 生效，生产构建与部署走 `npm run build`），原型文章同时标记 `draft: true` 与 `prototype: true`。

## 5. 写作与内容模型

公共必填字段为标题、摘要、发布日期、标签和草稿状态。频道和 slug 取自文件目录，避免改标题导致链接变化。可选字段包括更新时间、封面、封面替代文本、系列与系列顺序。发布时间采用 YYYY-MM-DD，按北京时间判断是否发布。缺失的可选字段不展示占位符。

### 算法示例

`src/content/posts/algorithm/dijkstra-heap/index.md`

```markdown
---
title: "Dijkstra 算法与堆优化"
description: "从松弛操作出发，解释为什么可以跳过过期的堆元素。"
published: "2026-12-31"
tags: ["图论", "最短路"]
draft: true
kind: "算法专题"
timeComplexity: "O((n + m) log n)"
spaceComplexity: "O(n + m)"
---

## 问题与条件
## 思路与正确性证明
## C++ 实现
## 复杂度与易错点
```

题解可增加 `platform`、`problemId`、`problemUrl`、`rating`。仅在同一平台或同一量表内比较难度。比赛复盘可增加比赛名称与日期。

### 机器学习示例

`src/content/posts/ml/diffusion-forward/index.md`

```markdown
---
title: "扩散模型的前向加噪过程"
description: "推导如何从原始样本直接采样任意时刻的带噪样本。"
published: "2026-12-31"
tags: ["图像生成", "Diffusion"]
draft: true
kind: "理论推导"
direction: "生成模型"
---

## 问题与符号约定
## 公式推导
## 数值验证
## 结论与参考资料
```

论文精读可增加 `paperUrl`、`paperYear`、`repoUrl`。实验复现可增加 `reproductionStatus` 和环境信息。论文年份与博客发表年份分别存储。

### 写作流程

1. 复制对应模板到新的英文短横线目录，图片放在文章旁，以相对路径引用。
2. 在新仓库运行 `npm run dev`，本地显示带标识的草稿。修改 Markdown 并保存后自动刷新预览。
3. 检查公式、代码、图片、手机排版和来源链接。确认后设置 `draft: false`。
4. 运行 `npm run check`、`npm run build` 和 `npm run preview`，检查生产版搜索与直达链接。以上脚本在 M0–M3 落地。
5. 发布构建统一排除草稿与未来日期内容，覆盖路由、列表、前后篇、搜索、RSS 与站点地图。未来日期文章到期后需要重新构建。公开仓库中的草稿源码仍然可见，私密内容勿提交。

## 6. 分阶段开发与验收

按里程碑推进，优先验证最能影响设计选择的交互，再扩展功能。每阶段完成后在本文件中勾选并记录验证结果。

### M0 · 独立工程与部署基线

- [x] 在新仓库初始化 Astro 静态项目，按 4.1 配置 Astro 7、TypeScript 6.0.3、React、Tailwind v4 和 unified，记录 Node 版本并提交锁文件。
- [x] 设置 site 为 `https://awdec.github.io`、base 为 `/blog`，所有站内路径经公共函数处理，外链与锚点保持原样。
- [x] 建立门户、两频道、最小文章页与 404，配置开发、检查、构建、预览脚本。
- [x] 配置 CI 验证与 Pages 发布流程，先在本地以真实子路径预览。

**验收**：干净环境执行 `npm ci` 后可检查、构建和预览。直达或刷新 `/blog/ml/` 等嵌套路由无资源丢失。个人主页仓库无需参与构建。

**验证记录（2026-12-31）**：仓库根目录已初始化工程，`.node-version` 固定 Node 24.22.1 并生成 `package-lock.json`；`src/lib/url.ts` 的 `withBase()` 统一拼接 `/blog/`，外链、`mailto:`、锚点原样返回。`npm run check` 为 0 错误 0 警告 0 提示；生产构建输出 `index.html`、`algorithm/`、`ml/`、`404.html` 共 4 页；`astro preview` 下 `/blog/`、`/blog/algorithm/`、`/blog/ml/` 与 `/blog/_astro/*` 均 200，未知路径 404，favicon 位于 `public/favicon.svg`。`ci.yml` 运行类型检查、单元测试、生产构建与产物检查；`deploy.yml` 采用手动编排并以 `PUBLISH_ENABLED=true` 为前提，尚未在远端实跑；干净环境的 `npm ci` 待在首次 CI 中确认（锁定文件已生成）。

### M1 · 双频道可交互原型（首个评审点）

- [x] 用临时测试数据制作门户、两个频道列表、各一篇文章详情，覆盖长中文标题、标签换行和缺少封面。
- [x] 完成共享导航、主题变量、两套卡片与 SVG 主视觉。演示图节点与神经网络的双向变换。
- [x] 完成文章标题共享过渡、后退恢复、减少动态效果和移动端替代方案。
- [x] 录制或现场演示「门户 → 算法列表 → 文章 → 返回 → 机器学习 → 算法」全流程。

**验收**：在 390px 和 1440px 两种宽度下审阅。去掉颜色后仍能从图形和布局分辨频道。连续切换 10 次无残影、空白、主题错配或重复响应。确认风格和节奏后再批量开发页面。

**验证记录（2026-12-31）**：测试数据为 `algorithm/`（dijkstra-heap、lazy-segment-tree）与 `ml/`（diffusion-forward、attention-scaling）共 4 篇，均标记 `draft: true`、`prototype: true`，均无封面字段，用于验证缺省状态；长中文标题与多标签换行已在 390px / 1440px 下确认。`npm run test:e2e`（`build:prototype` 构建 + Playwright + 本机 Edge 无头）26 项全部通过：门户入口与最近更新、算法/ML 卡片独立样式、切换动画 620ms 期间不提前跳转、快速连点以最后一次为准、动画中途点回原频道取消跳转、连续切换 10 次无状态错配、列表与详情标题 `transition:name` 一致、返回列表滚动位置 541→541 恢复、直达文章返回入口指向 `/blog/ml/`、390px 六类页面无横向溢出、`prefers-reduced-motion` 下直接跳转且入场动画关闭、404 可达、无未捕获页面错误；`astro check` 仍为 0 问题。已知未覆盖：GitHub Actions 远端运行、Firefox / WebKit、Lighthouse 与真实触摸设备；主视觉完整变换仅在算法与机器学习列表页之间触发，门户与文章页的频道切换按普通导航降级。

### M2 · 真实文章与阅读体验

- [x] 按 4.2 接入 glob 集合与两类模板，校验 ID 和发布条件，覆盖草稿、未来日期与北京时间跨日边界。
- [x] 打通 Markdown、MDX、公式、代码高亮与复制、图片、表格、标题锚点及响应式目录。
- [x] 建立一篇 C++ 图论测试文章和一篇含多行公式、Python、图片的机器学习测试文章，验证保存刷新。
- [x] 使用最小 MDX 交互组件验证按需加载，普通文章无需加载该演示组件。

**验收**：新增一篇文章无需编辑路由或列表。超长公式、代码与表格不撑破手机页面。关闭 JavaScript 后仍能阅读正文和代码。测试文章不作为真实成果上线。

**验证记录（2026-12-31）**：

- 集合与规则：`src/content.config.ts` 在公共字段之外补齐 `updated`、`series`、`seriesOrder`、`cover`、`coverAlt`、`contestDate`、`environment` 等可选字段；负向测试中 `updated: "2026-12-32"` 与 `seriesOrder: 0` 被 schema 拒绝。纯函数 `src/lib/content-rules.ts` 负责 ID 解析（`parsePostId`）、北京时间当天（`beijingDate`）与三种模式的可见性（`isPostVisible`）；`npm run test:unit` 5/5 通过，覆盖合法与非法 ID、UTC 15:59:59 与 16:00:00 的北京时间跨日、到期当天可见，以及模式表（本地开发全部可见；原型演示 = 公开文章 + 原型测试数据，排除普通草稿与未来日期文章；生产 = 仅公开文章）。写作模板放在 `templates/algorithm.md` 与 `templates/ml.md`，位于 `src/content/posts` 之外，不参与构建。
- 阅读体验：文章页使用 `render(entry)` 返回的 `headings` 生成 h2/h3 两级目录——≥1060px 为右侧粘性目录，窄屏为可收起的 `<details>` 目录；点击目录平滑定位并更新 URL 哈希，滚动时目录指示（`aria-current="location"`）与顶部阅读进度条同步更新。h2–h4 由自定义 rehype 插件 `src/lib/rehype-content.mjs` 生成稳定 ID 与 `#` 锚点链接。独立图片自动包成 `<figure>` 并从 alt/title 生成图注；JS 可用时追加「放大」按钮并以 `<dialog>` 展示放大预览（支持 Esc、遮罩和关闭按钮），关闭 JavaScript 时不渲染失效按钮。Expressive Code 复制按钮在列表→文章的 SPA 导航后仍可写入剪贴板（实测读到 `#include <bits/stdc++.h>`）。可选元数据（更新时间、系列、题目/论文/仓库链接、复现状态、环境、封面）只在存在时展示。
- 测试内容：`algorithm/dijkstra-heap`（C++ 图论、公式、表格）与改为 MDX 的 `ml/diffusion-forward`（7 个章节、长公式、含超长行的 Python 代码、8 列宽表格、`noise-schedule.svg` 配图与 `NoiseScheduleDemo` 交互演示）；两篇仍为 `draft: true`、`prototype: true`。390px 下长公式、宽表格与长代码均在各自容器内横向滚动，整页无横向溢出。
- 交互岛屿：`NoiseScheduleDemo` 使用 `client:visible`。首屏未滚动到演示区域时 `astro-island` 保留 `ssr`，性能资源中不含组件脚本；滚动进入视口后加载并水合，键盘 Home / 方向键可将 `t` 调到 0 / 1 并更新信号与噪声系数。算法文章与其他页面不含该岛屿，也不引用其脚本。
- 关闭 JavaScript：在 390px、`javaScriptEnabled: false` 的浏览器上下文中，正文、KaTeX 公式（20 处）、Python 与 C++ 代码块、配图（720×400）及移动端目录仍可阅读；`prefers-reduced-motion` 下的降级路径保持原样。
- 开发刷新：使用 `astro dev --ignore-lock` 启动独立实例，临时草稿探针文章可直接访问；修改 Markdown 标题保存后已打开页面自动刷新；测试结束自动删除探针且不影响本机已运行的 dev 服务器。
- 自动化：`npm run check` 0 错误 0 警告 0 提示；`npm run test:unit` 5/5；`npm run test:e2e` 72/72。回归评审问题：返回列表改为在捕获阶段拦截并调用 `history.back()`，历史记录长度 4→4，随后浏览器后退回到首页而非刚读的文章；测试改为按原型文章路径定位，不再断言卡片总数；页脚模式标识仅在 dev（开发模式）与原型构建（原型演示）显示，生产页脚不再出现原型文案；`build:prototype` 不再包含普通草稿与未来日期文章。第二次复查修正：目录跳转改用 `history.replaceState` 同步哈希，目录点击不新增历史记录，使用目录后点击返回仍回到频道列表（历史长度 4→4，再后退回门户）；`awdec:from-list` 改为记录来源列表与目标文章路径，仅当当前文章确实从该频道列表进入时才执行 `history.back()`，从算法文章直达机器学习文章后返回进入机器学习频道；滚动恢复测试先 `scrollIntoViewIfNeeded()` 再记录基准（347→347），临时新增公开文章复测仍通过；dev 自动刷新探针改用随机目录名并只清理该目录。第三次复查修正：`src/content.config.ts` 改为包装 glob loader，在写入 store 之前按当前模式过滤条目，并拦截旧缓存条目的 `get/has/set`，使草稿、未来日期与原型文章的 MDX 模块、相对路径图片和组件脚本都不进入构建图；连续 `build:prototype` → `build` 以及临时添加隐藏 `.mdx`/`.md`（含配图与组件）后生产产物均无 `NoiseScheduleDemo`、`noise-schedule`、隐藏图片或隐藏文本；新增 `scripts/check-dist.mjs`（`npm run check:dist`）校验隐藏页面、文本、资源与 MDX 组件未进入生产产物，CI 与部署流程加入 `test:unit` 与 `check:dist`；目录高亮在滚动到底部时激活最后章节（1440×720 点击末节目录高亮正确，扩散模型文章滚到底高亮「结论与参考资料」）；来源信息写入当前文章 `history.state` 的 `awdec` 字段，浏览器后退再前进后点击返回仍回到频道列表且历史长度 4→4、再后退回门户。生产构建仍为 4 页，未检出原型/草稿文章、岛屿脚本或模式标识。第四次复查修正：`scripts/check-dist.mjs` 的 frontmatter 改用标准 YAML 解析器（`yaml` 2.9.1，已加入 devDependencies），正确处理 `draft: true # 注释`；资源归属改为内容哈希比对并排除公开文章、`public` 与 `src/assets` 中已存在的内容，不再按文件名前缀判断；MDX 组件改为检查 `.astro/content-modules.mjs` 与 `.astro/content-assets.mjs` 的来源路径，只允许出现公开文章目录下的模块与资源；复测同名不同内容的公开/草稿 `diagram.svg`、带行内注释的草稿与公开文章、公开与隐藏 MDX 复用同一组件均通过 `check:dist`，向 `dist` 注入隐藏图片副本时检查仍能检出泄漏；对应临时文章已清理，最终生产产物重新生成且 `check:dist` 通过。第五次复查修正：原型标识改为只检测 HTML 中的 `data-demo-badge` 页脚元素，不再对全文匹配「原型演示」等词；隐藏文章标题与摘要全文匹配降级为警告（路由、资源哈希与内容来源映射仍为强制检查）；Frontmatter 解析先剥离 UTF-8 BOM 并兼容 CRLF，缺少 frontmatter 块、YAML 非映射或 `draft`/`published` 非法时明确报告解析错误而不是默认公开；实测公开正文包含「原型演示」与隐藏文章标题时 `check:dist` 仅给警告并通过，UTF-8 BOM + CRLF 草稿被正确识别为隐藏文章，原型构建产物仍能被 `data-demo-badge` 元素检查拦截。
- 已知未覆盖：GitHub Actions 远端执行、Firefox / WebKit、Lighthouse 与真实触摸设备，留待 M3–M4。

### M3 · 内容发现与导航闭环

- [x] 实现频道筛选、URL 同步、空状态、清空条件、前后篇与滚动恢复。
- [x] 按 4.3 在生产构建末尾生成 Pagefind 索引，验证空库、公开页数量、中文关键词、英文缩写和频道过滤。
- [x] 实现搜索快捷键 Ctrl/Cmd + K、Esc 关闭、焦点返回、独立搜索结果页面。
- [x] 生成页面标题、摘要、规范链接、RSS 与站点地图。

**验收**：用测试内容搜索「最短路」「Dijkstra」「扩散」「Diffusion」均能找到对应文章。复制筛选链接到新标签页可复现结果。搜索索引中没有草稿、导航文案和重复结果。

**M3 本地验证（2026-12-31）**：Astro 检查无问题，单元测试 5/5，Chrome 无头测试 83/83。四个验收词命中预期文章，验证筛选链接重载、返回列表、Esc 焦点恢复和连续切换搜索频道。使用 Pagefind 1.6.0 Node API，`scripts/index-search.mjs` 只提交带正文标记的频道文章，跳过空站点。开发模式用简单文本匹配预览；原型和生产模式用 Pagefind。筛选和搜索使用原生表单及 Astro 页面事件。

临时生产测试含 2 篇公开文章、1 篇普通草稿、1 篇未来文章与 4 篇原型文章。索引和 RSS 各收录 2 篇，站点地图包含 5 个 URL。清理临时文章后，生产构建生成 5 个 HTML 页面，未残留索引。未部署。

### M4 · 上线与回归

- [x] 在 360、390、768、1440px 下检查布局，覆盖 Chromium、Firefox、WebKit 和键盘操作。
- [x] 验证直接访问、刷新、浏览器前进后退、深层锚点、图片、字体、搜索索引和 404 在 `/blog/` 下均正常。
- [x] 用生产构建检测普通文章页，建议以移动端 Lighthouse 三次中位数 LCP ≤ 2.5s、CLS ≤ 0.1 为优化目标，记录设备与网络条件。
- [x] 移除公开演示数据，核对真实内容、外链和分享预览。未发布文章的频道显示明确空状态。
- [ ] 按 4.3 选择单条 GitHub Pages 发布流程，主分支检查通过后发布静态产物，失败时可从上次正常提交重新部署。
- [ ] 线上冒烟检查通过后，再单独在个人主页增加 Blog 外链。

**M4 本地验证（2026-12-31）**：

- 跨浏览器布局与键盘：新增 `tests/compat.mjs`（`npm run test:compat`，首次需 `npx playwright install firefox webkit`），使用 Chromium（本机 Chrome）、Firefox 162.0.1、WebKit 27.2，在 360、390、768、1440px × 7 个页面（门户、算法/机器学习列表、Dijkstra 文章、扩散模型文章、搜索结果、404）检查整页横向溢出（`scrollWidth - innerWidth`）、顶栏与 `main h1` 不超出视口，并测试键盘：Tab 首次聚焦、回车打开搜索并聚焦输入框、Esc 关闭归还焦点、Ctrl+K、链接回车导航、空格勾选筛选（URL / 卡片数 / 计数同步）、回车清空筛选、回车展开移动端目录。36/36 通过（Chromium 与 Firefox 首次 Tab 聚焦 `a.skip-link`，WebKit 按其平台默认只聚焦表单控件为 `input.sr-only`）。`npm run test:e2e` 83/83 仍通过；`astro check` 33 个文件 0 错误 0 警告 0 提示。
- `/blog/` 子路径（生产构建 + 临时公开样例 1 篇）：构建 6 页、Pagefind 索引 1 篇、`check:dist` 通过（公开 1 篇、隐藏 4 篇、100 个产物文件）。首页、双频道、样例文章、搜索、`rss.xml`、`sitemap.xml`（4 个 URL）、`favicon.svg`、`pagefind/pagefind.js` 与清单均 200；文章页 12 个站内引用全部带 `/blog/` 前缀且可访问；KaTeX 59 个字体文件在 `/blog/_astro/` 下可访问；深层锚点 `/blog/algorithm/m4-check/#问题与条件` 直达并定位到标题（距视口顶部 80px）；刷新保持内容；列表 → 文章 → 后退 → 前进路径正确；`/blog/search/?q=最短路` 命中 1 篇且链接为 `/blog/algorithm/m4-check/`，`channel=ml` 限定显示「没有匹配的文章，试试其他关键词或频道。」；未发布的机器学习频道显示「这个频道还没有公开文章。」与 `00 篇`，不渲染筛选器；未知路径返回 404 状态与「这个坐标上没有节点。」，页内链接均带 `/blog/` 且可进入搜索，基路径外 `/algorithm/` 不命中。分享预览：`BaseLayout.astro` 输出 `og:site_name/og:locale/og:type/og:title/og:description/og:url` 与 `twitter:card/title/description`，文章页 `og:type=article`、其余页面 `website`，canonical 与 `og:url` 一致；个人主页外链 `https://awdec.github.io/` 为 `target="_blank" rel="noopener noreferrer"`。
- 移动端 Lighthouse（生产构建样例文章页；Lighthouse 13.9.1，`formFactor: mobile`，模拟屏 412×823、DPR 1.75，模拟慢速 4G：RTT 150ms、下行约 1.47Mbps、CPU 4× 降速；本机 `astro preview`）：三次 LCP 1333 / 1324 / 1327 ms，中位数 1327 ms（≤ 2500 ms）；CLS 三次均为 0.001（≤ 0.1）；性能分 100 / 100 / 100；请求 12 个、总传输 82 KiB，无运行时错误。样例文章测完已删除。
- 空库生产构建（清理样例后）：5 个 HTML 页面，无 `dist/pagefind` 目录，`check:dist` 通过（公开 0 篇、隐藏 4 篇、87 个产物文件，含 3 张分享图）；首页显示「还没有公开文章，频道页面暂时为空状态。」，双频道显示「这个频道还没有公开文章。」与 `00 篇`，搜索页显示「暂无可搜索的文章」且带查询参数时不请求 Pagefind 模块；RSS 为合法空频道，sitemap 为 3 个 URL；产物 HTML 无原型文案、隐藏文章标题与 `data-demo-badge`。当前 4 篇原型文章仍为 `draft: true` + `prototype: true`，无公开演示数据。
- 发布流程：仅保留手动编排一条路径（`deploy.yml`：checkout → setup-node → configure-pages → `npm ci` → check → test:unit → build → check:dist → 产物校验 → upload-pages-artifact → deploy-pages，`PUBLISH_ENABLED=true` 才运行）；`workflow_dispatch` 新增 `ref` 输入（提交 SHA、分支或标签，留空使用触发引用），用于失败时从上次正常提交重新部署，`push` 仅限 `main`。本仓库当前未配置远端，Actions 远端实跑、线上地址记录与个人主页外链尚未执行。
- 审查修正（`f30a7d3` 之后）：`deploy.yml` 检出改为 `ref: ${{ inputs.ref || github.sha }}`，自动发布固定为触发工作流提交的 SHA；工作流级权限收敛为 `contents: read`，`build` 任务仅保留 `contents: read` + `pages: read`，`deploy` 任务单独授予 `pages: write` + `id-token: write`。新增 `scripts/generate-og.mjs` 生成 `public/og/default.png`、`algorithm.png`、`ml.png`（1200×630，约 190 KB）；`BaseLayout.astro` 新增 `image`/`imageAlt` 属性，默认图经 `withBase` 拼接 `/blog/` 基路径后统一转为绝对 URL，文章有 `cover` 时优先使用封面绝对 URL 并省略固定宽高，无封面回退频道默认图，输出 `og:image`、`og:image:alt`、`og:image:width/height`（仅默认图）、`twitter:image`、`twitter:image:alt`，`twitter:card` 改为 `summary_large_image`。实测分享元信息（临时 2 篇公开样例：算法无封面 + ML 站内相对路径封面 `/og/ml.png`）：首页 `.../blog/og/default.png`、算法列表与无封面文章回退 `algorithm.png`（1200/630）、ML 列表 `ml.png`、有封面文章 `.../blog/og/ml.png` 且 `og:image:alt` 取 `coverAlt`、无固定宽高；三张图 `/blog/og/*.png` 均 200 且 PNG 头为 1200×630；生产构建 7 页、索引 2 篇、`check:dist` 通过（公开 2 篇、隐藏 4 篇、105 个产物文件）。样例已清理。`tests/compat.mjs` 为每页增加 HTTP 状态码校验（正常页接受 200/304，404 页必须 404 且 `main h1` 为「这个坐标上没有节点。」），每个浏览器的布局与键盘检查分别 try/catch，单个浏览器启动或建页异常只记失败并继续其余浏览器。复测：`npm run check` 33 个文件 0 问题，`npm run test:unit` 5/5，`npm run test:e2e` 83/83，`npm run test:compat` 36/36（Chromium、Firefox、WebKit；Firefox/WebKit 重复访问同页返回 304，按缓存命中接受）。
- 复审修正（`7d66623` 之后）：`scripts/generate-og.mjs` 的算法分享图代码改为合法写法（`while (!pq.empty()) { auto [d, v] = pq.top(); pq.pop(); ... }`，不再对 `std::priority_queue` 使用范围 `for`），已用 g++ 16.1.0 `-std=c++17 -fsyntax-only` 编译通过并重新生成 `public/og/algorithm.png`（视觉复核无截断）。`src/lib/url.ts` 的 `withBase()` 对已带基路径的站内路径（`/blog` 或 `/blog/...`）原样返回，不再重复拼接 `/blog/blog/`。`src/layouts/BaseLayout.astro` 分享图替代文本改为 `image ? imageAlt || fullTitle : fallbackImage.alt`，无封面时即使设置 `coverAlt` 也使用频道默认图描述。`scripts/check-dist.mjs` 新增分享元信息检查：每个 HTML 必须包含 `og:image` 与 `twitter:image` 且两者一致；站内图片必须位于 `/blog/` 基路径下且对应文件存在于 `dist`；外部 http(s) 图片保持原样，非绝对 URL 报错。复测（临时 3 篇公开样例：无封面 + `coverAlt`、`cover: /blog/og/ml.png`、`cover: https://example.com/cover.png`）：无封面文章使用算法频道默认图与默认替代文本；已含 `/blog/` 前缀的封面不重复拼接（页面 `<img>` 与 `og:image` 均为 `https://awdec.github.io/blog/og/ml.png`）；外部封面保持原样且替代文本回退为文章标题；`check:dist` 通过（公开 3 篇、隐藏 4 篇、107 个产物文件）。负向验证：失效站内封面 `/og/not-existing.png` 使 `check:dist` 以退出码 1 报「og:image 指向的站内图片不存在」；篡改 `dist/index.html` 的 `twitter:image` 后以退出码 1 报「og:image 与 twitter:image 不一致」。样例已清理，零文章生产构建 87 个产物文件且 `check:dist` 通过；`astro check` 33 个文件 0 问题，`test:unit` 5/5，`test:e2e` 83/83，`test:compat` 36/36。补充修正（`f9d843e` 之后）：站内分享图检查进一步要求目标为普通文件（`statSync().isFile()`）并按文件头校验 PNG/JPEG/GIF/WebP/SVG 格式；临时样例中 `cover: /og/`（目录）与 `cover: /index.html` 均被拦截（退出码 1，分别提示「不存在或不是文件」与「不是支持的图片格式」），`cover: /favicon.svg` 通过但给出「部分社交平台不渲染」警告（退出码 0）。样例已清理，`check:dist` 通过（公开 0 篇、隐藏 4 篇、87 个产物文件），`astro check` 33 个文件 0 问题。
- 域名切换（线上发布时）：个人主页仓库 `awdec.github.io` 已绑定自定义域 `awdec.online`，GitHub Pages 会把 `https://awdec.github.io/blog/` 及其子路径 301 跳转到 `https://awdec.online/blog/` 对应路径；实测 `awdec.online/blog/` 首页、双频道、搜索、RSS、sitemap 与 404 均正常（200 / 404）。为避免 canonical、`og:url` 与 `og:image` 指向跳转地址，`astro.config.mjs` 的 `site` 改为 `https://awdec.online`（`base` 保持 `/blog`），`scripts/check-dist.mjs` 的 `SITE_ORIGIN` 同步改为 `https://awdec.online`，`src/lib/url.ts` 的 `EXTERNAL_LINKS.homepage` 改为 `https://awdec.online/`，`scripts/generate-og.mjs` 的分享图页脚改为 `awdec.online/blog` 并重新生成三张 PNG。构建产物中 canonical、`og:url`、`og:image`、`twitter:image`、RSS 与 sitemap 均输出 `https://awdec.online/blog/...`；博客仓库无需设置 CNAME 或自定义域，个人主页根路径不受影响（若个人主页仓库以后移除该自定义域，需将 `site` 与 `SITE_ORIGIN` 改回 `https://awdec.github.io`）。复测 `check:dist` 通过（公开 0 篇、隐藏 4 篇、87 个产物文件），`astro check` 33 个文件 0 问题，`test:unit` 5/5，`test:e2e` 83/83，`test:compat` 36/36。作者已暂存的 AW 品牌图标改动（`src/lib/brand.ts`、页眉标志、favicon 与分享图品牌标志）已先行单独提交为 `691b45e`。
- 已知问题：190px 极窄视口下顶栏单行不换行导致 37px 横向溢出（来源为 M3 新增的搜索入口；320px 起及验收宽度 360/390/768/1440 均无溢出）；`src/lib/xml.ts` 的转义不含双引号（当前仅用于元素文本）；`scripts/generate-og.mjs` 依赖本机 Chrome 或 Edge（或已安装的 Playwright Chromium）；真实触摸设备与真实网络未测。

**首版完成条件**：两条频道浏览路径、独立写作发布流程、跨设备阅读与搜索均通过验证。记录线上地址、发布提交和已知问题。

## 7. 首版之后

根据已发表文章的实际需求选做。算法频道优先尝试可单步执行的 Dijkstra 演示，机器学习频道优先尝试可调时间步的加噪对比。图结构优先用 SVG，密集绘制再评估 Canvas；需要复杂坐标轴或图表时再引入 D3.js 或 ECharts。每个演示均提供静态图或文字说明。

## 8. 第一次开发任务

在博客项目根目录可直接使用以下任务说明。

> 阅读 BLOG_DEVELOPMENT_PLAN.md，先检查当前仓库与已有文件，仅完成 M0 和 M1。提供可本地预览的双频道交互原型，优先打磨频道切换、文章展开与返回恢复。使用独立测试数据，保留公开发布前的隔离措施。完成后给出启动命令、预览路径、测试结果和需要评审的视觉选择。暂不修改个人主页或对外发布。

## 9. 实施参考

- [Astro 内容集合](https://docs.astro.build/en/guides/content-collections/) · [MDX](https://docs.astro.build/en/guides/integrations-guide/mdx/) · [页面转场](https://docs.astro.build/en/guides/view-transitions/)
- [Astro 部署到 GitHub Pages](https://docs.astro.build/en/guides/deploy/github/) · [Motion for React](https://motion.dev/docs/react) · [Pagefind](https://pagefind.app/docs/) · [Expressive Code](https://expressive-code.com/)
- [Astro 7 升级指南](https://docs.astro.build/en/guides/upgrade-to/v7/) · [Tailwind v4 接入 Astro](https://tailwindcss.com/docs/installation/framework-guides/astro) · [Pagefind 索引规则](https://pagefind.app/docs/indexing/)
- [Astro 官方构建 Action](https://github.com/withastro/action) · [配置 Pages](https://github.com/actions/configure-pages/releases) · [上传 Pages 产物](https://github.com/actions/upload-pages-artifact/releases) · [Node.js 环境](https://github.com/actions/setup-node/releases)
