import type { Text } from '../i18n';
export const developer = {
  slug: 'developer-productivity', path: '/research/developer-productivity/',
  title: { zh: 'AI 能写代码，为什么有人反而更慢？', en: 'If AI can write code, why did some developers take longer?' },
  excerpt: {
    zh: 'METR 的 16 名开源开发者做了 246 项任务。允许使用 AI 时，估计耗时增加了 19%。我们重算了原始数据，看看时间花在了哪里。',
    en: 'In a METR trial, 16 open-source developers took an estimated 19% longer on 246 tasks when AI was allowed. We reanalyzed the data to see where the time went.',
  },
  keywords: 'METR 编程效率 开发者生产率 AI写代码 编程耗时 代码审查 developer productivity coding time code review',
};
export const shortStudies = [
  { slug: 'costs', title: { zh: '输入半价，账单能减半吗？', en: 'Half-price input, half the bill?' }, keywords: 'API token 缓存命中 输出价格 prompt caching GPT-4o' },
  { slug: 'reliability', title: { zh: '模型答对了，人为什么没选对？', en: 'When the model gets it right, does the user?' }, keywords: 'Nature Medicine 就医 真实用户 医疗 AI 失败 可靠性 基准测试 medical advice reliability' },
  { slug: 'open', title: { zh: '能下载权重，就能发布收费产品吗？', en: 'Can you sell an app built on downloadable weights?' }, keywords: '模型许可 开源 商用 Llama 2 DeepSeek-R1 Qwen2.5-3B Mistral 5 Flash Mistral 5 Nano NemoChonk Mistral 5 商用 Mistral 5 许可 Mistral 5 license 模型即服务 MaaS MIT OSI open weights' },
  { slug: 'money', title: { zh: '一笔 IPO，谁收到了钱？', en: 'Where did the IPO proceeds go?' }, keywords: 'Anthropic IPO 发行 融资 股东 估值 老股 私募 proceeds capital' },
] satisfies { slug: string; title: Text; keywords: string }[];
export const studyGuides = [
  developer, ...shortStudies.map(s => ({ ...s, path: '/research/#' + s.slug })),
  { slug: 'revisited', path: '/revisited/', title: { zh: '后来呢？', en: 'What happened next?' }, keywords: '年度回看 预测 复盘 revisited follow-up' },
];

export const mistralPreviewId = 338;

// 在查证原始事件时也能读到研究方法和适用边界。
export function studyForEvent(id: number) {
  if ([323, 324, 326].includes(id)) return developer;
  const anchor = id === 325 ? 'reliability' : id === 309 ? 'money' : [28, mistralPreviewId].includes(id) ? 'open' : '';
  return anchor ? studyGuides.find(s => s.slug === anchor) : undefined;
}
