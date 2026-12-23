// Aaron Chatterji et al., OpenAI Signals v3.0 (2026-10-26), CC BY 4.0.
// Unmodified public_release_csv/share_of_messages_by_topic_month.csv from the release.
// SHA256 0fe8bbd9de59d98868a5d1b2792e77d541ea53725c99a6ba5d65b3241257a532
import signalsCsv from '../data/share_of_messages_by_topic_month.csv?raw';
import type { Lang } from '../i18n';
import type { ChronicleEvent } from './data';
import type { DatasetMeta, DatasetView } from './datasets';
import { dotDate } from './dates';
import type { Shares } from './chart-readings';

const signalsVersion = 'OpenAI Signals v3.0';
const signalsSource = 'https://openai.com/signals/data-download/';
const topicKeys = {
  'Practical Guidance': 'guidance', Writing: 'writing', Multimedia: 'multimedia',
  'Seeking information': 'information', 'Technical help': 'technical',
  'Self-expression': 'expression', 'Other/Unknown': 'other',
} as const satisfies Record<string, keyof Shares>;

// The published file uses unquoted fields and thousandths. Reject changes in
// schema rather than silently dropping new categories or interpreting a blank as 0.
function readSignals(csv: string) {
  const [header, ...lines] = csv.trim().split(/\r?\n/);
  if (header !== 'month,topic,share_of_messages' || !lines.length) throw new Error('OpenAI Signals: invalid CSV header or empty release');
  const months = new Map<string, Partial<Shares>>();
  for (const line of lines) {
    const match = /^(\d{4}-(?:0[1-9]|1[0-2]))-01,([^,]+),(0\.\d{3}|1\.000)$/.exec(line);
    if (!match || !Object.hasOwn(topicKeys, match[2])) throw new Error(`OpenAI Signals: invalid row ${line}`);
    const [, month, name, fraction] = match;
    const key = topicKeys[name as keyof typeof topicKeys];
    const row = months.get(month) ?? {};
    if (key in row) throw new Error(`OpenAI Signals: duplicate ${month} / ${name}`);
    row[key] = Math.round(Number(fraction) * 1000) / 10;
    months.set(month, row);
  }
  let previous = 0;
  return [...months].map(([month, row]) => {
    const [year, m] = month.split('-').map(Number);
    const current = year * 12 + m;
    const shares = Object.values(row);
    const total = shares.reduce((sum, n) => sum + n, 0);
    if ((previous && current !== previous + 1) || shares.length !== Object.keys(topicKeys).length || Math.abs(total - 100) > 0.35)
      throw new Error(`OpenAI Signals: check sequence, topics and total at ${month}`);
    previous = current;
    return { month, ...row as Shares, source: signalsSource };
  });
}
const topics = readSignals(signalsCsv);

interface ChinaPoint {
  month: string;
  rate: number; // % of the total population
  users: number; // millions
  method: 'survey' | 'estimate' | 'unconfirmed';
  qualifier?: 'over';
  source: string;
}

// The report dates differ from the reference months. Footnotes 12–14 of
// CNNIC's 2026 report distinguish the new estimate from its 2025 survey.
const adoption: ChinaPoint[] = [
  { month: '2024-06', rate: 16.4, users: 230, method: 'survey', source: 'https://www.cnnic.net.cn/n4/2024/1216/c88-11196.html' },
  { month: '2024-12', rate: 17.7, users: 249, method: 'survey', source: 'https://www.cnnic.net.cn/n4/2025/0117/c88-11229.html' },
  { month: '2025-06', rate: 36.5, users: 515, method: 'survey', source: 'https://www.cnnic.net.cn/n4/2025/1021/c88-11391.html' },
  { month: '2025-12', rate: 42.8, users: 602, method: 'survey', source: 'https://www.cnnic.net.cn/n4/2026/0304/c88-11549.html' },
  { month: '2026-06', rate: 50, users: 700, method: 'estimate', qualifier: 'over', source: 'https://www.cnnic.net.cn/NMediaFile/2026/1008/MAIN1791445205224NIO3ZYE5MH.pdf#page=15' },
  // Xinhua's report on CNNIC's 58th release gives the values but no sampling method.
  { month: '2026-09', rate: 50.6, users: 711, method: 'unconfirmed', source: 'https://www.news.cn/politics/20261223/7a2b38031cd74f82a7d8cccdcd3a1d2d/c.html' },
];

