import type { APIRoute } from 'astro';
import { getPosts } from '../lib/posts';
import { postHref, homeHref } from '../lib/url';
import { escapeXml, xml } from '../lib/xml';

export const GET: APIRoute = async ({ site }) => {
  const items = (await getPosts()).map(({ id, data }) => {
    const link = new URL(postHref(id), site).href;
    const date = new Date(data.published + 'T00:00:00+08:00').toUTCString();
    return `<item><title>${escapeXml(data.title)}</title><link>${link}</link><guid>${link}</guid>
      <pubDate>${date}</pubDate><description>${escapeXml(data.description)}</description></item>`;
  });
  return xml(`<rss version="2.0"><channel><title>awdec 技术博客</title><link>${new URL(homeHref(), site)}</link>
    <description>算法竞赛与机器学习</description><language>zh-CN</language>${items.join('')}</channel></rss>`);
};
