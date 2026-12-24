// 数据检查：npm run validate（构建前自动执行）。发现错误时以非零状态退出。
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openSync } from 'fontkit';
import YAML from 'yaml';
import { titleChars } from './title-chars.mjs';

const load = (f) => YAML.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8'));
const events = load('events.yaml');
const threads = load('threads.yaml');
const eras = load('eras.yaml');
const dossiers = load('dossiers.yaml');

const CATEGORIES = ['模型', '产品', '公司与融资', '政策与安全', '硬件与算力', '论文与技术', '人物'];
const PRICE_SERIES = ['flagship', 'opus', 'haiku'];
const CONTEXT_SERIES = ['openai', 'anthropic'];
const THREAD_CHARTS = ['price', 'users', 'capital', 'horizon', 'context', 'china'];
const HAN = /\p{Script=Han}/u;
const isValidDate = (s, allowMonthOnly = false) => {
  if (typeof s !== 'string') return false;
  const re = allowMonthOnly ? /^\d{4}-\d{2}(-\d{2})?$/ : /^\d{4}-\d{2}-\d{2}$/;
  if (!re.test(s)) return false;
  return !Number.isNaN(Date.parse(s.length === 7 ? `${s}-01` : s));
};

const slugs = new Set(threads.map((t) => t.slug));
const errors = [];
const todayIso = new Date().toISOString().slice(0, 10);
const warn = [];
const err = (m) => errors.push(m);

