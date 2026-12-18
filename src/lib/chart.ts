// 图表的尺度与刻度：只用到线性、对数两种，手写即可，不引入 d3。
import type { Lang } from '../i18n';
import type { Metrics } from './data';

export interface Size {
  name: 'wide' | 'narrow';
  w: number;
  h: number;
  m: { t: number; r: number; b: number; l: number };
}

export const SIZES: Size[] = [
  { name: 'wide', w: 760, h: 380, m: { t: 28, r: 132, b: 40, l: 64 } },
  { name: 'narrow', w: 360, h: 320, m: { t: 24, r: 22, b: 40, l: 52 } },
];

export function linear(d0: number, d1: number, r0: number, r1: number) {
  const k = (r1 - r0) / (d1 - d0 || 1);
  return (v: number) => r0 + (v - d0) * k;
}

export function log(d0: number, d1: number, r0: number, r1: number) {
  const l0 = Math.log10(d0);
  const l1 = Math.log10(d1);
  const k = (r1 - r0) / (l1 - l0 || 1);
  return (v: number) => r0 + (Math.log10(v) - l0) * k;
}

export const r1 = (n: number) => Math.round(n * 10) / 10;

export function linePath(pts: [number, number][]) {
  return pts.map(([x, y], i) => `${i ? 'L' : 'M'}${r1(x)} ${r1(y)}`).join('');
}

/** 收录顺序已按日期排列。目录、总览、详情和图内标注共用所选成功率下的前沿纪录。 */
export function horizonRecords<T extends { p50: number; p80: number }>(points: T[], key: 'p50' | 'p80') {
  const records: T[] = [];
  for (const point of points) {
    if (!records.length || point[key] >= records.at(-1)![key]) records.push(point);
  }
  return records;
}

/** 用同一财季对齐上年，缺一期时也不会错拿相邻季度。占比和同比均以百分数返回。 */
export function revenueQuarters(points: Metrics['compute']['points']) {
  const byQuarter = new Map(points.map(p => [p.quarter, p]));
  return [...points].sort((a, b) => a.date.localeCompare(b.date)).map(p => {
    const label = /^FY(\d+) (Q[1-4])$/.exec(p.quarter);
    const prior = label && byQuarter.get(`FY${Number(label[1]) - 1} ${label[2]}`);
    return {
      ...p,
      share: r1(100 * p.datacenter / p.total),
      yoy: prior?.datacenter ? r1(100 * (p.datacenter / prior.datacenter - 1)) : null,
    };
  });
}

export function formatHorizon(minutes: number, lang: Lang) {
  if (minutes < 1) return Math.round(minutes * 60) + (lang === 'zh' ? ' 秒' : 's');
  if (minutes < 60) {
    const amount = minutes < 10 ? Number(minutes.toFixed(1)) : Math.round(minutes);
    return amount + (lang === 'zh' ? ' 分钟' : ' min');
  }
  return Number((minutes / 60).toFixed(1)) + (lang === 'zh' ? ' 小时' : ' hr');
}

/** 以“亿”为单位的中文读法：157（十亿美元）→ 1570 亿；1250 → 1.25 万亿。英文版：157B、1.25T */
export function yiFromBillions(b: number, lang: Lang = 'zh'): string {
  if (lang === 'en') return b >= 1000 ? `${+(b / 1000).toFixed(2)}T` : `${+b.toFixed(2)}B`;
  const yi = b * 10;
  if (yi >= 10000) return `${+(yi / 10000).toFixed(2)} 万亿`;
  return `${+yi.toFixed(1)} 亿`;
}

/** 从 startYear 起生成不超过 maxDay 的新年刻度年份 */
export function yearRange(startYear: number, maxDay: number, dayOfFn: (iso: string) => number): number[] {
  const out: number[] = [];
  for (let y = startYear; ; y++) {
    if (dayOfFn(`${y}-01-01`) > maxDay) break;
    out.push(y);
  }
  return out;
}

/** 线性纵轴的整洁刻度与上界（随数据增长自动扩充，不写死上限） */
export function niceLinearScale(maxVal: number, targetSteps = 3): { domainMax: number; ticks: number[] } {
  const safeMax = Math.max(1, maxVal);
  const raw = safeMax / (targetSteps + 0.2);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / mag;
  const mult = [1, 2, 2.5, 4, 5, 10].find((m) => m >= norm) ?? 10;
  const step = mult * mag;
  const ticks: number[] = [0];
  for (let v = step; v <= safeMax + step * 0.05; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
  const padUnit = step / 8;
  const domainMax = Math.ceil(Math.max(safeMax * 1.08, ticks[ticks.length - 1] + padUnit) / padUnit) * padUnit;
  return { domainMax, ticks };
}

/** 对数纵轴的十倍刻度与上下界 */
export function logDecadeScale(minVal: number, maxVal: number, floorMin = 0.05, ceilMin = 120): { domainMin: number; domainMax: number; ticks: number[] } {
  const domainMin = Math.min(floorMin, minVal * 0.6);
  const domainMax = Math.max(ceilMin, maxVal * 1.12);
  const e0 = Math.ceil(Math.log10(domainMin));
  const e1 = Math.floor(Math.log10(domainMax));
  const ticks: number[] = [];
  for (let e = e0; e <= e1; e++) ticks.push(Number(Math.pow(10, e).toPrecision(1)));
  return { domainMin, domainMax, ticks };
}

/** 这些数字可能是披露的下限或预告。表格、图注和图内读数保留同一限定。 */
export function formatWau(p: Metrics['wau']['points'][number], lang: Lang) {
  const n = p.value;
  const value = lang === 'zh' ? `${n / 100} 亿` : n >= 1000 ? `${n / 1000}B` : `${n}M`;
  if (p.qualifier === 'forecast') return lang === 'zh' ? `预计 ${value}` : `${value} forecast`;
  if (p.qualifier === 'over') return lang === 'zh' ? `超 ${value}` : `Over ${value}`;
  return value;
}

export function priceTier(limit: number, lang: Lang) {
  return lang === 'zh' ? `单次输入 ≤ ${limit / 10000} 万 token` : `≤ ${limit / 1000}K input tokens per request`;
}

export const METR_LIMIT_MINUTES = 16 * 60;

type Valuation = Metrics['valuations']['points'][number];
const BASIS = {
  acquisition: { zh: '收购对价', en: 'Acquisition price' },
  ipo: { zh: 'IPO 发行估值（完全稀释）', en: 'IPO, fully diluted' },
  opening: { zh: '上市开盘市值', en: 'Market cap at open' },
  pre_money: { zh: '投前，洽谈中', en: 'Pre-money, in talks' },
  secondary: { zh: '员工老股转让', en: 'Employee share sale' },
  unspecified: { zh: '报道估值', en: 'Reported valuation' },
  post_money: { zh: '融资投后', en: 'Post-money' },
};

export function valuationBasis(p: Valuation) {
  return p.basis ?? (p.pending ? 'pre_money' : p.secondary ? 'secondary' : p.reported ? 'unspecified' : 'post_money');
}

export function valuationLabel(p: Valuation, lang: Lang) {
  // 来源确认融资已完成，仍可能没有交代投前或投后。旧版的 reported 只表示媒体报道。
  if (p.basis === 'unspecified') return lang === 'zh' ? '融资完成，未说明投前或投后' : 'Closed, pre/post-money unspecified';
  return BASIS[valuationBasis(p)][lang];
}
