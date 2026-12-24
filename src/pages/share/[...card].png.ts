import type { APIRoute } from 'astro';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { categoryLabel, SITE } from '../../config';
import { LANGS, localePath, type Lang } from '../../i18n';
import { getData, type ChronicleEvent } from '../../lib/data';
import { CHAPTERS, DATASETS, type DatasetSlug, getDatasetView } from '../../lib/datasets';
import { dotDate } from '../../lib/dates';
import { ENTITIES, getEntityView } from '../../lib/entities';
import { getDossiers } from '../../lib/milestones';
import { getPagePaths } from '../../lib/page-paths';
import { developer, shortStudyBySlug } from '../../lib/research';
import { revisits } from '../../lib/revisits';
import { color } from '../../lib/ribbons';
import { shareChart } from '../../lib/share-chart';
import { shareImageKey } from '../../lib/share-image';
import { headline, text } from '../../lib/share-text';
import { makeGeo, layoutBeads, trackPath } from '../../lib/spiral';
import { coverSlug, getStories } from '../../lib/stories';
import { storyImage } from '../../lib/story-images';
import { getYearView } from '../../lib/years';

export function getStaticPaths() {
  return getPagePaths().flatMap(path => LANGS.map(lang => ({
    params: { card: shareImageKey(localePath(lang, path)) },
    props: { path, lang },
  })));
}

const paper = '#faf9f4';
const ink = '#1d201e';
const gray = '#535851';
const vermilion = '#bf331f';
const mark = readFileSync('public/favicon.svg', 'utf8').replace(/^<svg[^>]+>|<\/svg>/g, '');
const { events, LAST_EVENT } = getData('zh');
const geo = makeGeo(LAST_EVENT.day);
const beads = layoutBeads(geo, events, 8, 4);
const track = trackPath(geo, 0, LAST_EVENT.day);

// 与站内年轮同源。按位置标出当前档案或集合在 AI 历史中的分布。
function rings(selected: ChronicleEvent[], accent: string) {
  const ids = new Set(selected.map(e => e.id));
  const item = selected.length === 1 ? selected[0] : undefined;
  const label = item ? `#${item.id}` : String(ids.size);
  let dots = '';
  let active = '';
  beads.forEach(({ x, y, r }, i) => {
    const at = `cx="${x.toFixed(1)}" cy="${y.toFixed(1)}"`;
    if (ids.has(events[i].id)) {
      if (item) active += `<circle ${at} r="38" stroke="${accent}" stroke-width="4" fill="${paper}"/>`;
      active += `<circle ${at} r="${item ? 24 : r + 3}" fill="${accent}"/>`;
    } else dots += `<circle ${at} r="${r + 1}" fill="#a6ada4"/>`;
  });
  return `<g transform="translate(918 323) scale(.426)">
    <path d="${track}" stroke="#bbc0b6" stroke-width="3" fill="none"/>
    ${dots}${active}
  </g>` + text(label, 918, 340, 56, item ? accent : ink, 94, 'middle');
}

interface Card {
  section: string;
  kicker: string;
  title: string;
  foot: string;
  accent?: string;
  emphasis?: string;
  art?: string;
  chart?: string;
  items?: ChronicleEvent[];
}

