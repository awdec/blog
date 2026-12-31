import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.E2E_PORT || 4329);
const BASE = `http://localhost:${PORT}/blog`;
const shotsDir = process.env.SHOTS_DIR ? join(root, process.env.SHOTS_DIR) : null;
if (shotsDir) mkdirSync(shotsDir, { recursive: true });

function startPreview() {
  const astroBin = join(root, 'node_modules', 'astro', 'bin', 'astro.mjs');
  return spawn(process.execPath, [astroBin, 'preview', '--port', String(PORT)], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

async function waitForServer(url, attempts = 60) {
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Preview server did not start at ${url}`);
}

const results = [];
function record(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

const server = startPreview();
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
  browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'msedge', headless: true });

  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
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
  record('门户最近更新展示四篇原型文章', (await page.locator('.recent-row').count()) === 4);
  await shot('01-portal-1440.png');

  // 2. 进入算法频道
  await page.locator('a.channel-entry[data-channel="algorithm"]').click();
  await page.waitForURL(`${BASE}/algorithm/`);
  await page.waitForTimeout(500);
  record('进入算法频道（/blog 子路径）', page.url() === `${BASE}/algorithm/`);
  record('算法列表卡片数量', (await page.locator('.alg-card').count()) === 2);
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
  record(
    '机器学习列表使用独立卡片',
    (await page.locator('.ml-card').count()) === 2 && (await page.locator('.alg-card').count()) === 0,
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

  // 6. 列表 -> 文章：共享标题、返回恢复滚动位置
  await page.setViewportSize({ width: 900, height: 420 });
  await page.goto(`${BASE}/algorithm/`, { waitUntil: 'networkidle' });
  const scrollBefore = await page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    return window.scrollY;
  });
  await page.waitForTimeout(200);
  const card = page.locator('.alg-card').last();
  const titleBefore = await card.locator('h3').innerText();
  await card.click();
  await page.waitForURL(/\/blog\/algorithm\/[a-z0-9-]+\/$/);
  await page.waitForTimeout(450);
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
  await page.locator('a[data-back-link]').click();
  await page.waitForURL(`${BASE}/algorithm/`);
  await page.waitForTimeout(600);
  const scrollAfter = await page.evaluate(() => window.scrollY);
  record(
    '返回列表恢复滚动位置',
    Math.abs(scrollAfter - scrollBefore) < 80,
    `before=${scrollBefore}, after=${scrollAfter}`,
  );

  // 7. 直达文章
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${BASE}/ml/diffusion-forward/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  record(
    '直达文章时返回入口指向所属频道',
    (await page.locator('a[data-back-link]').getAttribute('href')) === '/blog/ml/',
  );
  record('ML 文章渲染块级公式', (await page.locator('.katex-display').count()) >= 1);
  await shot('04-article-ml-1440.png');

  // 8. 390px 检查横向溢出
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const mpage = await mobile.newPage();
  const overflow = {};
  for (const path of ['/', '/algorithm/', '/ml/', '/algorithm/dijkstra-heap/', '/ml/diffusion-forward/', '/missing-page/']) {
    await mpage.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
    await mpage.waitForTimeout(250);
    overflow[path] = await mpage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  }
  record('390px 各页面无横向溢出', Object.values(overflow).every((value) => value <= 0), JSON.stringify(overflow));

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
      await mpage.waitForTimeout(750);
      await mpage.screenshot({ path: join(shotsDir, name) });
    }
  }
  await mobile.close();

  // 9. 减少动态效果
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

  // 10. 404
  const res404 = await page.goto(`${BASE}/404.html`);
  record('404 页面可直接访问', res404?.status() === 200 && (await page.locator('h1').innerText()).includes('节点'));
  await page.goto(`${BASE}/no-such-page/`);
  record('未知路径呈现 404 内容', (await page.locator('h1').innerText()).includes('节点'));

  record('无未捕获页面错误', pageErrors.length === 0, pageErrors.join(' | '));

  await context.close();
} finally {
  if (browser) await browser.close();
  server.kill();
}

const failed = results.filter((item) => !item.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length > 0) process.exit(1);
