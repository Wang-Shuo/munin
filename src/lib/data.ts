// 构建时读取 src/data/*.yaml，并派生出页面需要的字段（纪元天数、年轮分期、线索索引等）。
// 英文版把 src/data/en/*.yaml 的译文合并上去；两种语言各算一份，由 getData(lang) 取用。
import YAML from 'yaml';
import { usageMetrics } from './usage-data';
import { capabilityMetrics } from './capability-data';
import eventsYaml from '../data/events.yaml?raw';
import threadsYaml from '../data/threads.yaml?raw';
import metricsYaml from '../data/metrics.yaml?raw';
import erasYaml from '../data/eras.yaml?raw';
import eventsEnYaml from '../data/en/events.yaml?raw';
import threadsEnYaml from '../data/en/threads.yaml?raw';
import metricsEnYaml from '../data/en/metrics.yaml?raw';
import erasEnYaml from '../data/en/eras.yaml?raw';
import { type Lang, yearName } from '../i18n';
import { dayOf, isoOfDay, parseDate, todayDay } from './dates';

const load = <T>(raw: string): T => YAML.parse(raw) as T;

export interface EventEcho {
  date: string;
  who: string;
  quote: string;
  source: string;
}

export interface EventLink {
  id: number;
  date: string;
  title: string;
}

export interface RawEvent {
  id: number;
  date: string;
  title: string;
  summary: string;
  category: string;
  core?: boolean;
  /** 里程碑候补的复核日。不满 90 天的重大事件到期再定 */
  candidate?: string;
  threads?: string[];
  note?: string;
  /** 日期考据（如“官方文章发布于 11-29”），小字显示 */
  dateNote?: string;
  verify?: string;
  video?: { title: string; url: string; t?: number; label?: string };
  /** 当年回响：与本条事件形成对照的一手历史原话，不作主观评判 */
  echo?: EventEcho;
  /** 前序事件编号（用于同一事件链的连续演进与反转），构建时自动反向生成 next */
  follows?: number;
  sources: string[];
  /** 可选：原始来源链接 -> 归档快照链接（如 Wayback Machine / archive.ph），防范长期链接失效 */
  archives?: Record<string, string>;
  /** 可选：显式指定归属的实体 slug，补充或覆写正则匹配 */
  entities?: string[];
  /** 可选：显式排除误匹配的实体 slug（如标题中出现同名普通词） */
  excludeEntities?: string[];
}

export interface ChronicleEvent extends RawEvent {
  day: number;
  approx: boolean;
  year: number;
  month: number;
  dayOfMonth: number;
  /** 所在的 AI 年（年轮的第几圈） */
  era: Era;
  threads: string[];
  /** 另一语种的标题与回响人物，供大事记跨语种检索 */
  altSearch?: string;
  /** 前序事件 */
  prev?: EventLink;
  /** 后续事件（按时间正序） */
  next: EventLink[];
}

/** 一个 AI 年：从第 n-1 个 11 月 30 日到下一个 11 月 29 日 */
export interface Era {
  key: string;
  n: number;
  no: string;
  name: string;
  title: string;
  desc: string;
  start: string;
  /** 最后一天（含）；当前这一年也给出周年前一天 */
  end: string;
  startDay: number;
  endDay: number;
  current: boolean;
}

export interface CapabilityMilestone {
  role: '起点' | '突破' | '后续';
  label: string;
  event: ChronicleEvent;
}

export interface Capability {
  key: string;
  verb: string;
  desc: string;
  milestones: CapabilityMilestone[];
}

export interface Thread {
  slug: string;
  title: string;
  /** 中文标题折行时只在“/”处断开，如“从对话框/到同事”；不写就照常排 */
  titleBreak?: string;
  dek: string;
  intro: string;
  chart?: 'price' | 'users' | 'capital' | 'horizon' | 'context' | 'china';
  /** 专题页真实首次发布日期（YYYY-MM-DD，用于 Article JSON-LD 的 datePublished） */
  published?: string;
  /** 可选：面向搜索引擎的独立 <title>（不改变页面视觉 h1） */
  seoTitle?: string;
  /** 可选：面向搜索引擎的独立 <meta description> */
  seoDescription?: string;
}

