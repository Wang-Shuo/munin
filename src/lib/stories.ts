import YAML from 'yaml';
import cover from '../data/cover.yaml?raw';
import source from '../data/stories.yaml?raw';
import type { Lang, Text } from '../i18n';
import { getData } from './data';
import { comparisonFor } from './comparisons';
import { dossierSlugOf, recordPath } from './milestones';
import { sourceKind } from './source-labels';
import { compareEffort } from './chart-readings';
import { dayOf } from './dates';

type Afterword = { heading: Text; body: Text; label: Text } & (
  { event: number; match: string } | { chart: 'computer' }
);

interface Story {
  slug: string;
  seoTitle?: Text;
  seoDescription?: Text;
  question: Text;
  intro: Text;
  aside?: { label: Text; text: Text };
  afterword: Afterword;
  parts: { id: number; publisher: string; source?: number; label?: Text; heading: Text; body: Text }[];
  ending: {
    heading: Text;
    body: Text;
    links?: { event: number; source?: number; comparison?: boolean; label: Text }[];
  };
}

const stories: Story[] = YAML.parse(source);
export const coverSlug: string = YAML.parse(cover).story;
if (new Set(stories.map(s => s.slug)).size !== stories.length || !stories.some(s => s.slug === coverSlug)) {
  throw new Error('Check story slugs and cover.yaml');
}
// 摘出导语的第一句。引号里还有下一句时，读到引号合上为止。
export function leadSentence(text: string, lang: Lang) {
  const count = (s: string, marks: RegExp) => s.match(marks)?.length ?? 0;
  let lead = '';
  for (const part of text.split(lang === 'zh' ? /(?<=[。？]」?)(?!」)/ : /(?<=[.?]”?)(?=\s)/)) {
    lead += part;
    if (count(lead, /[「“]/g) === count(lead, /[」”]/g)) break;
  }
  return lead;
}
export const storyPaths = () => stories.map(({ slug }) => ({ params: { slug } }));

// 选定一份材料，保留原始事件日或榜单快照日。后续不随每天的构建日期漂移。
function readAfterword(slug: string, entry: Afterword, last: number, lang: Lang) {
  if (!entry?.heading[lang] || !entry.body[lang] || !entry.label[lang]) {
    throw new Error(`stories.yaml: missing ${lang} afterword for ${slug}`);
  }
  const { eventById, metrics } = getData(lang);
  const copy = { heading: entry.heading[lang], label: entry.label[lang], body: entry.body[lang] };
  if ('event' in entry) {
    const event = eventById.get(entry.event);
    const urls = event?.sources.filter(url => url.includes(entry.match));
    if (!event?.threads.includes(slug) || event.day <= last || event.verify || urls?.length !== 1) {
      throw new Error(`stories.yaml: check afterword for ${slug} #${entry.event}`);
    }
    return { ...copy, date: event.date, url: urls[0], path: recordPath(event.id), chart: false };
  }
  const { asOf, points, model } = metrics.computer;
  const high = points.find(p => p.effort === 'high');
  const max = points.find(p => p.effort === 'max');
  const xhigh = points.find(p => p.effort === 'xhigh');
  if (entry.chart !== 'computer' || dayOf(asOf) <= last || !high || !xhigh || !max ||
    xhigh.complete >= high.complete || xhigh.partial <= high.partial || max.complete <= xhigh.complete) {
    throw new Error('Recheck the OSWorld comparison in stories.yaml');
  }
  const [partial, complete] = compareEffort(high, xhigh, lang);
  const figures = { model, partBefore: partial.base, partAfter: partial.current, before: complete.base,
    after: complete.current, max: max.complete.toFixed(2) + '%' };
  const body = copy.body.replace(/\{(\w+)\}/g, (_, key: string) => {
    if (!Object.hasOwn(figures, key)) throw new Error(`Unknown afterword figure ${key}`);
    return figures[key as keyof typeof figures];
  });
  return { ...copy, body, date: asOf, url: xhigh.source, path: '/data/?computer=xhigh&compare=high#computer', chart: true };
}

export function getStories(lang: Lang) {
  const { eventById, threadBySlug } = getData(lang);
  return stories.map(({ slug, question, intro, aside, parts, ending, afterword, seoTitle, seoDescription }) => {
    const thread = threadBySlug.get(slug);
    const title = question[lang].split('*');
    if (!thread || parts.length !== 3 || title.length !== 3 || !title[1] || !intro[lang]) {
      throw new Error(`stories.yaml: invalid ${lang} story for ${slug}`);
    }
    let last = -1;
    const moments = parts.map(({ id, heading, body, source = 0, publisher, label }) => {
      const event = eventById.get(id);
      if (!event?.threads.includes(slug) || event.day <= last || !event.sources[source] || !heading[lang] || !body[lang] || !publisher || (label && !label[lang])) {
        throw new Error(`stories.yaml: invalid ${lang} entry #${id} in ${slug}`);
      }
      last = event.day;
      const credit = label?.[lang] ?? publisher + ' · ' + sourceKind(event.sources[source], lang);
      const copy = body[lang].split('*');
      if (dossierSlugOf(id) ? copy.length !== 3 || !copy[1].trim() : copy.length !== 1) {
        throw new Error(`stories.yaml: check ${lang} archive link in #${id} (${slug})`);
      }
      return { event, heading: heading[lang], copy, path: recordPath(id), credit, publisher, url: event.sources[source] };
    });
    // 相邻导读之间按档案顺序切片，保留同一天内排在后面的事件。
    const starts = moments.map(({ event }) => thread.events.findIndex(e => e.id === event.id));
    const intervals = starts.map((pos, j) => thread.events.slice(pos + 1, starts[j + 1]));
    const caption = aside ? { label: aside.label[lang], text: aside.text[lang] } : null;
    if (caption && (!caption.label || !caption.text)) throw new Error(`stories.yaml: invalid ${lang} aside for ${slug}`);
    if (!ending?.heading[lang] || !ending.body[lang]) throw new Error(`stories.yaml: invalid ${lang} ending for ${slug}`);
    const links = (ending.links ?? []).map(({ event, source, comparison, label }) => {
      const record = eventById.get(event);
      const external = source !== undefined;
      const url = external ? record?.sources[source] : comparison ? comparisonFor(event, lang)?.path : recordPath(event);
      if (!record || !url || !label[lang] || (external && comparison)) throw new Error(`stories.yaml: invalid ${lang} link to #${event} in ${slug}`);
      return { url, external, label: label[lang] };
    });
    return {
      slug, caption, path: `/stories/${slug}/`, title, intro: intro[lang], moments, intervals, thread,
      seoTitle: seoTitle?.[lang] ?? title.join(''),
      seoDescription: seoDescription?.[lang] ?? intro[lang],
      ending: { heading: ending.heading[lang], body: ending.body[lang], links },
      afterword: readAfterword(slug, afterword, last, lang),
    };
  });
}
