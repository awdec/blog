export type ChannelId = 'algorithm' | 'ml';
export type ChannelTheme = 'portal' | ChannelId;

export interface ChannelInfo {
  id: ChannelId;
  index: string;
  name: string;
  shortName: string;
  english: string;
  tagline: string;
  description: string;
  layout: string;
}

export const CHANNELS: Record<ChannelId, ChannelInfo> = {
  algorithm: {
    id: 'algorithm',
    index: '01',
    name: '算法竞赛',
    shortName: '算法',
    english: 'Algorithm',
    tagline: '专题 · 题解 · 比赛复盘',
    description: '从松弛操作到正确性证明，把每一道题的想法、复杂度与易错点写清楚。',
    layout: '数字终端',
  },
  ml: {
    id: 'ml',
    index: '02',
    name: '机器学习',
    shortName: '机器学习',
    english: 'Machine Learning',
    tagline: '理论 · 论文精读 · 实验复现',
    description: '推导公式、拆解论文、复现实验，在连续的曲线里理解模型为什么有效。',
    layout: '未来实验室',
  },
};

export const CHANNEL_LIST: ChannelInfo[] = [CHANNELS.algorithm, CHANNELS.ml];

export function isChannelId(value: unknown): value is ChannelId {
  return value === 'algorithm' || value === 'ml';
}
