import type { APIRoute } from 'astro';
import { getData } from '../../lib/data';
import { eventSearchText } from '../../lib/search';
import { langOf } from '../../i18n';

// 大事记跨语种搜索索引（仅在访客使用搜索框时按需拉取，英文版由 /en/data/search-index.json 复用）
export const GET: APIRoute = ({ url }) => {
  const lang = langOf(url.pathname);
  const { events, threadBySlug } = getData(lang);
  const index = Object.fromEntries(events.map((e) => [String(e.id), eventSearchText(e, lang, threadBySlug)]));
  return new Response(JSON.stringify(index), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
