import type { ChannelId } from './channels';

export type ContentMode = 'dev' | 'prototype' | 'production';

export interface VisibilityInput {
  draft: boolean;
  prototype?: boolean;
  published: string;
}

export interface PostIdParts {
  channel: ChannelId;
  slug: string;
}

const POST_ID_RE = /^(algorithm|ml)\/([a-z0-9]+(?:-[a-z0-9]+)*)$/;

export function parsePostId(id: string): PostIdParts | null {
  const match = POST_ID_RE.exec(id);
  if (!match) return null;
  return { channel: match[1] as ChannelId, slug: match[2] };
}

/** 北京时间的 YYYY-MM-DD（Asia/Shanghai 无夏令时，固定 UTC+8）。 */
export function beijingDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/**
 * 三种模式的内容可见性：
 * - dev：草稿、未来日期与原型测试数据全部可见；
 * - prototype：公开文章 + 原型测试数据，排除普通草稿与未来日期文章；
 * - production：仅公开文章（非草稿、非原型、发布日期不晚于北京时间当天）。
 */
export function isPostVisible(post: VisibilityInput, today: string, mode: ContentMode): boolean {
  if (post.prototype === true) return mode !== 'production';
  if (mode === 'dev') return true;
  if (post.draft) return false;
  return post.published <= today;
}
