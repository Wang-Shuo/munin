import YAML from 'yaml';
import source from '../data/page-dates.yaml?raw';
import { basePath, langOf } from '../i18n';
import { getData } from './data';

interface RecordDates {
  published?: string;
  revised?: string;
}

export interface PageDates {
  datePublished?: string;
  dateModified?: string;
}

const dates: Record<string, RecordDates> = YAML.parse(source);

function checkedDate(path: string, field: string, value?: string): string | undefined {
  if (value === undefined) return;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
      !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) {
    throw new Error(`${path}：${field} 需为有效的 YYYY-MM-DD`);
  }
  return value;
}

/** 编辑日期与事件日期、数据统计周期相互独立。不确定的日期不输出。 */
export function pageDates(pathname: string): PageDates {
  const localized = pathname.endsWith('/') ? pathname : `${pathname}/`;
  const path = basePath(localized);
  const entry = dates[localized] ?? dates[path];
  const thread = /^\/threads\/([^/]+)\/$/.exec(path);
  const published = thread ? getData(langOf(pathname)).threadBySlug.get(thread[1])?.published : undefined;
  const datePublished = checkedDate(pathname, 'published', entry?.published ?? published);
  const dateModified = checkedDate(pathname, 'revised', entry?.revised);
  if (datePublished && dateModified && dateModified < datePublished) {
    throw new Error(`page-dates.yaml ${pathname}：修订日期早于首次发布`);
  }
  return { datePublished, dateModified };
}

/** 站点地图构建时也检查失效路径和拼写错误，缺少可靠记录的页面允许省略。 */
export function validatePageDates(paths: string[]) {
  const known = new Set(paths);
  for (const [path, entry] of Object.entries(dates)) {
    if (!known.has(path)) throw new Error(`page-dates.yaml：未找到页面 ${path}`);
    if (!entry || typeof entry !== 'object' || Array.isArray(entry) || !Object.keys(entry).length) {
      throw new Error(`page-dates.yaml ${path}：请填写 published 或 revised`);
    }
    for (const key of Object.keys(entry)) {
      if (!['published', 'revised'].includes(key)) throw new Error(`page-dates.yaml ${path}：未知字段 ${key}`);
    }
  }
}
