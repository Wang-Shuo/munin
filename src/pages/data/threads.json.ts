import type { APIRoute } from 'astro';
import { threads } from '../../lib/data';

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify(
      threads.map(({ events, ...t }) => ({ ...t, events: events.map((e) => e.id) })),
      null,
      2,
    ),
    { headers: { 'Content-Type': 'application/json; charset=utf-8' } },
  );
