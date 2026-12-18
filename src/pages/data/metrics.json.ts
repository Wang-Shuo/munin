import type { APIRoute } from 'astro';
import { getData } from '../../lib/data';
import { DATASETS } from '../../lib/datasets';
import { edition } from '../../lib/yearbook';
import { horizonRecords, revenueQuarters } from '../../lib/chart';
import { langOf } from '../../i18n';

export const GET: APIRoute = ({ url }) => {
  const lang = langOf(url.pathname);
  const metrics = getData(lang).metrics;
  const series = DATASETS.map(meta => {
    const { checked, sourceDate, first, last } = edition(meta, lang);
    const data = metrics[meta.metricKey];
    const info = { ...data, checkedOn: checked, sourceDate, coverage: { first, last } };
    if (meta.metricKey === 'compute') info.points = revenueQuarters(metrics.compute.points);
    if (meta.metricKey === 'horizon') {
      const points = metrics.horizon.points;
      const p50 = new Set(horizonRecords(points, 'p50'));
      const p80 = new Set(horizonRecords(points, 'p80'));
      info.points = points.map(p => ({ ...p, p50RecordOrTie: p50.has(p), p80RecordOrTie: p80.has(p) }));
    }
    return [meta.metricKey, info];
  });
  return new Response(JSON.stringify(Object.fromEntries(series), null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
