import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { awPath } from '../src/lib/brand.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'og');
mkdirSync(outDir, { recursive: true });

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 140">
  <rect width="140" height="140" rx="28" fill="#0b2052"/>
  <path transform="translate(9.5 47)" fill="white" d="${awPath}"/>
</svg>`;
const mark = `<svg class="brand-mark" viewBox="0 0 121 46" fill="currentColor"><path d="${awPath}"/></svg>`;

const baseCss = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 1200px; height: 630px; overflow: hidden; }
  body {
    font-family: "Segoe UI", "Microsoft YaHei", "PingFang SC", sans-serif;
    color: var(--ink);
    background-color: var(--bg);
    background-image:
      radial-gradient(circle at 84% 16%, var(--glow) 0, transparent 44%),
      linear-gradient(var(--grid) 1px, transparent 1px),
      linear-gradient(90deg, var(--grid) 1px, transparent 1px);
    background-size: 100% 100%, 48px 48px, 48px 48px;
    padding: 52px 64px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .mono { font-family: "Cascadia Code", Consolas, monospace; }
  .top { display: flex; align-items: center; justify-content: space-between; }
  .brand { display: flex; align-items: center; gap: 14px; font-weight: 700; font-size: 26px; }
  .brand-mark {
    width: 70px; height: auto;
  }
  .eyebrow { font-size: 16px; letter-spacing: .22em; text-transform: uppercase; color: var(--accent); }
  .body { display: flex; align-items: center; justify-content: space-between; gap: 48px; }
  h1 { font-size: 92px; line-height: 1.06; letter-spacing: -0.02em; font-weight: 700; }
  .sub { margin-top: 18px; font-size: 32px; line-height: 1.4; color: var(--muted-strong); }
  .chips { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 26px; }
  .chip {
    font-size: 19px; padding: 8px 16px; border-radius: 999px;
    border: 1px solid var(--line-strong); color: var(--ink);
    background: rgba(255, 255, 255, .03);
  }
  .foot {
    display: flex; align-items: center; justify-content: space-between;
    font-size: 21px; color: var(--muted);
    border-top: 1px solid var(--line); padding-top: 20px;
  }
  .foot .sans { font-family: "Segoe UI", "Microsoft YaHei", sans-serif; }
`;

const portal = `<!doctype html><html><style>${baseCss}
  :root {
    --bg: #090c10; --ink: #e7edf1; --muted: #8b98a4; --muted-strong: #c3ced8;
    --accent: #b6c6d4; --glow: rgba(150, 170, 190, .12);
    --grid: rgba(255, 255, 255, .035); --line: rgba(255, 255, 255, .1); --line-strong: rgba(255, 255, 255, .2);
  }
  .copy { max-width: 690px; }
  h1 { font-size: 84px; }
  .stack { display: flex; flex-direction: column; gap: 16px; width: 330px; }
  .mini {
    display: flex; align-items: center; gap: 16px;
    padding: 20px 22px; border-radius: 16px;
    background: rgba(17, 24, 33, .85); border: 1px solid var(--line);
  }
  .mini svg { flex: none; }
  .mini small { display: block; font-size: 14px; letter-spacing: .18em; margin-bottom: 6px; }
  .mini strong { font-size: 23px; font-weight: 600; }
  .mini .desc { margin-top: 4px; font-size: 15px; color: var(--muted); }
</style><body>
  <div class="top">
    <div class="brand">${mark}awdec</div>
    <div class="eyebrow mono">awdec / tech notes</div>
  </div>
  <div class="body">
    <div class="copy">
      <h1>awdec 技术博客</h1>
      <p class="sub">算法竞赛 × 机器学习</p>
      <div class="chips">
        <span class="chip mono" style="border-color: rgba(82,229,176,.45); color: #52e5b0">01 · 数字终端</span>
        <span class="chip mono" style="border-color: rgba(167,139,250,.45); color: #a78bfa">02 · 未来实验室</span>
      </div>
    </div>
    <div class="stack">
      <div class="mini">
        <svg width="58" height="58" viewBox="0 0 120 84" aria-hidden="true">
          <g stroke="#52E5B0" stroke-opacity=".45" stroke-width="1.4" fill="none">
            <path d="M60 12 L30 34 L60 12 L90 34 M30 34 L18 62 M30 34 L44 62 M90 34 L76 62 M90 34 L102 62 M44 62 L76 62 M60 12 L60 62"/>
          </g>
          <g fill="#52E5B0"><rect x="55.5" y="7.5" width="9" height="9" rx="1.5"/><rect x="25.5" y="29.5" width="9" height="9" rx="1.5"/><rect x="85.5" y="29.5" width="9" height="9" rx="1.5"/><rect x="13.5" y="57.5" width="9" height="9" rx="1.5"/><rect x="39.5" y="57.5" width="9" height="9" rx="1.5"/><rect x="55.5" y="57.5" width="9" height="9" rx="1.5"/><rect x="71.5" y="57.5" width="9" height="9" rx="1.5"/><rect x="97.5" y="57.5" width="9" height="9" rx="1.5"/></g>
        </svg>
        <div>
          <small class="mono" style="color: #52e5b0">CHANNEL 01</small>
          <strong>算法竞赛</strong>
          <p class="desc">专题 · 题解 · 正确性证明</p>
        </div>
      </div>
      <div class="mini">
        <svg width="58" height="58" viewBox="0 0 120 84" aria-hidden="true">
          <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#A78BFA"/><stop offset="1" stop-color="#60A5FA"/></linearGradient></defs>
          <g stroke="url(#g)" stroke-opacity=".45" stroke-width="1.4" fill="none">
            <path d="M26 18 H60 M26 42 H60 M26 66 H60 M60 18 H94 M60 42 H94 M60 66 H94 M26 18 H60 M60 66 H94"/>
          </g>
          <g fill="url(#g)"><circle cx="26" cy="18" r="5"/><circle cx="26" cy="42" r="5"/><circle cx="26" cy="66" r="5"/><circle cx="60" cy="18" r="5"/><circle cx="60" cy="42" r="5"/><circle cx="60" cy="66" r="5"/><circle cx="94" cy="18" r="5"/><circle cx="94" cy="42" r="5"/><circle cx="94" cy="66" r="5"/></g>
        </svg>
        <div>
          <small class="mono" style="color: #a78bfa">CHANNEL 02</small>
          <strong>机器学习</strong>
          <p class="desc">论文 · 推导 · 实验复现</p>
        </div>
      </div>
    </div>
  </div>
  <div class="foot mono"><span>awdec.github.io/blog</span><span class="sans">把推导写清楚，把代码读明白。</span></div>
</body></html>`;

