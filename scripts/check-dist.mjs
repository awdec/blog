import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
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
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!match) return {};
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line);
    if (!kv) continue;
    const key = kv[1];
    let value = kv[2].trim();
    if (value === 'true') data[key] = true;
    else if (value === 'false') data[key] = false;
    else if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1).replace(/\\"/g, '"');
      data[key] = value;
    } else {
      data[key] = value;
    }
  }
  return data;
}

function sha256(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const errors = [];
const fail = (message) => errors.push(message);

if (!existsSync(distDir)) {
  console.error('check-dist: dist 目录不存在，请先运行 npm run build');
  process.exit(1);
}

const distFiles = walk(distDir);
const distText = new Map();
for (const file of distFiles) {
  const ext = extname(file).toLowerCase();
  if (['.html', '.js', '.mjs', '.css', '.json', '.xml', '.txt', '.svg'].includes(ext)) {
    distText.set(file, readFileSync(file, 'utf8'));
  }
}

const today = beijingDate();
const postFiles = walk(postsDir).filter((file) => /[\\/]index\.(md|mdx)$/.test(file));
const visible = [];
const hidden = [];
for (const file of postFiles) {
  const rel = relative(postsDir, file).split(sep).join('/');
  const id = rel.replace(/\/index\.(md|mdx)$/, '');
  const parsed = parsePostId(id);
  if (!parsed) {
    fail(`无法解析文章 ID: ${id}`);
    continue;
  }
  const raw = readFileSync(file, 'utf8');
  const data = parseFrontmatter(raw);
  const entry = { file, id, parsed, data, raw, dir: dirname(file) };
  const input = {
    draft: data.draft === true,
    prototype: data.prototype === true,
    published: typeof data.published === 'string' ? data.published : '',
  };
  if (isPostVisible(input, today, 'production')) visible.push(entry);
  else hidden.push(entry);
}

const visibleHashes = new Set();
for (const entry of visible) {
  for (const file of walk(entry.dir)) {
    if (/[\\/]index\.(md|mdx)$/.test(file)) continue;
    visibleHashes.add(sha256(file));
  }
}

const distFileNames = distFiles.map((file) => basename(file));
const distHashes = new Map(distFiles.map((file) => [sha256(file), relative(distDir, file).split(sep).join('/')]));

for (const marker of ['data-demo-badge', '原型演示', '开发模式 · 含草稿与原型测试数据']) {
  for (const [file, content] of distText) {
    if (content.includes(marker)) {
      fail(`生产产物包含开发/原型标识 "${marker}": ${relative(root, file)}`);
    }
  }
}

for (const entry of hidden) {
  const route = `${entry.parsed.channel}/${entry.parsed.slug}/index.html`;
  if (existsSync(join(distDir, route))) {
    fail(`隐藏文章生成了页面: ${route} (${entry.id})`);
  }

  const title = typeof entry.data.title === 'string' ? entry.data.title : '';
  const description = typeof entry.data.description === 'string' ? entry.data.description : '';
  for (const text of [title, description].filter((value) => value.length >= 6)) {
    for (const [file, content] of distText) {
      if (content.includes(text)) {
        fail(`生产产物包含隐藏文章文本 "${text.slice(0, 24)}": ${relative(root, file)} (${entry.id})`);
      }
    }
  }

  for (const file of walk(entry.dir)) {
    if (/[\\/]index\.(md|mdx)$/.test(file)) continue;
    const hash = sha256(file);
    const stem = basename(file, extname(file));
    const pattern = new RegExp(`^${escapeRegExp(stem)}\\.[A-Za-z0-9_-]+\\.`);
    const leaked = distFileNames.find((name) => pattern.test(name));
    if (leaked) {
      fail(`隐藏文章资源进入生产产物: ${leaked} (${entry.id})`);
    }
    if (!visibleHashes.has(hash) && distHashes.has(hash)) {
      fail(`隐藏文章资源内容与生产产物一致: ${distHashes.get(hash)} (${entry.id})`);
    }
  }

  if (entry.file.endsWith('.mdx')) {
    const imports = [...entry.raw.matchAll(/^import\s+\w+\s+from\s+['"]([^'"]+)['"]/gm)]
      .map((match) => match[1])
      .filter((specifier) => specifier.startsWith('.'));
    for (const specifier of imports) {
      const target = join(entry.dir, specifier);
      if (!existsSync(target)) continue;
      const stem = basename(target, extname(target));
      const pattern = new RegExp(`^${escapeRegExp(stem)}\\.[A-Za-z0-9_-]+\\.`);
      const leaked = distFileNames.find((name) => pattern.test(name));
      if (leaked) {
        fail(`隐藏 MDX 文章组件进入生产产物: ${leaked} (${entry.id})`);
      }
    }
  }
}

for (const entry of visible) {
  const route = `${entry.parsed.channel}/${entry.parsed.slug}/index.html`;
  if (!existsSync(join(distDir, route))) {
    fail(`公开文章缺少页面: ${route} (${entry.id})`);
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
