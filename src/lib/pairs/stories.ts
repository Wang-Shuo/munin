import type { Lang } from '../../i18n';
import type { Pair } from './types';
import study from './token-study.json';

// 固定 2026-12-18 的文本和发布单价，避免增补事件时改写这次实验。
// public/data/token-study/measure.py 复算整批正文与第一条的分词边界。
export function tokenBill(lang: Lang) {
  const { totals, example, fewer, more } = study[lang];
  const models = ['GPT-4 Turbo', 'GPT-4o'].map((name, i) => ({
    name, pieces: example[i], encoding: study.encodings[i],
    count: example[i].reduce((n, part) => n + part.n, 0),
    rate: study.rates[i], total: totals[i], usd: totals[i] * study.rates[i] / 1e6,
  }));
  const atNewRate = models[0].total * models[1].rate / 1e6;
  const saved = (1 - models[1].usd / models[0].usd) * 100;
  return {
    models, atNewRate, size: study.size, fewer, more, unchanged: study.size - fewer - more,
    saving: (lang === 'zh' ? Math.round(saved) : saved.toFixed(1)) + '%',
  };
}

const zh = tokenBill('zh');
const en = tokenBill('en');
export const storyPairs = [
  {
    key: 'token-bill', page: '/stories/price/', ids: [46, 71],
    title: {
      zh: '单价打五折，读一遍《AI 纪年》能省多少？',
      en: 'At half the price per token, how much cheaper is it to read Munin?',
    },
    summary: {
      zh: `按首发价，从 GPT-4 Turbo 换到 GPT-4o，读完这 ${zh.size} 则中文摘要约省 ${zh.saving}，读英文版约省 ${en.saving}。同样的文字，换一种切分方法，计费的 token 数也会变。`,
      en: `At launch prices, switching from GPT-4 Turbo to GPT-4o cut the input cost of our ${zh.size} summaries by about ${zh.saving} in Chinese and ${en.saving} in English. The two tokenizers split the same text into different numbers of billable tokens.`,
    },
    sources: [
      { label: { zh: 'OpenAI 分词器说明', en: 'OpenAI tokenizer guide' }, url: 'https://developers.openai.com/cookbook/examples/how_to_count_tokens_with_tiktoken/' },
      { label: { zh: 'GPT-4 Turbo 发布价', en: 'GPT-4 Turbo launch pricing' }, url: 'https://openai.com/index/new-models-and-developer-products-announced-at-devday/' },
      { label: { zh: 'GPT-4o 发布价与分词示例', en: 'GPT-4o pricing and tokenization examples' }, url: 'https://openai.com/index/hello-gpt-4o/' },
    ],
  },
  {
    key: 'laundry-score', interactiveAnswer: true, page: '/stories/embodied/', ids: [289],
    title: {
      zh: '衣服叠好了，机器人就能得满分吗？',
      en: 'Does a folded shirt earn the robot full marks?',
    },
    summary: {
      zh: 'π₀ 论文里有两场考试。T 恤事先摊好，机器人收袖、对折就算通过。从衣篮里取衣整理，每步各得 1 分，最后还要把衣服放到指定位置。',
      en: 'The π₀ paper describes two tests. With a T-shirt laid flat, the robot passed by folding in the sleeves and folding the shirt in half. Starting from the bin, it scored one point per step, including a final point for putting the folded item in its place.',
    },
    sources: [
      { label: { zh: 'Physical Intelligence 的 π₀ 演示', en: 'Physical Intelligence’s π₀ demonstration' }, url: 'https://www.physicalintelligence.company/blog/pi0' },
      { label: { zh: '论文附录 · 叠 T 恤', en: 'Paper appendix · Shirt folding' }, url: 'https://arxiv.org/html/2410.24164v1#A1.SS5.p3' },
      { label: { zh: '论文附录 · 整理衣物', en: 'Paper appendix · Laundry folding' }, url: 'https://arxiv.org/html/2410.24164v1#A1.SS5.p19' },
    ],
  },
] satisfies Pair[];
