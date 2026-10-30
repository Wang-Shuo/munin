// 站点级配置：名称与标语、纪元起点、类别。年轮分期与能力线在 src/data/eras.yaml。

export const SITE = {
  name: 'AI 纪年',
  /** 英文名：era（时代）＋ weave（编织） */
  nameEn: 'Eraweave',
  tagline: '在变化中，看见脉络。',
  taglineEn: 'A living history of AI.',
  /** 英文版的三块内容：大事记、线索、持续更新 */
  pillarsEn: 'Timeline · Stories · Updates',
  description:
    '从 2022 年 11 月 30 日 ChatGPT 发布起，逐日记录 AI 的大事：时间线、线索专题、数据与预测记分板，每条附来源，持续更新。',
  /** 纪元第 0 天 */
  epoch: '2022-11-30',
};

export const CATEGORIES: { name: string; short: string }[] = [
  { name: '模型', short: '模型' },
  { name: '产品', short: '产品' },
  { name: '公司与融资', short: '公司' },
  { name: '政策与安全', short: '政策' },
  { name: '硬件与算力', short: '算力' },
  { name: '论文与技术', short: '研究' },
  { name: '人物', short: '人物' },
];
