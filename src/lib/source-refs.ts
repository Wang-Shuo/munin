import type { Lang, Text } from '../i18n';
import { getData } from './data';
import { sourceLabels } from './source-labels';

/** 事件编号，或某个事件的一份来源（at 指定页码或锚点），或档案之外的原文。 */
export type SourceRef = number | { event: number; match: string; at?: string } | { url: string; label: Text };

export interface SourceLink { event?: number; url: string; label: string }

// 用事件库中的同一份出处，资料变更造成零匹配或歧义时阻止构建。
export function resolveRefs(refs: SourceRef[], lang: Lang, where: string): SourceLink[] {
  const { eventById } = getData(lang);
  const sources = refs.map(ref => {
    if (typeof ref === 'object' && 'url' in ref) {
      if (!/^https:\/\//.test(ref.url) || !ref.label?.[lang]?.trim()) throw new Error(`${where}: external source needs an https url and ${lang} label`);
      return { url: ref.url, label: ref.label[lang] };
    }
    const { event, match, at } = typeof ref === 'number' ? { event: ref, match: '', at: undefined } : ref;
    const matches = eventById.get(event)?.sources.filter(url => url.includes(match));
    if (matches?.length !== 1) throw new Error(`${where}: expected one source for #${event} "${match}"`);
    // 从已核对的原文直达表格或 PDF 页，正文和文章元数据共用同一链接。
    const url = at ? new URL(at, matches[0]).href : matches[0];
    if (at && new URL(url).origin !== new URL(matches[0]).origin) throw new Error(`${where}: invalid location for #${event}`);
    return { event, url };
  });
  const labels = sourceLabels(sources.map(source => source.url), lang);
  return sources.map((source, i) => ({ label: labels[i], ...source }));
}