const ids = new Set();
let prevDate = '';
for (const e of events) {
  const at = `事件 #${e.id ?? '?'}（${e.title ?? '无标题'}）`;
  if (!Number.isInteger(e.id)) err(`${at}：id 必须是整数`);
  if (ids.has(e.id)) err(`${at}：id 重复`);
  ids.add(e.id);
  if (!isValidDate(e.date, true)) err(`${at}：date 需为有效的 YYYY-MM-DD 或 YYYY-MM`);
  if (!e.title) err(`${at}：缺少 title`);
  if (!e.summary) err(`${at}：缺少 summary`);
  if (!CATEGORIES.includes(e.category)) err(`${at}：category 必须是 ${CATEGORIES.join(' / ')} 之一`);
  if (e.core !== undefined && typeof e.core !== 'boolean') err(`${at}：core 只能是 true / false`);
  if (e.core && !dossiers[e.id]) err(`${at}：里程碑须先在 dossiers.yaml 登记固定网址，例如 “${e.id}: example-event-slug”`);
  if (e.candidate !== undefined) {
    if (!isValidDate(e.candidate)) err(`${at}：candidate 需为有效的复核日 YYYY-MM-DD`);
    else if (e.core) err(`${at}：core 与 candidate 只能保留一个`);
    else if (e.candidate <= todayIso) warn.push(`${at}：里程碑候补已到复核日（${e.candidate}），请改为 core: true 或删去 candidate`);
  }
  for (const t of e.threads ?? []) if (!slugs.has(t)) err(`${at}：threads 里的 “${t}” 不在 threads.yaml 中`);
  if (!Array.isArray(e.sources) || !e.sources.length) err(`${at}：至少需要一个来源链接`);
  else if (e.sources.every((s) => typeof s === 'string' && s.includes('wikipedia.org')))
    warn.push(`${at}：仅引用了维基百科，建议补充一手原始来源`);
  for (const s of e.sources ?? []) if (!/^https?:\/\//.test(s)) err(`${at}：来源必须是完整链接：${s}`);
  if (e.archives !== undefined) {
    if (!e.archives || typeof e.archives !== 'object' || Array.isArray(e.archives)) err(`${at}：archives 必须是 原始链接 -> 归档链接 的对象`);
    else {
      for (const [orig, snap] of Object.entries(e.archives)) {
        if (!(e.sources ?? []).includes(orig)) err(`${at}：archives 中的键不在 sources 列表内：${orig}`);
        if (typeof snap !== 'string' || !/^https:\/\//.test(snap)) err(`${at}：archives 的归档地址必须是 https:// 链接：${snap}`);
      }
    }
  }
  for (const k of ['entities', 'excludeEntities']) {
    if (e[k] !== undefined && (!Array.isArray(e[k]) || e[k].some(v => typeof v !== 'string' || !/^[a-z0-9-]+$/.test(v)))) {
      err(`${at}：${k} 必须是实体 slug 数组`);
    }
  }
  if (e.video && (!e.video.url || !e.video.title)) err(`${at}：video 需要 title 与 url`);
  if (e.echo !== undefined) {
    if (!e.echo || typeof e.echo !== 'object') err(`${at}：echo 必须是对象`);
    else {
      if (!isValidDate(e.echo.date)) err(`${at}：echo.date 需为有效的 YYYY-MM-DD`);
      if (!e.echo.who || typeof e.echo.who !== 'string') err(`${at}：echo 缺少 who`);
      if (!e.echo.quote || typeof e.echo.quote !== 'string') err(`${at}：echo 缺少 quote`);
      if (!/^https?:\/\//.test(String(e.echo.source ?? ''))) err(`${at}：echo.source 必须是完整链接`);
    }
  }
  if (e.follows !== undefined && (!Number.isInteger(e.follows) || e.follows === e.id)) {
    err(`${at}：follows 必须是另一条事件的整数 id`);
  }
  for (const k of ['note', 'dateNote', 'verify']) if (e[k] !== undefined && typeof e[k] !== 'string') err(`${at}：${k} 必须是文字`);
  if (typeof e.date === 'string' && e.date < prevDate) warn.push(`${at}：日期早于上一条，建议按时间顺序排列`);
  prevDate = typeof e.date === 'string' ? e.date : prevDate;
}

// 档案网址长期有效，只增不删。
const dossierSlugs = new Set();
for (const [id, slug] of Object.entries(dossiers)) {
  if (!ids.has(Number(id))) err(`dossiers.yaml：没有事件 #${id}`);
  if (typeof slug !== 'string' || !/^[a-z0-9-]+$/.test(slug)) err(`dossiers.yaml #${id}：网址只能用小写字母、数字与连字符`);
  if (dossierSlugs.has(slug)) err(`dossiers.yaml：网址重复 ${slug}`);
  dossierSlugs.add(slug);
}

// 查证问答由档案页读取。独立检查归属，避免遗留整组无人引用的资料。
for (const [id, questions] of Object.entries(load('clarifications.yaml'))) {
  if (!dossiers[id]) err(`事实核对 #${id} 没有对应的档案页`);
  if (!Array.isArray(questions) || !questions.length) err(`事实核对 #${id} 需要至少一个问题`);
}

// 编者的「为什么重要」。结构有误时报错，里程碑缺少这一节只提醒。
const perspectives = load('perspectives.yaml');
if (!isValidDate(perspectives?.reviewed ?? '')) err('perspectives.yaml：reviewed 需为有效的 YYYY-MM-DD');
for (const [id, p] of Object.entries(perspectives?.entries ?? {})) {
  const at = `perspectives.yaml #${id}`;
  if (!dossiers[id]) err(`${at} 没有对应的档案页`);
  if (!['yes', 'partly', 'open'].includes(p.holds)) err(`${at}：holds 只能是 yes / partly / open`);
  for (const l of ['zh', 'en']) {
    for (const k of ['why', 'before', 'change', 'now']) if (!p[k]?.[l]?.trim()) err(`${at}：缺少 ${k}.${l}`);
  }
  for (const k of ['before', 'change', 'now']) {
    if (!Array.isArray(p[k]?.refs) || !p[k].refs.length) { err(`${at}：${k} 至少需要一个出处`); continue; }
    for (const ref of p[k].refs) {
      if (ref.url) {
        if (!/^https:\/\//.test(ref.url) || !ref.label?.zh || !ref.label?.en) err(`${at}：${k} 的外部出处需要 https 链接和双语 label`);
        continue;
      }
      const { event, match = '' } = typeof ref === 'number' ? { event: ref } : ref;
      const n = events.find((e) => e.id === event)?.sources.filter((s) => s.includes(match)).length ?? 0;
      if (n !== 1) err(`${at}：${k} 引用 #${event} “${match}” 匹配到 ${n} 个来源，应为 1 个`);
    }
  }
}
for (const e of events) if (e.core && !perspectives?.entries?.[e.id]) warn.push(`事件 #${e.id}（${e.title}）：里程碑还没有写「为什么重要」，见 perspectives.yaml`);

for (const t of threads) {
  if (!t.slug || !/^[a-z0-9-]+$/.test(t.slug)) err(`线索 ${t.title}：slug 只能用小写字母、数字与连字符`);
  if (!t.title || !t.dek || !t.intro) err(`线索 ${t.slug}：需要 title、dek、intro`);
  if (t.chart && !THREAD_CHARTS.includes(t.chart)) err(`线索 ${t.slug}：chart 只能是 ${THREAD_CHARTS.join(' / ')}`);
  if (t.published !== undefined && !isValidDate(t.published)) err(`线索 ${t.slug}：published 需为有效的 YYYY-MM-DD`);
  if (!events.some((e) => (e.threads ?? []).includes(t.slug))) warn.push(`线索 ${t.slug} 还没有任何事件`);
}


// 线索页图表的数据：每一条都要有可以点开的原始来源（补充说明写在 sourceNote）
const metricsData = load('metrics.yaml');
const enMetrics = load('en/metrics.yaml');
const METRIC_KEYS = ['wau', 'prices', 'valuations', 'compute', 'horizon', 'context'];
if (!isValidDate(metricsData.horizon?.asOf ?? '')) err('metrics.yaml horizon：asOf 需为基准页更新日期 YYYY-MM-DD');
const prevMetricDate = Object.fromEntries(METRIC_KEYS.map((k) => [k, '']));
for (const k of METRIC_KEYS) {
  for (const p of metricsData[k]?.points ?? []) {
    const at = `metrics.yaml ${k} ${p.date ?? p.month} ${p.model ?? p.company ?? p.quarter ?? ''}`;
    if (!/^https?:\/\//.test(String(p.source ?? ''))) err(`${at}：source 必须是网址（补充说明请写在 sourceNote）`);
    if (p.sourceNote && !enMetrics[k]?.sourceNotes?.[p.sourceNote]) err(`${at}：en/metrics.yaml 的 ${k}.sourceNotes 里缺这条说明的英文：“${p.sourceNote}”`);
    if (k === 'wau') {
      if (p.qualifier !== undefined && !['forecast', 'over'].includes(p.qualifier)) err(`${at}：qualifier 只能是 forecast / over`);
      if (!/^\d{4}-\d{2}$/.test(String(p.month ?? ''))) err(`${at}：month 需为 YYYY-MM`);
      if (typeof p.value !== 'number' || p.value <= 0) err(`${at}：value 必须是正数`);
      if (typeof p.month === 'string' && p.month < prevMetricDate[k]) warn.push(`${at}：月份早于上一条，建议按时间顺序排列`);
      prevMetricDate[k] = typeof p.month === 'string' ? p.month : prevMetricDate[k];
    }
    if (k === 'prices') {
      if (p.tierLimit !== undefined && (!Number.isInteger(p.tierLimit) || p.tierLimit <= 0)) err(`${at}：tierLimit 需为单次输入的正整数 token 数`);
      if (!isValidDate(String(p.date ?? ''))) err(`${at}：date 需为有效的 YYYY-MM-DD`);
      if (typeof p.input !== 'number' || p.input <= 0 || typeof p.output !== 'number' || p.output <= 0) err(`${at}：input 与 output 必须是正数`);
      if (p.series !== undefined && !PRICE_SERIES.includes(p.series)) err(`${at}：series 只能是 ${PRICE_SERIES.join(' / ')}`);
      if (typeof p.date === 'string' && p.date < prevMetricDate[k]) warn.push(`${at}：日期早于上一条，建议按时间顺序排列`);
      prevMetricDate[k] = typeof p.date === 'string' ? p.date : prevMetricDate[k];
    }
    if (k === 'valuations') {
      if (p.basis !== undefined && !['acquisition', 'ipo', 'opening', 'unspecified'].includes(p.basis)) err(`${at}：basis 只能是 acquisition / ipo / opening / unspecified`);
      if (p.basis === 'unspecified' && (p.reported || p.pending || p.secondary || !p.sourceNote)) err(`${at}：明确标注 unspecified 只用于已完成但投前投后未披露的融资，需附来源说明`);
      if (!isValidDate(String(p.date ?? ''))) err(`${at}：date 需为有效的 YYYY-MM-DD`);
      if (typeof p.value !== 'number' || p.value <= 0) err(`${at}：value 必须是正数`);
      if (HAN.test(String(p.company ?? '')) && !enMetrics.valuations?.companies?.[p.company]) err(`${at}：en/metrics.yaml 的 valuations.companies 里缺“${p.company}”的英文名`);
      if (typeof p.date === 'string' && p.date < prevMetricDate[k]) warn.push(`${at}：日期早于上一条，建议按时间顺序排列`);
      prevMetricDate[k] = typeof p.date === 'string' ? p.date : prevMetricDate[k];
    }
    if (k === 'compute') {
      if (!isValidDate(String(p.date ?? ''))) err(`${at}：date 需为有效的 YYYY-MM-DD`);
      if (!p.quarter || typeof p.quarter !== 'string') err(`${at}：缺少 quarter`);
      if (typeof p.datacenter !== 'number' || p.datacenter <= 0 || typeof p.total !== 'number' || p.total <= 0) err(`${at}：datacenter 与 total 必须是正数`);
      if (p.datacenter > p.total) err(`${at}：datacenter 不能大于 total`);
      if (typeof p.date === 'string' && p.date < prevMetricDate[k]) warn.push(`${at}：日期早于上一条，建议按时间顺序排列`);
      prevMetricDate[k] = typeof p.date === 'string' ? p.date : prevMetricDate[k];
    }
    if (k === 'horizon') {
      if (p.p80 > p.p50) err(`${at}：p80 不应超过 p50`);
      if (!isValidDate(String(p.date ?? ''))) err(`${at}：date 需为有效的 YYYY-MM-DD`);
      if (!p.model || typeof p.model !== 'string') err(`${at}：缺少 model`);
      if (typeof p.p50 !== 'number' || p.p50 <= 0 || typeof p.p80 !== 'number' || p.p80 <= 0) err(`${at}：p50 与 p80 必须是正数`);
      if (typeof p.date === 'string' && p.date < prevMetricDate[k]) warn.push(`${at}：日期早于上一条，建议按时间顺序排列`);
      prevMetricDate[k] = typeof p.date === 'string' ? p.date : prevMetricDate[k];
    }
    if (k === 'context') {
      if (!isValidDate(String(p.date ?? ''))) err(`${at}：date 需为有效的 YYYY-MM-DD`);
      if (!p.model || typeof p.model !== 'string') err(`${at}：缺少 model`);
      if (typeof p.tokens !== 'number' || p.tokens <= 0) err(`${at}：tokens 必须是正数`);
      if (p.series !== undefined && !CONTEXT_SERIES.includes(p.series)) err(`${at}：series 只能是 ${CONTEXT_SERIES.join(' / ')}`);
      if (typeof p.date === 'string' && p.date < prevMetricDate[k]) warn.push(`${at}：日期早于上一条，建议按时间顺序排列`);
      prevMetricDate[k] = typeof p.date === 'string' ? p.date : prevMetricDate[k];
    }
  }
}
for (const k of METRIC_KEYS) {
  for (const field of ['title', 'unit', 'note']) {
    const v = enMetrics[k]?.[field];
    if (!v) warn.push(`en/metrics.yaml：${k}.${field} 缺失`);
    else if (HAN.test(String(v))) warn.push(`en/metrics.yaml：${k}.${field} 里还有中文`);
  }
  for (const [src, tr] of Object.entries(enMetrics[k]?.sourceNotes ?? {})) {
    if (HAN.test(String(tr))) warn.push(`en/metrics.yaml：${k}.sourceNotes["${src}"] 里还有中文`);
  }
}
for (const [cn, enName] of Object.entries(enMetrics.valuations?.companies ?? {})) {
  if (HAN.test(String(enName))) warn.push(`en/metrics.yaml：valuations.companies["${cn}"] 里还有中文`);
}

const eventIds = new Set(events.map((e) => e.id));
const eventById = new Map(events.map((e) => [e.id, e]));
const dayKey = (s) => (typeof s === 'string' && s.length === 7 ? `${s}-01` : String(s ?? ''));
for (const e of events) {
  if (e.follows === undefined || !Number.isInteger(e.follows)) continue;
  const at = `事件 #${e.id}（${e.title}）`;
  const target = eventById.get(e.follows);
  if (!target) {
    err(`${at}：follows 引用了不存在的事件 #${e.follows}`);
    continue;
  }
  if (dayKey(target.date) > dayKey(e.date)) warn.push(`${at}：follows 指向的 #${e.follows}（${target.date}）晚于本条（${e.date}）`);
  const seen = new Set([e.id]);
  let cur = target;
  while (cur && Number.isInteger(cur.follows)) {
    if (seen.has(cur.id)) {
      err(`${at}：follows 存在循环引用`);
      break;
    }
    seen.add(cur.id);
    cur = eventById.get(cur.follows);
  }
}
const yearNos = new Set();
for (const y of eras.years ?? []) {
  if (!Number.isInteger(y.no) || y.no < 1) err(`eras.yaml 年份：no 必须是正整数（${y.title}）`);
  if (yearNos.has(y.no)) err(`eras.yaml 年份：第 ${y.no} 年重复`);
  yearNos.add(y.no);
  if (!y.title || !y.desc) err(`eras.yaml 第 ${y.no} 年：需要 title 与 desc`);
}
for (const c of eras.capabilities ?? []) {
  const at = `eras.yaml 能力线“${c.verb ?? c.key}”`;
  if (!c.key || !c.verb) err(`${at}：需要 key 与 verb`);
  const roles = (c.milestones ?? []).map((m) => m.role);
  for (const r of ['起点', '突破', '后续']) if (roles.filter((x) => x === r).length !== 1) err(`${at}：“${r}”节点必须恰好一个`);
  for (const m of c.milestones ?? []) {
    if (!eventIds.has(m.id)) err(`${at}：节点引用了不存在的事件 #${m.id}`);
    if (!m.label) err(`${at}：节点 #${m.id} 缺少 label`);
  }
}

// 跨周年提醒：如果今天或最新事件已经进入新的一圈，但 eras.yaml 还没写主题，给出提示
const latestEventDate = events.reduce((m, e) => (String(e.date) > m ? String(e.date) : m), '2022-11-30');
const horizonDate = latestEventDate > todayIso ? latestEventDate : todayIso;
const enEras = load('en/eras.yaml');
for (let n = 1; `${2021 + n}-11-30` <= horizonDate; n++) {
  if (!yearNos.has(n)) warn.push(`eras.yaml：已进入第 ${n} 年（${2021 + n}-11-30 起），还没有这一圈的主题`);
  if (!enEras.years?.some((x) => x.no === n)) warn.push(`en/eras.yaml：已进入第 ${n} 年，还没有这一圈的英文主题`);
}

// ---------- 英文译文（src/data/en/）：缺译文或残留中文只提醒，孤立条目报错 ----------
const enEvents = new Map(load('en/events.yaml').map((e) => [e.id, e]));
for (const e of events) {
  const t = enEvents.get(e.id);
  if (!t || !t.title || !t.summary) {
    warn.push(`事件 #${e.id}：en/events.yaml 里还没有英文 title / summary`);
    continue;
  }
  for (const k of ['note', 'dateNote', 'verify']) if (e[k] && !t[k]) warn.push(`事件 #${e.id}：缺少英文 ${k}`);
  if (e.video?.label && !t.videoLabel) warn.push(`事件 #${e.id}：缺少英文 videoLabel`);
  if (e.echo) {
    if (!t.echo?.quote) warn.push(`事件 #${e.id}：缺少英文 echo.quote`);
    else if (HAN.test(String(t.echo.quote))) warn.push(`事件 #${e.id}：英文 echo.quote 里还有中文`);
    const enWho = t.echo?.who ?? e.echo.who;
    if (HAN.test(String(enWho))) warn.push(`事件 #${e.id}：echo.who “${e.echo.who}” 缺少英文名`);
  }
  for (const [k, v] of Object.entries(t)) if (typeof v === 'string' && HAN.test(v)) warn.push(`事件 #${e.id}：英文 ${k} 里还有中文`);
}
for (const id of enEvents.keys()) if (!eventIds.has(id)) err(`en/events.yaml：#${id} 在 events.yaml 里不存在`);

const enThreadsList = load('en/threads.yaml');
const enThreads = new Map(enThreadsList.map((t) => [t.slug, t]));
for (const t of threads) {
  const et = enThreads.get(t.slug);
  if (!et || !et.title || !et.dek || !et.intro) warn.push(`线索 ${t.slug}：en/threads.yaml 里缺少 title / dek / intro`);
  else {
    for (const k of ['title', 'dek', 'intro', 'seoTitle', 'seoDescription'])
      if (typeof et[k] === 'string' && HAN.test(et[k])) warn.push(`en/threads.yaml：${t.slug}.${k} 里还有中文`);
  }
}
for (const slug of enThreads.keys()) if (!slugs.has(slug)) err(`en/threads.yaml：${slug} 在 threads.yaml 里不存在`);

for (const y of eras.years ?? []) {
  const ey = enEras.years?.find((x) => x.no === y.no);
  if (!ey || !ey.title || !ey.desc) warn.push(`eras.yaml 第 ${y.no} 年：en/eras.yaml 里还没有英文 title / desc`);
  else {
    for (const k of ['title', 'desc']) if (HAN.test(String(ey[k]))) warn.push(`en/eras.yaml 第 ${y.no} 年：${k} 里还有中文`);
  }
}
for (const ey of enEras.years ?? []) if (!yearNos.has(ey.no)) err(`en/eras.yaml：第 ${ey.no} 年在 eras.yaml 里不存在`);
for (const c of eras.capabilities ?? []) {
  const ec = enEras.capabilities?.find((x) => x.key === c.key);
  if (!ec || !ec.verb || !ec.desc) {
    warn.push(`eras.yaml 能力线 ${c.key}：en/eras.yaml 缺少英文 verb / desc`);
    continue;
  }
  for (const k of ['verb', 'desc']) if (HAN.test(String(ec[k]))) warn.push(`en/eras.yaml 能力线 ${c.key}：${k} 里还有中文`);
  for (const m of c.milestones ?? []) {
    const em = ec.milestones?.find((x) => x.id === m.id);
    if (!em?.label) warn.push(`en/eras.yaml 能力线 ${c.key}：缺少节点 #${m.id} 的英文 label`);
    else if (HAN.test(String(em.label))) warn.push(`en/eras.yaml 能力线 ${c.key} 节点 #${m.id}：label 里还有中文`);
  }
}

// 校验原创专题目录（studies.yaml）与年度回看（revisits.yaml）
const studiesData = load('studies.yaml');
const studySlugs = new Set();
for (const s of [studiesData?.developer, ...(studiesData?.shortStudies ?? [])].filter(Boolean)) {
  if (!s.slug || studySlugs.has(s.slug)) err(`studies.yaml：slug 缺失或重复（${s.slug ?? '?'}）`);
  studySlugs.add(s.slug);
  if (!/^\/research\/[a-z0-9-]+\/$/.test(String(s.path ?? ''))) err(`studies.yaml ${s.slug}：path 需为 /research/<slug>/`);
  for (const l of ['zh', 'en']) {
    if (!s.title?.[l]?.trim() || !s.excerpt?.[l]?.trim() || !s.label?.[l]?.trim()) err(`studies.yaml ${s.slug}：缺少 ${l} 文案`);
  }
  for (const id of s.eventIds ?? []) if (!eventIds.has(id)) err(`studies.yaml ${s.slug}：关联了不存在的事件 #${id}`);
}
const revisitsData = load('revisits.yaml');
const revisitSlugs = new Set();
const VALID_VERDICTS = new Set(['supported', 'partial', 'changed', 'refuted', 'pending']);
if (!isValidDate(revisitsData?.reviewed ?? '')) err('revisits.yaml：reviewed 需为有效的 YYYY-MM-DD');
for (const r of revisitsData?.items ?? []) {
  if (!r.slug || revisitSlugs.has(r.slug)) err(`revisits.yaml：slug 缺失或重复（${r.slug ?? '?'}）`);
  revisitSlugs.add(r.slug);
  if (!VALID_VERDICTS.has(r.status)) err(`revisits.yaml ${r.slug}：status 无效（${r.status}）`);
  for (const l of ['zh', 'en']) {
    for (const f of ['title', 'then', 'now', 'limit']) if (!r[f]?.[l]?.trim()) err(`revisits.yaml ${r.slug}：缺少 ${f}.${l}`);
  }
  if (!Array.isArray(r.later) || !r.later.length) err(`revisits.yaml ${r.slug}：需要至少一条后续证据`);
  for (const ref of [r.start, ...(r.later ?? [])].filter(Boolean)) {
    if ('id' in ref) {
      if (!eventIds.has(ref.id)) err(`revisits.yaml ${r.slug}：引用了不存在的事件 #${ref.id}`);
    } else if (!isValidDate(ref.date) || !/^https:\/\//.test(String(ref.url ?? ''))) {
      err(`revisits.yaml ${r.slug}：外部证据需要有效的 date 与 https url`);
    }
  }
}

// 缺字会让同一个标题混用两种宋体。
const titleFont = new Set(openSync(fileURLToPath(new URL('../public/fonts/munin-titles.woff2', import.meta.url))).characterSet);
const missing = [...titleChars()].filter(([c]) => !titleFont.has(c.codePointAt(0)));
if (missing.length) {
  warn.push(`标题字体缺 ${missing.length} 个字：${missing.map(([c]) => c).join('')}（如「${missing[0][1]}」）。运行 uv run scripts/title-font.py 补齐`);
}

for (const w of warn) console.warn('⚠ ' + w);
if (errors.length) {
  for (const e of errors) console.error('✗ ' + e);
  console.error(`\n数据检查未通过：${errors.length} 处错误`);
  process.exit(1);
}
console.log(`✓ 数据检查通过：${events.length} 条事件、${threads.length} 条线索`);
