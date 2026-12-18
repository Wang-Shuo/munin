import { getData } from '../data';
import { dayOf } from '../dates';
import { recordPath } from '../milestones';
import type { Pair } from './types';

const { eventById } = getData('zh');
function source(id: number, match: string) {
  const urls = eventById.get(id)?.sources.filter(s => s.includes(match));
  if (urls?.length !== 1) throw new Error(`Check comparison source #${id}: ${match}`);
  return urls[0];
}

export const fullMarks = 6 * 7;
export const results = [
  { year: 2024, score: 28, cutoff: 29, system: 'AlphaProof + AlphaGeometry 2', report: source(82, 'deepmind.google/') },
  { year: 2025, score: 35, cutoff: 35, system: 'Gemini Deep Think', report: source(149, 'deepmind.google/') },
];
const [silver, gold] = results;
const gain = gold.score - silver.score;
const cutoffGain = gold.cutoff - silver.cutoff;
const closer = gain - cutoffGain;

export const appointments = {
  removal: eventById.get(49)!.date,
  agreement: eventById.get(50)!.date, // 按美西当地日期计，报道可能已是次日。
  chief: '2023-11-29',
  director: '2024-03-08',
};
export const noticeGap = dayOf(appointments.director) - dayOf(appointments.chief);
export const agreementGap = dayOf(appointments.director) - dayOf(appointments.agreement);

export const eventPairs = [
  {
    key: 'imo-cutoffs', page: recordPath(149), ids: [82, 149],
    title: {
      zh: `AI 奥数多拿了 ${gain} 分，离金牌线近了多少？`,
      en: `AI gained ${gain} points at the Math Olympiad. How much closer was gold?`,
    },
    summary: {
      zh: `得分多了 ${gain} 分，金牌线也从 ${silver.cutoff} 分升到 ${gold.cutoff} 分，涨了 ${cutoffGain} 分。按各自那年的标准，差距只缩小了 ${closer} 分。两届试题和解题条件不同，单看分差无法判断模型进步了多少。`,
      en: `The score rose by ${gain} points, but the gold cutoff rose by ${cutoffGain}, from ${silver.cutoff} to ${gold.cutoff}. That closed the gap by just ${closer} point. Different problems and testing conditions make it hard to judge progress from scores alone.`,
    },
    sources: results.flatMap(({ year, report }) => [
      { label: { zh: `IMO ${year} · 奖牌分数线`, en: `IMO ${year} · medal cutoffs` }, url: `https://www.imo-official.org/editions/${year}/` },
      { label: { zh: `DeepMind ${year} · 解题方式与得分`, en: `DeepMind ${year} · methods and scores` }, url: report },
    ]),
  },
  {
    key: 'two-roles', page: recordPath(49), ids: [49, 50],
    title: { zh: 'Altman 回任 CEO 时，也回到了董事会吗？', en: 'When Altman returned as CEO, did he get his board seat back too?' },
    summary: {
      zh: `Altman 先回任 CEO。11 月 21 日初步协议列出的三名董事中没有他。到次年 3 月 8 日宣布他将重返董事会，相隔 ${agreementGap} 天。从 11 月 29 日确认他回任 CEO 的文章算起，则是 ${noticeGap} 天。两种算法比较的都是公告日期。`,
      en: `Altman returned as CEO first. He wasn’t among the three directors named in the November 21 agreement. OpenAI announced on March 8 that he would rejoin the board, ${agreementGap} days after the agreement and ${noticeGap} days after the November 29 post confirming his CEO role. Both intervals use announcement dates.`,
    },
    sources: [
      { label: { zh: 'OpenAI · 卸任 CEO 和董事', en: 'OpenAI · departure from both roles' }, url: source(49, 'leadership-transition') },
      { label: { zh: 'OpenAI · 初步协议与首批三名董事', en: 'OpenAI · initial agreement and three directors' }, url: 'https://x.com/OpenAI/status/1727206187077370115' },
      { label: { zh: 'The Verge · 初步协议中的董事名单', en: 'The Verge · initial board members' }, url: 'https://www.theverge.com/2023/11/22/23967223/sam-altman-returns-ceo-open-ai' },
      { label: { zh: '路透社 · 达成初步协议', en: 'Reuters · agreement in principle' }, url: source(50, 'reuters.com/') },
      { label: { zh: 'OpenAI · 回任 CEO 与初始董事名单', en: 'OpenAI · CEO return and initial directors' }, url: source(50, 'sam-altman-returns') },
      { label: { zh: 'OpenAI · 宣布重返董事会', en: 'OpenAI · board return announced' }, url: 'https://openai.com/index/review-completed-altman-brockman-to-continue-to-lead-openai/' },
    ],
  },
] satisfies Pair[];
