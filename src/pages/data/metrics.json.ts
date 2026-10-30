import type { APIRoute } from 'astro';
import { metrics } from '../../lib/data';

export const GET: APIRoute = () =>
  new Response(JSON.stringify(metrics, null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
