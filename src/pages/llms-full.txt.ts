import type { APIRoute } from 'astro';
import { pairs } from '../lib/pairs';
import { SITE } from '../config';
import { getData } from '../lib/data';
import { DATASETS, getDatasetView } from '../lib/datasets';
import { recordPath } from '../lib/milestones';
import { whyItMatters } from '../lib/perspectives';
import { getClarifications } from '../lib/clarifications';
import { comparisonFor, codeComparison, mediaComparison, hourlyUSD, v3, r1 } from '../lib/comparisons';

// 面向 AI 检索与深度研究的事件与数据摘要，收录年鉴的完整数据表、核心里程碑和线索导语。
export const GET: APIRoute = ({ site }) => {
  const base = (site ?? new URL('https://aimunin.com')).href.replace(/\/$/, '');
  const en = getData('en');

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
    const coverage = v.temporalStart === v.temporalEnd
      ? `Snapshot: ${v.temporalStart}`
      : `Coverage: ${v.temporalStart} to ${v.temporalEnd}${v.benchmarkUpdated ? ` (benchmark updated ${v.benchmarkUpdated})` : ''}`;
    return `### ${v.heading}

- URL: ${base}/en/data/${d.slug}/
- 中文: ${base}/data/${d.slug}/
- CSV: ${base}/en/data/${d.slug}.csv
- Selected figure: ${v.stat} (${v.sub})
- ${coverage}
- Method: ${en.metrics[d.metricKey].note}

${v.tldr.map((x) => `- ${x}`).join('\n')}

${mdTable(v.csvHead, v.csvRows)}`;
  }).join('\n\n');

  const coreEvents = en.events.filter((e) => e.core);
  const milestonesSection = coreEvents
    .map((e) => {
      const url = `${base}/en${recordPath(e.id)}`;
      return `- **${e.date}** — **${e.title}** (${url}): ${e.summary}${e.note ? ` Note: ${e.note}` : ''}${e.verify ? ` Unverified: ${e.verify}` : ''}${e.dateNote ? ` Date note: ${e.dateNote}` : ''}${whyItMatters(e.id, 'en') ? ` Why it matters (editorial view): ${whyItMatters(e.id, 'en')}` : ''} [Sources: ${e.sources.join(', ')}]`;
    })
    .join('\n');

  const threadsSection = en.threads
    .map((th) => `### ${th.title} (${base}/en/threads/${th.slug}/)\n\n${th.dek}\n\n${th.intro.trim()}`)
    .join('\n\n');

  // 与读者看到的图、公告和训练费用分项使用同一组日期、计算与出处。
  const media = mediaComparison('en');
  const code = codeComparison('en');
  const costs = getClarifications(102, 'en').find(q => q.anchor === 'training-costs')!;
  function comparison(id: number, text: string, sources: string[]) {
    const { title, path } = comparisonFor(id, 'en')!;
    return `### [${title}](${base}/en${path})\n\n${text}\n\n${sources.join('\n')}`;
  }
  const comparisonNotes = [
    ...pairs.map(p => {
      const refs = p.links.map(link => `- [${link.label.en}](${link.url})`);
      if (p.key === 'token-bill') refs.push(`- [Frozen bilingual summaries](${base}/data/token-study/summaries.json) · [Counts](${base}/data/token-study/per-event.csv) · [Reproduce](${base}/data/token-study/measure.py)`);
      return `### [${p.title.en}](${base}/en${p.path})\n\n${p.summary.en}\n\n${refs.join('\n')}`;
    }),
    comparison(59,
      `Sora had its public demo ${media.demoDays} days before GPT-4o voice. The wider rollout to Plus subscribers in supported regions began ${media.rolloutDays} days earlier for Advanced Voice than for Sora. The July trial was limited to a small group.`,
      media.dates.map(d => `- [${d.date}](${d.urls[0]}) — ${d.description}${d.urls[1] ? ` [Coverage](${d.urls[1]})` : ''}`)),
    comparison(102,
      `Both reports assume $${hourlyUSD} per H800 GPU hour. DeepSeek estimated $${v3.usd.toLocaleString('en-US')} for V3’s official training run and $${r1.usd.toLocaleString('en-US')} for R1 series post-training. The latter excludes the underlying V3 base model, so the two figures cannot establish a ratio of total training costs.`,
      costs.links.map(link => `- [${link.event === 99 ? 'V3 technical report, Table 1' : 'R1 supplement, Table 4'}](${link.url})`)),
    comparison(114,
      `Claude Code went from a limited terminal preview to general availability in ${code.days} days. At launch, developers could review edits in VS Code and JetBrains and run background tasks through GitHub Actions.`,
      [code.preview, code.release].map(e => `- [${e.date} — ${e.title}](${e.sources[0]})`)),
  ].join('\n\n');

  const body = `# ${SITE.nameEn} (${SITE.name}) — Full Sourced AI Reference

> Continuously updated sourced archive of artificial intelligence since ChatGPT launched on November 30, 2022.
> Canonical site: ${base}/en/ | Chinese reference edition: ${base}/ | Latest event date: ${en.LAST_EVENT.date}
> Munin's original work is licensed under CC BY 4.0. Third-party data and media retain their own terms. See ${base}/en/about/#data-h for citation guidance.

---

## 1. AI Data Yearbook (${DATASETS.length} sourced datasets)

${datasetsSection}

---

## 2. Key AI Milestones (${coreEvents.length} of ${en.events.length} total events)

Full machine-readable list of all ${en.events.length} events: ${base}/en/data/events.json

${milestonesSection}

---

## 3. Thematic Story Threads (${en.threads.length})

${threadsSection}

---

## 4. Sourced Comparisons

Munin counts calendar days excluding the start date and calculates input costs from its archived summaries at launch prices. The training estimates use GPU hours and rates from DeepSeek’s reports.

${comparisonNotes}
`;

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
