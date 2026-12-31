import { getCollection, type CollectionEntry } from 'astro:content';
import type { ChannelId } from './channels';

export type PostEntry = CollectionEntry<'posts'>;

export function beijingToday(): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

// Dev server and the explicit prototype build show test data; production builds never do.
const showcaseMode = import.meta.env.DEV || __PROTOTYPE_DEMO__;

export async function getPosts(): Promise<PostEntry[]> {
  const today = beijingToday();
  const entries = await getCollection('posts', ({ data }) =>
    showcaseMode || (!data.draft && !data.prototype && data.published <= today)
  );
  return [...entries].sort(
    (a, b) => b.data.published.localeCompare(a.data.published) || a.id.localeCompare(b.id)
  );
}

export function postsByChannel(posts: PostEntry[], channel: ChannelId): PostEntry[] {
  return posts.filter((post) => post.id.startsWith(`${channel}/`));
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
