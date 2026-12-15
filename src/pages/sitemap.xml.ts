import type { APIRoute } from 'astro';
import { SITE } from '../config';
import { getData } from '../lib/data';
import { DATASETS, getDatasetView } from '../lib/datasets';
import { ENTITIES, getEntityView } from '../lib/entities';
import { getMilestoneSlugs, getMilestoneView } from '../lib/milestones';
import { storyPaths } from '../lib/stories';
import { getCalendarYears, getYearView } from '../lib/years';
import { HTML_LANG, LANGS, localePath } from '../i18n';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const toIso = (d: string) => (d.length === 7 ? `${d}-01` : d);
const maxIso = (dates: string[]) => dates.map(toIso).reduce((a, b) => (b > a ? b : a), SITE.epoch);

// 自动列出全部公开页面（排除 /og/、/404/ 与 /embed/），按每页真实内容计算 lastmod，并附中英 + x-default(en) hreflang 互指
export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL('https://aimunin.com');
  const { threads, metrics, LAST_EVENT } = getData('zh');
  const latestEventIso = toIso(LAST_EVENT.date);
  const latestMetricIso = maxIso([
    ...metrics.wau.points.map((p) => p.month),
    ...metrics.prices.points.map((p) => p.date),
    ...metrics.valuations.points.map((p) => p.date),
    ...metrics.compute.points.map((p) => p.date),
    ...metrics.horizon.points.map((p) => p.date),
    ...metrics.context.points.map((p) => p.date),
  ]);

  const entries: { path: string; lastmod: string }[] = [
    { path: '/', lastmod: latestEventIso },
    ...storyPaths().map(({ params }) => ({ path: `/stories/${params.slug}/`, lastmod: latestEventIso })),
    { path: '/explore/', lastmod: latestEventIso },
    { path: '/rings/', lastmod: latestEventIso },
    { path: '/chronicle/', lastmod: latestEventIso },
    ...getCalendarYears().map((y) => ({
      path: `/year/${y}/`,
      lastmod: getYearView(y, 'zh').lastUpdated,
    })),
    { path: '/threads/', lastmod: latestEventIso },
    ...threads.map((t) => ({
      path: `/threads/${t.slug}/`,
      lastmod: maxIso(t.events.map((e) => e.date)),
    })),
    { path: '/entities/', lastmod: latestEventIso },
    ...ENTITIES.map((ent) => ({
      path: `/entities/${ent.slug}/`,
      lastmod: getEntityView(ent.slug, 'zh').lastUpdated,
    })),
    { path: '/data/', lastmod: latestMetricIso },
    ...DATASETS.map((d) => ({
      path: `/data/${d.slug}/`,
      lastmod: getDatasetView(d.slug, 'zh').lastUpdated,
    })),
    ...getMilestoneSlugs().map((m) => ({
      path: `/events/${m.slug}/`,
      lastmod: getMilestoneView(m.slug, 'zh').isoDate,
    })),
    { path: '/about/', lastmod: SITE.aboutUpdated },
  ];

  const urls = entries.flatMap(({ path, lastmod }) => {
    const alts = LANGS.map(
      (l) => `    <xhtml:link rel="alternate" hreflang="${HTML_LANG[l]}" href="${esc(new URL(localePath(l, path), base).href)}" />`,
    ).join('\n');
    const xDefault = `    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(new URL(localePath('en', path), base).href)}" />`;
    return LANGS.map(
      (l) => `  <url>
    <loc>${esc(new URL(localePath(l, path), base).href)}</loc>
    <lastmod>${lastmod}</lastmod>
${alts}
${xDefault}
  </url>`,
    );
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join('\n')}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
