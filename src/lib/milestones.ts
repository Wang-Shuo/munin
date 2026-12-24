// 登记过网址的事件有独立档案页，是否仍为里程碑不影响地址。其余事件共用大事记，用锚点定位。
import YAML from 'yaml';
import source from '../data/dossiers.yaml?raw';
import { getData, type ChronicleEvent } from './data';
import { getEntitiesForEvent } from './entities';
import { DATASETS, getDatasetView, type DatasetView } from './datasets';
import { categoryLabel } from '../config';
import { dayName, type Lang } from '../i18n';
import { pointId } from './point-ids';
import { milestoneSearch } from './milestone-search';

const slugs: Record<number, string> = YAML.parse(source);

export interface DossierEntry {
  id: number;
  slug: string;
}

let cache: { list: DossierEntry[]; bySlug: Map<string, number> } | null = null;

// 按事件顺序排列。登记错误的编号或重复网址在构建时报出。
function dossiers() {
  if (cache) return cache;
  const { events, eventById } = getData('zh');
  for (const id of Object.keys(slugs)) if (!eventById.has(Number(id))) throw new Error(`dossiers.yaml：没有事件 #${id}`);
  const missing = events.find(e => e.core && !slugs[e.id]);
  if (missing) throw new Error(`dossiers.yaml：里程碑 #${missing.id} 还没有登记网址`);
  const list = events.filter(e => slugs[e.id]).map(e => ({ id: e.id, slug: slugs[e.id] }));
  const bySlug = new Map(list.map(({ id, slug }) => [slug, id]));
  if (bySlug.size !== list.length) throw new Error('dossiers.yaml：网址重复');
  return cache = { list, bySlug };
}

export const getDossiers = (): DossierEntry[] => dossiers().list;

export const dossierSlugOf = (id: number): string | undefined => slugs[id];

export function recordPath(id: number): string {
  const slug = dossierSlugOf(id);
  return slug ? `/events/${slug}/` : `/chronicle/#e${id}`;
}

export interface MilestoneView {
  slug: string;
  event: ChronicleEvent;
  category: string;
  dayLabel: string;
  nearby: ChronicleEvent[];
  entities: { slug: string; shortName: string }[];
  datasets: { shortLabel: string; path: string; reading?: string; observation: boolean }[];
  prevMilestone: ChronicleEvent | null;
  nextMilestone: ChronicleEvent | null;
  seoTitle: string;
  seoDescription: string;
}

const viewsByLang = new Map<Lang, DatasetView[]>();

// 优先给出从图表指向此事件的原始读数。仅用于解释背景的关联不伪造选中点。
function datasetsFor(event: ChronicleEvent, lang: Lang): MilestoneView['datasets'] {
  let views = viewsByLang.get(lang);
  if (!views) {
    views = DATASETS.map(({ slug }) => getDatasetView(slug, lang));
    viewsByLang.set(lang, views);
  }
  const observations = views.flatMap(ds => {
    const related = ds.relatedEvents.find(r => r.event.id === event.id);
    if (!related) return [];
    const { row, reading } = related;
    const params = new URLSearchParams();
    if (row !== undefined) {
      if (ds.anchor === 'usage') params.set('month', String(ds.csvRows[row][0]));
      else params.set('point', pointId(ds.slug, row));
      if (ds.anchor === 'china') params.set('china', 'users');
      if (ds.anchor === 'horizon') params.set('horizon', 'p80');
      if (ds.anchor === 'arc') params.set('arc', String(ds.csvRows[row][1]));
    }
    const path = `/data/${ds.slug}/${params.size ? '?' + params : ''}#chart`;
    return [{ ds, path, reading, observation: row !== undefined, shortLabel: ds.shortLabel }];
  });
  const related = views.filter(ds => event.threads.includes(ds.threadSlug) && !observations.some(r => r.ds === ds))
    .slice(0, Math.max(0, 2 - observations.length))
    .map(ds => ({ shortLabel: ds.shortLabel, path: `/data/${ds.slug}/`, observation: false }));
  return [...observations.map(({ ds, ...link }) => link), ...related];
}

export function getMilestoneView(slug: string, lang: Lang): MilestoneView {
  const id = dossiers().bySlug.get(slug)!;
  const { events, eventById } = getData(lang);
  const event = eventById.get(id)!;
  const category = categoryLabel(event.category, lang);
  const dayLabel = dayName(lang, event.day, true);

  // 同两周窗口（±14 天）的相邻事件，提供真实历史上下文
  const window = events.filter(e => e.id !== event.id && Math.abs(e.day - event.day) <= 14);
  const closest = [...window].sort((a, b) => Math.abs(a.day - event.day) - Math.abs(b.day - event.day));
  // 前后各保留最近三件，不满六件时再从另一侧补齐。同日也按原时间线排序。
  const earlier = closest.filter(e => e.day < event.day).slice(0, 3);
  const later = closest.filter(e => e.day > event.day).slice(0, 3);
  const selected = [...new Set([...earlier, ...later, ...closest])].slice(0, 6);
  const nearby = window.filter(e => selected.includes(e));
  const entities = getEntitiesForEvent(event.id, lang);
  const datasets = datasetsFor(event, lang);

  // 已降级或候补的档案也从自己的位置翻到前后最近的里程碑。
  const at = events.indexOf(event);
  const prevMilestone = events.slice(0, at).filter(e => e.core).at(-1) ?? null;
  const nextMilestone = events.slice(at + 1).find(e => e.core) ?? null;

  const { seoTitle, seoDescription } = milestoneSearch(event, lang);

  return {
    slug,
    event,
    category,
    dayLabel,
    nearby,
    entities,
    datasets,
    prevMilestone,
    nextMilestone,
    seoTitle,
    seoDescription,
  };
}
