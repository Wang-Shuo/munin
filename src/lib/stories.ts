import YAML from 'yaml';
import source from '../data/stories.yaml?raw';
import type { Lang, Text } from '../i18n';
import { getData } from './data';
import { sourceKind } from './source-labels';

interface Story {
  slug: string;
  question: Text;
  intro: Text;
  aside?: { label: Text; text: Text };
  parts: { id: number; publisher: string; source?: number; label?: Text; heading: Text; body: Text }[];
  ending: {
    heading: Text;
    body: Text;
    links?: { event: number; source?: number; label: Text }[];
  };
}

const stories: Story[] = YAML.parse(source);
export const storyPaths = () => stories.slice(1).map(({ slug }) => ({ params: { slug } }));

export function getStories(lang: Lang) {
  const { eventById, threadBySlug } = getData(lang);
  return stories.map(({ slug, question, intro, aside, parts, ending }, i) => {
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
      return { event, heading: heading[lang], body: body[lang], credit, publisher, url: event.sources[source] };
    });
    // 相邻导读之间按档案顺序切片，保留同一天内排在后面的事件。
    const starts = moments.map(({ event }) => thread.events.findIndex(e => e.id === event.id));
    const intervals = starts.map((pos, j) => thread.events.slice(pos + 1, starts[j + 1]));
    const caption = aside ? { label: aside.label[lang], text: aside.text[lang] } : null;
    if (caption && (!caption.label || !caption.text)) throw new Error(`stories.yaml: invalid ${lang} aside for ${slug}`);
    if (!ending?.heading[lang] || !ending.body[lang]) throw new Error(`stories.yaml: invalid ${lang} ending for ${slug}`);
    const links = (ending.links ?? []).map(({ event, source, label }) => {
      const record = eventById.get(event);
      const external = source !== undefined;
      const url = external ? record?.sources[source] : `/chronicle/#e${event}`;
      if (!record || !url || !label[lang]) throw new Error(`stories.yaml: invalid ${lang} link to #${event} in ${slug}`);
      return { url, external, label: label[lang] };
    });
    return {
      slug, caption, path: i ? `/stories/${slug}/` : '/', title, intro: intro[lang], moments, intervals, thread,
      ending: { heading: ending.heading[lang], body: ending.body[lang], links },
    };
  });
}
