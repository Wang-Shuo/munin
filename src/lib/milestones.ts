// 里程碑保留稳定的档案地址。普通事件共用大事记，用事件锚点定位。
import { getData, type ChronicleEvent } from './data';
import { getEntitiesForEvent } from './entities';
import { DATASETS, getDatasetView, type DatasetView } from './datasets';
import { categoryLabel } from '../config';
import { dayName, type Lang } from '../i18n';
import { milestoneSearch } from './milestone-search';

const PINNED_SLUGS: Record<number, string> = {
  1: 'chatgpt-launch',
  7: 'meta-llama-release',
  10: 'gpt-4-release',
  14: 'baidu-ernie-bot-launch',
  49: 'openai-board-crisis-altman-ousted',
  59: 'openai-sora-preview',
  71: 'gpt-4o-launch',
  83: 'eu-ai-act-enters-into-force',
  86: 'openai-o1-preview-launch',
  89: 'nobel-prize-physics-2024-hinton-hopfield',
  90: 'nobel-prize-chemistry-2024-alphafold',
  91: 'claude-computer-use',
  93: 'model-context-protocol-mcp-launch',
  98: 'openai-o3-arc-agi-breakthrough',
  99: 'deepseek-v3-open-source',
  102: 'deepseek-r1-open-source',
  105: 'stargate-project-500b-announced',
  114: 'claude-3-7-sonnet-claude-code',
  120: 'gpt-4o-native-image-generation-ghibli',
  134: 'claude-4-release',
  149: 'gemini-deep-think-imo-gold',
  158: 'gpt-5-launch',
  162: 'anthropic-1-5b-copyright-settlement',
  172: 'nvidia-5-trillion-market-cap',
  176: 'gemini-3-antigravity-launch',
  185: 'zhipu-ai-hong-kong-ipo',
  191: 'spacex-acquires-xai',
  203: 'claude-mythos-preview-glasswing',
  208: 'gpt-5-5-launch',
  213: 'anthropic-series-h-965b-valuation',
  228: 'chatgpt-1-billion-weekly-users',
  237: 'gpt-6-for-everyone-intelligent-ui',
  265: 'us-government-blacklists-anthropic',
  304: 'jensen-huang-steps-down-nvidia-ceo',
  309: 'anthropic-nasdaq-ipo-1-5-trillion',
  311: 'jensen-huang-returns-nvidia-ceo',
  315: 'openai-anthropic-cryptography-joint-statement',
  318: 'anthropic-model-7-automated-rd-delay',
};

function fallbackSlug(id: number, enTitle: string): string {
  const clean = enTitle
    .toLowerCase()
    .replace(/['’“”"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 56);
  return clean ? `${clean}-e${id}` : `event-${id}`;
}

export interface MilestoneEntry {
  id: number;
  slug: string;
}

let slugCache: { list: MilestoneEntry[]; byId: Map<number, string>; bySlug: Map<string, number> } | null = null;

function ensureMilestoneSlugs() {
  if (slugCache) return slugCache;
  const enEvents = getData('en').events;
  const list: MilestoneEntry[] = [];
  const byId = new Map<number, string>();
  const bySlug = new Map<string, number>();
  for (const e of enEvents) {
    if (!e.core) continue;
    let slug = PINNED_SLUGS[e.id] ?? fallbackSlug(e.id, e.title);
    if (bySlug.has(slug)) slug = `${slug}-e${e.id}`;
    list.push({ id: e.id, slug });
    byId.set(e.id, slug);
    bySlug.set(slug, e.id);
  }
  slugCache = { list, byId, bySlug };
  return slugCache;
}

export function getMilestoneSlugs(): MilestoneEntry[] {
  return ensureMilestoneSlugs().list;
}

export function milestoneSlugOf(id: number): string | undefined {
  return ensureMilestoneSlugs().byId.get(id);
}

export function recordPath(id: number): string {
  const slug = milestoneSlugOf(id);
  return slug ? `/events/${slug}/` : `/chronicle/#e${id}`;
}

export interface MilestoneView {
  slug: string;
  event: ChronicleEvent;
  category: string;
  dayLabel: string;
  nearby: ChronicleEvent[];
  entities: { slug: string; shortName: string }[];
  datasets: DatasetView[];
  prevMilestone: { slug: string; title: string; date: string } | null;
  nextMilestone: { slug: string; title: string; date: string } | null;
  seoTitle: string;
  seoDescription: string;
}

export function getMilestoneView(slug: string, lang: Lang): MilestoneView {
  const { list, bySlug } = ensureMilestoneSlugs();
  const id = bySlug.get(slug)!;
  const { events, eventById } = getData(lang);
  const event = eventById.get(id)!;
  const zh = lang === 'zh';
  const category = categoryLabel(event.category, lang);
  const dayLabel = dayName(lang, event.day, true);

  // 同两周窗口（±14 天）的相邻事件，提供真实历史上下文
  const nearby = events
    .filter((e) => e.id !== event.id && Math.abs(e.day - event.day) <= 14)
    .slice(0, 6);

  const entities = getEntitiesForEvent(event.id, lang);
  const datasetSlugs = new Set(
    DATASETS.filter((d) => event.threads.includes(d.threadSlug)).map((d) => d.slug),
  );
  const datasets = [...datasetSlugs].slice(0, 2).map((s) => getDatasetView(s, lang));

  const idx = list.findIndex((m) => m.id === id);
  const prevEntry = idx > 0 ? list[idx - 1] : null;
  const nextEntry = idx < list.length - 1 ? list[idx + 1] : null;
  const prevEv = prevEntry ? eventById.get(prevEntry.id) : null;
  const nextEv = nextEntry ? eventById.get(nextEntry.id) : null;

  const { seoTitle, seoDescription } = milestoneSearch(event, lang);

  return {
    slug,
    event,
    category,
    dayLabel,
    nearby,
    entities,
    datasets,
    prevMilestone: prevEntry && prevEv ? { slug: prevEntry.slug, title: prevEv.title, date: prevEv.date } : null,
    nextMilestone: nextEntry && nextEv ? { slug: nextEntry.slug, title: nextEv.title, date: nextEv.date } : null,
    seoTitle,
    seoDescription,
  };
}
