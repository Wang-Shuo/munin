// 构建时读取 src/data/*.yaml，并派生出页面需要的字段（纪元天数、年轮分期、线索索引等）。
import YAML from 'yaml';
import eventsYaml from '../data/events.yaml?raw';
import threadsYaml from '../data/threads.yaml?raw';
import predictionsYaml from '../data/predictions.yaml?raw';
import metricsYaml from '../data/metrics.yaml?raw';
import erasYaml from '../data/eras.yaml?raw';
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
  quote: string;
  zh?: string;
  context?: string;
  verdict: '说中' | '部分说中' | '说错' | '尚无定论';
  reason: string;
  source: string;
  sourceLabel: string;
  window?: {
    claim: string;
    from?: string;
    to?: string;
    met?: string;
    approx?: boolean;
    open?: boolean;
    checkpoint?: { date: string; label: string };
  };
}

export interface Metrics {
  wau: { title: string; unit: string; note: string; points: { month: string; value: number; source: string }[] };
  prices: {
    title: string;
    unit: string;
    note: string;
    points: { date: string; model: string; input: number; output: number; source: string; vendor: string }[];
  };
  valuations: {
    title: string;
    unit: string;
    note: string;
    points: { date: string; company: string; value: number; pending?: boolean; reported?: boolean; secondary?: boolean; currency?: string; source: string }[];
  };
}

// ---------- 年轮分期 ----------
const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const anniversary = (k: number) => `${2022 + k}-11-30`;
const eraDefs = load<{ years: { no: number; title: string; desc: string }[]; capabilities: { key: string; verb: string; desc: string; milestones: { role: CapabilityMilestone['role']; id: number; label: string }[] }[] }>(erasYaml);

/** 构建当天；浏览器端会用访客的日期重新计算 */
export const BUILD_DAY = todayDay();

function makeEras(lastDay: number): Era[] {
  const out: Era[] = [];
  for (let n = 1; dayOf(anniversary(n - 1)) <= lastDay; n++) {
    const def = eraDefs.years.find((y) => y.no === n);
    const startDay = dayOf(anniversary(n - 1));
    const endDay = dayOf(anniversary(n)) - 1;
    out.push({
      key: String(n),
      n,
      no: String(n).padStart(2, '0'),
      name: `第${CN[n] ?? n}年`,
      title: def?.title ?? `第${CN[n] ?? n}年`,
      desc: def?.desc ?? '这一圈刚刚开始。',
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
export const eras: Era[] = makeEras(Math.max(BUILD_DAY, lastDataDay));

export const events: ChronicleEvent[] = rawEvents
  .map((e) => {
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

export const eventById = new Map(events.map((e) => [e.id, e]));

const rawThreads = load<Thread[]>(threadsYaml);
export const threads: ThreadWithEvents[] = rawThreads.map((t, i) => ({
  ...t,
  no: String(i + 1).padStart(2, '0'),
  events: events.filter((e) => e.threads.includes(t.slug)),
}));
export const threadBySlug = new Map(threads.map((t) => [t.slug, t]));

const perDate = new Map<string, number>();
export const predictions: Prediction[] = load<Omit<Prediction, 'id'>[]>(predictionsYaml).map((p) => {
  const k = (perDate.get(p.date) ?? 0) + 1;
  perDate.set(p.date, k);
  return { ...p, id: `p-${p.date}-${k}` };
});
export const metrics = load<Metrics>(metricsYaml);

export const LAST_EVENT = events[events.length - 1];

export function eraEvents(era: Era) {
  return events.filter((e) => e.era.key === era.key);
}

export const capabilities: Capability[] = eraDefs.capabilities.map((c) => ({
  key: c.key,
  verb: c.verb,
  desc: c.desc,
  milestones: c.milestones.map((m) => {
    const event = eventById.get(m.id);
    if (!event) throw new Error(`eras.yaml：能力线 ${c.verb} 引用了不存在的事件 #${m.id}`);
    return { role: m.role, label: m.label, event };
  }),
}));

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
