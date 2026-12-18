import { basePath, type Lang } from '../../i18n';
import { getData } from '../data';
import { storyPairs } from './stories';
import { dataPairs } from './data';
import { eventPairs } from './events';
import { threadPairs } from './threads';
import type { Pair } from './types';

// 各题的主线索。阅读顺序在 comparisons.ts 与早期对读一起维护。
const subjects: Record<string, string> = {
  'token-bill': 'price',
  'laundry-score': 'embodied',
  'funding-flows': 'capital',
  'imo-cutoffs': 'science',
  'image-signals': 'rules',
  'qwen-licenses': 'open',
  'two-roles': 'people',
  'two-clocks': 'agents',
  'quarter-vs-year': 'capital',
  'shopping-agent': 'agents',
};
const all: Pair[] = [...storyPairs, ...eventPairs, ...dataPairs, ...threadPairs];
export const pairs = Object.entries(subjects).map(([key, thread]) => {
  const matches = all.filter(item => item.key === key);
  const pair = matches[0];
  if (matches.length !== 1 || !pair.ids.length || !pair.ids.every(id => getData('zh').eventById.has(id))
    || !getData('zh').threadBySlug.has(thread) || pair.sources.length < 2) {
    throw new Error(`Check comparison ${key}`);
  }
  return {
    ...pair, thread, path: pair.page + '#' + key,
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
