import type { APIRoute } from 'astro';
import { getData } from '../lib/data';
import { HTML_LANG, LANGS, localePath } from '../i18n';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 自动列出全部公开页面（排除 /og/ 与 /404/），并附中英 hreflang 互指
export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL('https://aimunin.com');
  const { threads, LAST_EVENT } = getData('zh');
  const lastmod = LAST_EVENT.date.length === 7 ? `${LAST_EVENT.date}-01` : LAST_EVENT.date;

  const paths = ['/', '/chronicle/', '/threads/', '/data/', ...threads.map((t) => `/threads/${t.slug}/`), '/about/'];

  const urls = paths.flatMap((p) => {
    const alts = LANGS.map(
      (l) => `    <xhtml:link rel="alternate" hreflang="${HTML_LANG[l]}" href="${esc(new URL(localePath(l, p), base).href)}" />`,
    ).join('\n');
    const xDefault = `    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(new URL(localePath('zh', p), base).href)}" />`;
    return LANGS.map(
      (l) => `  <url>
    <loc>${esc(new URL(localePath(l, p), base).href)}</loc>
    <lastmod>${lastmod}</lastmod>
${alts}
${xDefault}
  </url>`,
    );
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
