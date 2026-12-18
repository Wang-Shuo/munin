import { type Lang, localePath, type Text } from '../i18n';
import { dotDate } from '../lib/dates';
import { contains, normSearch, type SearchQuery } from '../lib/search-query';

interface Question { title: Text; path: string; index: string }
interface Guide extends Question { slug: string; excerpt?: Text }
interface Phase { id: number; date: string; index: string; title: Text; source: string }
interface Year { year: string; core: number; mentions: { id: number; path: string; date: string; title: Text }[] }
interface Pages { research: Guide[]; years: Year[]; stories: Guide[]; entities: Guide[]; phases: Phase[] }
interface Sample { id?: string; name: string; index: string; date: string; group?: string }
interface Chart { slug: string; anchor: string; title: Text; index: string; samples: Sample[] }
export interface Resources extends Pages { questions: Question[]; charts: Chart[] }
export const emptyResources: Resources = { research: [], years: [], stories: [], entities: [], questions: [], charts: [], phases: [] };
let loading: Promise<Resources> | undefined;

// 三份索引单独降级。某个文件不可用时，事件、其他资料、原文仍能查阅。
export function loadResources() {
  const read = async <T>(path: string, fallback: T): Promise<T> => {
    try {
      const response = await fetch('/data/' + path);
      if (response.ok) return await response.json();
    } catch { /* 保留其他种类的结果 */ }
    return fallback;
  };
  return loading ??= Promise.all([
    read<Question[]>('comparisons.json', []), read<Chart[]>('chart-index.json', []),
    read<Pages>('search-pages.json', emptyResources),
  ]).then(([questions, charts, pages]) => ({ ...pages, questions, charts }));
}

export const labels = {
  research: { zh: '专题', en: 'Study' }, chart: { zh: '数据图表', en: 'Chart' }, comparison: { zh: '原创对读', en: 'Comparison' },
  story: { zh: '故事', en: 'Story' }, entity: { zh: '时间线', en: 'Timeline' },
  phase: { zh: '相关日期', en: 'Related date' },
  year: { zh: '年度档案', en: 'Year' }, mention: { zh: '正文提及', en: 'Mention' },
};
export type ResultKind = keyof typeof labels;
export interface Reading {
  kind: ResultKind; id: string; title: string; url: string; source?: string; excerpt?: string;
}
export function chartDirectory(query: SearchQuery) {
  return /^(图表|图表索引|数据图表|数据目录|年鉴|数据年鉴|ai数据年鉴|charts?|chartindex|allcharts|datasets?|(?:ai)?(?:data)?yearbook)$/.test(query.key);
}

function findQuestions(all: Question[], query: SearchQuery) {
  const broad = /^(原创)?对读$|^comparisons?$/i.test(query.key);
  const key = query.key.replace(/[?？!,，。！]/g, '');
  const words = query.text.toLowerCase().replace(/请问|如何|怎么|能不能|是否|可以|能否|[吗呢？?，,。！!]/g, ' ')
    .split(/\s+/).map(normSearch).filter(word => (word.length > 1 || /^\d$/.test(word)) && !/^(the|can|how|is|to|do|does|of)$/.test(word));
  return all.filter(({ index }) => broad || contains(index, query.key) ||
    (key && contains(index.replace(/[?？!,，。！]/g, ''), key)) || (words.length > 0 && words.every(word => contains(index, word))));
}