function cardFor(path: string, lang: Lang): Card {
  const zh = lang === 'zh';
  const t = (cn: string, en: string) => zh ? cn : en;
  const { events, threads, threadBySlug, eventById } = getData(lang);
  const [, type, slug] = path.split('/');
  const range = (list: ChronicleEvent[]) =>
    [list[0].year, list.at(-1)!.year].filter((y, i, a) => i === 0 || y !== a[0]).join(' — ');
  const counts = (list: ChronicleEvent[]) => {
    const sources = new Set(list.flatMap(e => e.sources)).size;
    return t(`${list.length} 件事  ·  ${sources} 个来源`, `${list.length} events  ·  ${sources} sources`);
  };
  if (!type) {
    return {
      section: t('AI 档案与数据年鉴', 'AI archive & yearbook'),
      kicker: t('2022.11.30 起 · 逐日记录', 'Since Nov 30, 2022'),
      title: t(SITE.tagline, SITE.taglineEn),
      emphasis: t('看见脉络', 'Follow the threads.'),
      foot: t(`${events.length} 件事  ·  ${DATASETS.length} 组数据  ·  每条附出处`, `${events.length} events  ·  ${DATASETS.length} datasets  ·  Sourced`),
      art: storyImage(coverSlug).src,
    };
  }
  if (type === 'stories') {
    const story = getStories(lang).find(s => s.path === path)!;
    return {
      section: t('故事', 'Stories'), kicker: story.thread.title, title: story.title.join(''),
      foot: range(story.moments.map(m => m.event)) + t('  ·  三个时刻', '  ·  Three moments'),
      accent: color(story.slug), emphasis: story.title[1], art: storyImage(story.slug).src,
    };
  }
  if (type === 'research' && slug === developer.slug) {
    return { section: t('原创专题', 'Research'), kicker: 'METR · 2025 — 2026', title: developer.title[lang],
      foot: t('16 名开发者 · 246 项任务', '16 developers · 246 tasks'), art: storyImage('agents').src, accent: color('agents') };
  }
  if (type === 'research' && slug) {
    const study = shortStudyBySlug(slug);
    if (study) {
      const linked = study.eventIds.map(id => eventById.get(id)).filter((e): e is ChronicleEvent => !!e);
      return {
        section: t('原创专题', 'Studies'),
        kicker: `${study.label[lang]}  ·  ${study.dateLabel[lang]}`,
        title: study.title[lang],
        foot: `${study.stat[lang]}  ·  ${t('附一手出处与复算', 'Primary sources & breakdown')}`,
        accent: color(study.threadSlug),
        items: linked.length ? linked : events,
      };
    }
  }
  if (type === 'revisited') {
    return { section: t('年度回看', 'Revisited'), kicker: '2023 — 2026', title: t('后来呢？', 'What happened next?'),
      foot: t(`${revisits.length} 个判断与后续证据`, `${revisits.length} claims and what followed`),
      items: events.filter(e => revisits.some(r => r.start.date === e.date && e.sources.includes(r.start.url))) };
  }
  if (type === 'events') {
    const id = getDossiers().find(s => s.slug === slug)!.id;
    const e = eventById.get(id)!;
    return {
      section: e.core ? t('里程碑档案', 'Milestones') : t('事件档案', 'Event record'), title: e.title, kicker: dotDate(e.date),
      foot: categoryLabel(e.category, lang) + '  ·  ' + t(`${e.sources.length} 个来源`, `${e.sources.length} source${e.sources.length === 1 ? '' : 's'}`),
      items: [e],
    };
  }
  if (type === 'data' && !slug) {
    // 年鉴封面按目录印出各章。每个小圆点代表一张图，沿用该图关联线索的颜色。
    const records = DATASETS.reduce((sum, d) => sum + getData(lang).metrics[d.metricKey].points.length, 0);
    const chart = CHAPTERS.map((chapter, i) => {
      const y = 201 + 84 * i;
      const dots = chapter.anchors.map((anchor, j) => {
        const item = DATASETS.find(d => d.anchor === anchor)!;
        return `<circle cx="${1130 - (chapter.anchors.length - 1 - j) * 26}" cy="${y - 11}" r="8" fill="${color(item.threadSlug)}"/>`;
      }).join('');
      return (i ? `<path d="M626 ${y - 54}H1140" stroke="#c7ccc2"/>` : '') +
        text(String(i + 1).padStart(2, '0'), 626, y, 29, gray, 48) +
        text(chapter[lang], 690, y, 33, ink, 345) + dots;
    }).join('');
    return {
      section: t('数据', 'Data'), title: t('AI 数据年鉴', 'AI Data Yearbook'),
      kicker: t(`${CHAPTERS.length} 章  ·  ${DATASETS.length} 张图`, `${CHAPTERS.length} chapters  ·  ${DATASETS.length} charts`),
      foot: t(`${records} 条记录  ·  逐条可查来源`, `${records} records  ·  Sources for every observation`), chart,
    };
  }
  if (type === 'data' && slug) {
    const view = getDatasetView(slug as DatasetSlug, lang);
    const accent = color(view.threadSlug);
    const chart = shareChart(view.metricKey, lang, accent);
    return {
      section: t('AI 数据年鉴', 'AI Data Yearbook'), title: chart.title, kicker: view.shortLabel,
      foot: chart.source, chart: chart.svg, accent,
    };
  }
  if (type === 'threads' && slug) {
    const th = threadBySlug.get(slug)!;
    return {
      section: t('线索', 'Thread') + '  /  ' + th.no, title: th.title, kicker: range(th.events),
      foot: counts(th.events), items: th.events, accent: color(slug),
    };
  }
  if ((type === 'entities' || type === 'year') && slug) {
    const view = type === 'entities' ? getEntityView(slug, lang) : getYearView(Number(slug), lang);
    return {
      section: t('大事记', 'Timeline'), title: 'name' in view ? view.name : view.heading,
      kicker: type === 'entities' ? range(view.events) : t('年度回顾', 'Year in review'),
      foot: counts(view.events), items: view.events,
    };
  }
  const titles: Record<string, string> = {
    research: t('AI 原创专题', 'Studies in AI'),
    chronicle: t('AI 大事记', 'The AI timeline'),
    explore: t('漫游 AI 历史', 'Explore AI history'),
    rings: t('AI 的年轮', 'The rings of AI'),
    threads: t(`${threads.length} 条 AI 线索`, `${threads.length} threads in AI`),
    entities: t('公司与模型', 'Companies and models'),
    about: t('关于 AI 纪年', 'About Munin'),
  };
  const totals: Record<string, string> = {
    entities: t(`${ENTITIES.length} 组时间线`, `${ENTITIES.length} timelines`),
  };
  if (!titles[type]) throw new Error(`未配置分享图：${path}`);
  return {
    section: t('AI 发展史', 'AI history'), kicker: range(events), title: titles[type],
    foot: totals[type] ?? counts(events), items: events,
  };
}

