import { docLang, localePath, type Text } from '../i18n';
import { normSearch, type parseSearchQuery } from '../lib/search-query';

interface Question { title: Text; path: string; index: string }
let loading: Promise<Question[]> | undefined;

export function loadQuestions() {
  return loading ??= fetch('/data/comparisons.json')
    .then(response => {
      if (!response.ok) throw new Error('Comparison index unavailable');
      return response.json() as Promise<Question[]>;
    })
    .catch(() => {
      // 索引单独加载，失败时仍可照常搜索事件。
      loading = undefined;
      return [];
    });
}

export function findQuestions(all: Question[], query: ReturnType<typeof parseSearchQuery>, raw: string) {
  if (!query.needsIndex || query.suggestedId !== null) return [];
  const lang = docLang();
  const broad = /^(原创)?对读$|^comparisons?$/i.test(query.key);
  const key = query.key.replace(/[?？!,，。！]/g, '');
  if (key.length < 2) return [];
  // 容许题目省略标点与少量问句虚词，也支持拆开输入「Qwen 3B 商用」。
  const words = raw.toLowerCase().replace(/请问|如何|怎么|能不能|是否|可以|能否|[吗呢？?，,。！!]/g, ' ')
    .split(/\s+/).map(normSearch).filter(word => (word.length > 1 || /^\d$/.test(word)) && !/^(the|can|how|is|to|do|does|of)$/.test(word));
  return all.filter(({ index }) => broad || index.includes(query.key) ||
    index.replace(/[?？!,，。！]/g, '').includes(key) ||
    (words.length > 0 && words.every(word => index.includes(word))))
    .map(({ title, path }) => ({ title: title[lang], url: localePath(lang, path) }));
}
