import type { APIRoute } from 'astro';
import { categoryLabel, SITE } from '../config';
import { getData } from '../lib/data';
import { recordPath } from '../lib/milestones';
import { langOf, localePath } from '../i18n';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 最近 60 件事；新增事件只要写进 events.yaml，重新构建后就会出现在订阅里
// 英文版由 /en/rss.xml 复用
export const GET: APIRoute = ({ site, url }) => {
  const lang = langOf(url.pathname);
  const base = site ?? new URL('https://aimunin.com');
  const items = [...getData(lang).events]
    .reverse()
    .slice(0, 60)
    .map((e) => {
      const link = new URL(localePath(lang, recordPath(e.id)), base).href;
      const date = new Date(`${e.date.length === 7 ? e.date + '-01' : e.date}T12:00:00+08:00`).toUTCString();
      const zh = lang === 'zh';
      const body = [
        e.summary,
        e.verify && (zh ? '【待核实】' : 'Unverified · ') + e.verify,
        e.dateNote && (zh ? '【日期说明】' : 'Date note · ') + e.dateNote,
        e.note && (zh ? '【编者按】' : 'Editor’s note · ') + e.note,
      ].filter(Boolean).join('\n\n');
      return `    <item>
      <title>${esc(`${e.core ? (lang === 'en' ? '[Milestone] ' : '【里程碑】') : ''}${e.title}`)}</title>
      <link>${esc(link)}</link>
      <guid isPermaLink="false">ai-chronicle-${lang === 'en' ? 'en-' : ''}event-${e.id}</guid>
      <pubDate>${date}</pubDate>
      <category>${esc(categoryLabel(e.category, lang))}</category>
      <description>${esc(body)}</description>
    </item>`;
    })
    .join('\n');
  const self = new URL(localePath(lang, '/rss.xml'), base).href;
  // 样式表只在浏览器里直接打开时起作用：显示一页说明和最近的条目，阅读器会忽略它
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<?xml-stylesheet type="text/xsl" href="/rss.xsl"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <atom:link href="${esc(self)}" rel="self" type="application/rss+xml" />
    <title>${esc(lang === 'en' ? SITE.nameEn : `${SITE.name} ${SITE.nameEn}`)}</title>
    <link>${esc(new URL(localePath(lang, '/'), base).href)}</link>
    <description>${esc(lang === 'en' ? SITE.descriptionEn : SITE.description)}</description>
    <language>${lang === 'en' ? 'en' : 'zh-CN'}</language>
${items}
  </channel>
</rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
