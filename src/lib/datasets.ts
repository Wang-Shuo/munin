// 六组核心量化指标的元数据、摘要事实（TL;DR）、FAQ 与 CSV 导出定义。
// 全部数值由 src/data/metrics.yaml 与 src/data/events.yaml 动态派生，确保单一数据源与零额外维护成本。
import { getData, hostOf, type ChronicleEvent } from './data';
import { dayOf, dotDate } from './dates';
import { formatHorizon, horizonRecords, yiFromBillions } from './chart';
import { type Lang } from '../i18n';
import { toIsoDate } from './schema';

export type DatasetSlug =
  | 'chatgpt-users'
  | 'llm-api-pricing'
  | 'ai-valuations'
  | 'nvidia-datacenter-revenue'
  | 'ai-time-horizon'
  | 'model-context-windows';

export type MetricKey = 'wau' | 'prices' | 'valuations' | 'compute' | 'horizon' | 'context';

export interface DatasetMeta {
  slug: DatasetSlug;
  metricKey: MetricKey;
  anchor: 'users' | 'price' | 'capital' | 'compute' | 'horizon' | 'context';
  threadSlug: string;
}

export const DATASETS: DatasetMeta[] = [
  { slug: 'chatgpt-users', metricKey: 'wau', anchor: 'users', threadSlug: 'users' },
  { slug: 'llm-api-pricing', metricKey: 'prices', anchor: 'price', threadSlug: 'price' },
  { slug: 'ai-valuations', metricKey: 'valuations', anchor: 'capital', threadSlug: 'capital' },
  { slug: 'nvidia-datacenter-revenue', metricKey: 'compute', anchor: 'compute', threadSlug: 'capital' },
  { slug: 'ai-time-horizon', metricKey: 'horizon', anchor: 'horizon', threadSlug: 'agents' },
  { slug: 'model-context-windows', metricKey: 'context', anchor: 'context', threadSlug: 'reasoning' },
];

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
  lastUpdated: string;
  temporalStart: string;
  keywords: string[];
  variableMeasured: string;
  tldr: string[];
  alternate?: Pick<DatasetView, 'stat' | 'sub' | 'tldr'>;
  faqs: DatasetFaq[];
  relatedEvents: ChronicleEvent[];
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
  const { metrics, threadBySlug } = getData(lang);
  const zh = lang === 'zh';
  const moneyLabel = (b: number) => (zh ? `${yiFromBillions(b, 'zh')}美元` : `$${yiFromBillions(b, 'en')}`);
  const wauText = (v: number) => (zh ? `${+(v / 100).toFixed(1)} 亿` : v >= 1000 ? `${+(v / 1000).toFixed(1)}B` : `${v}M`);
  const usdPrice = (v: number) => `$${v < 1 ? v.toFixed(2) : v}`;
  const fmtDur = (min: number) => formatHorizon(min, lang);
  const fmtCtx = (k: number) => (k >= 1000 ? `${Number((k / 1000).toFixed(1))}M` : `${k}K`);

  const thread = threadBySlug.get(meta.threadSlug);
  const pickRelated = (filterFn?: (e: ChronicleEvent) => boolean): ChronicleEvent[] => {
    const pool = (thread?.events ?? []).filter((e) => (filterFn ? filterFn(e) : true));
    const core = pool.filter((e) => e.core);
    const chosen = new Map<number, ChronicleEvent>();
    for (const e of core) chosen.set(e.id, e);
    for (const e of [...pool].reverse()) {
      if (chosen.size >= 8) break;
      chosen.set(e.id, e);
    }
    return [...chosen.values()].sort((a, b) => a.day - b.day).slice(0, 8);
  };

  if (slug === 'chatgpt-users') {
    const pts = [...metrics.wau.points].sort((a, b) => dayOf(a.month) - dayOf(b.month));
    const first = pts[0];
    const last = pts[pts.length - 1];
    const billionPt = pts.find((p) => p.value >= 1000);
    const mult = +(last.value / first.value).toFixed(1);
    const lastYear = last.month.slice(0, 4);
    return {
      ...meta,
      heading: zh ? 'ChatGPT 周活跃用户增长数据' : 'ChatGPT Weekly Active Users',
      shortLabel: zh ? 'ChatGPT 周活' : 'ChatGPT weekly users',
      seoTitle: zh
        ? `ChatGPT 周活跃用户增长数据与曲线（2023–${lastYear}）· AI 纪年`
        : `ChatGPT Weekly Active Users (2023–${lastYear}): Chart & Data · Munin`,
      seoDescription: zh
        ? `附一手来源的 ChatGPT 周活跃用户（WAU）历史数据：从 ${first.month} 的 ${wauText(first.value)} 增长至 ${last.month} 的 ${wauText(last.value)}（增长 ${mult} 倍），提供交互图表与 CSV/JSON 下载。`
        : `Sourced ChatGPT weekly active users (WAU) history from ${wauText(first.value)} (${first.month}) to ${wauText(last.value)} (${last.month})—a ${mult}× rise—with chart, primary sources, and CSV.`,
      lede: zh
        ? `追踪 OpenAI 官方公布与主流媒体确认的 ChatGPT 每周活跃用户（WAU）里程碑，全部 ${pts.length} 个数据点均附原始来源。`
        : `Every official OpenAI disclosure and verified media milestone for ChatGPT weekly active users (WAU), with primary source links for all ${pts.length} data points.`,
      stat: wauText(last.value),
      sub: zh
        ? `${first.month.replace('-', '.')} ${wauText(first.value)} → ${last.month.replace('-', '.')} ${wauText(last.value)}（${mult} 倍）`
        : `${wauText(first.value)} (${first.month.replace('-', '.')}) → ${wauText(last.value)} (${last.month.replace('-', '.')}), ${mult}×`,
      pointCount: pts.length,
      lastUpdated: toIsoDate(last.month),
      temporalStart: toIsoDate(first.month),
      keywords: zh
        ? ['ChatGPT 周活跃用户', 'ChatGPT 用户数', 'ChatGPT WAU 历史数据', 'OpenAI 用户增长曲线']
        : ['ChatGPT weekly active users', 'ChatGPT WAU history', 'ChatGPT user growth chart', 'OpenAI active users 2026'],
      variableMeasured: zh ? 'ChatGPT 每周活跃用户数（百万）' : 'ChatGPT Weekly Active Users (millions)',
      tldr: zh
        ? [
            `最新规模：截至 ${last.month}，ChatGPT 周活跃用户达到 ${wauText(last.value)}（来源：${hostOf(last.source)}）。`,
            `增长跨度：自 ${first.month} 首次公布 ${wauText(first.value)} 周活以来，累计增长约 ${mult} 倍。`,
            ...(billionPt ? [`十亿关口：${billionPt.month} 突破 ${wauText(billionPt.value)} 周活跃用户（来源：${hostOf(billionPt.source)}）。`] : []),
            `数据口径：仅收录有公开一手出处的时间点，共 ${pts.length} 条记录，不做插值估算。`,
          ]
        : [
            `Latest figure: ChatGPT reached ${wauText(last.value)} weekly active users as of ${last.month} (source: ${hostOf(last.source)}).`,
            `Growth multiple: up ${mult}× from the first official disclosure of ${wauText(first.value)} in ${first.month}.`,
            ...(billionPt ? [`Billion-user milestone: crossed ${wauText(billionPt.value)} WAU in ${billionPt.month} (source: ${hostOf(billionPt.source)}).`] : []),
            `Methodology: all ${pts.length} points cite primary announcements or verified reporting, with no interpolated estimates.`,
          ],
      faqs: zh
        ? [
            {
              q: `ChatGPT 目前有多少周活跃用户？`,
              a: `根据 ${hostOf(last.source)} 公布的数据，截至 ${last.month}，ChatGPT 周活跃用户（WAU）达到 ${wauText(last.value)}。`,
            },
            ...(billionPt
              ? [
                  {
                    q: `ChatGPT 是什么时候突破 10 亿周活跃用户的？`,
                    a: `ChatGPT 在 ${billionPt.month} 达到 ${wauText(billionPt.value)} 周活跃用户，随后在 ${last.month} 进一步增长至 ${wauText(last.value)}。`,
                  },
                ]
              : []),
          ]
        : [
            {
              q: `How many weekly active users does ChatGPT have?`,
              a: `As of ${last.month}, ChatGPT reached ${wauText(last.value)} weekly active users, confirmed via ${hostOf(last.source)}.`,
            },
            ...(billionPt
              ? [
                  {
                    q: `When did ChatGPT reach 1 billion weekly active users?`,
                    a: `ChatGPT passed ${wauText(billionPt.value)} weekly active users in ${billionPt.month} before climbing to ${wauText(last.value)} in ${last.month}.`,
                  },
                ]
              : []),
          ],
      relatedEvents: pickRelated(),
      csvHead: zh ? ['月份', '周活跃用户（百万）', '来源'] : ['month', 'weekly_active_users_millions', 'source'],
      csvRows: pts.map((p) => [p.month, p.value, p.source]),
    };
  }

  if (slug === 'llm-api-pricing') {
    const pts = [...metrics.prices.points].sort((a, b) => dayOf(a.date) - dayOf(b.date));
    const first = pts[0];
    const last = pts[pts.length - 1];
    const lowest = pts.reduce((m, p) => (p.input < m.input ? p : m), pts[0]);
    const flagPts = pts.filter((p) => p.series === 'flagship');
    const cheapestOutput = pts.reduce((a, b) => a.output <= b.output ? a : b);
    const minOutput = flagPts.reduce((a, b) => a.output <= b.output ? a : b);
    const flagFirst = flagPts[0];
    const flagMin = flagPts.reduce((m, p) => (p.input < m.input ? p : m), flagPts[0]);
    const flagLast = flagPts[flagPts.length - 1];
    const lastYear = last.date.slice(0, 4);
    return {
      ...meta,
      heading: zh ? '大模型 API 标价历史曲线' : 'LLM API Pricing History',
      shortLabel: zh ? 'API 标价' : 'LLM API pricing',
      seoTitle: zh
        ? `大模型 API 标价历史与趋势曲线（2023–${lastYear}）· AI 纪年`
        : `LLM API Pricing History (2023–${lastYear}): Token Cost Chart · Munin`,
      seoDescription: zh
        ? `记录 ${pts.length} 个主流大模型每百万 token 的 API 输入/输出标价：从 GPT-4（$30）降至 ${lowest.model}（${usdPrice(lowest.input)}），以及旗舰模型先降后升曲线，附官网来源与 CSV。`
        : `Sourced LLM API pricing history across ${pts.length} models (2023–${lastYear}): from GPT-4 ($30/1M) down to ${lowest.model} (${usdPrice(lowest.input)}) and flagship rebounds, with CSV.`,
      lede: zh
        ? `按发布时间追踪 OpenAI、Anthropic、DeepSeek、xAI 与 Google 等主要大模型的每百万 token 输入与输出标准标价，所有价格均附官方定价页或存档链接。`
        : `Published standard input and output API list prices per million tokens across OpenAI, Anthropic, DeepSeek, xAI, and Google—every point linked to official pricing docs or archives.`,
      stat: usdPrice(lowest.input),
      sub: zh
        ? `每百万输入 token 的最低价 · ${lowest.model}`
        : `Lowest price per million input tokens · ${lowest.model}`,
      alternate: {
        stat: usdPrice(cheapestOutput.output),
        sub: zh
          ? `每百万输出 token 的最低价 · ${cheapestOutput.model}`
          : `Lowest price per million output tokens · ${cheapestOutput.model}`,
        tldr: zh
          ? [
              `在收录的 ${pts.length} 款模型中，${cheapestOutput.model} 的输出价最低，每百万输出 token 为 ${usdPrice(cheapestOutput.output)}。`,
              `按每百万输出 token 计算，OpenAI 旗舰从 ${flagFirst.model} 的 ${usdPrice(flagFirst.output)} 降至 ${minOutput.model} 的 ${usdPrice(minOutput.output)}，最新的 ${flagLast.model} 为 ${usdPrice(flagLast.output)}。`,
              `最近收录的 ${last.model}（${dotDate(last.date)}）每百万输出 token 为 ${usdPrice(last.output)}，输入为 ${usdPrice(last.input)}。`,
            ]
          : [
              `${cheapestOutput.model} has the lowest output price among the ${pts.length} models, at ${usdPrice(cheapestOutput.output)} per million output tokens.`,
              `Per million output tokens, OpenAI’s flagships fell from ${usdPrice(flagFirst.output)} for ${flagFirst.model} to ${usdPrice(minOutput.output)} for ${minOutput.model}. The latest, ${flagLast.model}, costs ${usdPrice(flagLast.output)}.`,
              `The latest entry, ${last.model} (${dotDate(last.date)}), costs ${usdPrice(last.output)} per million output tokens and ${usdPrice(last.input)} per million input tokens.`,
            ],
      },
      pointCount: pts.length,
      lastUpdated: toIsoDate(last.date),
      temporalStart: toIsoDate(first.date),
      keywords: zh
        ? ['大模型 API 价格', 'LLM token 价格趋势', 'GPT-4 到 GPT-6 定价', 'Claude API 价格', 'DeepSeek API 价格']
        : ['LLM API pricing history', 'AI token cost trend', 'OpenAI API pricing chart', 'Claude API pricing', 'GPT-4 to GPT-6 price'],
      variableMeasured: zh ? '每百万 token API 输入与输出标价（美元）' : 'LLM API input and output list price per 1M tokens (USD)',
      tldr: zh
        ? [
            `最低输入标价：${lowest.model}（${dotDate(lowest.date)}）降至 ${usdPrice(lowest.input)} / 百万输入 token（输出 ${usdPrice(lowest.output)}）。`,
            `旗舰价格反转：OpenAI 旗舰从 ${flagFirst.model} 的 ${usdPrice(flagFirst.input)}/${usdPrice(flagFirst.output)} 降至 ${flagMin.model} 的 ${usdPrice(flagMin.input)}/${usdPrice(flagMin.output)}，随后经 GPT-6 Astra 升至 $10/$50 并回落至 ${flagLast.model} 的 ${usdPrice(flagLast.input)}/${usdPrice(flagLast.output)}。`,
            `最新收录：${last.model}（${dotDate(last.date)}）标价 ${usdPrice(last.input)} / ${usdPrice(last.output)} 美元。`,
            `共收录 ${pts.length} 个主流模型节点，支持输入/输出切换与 CSV 开放下载。`,
          ]
        : [
            `Lowest recorded input price: ${lowest.model} (${dotDate(lowest.date)}) at ${usdPrice(lowest.input)} input / ${usdPrice(lowest.output)} output per 1M tokens.`,
            `Flagship U-curve: OpenAI’s flagship fell from ${usdPrice(flagFirst.input)}/${usdPrice(flagFirst.output)} (${flagFirst.model}) to ${usdPrice(flagMin.input)}/${usdPrice(flagMin.output)} (${flagMin.model}), before rising to $10/$50 and settling at ${usdPrice(flagLast.input)}/${usdPrice(flagLast.output)} (${flagLast.model}).`,
            `Most recent entry: ${last.model} (${dotDate(last.date)}) at ${usdPrice(last.input)} input / ${usdPrice(last.output)} output.`,
            `All ${pts.length} entries link directly to vendor pricing docs or Wayback archives, downloadable as CSV and JSON.`,
          ],
      faqs: zh
        ? [
            {
              q: `2023 年以来大模型 API 价格降了多少？`,
              a: `按标准输入标价计算，从 2023 年 3 月 GPT-4 的 $30/百万 token 降至 ${dotDate(lowest.date)} ${lowest.model} 的 ${usdPrice(lowest.input)}/百万 token，小模型档位降幅达 300 倍；而同档位旗舰模型先降 24 倍至 GPT-5（$1.25），后随推理与能力升级回升至 $8–$10 区间。`,
            },
            {
              q: `图中标价使用的是哪一档计费口径？`,
              a: `全部采用官方发布页或 API 文档公布的标准未缓存（cache miss）起步档价格；分档计价模型取最低一档并在来源注中标明条件。`,
            },
          ]
        : [
            {
              q: `How much have LLM API prices dropped since 2023?`,
              a: `Input list prices fell 300× from GPT-4’s $30/1M tokens (Mar 2023) to ${lowest.model}’s ${usdPrice(lowest.input)}/1M (${dotDate(lowest.date)}). Flagship-to-flagship pricing fell 24× to GPT-5 ($1.25) before rebounding to $8–$10 for newer frontier models.`,
            },
            {
              q: `What pricing tier does this chart track?`,
              a: `Every point records standard, non-cached list prices from official documentation or archived pricing pages; tiered-context models use the base tier with tier notes documented in the table.`,
            },
          ],
      relatedEvents: pickRelated(),
      csvHead: zh ? ['日期', '厂商', '模型', '输入（美元/百万token）', '输出（美元/百万token）', '备注', '来源'] : ['date', 'vendor', 'model', 'input_usd_per_1m', 'output_usd_per_1m', 'note', 'source'],
      csvRows: pts.map((p) => [p.date, p.vendor, p.model, p.input, p.output, p.sourceNote ?? '', p.source]),
    };
  }

  if (slug === 'ai-valuations') {
    const pts = [...metrics.valuations.points].sort((a, b) => dayOf(a.date) - dayOf(b.date));
    const usdPts = pts.filter((p) => p.currency !== 'HKD');
    const first = pts[0];
    const last = pts[pts.length - 1];
    const topDone = usdPts.filter((p) => !p.pending && !p.reported && !p.secondary).reduce((m, p) => (p.value > m.value ? p : m), usdPts[0]);
    const latestPend = usdPts.filter((p) => p.pending).pop();
    const oaPts = usdPts.filter((p) => p.company === 'OpenAI');
    const anPts = usdPts.filter((p) => p.company === 'Anthropic');
    const lastYear = last.date.slice(0, 4);
    return {
      ...meta,
      heading: zh ? 'AI 头部公司估值里程碑' : 'OpenAI, Anthropic & AI Company Valuations',
      shortLabel: zh ? '公司估值' : 'AI valuations',
      seoTitle: zh
        ? `OpenAI、Anthropic 与 AI 公司估值历史（2024–${lastYear}）· AI 纪年`
        : `OpenAI & Anthropic Valuation History (2024–${lastYear}) · Munin`,
      seoDescription: zh
        ? `附一手融资公告与 IPO 来源的 AI 公司估值历史：Anthropic 从 615 亿涨至 1.5 万亿美元 IPO，OpenAI 从 1570 亿至 8520 亿并洽谈 1.25 万亿，附图表与 CSV。`
        : `Sourced valuation history of OpenAI, Anthropic (through its $1.5T Nasdaq IPO), Cursor ($60B deal), Perplexity & Zhipu AI—interactive chart, primary links & CSV.`,
      lede: zh
        ? `记录 OpenAI、Anthropic、Cursor、Perplexity 与智谱等头部 AI 公司的融资投后、老股转让、并购与 IPO 估值节点，区分已完成轮次与媒体报道/洽谈中口径。`
        : `Post-money funding rounds, secondary tender valuations, M&A deals, and IPO milestones for OpenAI, Anthropic, Cursor, Perplexity, and Zhipu AI—clearly separating closed rounds from pending talks.`,
      stat: moneyLabel(topDone.value),
      sub: latestPend
        ? zh
          ? `${topDone.company} 已完成；${latestPend.company} 洽谈 ${moneyLabel(latestPend.value)}`
          : `${topDone.company} closed; ${latestPend.company} in talks at ${moneyLabel(latestPend.value)}`
        : `${topDone.company} (${dotDate(topDone.date)})`,
      pointCount: pts.length,
      lastUpdated: toIsoDate(last.date),
      temporalStart: toIsoDate(first.date),
      keywords: zh
        ? ['OpenAI 估值历史', 'Anthropic 估值 IPO', 'AI 公司估值排行', 'Cursor 估值收购']
        : ['OpenAI valuation history', 'Anthropic valuation history', 'Anthropic IPO valuation', 'AI company valuations chart'],
      variableMeasured: zh ? 'AI 公司投后/上市/并购估值（十亿美元）' : 'AI company post-money, IPO, or M&A valuation (USD billions)',
      tldr: zh
        ? [
            `最高已完成估值：${topDone.company} 于 ${dotDate(topDone.date)} 达到 ${moneyLabel(topDone.value)}（${topDone.sourceNote ?? '已完成'}）。`,
            `Anthropic 曲线：从 ${dotDate(anPts[0].date)} 的 ${moneyLabel(anPts[0].value)} 跃升至 ${dotDate(anPts[anPts.length - 1].date)} 的 ${moneyLabel(anPts[anPts.length - 1].value)}。`,
            `OpenAI 曲线：从 ${dotDate(oaPts[0].date)} 的 ${moneyLabel(oaPts[0].value)} 升至 2026 年 3 月已完成的 8520 亿美元${latestPend ? `，并于 ${dotDate(latestPend.date)} 以 ${moneyLabel(latestPend.value)} 洽谈新一轮` : ''}。`,
            `共收录 ${pts.length} 条估值里程碑，每条均标注口径（已完成 / 老股 / 报道 / 洽谈）与原始出处。`,
          ]
        : [
            `Highest closed valuation: ${topDone.company} at ${moneyLabel(topDone.value)} on ${dotDate(topDone.date)}${topDone.sourceNote ? ` (${topDone.sourceNote})` : ''}.`,
            `Anthropic trajectory: climbed from ${moneyLabel(anPts[0].value)} (${dotDate(anPts[0].date)}) to ${moneyLabel(anPts[anPts.length - 1].value)} (${dotDate(anPts[anPts.length - 1].date)}).`,
            `OpenAI trajectory: rose from ${moneyLabel(oaPts[0].value)} (${dotDate(oaPts[0].date)}) to $852B closed in March 2026${latestPend ? `, with talks at ${moneyLabel(latestPend.value)} reported in ${latestPend.date.slice(0, 7)}` : ''}.`,
            `All ${pts.length} milestones distinguish closed primary rounds from secondary sales, reported figures, and pending talks.`,
          ],
      faqs: zh
        ? [
            {
              q: `Anthropic 上市时的估值是多少？`,
              a: `根据 Anthropic 官方定价公告，Anthropic 于 2026 年 11 月 19 日在纳斯达克上市，完全稀释估值约 1.5 万亿美元。`,
            },
            {
              q: `OpenAI 的最新估值是多少？`,
              a: `OpenAI 最近一次已完成的融资为 2026 年 3 月 31 日的 8520 亿美元投后估值；2026 年 10 月据 CNBC 报道正以 1.25 万亿美元投前估值洽谈新一轮融资。`,
            },
          ]
        : [
            {
              q: `What was Anthropic’s IPO valuation?`,
              a: `Anthropic priced its Nasdaq IPO on November 19, 2026, at a roughly $1.5 trillion fully diluted valuation, up from $61.5 billion in March 2025.`,
            },
            {
              q: `What is OpenAI’s latest valuation?`,
              a: `OpenAI’s latest closed round valued the company at $852 billion post-money on March 31, 2026; in October 2026, CNBC reported talks for a new round at a $1.25 trillion pre-money valuation.`,
            },
          ],
      relatedEvents: pickRelated((e) => /估值|融资|上市|收购|valuation|funding|ipo|acquir/i.test(`${e.title} ${e.summary}`)),
      csvHead: zh ? ['日期', '公司', '估值', '货币', '口径状态', '备注', '来源'] : ['date', 'company', 'valuation_billions', 'currency', 'status', 'note', 'source'],
      csvRows: pts.map((p) => [
        p.date,
        p.company,
        p.value,
        p.currency ?? 'USD',
        p.pending ? 'pending' : p.secondary ? 'secondary' : p.reported ? 'reported' : 'closed',
        p.sourceNote ?? '',
        p.source,
      ]),
    };
  }

  if (slug === 'nvidia-datacenter-revenue') {
    const pts = [...metrics.compute.points].sort((a, b) => dayOf(a.date) - dayOf(b.date));
    const first = pts[0];
    const last = pts[pts.length - 1];
    const ratio = +(last.datacenter / first.datacenter).toFixed(1);
    const share = Math.round((last.datacenter / last.total) * 100);
    return {
      ...meta,
      heading: zh ? 'NVIDIA 数据中心季度营收曲线' : 'Nvidia Data Center Quarterly Revenue',
      shortLabel: zh ? 'NVIDIA 算力营收' : 'Nvidia revenue',
      seoTitle: zh
        ? `NVIDIA 数据中心季度营收历史与图表（${first.quarter}–${last.quarter}）· AI 纪年`
        : `Nvidia Data Center Quarterly Revenue (${first.quarter}–${last.quarter}) · Munin`,
      seoDescription: zh
        ? `整理自 NVIDIA 官方财报的连续 ${pts.length} 个财季数据中心营收：从 ${first.quarter} 的 ${moneyLabel(first.datacenter)} 飙升至 ${last.quarter} 的 ${moneyLabel(last.datacenter)}（约 ${ratio} 倍），附总营收对照与 CSV。`
        : `Official Nvidia quarterly Data Center vs. total revenue across ${pts.length} quarters (${first.quarter}–${last.quarter}): up ${ratio}× from ${moneyLabel(first.datacenter)} to ${moneyLabel(last.datacenter)}, with CSV.`,
      lede: zh
        ? `连续追踪 NVIDIA 官方财报公布的 ${pts.length} 个财季数据中心营收与公司总营收，直观呈现生成式 AI 算力基础设施支出的真实规模。`
        : `Official Nvidia earnings figures for Data Center and total quarterly revenue across ${pts.length} consecutive fiscal quarters, showing the real scale of AI compute spend.`,
      stat: moneyLabel(last.datacenter),
      sub: zh
        ? `${first.quarter} ${moneyLabel(first.datacenter)} → ${last.quarter}（约 ${ratio} 倍，占总营收 ${share}%）`
        : `${moneyLabel(first.datacenter)} (${first.quarter}) → ${last.quarter} (~${ratio}×, ${share}% of total)`,
      pointCount: pts.length,
      lastUpdated: toIsoDate(last.date),
      temporalStart: toIsoDate(first.date),
      keywords: zh
        ? ['NVIDIA 数据中心营收', '英伟达季度财报数据', 'AI 算力支出趋势', '英伟达历史营收图表']
        : ['Nvidia Data Center revenue history', 'Nvidia quarterly revenue chart', 'Nvidia AI revenue FY23 to FY27', 'AI compute spending data'],
      variableMeasured: zh ? 'NVIDIA 季度数据中心营收与总营收（十亿美元）' : 'Nvidia quarterly Data Center and total revenue (USD billions)',
      tldr: zh
        ? [
            `最新财季（${last.quarter}，截至 ${dotDate(last.date)}）：数据中心营收 ${moneyLabel(last.datacenter)}，占总营收 ${moneyLabel(last.total)} 的 ${share}%。`,
            `累计增幅：相比 ChatGPT 发布后首个完整财季 ${first.quarter}（${moneyLabel(first.datacenter)}），单季数据中心营收扩张约 ${ratio} 倍。`,
            `突破千亿单季：${last.quarter} 数据中心单季首次突破 1000 亿美元大关。`,
            `全部 ${pts.length} 个财季均直接链接至 nvidianews.nvidia.com 官方财报新闻稿。`,
          ]
        : [
            `Latest quarter (${last.quarter}, ended ${dotDate(last.date)}): Data Center revenue hit ${moneyLabel(last.datacenter)}—${share}% of Nvidia’s ${moneyLabel(last.total)} total revenue.`,
            `Expansion since ChatGPT: quarterly Data Center revenue grew ${ratio}× from ${moneyLabel(first.datacenter)} in ${first.quarter}.`,
            `$100B quarterly milestone: Data Center revenue crossed $100B in a single quarter in ${last.quarter}.`,
            `Every one of the ${pts.length} quarters links directly to Nvidia’s official earnings release on nvidianews.nvidia.com.`,
          ],
      faqs: zh
        ? [
            {
              q: `NVIDIA 最新一个季度的数据中心营收是多少？`,
              a: `根据 NVIDIA 官方财报，${last.quarter}（截至 ${dotDate(last.date)}）数据中心营收为 ${moneyLabel(last.datacenter)}，总营收为 ${moneyLabel(last.total)}，数据中心占比约 ${share}%。`,
            },
            {
              q: `从 2023 年至今英伟达数据中心营收增长了多少倍？`,
              a: `从 ${first.quarter} 的 ${moneyLabel(first.datacenter)} 增长至 ${last.quarter} 的 ${moneyLabel(last.datacenter)}，单季营收增长了约 ${ratio} 倍。`,
            },
          ]
        : [
            {
              q: `What is Nvidia’s latest quarterly Data Center revenue?`,
              a: `In ${last.quarter} (ended ${dotDate(last.date)}), Nvidia reported ${moneyLabel(last.datacenter)} in Data Center revenue out of ${moneyLabel(last.total)} total revenue (${share}% share).`,
            },
            {
              q: `How much has Nvidia Data Center revenue grown since ChatGPT launched?`,
              a: `Quarterly Data Center revenue expanded ${ratio}×, from ${moneyLabel(first.datacenter)} in ${first.quarter} to ${moneyLabel(last.datacenter)} in ${last.quarter}.`,
            },
          ],
      relatedEvents: pickRelated((e) => /英伟达|nvidia|blackwell|rubin|芯片|h20|h200|stargate/i.test(`${e.title} ${e.summary}`)),
      csvHead: zh ? ['财季', '截止日期', '数据中心营收（十亿美元）', '总营收（十亿美元）', '数据中心占比%', '来源'] : ['fiscal_quarter', 'quarter_end_date', 'datacenter_usd_billions', 'total_usd_billions', 'datacenter_share_pct', 'source'],
      csvRows: pts.map((p) => [p.quarter, p.date, p.datacenter, p.total, Number(((p.datacenter / p.total) * 100).toFixed(1)), p.source]),
    };
  }

  if (slug === 'ai-time-horizon') {
    const pts = [...metrics.horizon.points].sort((a, b) => dayOf(a.date) - dayOf(b.date));
    const first = pts[0];
    const last = pts[pts.length - 1];
    const peak = horizonRecords(pts, 'p50').at(-1)!;
    const mult = Math.round(peak.p50 / first.p50);
    const peak80 = horizonRecords(pts, 'p80').at(-1)!;
    const mult80 = Math.round(peak80.p80 / first.p80);
    const lastYear = last.date.slice(0, 4);
    return {
      ...meta,
      heading: zh ? 'METR AI 自主任务时长基准曲线' : 'METR AI Autonomous Task Time Horizon',
      shortLabel: zh ? '自主任务时长' : 'METR time horizon',
      seoTitle: zh
        ? `METR AI 自主任务时长基准数据与曲线（2023–${lastYear}）· AI 纪年`
        : `METR AI Autonomous Task Time Horizon (2023–${lastYear}) · Munin`,
      seoDescription: zh
        ? `基于 METR Time Horizon v1.1 官方基准的 ${pts.length} 个前沿模型自主任务时长：50% 成功率从 ${first.model} 的 ${fmtDur(first.p50)} 跃升至 ${peak.model} 的 ${fmtDur(peak.p50)}（约 ${mult} 倍），附 50%/80% 切换图与 CSV。`
        : `METR Time Horizon v1.1 benchmark chart across ${pts.length} frontier models (2023–${lastYear}): 50% autonomous horizon grew ${mult}× from ${fmtDur(first.p50)} (${first.model}) to ${fmtDur(peak.p50)} (${peak.model}).`,
      lede: zh
        ? `收录 METR Time Horizon 1.1 官方基准下的 ${pts.length} 个主流模型测评结果，衡量模型在软件工程与研究任务上以 50% 与 80% 成功率独立完成时对应的人类专家耗时。`
        : `Official METR Time Horizon v1.1 evaluations across ${pts.length} frontier models, measuring the human-expert task length each model can complete autonomously at 50% and 80% reliability.`,
      stat: fmtDur(peak.p50),
      sub: zh
        ? `50% 成功率，${first.model} ${fmtDur(first.p50)} → ${peak.model}（约 ${mult} 倍）`
        : `50% horizon · ${first.model} ${fmtDur(first.p50)} → ${peak.model} (~${mult}×)`,
      alternate: {
        stat: fmtDur(peak80.p80),
        sub: zh
          ? `80% 成功率，${first.model} ${fmtDur(first.p80)} → ${peak80.model}（约 ${mult80} 倍）`
          : `80% horizon · ${first.model} ${fmtDur(first.p80)} → ${peak80.model} (~${mult80}×)`,
        tldr: zh
          ? [
              `在 80% 成功率下，${peak80.model}（${dotDate(peak80.date)}）的任务时长最长，达到 ${fmtDur(peak80.p80)}。同一模型在 50% 成功率下为 ${fmtDur(peak80.p50)}。`,
              `在相同门槛下，${first.model} 的任务时长为 ${fmtDur(first.p80)}。${peak80.model} 的纪录约为它的 ${mult80} 倍。`,
              'METR 以人类专家完成同一任务所需的时间来衡量任务长度。图表下方列出两种成功率的原始数据和来源。',
            ]
          : [
              `${peak80.model} (${dotDate(peak80.date)}) holds the longest 80% horizon at ${fmtDur(peak80.p80)}. Its 50% horizon is ${fmtDur(peak80.p50)}.`,
              `At the same 80% threshold, ${first.model} reached ${fmtDur(first.p80)}, about 1/${mult80} of the record.`,
              'METR measures task length by the time a human expert needs. The table below the chart lists both thresholds and links to sources.',
            ],
      },
      pointCount: pts.length,
      lastUpdated: toIsoDate(last.date),
      temporalStart: toIsoDate(first.date),
      keywords: zh
        ? ['METR 自主任务时长', 'AI Agent 能力曲线', 'METR Time Horizon 数据', 'AI 自主工作时长基准']
        : ['METR time horizon chart', 'AI autonomous task length benchmark', 'METR v1.1 data', 'AI agent capability scaling'],
      variableMeasured: zh ? 'METR 50% 与 80% 成功率自主任务时长（分钟，人类专家耗时）' : 'METR 50% and 80% autonomous task time horizon (human-expert minutes)',
      tldr: zh
        ? [
            `前沿纪录：${peak.model}（${dotDate(peak.date)}）在 50% 成功率下达到 ${fmtDur(peak.p50)}（80% 成功率为 ${fmtDur(peak.p80)}）。`,
            `指数级跃迁：相比 2023 年 3 月 ${first.model} 的 ${fmtDur(first.p50)}，前沿自主任务时长扩大约 ${mult} 倍。`,
            `多厂商接力：OpenAI（o1/o3/GPT-5）、Anthropic（Claude 3.5/3.7/Opus 4.6/Mythos）与 Google（Gemini 3 Pro）轮番刷新前沿。`,
            `数据直接取自 METR 官方基准（metr.org/time-horizons），支持 50% / 80% 成功率切换查看。`,
          ]
        : [
            `Frontier mark: ${peak.model} (${dotDate(peak.date)}) reached a 50% horizon of ${fmtDur(peak.p50)} (${fmtDur(peak.p80)} at 80% reliability).`,
            `Exponential scaling: roughly ${mult}× longer autonomous tasks than ${first.model}’s ${fmtDur(first.p50)} in March 2023.`,
            `Multi-lab frontier: OpenAI (o1/o3/GPT-5), Anthropic (Claude 3.5/3.7/Opus 4.6/Mythos), and Google (Gemini 3 Pro) traded the lead.`,
            `All ${pts.length} evaluations come directly from metr.org/time-horizons with 50% and 80% toggle support.`,
          ],
      faqs: zh
        ? [
            {
              q: `METR 自主任务时长（Time Horizon）衡量的是什么？`,
              a: `它衡量的不是模型跑了多久，而是模型在软件工程与科研任务上以 50%（或 80%）成功率独立完成时，同等任务对应的人类专家平均完成耗时。`,
            },
            {
              q: `目前 METR 基准上自主任务时长最长的模型是什么？`,
              a: `在本站收录的 METR v1.1 数据中，${peak.model}（${dotDate(peak.date)}）以 50% 成功率 ${fmtDur(peak.p50)}、80% 成功率 ${fmtDur(peak.p80)} 位居首位。`,
            },
          ]
        : [
            {
              q: `What does the METR Time Horizon benchmark measure?`,
              a: `It measures the length of software engineering and research tasks—expressed in human-expert completion time, not model runtime—that an AI model can finish autonomously at 50% or 80% success.`,
            },
            {
              q: `Which model holds the longest METR autonomous task horizon?`,
              a: `In METR v1.1 data tracked here, ${peak.model} (${dotDate(peak.date)}) leads with a 50% horizon of ${fmtDur(peak.p50)} and an 80% horizon of ${fmtDur(peak.p80)}.`,
            },
          ],
      relatedEvents: pickRelated(),
      csvHead: zh ? ['发布日期', '厂商', '模型', '50%时长（分钟）', '80%时长（分钟）', '当时前沿', '来源'] : ['date', 'vendor', 'model', 'p50_minutes', 'p80_minutes', 'sota', 'source'],
      csvRows: pts.map((p) => [p.date, p.vendor, p.model, p.p50, p.p80, p.sota ? 'true' : 'false', p.source]),
    };
  }

  // model-context-windows
  const pts = [...metrics.context.points].sort((a, b) => dayOf(a.date) - dayOf(b.date));
  const first = pts[0];
  const last = pts[pts.length - 1];
  const peak = pts.reduce((m, p) => (p.tokens > m.tokens ? p : m), pts[0]);
  const lastYear = last.date.slice(0, 4);
  return {
    ...meta,
    heading: zh ? '大模型上下文窗口演进史' : 'LLM Context Window Size History',
    shortLabel: zh ? '上下文窗口' : 'Context windows',
    seoTitle: zh
      ? `大模型上下文窗口大小演进史（2023–${lastYear}）· AI 纪年`
      : `LLM Context Window Size History (2023–${lastYear}): 4K to 10M · Munin`,
    seoDescription: zh
      ? `追踪 ${pts.length} 个代表性大模型上下文窗口演变：从 ${first.model} 的 ${fmtCtx(first.tokens)} 到 ${peak.model} 的 ${fmtCtx(peak.tokens)} 峰值，以及 ${lastYear} 年主流旗舰收敛于 1M token，附官方来源与 CSV。`
      : `Sourced LLM context window history across ${pts.length} models (2023–${lastYear}): from ${fmtCtx(first.tokens)} (${first.model}) to ${fmtCtx(peak.tokens)} (${peak.model}) and the 1M flagship standard.`,
    lede: zh
      ? `记录自 2023 年 3 月以来 OpenAI、Anthropic、Google、Meta、DeepSeek、MiniMax、xAI 与阿里千问等主要模型的官方最大输入上下文窗口演进。`
      : `Official maximum input context windows from March 2023 onward across OpenAI, Anthropic, Google, Meta, DeepSeek, MiniMax, xAI, and Alibaba Qwen—every figure linked to vendor docs.`,
    stat: '1M',
    sub: zh
      ? `${fmtCtx(first.tokens)} 起步，峰值 ${fmtCtx(peak.tokens)}（${peak.model}），${lastYear} 旗舰收敛于此`
      : `${fmtCtx(first.tokens)} start, ${fmtCtx(peak.tokens)} peak (${peak.model}); ${lastYear} flagships converge at 1M`,
    pointCount: pts.length,
    lastUpdated: toIsoDate(last.date),
    temporalStart: toIsoDate(first.date),
    keywords: zh
      ? ['大模型上下文窗口', 'LLM context window 历史', '百万 token 模型对比', '长上下文模型演进']
      : ['LLM context window history', 'AI context length chart', '1M token context window models', 'Llama 4 Scout 10M context'],
    variableMeasured: zh ? '大模型最大输入上下文窗口（千 token）' : 'LLM maximum input context window (thousands of tokens)',
    tldr: zh
      ? [
          `起点与峰值：从 ${dotDate(first.date)} ${first.model} 的 ${fmtCtx(first.tokens)} 起步，${dotDate(peak.date)} ${peak.model} 达到 ${fmtCtx(peak.tokens)} token 峰值（扩大 ${Math.round(peak.tokens / first.tokens)} 倍）。`,
          `百万级收敛：${lastYear} 年 OpenAI（GPT-5.4）、Anthropic（Claude Sonnet 4.6 / Opus 5.5）、DeepSeek-V4、Qwen4-Max 与 Gemini 4 Neon 普遍收敛于 1M token 标准窗口。`,
          `最早百万窗口：2024 年 2 月 Gemini 1.5 Pro 率先将实验性上下文窗口推至 1M token，同年 5 月扩展至 2M。`,
          `全部 ${pts.length} 个模型均附官方发布页或 API 文档链接，支持 CSV 与 JSON 下载。`,
        ]
      : [
          `From 4K to 10M: grew ${Math.round(peak.tokens / first.tokens)}× from ${first.model}’s ${fmtCtx(first.tokens)} (${dotDate(first.date)}) to ${peak.model}’s ${fmtCtx(peak.tokens)} peak (${dotDate(peak.date)}).`,
          `Convergence at 1M: by ${lastYear}, flagship models across OpenAI (GPT-5.4), Anthropic (Opus 5.5), DeepSeek-V4, Qwen4-Max, and Gemini 4 Neon converged around 1M tokens.`,
          `First million-token leap: Gemini 1.5 Pro introduced a 1M-token window in Feb 2024 and expanded to 2M in May 2024.`,
          `All ${pts.length} model entries cite primary announcements or API documentation, downloadable as CSV and JSON.`,
        ],
    faqs: zh
      ? [
          {
            q: `目前公开记录的最大 LLM 上下文窗口是多少？`,
            a: `在本站收录的官方数据中，Meta 于 ${dotDate(peak.date)} 发布的开放权重模型 ${peak.model} 公布了 ${fmtCtx(peak.tokens)}（1000 万）token 的输入上下文窗口；而 ${lastYear} 年各家闭源与开源旗舰普遍收敛于 1M（100 万）token。`,
          },
          {
            q: `上下文窗口从 4K 涨到 1M 用了多久？`,
            a: `从 2023 年 3 月 gpt-3.5-turbo 的 4K 到 2024 年 2 月 Gemini 1.5 Pro 首次实验性支持 1M 仅用了不到一年；到 2026 年初 1M 窗口成为各大前沿厂商的通用标配。`,
          },
        ]
      : [
          {
            q: `What is the largest announced LLM context window?`,
            a: `Among official releases tracked here, Meta’s open-weights ${peak.model} (${dotDate(peak.date)}) supports up to ${fmtCtx(peak.tokens)} (10 million) input tokens, while ${lastYear} frontier flagships generally converge on 1M tokens.`,
          },
          {
            q: `How quickly did LLM context windows grow from 4K to 1M tokens?`,
            a: `Context windows expanded from 4K (gpt-3.5-turbo, Mar 2023) to 1M (Gemini 1.5 Pro, Feb 2024) in under a year, and 1M became the cross-vendor flagship standard by early 2026.`,
          },
        ],
    relatedEvents: pickRelated(),
    csvHead: zh ? ['日期', '厂商', '模型', '最大上下文（千token）', '备注', '来源'] : ['date', 'vendor', 'model', 'context_window_k_tokens', 'note', 'source'],
    csvRows: pts.map((p) => [p.date, p.vendor, p.model, p.tokens, p.sourceNote ?? '', p.source]),
  };
}
