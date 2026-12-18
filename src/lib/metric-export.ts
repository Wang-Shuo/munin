import { getData } from './data';
import type { Lang } from '../i18n';
import type { DatasetMeta } from './datasets';
import { edition } from './yearbook';
import { horizonRecords, revenueQuarters } from './chart';

// 给公开 JSON 与「可固定为此版」的判断提供完全相同的值，包括衍生读数和来源日期。
export function exportedMetric(meta: DatasetMeta, lang: Lang) {
  const metrics = getData(lang).metrics;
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
  return info;
}
