import type { ChronicleEvent } from './data';
import type { Lang } from '../i18n';
import { strands } from './ribbons';

export interface Archive {
  comparisons: Record<number, { path: string; title: string }[]>;
  events: Pick<ChronicleEvent, 'id' | 'title' | 'date' | 'day' | 'core' | 'threads' | 'summary' | 'sources' | 'follows' | 'echo' | 'video' | 'verify' | 'dateNote' | 'note'>[];
  titles: Record<string, string>;
  endingSources: string[];
  stories: Record<string, { url: string; question: string; source: string }>;
}

export const startId = 102;

export function explore(archive: Archive, id: number, requested?: string | null) {
  const { events, titles } = archive;
  const event = events.find((e) => e.id === id);
  if (!event) throw new Error(`Unknown event #${id}`);
  const priority = ['reasoning', 'open', 'china'];
  const order = (slug: string) => priority.includes(slug) ? priority.indexOf(slug) : priority.length;
  const routes = [...event.threads].sort((a, b) => order(a) - order(b));
  // 未分配线索的记录仍可按整部大事记的顺序漫游。
  if (!routes.length) routes.push('all');
  const slug = requested && routes.includes(requested) ? requested : routes[0];
  const itemsFor = (s: string) => s === 'all' ? events : events.filter((e) => e.threads.includes(s));
  const items = itemsFor(slug);
  const index = items.indexOf(event);
  const ribbons = routes.map((s, j) => {
    const group = itemsFor(s);
    const before = event !== group[0];
    const after = event !== group[group.length - 1];
    return {
      slug: s,
      path: strands(event.id, j, before, after, s === slug ? 30 : 15),
      hit: strands(event.id, j, before, after, 1),
    };
  }).sort((a, b) => Number(a.slug === slug) - Number(b.slug === slug));
  return {
    event, slug, title: titles[slug], routes, ribbons, items, index,
    previous: items[index - 1], next: items[index + 1],
    sameDay: event.date.length === 10 ? events.filter((e) => e.date === event.date) : [],
  };
}

export type Reading = ReturnType<typeof explore>;

export function gapText(diff: number, lang: Lang) {
  if (!diff) return lang === 'zh' ? '同一天' : 'Same day';
  const n = Math.abs(diff);
  if (lang === 'zh') return `${n} 天${diff < 0 ? '前' : '后'}`;
  return `${n} day${n === 1 ? '' : 's'} ${diff < 0 ? 'earlier' : 'later'}`;
}

export function titleSize(title: string) {
  const len = Array.from(title).reduce((n, char) => n + (char.charCodeAt(0) > 256 ? 1.65 : 1), 0);
  return len > 37 ? 'long' : len > 21 ? 'medium' : 'short';
}
