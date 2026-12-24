import YAML from 'yaml';
import raw from '../data/clarifications.yaml?raw';
import type { Lang, Text } from '../i18n';
import { resolveRefs, type SourceRef } from './source-refs';

interface Question {
  anchor?: string;
  q: Text;
  a: Text;
  refs: SourceRef[];
}

const entries: Record<number, Question[]> = YAML.parse(raw);

export function getClarifications(id: number, lang: Lang) {
  return (entries[id] ?? []).map(({ anchor, q, a, refs }) => {
    if (!q[lang]?.trim() || !a[lang]?.trim() || !refs.length) {
      throw new Error(`clarifications.yaml: incomplete ${lang} question for #${id}`);
    }
    return { anchor, question: q[lang], answer: a[lang], links: resolveRefs(refs, lang, `clarifications.yaml #${id}`) };
  });
}