export function usageMetrics(lang: Lang) {
  const zh = lang === 'zh';
  return {
    usage: {
      title: zh ? 'ChatGPT 消息用途' : 'How people use ChatGPT',
      unit: zh ? '占当月样本消息的比例（%）' : 'Share of sampled messages each month (%)',
      note: zh
        ? 'OpenAI Signals v3.0 按个人版消息抽样，不含企业版和 Codex。微小差距可能受抽样和分类影响。图中选三类，CSV 收录全部七类。'
        : 'OpenAI Signals v3.0 samples personal messages, excluding Enterprise and Codex. Sampling and classification can affect small gaps. The CSV covers all seven topics.',
      version: signalsVersion,
      asOf: '2026-10-26',
      points: topics,
    },
    china: {
      title: zh ? '中国生成式 AI 用户' : 'Generative AI use in China',
      unit: zh ? '占总人口的比例（%）或用户数（百万）' : 'Share of the population (%) or users (millions)',
      note: zh
        ? '按统计月份排列。前四期来自中国互联网络信息中心（CNNIC）调查。虚线和箭头表示 2026 年 6 月平台测算的下限。空心柱为 9 月数据，新华社的报道未说明抽样方法。'
        : 'The first four bars show CNNIC survey results. The dashed bar and arrow mark the lower bound from platform data for June 2026. The outlined bar shows September’s figures. Xinhua did not specify the sampling method.',
      points: adoption,
    },
  };
}

export function formatChina(point: ChinaPoint, key: 'rate' | 'users', lang: Lang) {
  const value = key === 'rate' ? `${point.rate}%` : lang === 'zh' ? `${point.users / 100} 亿` : `${point.users}M`;
  return point.qualifier === 'over' ? (lang === 'zh' ? '超 ' : 'Over ') + value : value;
}

