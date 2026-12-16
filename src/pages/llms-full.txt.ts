import type { APIRoute } from 'astro';
import { SITE } from '../config';
import { getData } from '../lib/data';
import { DATASETS, getDatasetView } from '../lib/datasets';
import { milestoneSlugOf } from '../lib/milestones';
import { toIsoDate } from '../lib/schema';

// 面向 AI 检索与深度研究的事件与数据摘要（llms-full.txt），包含六组完整数据表、全部核心里程碑与十三条线索导语。
export const GET: APIRoute = ({ site }) => {
  const base = (site ?? new URL('https://aimunin.com')).href.replace(/\/$/, '');
  const en = getData('en');
  const lastUpdated = toIsoDate(en.LAST_EVENT.date);

  const mdTable = (head: string[], rows: (string | number)[][]) => {
    const esc = (v: string | number) => String(v ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
    return [
      `| ${head.map(esc).join(' | ')} |`,
      `| ${head.map(() => '---').join(' | ')} |`,
      ...rows.map((r) => `| ${r.map(esc).join(' | ')} |`),
    ].join('\n');
  };

  const datasetsSection = DATASETS.map((d) => {
    const v = getDatasetView(d.slug, 'en');
    return `### ${v.heading}

- URL: ${base}/en/data/${d.slug}/
- CSV: ${base}/en/data/${d.slug}.csv
- Selected figure: ${v.stat} (${v.sub})
- ${d.metricKey === 'horizon' ? 'Benchmark updated' : 'Data through'}: ${v.lastUpdated}

${v.tldr.map((x) => `- ${x}`).join('\n')}

${mdTable(v.csvHead, v.csvRows)}`;
  }).join('\n\n');

  const coreEvents = en.events.filter((e) => e.core);
  const milestonesSection = coreEvents
    .map((e) => {
      const slug = milestoneSlugOf(e.id);
      const url = slug ? `${base}/en/events/${slug}/` : `${base}/en/chronicle/#e${e.id}`;
      return `- **${e.date}** — **${e.title}** (${url}): ${e.summary}${e.note ? ` Note: ${e.note}` : ''}${e.verify ? ` Unverified: ${e.verify}` : ''}${e.dateNote ? ` Date note: ${e.dateNote}` : ''} [Sources: ${e.sources.join(', ')}]`;
    })
    .join('\n');

  const threadsSection = en.threads
    .map((th) => `### ${th.title} (${base}/en/threads/${th.slug}/)\n\n${th.dek}\n\n${th.intro.trim()}`)
    .join('\n\n');

  const body = `# ${SITE.nameEn} (${SITE.name}) — Full Sourced AI Reference

> Continuously updated sourced archive of artificial intelligence since ChatGPT launched on November 30, 2022.
> Canonical site: ${base}/en/ | Chinese reference edition: ${base}/ | License: CC BY 4.0 | Last updated: ${lastUpdated}

---

## 1. Six Sourced Quantitative Datasets

${datasetsSection}

---

## 2. Key AI Milestones (${coreEvents.length} of ${en.events.length} total events)

Full machine-readable list of all ${en.events.length} events: ${base}/en/data/events.json

${milestonesSection}

---

## 3. Thematic Story Threads (${en.threads.length})

${threadsSection}
`;

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
