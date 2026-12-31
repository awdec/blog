import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { beijingDate, isPostVisible, parsePostId } from '../src/lib/content-rules.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const postsDir = join(root, 'src', 'content', 'posts');
const distDir = join(root, 'dist');

function walk(dir) {
  if (!existsSync(dir)) return [];
  const files = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

function parseFrontmatter(text) {
  // Windows 保存的文件可能带 UTF-8 BOM，先剥离再匹配 frontmatter 分隔符
  const normalized = text.replace(/^\uFEFF/, '');
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(normalized);
  if (!match) throw new Error('缺少由 --- 包围的 frontmatter 块');
  const data = parseYaml(match[1]);
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('frontmatter 不是 YAML 映射');
  }
  return data;
}

function sha256(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

function posix(file) {
  return file.split(sep).join('/');
}

const errors = [];
const fail = (message) => errors.push(message);
const warnings = [];
const warn = (message) => warnings.push(message);

if (!existsSync(distDir)) {
  console.error('check-dist: dist 目录不存在，请先运行 npm run build');
  process.exit(1);
}

const distFiles = walk(distDir);
const distText = new Map();
for (const file of distFiles) {
  const ext = file.slice(file.lastIndexOf('.')).toLowerCase();
  if (['.html', '.js', '.mjs', '.css', '.json', '.xml', '.txt', '.svg'].includes(ext)) {
    distText.set(file, readFileSync(file, 'utf8'));
  }
}

const today = beijingDate();
const postFiles = walk(postsDir).filter((file) => /[\\/]index\.(md|mdx)$/.test(file));
const visible = [];
const hidden = [];
for (const file of postFiles) {
  const rel = posix(relative(postsDir, file));
  const id = rel.replace(/\/index\.(md|mdx)$/, '');
  const parsed = parsePostId(id);
  if (!parsed) {
    fail(`无法解析文章 ID: ${id}`);
    continue;
  }
  const raw = readFileSync(file, 'utf8');
  let data;
  try {
    data = parseFrontmatter(raw);
  } catch (error) {
    fail(`无法解析 frontmatter: ${id} (${error.message})`);
    continue;
  }
  if (typeof data.draft !== 'boolean') {
    fail(`无法解析 frontmatter: ${id} (draft 必须是布尔值)`);
    continue;
  }
  if (data.prototype !== undefined && typeof data.prototype !== 'boolean') {
    fail(`无法解析 frontmatter: ${id} (prototype 必须是布尔值)`);
    continue;
  }
  const published =
    typeof data.published === 'string'
      ? data.published
      : data.published instanceof Date
        ? data.published.toISOString().slice(0, 10)
        : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(published)) {
    fail(`无法解析 frontmatter: ${id} (published 必须是 YYYY-MM-DD)`);
    continue;
  }
  const entry = { file, id, parsed, data, dir: dirname(file) };
  const input = {
    draft: data.draft,
    prototype: data.prototype === true,
    published,
  };
  if (isPostVisible(input, today, 'production')) visible.push(entry);
  else hidden.push(entry);
}

// 公开文章、public 与 src/assets 里出现过的资源内容属于合法产物，不能因为隐藏文章有相同内容就判泄露
const allowedHashes = new Set();
for (const dir of [join(root, 'public'), join(root, 'src', 'assets'), ...visible.map((entry) => entry.dir)]) {
  for (const file of walk(dir)) {
    if (/[\\/]index\.(md|mdx)$/.test(file)) continue;
    allowedHashes.add(sha256(file));
  }
}
const distHashes = new Map(
  distFiles.map((file) => [sha256(file), posix(relative(distDir, file))]),
);

// 原型标识只检查实际页脚标识元素，正文或代码块里提到「原型演示」等词不算泄漏
const badgeElement = /<[a-z][^>]*\sdata-demo-badge(?:\s|=|>)/i;
for (const [file, content] of distText) {
  if (!file.endsWith('.html')) continue;
  if (badgeElement.test(content)) {
    fail(`生产产物包含页脚原型标识元素 data-demo-badge: ${posix(relative(root, file))}`);
  }
}

for (const entry of hidden) {
  const route = `${entry.parsed.channel}/${entry.parsed.slug}/index.html`;
  if (existsSync(join(distDir, route))) {
    fail(`隐藏文章生成了页面: ${route} (${entry.id})`);
  }

  // 标题与摘要全文匹配可能命中公开正文的合法引用，降级为警告；路由与资源哈希仍是强制检查
  const title = typeof entry.data.title === 'string' ? entry.data.title : '';
  const description = typeof entry.data.description === 'string' ? entry.data.description : '';
  for (const text of [title, description].filter((value) => value.length >= 6)) {
    for (const [file, content] of distText) {
      if (content.includes(text)) {
        warn(
          `生产产物出现隐藏文章文本 "${text.slice(0, 24)}": ${posix(relative(root, file))} (${entry.id})`,
        );
      }
    }
  }

  // 只按内容哈希判断资源归属，避免不同文章的 diagram.svg / cover.png 等同名文件互相误判
  for (const file of walk(entry.dir)) {
    if (/[\\/]index\.(md|mdx)$/.test(file)) continue;
    const hash = sha256(file);
    if (allowedHashes.has(hash)) continue;
    if (distHashes.has(hash)) {
      fail(`隐藏文章资源内容进入生产产物: ${distHashes.get(hash)} (${entry.id})`);
    }
  }
}

