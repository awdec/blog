import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.E2E_PORT || 4329);
const BASE = `http://localhost:${PORT}/blog`;
const shotsDir = process.env.SHOTS_DIR ? join(root, process.env.SHOTS_DIR) : null;
if (shotsDir) mkdirSync(shotsDir, { recursive: true });

const PROTOTYPE_POSTS = {
  algorithm: ['dijkstra-heap', 'lazy-segment-tree'],
  ml: ['diffusion-forward', 'attention-scaling'],
};

const astroBin = join(root, 'node_modules', 'astro', 'bin', 'astro.mjs');

function startServer(args) {
  return spawn(process.execPath, [astroBin, ...args], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

async function waitForServer(url, attempts = 80) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Server did not start at ${url}`);
}

async function launchBrowser() {
  const channels = process.env.PW_CHANNEL ? [process.env.PW_CHANNEL] : ['msedge', 'chrome'];
  let lastError;
  for (const channel of channels) {
    try {
      return await chromium.launch({ channel, headless: true });
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

const results = [];
function record(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

const server = startServer(['preview', '--port', String(PORT)]);
let serverStderr = '';
server.stderr.on('data', (chunk) => {
  serverStderr += String(chunk);
});
let browser;
try {
  try {
    await waitForServer(`${BASE}/`);
  } catch (error) {
    if (serverStderr.trim()) console.error(serverStderr.trim());
    throw error;
  }
  browser = await launchBrowser();

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], {
    origin: `http://localhost:${PORT}`,
  });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(String(error)));

  const shot = async (name) => {
    if (shotsDir) await page.screenshot({ path: join(shotsDir, name) });
  };

  // 1. 门户
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  record('门户加载', (await page.locator('h1').innerText()).includes('把推导写清楚'));
  record('门户双频道入口', (await page.locator('a.channel-entry').count()) === 2);
  record(
    '门户最近更新固定展示最新 4 篇',
    (await page.locator('.recent-row').count()) === 4,
    `count=${await page.locator('.recent-row').count()}`,
  );
  record(
    '原型构建页脚显示原型模式标识',
    (await page.locator('[data-demo-badge]').innerText()).includes('原型演示'),
  );
  await shot('01-portal-1440.png');

  // 2. 进入算法频道
  await page.locator('a.channel-entry[data-channel="algorithm"]').click();
  await page.waitForURL(`${BASE}/algorithm/`);
  await page.waitForTimeout(500);
  record('进入算法频道（/blog 子路径）', page.url() === `${BASE}/algorithm/`);
  const algFixtureLinks = await Promise.all(
    PROTOTYPE_POSTS.algorithm.map((slug) =>
      page.locator(`a.alg-card[href="/blog/algorithm/${slug}/"]`).count(),
    ),
  );
  record(
    '算法列表包含指定原型文章卡片',
    algFixtureLinks.every((count) => count === 1) && (await page.locator('.alg-card').count()) >= 2,
    algFixtureLinks.join(','),
  );
  record(
    '算法主视觉初始状态',
    (await page.locator('[data-stage-channel]').getAttribute('data-stage-channel')) === 'algorithm',
  );
  await shot('02-algorithm-1440.png');

  // 3. 频道切换动画：算法 -> 机器学习
  await page.locator('a[data-channel-link="ml"]').click();
  await page.waitForTimeout(220);
  record(
    '切换开始后主视觉立即进入目标态',
    (await page.locator('[data-stage-channel]').getAttribute('data-stage-channel')) === 'ml',
  );
  record('动画期间尚未跳转', page.url() === `${BASE}/algorithm/`, page.url());
  await page.waitForURL(`${BASE}/ml/`, { timeout: 3000 });
  record('频道切换动画完成后跳转到 /blog/ml/', page.url() === `${BASE}/ml/`);
  await page.waitForTimeout(500);
  const mlFixtureLinks = await Promise.all(
    PROTOTYPE_POSTS.ml.map((slug) => page.locator(`a.ml-card[href="/blog/ml/${slug}/"]`).count()),
  );
  record(
    '机器学习列表使用独立卡片并包含指定原型文章',
    mlFixtureLinks.every((count) => count === 1) &&
      (await page.locator('.ml-card').count()) >= 2 &&
      (await page.locator('.alg-card').count()) === 0,
    mlFixtureLinks.join(','),
  );
  await shot('03-ml-1440.png');

  // 4. 快速连点：最后一次点击为准
  await page.locator('a[data-channel-link="algorithm"]').click();
  await page.waitForTimeout(120);
  await page.locator('a[data-channel-link="algorithm"]').click();
  await page.waitForTimeout(1800);
  record('快速连点以最后一次为准（最终在算法频道）', page.url() === `${BASE}/algorithm/`, page.url());

  // 4b. 动画中途点回原频道：不跳转并复原主视觉
  await page.locator('a[data-channel-link="ml"]').click();
  await page.waitForTimeout(120);
  await page.locator('a[data-channel-link="algorithm"]').click();
  await page.waitForTimeout(1800);
  record('动画中途点回原频道取消跳转', page.url() === `${BASE}/algorithm/`, page.url());
  record(
    '取消后主视觉回到原频道',
    (await page.locator('[data-stage-channel]').getAttribute('data-stage-channel')) === 'algorithm',
  );

  // 5. 连续切换 10 次
  let tenOk = true;
  for (let i = 0; i < 10; i++) {
    const current = page.url().endsWith('/algorithm/') ? 'algorithm' : 'ml';
    const target = current === 'algorithm' ? 'ml' : 'algorithm';
    await page.locator(`a[data-channel-link="${target}"]`).click();
    await page.waitForURL(`${BASE}/${target}/`, { timeout: 3000 });
    await page.waitForTimeout(150);
    const state = await page.locator('[data-stage-channel]').getAttribute('data-stage-channel');
    if (state !== target) tenOk = false;
  }
  record('连续切换 10 次无状态错配', tenOk);

  // 6. 列表 -> 文章：共享标题、代码复制、标题锚点、返回恢复滚动位置
  await page.setViewportSize({ width: 900, height: 420 });
  await page.goto(`${BASE}/algorithm/`, { waitUntil: 'networkidle' });
  const card = page.locator('a.alg-card[href="/blog/algorithm/dijkstra-heap/"]');
  // 先把目标卡片滚入视口再记录位置，避免 Playwright 点击时自动滚动造成测试基准失真
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);
  const scrollBefore = await page.evaluate(() => window.scrollY);
  const titleBefore = await card.locator('h3').innerText();
  await card.click();
  await page.waitForURL(/\/blog\/algorithm\/dijkstra-heap\/$/);
  await page.waitForTimeout(500);
  const articleTitle = await page.locator('h1.article-title').innerText();
  record('列表标题与详情标题一致', articleTitle === titleBefore, `${titleBefore} -> ${articleTitle}`);
  const vtName = await page
    .locator('h1.article-title')
    .evaluate((el) => getComputedStyle(el).viewTransitionName);
  record('详情标题绑定 View Transition 名称', vtName.startsWith('post-title-'), vtName);
  record(
    '文章页渲染公式与代码框',
    (await page.locator('.katex').count()) > 0 && (await page.locator('.expressive-code').count()) > 0,
  );

  await page.locator('.expressive-code .copy button').first().click();
  await page.waitForTimeout(350);
  let clipboardText = '';
  try {
    clipboardText = await page.evaluate(() => navigator.clipboard.readText());
  } catch (error) {
    clipboardText = `ERROR: ${error.message}`;
  }
  record(
    '代码块复制按钮写入剪贴板',
    clipboardText.includes('#include <bits/stdc++.h>'),
    JSON.stringify(clipboardText.slice(0, 36)),
  );
  record(
    '算法文章包含标题锚点',
    (await page.locator('.prose .heading-anchor[href="#问题与条件"]').count()) === 1,
  );
  const algIslandInfo = await page.evaluate(() => ({
    islands: document.querySelectorAll('astro-island').length,
    demoScripts: performance
      .getEntriesByType('resource')
      .filter((entry) => /NoiseScheduleDemo/.test(entry.name)).length,
  }));
  record(
    '普通文章不包含交互岛屿或其脚本',
    algIslandInfo.islands === 0 && algIslandInfo.demoScripts === 0,
    JSON.stringify(algIslandInfo),
  );

  await page.locator('.channel-tab[aria-current="page"]').click();
  await page.waitForURL(`${BASE}/algorithm/`);
  await page.waitForTimeout(600);
  const scrollAfter = await page.evaluate(() => window.scrollY);
  record(
    '返回列表恢复滚动位置',
    scrollBefore > 0 && Math.abs(scrollAfter - scrollBefore) < 80,
    `before=${scrollBefore}, after=${scrollAfter}`,
  );

  // 6b. 返回列表不新增历史记录，浏览器后退回到上上页
  const histContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const histPage = await histContext.newPage();
  const histErrors = [];
  histPage.on('pageerror', (error) => histErrors.push(String(error)));
  await histPage.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await histPage.locator('a.channel-entry[data-channel="algorithm"]').click();
  await histPage.waitForURL(`${BASE}/algorithm/`);
  await histPage.waitForTimeout(450);
  await histPage.locator('a.alg-card[href="/blog/algorithm/dijkstra-heap/"]').click();
  await histPage.waitForURL(/\/blog\/algorithm\/dijkstra-heap\/$/);
  await histPage.waitForTimeout(450);
  const lenArticle = await histPage.evaluate(() => history.length);
  await histPage.locator('.channel-tab[aria-current="page"]').click();
  await histPage.waitForURL(`${BASE}/algorithm/`);
  await histPage.waitForTimeout(650);
  const lenBack = await histPage.evaluate(() => history.length);
  record('点击返回列表不新增历史记录', lenBack === lenArticle, `${lenArticle} -> ${lenBack}`);
  await histPage.goBack();
  await histPage.waitForTimeout(650);
  record('返回列表后浏览器后退回上上页', histPage.url() === `${BASE}/`, histPage.url());
  record(
    '后退后的页面内容正确（首页）',
    (await histPage.locator('h1').first().innerText()).includes('把推导写清楚'),
  );

  // 6c. 直达文章时返回链接是普通导航
  await histPage.goto(`${BASE}/ml/attention-scaling/`, { waitUntil: 'networkidle' });
  await histPage.locator('.channel-tab[aria-current="page"]').click();
  await histPage.waitForURL(`${BASE}/ml/`);
  record('直达文章点击返回进入所属频道', histPage.url() === `${BASE}/ml/`, histPage.url());
  record('历史流程无未捕获错误', histErrors.length === 0, histErrors.join(' | '));
  await histContext.close();

  // 6d. 使用目录跳转后点击返回列表仍能回到频道，且不新增历史记录
  const tocContext = await browser.newContext({ viewport: { width: 1440, height: 720 } });
  const tocPage = await tocContext.newPage();
  const tocErrors = [];
  tocPage.on('pageerror', (error) => tocErrors.push(String(error)));
  await tocPage.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await tocPage.locator('a.channel-entry[data-channel="algorithm"]').click();
  await tocPage.waitForURL(`${BASE}/algorithm/`);
  await tocPage.waitForTimeout(400);
  await tocPage.locator('a.alg-card[href="/blog/algorithm/dijkstra-heap/"]').click();
  await tocPage.waitForURL(/\/blog\/algorithm\/dijkstra-heap\/$/);
  await tocPage.waitForTimeout(450);
  const lenTocStart = await tocPage.evaluate(() => history.length);
  await tocPage.locator('.toc-aside a[data-toc-link="思路与正确性证明"]').click();
  await tocPage.waitForTimeout(900);
  await tocPage.locator('.toc-aside a[data-toc-link="复杂度与易错点"]').click();
  await tocPage.waitForTimeout(900);
  const lenAfterToc = await tocPage.evaluate(() => history.length);
  const activeAfterLastToc = await tocPage.locator('.toc-aside a.is-active').allInnerTexts();
  record(
    '目录跳转同步 URL 哈希且不新增历史记录',
    decodeURIComponent(tocPage.url()).endsWith('#复杂度与易错点') && lenAfterToc === lenTocStart,
    `len=${lenTocStart}->${lenAfterToc}, url=${decodeURIComponent(tocPage.url())}`,
  );
  record(
    '1440×720 点击末节目录时高亮最后章节',
    activeAfterLastToc.length === 1 && activeAfterLastToc[0] === '复杂度与易错点',
    activeAfterLastToc.join(','),
  );
  await tocPage.locator('.channel-tab[aria-current="page"]').click();
  await tocPage.waitForURL(`${BASE}/algorithm/`, { timeout: 5000 });
  await tocPage.waitForTimeout(500);
  const lenAfterBack = await tocPage.evaluate(() => history.length);
  record('使用目录后点击返回回到频道列表', tocPage.url() === `${BASE}/algorithm/`, tocPage.url());
  record('使用目录后返回仍不新增历史记录', lenAfterBack === lenTocStart, `${lenTocStart} -> ${lenAfterBack}`);
  await tocPage.goBack();
  await tocPage.waitForTimeout(600);
  record('使用目录后返回再后退回门户', tocPage.url() === `${BASE}/`, tocPage.url());
  record('目录与返回流程无未捕获错误', tocErrors.length === 0, tocErrors.join(' | '));
  await tocContext.close();

  // 6e. 从文章直接访问另一频道文章后，返回链接进入当前文章所属频道
  const directContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const directPage = await directContext.newPage();
  const directErrors = [];
  directPage.on('pageerror', (error) => directErrors.push(String(error)));
  await directPage.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await directPage.locator('a.channel-entry[data-channel="algorithm"]').click();
  await directPage.waitForURL(`${BASE}/algorithm/`);
  await directPage.waitForTimeout(400);
  await directPage.locator('a.alg-card[href="/blog/algorithm/dijkstra-heap/"]').click();
  await directPage.waitForURL(/\/blog\/algorithm\/dijkstra-heap\/$/);
  await directPage.waitForTimeout(450);
  await directPage.goto(`${BASE}/ml/attention-scaling/`, { waitUntil: 'networkidle' });
  await directPage.waitForTimeout(300);
  await directPage.locator('.channel-tab[aria-current="page"]').click();
  await directPage.waitForURL(`${BASE}/ml/`, { timeout: 5000 });
  record(
    '从算法文章直达机器学习文章后返回进入所属频道',
    directPage.url() === `${BASE}/ml/`,
    directPage.url(),
  );
  record('直达另一频道文章流程无未捕获错误', directErrors.length === 0, directErrors.join(' | '));
  await directContext.close();

  // 6f. 浏览器后退再前进后，返回链接仍回到频道列表且不新增历史记录
  const forwardContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const forwardPage = await forwardContext.newPage();
  const forwardErrors = [];
  forwardPage.on('pageerror', (error) => forwardErrors.push(String(error)));
  await forwardPage.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await forwardPage.locator('a.channel-entry[data-channel="algorithm"]').click();
  await forwardPage.waitForURL(`${BASE}/algorithm/`);
  await forwardPage.waitForTimeout(400);
  await forwardPage.locator('a.alg-card[href="/blog/algorithm/dijkstra-heap/"]').click();
  await forwardPage.waitForURL(/\/blog\/algorithm\/dijkstra-heap\/$/);
  await forwardPage.waitForTimeout(450);
  const lenForwardStart = await forwardPage.evaluate(() => history.length);
  await forwardPage.goBack();
  await forwardPage.waitForURL(`${BASE}/algorithm/`, { timeout: 5000 });
  await forwardPage.waitForTimeout(500);
  await forwardPage.goForward();
  await forwardPage.waitForURL(/\/blog\/algorithm\/dijkstra-heap\/$/, { timeout: 5000 });
  await forwardPage.waitForTimeout(550);
  await forwardPage.locator('.channel-tab[aria-current="page"]').click();
  await forwardPage.waitForURL(`${BASE}/algorithm/`, { timeout: 5000 });
  await forwardPage.waitForTimeout(500);
  const lenForwardAfter = await forwardPage.evaluate(() => history.length);
  record(
    '浏览器后退再前进后点击返回回到频道列表',
    forwardPage.url() === `${BASE}/algorithm/`,
    forwardPage.url(),
  );
  record(
    '后退前进后返回仍不新增历史记录',
    lenForwardAfter === lenForwardStart,
    `${lenForwardStart} -> ${lenForwardAfter}`,
  );
  await forwardPage.goBack();
  await forwardPage.waitForTimeout(600);
  record('后退前进后返回再后退回门户', forwardPage.url() === `${BASE}/`, forwardPage.url());
  record('前进后退流程无未捕获错误', forwardErrors.length === 0, forwardErrors.join(' | '));
  await forwardContext.close();

  // 7. 直达机器学习文章（MDX）：目录、进度、锚点、图片放大、按需岛屿
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${BASE}/ml/diffusion-forward/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  record(
    '直达文章时返回入口指向所属频道',
    (await page.locator('.channel-tab[aria-current="page"]').getAttribute('href')) === '/blog/ml/',
  );
  record('ML 文章渲染块级公式', (await page.locator('.katex-display').count()) >= 1);

  const tocCount = await page.locator('.toc-aside a[data-toc-link]').count();
  const tocFirstText = await page.locator('.toc-aside a[data-toc-link]').first().innerText();
  record(
    '宽屏显示粘性目录且目录文本不含锚点符号',
    (await page.locator('.toc-aside').isVisible()) &&
      (await page.locator('.toc-mobile').isHidden()) &&
      tocCount >= 5 &&
      !tocFirstText.includes('#'),
    `links=${tocCount}, first=${tocFirstText}`,
  );
  record(
    '正文标题生成锚点链接',
    (await page.locator('.prose .heading-anchor[href="#公式推导"]').count()) >= 1,
  );

  const islandBefore = await page.evaluate(() => ({
    ssr: document.querySelector('astro-island')?.hasAttribute('ssr') ?? null,
    loaded: performance
      .getEntriesByType('resource')
      .some((entry) => /NoiseScheduleDemo/.test(entry.name)),
  }));
  record(
    '交互演示进入视口前不水合也不加载脚本',
    islandBefore.ssr === true && islandBefore.loaded === false,
    JSON.stringify(islandBefore),
  );

  const progressScale = () =>
    page.evaluate(() => {
      const el = document.querySelector('[data-read-progress]');
      if (!el) return -1;
      const transform = getComputedStyle(el).transform;
      if (!transform || transform === 'none') return 0;
      return new DOMMatrixReadOnly(transform).a;
    });
  const scaleTop = await progressScale();

  await page.locator('.toc-aside a[data-toc-link="公式推导"]').click();
  await page.waitForTimeout(950);
  const headingTop = await page.evaluate(
    () => Math.round(document.getElementById('公式推导').getBoundingClientRect().top),
  );
  const activeAfterClick = await page.locator('.toc-aside a.is-active').allInnerTexts();
  const scaleAfterClick = await progressScale();
  record(
    '点击目录定位到章节并同步 URL 哈希',
    decodeURIComponent(page.url()).endsWith('#公式推导') && headingTop >= 0 && headingTop <= 160,
    `top=${headingTop}, url=${decodeURIComponent(page.url())}`,
  );
  record(
    '目录指示与滚动进度随之更新',
    activeAfterClick.length === 1 &&
      activeAfterClick[0] === '公式推导' &&
      scaleAfterClick > scaleTop + 0.1,
    `active=${activeAfterClick.join(',')}, scale=${scaleTop.toFixed(2)}->${scaleAfterClick.toFixed(2)}`,
  );

  await page.evaluate(() => document.getElementById('数值验证').scrollIntoView());
  await page.waitForTimeout(350);
  const activeAfterScroll = await page.locator('.toc-aside a.is-active').allInnerTexts();
  record(
    '滚动到章节时目录指示跟随',
    activeAfterScroll.length === 1 && activeAfterScroll[0] === '数值验证',
    activeAfterScroll.join(','),
  );

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(450);
  const scaleBottom = await progressScale();
  const activeAtBottom = await page.locator('.toc-aside a.is-active').allInnerTexts();
  record('滚动到底部时进度条完成', scaleBottom >= 0.99, `scale=${scaleBottom.toFixed(3)}`);
  record(
    '滚动到底部时目录高亮最后章节',
    activeAtBottom.length === 1 && activeAtBottom[0] === '结论与参考资料',
    activeAtBottom.join(','),
  );

  await page.locator('.article-figure img').scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  const figureInfo = await page.evaluate(() => {
    const img = document.querySelector('.article-figure img');
    return {
      src: img?.getAttribute('src') ?? '',
      caption: document.querySelector('.article-figure figcaption')?.textContent ?? '',
      zoomButtons: document.querySelectorAll('.figure-zoom-btn').length,
    };
  });
  record(
    '文章图片输出为带图注的 figure 并生成放大按钮',
    figureInfo.src.startsWith('/blog/_astro/') &&
      figureInfo.caption.includes('图 1') &&
      figureInfo.zoomButtons === 1,
    JSON.stringify(figureInfo.src),
  );
  await page.locator('.article-figure img').click();
  await page.waitForTimeout(250);
  const dialogAfterImg = await page.evaluate(() => {
    const dialog = document.querySelector('dialog[data-lightbox]');
    const preview = dialog?.querySelector('[data-lightbox-img]');
    return {
      open: dialog?.open ?? false,
      src: preview?.getAttribute('src') ?? '',
      alt: preview?.getAttribute('alt') ?? '',
    };
  });
  record(
    '点击图片打开放大预览',
    dialogAfterImg.open && dialogAfterImg.src.includes('/blog/_astro/') && dialogAfterImg.alt.includes('图 1'),
  );
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  record(
    'Esc 关闭图片预览',
    (await page.locator('dialog[data-lightbox]').evaluate((el) => el.open)) === false,
  );
  await page.locator('.figure-zoom-btn').click();
  await page.waitForTimeout(200);
  const openedByButton = await page.locator('dialog[data-lightbox]').evaluate((el) => el.open);
  await page.locator('[data-lightbox-close]').click();
  await page.waitForTimeout(200);
  const closedByButton = await page.locator('dialog[data-lightbox]').evaluate((el) => el.open);
  record('放大按钮与关闭按钮可用', openedByButton === true && closedByButton === false);

  await page.locator('[data-noise-demo]').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => !document.querySelector('astro-island')?.hasAttribute('ssr'), null, {
    timeout: 8000,
  });
  const islandLoaded = await page.evaluate(() =>
    performance.getEntriesByType('resource').some((entry) => /NoiseScheduleDemo/.test(entry.name)),
  );
  record('滚动到交互演示后按需加载并水合', islandLoaded);
  const demoInitial = await page.locator('[data-demo-value]').innerText();
  await page.locator('#noise-step').focus();
  await page.keyboard.press('Home');
  await page.waitForTimeout(120);
  const demoAtZero = {
    value: await page.locator('[data-demo-value]').innerText(),
    signal: await page.locator('[data-demo-signal]').innerText(),
    noise: await page.locator('[data-demo-noise]').innerText(),
  };
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(120);
  const demoAtOne = await page.locator('[data-demo-value]').innerText();
  record(
    '交互演示可响应键盘操作',
    demoInitial.includes('500') &&
      demoAtZero.value === 't = 0' &&
      demoAtZero.signal === '1.000' &&
      demoAtZero.noise === '0.000' &&
      demoAtOne === 't = 1',
    JSON.stringify({ demoInitial, demoAtZero, demoAtOne }),
  );
  await shot('04-article-ml-1440.png');

  // 8. 390px 检查横向溢出、移动端目录与内部滚动容器
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const mpage = await mobile.newPage();
  const mobileErrors = [];
  mpage.on('pageerror', (error) => mobileErrors.push(String(error)));
  const overflow = {};
  for (const path of [
    '/',
    '/algorithm/',
    '/ml/',
    '/algorithm/dijkstra-heap/',
    '/ml/diffusion-forward/',
    '/missing-page/',
  ]) {
    await mpage.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
    await mpage.waitForTimeout(250);
    overflow[path] = await mpage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  }
  record('390px 各页面无横向溢出', Object.values(overflow).every((value) => value <= 0), JSON.stringify(overflow));

  await mpage.goto(`${BASE}/ml/diffusion-forward/`, { waitUntil: 'networkidle' });
  await mpage.waitForTimeout(300);
  record(
    '390px 宽屏目录隐藏、改为可收起目录面板',
    (await mpage.locator('.toc-aside').isHidden()) && (await mpage.locator('.toc-mobile').isVisible()),
  );
  const scrollable = await mpage.evaluate(() => {
    const canScroll = (el) =>
      el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX);
    return {
      formula: Array.from(document.querySelectorAll('.katex-display')).some(canScroll),
      table: Array.from(document.querySelectorAll('.prose table')).some(canScroll),
      code: Array.from(document.querySelectorAll('.expressive-code pre')).some(canScroll),
    };
  });
  record(
    '390px 长公式、宽表格与长代码在各自容器内横向滚动',
    scrollable.formula && scrollable.table && scrollable.code,
    JSON.stringify(scrollable),
  );
  await mpage.locator('.toc-mobile summary').click();
  await mpage.locator('.toc-mobile a[data-toc-link="数值验证"]').click();
  await mpage.waitForTimeout(950);
  const mobileHeadingTop = await mpage.evaluate(
    () => Math.round(document.getElementById('数值验证').getBoundingClientRect().top),
  );
  record(
    '移动端目录点击后定位章节并更新 URL',
    decodeURIComponent(mpage.url()).endsWith('#数值验证') && mobileHeadingTop >= 0 && mobileHeadingTop <= 160,
    `top=${mobileHeadingTop}`,
  );
  await mpage.locator('.article-figure img').scrollIntoViewIfNeeded();
  await mpage.locator('.figure-zoom-btn').click();
  await mpage.waitForTimeout(200);
  const mobileDialogOpen = await mpage.locator('dialog[data-lightbox]').evaluate((el) => el.open);
  await mpage.locator('[data-lightbox-close]').click();
  record('390px 图片放大可用', mobileDialogOpen === true);
  record('390px 移动端无未捕获错误', mobileErrors.length === 0, mobileErrors.join(' | '));

  if (shotsDir) {
    const mobileShots = [
      ['05-portal-390.png', '/'],
      ['06-algorithm-390.png', '/algorithm/'],
      ['07-ml-390.png', '/ml/'],
      ['08-article-algorithm-390.png', '/algorithm/dijkstra-heap/'],
      ['09-article-ml-390.png', '/ml/diffusion-forward/'],
    ];
    for (const [name, path] of mobileShots) {
      await mpage.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
      await mpage.waitForTimeout(600);
      await mpage.screenshot({ path: join(shotsDir, name) });
    }
  }
  await mobile.close();

  // 9. 关闭 JavaScript 后仍可阅读正文与代码
  const nojs = await browser.newContext({
    viewport: { width: 390, height: 844 },
    javaScriptEnabled: false,
  });
  const npage = await nojs.newPage();
  await npage.goto(`${BASE}/ml/diffusion-forward/`, { waitUntil: 'load' });
  await npage.locator('.article-figure img').scrollIntoViewIfNeeded();
  await npage.waitForTimeout(700);
  const nojsInfo = await npage.evaluate(() => ({
    title: document.querySelector('h1.article-title')?.textContent ?? '',
    body: document.querySelector('.prose')?.textContent ?? '',
    katex: document.querySelectorAll('.katex').length,
    code: document.querySelector('.expressive-code pre')?.textContent ?? '',
    imgWidth: document.querySelector('.article-figure img')?.naturalWidth ?? 0,
    tocLink: document.querySelectorAll('.toc-mobile a[href="#公式推导"]').length,
    zoomButtons: document.querySelectorAll('.figure-zoom-btn').length,
  }));
  record(
    '关闭 JavaScript 仍可阅读正文、公式、图片与目录',
    nojsInfo.title.includes('扩散模型的前向加噪过程') &&
      nojsInfo.body.includes('马尔可夫链') &&
      nojsInfo.katex > 10 &&
      nojsInfo.code.includes('def q_sample') &&
      nojsInfo.imgWidth > 0 &&
      nojsInfo.tocLink >= 1,
    JSON.stringify({ katex: nojsInfo.katex, imgWidth: nojsInfo.imgWidth, zoom: nojsInfo.zoomButtons }),
  );
  record('关闭 JavaScript 时不渲染无效的放大按钮', nojsInfo.zoomButtons === 0);
  await npage.goto(`${BASE}/algorithm/dijkstra-heap/`, { waitUntil: 'load' });
  const nojsAlg = await npage.evaluate(() => ({
    code: document.querySelector('.expressive-code pre')?.textContent ?? '',
    toc: document.querySelectorAll('.toc-mobile a[data-toc-link]').length,
    zoomButtons: document.querySelectorAll('.figure-zoom-btn').length,
  }));
  record(
    '关闭 JavaScript 仍可阅读算法文章代码与目录',
    nojsAlg.code.includes('#include <bits/stdc++.h>') && nojsAlg.toc >= 3 && nojsAlg.zoomButtons === 0,
  );
  await nojs.close();

  // 10. 减少动态效果
  const reduced = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const rpage = await reduced.newPage();
  await rpage.goto(`${BASE}/algorithm/`, { waitUntil: 'networkidle' });
  const started = Date.now();
  await rpage.locator('a[data-channel-link="ml"]').click();
  await rpage.waitForURL(`${BASE}/ml/`, { timeout: 2500 });
  const elapsed = Date.now() - started;
  record('减少动态效果时直接跳转', elapsed < 500, `${elapsed}ms`);
  await rpage.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  const revealAnim = await rpage.evaluate(
    () => getComputedStyle(document.querySelector('.reveal')).animationName,
  );
  record('减少动态效果时关闭入场动画', revealAnim === 'none' || revealAnim === '', revealAnim);
  await reduced.close();

  // 11. 404
  const res404 = await page.goto(`${BASE}/404.html`);
  record('404 页面可直接访问', res404?.status() === 200 && (await page.locator('h1').innerText()).includes('节点'));
  await page.goto(`${BASE}/no-such-page/`);
  record('未知路径呈现 404 内容', (await page.locator('h1').innerText()).includes('节点'));

  // 11.5 白天 / 夜晚主题：系统偏好、手动切换、持久化与代码块配色
  {
    const lightCtx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
    const lp = await lightCtx.newPage();
    const themeErrors = [];
    lp.on('pageerror', (error) => themeErrors.push(String(error)));
    await lp.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    const initial = await lp.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      label: document.querySelector('[data-theme-toggle]')?.getAttribute('aria-label'),
      bg: getComputedStyle(document.body).backgroundColor,
      meta: document.querySelector('meta[name="theme-color"]')?.content,
      saved: localStorage.getItem('awdec:theme'),
      overflow: document.documentElement.scrollWidth - window.innerWidth,
    }));
    record(
      '系统亮色默认使用白天模式',
      initial.theme === 'light' && initial.bg === 'rgb(244, 247, 250)' && initial.label === '切换到夜晚模式' && initial.meta === '#f4f7fa' && initial.saved === null && initial.overflow === 0,
      JSON.stringify(initial),
    );
    await lp.locator('[data-theme-toggle]').click();
    const toggled = await lp.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      label: document.querySelector('[data-theme-toggle]')?.getAttribute('aria-label'),
      bg: getComputedStyle(document.body).backgroundColor,
      meta: document.querySelector('meta[name="theme-color"]')?.content,
      saved: localStorage.getItem('awdec:theme'),
    }));
    record(
      '点击切换为夜晚模式并保存选择',
      toggled.theme === 'dark' && toggled.bg === 'rgb(9, 12, 16)' && toggled.label === '切换到白天模式' && toggled.meta === '#090c10' && toggled.saved === 'dark',
      JSON.stringify(toggled),
    );
    await lp.reload({ waitUntil: 'networkidle' });
    const reloaded = await lp.evaluate(() => document.documentElement.dataset.theme);
    await lp.locator('.channel-tab').first().click();
    await lp.waitForURL('**/blog/algorithm/');
    await lp.waitForTimeout(400);
    const navigated = await lp.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      label: document.querySelector('[data-theme-toggle]')?.getAttribute('aria-label'),
      bg: getComputedStyle(document.body).backgroundColor,
      meta: document.querySelector('meta[name="theme-color"]')?.content,
    }));
    record(
      '刷新与站内导航后保持夜晚模式',
      reloaded === 'dark' && navigated.theme === 'dark' && navigated.bg === 'rgb(10, 16, 20)' && navigated.meta === '#0a1014' && navigated.label === '切换到白天模式',
      JSON.stringify({ reloaded, navigated }),
    );
    await lp.locator('[data-theme-toggle]').click();
    await lp.locator('.channel-tab').nth(1).click();
    await lp.waitForURL('**/blog/ml/');
    await lp.waitForTimeout(600);
    const mlTheme = await lp.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      bg: getComputedStyle(document.body).backgroundColor,
      meta: document.querySelector('meta[name="theme-color"]')?.content,
      node: getComputedStyle(document.querySelector('.stage-node')).fill,
    }));
    record(
      '导航到机器学习频道后保持白天并更新频道主题色',
      mlTheme.theme === 'light' && mlTheme.bg === 'rgb(247, 245, 253)' && mlTheme.meta === '#f7f5fd' && mlTheme.node === 'rgb(106, 70, 212)',
      JSON.stringify(mlTheme),
    );
    await lp.goto(`${BASE}/algorithm/dijkstra-heap/`, { waitUntil: 'networkidle' });
    const lightCode = await lp.evaluate(() => getComputedStyle(document.querySelector('.expressive-code pre')).backgroundColor);
    await lp.locator('[data-theme-toggle]').click();
    const darkCode = await lp.evaluate(() => getComputedStyle(document.querySelector('.expressive-code pre')).backgroundColor);
    record(
      '代码块随主题切换高亮配色',
      lightCode === 'rgb(255, 255, 255)' && darkCode === 'rgb(36, 41, 46)',
      JSON.stringify({ lightCode, darkCode }),
    );
    record('主题切换无未捕获页面错误', themeErrors.length === 0, themeErrors.join(' | '));
    await lightCtx.close();
  }
  {
    const darkCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' });
    const dp = await darkCtx.newPage();
    await dp.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    const darker = await dp.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      saved: localStorage.getItem('awdec:theme'),
    }));
    await dp.emulateMedia({ colorScheme: 'light' });
    await dp.waitForTimeout(200);
    const followed = await dp.evaluate(() => document.documentElement.dataset.theme);
    await dp.locator('[data-theme-toggle]').focus();
    await dp.keyboard.press('Enter');
    const keyboard = await dp.evaluate(() => ({
      theme: document.documentElement.dataset.theme,
      saved: localStorage.getItem('awdec:theme'),
      focused: Boolean(document.activeElement?.matches('[data-theme-toggle]')),
    }));
    await dp.emulateMedia({ colorScheme: 'light' });
    await dp.waitForTimeout(150);
    const locked = await dp.evaluate(() => document.documentElement.dataset.theme);
    record(
      '暗色系统默认夜晚，未保存偏好时跟随系统，键盘可切换并固定选择',
      darker.theme === 'dark' && darker.saved === null && followed === 'light' && keyboard.theme === 'dark' && keyboard.saved === 'dark' && keyboard.focused && locked === 'dark',
      JSON.stringify({ darker, followed, keyboard, locked }),
    );
    await darkCtx.close();
  }

  // M3: 频道筛选、分享、文章导航，以及通过 ClientRouter 多次搜索。
  await page.goto(BASE + '/algorithm/', {waitUntil: 'networkidle'});
  const facet = value => page.locator('.post-filters label').filter({hasText: value}).first();
  const targetCard = page.locator('a.alg-card[href="/blog/algorithm/dijkstra-heap/"]');
  await facet('最短路').click();
  await facet('图论').click();
  const shared = page.url();
  await page.reload({waitUntil: 'networkidle'});
  record('分享链接恢复多选标签', await targetCard.isVisible() &&
    await page.locator('.post-filters input:checked').count() === 2 &&
    !await page.locator('a.alg-card[href*="lazy-segment-tree"]').isVisible());
  await facet('线段树').click();
  record('多标签取交集', !await targetCard.isVisible());
  await page.goBack();
  await targetCard.waitFor({state:'visible'});
  await targetCard.click();
  await page.locator('.siblings a').first().waitFor();
  record('相邻文章属于当前频道', await page.locator('.siblings a').evaluateAll(links =>
    links.every(link => link.pathname.startsWith('/blog/algorithm/'))));
  await page.locator('.channel-tab[aria-current="page"]').click();
  await page.waitForURL(shared, {timeout: 5000});
  await page.locator('.post-filters button').click();
  record('返回后清空条件', !new URL(page.url()).search && await targetCard.isVisible());
  await page.locator('.search-link').focus();
  await page.keyboard.press('Control+k');
  await page.locator('dialog[open] input').waitFor();
  await page.keyboard.press('Escape');
  record('Esc 关闭搜索并归还焦点', await page.locator('.search-link:focus').count() === 1);
  for (const [word, id] of [['最短路','algorithm/dijkstra-heap'],['Dijkstra','algorithm/dijkstra-heap'],
    ['扩散','ml/diffusion-forward'],['Diffusion','ml/diffusion-forward']]) {
    await page.keyboard.press('Control+k');
    await page.locator('dialog[open] input').fill(word);
    await page.keyboard.press('Enter');
    await page.waitForURL(url => url.searchParams.get('q') === word);
    const hit = page.locator('.results a[href="/blog/' + id + '/"]');
    await hit.first().waitFor({timeout: 5000});
    record('搜索结果唯一且路径正确 ' + word, await hit.count() === 1);
  }
  for (const channel of ['algorithm','ml']) {
    await page.selectOption('article-search select', channel);
    await page.waitForURL(url => url.searchParams.get('channel') === channel);
    await page.waitForFunction(c => {
      const status = document.querySelector('article-search [role=status]')?.textContent;
      return document.querySelector('article-search select')?.value === c &&
        (status?.startsWith('找到') || status?.startsWith('没有匹配'));
    }, channel, {timeout: 5000});
    const urls = await page.locator('.results a').evaluateAll(links => links.map(link => link.pathname));
    record('搜索限定频道 ' + channel, urls.every(path => path.startsWith('/blog/' + channel + '/')) &&
      (channel !== 'ml' || urls.includes('/blog/ml/diffusion-forward/')));
  }
  record('无未捕获页面错误', pageErrors.length === 0, pageErrors.join(' | '));

  await context.close();

  // 12. 开发服务器：草稿可见、保存 Markdown 后自动刷新
  const probeSlug = `hmr-probe-${randomBytes(8).toString('hex')}`;
  const probeDir = join(root, 'src', 'content', 'posts', 'algorithm', probeSlug);
  const probeFile = join(probeDir, 'index.md');
  const probePost = (title) =>
    `---\ntitle: "${title}"\ndescription: "验证保存后自动刷新。"\npublished: "2026-12-31"\ntags: ["测试"]\ndraft: true\nkind: "算法专题"\n---\n\n## 测试\n\n正文内容。\n`;
  let devServer;
  try {
    mkdirSync(probeDir, { recursive: true });
    writeFileSync(probeFile, probePost('保存刷新探针 A'));
    const devPort = Number(process.env.E2E_DEV_PORT || 4330);
    devServer = startServer(['dev', '--port', String(devPort), '--ignore-lock']);
    const devBase = `http://localhost:${devPort}/blog`;
    const probeUrl = `${devBase}/algorithm/${probeSlug}/`;
    await waitForServer(probeUrl, 120);
    const devContext = await browser.newContext({ viewport: { width: 1024, height: 800 } });
    const devPage = await devContext.newPage();
    await devPage.goto(probeUrl, { waitUntil: 'networkidle' });
    const firstTitle = await devPage.locator('h1.article-title').innerText();
    record('dev 服务器展示带草稿的探针文章', firstTitle.includes('保存刷新探针 A'), firstTitle);
    record(
      'dev 页脚标注开发模式',
      (await devPage.locator('[data-demo-badge]').innerText()).includes('开发模式'),
    );
    writeFileSync(probeFile, probePost('保存刷新探针 B'));
    let refreshed = false;
    try {
      await devPage.waitForFunction(
        () => document.querySelector('h1.article-title')?.textContent?.includes('保存刷新探针 B'),
        null,
        { timeout: 15000 },
      );
      refreshed = true;
    } catch {}
    record('修改 Markdown 保存后页面自动刷新', refreshed);
    await devContext.close();
  } finally {
    if (devServer) devServer.kill();
    rmSync(probeDir, { recursive: true, force: true });
  }
} finally {
  if (browser) await browser.close();
  server.kill();
}

const failed = results.filter((item) => !item.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length > 0) process.exit(1);
