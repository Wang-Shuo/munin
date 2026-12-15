import YAML from 'yaml';
import source from '../data/stories.yaml?raw';
import type { Lang, Text } from '../i18n';
import { getData } from './data';

interface Story {
  slug: string;
  question: Text;
  intro: Text;
  parts: { id: number; publisher: string; source?: number; heading: Text; body: Text }[];
}

const stories: Story[] = YAML.parse(source);
export const storyPaths = () => stories.slice(1).map(({ slug }) => ({ params: { slug } }));

export function getStories(lang: Lang) {
  const { eventById, threadBySlug } = getData(lang);
  return stories.map(({ slug, question, intro, parts }, i) => {
    const thread = threadBySlug.get(slug);
    const title = question[lang].split('*');
    if (!thread || parts.length !== 3 || title.length !== 3 || !title[1] || !intro[lang]) {
      throw new Error(`stories.yaml: invalid ${lang} story for ${slug}`);
    }
    let last = -1;
    const moments = parts.map(({ id, heading, body, source = 0, publisher }) => {
      const event = eventById.get(id);
      if (!event?.threads.includes(slug) || event.day <= last || !event.sources[source] || !heading[lang] || !body[lang]) {
        throw new Error(`stories.yaml: invalid ${lang} entry #${id} in ${slug}`);
      }
      last = event.day;
      return { event, heading: heading[lang], body: body[lang], publisher, url: event.sources[source] };
    });
    return { slug, path: i ? `/stories/${slug}/` : '/', title, intro: intro[lang], moments, thread };
  });
}
