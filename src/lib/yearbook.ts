import { getData } from './data';
import { dotDate } from './dates';
import type { DatasetMeta, MetricKey } from './datasets';
import type { Lang } from '../i18n';

// 最后一次核对收录记录和导出的一致性。不要用构建日期或网页修订日期代替。
// 来源日期取对应公告、财报或评测快照。时序与样本日期不同，更新样本时一并复核。
const reviews: Record<MetricKey, { checked: string; published?: string }> = {
  usage: { checked: '2026-12-18' },
  wau: { checked: '2026-12-18', published: '2026-10-07' },
  china: { checked: '2026-12-23', published: '2026-12-23' },
  computer: { checked: '2026-12-18' },
  horizon: { checked: '2026-12-18' },
  context: { checked: '2026-12-23', published: '2026-12-21' },
  arc: { checked: '2026-12-18' },
  prices: { checked: '2026-12-23', published: '2026-12-21' },
  valuations: { checked: '2026-12-18', published: '2026-12-14' },
  compute: { checked: '2026-12-18', published: '2026-11-17' },
};

export function edition({ metricKey: key }: DatasetMeta, lang: Lang) {
  const zh = lang === 'zh';
  const metrics = getData(lang).metrics;
  const series = metrics[key];
  const { checked, published } = reviews[key];
  const sourceDate = 'asOf' in series ? series.asOf : published;
  // ARC 的发布日期按门槛分组，不把榜单复核日当成新模型的发布日。
  const dates = series.points.map(p => 'month' in p ? p.month : 'date' in p ? p.date : metrics.computer.asOf).sort();
  const first = dates[0], last = dates.at(-1)!;
  if (last > checked || (sourceDate && sourceDate > checked)) throw new Error(key + ' 需要复核本期记录和来源日期');
  const period = (first === last ? '' : dotDate(first) + ' – ') + dotDate(last);
  const unit = {
    usage: zh ? '消息占比 %' : 'Message share %',
    wau: zh ? '百万人' : 'Million users',
    china: zh ? '百万人、%' : 'Million users, %',
    computer: zh ? '得分率、完成率、token' : 'Scores %, tokens',
    horizon: zh ? '专家用时，分钟' : 'Expert minutes',
    context: zh ? '千 token' : 'Thousands of tokens',
    arc: zh ? '美元 / 题' : 'USD per task',
    prices: zh ? '美元 / 百万 token' : 'USD per million tokens',
    valuations: zh ? '十亿，币种见各行' : 'Billions, currency per row',
    compute: zh ? '十亿美元、%' : 'USD billions, %',
  }[key];
  const versions: Partial<Record<MetricKey, string>> = {
    usage: metrics.usage.version,
    computer: 'OSWorld ' + metrics.computer.releaseVersion,
    horizon: 'METR 1.1',
    arc: 'ARC-AGI-2 · ' + metrics.arc.dataset,
    china: zh ? 'CNNIC 第 58 次报告' : 'CNNIC 58th report',
  };
  const version = versions[key];
  const dateLabel = key === 'arc' ? (zh ? '榜单快照' : 'Snapshot')
    : key === 'computer' || key === 'horizon' ? (zh ? '基准更新' : 'Benchmark update')
    : key === 'china' ? (zh ? '报告发布' : 'Report published')
    : key === 'valuations' ? (zh ? '最近披露' : 'Latest disclosure')
    : zh ? '来源发布' : 'Source published';
  const source = [version, sourceDate && dateLabel + ' ' + dotDate(sourceDate)].filter(Boolean).join(' · ');
  return { checked, sourceDate, source, first, last, period, unit, version };
}
