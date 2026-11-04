// 站点级配置：名称与标语、纪元起点、类别。年轮分期与能力线在 src/data/eras.yaml。
import type { Lang } from './i18n';

export const SITE = {
  name: 'AI 纪年',
  /** 英文名：era（时代）＋ weave（编织） */
  nameEn: 'Eraweave',
  tagline: '在变化中，看见脉络。',
  taglineEn: 'Explore the milestones. Follow the threads.',
  /** 英文版的三块内容：大事记、线索、持续更新 */
  pillarsEn: 'Timeline · Stories · Updates',
  description:
    '从 2022 年 11 月 30 日 ChatGPT 发布起，逐日记录 AI 的大事：时间线、线索专题、数据与预测记分板，每条附来源，持续更新。',
  descriptionEn:
    'A day-by-day record of AI since ChatGPT launched on November 30, 2022: a timeline, story threads, data and a prediction scorecard, every entry sourced, continuously updated.',
  /** 纪元第 0 天 */
  epoch: '2022-11-30',
  /** 报错的地方：填上仓库的 Issues 地址（如 https://github.com/用户名/仓库/issues），
   *  关于页就会出现“发现错误？”那一行；留空时不显示 */
  issues: '',
};

/** name 是数据里的取值（也用作筛选的键），en 是英文版显示的名字 */
export const CATEGORIES: { name: string; short: string; en: string; enShort: string }[] = [
  { name: '模型', short: '模型', en: 'Models', enShort: 'Models' },
  { name: '产品', short: '产品', en: 'Products', enShort: 'Products' },
  { name: '公司与融资', short: '公司', en: 'Companies & funding', enShort: 'Business' },
  { name: '政策与安全', short: '政策', en: 'Policy & safety', enShort: 'Policy' },
  { name: '硬件与算力', short: '算力', en: 'Chips & compute', enShort: 'Compute' },
  { name: '论文与技术', short: '研究', en: 'Research', enShort: 'Research' },
  { name: '人物', short: '人物', en: 'People', enShort: 'People' },
];

export function categoryLabel(name: string, lang: Lang): string {
  return lang === 'en' ? (CATEGORIES.find((c) => c.name === name)?.en ?? name) : name;
}

/** 预测判定：数据里写中文，英文版显示 en。
 *  说中：可检验的判断，按字面已经成立；部分说中：复合判断只成立了一部分，或方向对、程度或时间明显偏；
 *  说错：截止已过而没有成立，或已被明显反驳；未到期：有明确的时间窗，还没结束；
 *  无法检验：没有可测量的标准，列在“不计分”一栏，不计入记分 */
export const VERDICTS = {
  说中: { en: 'Right' },
  部分说中: { en: 'Partly right' },
  说错: { en: 'Wrong' },
  未到期: { en: 'Not yet due' },
  无法检验: { en: 'Untestable' },
} as const;
export type Verdict = keyof typeof VERDICTS;
/** 计入记分的四种（无法检验的不计） */
export const SCORED_VERDICTS = ['说中', '部分说中', '说错', '未到期'] as const;
/** 计不计分：无法检验的、不是预测的（反问、自我承诺）都不计 */
export const isScored = (p: { verdict: string; kind?: string }) => p.verdict !== '无法检验' && !p.kind;

export function verdictLabel(v: keyof typeof VERDICTS, lang: Lang): string {
  return lang === 'en' ? VERDICTS[v].en : v;
}

/** 能力线的三个节点 */
export const ROLES = {
  出现: { en: 'First' },
  突破: { en: 'Breakthrough' },
  普及: { en: 'Mainstream' },
} as const;
