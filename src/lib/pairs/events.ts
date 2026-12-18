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
const gap = silver.cutoff - silver.score;

export const appointments = {
  removal: eventById.get(49)!.date,
  agreement: eventById.get(50)!.date, // 当地时间的协议日，不能拿来算两篇文章的间隔。
  chief: '2023-11-29',
  director: '2024-03-08',
};
export const noticeGap = dayOf(appointments.director) - dayOf(appointments.chief);

export const eventPairs = [
  {
    key: 'imo-cutoffs', page: recordPath(149), ids: [82, 149],
    title: {
      zh: `AI 奥数多拿了 ${gain} 分，离金牌线近了多少？`,
      en: `AI gained ${gain} points at the Math Olympiad. How much closer was gold?`,
    },
    summary: {
      zh: `2024 年，谷歌的两套系统差 ${gap} 分达到金牌标准。次年 Gemini 刚好达线。两届试题不同，金牌线也从 ${silver.cutoff} 分升到了 ${gold.cutoff} 分，分差不能直接衡量模型进步了多少。`,
      en: `Google’s systems fell one point short of the gold standard in 2024. Gemini met it exactly in 2025. The problems changed and the cutoff rose from ${silver.cutoff} to ${gold.cutoff}, so the gap alone can’t measure how much the systems improved.`,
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
      zh: `11 月 29 日的文章确认 Altman 回任 CEO，新董事会的首批三人中没有他。又过了 ${noticeGap} 天，OpenAI 才宣布他将重返董事会。这里算的是两份公告的日期差。`,
      en: `The November 29 announcement confirmed Altman’s return as CEO. He wasn’t among the three initial directors. OpenAI announced he would rejoin the board ${noticeGap} days later. The interval measures time between announcements.`,
    },
    sources: [
      { label: { zh: 'OpenAI · 卸任 CEO 和董事', en: 'OpenAI · departure from both roles' }, url: source(49, 'leadership-transition') },
      { label: { zh: '路透社 · 达成初步协议', en: 'Reuters · agreement in principle' }, url: source(50, 'reuters.com/') },
      { label: { zh: 'OpenAI · 回任 CEO 与初始董事名单', en: 'OpenAI · CEO return and initial directors' }, url: source(50, 'sam-altman-returns') },
      { label: { zh: 'OpenAI · 宣布重返董事会', en: 'OpenAI · board return announced' }, url: 'https://openai.com/index/review-completed-altman-brockman-to-continue-to-lead-openai/' },
    ],
  },
] satisfies Pair[];
