import YAML from 'yaml';
import raw from '../data/clarifications.yaml?raw';
import type { Lang, Text } from '../i18n';
import { getData } from './data';
import { sourceLabels } from './source-labels';

interface Question {
  anchor?: string;
  q: Text;
  a: Text;
  refs: (number | { event: number; match: string; at?: string })[];
}

const entries: Record<number, Question[]> = YAML.parse(raw);

// 用事件库中的同一份出处，资料变更造成零匹配或歧义时阻止构建。
export function getClarifications(id: number, lang: Lang) {
  const { eventById } = getData(lang);
  return (entries[id] ?? []).map(({ anchor, q, a, refs }) => {
    if (!q[lang]?.trim() || !a[lang]?.trim() || !refs.length) {
      throw new Error(`clarifications.yaml: incomplete ${lang} question for #${id}`);
    }
    const sources = refs.map(ref => {
      const { event, match, at } = typeof ref === 'number' ? { event: ref, match: '', at: undefined } : ref;
      const matches = eventById.get(event)?.sources.filter(url => url.includes(match));
      if (matches?.length !== 1) throw new Error(`clarifications.yaml: expected one source for #${id} → #${event} "${match}"`);
      // 从已核对的原文直达表格或 PDF 页，正文和文章元数据共用同一链接。
      const url = at ? new URL(at, matches[0]).href : matches[0];
      if (at && new URL(url).origin !== new URL(matches[0]).origin) throw new Error(`clarifications.yaml: invalid location for #${event}`);
      return { event, url };
    });
    const labels = sourceLabels(sources.map(source => source.url), lang);
    const links = sources.map((source, i) => ({ ...source, label: labels[i] }));
    return { anchor, question: q[lang], answer: a[lang], links };
  });
}
