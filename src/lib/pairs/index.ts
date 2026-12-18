import { basePath, type Lang } from '../../i18n';
import { getData } from '../data';
import { storyPairs } from './stories';
import { dataPairs } from './data';
import { eventPairs } from './events';
import { threadPairs } from './threads';
import type { Pair } from './types';

// 按目录顺序登记每题的主线索和延伸阅读。题目、地址、出处仍从原记录取。
const subjects = [
  ['token-bill', 'price', 'qwen-licenses'],
  ['laundry-score', 'embodied', 'shopping-agent'],
  ['funding-flows', 'capital', 'quarter-vs-year'],
  ['imo-cutoffs', 'science', 'two-clocks'],
  ['image-signals', 'rules', 'qwen-licenses'],
  ['qwen-licenses', 'open', 'token-bill'],
  ['two-roles', 'people', 'funding-flows'],
  ['two-clocks', 'agents', 'imo-cutoffs'],
  ['quarter-vs-year', 'capital', 'funding-flows'],
  ['shopping-agent', 'agents', 'laundry-score'],
];
const all: Pair[] = [...storyPairs, ...eventPairs, ...dataPairs, ...threadPairs];
export const pairs = subjects.map(([key, thread, related]) => {
  const matches = all.filter(item => item.key === key);
  const pair = matches[0];
  if (matches.length !== 1 || !pair.ids.length || !pair.ids.every(id => getData('zh').eventById.has(id))
    || !getData('zh').threadBySlug.has(thread) || pair.sources.length < 2) {
    throw new Error(`Check comparison ${key}`);
  }
  const next = all.find(item => item.key === related);
  if (!next || next === pair) throw new Error(`Check related comparison for ${key}`);
  return {
    ...pair, thread, path: pair.page + '#' + key,
    related: { title: next.title, path: next.page + '#' + next.key },
    links: [...pair.sources, ...(pair.inlineSources ?? [])],
  };
});
if (all.length !== pairs.length || new Set(all.map(item => item.page)).size !== pairs.length) {
  throw new Error('Each comparison needs a unique page and a directory entry');
}
export type ReadingPair = typeof pairs[number];
export const pairForPage = (url: URL) => pairs.find(item => item.page === basePath(url.pathname));
export const pairByKey = (key: string) => pairs.find(item => item.key === key);
export const citations = (pair?: ReadingPair) => pair?.links.map(link => link.url) ?? [];

export function pairElement(pair: ReadingPair | undefined, pageUrl: string, lang: Lang) {
  if (!pair) return undefined;
  return {
    '@type': 'WebPageElement', '@id': pageUrl + '#' + pair.key,
    name: pair.title[lang], description: pair.summary[lang], citation: citations(pair),
  };
}
