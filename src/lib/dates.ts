// 日期工具：服务端渲染与浏览器脚本共用。纪元第 0 天 = 2022-11-30。

const DAY_MS = 86_400_000;
const EPOCH_UTC = Date.UTC(2022, 10, 30);

/** 'YYYY-MM-DD' 或 'YYYY-MM'（只知道月份时按当月 1 日计） */
export function parseDate(date: string): { y: number; m: number; d: number; approx: boolean } {
  const [y, m, d] = date.split('-').map(Number);
  return { y, m, d: d || 1, approx: !d };
}

export function dayOf(date: string): number {
  const { y, m, d } = parseDate(date);
  return Math.round((Date.UTC(y, m - 1, d) - EPOCH_UTC) / DAY_MS);
}

/** 访客本地日期对应的纪元天数 */
export function todayDay(now: Date = new Date()): number {
  return Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - EPOCH_UTC) / DAY_MS);
}

export function isoOfDay(day: number): string {
  return new Date(EPOCH_UTC + day * DAY_MS).toISOString().slice(0, 10);
}

/** 2023-03-14 → 2023.03.14；2023-06 → 2023.06 */
export function dotDate(date: string): string {
  return date.replaceAll('-', '.');
}

/**
 * 往年今日：事件距“今天的月日”在往年里差几天（只看至少 300 天前的事件，否则返回 null）。
 * 0 表示正好是往年的今天。
 */
export function anniversaryOffset(date: string, today: Date = new Date()): number | null {
  const { y, m, d, approx } = parseDate(date);
  if (approx) return null;
  const e = Date.UTC(y, m - 1, d);
  const t = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  if (t - e < 300 * DAY_MS) return null;
  let best = Infinity;
  for (const k of [y - 1, y, y + 1]) {
    best = Math.min(best, Math.abs(e - Date.UTC(k, today.getMonth(), today.getDate())) / DAY_MS);
  }
  return Math.round(best);
}

export function fmtNum(n: number): string {
  return n.toLocaleString('en-US');
}
