import YAML from 'yaml';
import raw from '../data/clarifications.yaml?raw';
import type { Lang, Text } from '../i18n';
import { getData } from './data';
import { sourceLabels } from './source-labels';

interface Question {
  q: Text;
  a: Text;
  refs: (number | { event: number; match: string })[];
}

const entries: Record<number, Question[]> = YAML.parse(raw);

// 用事件库中的同一份出处，资料变更造成零匹配或歧义时阻止构建。
export function getClarifications(id: number, lang: Lang) {
  const { eventById } = getData(lang);
  return (entries[id] ?? []).map(({ q, a, refs }) => {
    if (!q[lang]?.trim() || !a[lang]?.trim() || !refs.length) {
      throw new Error(`clarifications.yaml: incomplete ${lang} question for #${id}`);
    }
    const urls = refs.map(ref => {
      const { event, match } = typeof ref === 'number' ? { event: ref, match: '' } : ref;
      const matches = eventById.get(event)?.sources.filter(url => url.includes(match));
      if (matches?.length !== 1) throw new Error(`clarifications.yaml: expected one source for #${id} → #${event} "${match}"`);
      return matches[0];
    });
    const labels = sourceLabels(urls, lang);
    const links = urls.map((url, i) => ({ url, label: labels[i] }));
    return { question: q[lang], answer: a[lang], links };
  });
}