export const GET: APIRoute<{ path: string; lang: Lang }> = async ({ props: { path, lang }, site }) => {
  const card = cardFor(path, lang);
  const accent = card.accent ?? vermilion;
  const width = card.art ? 515 : card.chart ? 522 : 603;
  const art = card.items ? rings(card.items, accent) : card.chart ?? '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
    <rect width="1200" height="630" fill="${paper}"/>
    <g transform="translate(58 33) scale(1.15)">${mark}</g>
    ${text(SITE.nameEn, 139, 76, 47, ink, 180)}
    ${lang === 'zh' ? text(SITE.name, 302, 74, 23, gray, 130) : ''}
    ${text(card.section, 1140, 74, 28, gray, 670, 'end')}
    <path d="M60 112H1140M60 536H1140" stroke="#c7ccc2" stroke-width="1.5"/>
    <path d="M60 175h50" stroke="${accent}" stroke-width="5"/>
    ${text(card.kicker, 129, 186, 31, accent, width - 70)}
    ${headline(card.title, width, 82, ink, accent, card.emphasis)}
    ${art}
    ${text(card.foot, 60, 591, 26, gray, 846)}
    ${text(site!.host, 1140, 591, 30, vermilion, 205, 'end')}
  </svg>`;
  const image = sharp(Buffer.from(svg));
  if (card.art) {
    const cover = await sharp('public' + card.art).resize(555).modulate({ brightness: 1.025 }).png().toBuffer();
    image.composite([{ input: cover, left: 595, top: 139, blend: 'multiply' }]);
  }
  return new Response(new Uint8Array(await image.png().toBuffer()), { headers: { 'Content-Type': 'image/png' } });
};
