import { defineCollection } from 'astro:content';
import { glob, type DataStore, type Loader } from 'astro/loaders';
import { z } from 'astro/zod';
import {
  beijingDate,
  isPostVisible,
  type ContentMode,
  type VisibilityInput,
} from './lib/content-rules';

const nodeEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
  ?.env;
const mode: ContentMode = import.meta.env.DEV
  ? 'dev'
  : nodeEnv?.PROTOTYPE_DEMO === '1'
    ? 'prototype'
    : 'production';

// 在内容进入 store 之前按当前模式过滤：不可见文章的 MDX 模块、相对路径图片才不会进入构建图
const postsLoader: Loader = {
  name: 'visible-posts-loader',
  load: async (context) => {
    const source = glob({ base: './src/content/posts', pattern: '**/*.{md,mdx}' });
    const { store } = context;
    const today = beijingDate();
    const isVisible = (data: Record<string, unknown>) =>
      isPostVisible(data as unknown as VisibilityInput, today, mode);
    const visibleStore = {
      ...store,
      get: (key: string) => {
        const entry = store.get(key);
        return entry && isVisible(entry.data) ? entry : undefined;
      },
      has: (key: string) => {
        const entry = store.get(key);
        return Boolean(entry && isVisible(entry.data));
      },
      set: (entry: Parameters<DataStore['set']>[0]) => {
        if (!isVisible(entry.data)) {
          store.delete(entry.id);
          return false;
        }
        return store.set(entry);
      },
    } as DataStore;
    await source.load({ ...context, store: visibleStore });
  },
};

const posts = defineCollection({
  loader: postsLoader,
  schema: z.looseObject({
    title: z.string().min(1),
    description: z.string().min(1),
    published: z.iso.date(),
    tags: z.array(z.string().min(1)).min(1),
    draft: z.boolean(),
    kind: z.string().min(1),
    slug: z.never().optional(),
    prototype: z.boolean().default(false),
    updated: z.iso.date().optional(),
    cover: z.string().min(1).optional(),
    coverAlt: z.string().optional(),
    series: z.string().min(1).optional(),
    seriesOrder: z.number().int().min(1).optional(),
    platform: z.string().optional(),
    problemId: z.string().optional(),
    problemUrl: z.url().optional(),
    rating: z.union([z.string(), z.number()]).optional(),
    contest: z.string().optional(),
    contestDate: z.iso.date().optional(),
    timeComplexity: z.string().optional(),
    spaceComplexity: z.string().optional(),
    direction: z.string().optional(),
    paperUrl: z.url().optional(),
    paperYear: z.number().int().min(1900).max(2100).optional(),
    repoUrl: z.url().optional(),
    reproductionStatus: z.string().optional(),
    environment: z.string().optional(),
  }),
});

export const collections = { posts };
