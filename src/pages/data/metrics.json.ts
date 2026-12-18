import type { APIRoute } from 'astro';
import { DATASETS } from '../../lib/datasets';
import { exportedMetric } from '../../lib/metric-export';
import { langOf } from '../../i18n';

export const GET: APIRoute = ({ url }) => {
  const lang = langOf(url.pathname);
  const series = DATASETS.map(meta => [meta.metricKey, exportedMetric(meta, lang)]);
  return new Response(JSON.stringify(Object.fromEntries(series), null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
