import YAML from 'yaml';
import raw from '../data/perspectives.yaml?raw';
import type { Lang, Text } from '../i18n';
import { resolveRefs, type SourceRef } from './source-refs';

type Part = Text & { refs: SourceRef[] };
interface Entry { why: Text; before: Part; change: Part; now: Part; holds: keyof typeof verdictText }

const { reviewed, entries }: { reviewed: string; entries: Record<number, Entry> } = YAML.parse(raw);
export const perspectivesReviewed = reviewed;

export const verdictText = {
  yes: { zh: '仍然成立', en: 'Still holds' },
  partly: { zh: '部分成立', en: 'Holds in part' },
  open: { zh: '尚无定论', en: 'Not settled' },
};
const headings = {
  before: { zh: '之前', en: 'Before' },
  change: { zh: '改变', en: 'What changed' },
  now: { zh: '回看', en: 'Looking back' },
};

/** 一句话结论，供年度页等列表使用。 */
export const whyItMatters = (id: number, lang: Lang): string | undefined => entries[id]?.why[lang];

export function getPerspective(id: number, lang: Lang) {
  const entry = entries[id];
  if (!entry) return;
  const parts = (['before', 'change', 'now'] as const).map(key => {
    const part = entry[key];
    if (!part?.[lang]?.trim() || !part.refs?.length) throw new Error(`perspectives.yaml: incomplete ${lang} ${key} for #${id}`);
    return { key, heading: headings[key][lang], text: part[lang], links: resolveRefs(part.refs, lang, `perspectives.yaml #${id} ${key}`) };
  });
  if (!entry.why?.[lang]?.trim() || !verdictText[entry.holds]) throw new Error(`perspectives.yaml: check why and holds for #${id}`);
  return { why: entry.why[lang], holds: entry.holds, verdict: verdictText[entry.holds][lang], parts };
}
