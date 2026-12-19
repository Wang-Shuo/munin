import { localePath, type Lang } from '../i18n';
import { comparisons, comparisonsFor } from './comparisons';
import { getData, videoHref } from './data';
import type { Archive } from './explore';
import { getStories } from './stories';

export function buildExploreArchive(lang: Lang): Archive {
  const { events, threads } = getData(lang);
  const stories = getStories(lang);
  const href = (path: string) => localePath(lang, path);
  return {
    comparisons: Object.fromEntries([...new Set(comparisons.flatMap(c => c.ids))].map(id => [id, comparisonsFor(id, lang)])),
    endingSources: stories.flatMap(s => s.ending.links.filter(l => l.external).map(l => l.url)),
    stories: Object.fromEntries(stories.flatMap((story) => story.moments.map(({ event, url }) => [
      `${story.slug}.${event.id}`, { url: href(`${story.path}#moment-${event.id}`), question: story.title.join(''), source: url },
    ]))),
    titles: { all: lang === 'zh' ? '大事记' : 'Archive', ...Object.fromEntries(threads.map((s) => [s.slug, s.title])) },
    events: events.map(({ id, date, day, title, summary, threads, core, note, verify, dateNote, sources, follows, video, echo }) => ({
      id, date, day, title, summary, threads, core, note, verify, dateNote, sources, follows, echo,
      video: video && { ...video, url: videoHref(video) },
    })),
  };
}