// Astro 把进入构建图的 MDX 模块与资源记录在这两个映射文件里；只允许出现公开文章目录下的路径
const visibleFiles = new Set(visible.map((entry) => posix(relative(root, entry.file))));
const visibleDirs = visible.map((entry) => `${posix(relative(root, entry.dir))}/`);
const contentMaps = [
  ['内容模块映射', join(root, '.astro', 'content-modules.mjs')],
  ['内容资源映射', join(root, '.astro', 'content-assets.mjs')],
];
for (const [label, file] of contentMaps) {
  if (!existsSync(file)) continue;
  const raw = readFileSync(file, 'utf8');
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {}
  const normalized = [raw, decoded].map((text) => text.replaceAll('\\', '/'));
  const referenced = new Set();
  for (const text of normalized) {
    for (const match of text.matchAll(/src\/content\/posts\/[A-Za-z0-9_\-./]+/g)) {
      referenced.add(match[0]);
    }
  }
  for (const path of referenced) {
    if (/\.(md|mdx)$/.test(path)) {
      if (!visibleFiles.has(path)) fail(`${label}包含不可见文章模块: ${path}`);
    } else if (!visibleDirs.some((dir) => path.startsWith(dir))) {
      fail(`${label}包含不可见文章资源: ${path}`);
    }
  }
}

for (const entry of visible) {
  const route = `${entry.parsed.channel}/${entry.parsed.slug}/index.html`;
  if (!existsSync(join(distDir, route))) {
    fail(`公开文章缺少页面: ${route} (${entry.id})`);
  }
}

if (warnings.length > 0) {
  console.warn(`check-dist: 警告 ${warnings.length} 条（不阻止通过）`);
  for (const warning of warnings) console.warn(`- ${warning}`);
}

for (const file of ['search/index.html', 'rss.xml', 'sitemap.xml']) {
  if (!existsSync(join(distDir, file))) fail(`缺少产物 ${file}`);
}
const indexDir = join(distDir, 'pagefind');
if (!visible.length) {
  if (existsSync(indexDir)) fail('空站点残留搜索索引');
} else {
  try {
    const manifest = JSON.parse(readFileSync(join(indexDir, 'pagefind-entry.json'), 'utf8'));
    const count = Object.values(manifest.languages).reduce((sum, lang) => sum + lang.page_count, 0);
    if (count !== visible.length) fail(`索引文章数 ${count}，预期 ${visible.length}`);
    if (!existsSync(join(indexDir, 'pagefind.js'))) fail('缺少 Pagefind 浏览器模块');
  } catch (error) {
    fail(`无法读取搜索索引清单 ${error.message}`);
  }
}

// 分享预览元信息：所有 HTML 必须有 og:image 与 twitter:image，两者一致且站内图片真实存在于产物
const SITE_ORIGIN = 'https://awdec.github.io';
const SHARE_BASE = '/blog';
const readMeta = (html, pattern) => {
  const match = pattern.exec(html);
  return match ? match[1].replaceAll('&amp;', '&') : null;
};
// 按文件头识别常见图片格式，避免目录、HTML 等存在但无法作为分享图的路径通过检查
function shareImageKind(file) {
  const buffer = readFileSync(file);
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpeg';
  if (buffer.length >= 6 && ['GIF87a', 'GIF89a'].includes(buffer.subarray(0, 6).toString('ascii'))) return 'gif';
  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  const head = buffer.subarray(0, 1024).toString('utf8').replace(/^\uFEFF/, '');
  if (/^\s*(?:<\?xml[\s\S]*?\?>\s*)?(?:<!--[\s\S]*?-->\s*)*(?:<!DOCTYPE[^>]*>\s*)?<svg[\s>]/i.test(head)) {
    return 'svg';
  }
  return null;
}
for (const [file, content] of distText) {
  if (!file.endsWith('.html')) continue;
  const rel = posix(relative(distDir, file));
  const ogImage = readMeta(content, /<meta\s+property="og:image"\s+content="([^"]*)"/i);
  const twitterImage = readMeta(content, /<meta\s+name="twitter:image"\s+content="([^"]*)"/i);
  if (!ogImage) fail(`缺少 og:image: ${rel}`);
  if (!twitterImage) fail(`缺少 twitter:image: ${rel}`);
  if (ogImage && twitterImage && ogImage !== twitterImage) {
    fail(`og:image 与 twitter:image 不一致: ${rel}`);
  }
  for (const [label, url] of [['og:image', ogImage], ['twitter:image', twitterImage]]) {
    if (!url) continue;
    if (url.startsWith(`${SITE_ORIGIN}${SHARE_BASE}/`)) {
      const encoded = url.slice(SITE_ORIGIN.length + SHARE_BASE.length + 1).split(/[?#]/)[0];
      let decoded = encoded;
      try {
        decoded = decodeURIComponent(encoded);
      } catch {}
      const full = join(distDir, decoded);
      if (!existsSync(full) || !statSync(full).isFile()) {
        fail(`${label} 指向的站内图片不存在或不是文件: ${url} (${rel})`);
        continue;
      }
      const kind = shareImageKind(full);
      if (!kind) {
        fail(`${label} 指向的文件不是支持的图片格式（PNG/JPEG/GIF/WebP/SVG）: ${url} (${rel})`);
      } else if (kind === 'svg' && label === 'og:image') {
        warn(`分享图使用 SVG，部分社交平台不渲染: ${url} (${rel})`);
      }
    } else if (url.startsWith(`${SITE_ORIGIN}/`)) {
      fail(`${label} 缺少基路径 ${SHARE_BASE}/: ${url} (${rel})`);
    } else if (!/^https?:\/\//.test(url)) {
      fail(`${label} 不是绝对 URL: ${url} (${rel})`);
    }
  }
}

if (errors.length > 0) {
  console.error(`check-dist: 发现 ${errors.length} 个问题`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(
  `check-dist: 通过（公开文章 ${visible.length} 篇，已排除隐藏文章 ${hidden.length} 篇，产物文件 ${distFiles.length} 个）`,
);
