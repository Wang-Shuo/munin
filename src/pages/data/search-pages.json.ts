import type { APIRoute } from 'astro';
import type { Text } from '../../i18n';
import { studyGuides } from '../../lib/research';
import { revisits } from '../../lib/revisits';
import { getCalendarYears } from '../../lib/years';
import { recordPath } from '../../lib/milestones';
import { getStories } from '../../lib/stories';
import { ENTITIES } from '../../lib/entities';
import { getData } from '../../lib/data';
import { mediaComparison } from '../../lib/comparisons';
import { indexText } from '../../lib/search-query';

const index = (...terms: string[]) => [...new Set(terms.map(indexText))].join('|');

// 日期说明里的独立进展单列，既能按当天查原文，又不计入当天或当年的事件数。
// 已有对读直接复用其中的日期及出处。其余记录以网址片段定位，改稿时校验唯一性。
function phases() {
  const { eventById } = getData('zh');
  function phase(id: number, date: string, sourceKey: string, title: Text) {
    const event = eventById.get(id);
    const sources = event?.sources.filter(url => url.includes(sourceKey));
    if (!event || sources?.length !== 1 || date === event.date || !/^\d{4}-\d\d-\d\d$/.test(date)) {
      throw new Error(`Check related date for #${id}: ${date} (${sourceKey})`);
    }
    const key = index(title.zh, title.en, event.title, getData('en').eventById.get(id)!.title);
    return { id, date, title, source: sources[0], index: key };
  }
  const [, , trial, rollout] = mediaComparison('zh').dates;
  return [
    phase(71, trial.date, trial.urls[0], {
      zh: 'GPT-4o 高级语音开始小范围试用', en: 'GPT-4o Advanced Voice enters limited testing',
    }),
    phase(71, rollout.date, rollout.urls[0], {
      zh: 'GPT-4o 高级语音向部分 Plus 和 Team 用户开放', en: 'GPT-4o Advanced Voice starts rolling out to Plus and Team',
    }),
    phase(284, '2024-09-18', 'moshi-release', { zh: 'Moshi 开源', en: 'Moshi released as open source' }),
    phase(210, '2026-03-24', '/2026-03-24/', { zh: 'Sora 宣布停服计划', en: 'Sora shutdown plan announced' }),
    phase(267, '2026-06-16', '/2026/06/16/', { zh: 'SpaceX 与 Cursor 签署合并协议', en: 'SpaceX and Cursor sign a merger agreement' }),
    phase(267, '2026-08-14', 'spacex-completes', { zh: 'SpaceX 完成对 Cursor 的收购', en: 'SpaceX closes the Cursor acquisition' }),
    phase(236, '2026-10-13', 'introducing-gemini-4-argon', { zh: 'Gemini 4 Argon 面向公众和开发者开放', en: 'Gemini 4 Argon opens to the public and developers' }),
    phase(302, '2026-11-18', 'introducing-gemini-4-neon', { zh: 'Google 发布 Gemini 4 Neon', en: 'Google releases Gemini 4 Neon' }),
    phase(309, '2026-11-18', 'prices-initial', { zh: 'Anthropic IPO 定价', en: 'Anthropic prices its IPO' }),
    phase(309, '2026-11-20', 'ipo-close', { zh: 'Anthropic IPO 完成交割', en: 'Anthropic closes its IPO' }),
    phase(329, '2026-12-09', 'cma-launches-investigation', { zh: '英国 CMA 调查 Meta 是否限制第三方 AI 助手接入 WhatsApp', en: 'UK CMA opens investigation into Meta over WhatsApp access for rival AI agents' }),
    phase(236, '2026-12-15', 'deprecations#gemini-4-models', { zh: 'Gemini 4 Argon 的 API 请求转至 Carbon 并按 Carbon 计费', en: 'Gemini 4 Argon API requests switch to Carbon at Carbon rates' }),
  ];
}

export const GET: APIRoute = () => {
  const english = getStories('en');
  const stories = getStories('zh').map((s, i) => {
    const en = english[i];
    const title = { zh: s.title.join(''), en: en.title.join('') };
    const terms = [s, en].flatMap(story => [story.intro, story.seoTitle, story.seoDescription,
      story.ending.heading, ...story.moments.map(m => m.heading)]);
    if (s.slug === 'price') terms.push('bookstore', '书店账单');
    if (s.slug === 'reasoning') terms.push('球拍题', '球拍和球', 'bat and ball');
    const excerpt = { zh: s.intro.split(/(?<=[。？])/)[0], en: en.intro.split(/(?<=[.?])\s+/)[0] };
    return { slug: s.slug, path: s.path, title, excerpt, index: index(title.zh, title.en, ...terms) };
  });
  const entities = ENTITIES.map(({ slug, zh, en }) => ({
    slug, path: '/entities/' + slug + '/', title: { zh: zh.name, en: en.name },
    index: index(slug, zh.name, en.name, zh.shortName, en.shortName, ...zh.keywords, ...en.keywords),
  }));
  const { events } = getData('zh');
  const englishEvents = getData('en').eventById;
  const years = getCalendarYears().map(year => {
    const core = events.filter(e => e.year === year && e.core).length;
    // 摘要提及其他年份时单列，保留实际发生日，排除数据量等纯数字。
    const mentions = events.filter(e => e.year !== year && e.summary.includes(year + ' 年'))
      .map(e => ({ id: e.id, path: recordPath(e.id), date: e.date, title: { zh: e.title, en: englishEvents.get(e.id)!.title } }));
    return { year: String(year), core, mentions };
  });
  const research = [
    ...studyGuides.map(({ slug, title, path, keywords }) => ({
      slug, title, path, index: index(title.zh, title.en, keywords, '专题', 'studies'),
    })),
    ...revisits.map(({ slug, title }) => ({
      slug: 'case-' + slug, title, path: '/revisited/#' + slug, index: index(title.zh, title.en),
    })),
  ];
  return Response.json({ stories, entities, research, phases: phases(), years });
};
