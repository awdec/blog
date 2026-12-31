import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { navigate } from 'astro:transitions/client';

export type StageChannel = 'algorithm' | 'ml';

interface Props {
  channel: StageChannel;
}

const NODE_COUNT = 12;

const COORDS: Record<StageChannel, [number, number][]> = {
  algorithm: [
    [210, 28], [130, 76], [290, 76], [66, 126], [176, 126], [252, 126], [352, 126], [36, 182], [116, 182], [206, 182], [298, 182], [384, 182],
  ],
  ml: [
    [70, 52], [70, 110], [70, 168], [164, 52], [164, 110], [164, 168], [258, 52], [258, 110], [258, 168], [352, 52], [352, 110], [352, 168],
  ],
};

const ALGORITHM_EDGES: [number, number][] = [
  [0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6], [3, 7], [3, 8], [4, 8], [5, 10], [6, 11], [8, 9], [9, 10],
];

const ML_EDGES: [number, number][] = [];
for (let layer = 0; layer < 3; layer++) {
  for (let from = 0; from < 3; from++) {
    for (let to = 0; to < 3; to++) {
      ML_EDGES.push([layer * 3 + from, (layer + 1) * 3 + to]);
    }
  }
}

const GRID_VERTICAL = Array.from({ length: 6 }, (_, i) => 40 + i * 68);
const GRID_HORIZONTAL = Array.from({ length: 5 }, (_, i) => 28 + i * 42);

// 450–650ms 频道切换：先散旧边，再移节点并渐变主题色，最后绘新连线
const TIMING = {
  leave: 0.1,
  moveDelay: 0.1,
  move: 0.22,
  drawDelay: 0.34,
  draw: 0.18,
  stagger: 0.012,
  staggerMax: 5,
};
const TOTAL_MS = 620;
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const ALGO_COLOR = 'var(--algo)';
const ML_COLOR = 'var(--ml)';
const ML_COLOR_2 = 'var(--ml-2)';

const linePath = ([x1, y1]: [number, number], [x2, y2]: [number, number]) => `M ${x1} ${y1} L ${x2} ${y2}`;
const curvePath = ([x1, y1]: [number, number], [x2, y2]: [number, number]) => {
  const dx = (x2 - x1) * 0.45;
  return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
};

interface PendingNav {
  target: StageChannel;
  href: string | null;
}

