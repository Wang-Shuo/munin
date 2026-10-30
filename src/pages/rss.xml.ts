import type { APIRoute } from 'astro';
import { SITE } from '../config';
import { events } from '../lib/data';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 最近 60 件事；新增事件只要写进 events.yaml，重新构建后就会出现在订阅里
export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL('https://example.com');
  const items = [...events]
    .reverse()
    .slice(0, 60)
    .map((e) => {
      const link = new URL(`/chronicle/#e${e.id}`, base).href;
      const date = new Date(`${e.date.length === 7 ? e.date + '-01' : e.date}T12:00:00+08:00`).toUTCString();
      const body = [e.summary, e.note].filter(Boolean).join('\n\n');
      return `    <item>
      <title>${esc(`${e.core ? '【里程碑】' : ''}${e.title}`)}</title>
      <link>${esc(link)}</link>
      <guid isPermaLink="false">ai-chronicle-event-${e.id}</guid>
      <pubDate>${date}</pubDate>
      <category>${esc(e.category)}</category>
      <description>${esc(body)}</description>
    </item>`;
    })
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${esc(`${SITE.name} ${SITE.nameEn}`)}</title>
    <link>${esc(base.href)}</link>
    <description>${esc(SITE.description)}</description>
    <language>zh-CN</language>
${items}
  </channel>
</rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
