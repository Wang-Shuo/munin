// 构建时读取 src/data/*.yaml，并派生出页面需要的字段（纪元天数、年轮分期、线索索引等）。
// 英文版把 src/data/en/*.yaml 的译文合并上去；两种语言各算一份，由 getData(lang) 取用。
import YAML from 'yaml';
import eventsYaml from '../data/events.yaml?raw';
import threadsYaml from '../data/threads.yaml?raw';
import predictionsYaml from '../data/predictions.yaml?raw';
import metricsYaml from '../data/metrics.yaml?raw';
import erasYaml from '../data/eras.yaml?raw';
import eventsEnYaml from '../data/en/events.yaml?raw';
import threadsEnYaml from '../data/en/threads.yaml?raw';
import predictionsEnYaml from '../data/en/predictions.yaml?raw';
import metricsEnYaml from '../data/en/metrics.yaml?raw';
import erasEnYaml from '../data/en/eras.yaml?raw';
import { type Lang, yearName } from '../i18n';
import { dayOf, isoOfDay, parseDate, todayDay } from './dates';

const load = <T>(raw: string): T => YAML.parse(raw) as T;

export interface RawEvent {
  id: number;
  date: string;
  title: string;
  summary: string;
  category: string;
  core?: boolean;
  threads?: string[];
  note?: string;
  /** 日期考据（如“官方文章发布于 11-29”），小字显示 */
  dateNote?: string;
  verify?: string;
  video?: { title: string; url: string; t?: number; label?: string };
  sources: string[];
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
  role: '出现' | '突破' | '普及';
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
  chart?: 'price' | 'users' | 'capital';
}

export interface ThreadWithEvents extends Thread {
  no: string;
  events: ChronicleEvent[];
}

export interface Prediction {
  /** 页面锚点：p-日期-当日序号 */
  id: string;
  date: string;
  who: string;
  /** 说话人在 predictions.yaml 里的原文写法，不随语言变（用来对应照片等） */
  speaker: string;
  quote: string;
  zh?: string;
  context?: string;
  verdict: '说中' | '部分说中' | '说错' | '未到期' | '无法检验';
  reason: string;
  /** 理由里引用的事件编号：页面上链到大事记的那一条 */
  evidence?: number[];
  /** 不是对世界的预测，不计分：pledge 说话人对自己公司行为的承诺；rhetorical 反问 */
  kind?: 'pledge' | 'rhetorical';
  /** 未到期的预测：到期时怎么判 */
  test?: string;
  source: string;
  sourceLabel: string;
  window?: {
    claim: string;
    from?: string;
    to?: string;
    met?: string;
    approx?: boolean;
    open?: boolean;
    /** 中途的检查点；verdict 是这一段的判定（比如“明年”那一半已经过期） */
    checkpoint?: { date: string; label: string; verdict?: '说中' | '说错' };
  };
}

export interface Metrics {
  wau: { title: string; unit: string; note: string; points: { month: string; value: number; source: string }[] };
  prices: {
    title: string;
    unit: string;
    note: string;
    /** source 是网址；sourceNote 是这条来源的补充说明（哪一档价格、存档等） */
    points: { date: string; model: string; input: number; output: number; source: string; sourceNote?: string; vendor: string }[];
  };
  valuations: {
    title: string;
    unit: string;
    note: string;
    points: { date: string; company: string; value: number; pending?: boolean; reported?: boolean; secondary?: boolean; currency?: string; source: string; sourceNote?: string }[];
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
}
interface ErasEn {
  years: { no: number; title: string; desc: string }[];
  capabilities: { key: string; verb: string; desc: string; milestones: { id: number; label: string }[] }[];
}
interface PredictionEn {
  date: string;
  who: string;
  quote?: string;
  context?: string;
  reason: string;
  sourceLabel: string;
  test?: string;
  window?: { claim: string; checkpoint?: { label: string } };
}
interface MetricsEn {
  wau: { title: string; unit: string; note: string };
  prices: { title: string; unit: string; note: string; sourceNotes?: Record<string, string> };
  valuations: { title: string; unit: string; note: string; companies: Record<string, string>; sourceNotes?: Record<string, string> };
}

const en = {
  events: new Map(load<EventEn[]>(eventsEnYaml).map((e) => [e.id, e])),
  threads: new Map(load<Thread[]>(threadsEnYaml).map((t) => [t.slug, t])),
  eras: load<ErasEn>(erasEnYaml),
  predictions: load<PredictionEn[]>(predictionsEnYaml),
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
  };
}

function translatePrediction(p: Omit<Prediction, 'id' | 'speaker'>, i: number): Omit<Prediction, 'id' | 'speaker'> {
  const t = en.predictions[i];
  if (!t || t.date !== String(p.date)) return p;
  return {
    ...p,
    who: t.who,
    // 原话是英文的直接用原话；原话是中文的用译文
    zh: t.quote,
    context: t.context ?? p.context,
    reason: t.reason,
    test: t.test ?? p.test,
    sourceLabel: t.sourceLabel,
    window: p.window && {
      ...p.window,
      claim: t.window?.claim ?? p.window.claim,
      checkpoint: p.window.checkpoint && { ...p.window.checkpoint, label: t.window?.checkpoint?.label ?? p.window.checkpoint.label },
    },
  };
}

function translateMetrics(m: Metrics): Metrics {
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
  };
}

const rawThreads = load<Thread[]>(threadsYaml);
const rawPredictions = load<Omit<Prediction, 'id' | 'speaker'>[]>(predictionsYaml);
const rawMetrics = load<Metrics>(metricsYaml);

function build(lang: Lang) {
  const eras = makeEras(Math.max(BUILD_DAY, lastDataDay), lang);

  const events: ChronicleEvent[] = rawEvents
    .map((raw) => {
      const e = lang === 'en' ? translateEvent(raw) : raw;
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
      };
    })
    .sort((a, b) => a.day - b.day || a.id - b.id);

  const eventById = new Map(events.map((e) => [e.id, e]));

  const threads: ThreadWithEvents[] = rawThreads.map((raw, i) => {
    const t = lang === 'en' ? { ...raw, ...en.threads.get(raw.slug) } : raw;
    return {
      ...t,
      no: String(i + 1).padStart(2, '0'),
      events: events.filter((e) => e.threads.includes(t.slug)),
    };
  });
  const threadBySlug = new Map(threads.map((t) => [t.slug, t]));

  const perDate = new Map<string, number>();
  const predictions: Prediction[] = rawPredictions.map((raw, i) => {
    const p = lang === 'en' ? translatePrediction(raw, i) : raw;
    const k = (perDate.get(p.date) ?? 0) + 1;
    perDate.set(p.date, k);
    return { ...p, speaker: raw.who, id: `p-${p.date}-${k}` };
  });

  const metrics = lang === 'en' ? translateMetrics(rawMetrics) : rawMetrics;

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
    predictions,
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
