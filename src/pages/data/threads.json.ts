import type { APIRoute } from 'astro';
import { getData } from '../../lib/data';
import { langOf } from '../../i18n';

export const GET: APIRoute = ({ url }) =>
  new Response(
    JSON.stringify(
      getData(langOf(url.pathname)).threads.map(({ events, ...t }) => ({ ...t, events: events.map((e) => e.id) })),
      null,
      2,
    ),
    { headers: { 'Content-Type': 'application/json; charset=utf-8' } },
  );
