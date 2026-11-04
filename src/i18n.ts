// 语言：中文在根路径，英文在 /en/ 下。页面、组件和浏览器脚本都从网址判断当前语言，
// 界面文案就地写成 { zh, en } 两份；数据的英文译文在 src/data/en/，由 lib/data.ts 合并。

export type Lang = 'zh' | 'en';
export const LANGS: Lang[] = ['zh', 'en'];

/** 一段文案的各语言版本 */
export type Text<T = string> = Record<Lang, T>;

export function langOf(pathname: string): Lang {
  return pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'zh';
}

/** 站内路径加上语言前缀：'/chronicle/' → '/en/chronicle/' */
export function localePath(lang: Lang, path: string): string {
  return lang === 'zh' ? path : `/en${path}`;
}

/** 去掉语言前缀，得到中文版的路径 */
export function basePath(pathname: string): string {
  return pathname.replace(/^\/en(?=\/|$)/, '') || '/';
}

export const HTML_LANG: Text = { zh: 'zh-CN', en: 'en' };

/** 页面与组件里用：const { lang, t, href } = i18n(Astro.url) */
export function i18n(url: URL) {
  const lang = langOf(url.pathname);
  return {
    lang,
    t: <T>(v: Text<T>): T => v[lang],
    href: (path: string) => localePath(lang, path),
  };
}

/** 浏览器脚本里用：按 <html lang> 取文案 */
export function docLang(): Lang {
  return document.documentElement.lang.startsWith('en') ? 'en' : 'zh';
}

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** 月日：11 月 30 日 / Nov 30 */
export function monthDay(lang: Lang, m: number, d: number): string {
  return lang === 'en' ? `${MONTHS_EN[m - 1]} ${d}` : `${m} 月 ${d} 日`;
}

/** 月份的短名：1月 / Jan */
export function monthShort(lang: Lang, m: number): string {
  return lang === 'en' ? MONTHS_EN[m - 1] : `${m}月`;
}

const CN_NUM = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];

/** 中文数字，写到九十九：十一、二十、九十九；更大的数用阿拉伯数字 */
export function cnNumber(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 99) return String(n);
  if (n <= 10) return CN_NUM[n];
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return `${tens === 1 ? '' : CN_NUM[tens]}十${ones ? CN_NUM[ones] : ''}`;
}

/** 第几年：第一年 / Year 1 */
export function yearName(lang: Lang, n: number): string {
  return lang === 'en' ? `Year ${n}` : `第${cnNumber(n)}年`;
}

const EN_NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/** 写在句子里的小数目：四 / four；英文超过十用阿拉伯数字 */
export function countWord(lang: Lang, n: number): string {
  return lang === 'en' ? (EN_NUM[n] ?? String(n)) : cnNumber(n);
}

/** 年鉴的第几卷：第五卷 / Volume 5（一卷就是年轮的一圈） */
export function volumeName(lang: Lang, n: number): string {
  return lang === 'en' ? `Volume ${n}` : `第${cnNumber(n)}卷`;
}

/** 第几天：第 12 天 / Day 12；第 0 天是起点 */
export function dayName(lang: Lang, day: number, zeroAsStart = false): string {
  if (zeroAsStart && day === 0) return lang === 'en' ? 'Day zero' : '起点';
  return lang === 'en' ? `Day ${day}` : `第 ${day} 天`;
}
