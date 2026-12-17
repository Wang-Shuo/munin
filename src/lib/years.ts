// 自然年归档页数据派生（自动筛选事件数 >= 10 的自然年，如 2023–2026，避免极薄年度页）。
import { getData, type ChronicleEvent, type Metrics } from './data';
import { formatWau, priceTier, valuationBasis, yiFromBillions } from './chart';
import { type Lang, type Text, localePath } from '../i18n';

const MIN_EVENTS_FOR_YEAR_PAGE = 10;

// 选能代表这一年的具体事件。新增年份即使尚未选题，也会生成完整的标题和简介。
const YEAR_HIGHLIGHTS: Record<number, { title: Text; lead: Text }> = {
  2023: {
    title: { zh: 'LLaMA、GPT-4 与文心一言', en: 'LLaMA, GPT-4 and ERNIE Bot' },
    lead: { zh: 'GPT-4 和文心一言的发布时间只差两天。', en: 'GPT-4 and ERNIE Bot launched two days apart.' },
  },
  2024: {
    title: { zh: 'GPT-4o、欧盟 AI 法案与 OpenAI o1', en: 'GPT-4o, the EU AI Act and OpenAI o1' },
    lead: { zh: '5 月，OpenAI 推出 GPT-4o。9 月，推理模型 o1 首次亮相。', en: 'OpenAI introduced GPT-4o in May and previewed o1 in September.' },
  },
  2025: {
    title: { zh: 'DeepSeek-R1、Claude Code 与 GPT-5', en: 'DeepSeek-R1, Claude Code and GPT-5' },
    lead: { zh: '1 月，DeepSeek 开放 R1 权重。8 月，OpenAI 发布 GPT-5。', en: 'DeepSeek released R1’s weights in January. OpenAI launched GPT-5 in August.' },
  },
  2026: {
    title: { zh: '智谱上市、SpaceX 收购 xAI 与 GPT-6', en: 'Zhipu’s IPO, the xAI deal and GPT-6' },
    lead: { zh: '1 月，智谱在香港上市。2 月，SpaceX 宣布收购 xAI。', en: 'Zhipu listed in Hong Kong in January. SpaceX announced the xAI deal in February.' },
  },
};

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
  stats: YearStat[];
  seoTitle: string;
  seoDescription: string;
  heading: string;
  lede: string;
  bindingIndex: number;
}

// 自然年与年卷各用自己的起止日。价格只比较区间内发布的样本，估值只比较美元融资投后。
export function periodStats(metrics: Metrics, lang: Lang, includes: (date: string) => boolean): YearStat[] {
  const zh = lang === 'zh';
  const href = (p: string) => localePath(lang, p);
  const money = (b: number) => zh ? `${yiFromBillions(b, lang)}美元` : `$${yiFromBillions(b, lang)}`;
  const stats: YearStat[] = [];
  const users = metrics.wau.points.filter(p => includes(p.month) && p.qualifier !== 'forecast');
  if (users.length) {
    const first = formatWau(users[0], lang);
    const last = formatWau(users.at(-1)!, lang);
    stats.push({
      label: zh ? 'ChatGPT 周活' : 'Weekly ChatGPT users',
      value: first === last ? first : `${first} → ${last}`,
      href: href('/data/chatgpt-users/'),
    });
  }

  const prices = metrics.prices.points.filter(p => includes(p.date));
  if (prices.length) {
    const low = prices.reduce((m, p) => p.input < m.input ? p : m);
    const price = '$' + (low.input < 1 ? low.input.toFixed(2) : low.input);
    const tier = low.tierLimit ? ` · ${priceTier(low.tierLimit, lang)}` : '';
    stats.push({
      label: zh ? '新发布样本最低输入价' : 'Lowest input price among new releases sampled',
      value: `${price} / ${zh ? '百万 token' : 'million tokens'} · ${low.model}${tier}`,
      href: href('/data/llm-api-pricing/'),
    });
  }

  const rounds = metrics.valuations.points.filter(p => includes(p.date) && !p.currency && valuationBasis(p) === 'post_money');
  if (rounds.length) {
    const top = rounds.reduce((m, p) => p.value > m.value ? p : m);
    stats.push({
      label: zh ? '最高投后估值' : 'Top post-money valuation',
      value: `${top.company} · ${money(top.value)}`,
      href: href('/data/ai-valuations/'),
    });
  }

  const quarters = metrics.compute.points.filter(p => includes(p.date));
  if (quarters.length) {
    const peak = quarters.reduce((m, p) => p.datacenter > m.datacenter ? p : m);
    stats.push({
      label: zh ? '英伟达数据中心单季最高营收' : 'Peak Nvidia Data Center quarter',
      value: `${money(peak.datacenter)} · ${peak.quarter}`,
      href: href('/data/nvidia-datacenter-revenue/'),
    });
  }
  return stats;
}

export function getYearView(year: number, lang: Lang): YearView {
  const { events: allEvents, metrics } = getData(lang);
  const zh = lang === 'zh';
  const events = allEvents.filter((e) => e.year === year);
  const core = events.filter((e) => e.core);
  const sourceCount = new Set(events.flatMap((e) => e.sources)).size;
  const videoCount = events.filter((e) => e.video).length;

  const months: YearMonthGroup[] = [];
  for (const e of events) {
    const key = `${e.year}-${String(e.month).padStart(2, '0')}`;
    const last = months[months.length - 1];
    if (last?.key === key) last.events.push(e);
    else months.push({ key, y: e.year, m: e.month, events: [e] });
  }

  const stats = periodStats(metrics, lang, d => Number(d.slice(0, 4)) === year);

  const highlights = YEAR_HIGHLIGHTS[year];
  const seoTitle = zh
    ? `${year} 年 AI 大事记｜${highlights?.title.zh ?? '按月查阅 AI 时间线'} · AI 纪年`
    : `${year} AI Timeline · ${highlights?.title.en ?? 'Month by month'} · Munin`;
  const seoDescription = zh
    ? `${highlights?.lead.zh ?? ''}按月查阅 ${year} 年的 ${events.length} 件 AI 大事、${core.length} 个里程碑和 ${sourceCount} 个来源。`
    : `${highlights ? highlights.lead.en + ' ' : ''}Explore ${events.length} AI events from ${year} by month, with links to ${sourceCount} sources.`;

  return {
    year,
    events,
    core,
    months,
    sourceCount,
    videoCount,
    stats,
    seoTitle,
    seoDescription,
    heading: zh ? `${year} 年 AI 大事记` : `${year} in AI`,
    lede: zh
      ? `按自然年（1 月至 12 月）统计，${year} 年收录 ${events.length} 件 AI 大事，其中 ${core.length} 个里程碑，引用 ${sourceCount} 个来源页面，按月份顺序排列。`
      : `From January to December ${year}, the archive lists ${events.length} events, including ${core.length} milestones, with links to ${sourceCount} source pages.`,
    bindingIndex: Math.max(0, year - 2023) % 4,
  };
}
