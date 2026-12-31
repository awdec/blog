import { useState } from 'react';

const T = 1000;
const BETAS = Array.from({ length: T }, (_, i) => 1e-4 + ((0.02 - 1e-4) * i) / (T - 1));
const ALPHA_BAR: number[] = (() => {
  const values = [1];
  for (let t = 1; t < T; t++) {
    values.push(values[t - 1] * (1 - BETAS[t - 1]));
  }
  return values;
})();

export default function NoiseScheduleDemo() {
  const [t, setT] = useState(500);
  const alphaBar = ALPHA_BAR[t];
  const signal = Math.sqrt(alphaBar);
  const noise = Math.sqrt(1 - alphaBar);

  return (
    <section className="demo-panel" aria-label="前向加噪权重交互演示" data-noise-demo>
      <div className="demo-head">
        <p className="demo-kicker">INTERACTIVE / 前向过程</p>
        <p className="demo-value" aria-live="polite" data-demo-value>
          t = {t}
        </p>
      </div>

      <div className="demo-bars">
        <div className="demo-bar-row">
          <span className="demo-bar-label">信号系数 √ᾱₜ</span>
          <div className="demo-track" aria-hidden="true">
            <span className="demo-fill demo-fill-signal" style={{ width: `${signal * 100}%` }} />
          </div>
          <span className="demo-bar-num" data-demo-signal>
            {signal.toFixed(3)}
          </span>
        </div>
        <div className="demo-bar-row">
          <span className="demo-bar-label">噪声系数 √(1-ᾱₜ)</span>
          <div className="demo-track" aria-hidden="true">
            <span className="demo-fill demo-fill-noise" style={{ width: `${noise * 100}%` }} />
          </div>
          <span className="demo-bar-num" data-demo-noise>
            {noise.toFixed(3)}
          </span>
        </div>
      </div>

      <label className="demo-slider-label" htmlFor="noise-step">
        拖动时间步 t
      </label>
      <input
        id="noise-step"
        className="demo-slider"
        type="range"
        min={0}
        max={T - 1}
        step={1}
        value={t}
        onChange={(event) => setT(Number(event.target.value))}
      />
      <p className="demo-note">
        当 t 增大时，原始信号 x₀ 的系数 √ᾱₜ 趋近 0，噪声系数 √(1-ᾱₜ) 趋近 1：<code>q(x_t | x_0)</code>{' '}
        逐步退化为标准高斯分布。
      </p>
    </section>
  );
}
