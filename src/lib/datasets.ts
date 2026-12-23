// 年鉴目录、详情翻页、来源表与数据导出共用同一套顺序和统计口径。
import { usageView } from './usage-data';
import { capabilityView } from './capability-data';
import { getData, type ChronicleEvent } from './data';
import { dayOf, dotDate } from './dates';
import { formatHorizon, formatWau, horizonRecords, priceTier, revenueQuarters, valuationBasis, valuationLabel, yiFromBillions } from './chart';
import { type Lang } from '../i18n';

export const CHAPTERS = [
  { id: 'people', zh: '谁在用 AI', en: 'Who uses AI?', anchors: ['usage', 'users', 'china'] },
  { id: 'skills', zh: 'AI 能做什么', en: 'What can AI do?', anchors: ['computer', 'horizon', 'context'] },
  { id: 'cost', zh: '用 AI 要花多少钱', en: 'What does AI cost?', anchors: ['arc', 'price'] },
  { id: 'industry', zh: '算力与资本', en: 'Computing and capital', anchors: ['capital', 'compute'] },
] as const;

export type ChartAnchor = typeof CHAPTERS[number]['anchors'][number];
const catalog = {
  usage: { slug: 'chatgpt-usage', metricKey: 'usage', threadSlug: 'users' },
  users: { slug: 'chatgpt-users', metricKey: 'wau', threadSlug: 'users' },
  china: { slug: 'china-generative-ai', metricKey: 'china', threadSlug: 'china' },
  computer: { slug: 'computer-task-completion', metricKey: 'computer', threadSlug: 'agents' },
  horizon: { slug: 'ai-time-horizon', metricKey: 'horizon', threadSlug: 'agents' },
  context: { slug: 'model-context-windows', metricKey: 'context', threadSlug: 'reasoning' },
  arc: { slug: 'arc-agi-cost', metricKey: 'arc', threadSlug: 'price' },
  price: { slug: 'llm-api-pricing', metricKey: 'prices', threadSlug: 'price' },
  capital: { slug: 'ai-valuations', metricKey: 'valuations', threadSlug: 'capital' },
  compute: { slug: 'nvidia-datacenter-revenue', metricKey: 'compute', threadSlug: 'capital' },
} as const satisfies Record<ChartAnchor, { slug: string; metricKey: keyof import('./data').Metrics; threadSlug: string }>;

export type DatasetSlug = typeof catalog[ChartAnchor]['slug'];
export type MetricKey = typeof catalog[ChartAnchor]['metricKey'];
export interface DatasetMeta {
  slug: DatasetSlug;
  metricKey: MetricKey;
  anchor: ChartAnchor;
  threadSlug: string;
}

export const DATASETS: DatasetMeta[] = CHAPTERS.flatMap(chapter =>
  chapter.anchors.map(anchor => ({ ...catalog[anchor], anchor })));

export const DATASET_BY_SLUG = new Map(DATASETS.map((d) => [d.slug, d]));

export interface DatasetFaq {
  q: string;
  a: string;
}

export interface DatasetView extends DatasetMeta {
  heading: string;
  shortLabel: string;
  seoTitle: string;
  seoDescription: string;
  lede: string;
  stat: string;
  sub: string;
  pointCount: number;
  temporalStart: string;
  temporalEnd: string;
  /** 基准来源的修订日，可能晚于最后一个样本。 */
  benchmarkUpdated?: string;
  keywords: string[];
  variableMeasured: string;
  tldr: string[];
  alternate?: Pick<DatasetView, 'stat' | 'sub' | 'tldr'>;
  variants?: { value: string; stat: string; sub: string; tldr: string[] }[];
  faqs: DatasetFaq[];
  relatedEvents: { event: ChronicleEvent; reading: string; source: string; row?: number }[];
  csvHead: string[];
  csvRows: (string | number)[][];
}

