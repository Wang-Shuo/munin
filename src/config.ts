// 站点级配置：名称与标语、纪元起点、类别。年轮分期与能力线在 src/data/eras.yaml。
import type { Lang } from './i18n';

export const SITE = {
  name: 'AI 纪年',
  /** 英文名：Munin，北欧神话中奥丁肩上代表「记忆」的渡鸦 */
  nameEn: 'Munin',
  tagline: '在变化中，看见脉络。',
  taglineEn: 'Explore the milestones. Follow the threads.',
  description:
    '从 2022 年 11 月 30 日 ChatGPT 发布起，逐日记录 AI 人工智能大事记：完整时间线、专题线索与量化趋势数据，每条附来源，持续更新。',
  descriptionEn:
    'A sourced day-by-day AI timeline since ChatGPT launched on Nov 30, 2022: major milestones, story threads, and quantitative charts, updated continuously.',
  /** 纪元第 0 天 */
  epoch: '2022-11-30',
  /** 站点公开仓库地址（用于 Organization.sameAs 与开源引用） */
  repo: 'https://github.com/Wang-Shuo/munin',
  /** 报错的地方：填上仓库的 Issues 地址（如 https://github.com/用户名/仓库/issues），
   *  关于页就会出现“发现错误？”那一行；留空时不显示 */
  issues: 'https://github.com/Wang-Shuo/munin/issues',
  /** 关于页最近一次实质更新日期（用于 sitemap <lastmod>） */
  aboutUpdated: '2026-12-16',
  /** 可选：Google Search Console HTML 元标签校验码（若已通过 DNS 验证则留空） */
  googleSiteVerification: '',
  /** IndexNow 公开密钥（对应 public/<key>.txt，部署后自动向 Bing / ChatGPT Search 等推送变更） */
  indexNowKey: 'a82f9d4c1b7e40a69e3c5f1d82b04e7a',
  /** Cloudflare Web Analytics 公开前端 token（仅生产构建注入，留空不启用） */
  cfBeaconToken: '20fc2d299e104bbd83a1b74a87eaa410',
  /** 可选：GA4 Measurement ID（如 G-XXXXXXXXXX）或 Plausible 域名，留空不注入额外脚本 */
  ga4Id: '',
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
  起点: { en: 'Starting point' },
  突破: { en: 'Breakthrough' },
  后续: { en: 'Follow-up' },
} as const;
