import type { APIRoute } from 'astro';
import { SITE } from '../config';
import { getData } from '../lib/data';
import { CHAPTERS, DATASETS, getDatasetView } from '../lib/datasets';
import { ENTITIES, getEntityView } from '../lib/entities';
import { getDossiers, recordPath } from '../lib/milestones';
import { getCalendarYears } from '../lib/years';
import { comparisons } from '../lib/comparisons';
import { shortStudies } from '../lib/research';

// 面向 AI 搜索引擎与研究代理的标准化站点索引（llms.txt 规范），构建时从 YAML 自动派生。
export const GET: APIRoute = ({ site }) => {
  const base = (site ?? new URL('https://aimunin.com')).href.replace(/\/$/, '');
  const en = getData('en');
  const years = getCalendarYears();
  const sourceCount = new Set(en.events.flatMap((e) => e.sources)).size;

  const datasetLines = CHAPTERS.map(chapter => {
    const lines = chapter.anchors.map(anchor => {
      const d = DATASETS.find(item => item.anchor === anchor)!;
      const v = getDatasetView(d.slug, 'en');
      return `- [${v.heading}](${base}/en/data/${d.slug}/): ${v.stat} — ${v.sub} ([CSV](${base}/en/data/${d.slug}.csv) · [中文](${base}/data/${d.slug}/))`;
    });
    return `### ${chapter.en}\n\n${lines.join('\n')}`;
  }).join('\n\n');

  const yearLines = years
    .map((y) => {
      const cnt = en.events.filter((e) => e.year === y).length;
      return `- [${y} in AI](${base}/en/year/${y}/): ${cnt} sourced events (Chinese: ${base}/year/${y}/)`;
    })
    .join('\n');

  const entityLines = ENTITIES.map((ent) => {
    const v = getEntityView(ent.slug, 'en');
    return `- [${v.name}](${base}/en/entities/${ent.slug}/): ${v.events.length} events — ${v.dek}`;
  }).join('\n');

  const threadLines = en.threads
    .map((th) => `- [${th.title}](${base}/en/threads/${th.slug}/): ${th.dek} (${th.events.length} events)`)
    .join('\n');

  const milestones = en.events.filter((e) => e.core);
  const otherDossiers = getDossiers().map(({ id }) => en.eventById.get(id)!).filter((e) => !e.core);
  const recordLines = (events: typeof milestones) => events
    .map((e) => `- [${e.date} — ${e.title}](${base}/en${recordPath(e.id)})`)
    .join('\n');

  const body = `# ${SITE.nameEn} (${SITE.name})

> A continuously updated, sourced bilingual (English & Chinese) AI chronicle and quantitative dataset tracking major artificial intelligence milestones since ChatGPT launched on November 30, 2022.

- Canonical domain: ${base}
- Archive scale: ${en.events.length} events, ${milestones.length} milestones, ${getDossiers().length} event dossiers, ${ENTITIES.length} company/model timelines, ${en.threads.length} story threads, ${DATASETS.length} quantitative datasets, ${sourceCount} event sources
- Latest event date: ${en.LAST_EVENT.date}
- Reuse: Munin's original work is licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Third-party data and media retain their own terms.
- Full machine-readable digest: ${base}/llms-full.txt

## Core Pages

- [English Home](${base}/en/): Sourced AI history front page with search, original studies, stories, data highlights & comparisons
- [Original studies](${base}/en/research/) on coding, costs, reliability, licenses and finance
- [Developer productivity](${base}/en/research/developer-productivity/) with reanalysis code and trial sources
${shortStudies.map(s => `- [${s.title.en}](${base}/en${s.path}): ${s.excerpt.en}`).join('\n')}
- [Revisited](${base}/en/revisited/) follows past claims through later evidence
- [Explore](${base}/en/explore/): Follow an event across different story threads
- [Rings](${base}/en/rings/): Interactive ring timeline, milestones & four overlapping capability lines
- [Chinese Home (中文首页)](${base}/): 中文底本首页
- [Complete AI Timeline](${base}/en/chronicle/): Full searchable, filterable archive of all ${en.events.length} events
- [Companies & Models Directory](${base}/en/entities/): ${ENTITIES.length} dedicated entity timelines
- [AI Data Yearbook](${base}/en/data/): ${DATASETS.length} charts in ${CHAPTERS.length} chapters with sources, methods and downloads
- [Methodology & Citation](${base}/en/about/): Sourcing standards, field definitions & RSS feeds

## Sourced Comparisons

${comparisons.map(c => `- [${c.title.en}](${base}/en${c.path}) · [${c.title.zh}](${base}${c.path})`).join('\n')}

## Quantitative Datasets (Sourced Charts + CSV)

${datasetLines}

## Annual AI Timelines

${yearLines}

## Company & Model Timelines

${entityLines}

## Thematic Story Threads

${threadLines}

## Milestones (${milestones.length})

${recordLines(milestones)}

## Other Event Dossiers (${otherDossiers.length})

${recordLines(otherDossiers)}

## Data & Feeds

- [events.json (EN)](${base}/en/data/events.json) · [events.json (ZH)](${base}/data/events.json)
- [metrics.json (EN)](${base}/en/data/metrics.json) · [metrics.json (ZH)](${base}/data/metrics.json)
- [threads.json (EN)](${base}/en/data/threads.json) · [threads.json (ZH)](${base}/data/threads.json)
- [RSS Feed (EN)](${base}/en/rss.xml) · [RSS Feed (ZH)](${base}/rss.xml)
- [Sitemap](${base}/sitemap.xml)
`;

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
