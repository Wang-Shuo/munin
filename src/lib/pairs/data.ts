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
  return { id, amount, secondary, date: row.date, source: row.source, valuation: row.value };
});
const [funding, sale] = deals;

const opus = metrics.horizon.points.find(p => p.model === 'Claude Opus 4');
const release = eventById.get(134);
const announcement = release?.sources.find(url => url.endsWith('/news/claude-4'));
if (!announcement || !opus || release?.date !== opus.date) throw new Error('Check the Claude Opus 4 release and METR results');
export const clocks = { hours: 7, p80: opus.p80, p50: opus.p50 };

// FY23 全年营收采用财报正文的十亿美元口径，与季度数据表的精度一致。
const annual = 26.97;
const quarters = metrics.compute.points.filter(p => p.date >= '2023-01-29').sort((a, b) => a.date.localeCompare(b.date));
const firstOver = quarters.findIndex(p => p.datacenter > annual);
const before = quarters[firstOver - 1];
const crossing = quarters[firstOver];
if (quarters[0]?.quarter !== 'FY23 Q4' || !before || crossing?.quarter !== 'FY25 Q3') {
  throw new Error('Check Nvidia’s fiscal 2023 baseline and the first quarter over it');
}
const gain = Math.round((crossing.datacenter / annual - 1) * 100);
export const revenue = { annual, gain, quarters: quarters.slice(0, firstOver + 1), announced: '2024-11-20' };

export const dataPairs = [
  {
    key: 'funding-flows', interactiveAnswer: true, page: '/data/ai-valuations/', ids: deals.map(d => d.id),
    title: { zh: `两次都是 ${dollars(funding.amount, 'zh')}，谁收到了钱？`, en: `Two ${dollars(funding.amount, 'en')} deals. Who got the money?` },
    summary: {
      zh: `OpenAI 在 2024 年宣布融到 ${dollars(funding.amount, 'zh')}。恰好一年后，CNBC 报道，在职和离职员工卖出了约 ${dollars(sale.amount, 'zh')}的股份。第二笔钱归卖股的员工，公司没有获得新融资。图中日期按公告和报道的发布日期计算。`,
      en: `OpenAI announced a ${dollars(funding.amount, 'en')} funding round in 2024. Exactly a year later, CNBC reported that current and former employees had sold about ${dollars(sale.amount, 'en')} of their shares. That sale raised no new money for the company. The dates refer to the announcement and the news report.`,
    },
    sources: [
      { label: { zh: 'OpenAI · 融资公告', en: 'OpenAI · Funding announcement' }, url: funding.source },
      { label: { zh: 'CNBC · 员工出售股份的报道', en: 'CNBC · Employee share sale' }, url: sale.source },
    ],
  },
  {
    key: 'two-clocks', page: '/data/ai-time-horizon/', ids: [134],
    title: {
      zh: `Claude 跑了 ${clocks.hours} 小时，为什么另一张表只写 ${Math.round(opus.p80)} 分钟？`,
      en: `Why does one report say ${clocks.hours} hours for Claude and another say ${Math.round(opus.p80)} minutes?`,
    },
    summary: {
      zh: `在乐天的一次代码重构中，Claude Opus 4 连续工作了 ${clocks.hours} 小时。METR 估计，同款模型有八成把握做完的任务，专家要花约 ${opus.p80} 分钟。把成功率降到五成，对应的专家用时就有 ${opus.p50} 分钟。两边任务不同，无法据此比较人和模型的速度。`,
      en: `Claude Opus 4 ran for ${clocks.hours} hours on a refactoring job at Rakuten. In METR’s study, an 80% chance of success for Opus 4 corresponds to about ${opus.p80} minutes of expert work. At 50%, that rises to ${opus.p50} minutes. The tasks differ, so these figures can’t tell us who worked faster.`,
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
      zh: `ChatGPT 发布的那个财年，英伟达全年营收约 ${dollars(annual, 'zh')}。到 2025 财年第三季度，仅数据中心一季就有 ${dollars(crossing.datacenter, 'zh')}，高出约 ${gain}%。这项业务也包括网络设备，不能把增长全部归给生成式 AI。`,
      en: `Nvidia reported ${dollars(annual, 'en')} in revenue for the fiscal year in which ChatGPT launched. In ${crossing.quarter}, Data Center sales alone reached ${dollars(crossing.datacenter, 'en')}, about ${gain}% more. The segment includes networking equipment, so the increase cannot all be attributed to generative AI.`,
    },
    sources: [
      { label: { zh: '英伟达 · 2023 财年全年财报', en: 'Nvidia · FY23 annual results' }, url: quarters[0].source },
      { label: { zh: '英伟达 · 2025 财年第二季度财报', en: 'Nvidia · FY25 Q2 results' }, url: before.source },
      { label: { zh: '英伟达 · 2025 财年第三季度财报', en: 'Nvidia · FY25 Q3 results' }, url: crossing.source },
    ],
  },
] satisfies Pair[];
