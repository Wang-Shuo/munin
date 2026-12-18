import { getData } from '../data';
import { yiFromBillions } from '../chart';
import type { Lang } from '../../i18n';
import type { Pair } from './types';

const { metrics, eventById } = getData('zh');

export function dollars(billions: number, lang: Lang) {
  const amount = yiFromBillions(billions, lang);
  return lang === 'zh' ? amount + '美元' : '$' + amount;
}

// 估值表的 value 是整家公司的估值。另记公告和报道所述的交易额，单位同为十亿美元。
export const deals = [
  { id: 88, amount: 6.6, secondary: false },
  { id: 257, amount: 6.6, secondary: true },
].map(({ id, amount, secondary }) => {
  const event = eventById.get(id);
  const row = metrics.valuations.points.find(p => p.company === 'OpenAI' && p.date === event?.date);
  if (!row || !event || event.approx || !!row.secondary !== secondary || !event.sources.includes(row.source)) {
    throw new Error(`Check the OpenAI transaction for #${id}`);
  }
  return { id, amount, secondary, raised: secondary ? 0 : amount, date: row.date, source: row.source, valuation: row.value };
});
const [funding, sale] = deals;
const exchanged = funding.amount + sale.amount;
const raised = funding.raised + sale.raised;

const opus = metrics.horizon.points.find(p => p.model === 'Claude Opus 4');
const release = eventById.get(134);
const announcement = release?.sources.find(url => url.endsWith('/news/claude-4'));
if (!announcement || !opus || release?.date !== opus.date) throw new Error('Check the Claude Opus 4 release and METR results');
// 区间取自 METR-Horizon-v1.1 / claude_4_opus_inspect 的 ci_low 与 ci_high，单位为分钟。
export const clocks = {
  id: release.id, hours: 7,
  targets: [
    { key: 'p50', chance: '50%', minutes: opus.p50, low: 59.994073, high: 163.454074 },
    { key: 'p80', chance: '80%', minutes: opus.p80, low: 8.483125, high: 41.937268 },
  ],
};

// FY23 全年营收采用财报正文的十亿美元口径，与季度数据表的精度一致。
const annual = 26.97;
const quarters = metrics.compute.points.filter(p => p.date >= '2023-01-29').sort((a, b) => a.date.localeCompare(b.date));
const firstOver = quarters.findIndex(p => p.datacenter > annual);
const before = quarters[firstOver - 1];
const crossing = quarters[firstOver];
if (quarters[0]?.quarter !== 'FY23 Q4' || !before || crossing?.quarter !== 'FY25 Q3') {
  throw new Error('Check Nvidia’s fiscal 2023 baseline and the first quarter over it');
}
// 以每份财报所列的发布日期补充图表已有的财季截止日。
const announced: Record<string, string> = {
  'FY23 Q4': '2023-02-22', 'FY24 Q1': '2023-05-24', 'FY24 Q2': '2023-08-23', 'FY24 Q3': '2023-11-21',
  'FY24 Q4': '2024-02-21', 'FY25 Q1': '2024-05-22', 'FY25 Q2': '2024-08-28', 'FY25 Q3': '2024-11-20',
};
const gain = Math.round((crossing.datacenter / annual - 1) * 100);
export const revenue = {
  annual,
  quarters: quarters.slice(0, firstOver + 1).map(point => {
    const published = announced[point.quarter];
    if (!published || published <= point.date) throw new Error(`Check the Nvidia report date for ${point.quarter}`);
    return { ...point, published };
  }),
};