export default function ChannelStage({ channel }: Props) {
  const [display, setDisplay] = useState<StageChannel>(channel);
  const displayRef = useRef<StageChannel>(channel);
  const channelRef = useRef<StageChannel>(channel);
  const animatingRef = useRef(false);
  const pendingRef = useRef<PendingNav | null>(null);
  const timerRef = useRef<number | null>(null);

  channelRef.current = channel;

  const begin = useCallback((target: StageChannel, href: string | null) => {
    animatingRef.current = true;
    displayRef.current = target;
    setDisplay(target);

    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      animatingRef.current = false;

      const pending = pendingRef.current;
      pendingRef.current = null;

      if (pending) {
        if (pending.target !== displayRef.current) {
          begin(pending.target, pending.href);
          return;
        }
        if (pending.href) {
          void navigate(pending.href);
        }
        return;
      }

      if (href) {
        void navigate(href);
      }
    }, TOTAL_MS);
  }, []);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const anchor = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[data-channel-link]');
      if (!anchor) return;

      const target = anchor.dataset.channelLink;
      if (target !== 'algorithm' && target !== 'ml') return;

      // 减少动态效果时退化为普通链接跳转
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      const origin = channelRef.current;
      const href = target === origin ? null : anchor.href;

      if (animatingRef.current) {
        event.preventDefault();
        event.stopPropagation();
        pendingRef.current = { target, href };
        return;
      }

      if (target === displayRef.current) return; // 当前所在频道：交给默认导航

      event.preventDefault();
      event.stopPropagation();
      begin(target, href);
    };

    // 捕获阶段优先于 ClientRouter 的文档级点击拦截；这样动画结束后再由我们调用 navigate()
    window.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('click', onClick, true);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      animatingRef.current = false;
      pendingRef.current = null;
    };
  }, [begin]);

  const isML = display === 'ml';
  const coords = COORDS[display];
  const nodeFill = isML ? ML_COLOR : ALGO_COLOR;

  return (
    <div className="w-full" data-stage-channel={display}>
      <svg
        viewBox="0 0 420 220"
        role="img"
        aria-label={isML ? '神经网络分层连线示意图' : '坐标网格上的图与树节点示意图'}
        className="block h-auto w-full"
      >
        <defs>
          <linearGradient id="ml-edge-gradient" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={ML_COLOR} />
            <stop offset="100%" stopColor={ML_COLOR_2} />
          </linearGradient>
          <radialGradient id="ml-glow-violet" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={ML_COLOR} style={{ stopOpacity: 'var(--stage-glow-a)' }} />
            <stop offset="100%" stopColor={ML_COLOR} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="ml-glow-blue" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={ML_COLOR_2} style={{ stopOpacity: 'var(--stage-glow-b)' }} />
            <stop offset="100%" stopColor={ML_COLOR_2} stopOpacity="0" />
          </radialGradient>
        </defs>

        <motion.g
          initial={false}
          animate={{ opacity: isML ? 0 : 1 }}
          transition={{ duration: isML ? 0.18 : 0.3, delay: isML ? 0 : 0.16 }}
        >
          {GRID_VERTICAL.map((x) => (
            <line key={`v-${x}`} x1={x} x2={x} y1={8} y2={212} stroke={ALGO_COLOR} strokeOpacity={0.1} strokeWidth={1} />
          ))}
          {GRID_HORIZONTAL.map((y) => (
            <line key={`h-${y}`} x1={8} x2={412} y1={y} y2={y} stroke={ALGO_COLOR} strokeOpacity={0.1} strokeWidth={1} />
          ))}
          <text x={16} y={205} fill={ALGO_COLOR} fillOpacity={0.5} fontSize="8" fontFamily="monospace">
            graph(n, m)
          </text>
          <text x={330} y={19} fill={ALGO_COLOR} fillOpacity={0.5} fontSize="8" fontFamily="monospace">
            O((n+m) log n)
          </text>
        </motion.g>

        <motion.g
          initial={false}
          animate={{ opacity: isML ? 1 : 0 }}
          transition={{ duration: isML ? 0.3 : 0.16, delay: isML ? 0.14 : 0 }}
        >
          <circle cx={105} cy={80} r={84} fill="url(#ml-glow-violet)" />
          <circle cx={312} cy={128} r={84} fill="url(#ml-glow-blue)" />
          <path d="M 18 172 C 120 120, 250 190, 402 118" fill="none" stroke={ML_COLOR} strokeOpacity={0.25} strokeWidth={1} strokeDasharray="3 5" />
          <path d="M 18 58 C 130 96, 250 24, 402 62" fill="none" stroke={ML_COLOR_2} strokeOpacity={0.22} strokeWidth={1} strokeDasharray="3 5" />
        </motion.g>

        <g>
          {ALGORITHM_EDGES.map(([a, b], index) => {
            const active = display === 'algorithm';
            return (
              <motion.path
                key={`algo-edge-${a}-${b}`}
                d={linePath(COORDS.algorithm[a], COORDS.algorithm[b])}
                fill="none"
                stroke={ALGO_COLOR}
                strokeWidth={1.2}
                strokeOpacity={0.55}
                strokeLinecap="round"
                initial={false}
                animate={{ pathLength: active ? 1 : 0, opacity: active ? 1 : 0 }}
                transition={
                  active
                    ? {
                        pathLength: {
                          duration: TIMING.draw,
                          delay: TIMING.drawDelay + (index % (TIMING.staggerMax + 1)) * TIMING.stagger,
                          ease: 'easeOut',
                        },
                        opacity: { duration: 0.06, delay: TIMING.drawDelay },
                      }
                    : {
                        pathLength: { duration: TIMING.leave, ease: 'easeIn' },
                        opacity: { duration: TIMING.leave, ease: 'easeIn' },
                      }
                }
              />
            );
          })}
        </g>

        <g>
          {ML_EDGES.map(([a, b], index) => {
            const active = display === 'ml';
            return (
              <motion.path
                key={`ml-edge-${a}-${b}`}
                d={curvePath(COORDS.ml[a], COORDS.ml[b])}
                fill="none"
                stroke="url(#ml-edge-gradient)"
                strokeWidth={0.9}
                strokeOpacity={0.45}
                initial={false}
                animate={{ pathLength: active ? 1 : 0, opacity: active ? 1 : 0 }}
                transition={
                  active
                    ? {
                        pathLength: {
                          duration: TIMING.draw,
                          delay: TIMING.drawDelay + (index % (TIMING.staggerMax + 1)) * TIMING.stagger,
                          ease: 'easeOut',
                        },
                        opacity: { duration: 0.06, delay: TIMING.drawDelay },
                      }
                    : {
                        pathLength: { duration: TIMING.leave, ease: 'easeIn' },
                        opacity: { duration: TIMING.leave, ease: 'easeIn' },
                      }
                }
              />
            );
          })}
        </g>

        <g>
          {Array.from({ length: NODE_COUNT }, (_, index) => {
            const [x, y] = coords[index];
            return (
              <motion.rect
                key={`node-${index}`}
                className="stage-node"
                width={14}
                height={14}
                style={{ fill: nodeFill }}
                initial={false}
                animate={{ x: x - 7, y: y - 7, rx: isML ? 7 : 2.5 }}
                transition={{
                  duration: TIMING.move,
                  delay: TIMING.moveDelay + index * 0.005,
                  ease: EASE,
                }}
              />
            );
          })}
        </g>
      </svg>
    </div>
  );
}
