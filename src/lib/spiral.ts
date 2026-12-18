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
  // 圈的边界按实际周年日计算。365.25 仅用于极坐标，不能代替闰年日历。
  const date = new Date(Date.UTC(2022, 10, 30 + Math.floor(lastDay)));
  const year = date.getUTCFullYear();
  const anniversary = Date.UTC(year, 10, 30);
  return geometryForTurns(Math.max(4, year - 2022 + Number(date.getTime() >= anniversary)));
}

export function geometryForTurns(turns: number): Geo {
  return { turns, gap: (RMAX - R0) / turns };
}

export function polar(g: Geo, day: number, offset = 0) {
  const a = (2 * Math.PI * day) / YEAR;
  const r = R0 + (g.gap * day) / YEAR + offset;
  return { x: r * Math.sin(a), y: -r * Math.cos(a), r, a };
}

const f = (n: number) => (Math.round(n * 10) / 10).toString();

/** 从 from 天到 to 天的螺旋折线（每 step 天一个点，4 天步长在视图坐标下弦高误差 < 0.3，视觉完全平滑） */
export function trackPath(g: Geo, from: number, to: number, step = 4): string {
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
  const scale = Math.max(.63, Math.min(1, g.gap / 49));
  const radius = (item: BeadInput) => (item.core ? rCore : rNormal) * scale;
  const pad = 2.2 * scale;
  // 网格边长至少等于最大碰撞距离。只看相邻九格，成本取决于局部密度。
  const size = 2 * Math.max(rCore, rNormal) * scale + pad;
  const grid = new Map<number, Bead[]>();
  const stride = 2 * Math.ceil((RMAX + 50) / size) + 3;
  const cell = (x: number, y: number) => Math.floor(x / size) * stride + Math.floor(y / size);
  function place(b: Bead) {
    placed.push(b);
    const key = cell(b.x, b.y);
    const group = grid.get(key);
    if (group) group.push(b);
    else grid.set(key, [b]);
  }
  function clearance(x: number, y: number, r: number) {
    const key = cell(x, y);
    let least = Infinity;
    for (let col = -1; col <= 1; col++) {
      for (let row = -1; row <= 1; row++) {
        const near = grid.get(key + col * stride + row);
        if (!near) continue;
        for (const b of near) {
          const d2 = (b.x - x) ** 2 + (b.y - y) ** 2;
          least = Math.min(least, d2 / (b.r + r + pad) ** 2);
        }
      }
    }
    return least;
  }
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const r = radius(it);
    let end = i + 1;
    if (scale < 1 || items[i + lanes.length]?.day === it.day) {
      while (end < items.length && items[end].day === it.day) end++;
    }
    // 圈距收紧后，把同日事件作为一串按实际直径居中分配，保留日期角度与档案顺序。
    // 即使超过原先的七个候选位置，每件事仍有独立圆心，触控时可按日期展开。
    if ((scale < 1 && end - i > 1) || end - i > lanes.length) {
      const radii = items.slice(i, end).map(radius);
      const width = radii.reduce((sum, v) => sum + 2 * v + pad, -pad);
      const fit = Math.min(1, (g.gap - pad) / width);
      let at = -width / 2;
      for (const v of radii) {
        const { x, y } = polar(g, it.day, (at + v) * fit);
        place({ x, y, r: v });
        at += 2 * v + pad;
      }
      i = end - 1;
      continue;
    }
    let best: Bead | undefined;
    let score = -1;
    for (const l of lanes) {
      const { x, y } = polar(g, it.day, l * lane);
      const space = clearance(x, y, r);
      if (space > score) {
        score = space;
        best = { x, y, r };
      }
      if (score >= 1) break;
    }
    // 满位时选遮挡最小的候选点，不能退回到已被占用的轨道中心。
    place(best!);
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
