export const escapeXml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
export const xml = (body: string) => new Response('<?xml version="1.0" encoding="UTF-8"?>\n' + body, {
  headers: { 'Content-Type': 'application/xml; charset=utf-8' },
});