export interface ThreadWithEvents extends Thread {
  no: string;
  events: ChronicleEvent[];
}

export type Metrics = ArchiveMetrics & ReturnType<typeof usageMetrics> & ReturnType<typeof capabilityMetrics>;

interface ArchiveMetrics {
  wau: { title: string; unit: string; note: string; points: { month: string; value: number; qualifier?: 'over' | 'forecast'; source: string }[] };
  prices: {
    title: string;
    unit: string;
    note: string;
    /** source 是网址；sourceNote 是这条来源的补充说明（哪一档价格、存档等）；series 决定在标价图里连成哪条线 */
    points: { date: string; model: string; input: number; output: number; tierLimit?: number; source: string; sourceNote?: string; vendor: string; series?: 'flagship' | 'opus' | 'haiku' }[];
  };
  valuations: {
    title: string;
    unit: string;
    note: string;
    points: { date: string; company: string; value: number; basis?: 'acquisition' | 'ipo' | 'opening' | 'unspecified'; pending?: boolean; reported?: boolean; secondary?: boolean; currency?: string; source: string; sourceNote?: string }[];
  };
  compute: {
    title: string;
    unit: string;
    note: string;
    points: { quarter: string; date: string; datacenter: number; total: number; source: string; sourceNote?: string }[];
  };
  horizon: {
    asOf: string;
    title: string;
    unit: string;
    note: string;
    points: { date: string; model: string; vendor: string; p50: number; p80: number; sota?: boolean; source: string; sourceNote?: string }[];
  };
  context: {
    title: string;
    unit: string;
    note: string;
    points: { date: string; model: string; vendor: string; tokens: number; series?: 'openai' | 'anthropic'; source: string; sourceNote?: string }[];
  };
}

// ---------- 英文译文：按 id / slug / 顺序对应到中文数据上，缺的字段沿用中文 ----------
interface EventEn {
  id: number;
  title: string;
  summary: string;
  note?: string;
  dateNote?: string;
  verify?: string;
  videoLabel?: string;
  videoTitle?: string;
  echo?: { who?: string; quote: string };
}
interface ErasEn {
  years: { no: number; title: string; desc: string }[];
  capabilities: { key: string; verb: string; desc: string; milestones: { id: number; label: string }[] }[];
}
interface MetricsEn {
  wau: { title: string; unit: string; note: string };
  prices: { title: string; unit: string; note: string; sourceNotes?: Record<string, string> };
  valuations: { title: string; unit: string; note: string; companies: Record<string, string>; sourceNotes?: Record<string, string> };
  compute: { title: string; unit: string; note: string; sourceNotes?: Record<string, string> };
  horizon: { title: string; unit: string; note: string; sourceNotes?: Record<string, string> };
  context: { title: string; unit: string; note: string; sourceNotes?: Record<string, string> };
}

const en = {
  events: new Map(load<EventEn[]>(eventsEnYaml).map((e) => [e.id, e])),
  threads: new Map(load<Thread[]>(threadsEnYaml).map((t) => [t.slug, t])),
  eras: load<ErasEn>(erasEnYaml),
  metrics: load<MetricsEn>(metricsEnYaml),
};

// ---------- 年轮分期 ----------
const anniversary = (k: number) => `${2022 + k}-11-30`;
const eraDefs = load<{ years: { no: number; title: string; desc: string }[]; capabilities: { key: string; verb: string; desc: string; milestones: { role: CapabilityMilestone['role']; id: number; label: string }[] }[] }>(erasYaml);

/** 构建当天；浏览器端会用访客的日期重新计算 */
export const BUILD_DAY = todayDay();

