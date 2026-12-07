// 自然年归档页数据派生（自动筛选事件数 >= 10 的自然年，如 2023–2026，避免极薄年度页）。
import { getData, type ChronicleEvent } from './data';
import { yiFromBillions } from './chart';
import { type Lang, localePath } from '../i18n';
import { toIsoDate, truncateDesc } from './schema';

const MIN_EVENTS_FOR_YEAR_PAGE = 10;

export function getCalendarYears(): number[] {
  const { events } = getData('zh');
  const counts = new Map<number, number>();
  for (const e of events) counts.set(e.year, (counts.get(e.year) ?? 0) + 1);
  return [...counts.entries()]
    .filter(([, n]) => n >= MIN_EVENTS_FOR_YEAR_PAGE)
    .map(([y]) => y)
    .sort((a, b) => a - b);
}

export interface YearStat {
  label: string;
  value: string;
  href: string;
}

export interface YearMonthGroup {
  key: string;
  y: number;
  m: number;
  events: ChronicleEvent[];
}

export interface YearView {
  year: number;
  events: ChronicleEvent[];
  core: ChronicleEvent[];
  months: YearMonthGroup[];
  sourceCount: number;
  videoCount: number;
  lastUpdated: string;
  stats: YearStat[];
  seoTitle: string;
  seoDescription: string;
  heading: string;
  lede: string;
  bindingIndex: number;
}

export function getYearView(year: number, lang: Lang): YearView {
  const { events: allEvents, metrics } = getData(lang);
  const zh = lang === 'zh';
  const href = (p: string) => localePath(lang, p);
  const events = allEvents.filter((e) => e.year === year);
  const core = events.filter((e) => e.core);
  const sourceCount = new Set(events.flatMap((e) => e.sources)).size;
  const videoCount = events.filter((e) => e.video).length;
  const lastUpdated = events.length ? toIsoDate(events[events.length - 1].date) : `${year}-12-31`;

  const months: YearMonthGroup[] = [];
  for (const e of events) {
    const key = `${e.year}-${String(e.month).padStart(2, '0')}`;
    const last = months[months.length - 1];
    if (last?.key === key) last.events.push(e);
    else months.push({ key, y: e.year, m: e.month, events: [e] });
  }

  // 当年量化指标快照（全部由 metrics.yaml 按自然年切片自动算出）
  const stats: YearStat[] = [];
  const inYear = (d: string) => Number(d.slice(0, 4)) === year;
  const wauText = (v: number) => (zh ? `${+(v / 100).toFixed(1)} 亿` : v >= 1000 ? `${+(v / 1000).toFixed(1)}B` : `${v}M`);
  const usdPrice = (v: number) => `$${v < 1 ? v.toFixed(2) : v}`;
  const moneyLabel = (b: number) => (zh ? `${yiFromBillions(b, 'zh')}美元` : `$${yiFromBillions(b, 'en')}`);

  const wauY = metrics.wau.points.filter((p) => inYear(p.month));
  if (wauY.length) {
    const a = wauY[0].value;
    const z = wauY[wauY.length - 1].value;
    stats.push({
      label: zh ? 'ChatGPT 周活' : 'ChatGPT weekly users',
      value: a === z ? wauText(z) : `${wauText(a)} → ${wauText(z)}`,
      href: href('/data/chatgpt-users/'),
    });
  }

  const pricesY = metrics.prices.points.filter((p) => inYear(p.date));
  if (pricesY.length) {
    const low = pricesY.reduce((m, p) => (p.input < m.input ? p : m), pricesY[0]);
    stats.push({
      label: zh ? '当年最低 API 标价' : 'Lowest API price',
      value: `${usdPrice(low.input)} (${low.model})`,
      href: href('/data/llm-api-pricing/'),
    });
  }

  const valsY = metrics.valuations.points.filter((p) => inYear(p.date) && p.currency !== 'HKD' && !p.pending && !p.reported && !p.secondary);
  if (valsY.length) {
    const top = valsY.reduce((m, p) => (p.value > m.value ? p : m), valsY[0]);
    stats.push({
      label: zh ? '当年最高已完成估值' : 'Top closed valuation',
      value: `${top.company} ${moneyLabel(top.value)}`,
      href: href('/data/ai-valuations/'),
    });
  }

  const compY = metrics.compute.points.filter((p) => inYear(p.date));
  if (compY.length) {
    const peak = compY.reduce((m, p) => (p.datacenter > m.datacenter ? p : m), compY[0]);
    stats.push({
      label: zh ? 'NVIDIA 单季数据中心营收' : 'Peak Nvidia DC quarter',
      value: `${moneyLabel(peak.datacenter)} (${peak.quarter})`,
      href: href('/data/nvidia-datacenter-revenue/'),
    });
  }

  const sampleNames = core
    .slice(0, 3)
    .map((e) => e.title)
    .join(zh ? '、' : ', ');

  const seoTitle = zh
    ? `${year} 年 AI 大事记与时间线：${events.length} 件附来源里程碑 · AI 纪年`
    : `${year} AI Timeline: ${events.length} Sourced Milestones & Key Data · Munin`;
  const seoDescription = truncateDesc(
    zh
      ? `${year} 年全球人工智能完整时间线：收录 ${events.length} 件 AI 大事（${core.length} 个里程碑，${sourceCount} 个一手来源），涵盖${sampleNames}等节点。`
      : `Complete ${year} AI timeline: ${events.length} sourced events and ${core.length} milestones—including ${sampleNames}—with ${sourceCount} primary sources & charts.`,
    zh ? 85 : 155,
    lang,
  );

  return {
    year,
    events,
    core,
    months,
    sourceCount,
    videoCount,
    lastUpdated,
    stats,
    seoTitle,
    seoDescription,
    heading: zh ? `${year} 年 AI 大事记` : `${year} in AI`,
    lede: zh
      ? `${year} 年全年共收录 ${events.length} 件 AI 大事，其中 ${core.length} 个里程碑，引用 ${sourceCount} 个一手原始来源，按月份顺序排列。`
      : `${events.length} sourced AI events across ${year}, including ${core.length} milestones backed by ${sourceCount} primary source pages, in chronological order.`,
    bindingIndex: Math.max(0, year - 2023) % 4,
  };
}