const algorithm = `<!doctype html><html><style>${baseCss}
  :root {
    --bg: #0a1014; --ink: #dbe8e1; --muted: #7f958b; --muted-strong: #b9cbc1;
    --accent: #52e5b0; --glow: rgba(82, 229, 176, .16);
    --grid: rgba(82, 229, 176, .065); --line: rgba(82, 229, 176, .18); --line-strong: rgba(82, 229, 176, .4);
  }
  .copy { max-width: 560px; }
  .terminal { width: 440px; border-radius: 18px; overflow: hidden; border: 1px solid rgba(82,229,176,.38); background: rgba(15, 24, 29, .92); box-shadow: 0 24px 60px rgba(0,0,0,.45); }
  .bar { display: flex; align-items: center; gap: 8px; padding: 14px 18px; border-bottom: 1px solid rgba(82,229,176,.18); }
  .bar i { width: 10px; height: 10px; border-radius: 50%; background: rgba(82,229,176,.35); }
  .bar i:first-child { background: #52e5b0; }
  .bar span { margin-left: 10px; font-size: 14px; color: #7f958b; letter-spacing: .12em; }
  pre { padding: 20px 22px 24px; font-family: "Cascadia Code", Consolas, monospace; font-size: 17px; line-height: 1.72; color: #52e5b0; white-space: pre; }
  pre .c { color: #ffb454; }
  pre .m { color: #7f958b; }
</style><body>
  <div class="top">
    <div class="brand">${mark}awdec</div>
    <div class="eyebrow mono">CHANNEL 01 · 数字终端</div>
  </div>
  <div class="body">
    <div class="copy">
      <h1>算法竞赛</h1>
      <p class="sub">专题 · 题解 · 正确性证明</p>
      <div class="chips">
        <span class="chip">图论</span><span class="chip">动态规划</span><span class="chip">数据结构</span>
      </div>
    </div>
    <div class="terminal">
      <div class="bar"><i></i><i></i><i></i><span class="mono">dijkstra.cpp</span></div>
      <pre><span class="m">// 松弛与过期堆元素</span>
<span class="c">while</span> (!pq.empty()) {
  <span class="c">auto</span> [d, v] = pq.top();
  pq.pop();
  <span class="c">if</span> (d != dist[v]) <span class="c">continue</span>;
  <span class="c">for</span> (<span class="c">auto</span> [to, w] : g[v])
    <span class="c">if</span> (d + w &lt; dist[to]) {
      dist[to] = d + w;
      pq.push({dist[to], to});
    }
}</pre>
    </div>
  </div>
  <div class="foot mono"><span>awdec.github.io/blog/algorithm/</span><span class="sans">把推导写清楚</span></div>
</body></html>`;