/** 文案里说“四年”时的那个数：ChatGPT 之后实际过了几年，四舍五入（不按圈数，第五圈刚开始时仍是四年） */
export const YEARS_SINCE = Math.max(1, Math.round(BUILD_DAY / 365.25));

function makeEras(lastDay: number, lang: Lang): Era[] {
  const out: Era[] = [];
  for (let n = 1; dayOf(anniversary(n - 1)) <= lastDay; n++) {
    const def = (lang === 'en' ? en.eras.years : eraDefs.years).find((y) => y.no === n);
    const startDay = dayOf(anniversary(n - 1));
    const endDay = dayOf(anniversary(n)) - 1;
    out.push({
      key: String(n),
      n,
      no: String(n).padStart(2, '0'),
      name: yearName(lang, n),
      title: def?.title ?? yearName(lang, n),
      desc: def?.desc ?? (lang === 'en' ? 'This ring has only just begun.' : '这一圈刚刚开始。'),
      start: anniversary(n - 1),
      end: isoOfDay(endDay),
      startDay,
      endDay,
      current: BUILD_DAY >= startDay && BUILD_DAY <= endDay,
    });
  }
  return out;
}

export function eraOfDay(day: number, list: Era[]): Era {
  return list.find((e) => day >= e.startDay && day <= e.endDay) ?? list[list.length - 1];
}

const rawEvents = load<RawEvent[]>(eventsYaml);
const lastDataDay = Math.max(...rawEvents.map((e) => dayOf(e.date)));

function translateEvent(e: RawEvent): RawEvent {
  const t = en.events.get(e.id);
  if (!t) return e;
  return {
    ...e,
    title: t.title,
    summary: t.summary,
    note: t.note ?? e.note,
    dateNote: t.dateNote ?? e.dateNote,
    verify: t.verify ?? e.verify,
    video: e.video && {
      ...e.video,
      title: t.videoTitle ?? e.video.title.replace(/（/g, ' (').replace(/）/g, ')'),
      label: t.videoLabel ?? e.video.label,
    },
    echo: e.echo && {
      ...e.echo,
      who: t.echo?.who ?? e.echo.who,
      quote: t.echo?.quote ?? e.echo.quote,
    },
  };
}

function translateMetrics(m: ArchiveMetrics): ArchiveMetrics {
  const t = en.metrics;
  return {
    wau: { ...m.wau, ...t.wau },
    prices: {
      ...m.prices,
      title: t.prices.title,
      unit: t.prices.unit,
      note: t.prices.note,
      points: m.prices.points.map((p) => ({ ...p, sourceNote: p.sourceNote && (t.prices.sourceNotes?.[p.sourceNote] ?? p.sourceNote) })),
    },
    valuations: {
      ...m.valuations,
      title: t.valuations.title,
      unit: t.valuations.unit,
      note: t.valuations.note,
      points: m.valuations.points.map((p) => ({
        ...p,
        company: t.valuations.companies[p.company] ?? p.company,
        sourceNote: p.sourceNote && (t.valuations.sourceNotes?.[p.sourceNote] ?? p.sourceNote),
      })),
    },
    compute: {
      ...m.compute,
      title: t.compute.title,
      unit: t.compute.unit,
      note: t.compute.note,
      points: m.compute.points.map((p) => ({ ...p, sourceNote: p.sourceNote && (t.compute.sourceNotes?.[p.sourceNote] ?? p.sourceNote) })),
    },
    horizon: {
      ...m.horizon,
      title: t.horizon.title,
      unit: t.horizon.unit,
      note: t.horizon.note,
      points: m.horizon.points.map((p) => ({ ...p, sourceNote: p.sourceNote && (t.horizon.sourceNotes?.[p.sourceNote] ?? p.sourceNote) })),
    },
    context: {
      ...m.context,
      title: t.context.title,
      unit: t.context.unit,
      note: t.context.note,
      points: m.context.points.map((p) => ({ ...p, sourceNote: p.sourceNote && (t.context.sourceNotes?.[p.sourceNote] ?? p.sourceNote) })),
    },
  };
}

