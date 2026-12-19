import type { APIRoute } from 'astro';
import { HTML_LANG, i18n } from '../i18n';
import { updateKind, updatePath, updates } from '../lib/updates';

const xml = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

// 与大事记的 RSS 分开。每条以编辑日期排序，允许在同一天发布多次，沿用固定的 id。
export const GET: APIRoute = ({ site, url }) => {
  const { lang, t, href } = i18n(url);
  const absolute = (path: string) => xml(new URL(href(path), site ?? 'https://aimunin.com').href);
  const items = updates.slice(0, 60).map(note => `    <item>
      <title>${xml(t(note.title))}</title>
      <link>${absolute(updatePath(note))}</link>
      <guid isPermaLink="false">munin-${lang}-update-${note.id}</guid>
      <pubDate>${new Date(note.date + 'T12:00:00+08:00').toUTCString()}</pubDate>
      <category>${updateKind(note) === 'site' ? t({ zh: '站点改版', en: 'Site changelog' }) : t({ zh: '内容与史料', en: 'Editorial update' })}</category>
      <description>${xml(t(note.body))}</description>
    </item>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="/rss.xsl"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <atom:link href="${absolute('/updates.xml')}" rel="self" type="application/rss+xml" />
    <title>${t({ zh: 'AI 纪年 · 编辑更新', en: 'Munin · Editorial updates' })}</title>
    <link>${absolute('/about/#log-h')}</link>
    <description>${t({ zh: '按编辑日期阅读新故事、图表、史料增补和重要修订。', en: 'New stories, charts, archival additions and significant corrections, in publication order.' })}</description>
    <language>${HTML_LANG[lang]}</language>
${items}
  </channel>
</rss>`, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
