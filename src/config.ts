// 站点级配置：名称与标语、纪元起点、类别。年轮分期与能力线在 src/data/eras.yaml。
import type { Lang } from './i18n';

export const SITE = {
  name: 'AI 纪年',
  /** 英文名：Munin，北欧神话中奥丁肩上代表「记忆」的渡鸦 */
  nameEn: 'Munin',
  tagline: '在变化中，看见脉络。',
  taglineEn: 'Explore the milestones. Follow the threads.',
  description:
    '从 2022 年 11 月 30 日 ChatGPT 发布起，逐日记录 AI 的大事：时间线、线索专题与数据，每条附来源，持续更新。',
  descriptionEn:
    'A day-by-day record of AI since ChatGPT launched on November 30, 2022: a timeline, story threads and data, every entry sourced, continuously updated.',
  /** 纪元第 0 天 */
  epoch: '2022-11-30',
  /** 报错的地方：填上仓库的 Issues 地址（如 https://github.com/用户名/仓库/issues），
   *  关于页就会出现“发现错误？”那一行；留空时不显示 */
  issues: 'https://github.com/Wang-Shuo/munin/issues',
  /** Cloudflare Web Analytics 公开前端 token（仅生产构建注入，留空不启用） */
  cfBeaconToken: '20fc2d299e104bbd83a1b74a87eaa410',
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

/** 能力线的三个节点 */
export const ROLES = {
  出现: { en: 'First' },
  突破: { en: 'Breakthrough' },
  普及: { en: 'Mainstream' },
} as const;
