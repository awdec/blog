import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, firefox, webkit } from 'playwright';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.COMPAT_PORT || 4331);
const BASE = `http://localhost:${PORT}/blog`;
const astroBin = join(root, 'node_modules', 'astro', 'bin', 'astro.mjs');

const WIDTHS = [360, 390, 768, 1440];
const HEIGHTS = { 360: 740, 390: 844, 768: 900, 1440: 900 };
const PAGES = [
  { name: '门户', path: '/', ready: 'main h1' },
  { name: '算法列表', path: '/algorithm/', ready: '[data-post-link]' },
  { name: '机器学习列表', path: '/ml/', ready: '[data-post-link]' },
  { name: '算法文章', path: '/algorithm/dijkstra-heap/', ready: 'article[data-pagefind-body]' },
  { name: '机器学习文章', path: '/ml/diffusion-forward/', ready: 'article[data-pagefind-body]' },
  { name: '搜索结果', path: '/search/?q=%E6%9C%80%E7%9F%AD%E8%B7%AF', ready: '.results a' },
  { name: '404', path: '/missing-page/', ready: 'main h1', status: 404, heading: '这个坐标上没有节点。' },
];

const BROWSERS = [
  {
    name: 'Chromium',
    launch: async () => {
      try {
        return await chromium.launch({ channel: 'chrome', headless: true });
      } catch {
        return await chromium.launch({ channel: 'msedge', headless: true });
      }
    },
  },
  { name: 'Firefox', launch: () => firefox.launch({ headless: true }) },
  { name: 'WebKit', launch: () => webkit.launch({ headless: true }) },
];

