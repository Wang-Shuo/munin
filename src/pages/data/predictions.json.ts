import type { APIRoute } from 'astro';
import { predictions } from '../../lib/data';

export const GET: APIRoute = () =>
  new Response(JSON.stringify(predictions, null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
