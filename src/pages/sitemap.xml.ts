import type { APIRoute } from 'astro';
import { HTML_LANG, LANGS, localePath } from '../i18n';
import { pageDates, validatePageDates } from '../lib/page-dates';
import { getPagePaths } from '../lib/page-paths';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL('https://aimunin.com');
  const paths = getPagePaths();
  validatePageDates(paths.flatMap((path) => LANGS.map((l) => localePath(l, path))));

  const urls = paths.flatMap((path) => {
    const alts = LANGS.map(
      (l) => `    <xhtml:link rel="alternate" hreflang="${HTML_LANG[l]}" href="${esc(new URL(localePath(l, path), base).href)}" />`,
    ).join('\n');
    const xDefault = `    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(new URL(localePath('en', path), base).href)}" />`;
    return LANGS.map((l) => {
      const localized = localePath(l, path);
      const { dateModified } = pageDates(localized);
      const lastmod = dateModified ? `\n    <lastmod>${dateModified}</lastmod>` : '';
      return `  <url>
    <loc>${esc(new URL(localized, base).href)}</loc>${lastmod}
${alts}
${xDefault}
  </url>`;
    });
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