export const dataPairs = [
  {
    key: 'funding-flows', interactiveAnswer: true, page: '/data/ai-valuations/', ids: deals.map(d => d.id),
    title: { zh: `两次都是 ${dollars(funding.amount, 'zh')}，谁收到了钱？`, en: `Two ${dollars(funding.amount, 'en')} deals. Who got the money?` },
    summary: {
      zh: `两笔交易合计约 ${dollars(exchanged, 'zh')}，OpenAI 从中融到 ${dollars(raised, 'zh')}。这笔融资在 2024 年公布。恰好一年后，CNBC 报道了第二笔交易，钱归卖出股份的在职和离职员工。`,
      en: `Of the roughly ${dollars(exchanged, 'en')} that changed hands, OpenAI raised ${dollars(raised, 'en')} in the round it announced in 2024. Exactly a year later, CNBC reported the second deal. That money went to current and former employees who sold their shares.`,
    },
    sources: [
      { label: { zh: 'OpenAI · 融资公告', en: 'OpenAI · Funding announcement' }, url: funding.source },
      { label: { zh: 'CNBC · 员工出售股份的报道', en: 'CNBC · Employee share sale' }, url: sale.source },
    ],
  },
  {
    key: 'two-clocks', page: '/data/ai-time-horizon/', ids: [clocks.id],
    title: {
      zh: `Claude 跑了 ${clocks.hours} 小时，另一块表在计谁的时间？`,
      en: `Claude ran for ${clocks.hours} hours. Whose time does the other clock measure?`,
    },
    summary: {
      zh: `在乐天的一次代码重构中，Claude Opus 4 连续工作了 ${clocks.hours} 小时。METR 用专家耗时衡量软件任务有多长。把模型的成功率门槛从 50% 提到 80%，任务长度的估计值就从 ${opus.p50} 分钟降到 ${opus.p80} 分钟。两边任务不同，无法据此比较人和模型的速度。`,
      en: `Claude Opus 4 ran for ${clocks.hours} hours on one refactoring job at Rakuten. METR measures task length in minutes of expert work. Raising the success threshold for Opus 4 from 50% to 80% cuts the estimated task length from ${opus.p50} to ${opus.p80} minutes. The tasks differ, so these figures can’t tell us who worked faster.`,
    },
    sources: [
      { label: { zh: 'Anthropic · 乐天的代码重构案例', en: 'Anthropic · Rakuten’s refactoring example' }, url: announcement },
      { label: { zh: 'METR · 用专家耗时衡量任务难度', en: 'METR · Measuring tasks in human time' }, url: opus.source },
      { label: { zh: 'METR 1.1 原表 · claude_4_opus_inspect', en: 'METR 1.1 data · claude_4_opus_inspect' }, url: 'https://metr.org/assets/benchmark_results_1_1.yaml' },
    ],
  },
  {
    key: 'quarter-vs-year', page: '/data/nvidia-datacenter-revenue/', ids: [34, 308],
    title: {
      zh: '英伟达数据中心季营收，何时超过全公司 2023 财年总营收？',
      en: 'When did one quarter of Nvidia Data Center sales first top all of Nvidia’s FY23 revenue?',
    },
    summary: {
      zh: `首次越线是在 2025 财年第三季度。上一季还差约 ${dollars(annual - before.datacenter, 'zh')}，这一季数据中心营收达到 ${dollars(crossing.datacenter, 'zh')}，比全公司 2023 财年营收多约 ${dollars(crossing.datacenter - annual, 'zh')}（${gain}%）。这项业务还包括网络设备，单看总额无法算出生成式 AI 贡献了多少。`,
      en: `Data Center sales first crossed the line in ${crossing.quarter}. A quarter earlier they were about ${dollars(annual - before.datacenter, 'en')} short. At ${dollars(crossing.datacenter, 'en')}, they topped all of Nvidia’s FY23 revenue by about ${dollars(crossing.datacenter - annual, 'en')} (${gain}%). The segment includes networking equipment. These totals alone can’t tell us how much growth came from generative AI.`,
    },
    sources: [
      { label: { zh: '英伟达 · 2023 财年全年财报', en: 'Nvidia · FY23 annual results' }, url: quarters[0].source },
      { label: { zh: '英伟达 · 2025 财年第二季度财报', en: 'Nvidia · FY25 Q2 results' }, url: before.source },
      { label: { zh: '英伟达 · 2025 财年第三季度财报', en: 'Nvidia · FY25 Q3 results' }, url: crossing.source },
    ],
    inlineSources: quarters.slice(1, firstOver - 1).map(({ quarter, source }) => ({
      label: { zh: `英伟达 · ${quarter} 财报`, en: `Nvidia · ${quarter} results` }, url: source,
    })),
  },
] satisfies Pair[];
