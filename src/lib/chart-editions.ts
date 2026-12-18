// 只在静态渲染时读取。历史图按存档日期、原始行和原有 ID 重建，不查现行点位注册表。
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { langOf, localePath, type Lang, type Text } from '../i18n';
import { getData, type Metrics } from './data';
import { type ChartAnchor, type DatasetSlug, type MetricKey, getDatasetView, toCsv } from './datasets';
import { exportedMetric } from './metric-export';
import { pointId } from './point-ids';

type Chart = { key: MetricKey; anchor: ChartAnchor; ids: string[] } &
  Text<{ csv: string; readings: string; citation: string }>;
interface Manifest { date: string; json: Text; charts: Record<string, Chart> }
type Archive = { [K in MetricKey]: Metrics[K] & {
  checkedOn: string; sourceDate?: string; coverage: { first: string; last: string };
} };
const files = import.meta.glob<Manifest>('../data/chart-editions/*.json', { eager: true, import: 'default' });
const editions = Object.values(files).sort((a, b) => b.date.localeCompare(a.date));
const sha = (data: string) => createHash('sha256').update(data).digest('hex');
const cache = new Map<string, Archive>();

function readArchive(issue: Manifest, lang: Lang) {
  const path = 'public' + localePath(lang, '/data/editions/' + issue.date + '/metrics.json');
  if (!cache.has(path)) {
    const data = readFileSync(path, 'utf8');
    if (sha(data) !== issue.json[lang]) throw new Error('存档数据已被改写：' + path);
    cache.set(path, JSON.parse(data));
  }
  return cache.get(path)!;
}

export function editionPaths() {
  return editions.flatMap(({ date, charts }) =>
    Object.keys(charts).map(slug => ({ params: { date, slug } })));
}

export function chartArchive(url: URL) {
  const match = url.pathname.match(/^\/(?:en\/)?(?:data|embed)\/editions\/(\d{4}-\d\d-\d\d)\/([^/]+)\/?$/);
  if (!match) return;
  const [, date, slug] = match;
  const issue = editions.find(edition => edition.date === date);
  const chart = issue?.charts[slug];
  if (!issue || !chart) throw new Error('找不到存档图表 ' + url.pathname);
  const metrics = readArchive(issue, langOf(url.pathname));
  return { date, slug: slug as DatasetSlug, chart, metrics, metric: metrics[chart.key] };
}

export function chartMetrics(url: URL): Metrics {
  return chartArchive(url)?.metrics ?? getData(langOf(url.pathname)).metrics;
}

// 同一核对日的修订也不能冒充原版本。两种语言、CSV、JSON 和稳定标识都必须相符。
const matching = new Map<DatasetSlug, string | undefined>();
export function matchingEdition(slug: DatasetSlug) {
  if (!matching.has(slug)) {
    const latest = editions.find(issue => {
      const chart = issue.charts[slug];
      if (!chart) return false;
      return (['zh', 'en'] as const).every(lang => {
        const data = getDatasetView(slug, lang);
        const csv = (lang === 'zh' ? '\uFEFF' : '') + toCsv(data.csvHead, data.csvRows);
        return sha(csv) === chart[lang].csv && data.metricKey === chart.key &&
          JSON.stringify(exportedMetric(data, lang)) === JSON.stringify(readArchive(issue, lang)[chart.key]) &&
          (slug === 'chatgpt-usage' || data.csvRows.every((_, i) => pointId(slug, i) === chart.ids[i]));
      });
    });
    matching.set(slug, latest?.date);
  }
  return matching.get(slug);
}

export const archivedDates = (slug: DatasetSlug) => editions.filter(issue => issue.charts[slug]).map(issue => issue.date);
