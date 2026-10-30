import type { APIRoute } from 'astro';
import { events } from '../../lib/data';

// 开放数据：派生字段（纪元天数、所在的 AI 年）一并给出
export const GET: APIRoute = () =>
  new Response(
    JSON.stringify(
      events.map(({ era, year, month, dayOfMonth, ...e }) => ({ ...e, era: era.name })),
      null,
      2,
    ),
    { headers: { 'Content-Type': 'application/json; charset=utf-8' } },
  );