const ml = `<!doctype html><html><style>${baseCss}
  :root {
    --bg: #0b0d19; --ink: #e9e6f8; --muted: #9b98bb; --muted-strong: #c9c6e4;
    --accent: #a78bfa; --glow: rgba(167, 139, 250, .18);
    --grid: rgba(167, 139, 250, .05); --line: rgba(167, 139, 250, .2); --line-strong: rgba(167, 139, 250, .44);
  }
  .copy { max-width: 560px; }
  .paper { width: 440px; border-radius: 18px; border: 1px solid rgba(167,139,250,.42); background: rgba(20, 24, 51, .9); box-shadow: 0 24px 60px rgba(0,0,0,.45); padding: 20px 22px 22px; }
  .paper .label { display: flex; align-items: center; justify-content: space-between; font-size: 14px; letter-spacing: .16em; color: #a78bfa; margin-bottom: 10px; }
  .paper .label span:last-child { color: #9b98bb; letter-spacing: .08em; }
  .paper svg { display: block; margin: 4px auto 10px; }
  .formula { margin-top: 4px; padding-top: 14px; border-top: 1px solid rgba(167,139,250,.2); font-family: "Cascadia Code", Consolas, monospace; font-size: 17px; color: #e9e6f8; text-align: center; white-space: nowrap; }
  .formula b { color: #60a5fa; font-weight: 600; }
</style><body>
  <div class="top">
    <div class="brand">${mark}awdec</div>
    <div class="eyebrow mono">CHANNEL 02 · 未来实验室</div>
  </div>
  <div class="body">
    <div class="copy">
      <h1>机器学习</h1>
      <p class="sub">论文精读 · 公式推导 · 实验复现</p>
      <div class="chips">
        <span class="chip">生成模型</span><span class="chip">Diffusion</span><span class="chip">表征学习</span>
      </div>
    </div>
    <div class="paper">
      <div class="label mono"><span>FORWARD PROCESS</span><span>q(x_t | x_0)</span></div>
      <svg width="360" height="230" viewBox="0 0 360 230" aria-hidden="true">
        <defs>
          <linearGradient id="net" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#A78BFA"/><stop offset="1" stop-color="#60A5FA"/></linearGradient>
        </defs>
        <g stroke="url(#net)" stroke-opacity=".32" stroke-width="1.2" fill="none">
          <path d="M60 45 L180 45 M60 45 L180 115 M60 45 L180 185 M60 115 L180 45 M60 115 L180 115 M60 115 L180 185 M60 185 L180 45 M60 185 L180 115 M60 185 L180 185"/>
          <path d="M180 45 L300 45 M180 45 L300 115 M180 45 L300 185 M180 115 L300 45 M180 115 L300 115 M180 115 L300 185 M180 185 L300 45 M180 185 L300 115 M180 185 L300 185"/>
        </g>
        <g fill="url(#net)">
          <circle cx="60" cy="45" r="11"/><circle cx="60" cy="115" r="11"/><circle cx="60" cy="185" r="11"/>
          <circle cx="180" cy="45" r="11"/><circle cx="180" cy="115" r="11"/><circle cx="180" cy="185" r="11"/>
          <circle cx="300" cy="45" r="11"/><circle cx="300" cy="115" r="11"/><circle cx="300" cy="185" r="11"/>
        </g>
        <g fill="none" stroke="#A78BFA" stroke-opacity=".55" stroke-width="1.2" stroke-dasharray="4 5">
          <circle cx="60" cy="115" r="20"/><circle cx="180" cy="115" r="20"/><circle cx="300" cy="115" r="20"/>
        </g>
      </svg>
      <div class="formula">x_t = √ᾱ_t · x_0 + √(1 − ᾱ_t) · <b>ε</b></div>
    </div>
  </div>
  <div class="foot mono"><span>awdec.github.io/blog/ml/</span><span class="sans">把代码读明白</span></div>
</body></html>`;

async function launch() {
  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel, headless: true });
    } catch {}
  }
  return chromium.launch({ headless: true });
}

const designs = [
  { file: 'default.png', html: portal },
  { file: 'algorithm.png', html: algorithm },
  { file: 'ml.png', html: ml },
];

const browser = await launch();
try {
  writeFileSync(join(root, 'public', 'favicon.svg'), favicon + '\n');
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  for (const design of designs) {
    await page.setContent(design.html, { waitUntil: 'load' });
    await page.screenshot({ path: join(outDir, design.file), type: 'png' });
    console.log(`已生成 public/og/${design.file}`);
  }
} finally {
  await browser.close();
}
