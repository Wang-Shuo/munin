import { getData } from './data';
import { DATASETS } from './datasets';
import { ENTITIES } from './entities';
import { getMilestoneSlugs } from './milestones';
import { shortStudies } from './research';
import { storyPaths } from './stories';
import { getCalendarYears } from './years';

/** 公开的内容页。按需用 localePath 加语言前缀，排除分享卡、嵌入页和 404。 */
export function getPagePaths(): string[] {
  return [
    '/',
    ...storyPaths().map(({ params }) => `/stories/${params.slug}/`),
    '/research/',
    '/research/developer-productivity/',
    ...shortStudies.map((s) => `/research/${s.slug}/`),
    '/revisited/',
    '/explore/',
    '/rings/',
    '/chronicle/',
    ...getCalendarYears().map((y) => `/year/${y}/`),
    '/threads/',
    ...getData('zh').threads.map((t) => `/threads/${t.slug}/`),
    '/entities/',
    ...ENTITIES.map((ent) => `/entities/${ent.slug}/`),
    '/data/',
    ...DATASETS.map((d) => `/data/${d.slug}/`),
    ...getMilestoneSlugs().map((m) => `/events/${m.slug}/`),
    '/about/',
  ];
}
