import type { APIRoute } from 'astro';
import { CHANNEL_LIST } from '../lib/channels';
import { getPosts } from '../lib/posts';
import { postHref, channelHref, homeHref } from '../lib/url';
import { xml } from '../lib/xml';

export const GET: APIRoute = async ({ site }) => {
  const paths = [homeHref(), ...CHANNEL_LIST.map(c => channelHref(c.id)), ...(await getPosts()).map(p => postHref(p.id))];
  return xml(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map(path =>
    `<url><loc>${new URL(path, site)}</loc></url>`).join('')}</urlset>`);
};
