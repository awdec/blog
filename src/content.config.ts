import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const posts = defineCollection({
  loader: glob({ base: './src/content/posts', pattern: '**/*.{md,mdx}' }),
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