export function usageView(meta: DatasetMeta, lang: Lang, events: Map<number, ChronicleEvent>): DatasetView {
  const zh = lang === 'zh';
  const related = (id: number, reading: string, source: string, row?: number) => {
    const event = events.get(id);
    if (!event) throw new Error(`${meta.slug}: missing event #${id}`);
    return { event, reading, source, row };
  };
  if (meta.metricKey === 'usage') {
    const first = topics[0];
    const cross = topics.find(p => p.guidance > p.writing)!;
    const last = topics.at(-1)!;
    const gap = (p: typeof first) => Math.abs(p.guidance - p.writing).toFixed(1);
    const gapChange = (last.guidance - first.guidance - (last.writing - first.writing)).toFixed(1);
    const writingDrop = (first.writing - last.writing).toFixed(1);
    const reversed = first.guidance < first.writing && last.guidance > last.writing && first.writing > last.writing;
    const search = topics.find(p => p.month === '2024-10')!;
    const images = topics.find(p => p.month === '2025-04')!;
    return {
      ...meta,
      heading: zh ? '人们用 ChatGPT 来做什么？' : 'What do people use ChatGPT for?',
      shortLabel: zh ? 'ChatGPT 用途' : 'ChatGPT usage',
      seoTitle: zh ? 'ChatGPT 用途变化（2024–2026）｜写作、实用建议与多媒体 · AI 纪年' : 'ChatGPT usage by topic, 2024–2026 · OpenAI Signals · Munin',
      seoDescription: zh
        ? `从 ${dotDate(first.month)} 到 ${dotDate(last.month)}，用 OpenAI Signals 的 ${topics.length} 个月度样本对照写作、实用建议与多媒体消息的占比。附七类用途的 CSV 和分类说明。`
        : `Compare writing, practical guidance and multimedia across ${topics.length} months of personal ChatGPT messages. Download shares for all seven OpenAI Signals topics.`,
      lede: zh
        ? '“帮我写一封求职信”和“第一次面试该怎么准备”，一个请它动笔，一个向它讨教。哪一种请求更常见？'
        : '“Write me a cover letter” and “How should I prepare for my first interview?” One asks for a draft, the other for advice. Which shows up more often?',
      stat: `${last.guidance}%`,
      sub: zh ? `最近一期 ${dotDate(last.month)} · 实用建议占比` : `Latest · ${dotDate(last.month)} · Messages seeking advice`,
      pointCount: topics.length,
      temporalStart: first.month,
      temporalEnd: last.month,
      keywords: zh ? ['ChatGPT 用途', 'OpenAI Signals', '实用建议', '写作', '多媒体消息'] : ['ChatGPT usage by topic', 'OpenAI Signals', 'practical guidance', 'writing', 'multimedia'],
      variableMeasured: zh ? '个人版 ChatGPT 各类消息占当月样本消息的比例（%）' : 'Share of sampled personal ChatGPT messages by topic and month (%)',
      tldr: zh ? [
        `${dotDate(first.month)}，写作占 ${first.writing}%，实用建议占 ${first.guidance}%。`,
        `${dotDate(cross.month)}，实用建议以 ${cross.guidance}% 首次超过写作的 ${cross.writing}%。两者只差 ${gap(cross)} 个百分点，抽样和分类都可能影响这样小的差距。`,
        reversed
          ? `到 ${dotDate(last.month)}，实用建议占 ${last.guidance}%，写作占 ${last.writing}%。实用建议从落后 ${gap(first)} 个百分点到领先 ${gap(last)} 个百分点。这 ${gapChange} 个百分点的变化里，${writingDrop} 个点来自写作占比下降。`
          : `到 ${dotDate(last.month)}，实用建议占 ${last.guidance}%，写作占 ${last.writing}%，两者相差 ${gap(last)} 个百分点。`,
      ] : [
        `In ${dotDate(first.month)}, writing accounted for ${first.writing}% of messages and practical guidance for ${first.guidance}%.`,
        `Practical guidance first edged ahead in ${dotDate(cross.month)}, at ${cross.guidance}% versus ${cross.writing}%. A gap of ${gap(cross)} percentage points can be sensitive to sampling and classification.`,
        reversed
          ? `By ${dotDate(last.month)}, guidance led by ${gap(last)} percentage points, at ${last.guidance}% versus ${last.writing}% for writing. Of the ${gapChange}-point swing, ${writingDrop} points came from a drop in writing’s share.`
          : `In ${dotDate(last.month)}, practical guidance accounted for ${last.guidance}% and writing ${last.writing}%, a gap of ${gap(last)} percentage points.`,
      ],
      faqs: zh ? [
        { q: '同一个人连问十次，算几条？', a: '每发一条消息就多一条记录。OpenAI 从 Free、Go、Plus 和 Pro 个人账户的消息中抽样，排除了企业版和 Codex。同一个人可以贡献多条不同用途的消息。' },
        { q: '写作占比下滑，意味着请它写作的人变少了吗？', a: '这些比例只描述个人版样本中各类消息的构成，无法推算写作人数或消息总量。如果其他用途的消息增长更快，写作消息即使增加，在总量里占的份额也会下降。' },
      ] : [
        { q: 'How does the sample count someone who sends ten messages?', a: 'Each message is a separate observation. OpenAI samples Free, Go, Plus and Pro messages, excluding Enterprise and Codex. One person can contribute messages on several topics.' },
        { q: 'Does a falling share mean fewer people ask for writing help?', a: 'Shares alone cannot tell us how many people sent writing requests or how many messages they sent. Writing messages can grow in number and still lose share if other topics grow faster.' },
      ],
      relatedEvents: [
        related(92, zh ? `搜索在月底上线。整个 10 月，信息查询占 ${search.information}%。` : `Search arrived on the last day of October. Information seeking made up ${search.information}% of messages that month.`, search.source, topics.indexOf(search)),
        related(120, zh ? `上线次月，多媒体消息占 ${images.multimedia}%。这类消息还包括分析图片等请求，无法单独算出新功能的影响。`
          : `Multimedia reached ${images.multimedia}% the following month. This category includes image analysis, so it cannot isolate the effect of the launch.`, images.source, topics.indexOf(images)),
      ],
      csvHead: zh
        ? ['月份', '实用建议（%）', '写作（%）', '多媒体（%）', '信息查询（%）', '技术帮助（%）', '自我表达（%）', '其他或未知（%）', '来源', '版本']
        : ['month', 'practical_guidance_pct', 'writing_pct', 'multimedia_pct', 'seeking_information_pct', 'technical_help_pct', 'self_expression_pct', 'other_unknown_pct', 'source', 'version'],
      csvRows: topics.map(p => [p.month, p.guidance, p.writing, p.multimedia, p.information, p.technical, p.expression, p.other, p.source, signalsVersion]),
    };
  }
  const first = adoption[0];
  const last = adoption.at(-1)!;
  const end24 = adoption.find(p => p.month === '2024-12')!;
  const mid25 = adoption.find(p => p.month === '2025-06')!;
  const end25 = adoption.find(p => p.month === '2025-12')!;
  const sept26 = adoption.find(p => p.month === '2026-09')!;
  const increase = end25.users - end24.users;
  const variants = (['rate', 'users'] as const).map(value => {
    const rate = value === 'rate';
    const fmt = (p: ChinaPoint) => formatChina(p, value, lang);
    return {
      value,
      stat: fmt(last),
      sub: zh ? `${dotDate(last.month)} · ${rate ? '占总人口的比例' : '用户规模'}`
        : `${dotDate(last.month)} · ${rate ? 'Share of the total population' : 'Users in China'}`,
      tldr: zh ? [
        rate ? `${dotDate(first.month)}，中国每 100 人中约有 ${Math.round(first.rate)} 人用过生成式 AI。普及率以全国总人口为分母。`
          : `${dotDate(first.month)}，中国有 ${fmt(first)}人用过生成式 AI。到同年底，这个数字是 ${fmt(end24)}人。`,
        rate ? `2025 年上半年，普及率从上年底的 ${fmt(end24)} 升至 ${fmt(mid25)}，年底达到 ${fmt(end25)}。`
          : `按两次年底调查公布的人数相减，2025 年用户增加约 ${increase / 100} 亿人。`,
        `CNNIC 第 58 次报告显示，截至 ${dotDate(sept26.month)}，用户达 ${formatChina(sept26, 'users', lang)}人，占总人口的 ${formatChina(sept26, 'rate', lang)}。6 月的测算只给出了下限，无法据此算出三个月的增幅。`,
      ] : [
        rate ? `In ${dotDate(first.month)}, about ${Math.round(first.rate)} in 100 people in China had used generative AI. The denominator is the total population.`
          : `An estimated ${fmt(first)} people in China had used generative AI by ${dotDate(first.month)}, rising to ${fmt(end24)} by year-end.`,
        rate ? `Adoption rose from ${fmt(end24)} in December 2024 to ${fmt(mid25)} in June 2025 and ${fmt(end25)} that December.`
          : `Subtracting the two published year-end estimates gives an increase of about ${increase} million users in 2025.`,
        `CNNIC’s 58th report put the September 2026 figure at ${sept26.users} million users, or ${sept26.rate}% of the population. June’s lower bound cannot tell us how much usage changed over those three months.`,
      ],
    };
  });
  return {
    ...meta,
    heading: zh ? '中国有多少人用过生成式 AI？' : 'How many people in China have used generative AI?',
    shortLabel: zh ? '中国生成式 AI' : 'AI use in China',
    seoTitle: zh ? '中国生成式 AI 用户规模与普及率（2024–2026）｜CNNIC 数据 · AI 纪年' : 'Generative AI users and adoption in China, 2024–2026 · CNNIC · Munin',
    seoDescription: zh
      ? `截至 ${dotDate(last.month)}，中国有 ${formatChina(last, 'users', lang)}人用过生成式 AI，占总人口的 ${formatChina(last, 'rate', lang)}。对照 CNNIC 各期数字，查阅统计口径、来源和 CSV。`
      : `By ${dotDate(last.month)}, ${last.users} million people in China had used generative AI, ${last.rate}% of the total population. Compare CNNIC figures, methods and sources or download the CSV.`,
    lede: zh ? '用手机修过照片，或请 AI 整理过会议纪要，都可能是一个人第一次接触生成式 AI。中国有多少人已经试过？'
      : 'Retouching a photo or turning a meeting into notes might be someone’s first encounter with generative AI. How many people in China have tried it?',
    stat: variants[0].stat, sub: variants[0].sub, tldr: variants[0].tldr, variants,
    pointCount: adoption.length,
    temporalStart: first.month,
    temporalEnd: last.month,
    keywords: zh ? ['中国生成式人工智能用户规模', '生成式 AI 普及率', 'CNNIC', '使用人数'] : ['China generative AI users', 'AI adoption rate in China', 'CNNIC'],
    variableMeasured: zh ? '中国生成式 AI 用户占总人口的比例（%）与人数（百万）' : 'Generative AI users in China as a share of the population (%) and a count in millions',
    faqs: zh ? [
      { q: '2026 年 6 月到 9 月，用户增加了 1100 万吗？', a: '无法这样计算。6 月的平台测算只说“超 7 亿”。9 月的统计值是 7.11 亿，抽样方法仍待核实。CNNIC 在 12 月发布的第 58 次报告中说，9 月比 2025 年底增加了 1.09 亿人。' },
      { q: '能把这个人数和 ChatGPT 的周活放在一起比吗？', a: '两者的地区、产品和时间范围都不同。CNNIC 关注中国使用过各类生成式 AI 产品的人，ChatGPT 周活只统计一周内用过这一款产品的全球用户。' },
      { q: '能用 7 亿乘以 76%，算出有多少人拿 AI 问问题吗？', a: '两个数字来自不同时间。查看 6 月数据所附报告的第 7–8 页脚注可以看到，“超 7 亿”是 2026 年 6 月的平台测算，76.0% 来自截至 2025 年 12 月的用户调查。两者不能直接相乘。' },
    ] : [
      { q: 'Did China gain 11 million users between June and September 2026?', a: 'The June platform estimate said only “over 700 million.” September’s figure was 711 million, and its sampling method is unconfirmed. CNNIC’s 58th report compared September with December 2025 and reported an increase of 109 million users.' },
      { q: 'Can I compare this directly with ChatGPT weekly users?', a: 'The geography, product coverage and time windows differ. CNNIC covers people in China who have used generative AI products. ChatGPT counts people worldwide who used that product in one week.' },
      { q: 'Can I multiply 700 million by 76% to estimate how many people ask AI questions?', a: 'The figures cover different dates. In the source linked to June 2026, footnotes on pages 7–8 date the platform estimate of over 700 million to June 2026 and the 76.0% figure to a survey through December 2025.' },
    ],
    relatedEvents: [
      related(102, zh ? `R1 发布前一个月，CNNIC 调查估计有 ${formatChina(end24, 'users', lang)}人用过生成式 AI。` : `The month before R1 launched, CNNIC estimated that ${formatChina(end24, 'users', lang)} people had tried generative AI.`, end24.source, adoption.indexOf(end24)),
      related(182, zh ? `报道中的豆包日活只统计这一款应用。同月，CNNIC 统计的各类生成式 AI 用户达 ${formatChina(end25, 'users', lang)}人。`
        : `Reports on Doubao counted daily users of one app. That month CNNIC counted ${formatChina(end25, 'users', lang)} people across generative AI products.`, end25.source, adoption.indexOf(end25)),
      related(353, zh ? `12 月发布的第 58 次报告统计到 9 月。全国 ${formatChina(sept26, 'users', lang)}人用过生成式 AI，普及率为 ${sept26.rate}%。`
        : `Published in December, CNNIC’s 58th report put adoption in September at ${sept26.users} million users, or ${sept26.rate}% of the population.`, sept26.source, adoption.indexOf(sept26)),
    ],
    csvHead: zh ? ['统计月', '普及率（%）', '用户数（百万）', '两项数值限定', '统计方法', '来源'] : ['month', 'adoption_rate_pct', 'users_millions', 'qualifier_for_both', 'method', 'source'],
    csvRows: adoption.map(p => [p.month, p.rate, p.users, p.qualifier ?? '', p.method, p.source]),
  };
}