// 型号、价格口径、任务成功率可以分开输入。所有样本条件必须落在同一行。
function chartReading(chart: Chart, query: SearchQuery, lang: Lang): Reading | undefined {
  const { anchor, slug, index } = chart;
  const all = chartDirectory(query);
  const term = query.phrase.replace(/(?:图表|charts?)$/, '');
  if (!all && (term.length < 2 || /^[a-z]{2}$/.test(term))) return;
  const params = new URLSearchParams();
  const words = (query.text.replace(/(?:图表|charts?)$/i, '').match(/[a-z0-9]+(?:[-.][a-z0-9]+)*%?|[\p{Script=Han}]+/giu) ?? []).map(normSearch);
  const group = anchor === 'arc' ? term.match(/(80|85|90)%/)?.[1]
    : anchor === 'computer' ? words.find(word => /^(max|xhigh|high|medium|low)$/.test(word)) : undefined;
  if (group) params.set(anchor, group);
  if (anchor === 'price' && /输出|output/.test(term)) params.set('price', 'output');
  if (anchor === 'horizon' && /p50|50%/.test(term)) params.set('horizon', 'p50');
  if (anchor === 'china' && /用户数|users/.test(term) && !/普及率|adoption/.test(term)) params.set('china', 'users');
  // 识别输入里的型号和厂商，即使该型号也恰好出现在图表描述中。
  const samples = chart.samples ?? [];
  const names = words.filter(word => !index.includes(word) || /^(?:r|v|o)\d+$/.test(word) ||
    (word.length > 1 && samples.some(row => row.index.includes(word)) && !/^(high|low|max|xhigh|medium)$/.test(word)));
  if (!all && !index.includes(term) && words.every(word => names.includes(word))) return;
  if (query.date && !words.some(word => index.includes(word) && !names.includes(word))) return;

  const byName = names.length > 0 && (!index.includes(term) || words.length > 1);
  const byRow = !!query.date || byName || !!group;
  let title = chart.title[lang];
  if (!all && byRow) {
    const possible = samples.filter(row => (!query.date || row.date.startsWith(query.date)) &&
      (!group || row.group === group) && (!byName || names.every(word => row.index.includes(word))));
    if (!possible.length) return;
    const exact = possible.filter(row => row.name && term.includes(normSearch(row.name)));
    const longest = Math.max(0, ...exact.map(row => normSearch(row.name).length));
    const best = longest ? exact.filter(row => normSearch(row.name).length === longest) : possible;
    if (best.length === 1) {
      const row = best[0];
      if (anchor === 'usage') params.set('month', row.date);
      else if (row.id) params.set('point', row.id);
      if (row.group) params.set(anchor, row.group);
      if (row.name && !title.includes(row.name)) title += ' · ' + row.name;
      else if (query.date) title += ' · ' + dotDate(row.date);
    }
  }
  if (!all && !index.includes(term) && !byName && (words.length < 2 || words.some(word => word.length < 2))) return;
  const suffix = params.size ? '?' + params.toString() : '';
  return { kind: 'chart', id: 'chart-' + slug, title, url: localePath(lang, '/data/' + slug + '/' + suffix + '#chart') };
}

export function findReadings(resources: Resources, query: SearchQuery, lang: Lang): Reading[] {
  if (query.invalidDate || /^(?:ai|an|is)$/.test(query.phrase)) return [];
  if (query.date.length === 4 && !query.phrase) {
    const found = resources.years?.find(y => y.year === query.date);
    if (!found) return [];
    const { year, core, mentions } = found;
    return [
      { kind: 'year', id: 'year-' + year, url: localePath(lang, '/year/' + year + '/#yr-brief-h'),
        title: lang === 'zh' ? `${year} 年的 ${core} 个里程碑` : `${core} milestones in ${year}` },
      ...mentions.map((m): Reading => ({
        kind: 'mention', id: 'mention-' + m.id, url: localePath(lang, m.path),
        title: `${dotDate(m.date)} · ${m.title[lang]}`,
      })),
    ];
  }
  // 另列阶段而不改写事件原始日期。整年和整月的计数仍只反映发生日期。
  if (query.date.length === 10) {
    return resources.phases.filter(p => p.date === query.date && query.matchesText(p.index)).map(p => ({
      kind: 'phase', id: 'phase-' + p.id + '-' + p.date, title: dotDate(p.date) + ' · ' + p.title[lang] + ' · #' + p.id,
      url: localePath(lang, '/explore/?event=' + p.id), source: p.source,
    }));
  }
  if (!query.needsIndex || query.suggestedId !== null || query.phrase.length < 2) return [];
  if (query.releaseQuery) {
    // 同一产品有过预览、正式开放等不同日期时，一并给出编辑核过口径的发布对读。
    return query.date ? [] : resources.questions.filter(q => q.index.includes(query.phrase + '发布'))
      .map(({ title, path }): Reading => ({
        kind: 'comparison', title: title[lang], url: localePath(lang, path), id: path.split('#')[1],
      }));
  }
  const charts = resources.charts.map(chart => chartReading(chart, query, lang)).filter((r): r is Reading => !!r);
  if (chartDirectory(query) || query.date) return charts;
  const questions = findQuestions(resources.questions, query).map(({ title, path }): Reading => ({
    kind: 'comparison', title: title[lang], url: localePath(lang, path), id: path.split('#')[1],
  }));
  const guides = (kind: 'entity' | 'story' | 'research', items: Guide[]) => items
    .filter(item => query.matchesText(item.index))
    .sort((a, b) => Number(normSearch(b.slug) === query.phrase) - Number(normSearch(a.slug) === query.phrase))
    .map(({ title, path, slug, excerpt }): Reading => ({
      kind, id: kind + '-' + slug, title: title[lang], url: localePath(lang, path), excerpt: excerpt?.[lang],
    }));
  const stories = guides('story', resources.stories);
  return [...stories, ...questions, ...charts, ...guides('entity', resources.entities), ...guides('research', resources.research ?? [])];
}
