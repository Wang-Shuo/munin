import type { APIRoute } from 'astro';
import { getData } from '../../lib/data';
import { categoryLabel } from '../../config';
import { langOf } from '../../i18n';

// 开放数据：派生字段（纪元天数、所在的 AI 年、前序与后续事件）一并给出。英文版由 /en/data/events.json 复用
export const GET: APIRoute = ({ url }) => {
  const lang = langOf(url.pathname);
  return new Response(
    JSON.stringify(
      getData(lang).events.map(({ era, year, month, dayOfMonth, altSearch, next, ...e }) => ({
        ...e,
        category: categoryLabel(e.category, lang),
        era: era.name,
        ...(next.length ? { next } : {}),
      })),
      null,
      2,
    ),
    { headers: { 'Content-Type': 'application/json; charset=utf-8' } },
  );
};
