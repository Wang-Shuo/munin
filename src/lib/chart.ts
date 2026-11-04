// 图表的尺度与刻度：只用到线性、对数两种，手写即可，不引入 d3。
import type { Lang } from '../i18n';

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

/** 以“亿”为单位的中文读法：157（十亿美元）→ 1570 亿；1250 → 1.25 万亿。英文版：157B、1.25T */
export function yiFromBillions(b: number, lang: Lang = 'zh'): string {
  if (lang === 'en') return b >= 1000 ? `${+(b / 1000).toFixed(2)}T` : `${+b.toFixed(1)}B`;
  const yi = b * 10;
  if (yi >= 10000) return `${+(yi / 10000).toFixed(2)} 万亿`;
  return `${+yi.toFixed(0)} 亿`;
}

export function usd(v: number): string {
  return v < 1 ? `$${v}` : `$${+v.toFixed(2)}`;
}
