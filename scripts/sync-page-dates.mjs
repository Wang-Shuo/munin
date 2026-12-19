// 根据数据与内容变更自动同步 src/data/page-dates.yaml 的 revised 日期，保留注释与 published。
// 用法：node scripts/sync-page-dates.mjs [--dry-run] [--date=YYYY-MM-DD] [--since=<git-ref>]
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import YAML from 'yaml';

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v = '1'] = a.replace(/^--/, '').split('=');
    return [k, v];
  }),
);
const DRY_RUN = Boolean(args['dry-run'] || args.check);
const SINCE = args.since || 'HEAD';
const DATE = args.date || new Date().toISOString().slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(DATE)) {
  console.error('无效日期参数 --date：需要 YYYY-MM-DD');
  process.exit(1);
}

const git = (...cmd) => execFileSync('git', cmd, { encoding: 'utf8' }).trim();
const gitShow = (ref, file) => {
  try {
    return execFileSync('git', ['show', `${ref}:${file}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return null;
  }
};

const changedFiles = new Set([
  ...git('diff', '--name-only', SINCE).split('\n'),
  ...git('ls-files', '--others', '--exclude-standard').split('\n'),
].filter(Boolean));

const loadYaml = (file) => YAML.parse(readFileSync(file, 'utf8'));
const events = loadYaml('src/data/events.yaml');
const enEvents = loadYaml('src/data/en/events.yaml');
const studiesData = loadYaml('src/data/studies.yaml');
const storiesData = loadYaml('src/data/stories.yaml');

// 从 src/lib/milestones.ts 与 src/lib/entities.ts 提取稳定的 slug 映射，避免重复维护。
const milestoneSource = readFileSync('src/lib/milestones.ts', 'utf8');
const milestoneById = new Map(
  [...milestoneSource.matchAll(/(\d+):\s*'([a-z0-9-]+)'/g)].map(([, id, slug]) => [Number(id), slug]),
);
const entitiesSource = readFileSync('src/lib/entities.ts', 'utf8');
const entityRules = [...entitiesSource.matchAll(/slug:\s*'([a-z0-9-]+)'[\s\S]*?match:\s*(\/[^\n]+\/[a-z]*)/g)].map(
  ([, slug, reStr]) => {
    const slash = reStr.lastIndexOf('/');
    return { slug, re: new RegExp(reStr.slice(1, slash), reStr.slice(slash + 1)) };
  },
);

const affected = new Set();
const reasons = new Map();
const mark = (route, why) => {
  affected.add(route);
  if (!reasons.has(route)) reasons.set(route, new Set());
  reasons.get(route).add(why);
};

// 1. 事件变更 -> 精确映射受影响的年、线索、里程碑、实体与索引页
if (changedFiles.has('src/data/events.yaml') || changedFiles.has('src/data/en/events.yaml')) {
  const prevZh = new Map((YAML.parse(gitShow(SINCE, 'src/data/events.yaml') || '[]') || []).map((e) => [e.id, e]));
  const prevEn = new Map((YAML.parse(gitShow(SINCE, 'src/data/en/events.yaml') || '[]') || []).map((e) => [e.id, e]));
  const curEn = new Map(enEvents.map((e) => [e.id, e]));
  const touched = [];
  for (const e of events) {
    const beforeZh = prevZh.get(e.id);
    const beforeEn = prevEn.get(e.id);
    const afterEn = curEn.get(e.id);
    if (JSON.stringify(beforeZh) !== JSON.stringify(e) || JSON.stringify(beforeEn) !== JSON.stringify(afterEn)) {
      touched.push({ e, en: afterEn });
    }
  }
  if (touched.length) {
    for (const base of ['/', '/chronicle/', '/rings/', '/explore/']) mark(base, 'events.yaml');
    for (const { e, en } of touched) {
      const year = Number(String(e.date).slice(0, 4));
      if (year >= 2023) mark(`/year/${year}/`, `event #${e.id}`);
      for (const th of e.threads ?? []) mark(`/threads/${th}/`, `event #${e.id}`);
      const ms = milestoneById.get(e.id);
      if (e.core && ms) mark(`/events/${ms}/`, `event #${e.id}`);
      const hay = [e.title, e.summary, en?.title, en?.summary].filter(Boolean).join(' ');
      const explicit = new Set(e.entities ?? []);
      const excluded = new Set(e.excludeEntities ?? []);
      for (const { slug, re } of entityRules) {
        if (!excluded.has(slug) && (explicit.has(slug) || re.test(hay))) mark(`/entities/${slug}/`, `event #${e.id}`);
      }
    }
  }
}

// 2. 数据年鉴变更 -> 映射到对应数据集与总览页
const METRIC_TO_SLUG = {
  wau: 'chatgpt-users',
  prices: 'llm-api-pricing',
  valuations: 'ai-valuations',
  compute: 'nvidia-datacenter-revenue',
  horizon: 'ai-time-horizon',
  context: 'model-context-windows',
};
if (changedFiles.has('src/data/metrics.yaml') || changedFiles.has('src/data/en/metrics.yaml')) {
  const prevM = YAML.parse(gitShow(SINCE, 'src/data/metrics.yaml') || '{}') || {};
  const curM = loadYaml('src/data/metrics.yaml');
  for (const [key, slug] of Object.entries(METRIC_TO_SLUG)) {
    if (JSON.stringify(prevM[key]) !== JSON.stringify(curM[key])) {
      mark('/data/', `metrics.${key}`);
      mark(`/data/${slug}/`, `metrics.${key}`);
    }
  }
}
if (changedFiles.has('src/lib/usage-data.ts')) {
  mark('/data/', 'usage-data.ts');
  mark('/data/chatgpt-usage/', 'usage-data.ts');
  mark('/data/china-generative-ai/', 'usage-data.ts');
}
if (changedFiles.has('src/data/capability-results.json') || changedFiles.has('src/lib/capability-data.ts')) {
  mark('/data/', 'capability-results');
  mark('/data/arc-agi-cost/', 'capability-results');
  mark('/data/computer-task-completion/', 'capability-results');
}

// 3. 故事、线索、实体、专题、回看、关于页变更
if (changedFiles.has('src/data/stories.yaml') || changedFiles.has('src/data/cover.yaml')) {
  mark('/', 'stories');
  const prevStories = new Map((YAML.parse(gitShow(SINCE, 'src/data/stories.yaml') || '[]') || []).map((s) => [s.slug, s]));
  for (const s of storiesData) {
    if (JSON.stringify(prevStories.get(s.slug)) !== JSON.stringify(s)) mark(`/stories/${s.slug}/`, 'stories.yaml');
  }
}
if (changedFiles.has('src/data/threads.yaml') || changedFiles.has('src/data/en/threads.yaml')) {
  mark('/threads/', 'threads.yaml');
}
if (changedFiles.has('src/lib/entities.ts')) {
  mark('/entities/', 'entities.ts');
  for (const { slug } of entityRules) {
    if (!readFileSync('src/data/page-dates.yaml', 'utf8').includes(`/entities/${slug}/:`)) {
      mark(`/entities/${slug}/`, 'new entity');
    }
  }
}
if (changedFiles.has('src/data/revisits.yaml') || changedFiles.has('src/lib/revisits.ts')) {
  mark('/revisited/', 'revisits.yaml');
}
if (
  changedFiles.has('src/data/studies.yaml') ||
  changedFiles.has('src/components/research/ShortStudyBody.astro') ||
  changedFiles.has('src/pages/research/index.astro')
) {
  mark('/research/', 'studies');
  for (const s of studiesData.shortStudies ?? []) mark(s.path, 'studies');
}
if (changedFiles.has('src/components/research/DeveloperStudy.astro') || changedFiles.has('src/components/research/developer-study-data.ts')) {
  mark('/research/', 'developer-study');
  mark('/research/developer-productivity/', 'developer-study');
}
if (changedFiles.has('src/data/updates.yaml') || changedFiles.has('src/pages/about.astro')) {
  mark('/about/', 'about/updates');
}

if (!affected.size) {
  console.log(`✓ 自 ${SINCE} 以来未检测到需要刷新 page-dates.yaml 的实质内容变更。`);
  process.exit(0);
}

const dateFile = 'src/data/page-dates.yaml';
let text = readFileSync(dateFile, 'utf8');
const updated = [];
const added = [];

for (const route of [...affected].sort()) {
  const escaped = route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const lineRe = new RegExp(`^(${escaped}:\\s*\\{)([^}]*)(\\})`, 'm');
  const m = text.match(lineRe);
  if (m) {
    const inner = m[2];
    const nextInner = /revised:\s*\d{4}-\d{2}-\d{2}/.test(inner)
      ? inner.replace(/revised:\s*\d{4}-\d{2}-\d{2}/, `revised: ${DATE}`)
      : `${inner.trimEnd()}, revised: ${DATE} `;
    if (nextInner !== inner) {
      text = text.replace(lineRe, `$1${nextInner}$3`);
      updated.push(route);
    }
  } else {
    text = text.trimEnd() + `\n${route}: { revised: ${DATE} }\n`;
    added.push(route);
  }
}

console.log(`检测到 ${affected.size} 个受影响路由（基准 ${SINCE}，目标日期 ${DATE}）：`);
for (const route of [...affected].sort()) {
  const tag = added.includes(route) ? '+ 新增' : updated.includes(route) ? '~ 更新' : '= 已最新';
  console.log(`  ${tag}  ${route}  (${[...reasons.get(route)].slice(0, 3).join(', ')})`);
}

if (DRY_RUN) {
  console.log('\n（--dry-run 模式，未写入 src/data/page-dates.yaml）');
} else if (updated.length || added.length) {
  writeFileSync(dateFile, text);
  console.log(`\n✓ 已同步更新 ${updated.length} 条、新增 ${added.length} 条至 ${dateFile}`);
} else {
  console.log('\n✓ 所有受影响路由的 revised 日期均已是最新。');
}