const results = [];
function record(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

function startServer() {
  return spawn(process.execPath, [astroBin, 'preview', '--port', String(PORT)], {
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

async function checkLayout(label, browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: HEIGHTS[width] });
    const issues = [];
    for (const item of PAGES) {
      const response = await page.goto(BASE + item.path, { waitUntil: 'domcontentloaded' });
      const expectedStatus = item.status ?? 200;
      const actualStatus = response?.status();
      const statusOk = expectedStatus === 404 ? actualStatus === 404 : actualStatus === 200 || actualStatus === 304;
      if (!statusOk) {
        issues.push(`${item.name} 状态码 ${actualStatus}（预期 ${expectedStatus === 404 ? 404 : '200/304'}）`);
      }
      try {
        await page.waitForSelector(item.ready, { timeout: 8000 });
      } catch {
        issues.push(`${item.name} 缺少 ${item.ready}`);
        continue;
      }
      if (item.heading) {
        const heading = await page.locator(item.ready).first().innerText();
        if (!heading.includes(item.heading)) issues.push(`${item.name} 文案不符：${heading.slice(0, 24)}`);
      }
      await page.waitForTimeout(120);
      const metrics = await page.evaluate(() => {
        const vw = window.innerWidth;
        const fits = (el) => {
          if (!el) return true;
          const rect = el.getBoundingClientRect();
          return rect.width > 0 && rect.left >= -1 && rect.right <= vw + 1;
        };
        return {
          overflow: document.documentElement.scrollWidth - vw,
          header: fits(document.querySelector('.site-header')),
          heading: fits(document.querySelector('main h1')),
        };
      });
      if (metrics.overflow > 0) issues.push(`${item.name} 横向溢出 ${metrics.overflow}px`);
      if (!metrics.header) issues.push(`${item.name} 顶栏超出视口`);
      if (!metrics.heading) issues.push(`${item.name} 标题超出视口`);
    }
    record(`${label} ${width}px 布局`, issues.length === 0, issues.length ? issues.join('；') : `${PAGES.length} 个页面无溢出`);
  }
  if (errors.length) record(`${label} 页面脚本错误`, false, errors[0]);
  await context.close();
}

async function checkKeyboard(label, browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  await page.goto(`${BASE}/algorithm/`, { waitUntil: 'networkidle' });
  await page.keyboard.press('Tab');
  const firstFocus = await page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body) return null;
    const cls = typeof el.className === 'string' && el.className ? `.${el.className.split(' ')[0]}` : '';
    return `${el.tagName.toLowerCase()}${cls}`;
  });
  record(`${label} Tab 首次聚焦`, Boolean(firstFocus), firstFocus ?? '未聚焦任何元素');

  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.locator('.search-link').focus();
  await page.keyboard.press('Enter');
  const opened = await page.evaluate(
    () => Boolean(document.querySelector('.search-dialog')?.open) && Boolean(document.activeElement?.matches('.search-dialog input')),
  );
  await page.keyboard.press('Escape');
  const closedFocus = await page.evaluate(
    () => !document.querySelector('.search-dialog')?.open && Boolean(document.activeElement?.matches('.search-link')),
  );
  record(`${label} 回车打开搜索并聚焦输入框`, opened);
  record(`${label} Esc 关闭并归还焦点`, closedFocus);

  await page.keyboard.press('Control+k');
  const ctrlOpened = await page.evaluate(() => Boolean(document.querySelector('.search-dialog')?.open));
  if (ctrlOpened) await page.keyboard.press('Escape');
  record(`${label} Ctrl+K 打开搜索`, ctrlOpened);

  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  await page.locator('.channel-tab').nth(1).focus();
  await page.keyboard.press('Enter');
  await page.waitForURL('**/blog/ml/', { timeout: 5000 }).catch(() => {});
  record(`${label} 链接回车导航`, new URL(page.url()).pathname === '/blog/ml/');

  await page.goto(`${BASE}/algorithm/`, { waitUntil: 'networkidle' });
  const total = await page.locator('[data-post-link]').count();
  const box = page.locator('.post-filters input[type=checkbox]').first();
  await box.focus();
  await page.keyboard.press('Space');
  const picked = await page.evaluate(() => ({
    checked: Boolean(document.querySelector('.post-filters input[type=checkbox]')?.checked),
    search: location.search,
    visible: [...document.querySelectorAll('[data-post-link]')].filter((el) => !el.hidden).length,
    count: document.querySelector('[data-count]')?.textContent ?? '',
  }));
  record(
    `${label} 键盘勾选筛选`,
    picked.checked && picked.search.length > 1 && picked.visible >= 1 && picked.visible < total && picked.count === `${String(picked.visible).padStart(2, '0')} 篇`,
    JSON.stringify(picked),
  );
  const reset = page.locator('.post-filters button[type=reset]');
  await reset.focus();
  await page.keyboard.press('Enter');
  const cleared = await page.evaluate(() => ({
    search: location.search,
    visible: [...document.querySelectorAll('[data-post-link]')].filter((el) => !el.hidden).length,
    checked: document.querySelectorAll('.post-filters input:checked').length,
  }));
  record(`${label} 键盘清空筛选`, cleared.search === '' && cleared.visible === total && cleared.checked === 0, JSON.stringify(cleared));

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${BASE}/ml/diffusion-forward/`, { waitUntil: 'networkidle' });
  await page.locator('.toc-mobile summary').focus();
  await page.keyboard.press('Enter');
  record(`${label} 键盘展开移动目录`, await page.locator('.toc-mobile').evaluate((el) => el.open));

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
  const themeBefore = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.locator('[data-theme-toggle]').focus();
  await page.keyboard.press('Enter');
  const themeAfter = await page.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    saved: localStorage.getItem('awdec:theme'),
    focused: Boolean(document.activeElement?.matches('[data-theme-toggle]')),
  }));
  record(
    `${label} 键盘切换主题并保留焦点`,
    Boolean(themeBefore) && themeAfter.theme !== themeBefore && themeAfter.saved === themeAfter.theme && themeAfter.focused,
    JSON.stringify({ themeBefore, ...themeAfter }),
  );

  await context.close();
}

let server;
try {
  server = startServer();
  let serverStderr = '';
  server.stderr.on('data', (chunk) => {
    serverStderr += String(chunk);
  });
  try {
    await waitForServer(`${BASE}/`);
  } catch (error) {
    if (serverStderr.trim()) console.error(serverStderr.trim());
    throw error;
  }

  for (const entry of BROWSERS) {
    let browser;
    try {
      browser = await entry.launch();
    } catch (error) {
      record(`${entry.name} 启动`, false, String(error.message).split('\n')[0]);
      continue;
    }
    try {
      try {
        await checkLayout(entry.name, browser);
      } catch (error) {
        record(`${entry.name} 布局检查`, false, String(error?.message ?? error).split('\n')[0]);
      }
      try {
        await checkKeyboard(entry.name, browser);
      } catch (error) {
        record(`${entry.name} 键盘检查`, false, String(error?.message ?? error).split('\n')[0]);
      }
    } finally {
      await browser.close().catch(() => {});
    }
  }
} finally {
  server?.kill();
}

const failed = results.filter((item) => !item.ok);
console.log(`\n${results.length - failed.length}/${results.length} 通过`);
if (failed.length) {
  console.error(`失败项: ${failed.map((item) => item.name).join('、')}`);
  process.exitCode = 1;
}
