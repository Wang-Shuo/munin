import type { APIRoute } from 'astro';
import { DATASETS, getDatasetView, toCsv, type DatasetSlug } from '../../lib/datasets';
import { langOf } from '../../i18n';

export function getStaticPaths() {
  return DATASETS.map((d) => ({ params: { slug: d.slug } }));
}

export const GET: APIRoute = ({ params, url }) => {
  const lang = langOf(url.pathname);
  const view = getDatasetView(params.slug as DatasetSlug, lang);
  // 中文版加 UTF-8 BOM 方便 Excel 直接打开不乱码；英文版纯 UTF-8
  const body = (lang === 'zh' ? '\uFEFF' : '') + toCsv(view.csvHead, view.csvRows);
  return new Response(body, {
    headers: { 'Content-Type': 'text/csv; charset=utf-8' },
  });
};