const rawThreads = load<Thread[]>(threadsYaml);
const rawMetrics = load<ArchiveMetrics>(metricsYaml);

function build(lang: Lang) {
  const eras = makeEras(Math.max(BUILD_DAY, lastDataDay), lang);

  const events: ChronicleEvent[] = rawEvents
    .map((raw) => {
      const e = lang === 'en' ? translateEvent(raw) : raw;
      const enEv = en.events.get(raw.id);
      const altParts =
        lang === 'en'
          ? [raw.title, raw.echo?.who, raw.echo?.quote]
          : [enEv?.title, enEv?.echo?.who, enEv?.echo?.quote];
      const p = parseDate(e.date);
      return {
        ...e,
        day: dayOf(e.date),
        approx: p.approx,
        year: p.y,
        month: p.m,
        dayOfMonth: p.d,
        era: eraOfDay(dayOf(e.date), eras),
        threads: e.threads ?? [],
        altSearch: altParts.filter(Boolean).join(' ') || undefined,
        next: [],
      };
    })
    .sort((a, b) => a.day - b.day || a.id - b.id);

  const eventById = new Map(events.map((e) => [e.id, e]));
  for (const e of events) {
    if (e.follows !== undefined) {
      const p = eventById.get(e.follows);
      if (!p) throw new Error(`events.yaml：事件 #${e.id} 的 follows 引用了不存在的事件 #${e.follows}`);
      e.prev = { id: p.id, date: p.date, title: p.title };
      p.next.push({ id: e.id, date: e.date, title: e.title });
    }
  }

  const threads: ThreadWithEvents[] = rawThreads.map((raw, i) => {
    const t = lang === 'en' ? { ...raw, ...en.threads.get(raw.slug) } : raw;
    return {
      ...t,
      no: String(i + 1).padStart(2, '0'),
      events: events.filter((e) => e.threads.includes(t.slug)),
    };
  });
  const threadBySlug = new Map(threads.map((t) => [t.slug, t]));

  const metrics: Metrics = {
    ...(lang === 'en' ? translateMetrics(rawMetrics) : rawMetrics),
    ...usageMetrics(lang),
    ...capabilityMetrics(lang),
  };

  const capabilities: Capability[] = eraDefs.capabilities.map((c) => {
    const t = lang === 'en' ? en.eras.capabilities.find((x) => x.key === c.key) : undefined;
    return {
      key: c.key,
      verb: t?.verb ?? c.verb,
      desc: t?.desc ?? c.desc,
      milestones: c.milestones.map((m) => {
        const event = eventById.get(m.id);
        if (!event) throw new Error(`eras.yaml：能力线 ${c.verb} 引用了不存在的事件 #${m.id}`);
        return { role: m.role, label: t?.milestones.find((x) => x.id === m.id)?.label ?? m.label, event };
      }),
    };
  });

  return {
    eras,
    events,
    eventById,
    threads,
    threadBySlug,
    metrics,
    capabilities,
    LAST_EVENT: events[events.length - 1],
    eraEvents: (era: Era) => events.filter((e) => e.era.key === era.key),
  };
}

const cache = new Map<Lang, ReturnType<typeof build>>();

/** 某种语言的全部数据：const { events, threads } = getData(lang) */
export function getData(lang: Lang) {
  if (!cache.has(lang)) cache.set(lang, build(lang));
  return cache.get(lang)!;
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function videoHref(v: NonNullable<RawEvent['video']>): string {
  if (!v.t) return v.url;
  return `${v.url}${v.url.includes('?') ? '&' : '?'}t=${v.t}s`;
}

export function fmtClock(t: number): string {
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = String(t % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}
