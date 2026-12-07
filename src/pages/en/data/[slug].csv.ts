import type { APIRoute } from 'astro';
import { DATASETS } from '../../../lib/datasets';
import { GET as baseGet } from '../../data/[slug].csv';

export function getStaticPaths() {
  return DATASETS.map((d) => ({ params: { slug: d.slug } }));
}

export const GET: APIRoute = (ctx) => baseGet(ctx);
