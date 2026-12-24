// 外链健康巡检：npm run check:links（手动或按月定时运行，不阻塞日常 build）。
// 可选参数：--concurrency=8  --timeout=12000  --limit=50  --soft（有坏链也返回 0）
import { readFileSync } from 'node:fs';
import YAML from 'yaml';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v = '1'] = a.replace(/^--/, '').split('=');
    return [k, v];
  }),
);
const CONCURRENCY = Math.max(1, Number(args.concurrency ?? 8));
const TIMEOUT_MS = Math.max(2000, Number(args.timeout ?? 12000));
const LIMIT = args.limit ? Number(args.limit) : Infinity;
const SOFT = Boolean(args.soft);

const load = (f) => YAML.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8'));
const events = load('events.yaml');
const metrics = load('metrics.yaml');

/** url -> 引用位置列表 */
const refs = new Map();
const add = (url, where) => {
  if (typeof url !== 'string' || !/^https?:\/\//.test(url)) return;
  if (!refs.has(url)) refs.set(url, []);
  refs.get(url).push(where);
};

const archivedSources = new Set();
for (const e of events) {
  for (const s of e.sources ?? []) add(s, `event #${e.id}`);
  for (const [orig, snap] of Object.entries(e.archives ?? {})) {
    archivedSources.add(orig);
    add(snap, `event #${e.id} archive`);
  }
  if (e.video?.url) add(e.video.url, `event #${e.id} video`);
  if (e.echo?.source) add(e.echo.source, `event #${e.id} echo`);
}
for (const k of Object.keys(metrics)) {
  for (const pt of metrics[k]?.points ?? []) add(pt.source, `metrics.${k} ${pt.date ?? pt.month}`);
}

// 里程碑回看中，档案之外的原文。
for (const [id, p] of Object.entries(load('perspectives.yaml').entries)) {
  for (const k of ['before', 'change', 'now']) for (const ref of p[k].refs) if (ref.url) add(ref.url, `perspective #${id}`);
}

// 新增数据有各自的快照和读入方法。外链巡检可在未构建时独立运行。
for (const p of load('capability-results.json').arc.points) add(p.source, 'ARC ' + p.month);
for (const file of ['lib/photos.ts', 'lib/usage-data.ts', 'lib/capability-data.ts', 'components/UsageChart.astro']) {
  const content = readFileSync(new URL('../src/' + file, import.meta.url), 'utf8');
  for (const m of content.matchAll(/'(https?:\/\/[^']+)'/g)) add(m[1], file);
}

const urls = [...refs.keys()].slice(0, LIMIT);
console.log(`开始巡检 ${urls.length} 个去重外链（并发 ${CONCURRENCY}，超时 ${TIMEOUT_MS}ms）…`);

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (compatible; MuninLinkCheck/1.0; +https://aimunin.com)',
  Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
};

async function probe(url) {
  for (const method of ['HEAD', 'GET']) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, { method, redirect: 'follow', headers: HEADERS, signal: ctrl.signal });
      clearTimeout(timer);
      if (method === 'HEAD' && [403, 405, 501].includes(res.status)) continue;
      // 及时释放 body，避免占满连接池
      res.body?.cancel().catch(() => {});
      return { status: res.status };
    } catch (err) {
      clearTimeout(timer);
      if (method === 'HEAD') continue;
      return { error: err?.name === 'AbortError' ? 'TIMEOUT' : (err?.cause?.code ?? err?.message ?? 'FETCH_ERROR') };
    }
  }
  return { error: 'UNKNOWN' };
}

const ok = [];
const warned = [];
const failed = [];
let idx = 0;

async function worker() {
  while (idx < urls.length) {
    const cur = urls[idx++];
    const r = await probe(cur);
    const where = refs.get(cur).slice(0, 3).join(', ');
    if (r.status && r.status >= 200 && r.status < 400) {
      ok.push(cur);
    } else if (r.status && [401, 403, 429, 999].includes(r.status)) {
      // 媒体站或社交站常见反爬拦截，单列提醒，不直接判死链
      warned.push({ url: cur, status: r.status, where });
    } else {
      failed.push({ url: cur, status: r.status ?? r.error, where });
    }
  }
}

await Promise.all(Array.from({ length: Math.min(CONCURRENCY, urls.length) }, worker));

if (warned.length) {
  console.log(`\n⚠ 被拦截或限流（${warned.length} 个，需人工抽查）：`);
  for (const w of warned) console.log(`  [${w.status}] ${w.url}  (${w.where})`);
}
if (failed.length) {
  console.error(`\n✗ 疑似失效（${failed.length} 个）：`);
  for (const f of failed) console.error(`  [${f.status}] ${f.url}  (${f.where})`);
}
const FRAGILE_HOSTS = new Set(['news.qq.com', 'x.com', 'twitter.com', 'reuters.com', 'techcrunch.com', 'cnbc.com', 'bloomberg.com']);
const unarchivedFragile = [...refs.keys()].filter((u) => {
  try { return FRAGILE_HOSTS.has(new URL(u).hostname.replace(/^www\./, '')) && !archivedSources.has(u); }
  catch { return false; }
});
console.log(`\n完成：正常 ${ok.length}、受限提醒 ${warned.length}、失效 ${failed.length}（共 ${urls.length}）`);
if (unarchivedFragile.length) {
  console.log(`ℹ 易失效/付费墙域名尚无 archives 归档链接：${unarchivedFragile.length} 条（建议在 events.yaml 逐步补录 Wayback 快照）`);
}
if (failed.length && !SOFT) process.exit(1);
