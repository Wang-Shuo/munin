import YAML from 'yaml';
import sourceYaml from '../data/revisits.yaml?raw';
import { LANGS, type Text } from '../i18n';
import { getData } from './data';
import { recordPath } from './milestones';

const copy = (zh: string, en: string): Text => ({ zh, en });
export const verdicts = {
  supported: copy('后续证据支持', 'Supported'),
  partial: copy('部分得到验证', 'Partly supported'),
  changed: copy('成立条件发生变化', 'Conditions changed'),
  refuted: copy('遭到后续证据反驳', 'Contradicted'),
  pending: copy('仍待验证', 'Still open'),
};
export type VerdictKey = keyof typeof verdicts;

type RawRef =
  | { id: number; match: string; publisher: string; date?: string }
  | { date: string; publisher: string; url: string };

interface RawReview {
  slug: string;
  status: VerdictKey;
  title: Text;
  then: Text;
  now: Text;
  limit: Text;
  start: RawRef;
  later: RawRef[];
}

interface RevisitsFile {
  reviewed: string;
  items: RawReview[];
}

export interface Evidence {
  url: string;
  publisher: string;
  date: string;
  path?: string;
}

export interface Review {
  slug: string;
  status: VerdictKey;
  title: Text;
  then: Text;
  now: Text;
  limit: Text;
  start: Evidence;
  later: Evidence[];
}

// 日期指所核对的节点。一次事件有公告、交割等多个节点时明确指定，避免套用档案主日期。
function resolveRef(ref: RawRef): Evidence {
  if ('url' in ref) return { url: ref.url, publisher: ref.publisher, date: ref.date };
  const event = getData('zh').eventById.get(ref.id);
  const hits = event?.sources.filter(s => s.includes(ref.match));
  if (!event || event.approx || event.verify || hits?.length !== 1) {
    throw new Error(`Recheck #${ref.id} (${ref.match})`);
  }
  return { url: hits[0], publisher: ref.publisher, date: ref.date ?? event.date, path: recordPath(ref.id) };
}

const parsed: RevisitsFile = YAML.parse(sourceYaml);
export const reviewed = parsed.reviewed;

export const revisits: Review[] = parsed.items.map(item => ({
  slug: item.slug,
  status: item.status,
  title: item.title,
  then: item.then,
  now: item.now,
  limit: item.limit,
  start: resolveRef(item.start),
  later: item.later.map(resolveRef),
}));

const ids = new Set<string>();
for (const item of revisits) {
  let last = '';
  if (
    !item.slug || ids.has(item.slug) || !item.later.length ||
    !Object.hasOwn(verdicts, item.status) ||
    LANGS.some(lang => !item.title?.[lang]?.trim() || !item.then?.[lang]?.trim() || !item.now?.[lang]?.trim() || !item.limit?.[lang]?.trim())
  ) {
    throw new Error('Check review ' + item.slug);
  }
  ids.add(item.slug);
  for (const e of [item.start, ...item.later]) {
    if (
      e.date <= last || e.date > reviewed || !e.url.startsWith('https://') ||
      new Date(e.date).toISOString().slice(0, 10) !== e.date
    ) {
      throw new Error('Check chronology ' + item.slug);
    }
    last = e.date;
  }
}

export const reviewYears = [...new Set(revisits.map(r => Number(r.start.date.slice(0, 4))))];
export const reviewsFor = (year: number) => revisits.filter(r => r.start.date.startsWith(year + '-'));
