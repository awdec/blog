import { getCollection, type CollectionEntry } from 'astro:content';
import type { ChannelId } from './channels';
import { beijingDate, isPostVisible, parsePostId, type ContentMode } from './content-rules';

export type PostEntry = CollectionEntry<'posts'>;

export const CONTENT_MODE: ContentMode = import.meta.env.DEV
  ? 'dev'
  : __PROTOTYPE_DEMO__
    ? 'prototype'
    : 'production';

export const SHOW_DEMO_BADGE = CONTENT_MODE !== 'production';

export function beijingToday(): string {
  return beijingDate();
}

export async function getPosts(): Promise<PostEntry[]> {
  const today = beijingToday();
  const entries = await getCollection('posts', ({ data }) =>
    isPostVisible(data, today, CONTENT_MODE)
  );
  return [...entries].sort(
    (a, b) => b.data.published.localeCompare(a.data.published) || a.id.localeCompare(b.id)
  );
}

export function postsByChannel(posts: PostEntry[], channel: ChannelId): PostEntry[] {
  return posts.filter((post) => parsePostId(post.id)?.channel === channel);
}

export function postTransitionName(id: string): string {
  return `post-title-${id.replaceAll('/', '-')}`;
}

export function readingMinutes(body: string | undefined): number {
  if (!body) return 1;
  const plain = body.replace(/```[\s\S]*?```/g, ' ').replace(/[#>*`|_\-()[\]{}]/g, ' ');
  const cjk = (plain.match(/[\u4e00-\u9fff]/g) ?? []).length;
  const latin = (plain.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9]+/g) ?? []).length;
  return Math.max(1, Math.ceil((cjk + latin * 1.4) / 320));
}