const csvCell = (v: string | number): string => {
  const s = String(v ?? '');
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function toCsv(head: string[], rows: (string | number)[][]): string {
  return [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\n') + '\n';
}

export function getDatasetView(slug: DatasetSlug, lang: Lang): DatasetView {
  const meta = DATASET_BY_SLUG.get(slug)!;
  const { metrics, eventById } = getData(lang);
  if (meta.metricKey === 'usage' || meta.metricKey === 'china') return usageView(meta, lang, eventById);
  if (meta.metricKey === 'arc' || meta.metricKey === 'computer') return capabilityView(meta, lang, eventById);
  const zh = lang === 'zh';
  const moneyLabel = (b: number) => (zh ? `${yiFromBillions(b, 'zh')}美元` : `$${yiFromBillions(b, 'en')}`);
  const usdPrice = (v: number) => `$${v < 1 ? v.toFixed(2) : v}`;
  const fmtDur = (min: number) => formatHorizon(min, lang);
  const fmtCtx = (k: number) => (k >= 1000 ? `${Number((k / 1000).toFixed(1))}M` : `${k}K`);

  // 精选能对应具体数据点的报道，避免把同一主题下的其他大事误写成变化原因。
  function related<P extends { source: string }>(
    points: P[], key: (p: P) => string, reading: (p: P) => string, picks: [number, string, ...string[]][],
  ) {
    return picks.map(([id, ...observations]) => {
      const event = eventById.get(id);
      if (!event) throw new Error(`${slug}: missing event #${id}`);
      const selected = observations.map(observation => {
        const point = points.find(p => key(p) === observation);
        if (!point) throw new Error(`${slug}: missing data point ${observation} for #${id}`);
        return point;
      });
      // 同一公告可对应多款模型。合并显示公告，但不把整组读数定位到其中一款。
      const source = selected[0].source;
      if (selected.some(p => p.source !== source)) throw new Error(`${slug}: #${id} needs separate sources`);
      const row = selected.length === 1 ? points.indexOf(selected[0]) : undefined;
      return { event, reading: selected.map(reading).join(' / '), row, source };
    });
  }

  if (slug === 'chatgpt-users') {
    const pts = [...metrics.wau.points].sort((a, b) => dayOf(a.month) - dayOf(b.month));
    const first = pts[0];
    const last = pts[pts.length - 1];
    const lastYear = last.month.slice(0, 4);
    const stat = formatWau(last, lang);
    return {
      ...meta,
      heading: zh ? 'ChatGPT 每周有多少用户？' : 'ChatGPT Weekly Active Users',
      shortLabel: zh ? 'ChatGPT 周活' : 'ChatGPT weekly users',
      seoTitle: zh
        ? `ChatGPT 周活跃用户数（2023–${lastYear}）｜增长曲线与 CSV · AI 纪年`
        : `ChatGPT Weekly Active Users (2023–${lastYear}) · Chart and CSV · Munin`,
      seoDescription: zh
        ? `${dotDate(first.month)} 至 ${dotDate(last.month)}，ChatGPT 周活跃用户数从 ${formatWau(first, lang)} 增至${stat}。查阅 ${pts.length} 条记录及来源，区分已达到的人数和预期值。`
        : `Track ChatGPT’s weekly users from ${formatWau(first, lang)} in ${first.month} to ${stat.replace(/^Over /, 'over ')} in ${last.month}. Check sources for all ${pts.length} entries and spot forecasts.`,
      lede: zh
        ? '发布五天，ChatGPT 就有了 100 万用户。但每周有多少人用它？这张图的第一个周活数字，来自近一年后 OpenAI 的开发者大会。'
        : 'A million people tried ChatGPT in its first five days. How many used it in a week? The first weekly count on this chart came at OpenAI’s developer conference nearly a year later.',
      stat,
      sub: zh ? `${dotDate(last.month)} · 每周使用 ChatGPT 的人数` : `Weekly ChatGPT users in ${dotDate(last.month)}`,
      pointCount: pts.length,
      temporalStart: first.month,
      temporalEnd: last.month,
      keywords: zh
        ? ['ChatGPT 周活跃用户', 'ChatGPT 用户数', 'ChatGPT WAU 历史数据', 'OpenAI 用户增长曲线']
        : ['ChatGPT weekly active users', 'ChatGPT WAU history', 'ChatGPT user growth chart', 'OpenAI active users 2026'],
      variableMeasured: zh ? 'ChatGPT 每周活跃用户数（百万）' : 'ChatGPT Weekly Active Users (millions)',
      tldr: zh
        ? [
            `${dotDate(last.month)}，ChatGPT 周活${stat}人。${last.qualifier === 'over' ? '来源只给出了下限。' : last.qualifier === 'forecast' ? '这是当周预期。' : ''}`,
            `${dotDate(first.month)}，OpenAI 在首届 DevDay 上公布，已有 ${formatWau(first, lang)} 人每周使用 ChatGPT。`,
            '2025 年 8 月的 7 亿是 OpenAI 对当周的预期。读图时要把它和已经达到的人数分开。',
            '2026 年 8 月，OpenAI 发言人告诉 The Verge，周活在 7 月已达 10 亿。图上的点记在 7 月。',
          ]
        : [
            `ChatGPT weekly active users in ${dotDate(last.month)} · ${stat}.${last.qualifier === 'over' ? ' The source gives a lower bound.' : ''}`,
            `At its first DevDay (${dotDate(first.month)}), OpenAI said ${formatWau(first, lang)} people used ChatGPT each week.`,
            'OpenAI expected to reach 700M that week in August 2025. This point is a forecast.',
            'In August 2026 an OpenAI spokesperson told The Verge weekly users had reached 1B in July. The chart places that point in July.',
          ],
      faqs: zh
        ? [
            { q: '一周内用了十次，会算几次？', a: '周活统计一周内使用过产品的人数，同一用户使用十次也只计一次。它和注册人数、访问次数、付费订阅数都不同。' },
            { q: '为什么不能从连线读出每个月的用户数？', a: '只有圆点对应公开披露。相邻两点有时相隔数月，期间可能有起伏。表中区分了当周预告和已披露的数字，“超”表示来源只给出了下限。' },
          ]
        : [
            { q: 'If I use ChatGPT ten times in a week, how often do I count?', a: 'Once. Weekly active users count people who used the product during a week. Registrations, visits and paid subscriptions measure different things.' },
            { q: 'Can I read a user count off the line for every month?', a: 'Only the dots correspond to disclosures. Months can pass between them. The table flags forecasts and uses “over” for a lower bound.' },
          ],
      relatedEvents: related(pts, p => p.month,
        p => zh ? `${dotDate(p.month)} 周活 ${formatWau(p, lang)}` : `${formatWau(p, lang)} weekly users in ${dotDate(p.month)}`,
        [[46, '2023-11'], [94, '2024-12'], [228, '2026-07']]),
      csvHead: zh ? ['月份', '周活跃用户（百万）', '来源', '限定'] : ['month', 'weekly_active_users_millions', 'source', 'qualifier'],
      csvRows: pts.map(p => [p.month, p.value, p.source, p.qualifier ?? '']),
    };
  }

  if (slug === 'llm-api-pricing') {
    const pts = [...metrics.prices.points].sort((a, b) => dayOf(a.date) - dayOf(b.date));
    const first = pts[0];
    const last = pts[pts.length - 1];
    const flags = pts.filter(p => p.series === 'flagship');
    const reading = (field: 'input' | 'output') => {
      const low = pts.reduce((a, b) => a[field] <= b[field] ? a : b);
      const min = flags.reduce((a, b) => a[field] <= b[field] ? a : b);
      const [start, end] = [flags[0], flags[flags.length - 1]];
      const price = (p: typeof low) => usdPrice(p[field]);
      const type = field === 'input' ? (zh ? '输入' : 'input') : (zh ? '输出' : 'output');
      const tier = low.tierLimit ? ` · ${priceTier(low.tierLimit, lang)}` : '';
      const condition = low.tierLimit
        ? zh ? `每次输入不超过 ${low.tierLimit / 10000} 万 token 时` : `With at most ${low.tierLimit / 1000}K input tokens per request`
        : zh ? '按标准起步价' : 'At the base rate';
      return {
        stat: price(low),
        sub: zh ? `样本最低 · ${low.model} · 每百万${type} token${tier}` : `Sample low · ${low.model} · per million ${type} tokens${tier}`,
        tldr: zh
          ? [
              `同看 OpenAI 旗舰，每百万${type} token 从 ${start.model} 的 ${price(start)} 降到 ${min.model} 的 ${price(min)}，到 ${end.model} 又回到 ${price(end)}。`,
              `样本中${type}价最低的是 ${low.model}。它属于轻量模型，和旗舰模型的价差不能直接当作同类模型的降幅。`,
              `${condition}，${low.model} 分多次累计读入 100 万 token 要 ${usdPrice(low.input)}。输出另计，每百万 token 为 ${usdPrice(low.output)}。`,
            ]
          : [
              `Among OpenAI flagships, the price per million ${type} tokens fell from ${price(start)} for ${start.model} to ${price(min)} for ${min.model}, then rose to ${price(end)} for ${end.model}.`,
              `${low.model} has the lowest ${type} price in this sample. It is a lightweight model, so a comparison with a flagship mixes different tiers.`,
              `${condition}, a million input tokens across multiple ${low.model} requests cost ${usdPrice(low.input)} in total. Output costs another ${usdPrice(low.output)} per million tokens.`,
            ],
      };
    };
    return {
      ...meta,
      heading: zh ? '大模型 API 的价格怎么变了？' : 'LLM API Pricing History',
      shortLabel: zh ? 'API 标价' : 'LLM API pricing',
      seoTitle: zh
        ? '大模型 API 价格表｜每百万 token 输入价、输出价与 CSV · AI 纪年'
        : 'LLM API prices per million tokens · Input, output and CSV · Munin',
      seoDescription: zh
        ? `对照 ${first.date.slice(0, 4)} 至 ${last.date.slice(0, 4)} 年的 ${pts.length} 条模型 API 标价，分开查看每百万 token 的输入价、输出价和长请求分档条件，附定价来源与 CSV。`
        : `Compare ${pts.length} API list prices from ${first.date.slice(0, 4)} to ${last.date.slice(0, 4)} by input and output cost per million tokens. Check long-request tiers and download the sourced CSV.`,
      lede: zh
        ? '同样是读完一百万 token，分五次发给模型，输入费用可能是分十次发的五倍。先看单次请求有多长，再看输入和输出各花多少。'
        : 'Reading a million tokens in five requests can cost five times as much as reading them in ten. Check the length of each request, then price input and output separately.',
      ...reading('input'),
      alternate: reading('output'),
      pointCount: pts.length,
      temporalStart: first.date,
      temporalEnd: last.date,
      keywords: zh
        ? ['大模型 API 价格', 'LLM token 价格趋势', 'GPT-4 到 GPT-6 定价', 'Claude API 价格', 'DeepSeek API 价格']
        : ['LLM API pricing history', 'AI token cost trend', 'OpenAI API pricing chart', 'Claude API pricing', 'GPT-4 to GPT-6 price'],
      variableMeasured: zh ? '每百万 token API 输入与输出标价（美元）' : 'LLM API input and output list price per 1M tokens (USD)',
      faqs: zh
        ? [
            { q: '同样输入一百万 token，为什么分五次更贵？', a: '以 Claude Haiku 5.5 为例。分 10 次、每次 10 万 token，输入共 $0.10。分 5 次、每次 20 万，就进入长请求档，输入共 $0.50。这里按标准未缓存输入计价，另计输出。' },
            { q: '怎样估算一次实际调用的费用？', a: '先按单次输入长度确定价格档。把输入和输出 token 数分别除以一百万，乘上各自的标价再相加。表格记录发布时或所引定价页的标准价，缓存、批处理与促销可能改变账单。' },
          ]
        : [
            { q: 'Why can the same million input tokens cost five times as much?', a: 'With Claude Haiku 5.5, ten requests of 100K tokens cost $0.10 in total. Five requests of 200K each enter the longer tier and cost $0.50. Both examples use uncached input and exclude output charges.' },
            { q: 'How do I estimate a single API bill?', a: 'Select the tier for your request length. Divide input and output tokens by a million, multiply each by its own rate, then add the charges. The table uses launch or published list prices. Caching, batches and discounts may change your bill.' },
          ],
      relatedEvents: related(pts, p => p.model,
        p => zh ? `${p.model} · 每百万 token 输入 ${usdPrice(p.input)}，输出 ${usdPrice(p.output)}` : `${p.model} · ${usdPrice(p.input)} input, ${usdPrice(p.output)} output per million tokens`,
        [[10, 'GPT-4 (8K)'], [80, 'GPT-4o mini'], [158, 'GPT-5'], [342, 'Gemini Helium'], [345, 'Claude Opus 5.6', 'Claude Sonnet 5.6']]),
      csvHead: zh ? ['日期', '厂商', '模型', '输入（美元/百万token）', '输出（美元/百万token）', '备注', '来源', '起步档单次输入上限（token）'] : ['date', 'vendor', 'model', 'input_usd_per_1m', 'output_usd_per_1m', 'note', 'source', 'base_tier_max_input_tokens'],
      csvRows: pts.map(p => [p.date, p.vendor, p.model, p.input, p.output, p.sourceNote ?? '', p.source, p.tierLimit ?? '']),
    };
  }

  if (slug === 'ai-valuations') {
    const pts = [...metrics.valuations.points].sort((a, b) => dayOf(a.date) - dayOf(b.date));
    const usdPts = pts.filter((p) => p.currency !== 'HKD');
    const first = pts[0];
    const last = pts[pts.length - 1];
    const ipo = usdPts.find(p => p.basis === 'ipo' && p.company === 'Anthropic')!;
    const pending = usdPts.filter(p => p.company === 'OpenAI' && p.pending).at(-1)!;
    const funded = usdPts.filter(p => p.company === 'OpenAI' && valuationBasis(p) === 'post_money').at(-1)!;
    const deal = usdPts.filter(p => p.company === 'Cursor' && p.basis === 'acquisition').at(-1)!;
    const disclosure = usdPts.find(p => p.company === 'Perplexity' && p.date === '2026-12-14')!;
    const lastYear = last.date.slice(0, 4);
    return {
      ...meta,
      heading: zh ? 'AI 公司的估值怎么算？' : 'OpenAI, Anthropic & AI Company Valuations',
      shortLabel: zh ? '公司估值' : 'AI valuations',
      seoTitle: zh
        ? `OpenAI、Anthropic 与 AI 公司估值历史（2024–${lastYear}）· AI 纪年`
        : `OpenAI & Anthropic Valuation History (2024–${lastYear}) · Munin`,
      seoDescription: zh
        ? '对照 OpenAI、Anthropic、Cursor 等公司的融资投后估值、老股转让、收购价与上市估值。逐条标明来源、币种和交易口径。'
        : 'Compare valuations of OpenAI, Anthropic, Cursor and others across funding rounds, share sales and IPOs. Check each source, currency and valuation basis.',
      lede: zh
        ? '融资时，投资人给整家公司估了多少钱？上市时，股票又按什么价格发行？连线把同一家公司的交易串在一起，读每个点时，还要看这笔交易怎么定价。'
        : 'A funding round puts a value on the company. An IPO sets a price per share. Follow a company’s line and check what each transaction actually priced.',
      stat: zh ? `约 ${moneyLabel(ipo.value)}` : `~${moneyLabel(ipo.value)}`,
      sub: zh ? `${ipo.company} · IPO 发行价对应的完全稀释估值` : `${ipo.company} · fully diluted value at the IPO offer price`,
      pointCount: pts.length,
      temporalStart: first.date,
      temporalEnd: last.date,
      keywords: zh
        ? ['OpenAI 估值历史', 'Anthropic 估值 IPO', 'AI 公司估值口径', 'Cursor 估值收购', 'Perplexity 估值']
        : ['OpenAI valuation history', 'Anthropic valuation history', 'Anthropic IPO valuation', 'AI company valuations chart', 'Perplexity valuation'],
      variableMeasured: zh ? '交易估值或市值（十亿美元，智谱为十亿港元）' : 'Valuation or market cap (USD billions, HKD billions for Zhipu AI)',
      tldr: zh
        ? [
            `${dotDate(funded.date)}，OpenAI 完成融资，投后估值 ${moneyLabel(funded.value)}。${dotDate(pending.date)} 媒体报道的 ${moneyLabel(pending.value)} 是洽谈中的投前估值。`,
            `${dotDate(deal.date)}，SpaceX 完成对 Cursor 的收购。${moneyLabel(deal.value)} 是交易对价，与融资额含义不同。`,
            `${dotDate(ipo.date)}，Anthropic 在纳斯达克挂牌。TechCrunch 以每股 83 美元发行价计算，完全稀释估值约 ${moneyLabel(ipo.value)}。`,
            `${dotDate(disclosure.date)}，Perplexity 的 CEO 披露，最近一轮融资已完成，估值 ${moneyLabel(disclosure.value)}。他没有公布融资额和交割日，也没有说明这是投前还是投后估值。`,
          ]
        : [
            `OpenAI closed a round at ${moneyLabel(funded.value)} post-money on ${dotDate(funded.date)}. The ${moneyLabel(pending.value)} reported on ${dotDate(pending.date)} was a pre-money figure under discussion.`,
            `SpaceX completed its purchase of Cursor on ${dotDate(deal.date)}. The ${moneyLabel(deal.value)} figure is the acquisition price.`,
            `Anthropic listed on Nasdaq on ${dotDate(ipo.date)}. At the $83 offer price, TechCrunch put its fully diluted value at about ${moneyLabel(ipo.value)}.`,
            `On ${dotDate(disclosure.date)}, Perplexity’s CEO said the latest round had closed at a ${moneyLabel(disclosure.value)} valuation. He did not give the amount raised, closing date or whether the valuation was pre-money or post-money.`,
          ],
      faqs: zh
        ? [
            { q: '投前和投后，差的是什么？', a: '同一轮融资中，投前估值加上公司新融到的钱，就是投后估值。读报道时还要看交易进展。洽谈时的报价可能会变，不能拿它和最终的投后估值相减来推算融资额。' },
            { q: '为什么不把上市估值和开盘市值排在一起？', a: 'Anthropic 这条用发行价，并计入可能转换成普通股的权益。智谱这条用交易开始时的价格，金额以港元计。两者的价格时点、股本口径和货币都不同，智谱仅列在表中。' },
          ]
        : [
            { q: 'How do pre-money and post-money valuations differ?', a: 'In a given round, add the new capital raised to the pre-money valuation to get the post-money figure. Terms can change during negotiations, so subtracting an early offer from the final valuation can give a misleading estimate of the amount raised.' },
            { q: 'Why keep opening market cap separate from an IPO estimate?', a: 'Anthropic’s estimate uses its offer price and includes potential shares on a fully diluted basis. Zhipu AI’s figure uses the opening market price in Hong Kong dollars. The pricing time, share count and currency differ, so Zhipu appears only in the table.' },
          ],
      relatedEvents: related(pts, p => p.company + '|' + p.date,
        p => `${valuationLabel(p, lang)} · ${p.basis === 'ipo' ? (zh ? '约 ' : '~') : ''}${moneyLabel(p.value)}`,
        [[117, 'Anthropic|2025-03-03'], [164, 'Perplexity|2025-09-10'], [213, 'Anthropic|2026-05-28'],
          [309, 'Anthropic|2026-11-19'], [330, 'Perplexity|' + disclosure.date]]),
      csvHead: zh ? ['日期', '公司', '估值（十亿）', '货币', '口径状态', '备注', '来源', '交易口径'] : ['date', 'company', 'valuation_billions', 'currency', 'status', 'note', 'source', 'basis'],
      csvRows: pts.map((p) => [
        p.date,
        p.company,
        p.value,
        p.currency ?? 'USD',
        p.pending ? 'pending' : p.secondary ? 'secondary' : p.reported ? 'reported' : 'closed',
        p.sourceNote ?? '',
        p.source,
        valuationBasis(p),
      ]),
    };
  }

  if (slug === 'nvidia-datacenter-revenue') {
    const pts = revenueQuarters(metrics.compute.points);
    const first = pts[0];
    const last = pts[pts.length - 1];
    const ratio = +(last.datacenter / first.datacenter).toFixed(1);
    const { share, yoy } = last;
    return {
      ...meta,
      heading: zh ? 'NVIDIA 数据中心季度营收' : 'Nvidia Data Center Quarterly Revenue',
      shortLabel: zh ? 'NVIDIA 数据中心营收' : 'Nvidia revenue',
      seoTitle: zh
        ? `NVIDIA 数据中心季度营收历史与图表（${first.quarter}–${last.quarter}）· AI 纪年`
        : `Nvidia Data Center Quarterly Revenue (${first.quarter}–${last.quarter}) · Munin`,
      seoDescription: zh
        ? `对照 NVIDIA 连续 ${pts.length} 个财季的数据中心营收和总营收。${last.quarter} 数据中心营收为 ${moneyLabel(last.datacenter)}，占当季总营收约 ${share}%。`
        : `Nvidia Data Center and total revenue for ${pts.length} fiscal quarters. Data Center sales reached ${moneyLabel(last.datacenter)} in ${last.quarter}, about ${share}% of revenue.`,
      lede: zh
        ? `ChatGPT 发布当季，NVIDIA 每收入 10 美元，约 6 美元来自数据中心业务。到 ${last.quarter}，这个数字已经超过 9 美元。`
        : `In the quarter ChatGPT launched, roughly $6 of every $10 Nvidia earned in sales came from its Data Center business. By ${last.quarter}, that share was over $9.`,
      stat: moneyLabel(last.datacenter),
      sub: zh ? `${last.quarter} · 数据中心营收占当季总营收 ${share}%` : `${last.quarter} · Data Center accounted for ${share}% of sales`,
      pointCount: pts.length,
      temporalStart: first.date,
      temporalEnd: last.date,
      keywords: zh
        ? ['NVIDIA 数据中心营收', '英伟达季度财报数据', 'AI 算力支出趋势', '英伟达历史营收图表']
        : ['Nvidia Data Center revenue history', 'Nvidia quarterly revenue chart', 'Nvidia AI revenue FY23 to FY27', 'AI compute spending data'],
      variableMeasured: zh ? 'NVIDIA 季度数据中心营收与总营收（十亿美元）' : 'Nvidia quarterly Data Center and total revenue (USD billions)',
      tldr: zh
        ? [
            `${first.quarter} 截至 ${dotDate(first.date)}。这个财季里，NVIDIA 数据中心营收为 ${moneyLabel(first.datacenter)}，公司总营收为 ${moneyLabel(first.total)}。`,
            `到 ${dotDate(last.date)} 结束的 ${last.quarter}，数据中心营收是起点的约 ${ratio} 倍，公司总营收达到 ${moneyLabel(last.total)}。`,
            yoy === null ? '灰线代表公司总营收，已包含数据中心业务。两条线之间的差额是其余业务的营收。'
              : `与上年同一财季相比，数据中心营收${yoy < 0 ? '下降' : '增长'} ${Math.abs(yoy)}%。灰线代表公司总营收，已经包含数据中心业务。`,
          ]
        : [
            `In ${first.quarter}, ended ${dotDate(first.date)}, Nvidia reported ${moneyLabel(first.datacenter)} in Data Center sales out of ${moneyLabel(first.total)} in total revenue.`,
            `By ${last.quarter}, ended ${dotDate(last.date)}, Data Center sales were about ${ratio} times the starting figure. Total revenue reached ${moneyLabel(last.total)}.`,
            yoy === null ? 'The gray line includes Data Center sales. The gap between the two lines represents revenue from Nvidia’s other businesses.'
              : `Data Center sales ${yoy < 0 ? 'fell' : 'grew'} ${Math.abs(yoy)}% from the same quarter a year earlier. The gray line includes Data Center revenue.`,
          ],
      faqs: zh
        ? [
            { q: '为什么 2026 年的财报写着 FY27？', a: 'NVIDIA 按财年结束的年份命名。2027 财年的第三季度在 2026 年 10 月 25 日结束。横轴用财季截止日，相关事件则记在财报公布当天。' },
            { q: '能用这张图估算全球 AI 算力支出吗？', a: '数据中心业务包括计算和网络产品，客户还会把它们用于其他工作。全球 AI 支出涉及更多供应商、电力和机房等成本。图中数字只覆盖 NVIDIA 财报列出的销售收入。' },
          ]
        : [
            { q: 'Why does a quarter in 2026 carry an FY27 label?', a: 'Nvidia names fiscal years for the year in which they end. Its third quarter of fiscal 2027 ended on October 25, 2026. The chart uses quarter ends. The timeline records when results were announced.' },
            { q: 'Can this chart tell me how much the world spends on AI compute?', a: 'Nvidia sells computing and networking products for multiple workloads. Global AI spending also covers other suppliers, electricity and facilities. This series measures only the sales Nvidia reports.' },
          ],
      relatedEvents: related(pts, p => p.quarter,
        p => zh ? `${p.quarter} · 数据中心营收 ${moneyLabel(p.datacenter)}` : `${p.quarter} · ${moneyLabel(p.datacenter)} in Data Center sales`,
        [[34, 'FY24 Q2'], [308, 'FY27 Q3']]),
      csvHead: zh ? ['财季', '截止日期', '数据中心营收（十亿美元）', '总营收（十亿美元）', '数据中心占比%', '来源', '数据中心营收同比%'] : ['fiscal_quarter', 'quarter_end_date', 'datacenter_usd_billions', 'total_usd_billions', 'datacenter_share_pct', 'source', 'datacenter_yoy_pct'],
      csvRows: pts.map((p) => [p.quarter, p.date, p.datacenter, p.total, p.share, p.source, p.yoy ?? '']),
    };
  }

  if (slug === 'ai-time-horizon') {
    const pts = [...metrics.horizon.points].sort((a, b) => dayOf(a.date) - dayOf(b.date));
    const first = pts[0];
    const last = pts[pts.length - 1];
    const records50 = horizonRecords(pts, 'p50');
    const records80 = horizonRecords(pts, 'p80');
    const peak50 = records50.at(-1)!;
    const peak80 = records80.at(-1)!;
    const lastYear = last.date.slice(0, 4);
    return {
      ...meta,
      heading: zh ? 'METR 怎样衡量 AI 能独立完成多长的任务？' : 'METR AI Autonomous Task Time Horizon',
      shortLabel: zh ? '自主任务时长' : 'METR time horizon',
      seoTitle: zh
        ? `METR AI 自主任务时长基准数据与曲线（2023–${lastYear}）· AI 纪年`
        : `METR AI Autonomous Task Time Horizon (2023–${lastYear}) · Munin`,
      seoDescription: zh
        ? `比较 ${pts.length} 款模型在 METR Time Horizon 1.1 基准中达到 50% 或 80% 成功率时的任务长度。时长按人类专家耗时计，超过 16 小时的估计不可靠。`
        : `Compare ${pts.length} models at 50% and 80% success on METR Time Horizon 1.1. Task length is measured in human-expert time. Estimates above 16 hours are unreliable.`,
      lede: zh
        ? '一位工程师要花三小时修好的问题，交给模型独立完成，有多大把握？METR 用专家完成任务所需的时间表示任务长度，再估算模型在这类任务上的成功率。'
        : 'If an engineer needs three hours to fix a problem, how likely is a model to solve it on its own? METR measures task length in human-expert time and estimates success at each length.',
      stat: fmtDur(peak80.p80),
      sub: zh ? `80% 成功率 · ${peak80.model} · 人类专家耗时` : `80% success · ${peak80.model} · human-expert time`,
      tldr: zh
        ? [
            `在 80% 成功率下，${peak80.model} 对应的任务长度约为 ${fmtDur(peak80.p80)}。这相当于在同类任务中预计每五次能完成四次。`,
            `在同样的 80% 门槛下，${first.model} 对应的任务长度为 ${fmtDur(first.p80)}。`,
            '提高成功率要求，满足条件的任务通常更短。两条曲线用的是同一套测试。',
          ]
        : [
            `At 80% success, ${peak80.model} has a horizon of about ${fmtDur(peak80.p80)}. That implies roughly four successes in five on similar tasks of that length.`,
            `At the same threshold, ${first.model} has a horizon of ${fmtDur(first.p80)}.`,
            'A higher success requirement usually shortens the horizon. Both curves use the same benchmark.',
          ],
      alternate: {
        stat: fmtDur(peak50.p50),
        sub: zh ? '50% 成功率 · 超过 16 小时，估计不可靠' : '50% success · unreliable estimate above 16 hours',
        tldr: zh
          ? [
              `一项任务如果专家大约要用 ${fmtDur(first.p50)}，${first.model} 在测试中就有约一半机会独立完成它。`,
              `${peak50.model} 的估计值为 ${fmtDur(peak50.p50)}。METR 明确提醒，当前任务集对超过 16 小时的估计不可靠，无法据此精确计算提升倍数。`,
              `把成功率要求提高到 80%，同一模型对应的任务长度约为 ${fmtDur(peak50.p80)}。`,
            ]
          : [
              `At 50% success, ${first.model} has an even chance of solving tasks that take a human expert about ${fmtDur(first.p50)}.`,
              `METR estimates ${fmtDur(peak50.p50)} for ${peak50.model}. It cautions that estimates above 16 hours are unreliable on this task suite, so a precise growth multiple would be misleading.`,
              `Raise the threshold to 80% and the same model’s horizon is about ${fmtDur(peak50.p80)}.`,
            ],
      },
      pointCount: pts.length,
      temporalStart: first.date,
      temporalEnd: last.date,
      benchmarkUpdated: metrics.horizon.asOf,
      keywords: zh
        ? ['METR 自主任务时长', 'AI Agent 能力曲线', 'METR Time Horizon 数据', 'AI 自主工作时长基准']
        : ['METR time horizon chart', 'AI autonomous task length benchmark', 'METR v1.1 data', 'AI agent capability scaling'],
      variableMeasured: zh ? 'METR 50% 与 80% 成功率自主任务时长（分钟，人类专家耗时）' : 'METR 50% and 80% autonomous task time horizon (human-expert minutes)',
      faqs: zh
        ? [
            { q: '能据此安排模型连续工作三小时吗？', a: '图中的小时数指专家完成同等任务的用时。模型实际可能更快，也可能失败。测试以软件工程和研究任务为主，换成其他工作，成功率还要单独验证。' },
            { q: '怎样用 CSV 复现图中的实线？', a: '按发布日期排序，选对应成功率的「刷新或追平纪录」列，连接标为 true 的点。时长追平此前最高值时也入选。原有的「当时前沿」（sota）列在这批记录中只标记 50% 成功率下严格刷新纪录的模型。' },
            { q: '为什么图上的最后一个点比基准更新日期早？', a: `横轴按模型发布日排列，最后一款模型发布于 ${dotDate(last.date)}。METR 于 ${dotDate(metrics.horizon.asOf)} 更新了基准页面，并已停止常规更新。` },
          ]
        : [
            { q: 'Can I leave a model to work for three hours?', a: 'The hours refer to how long an expert needs. A model may finish sooner or fail. The tests focus on software engineering and research, so other kinds of work require their own checks.' },
            { q: 'How can I reproduce the line from the CSV?', a: 'Sort by release date. Connect rows marked true in p80_record_or_tie or p50_record_or_tie for the threshold you chose. Ties count. In this sample the legacy sota field marks only outright records at 50% success.' },
            { q: 'Why does the last point predate the benchmark update?', a: `The x-axis uses model release dates. The last model here launched on ${dotDate(last.date)}. METR last updated the benchmark page on ${dotDate(metrics.horizon.asOf)} and no longer maintains it actively.` },
          ],
      relatedEvents: related(pts, p => p.model,
        p => zh ? `80% 成功率 · 专家耗时 ${fmtDur(p.p80)}` : `80% success · ${fmtDur(p.p80)} of expert time`,
        [[10, 'GPT-4'], [86, 'o1-preview'], [203, 'Claude Mythos Preview']]),
      csvHead: zh
        ? ['发布日期', '厂商', '模型', '50%时长（分钟）', '80%时长（分钟）', '当时前沿', '来源', '测量说明', '50%刷新或追平纪录', '80%刷新或追平纪录']
        : ['date', 'vendor', 'model', 'p50_minutes', 'p80_minutes', 'sota', 'source', 'measurement_note', 'p50_record_or_tie', 'p80_record_or_tie'],
      csvRows: pts.map(p => [
        p.date, p.vendor, p.model, p.p50, p.p80, String(!!p.sota), p.source, p.sourceNote ?? '',
        String(records50.includes(p)), String(records80.includes(p)),
      ]),
    };
  }

  // model-context-windows
  const pts = [...metrics.context.points].sort((a, b) => dayOf(a.date) - dayOf(b.date));
  const first = pts[0];
  const last = pts[pts.length - 1];
  const peak = pts.reduce((m, p) => (p.tokens > m.tokens ? p : m), pts[0]);
  const lastYear = last.date.slice(0, 4);
  const recent = pts.filter(p => p.date.startsWith(lastYear));
  const million = recent.filter(p => p.tokens === 1000);
  return {
    ...meta,
    heading: zh ? '模型一次能装下多少内容？' : 'LLM Context Window Size History',
    shortLabel: zh ? '上下文窗口' : 'Context windows',
    seoTitle: zh
      ? `大模型上下文窗口大小演进史（2023–${lastYear}）· AI 纪年`
      : `LLM Context Window Size History (2023–${lastYear}): 4K to 10M · Munin`,
    seoDescription: zh
      ? `对照 ${pts.length} 条模型窗口规格，从 ${first.model} 的 ${fmtCtx(first.tokens)} 到 ${peak.model} 的 ${fmtCtx(peak.tokens)}。区分容量、预览限制和可用输入长度。`
      : `Explore ${pts.length} published windows from ${fmtCtx(first.tokens)} for ${first.model} to ${fmtCtx(peak.tokens)} for ${peak.model}, with preview and shared-capacity notes.`,
    lede: zh
      ? '把一整本书交给模型，先要看窗口能不能装下。再问它书中两处细节是否矛盾，考验的就是它能否找出线索、把它们联系起来。这张图只回答第一个问题。'
      : 'Can a model fit an entire book in one request? Can it spot a contradiction between two chapters? Window size helps answer the first question. The second needs a reading test.',
    stat: fmtCtx(peak.tokens),
    sub: zh ? `${peak.model} · 收录的最大窗口，单位为 token` : `${peak.model} · largest window in this sample, in tokens`,
    pointCount: pts.length,
    temporalStart: first.date,
    temporalEnd: last.date,
    keywords: zh
      ? ['大模型上下文窗口', 'LLM context window 历史', '百万 token 模型对比', '长上下文模型演进']
      : ['LLM context window history', 'AI context length chart', '1M token context window models', 'Llama 4 Scout 10M context'],
    variableMeasured: zh ? '模型公布的上下文窗口（千 token）' : 'Published model context window (thousands of tokens)',
    tldr: zh
      ? [
          '2023 年 11 月，GPT-4 Turbo 把窗口扩到 128K。到 2024 年 2 月，Gemini 1.5 Pro 已开始实验性支持 1M。',
          `${dotDate(peak.date)}，Meta 公布 ${peak.model} 的 ${fmtCtx(peak.tokens)} 窗口。这是本表收录的最大值。`,
          `${lastYear} 年收录的 ${recent.length} 款模型中，${million.length} 款的窗口是 1M。同样的容量，各家给输入、思考和输出留的空间可能不同。`,
        ]
      : [
          'GPT-4 Turbo offered 128K in November 2023. By February 2024, Gemini 1.5 Pro was testing a 1M window.',
          `On ${dotDate(peak.date)}, Meta announced ${fmtCtx(peak.tokens)} for ${peak.model}, the largest window in this sample.`,
          `${million.length} of the ${recent.length} models in the ${lastYear} sample have a 1M window. How much of it is available for input, reasoning and output varies by model.`,
        ],
    faqs: zh
      ? [
          { q: '1M token 能放下一百万个汉字吗？', a: '1M 指一百万个 token。模型把文字切成片段，每个片段算一个 token。语言、符号和分词方式都会影响长度，估算前最好用目标模型的分词器数一遍。' },
          { q: '有 1M 窗口就能一次写出 1M token 吗？', a: '窗口要容纳系统指令、对话历史、工具结果和回答。Gemini Helium 默认每次最多输出 64K token，调高上限后，输入和输出仍须共用 1M 窗口。Claude Opus 5.6 和 Sonnet 5.6 每次最多输出 128K token。' },
        ]
      : [
          { q: 'Does 1M tokens mean a million words?', a: 'A token is a piece of text. The count depends on language, punctuation and the model’s tokenizer. For an accurate estimate, count the document with the tokenizer for your model.' },
          { q: 'Can a model with a 1M window write 1M tokens in one response?', a: 'Instructions, conversation history, tool results and the reply all take up space. Gemini Helium defaults to 64K output tokens per request. Even if you raise the limit, input and output share the same 1M window. Claude Opus 5.6 and Sonnet 5.6 each cap output at 128K tokens.' },
        ],
    relatedEvents: related(pts, p => p.model,
      p => `${p.model} · ${fmtCtx(p.tokens)} ${zh ? 'token' : 'tokens'}${p.sourceNote ? ` · ${p.sourceNote}` : ''}`,
      [[46, 'GPT-4 Turbo'], [60, 'Gemini 1.5 Pro'], [124, 'Llama 4 Scout'], [342, 'Gemini Helium'], [345, 'Claude Opus 5.6', 'Claude Sonnet 5.6']]),
    csvHead: zh ? ['日期', '厂商', '模型', '最大上下文（千token）', '备注', '来源'] : ['date', 'vendor', 'model', 'context_window_k_tokens', 'note', 'source'],
    csvRows: pts.map((p) => [p.date, p.vendor, p.model, p.tokens, p.sourceNote ?? '', p.source]),
  };
}
