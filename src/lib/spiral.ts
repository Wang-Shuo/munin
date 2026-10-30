// 年轮几何：一圈 = 一个“AI 年”（从 11 月 30 日起），第 0 天在内圈 12 点方向，顺时针向外生长。
// 服务端渲染 SVG 与浏览器端动画共用这一份数学。

export const YEAR = 365.25;
/** 第 0 天所在半径（中心留给计数器） */
export const R0 = 150;
/** 最外圈半径；圈数变多时整体收紧，不会溢出画布 */
export const RMAX = 462;

export interface Geo {
  turns: number;
  gap: number;
}

export function makeGeo(lastDay: number): Geo {
  const turns = Math.max(4, Math.ceil((lastDay + 1) / YEAR));
  return { turns, gap: (RMAX - R0) / turns };
}

export function polar(g: Geo, day: number, offset = 0) {
  const a = (2 * Math.PI * day) / YEAR;
  const r = R0 + (g.gap * day) / YEAR + offset;
  return { x: r * Math.sin(a), y: -r * Math.cos(a), r, a };
}

const f = (n: number) => (Math.round(n * 10) / 10).toString();

/** 从 from 天到 to 天的螺旋折线（每 step 天一个点，足够平滑） */
export function trackPath(g: Geo, from: number, to: number, step = 2): string {
  if (to <= from) return '';
  let d = '';
  for (let t = from; ; t += step) {
    const day = Math.min(t, to);
    const p = polar(g, day);
    d += (d ? 'L' : 'M') + f(p.x) + ' ' + f(p.y);
    if (day >= to) break;
  }
  return d;
}

/** 每 step 天的累计弧长，用于把“第几天”换算成描边进度 */
export function trackLengths(g: Geo, to: number, step = 2): number[] {
  const out = [0];
  let prev = polar(g, 0);
  for (let day = step; day <= to + step; day += step) {
    const p = polar(g, day);
    out.push(out[out.length - 1] + Math.hypot(p.x - prev.x, p.y - prev.y));
    prev = p;
  }
  return out;
}

export interface BeadInput {
  day: number;
  core?: boolean;
}

export interface Bead {
  x: number;
  y: number;
  r: number;
}

/** 同一天或相邻几天的事件沿径向错开排成“串”，保持在本圈的带宽之内 */
export function layoutBeads(g: Geo, items: BeadInput[], rCore: number, rNormal: number): Bead[] {
  const lane = Math.min(13, g.gap / 6.2);
  const lanes = [0, 1, -1, 2, -2, 3, -3];
  const placed: Bead[] = [];
  for (const it of items) {
    const r = it.core ? rCore : rNormal;
    let best: Bead | null = null;
    for (const l of lanes) {
      const p = polar(g, it.day, l * lane);
      const clash = placed.some((b) => Math.hypot(b.x - p.x, b.y - p.y) < b.r + r + 2.2);
      if (!clash) {
        best = { x: p.x, y: p.y, r };
        break;
      }
    }
    if (!best) {
      const p = polar(g, it.day, 0);
      best = { x: p.x, y: p.y, r };
    }
    placed.push(best);
  }
  return placed;
}

/** 一个 AI 年里每月 1 日的天数偏移（以 2022-12 至 2023-11 为模板） */
export const MONTH_STARTS = [
  { m: 12, day: 1 },
  { m: 1, day: 32 },
  { m: 2, day: 63 },
  { m: 3, day: 91 },
  { m: 4, day: 122 },
  { m: 5, day: 152 },
  { m: 6, day: 183 },
  { m: 7, day: 213 },
  { m: 8, day: 244 },
  { m: 9, day: 275 },
  { m: 10, day: 305 },
  { m: 11, day: 336 },
];
