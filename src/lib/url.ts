import type { ChannelId } from './channels';

const RAW_BASE = import.meta.env.BASE_URL || '/';
const BASE = RAW_BASE.endsWith('/') ? RAW_BASE.slice(0, -1) : RAW_BASE;

export function withBase(path: string): string {
  if (/^[a-z][a-z0-9+.-]*:/i.test(path) || path.startsWith('//') || path.startsWith('#')) {
    return path;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (BASE && (normalized === BASE || normalized.startsWith(`${BASE}/`))) {
    return normalized;
  }
  return `${BASE}${normalized}` || '/';
}

export const homeHref = () => withBase('/');
export const channelHref = (channel: ChannelId) => withBase(`/${channel}/`);
export const postHref = (id: string) => withBase(`/${id}/`);

export const EXTERNAL_LINKS = {
  homepage: 'https://awdec.github.io/',
};
