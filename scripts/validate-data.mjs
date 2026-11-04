// 数据检查：npm run validate（构建前自动执行）。发现错误时以非零状态退出。
import { readFileSync } from 'node:fs';
import YAML from 'yaml';

const load = (f) => YAML.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8'));
const events = load('events.yaml');
const threads = load('threads.yaml');
const predictions = load('predictions.yaml');
const eras = load('eras.yaml');

const CATEGORIES = ['模型', '产品', '公司与融资', '政策与安全', '硬件与算力', '论文与技术', '人物'];
const VERDICTS = ['说中', '部分说中', '说错', '未到期', '无法检验'];
const slugs = new Set(threads.map((t) => t.slug));
const errors = [];
const warn = [];
const err = (m) => errors.push(m);

const ids = new Set();
let prevDate = '';
for (const e of events) {
  const at = `事件 #${e.id ?? '?'}（${e.title ?? '无标题'}）`;
  if (!Number.isInteger(e.id)) err(`${at}：id 必须是整数`);
  if (ids.has(e.id)) err(`${at}：id 重复`);
  ids.add(e.id);
  if (typeof e.date !== 'string' || !/^\d{4}-\d{2}(-\d{2})?$/.test(e.date)) err(`${at}：date 需为 YYYY-MM-DD 或 YYYY-MM`);
  else if (Number.isNaN(Date.parse(e.date.length === 7 ? e.date + '-01' : e.date))) err(`${at}：date 不是有效日期`);
  if (!e.title) err(`${at}：缺少 title`);
  if (!e.summary) err(`${at}：缺少 summary`);
  if (!CATEGORIES.includes(e.category)) err(`${at}：category 必须是 ${CATEGORIES.join(' / ')} 之一`);
  if (e.core !== undefined && typeof e.core !== 'boolean') err(`${at}：core 只能是 true / false`);
  for (const t of e.threads ?? []) if (!slugs.has(t)) err(`${at}：threads 里的 “${t}” 不在 threads.yaml 中`);
  if (!Array.isArray(e.sources) || !e.sources.length) err(`${at}：至少需要一个来源链接`);
  for (const s of e.sources ?? []) if (!/^https?:\/\//.test(s)) err(`${at}：来源必须是完整链接：${s}`);
  if (e.video && (!e.video.url || !e.video.title)) err(`${at}：video 需要 title 与 url`);
  for (const k of ['note', 'dateNote', 'verify']) if (e[k] !== undefined && typeof e[k] !== 'string') err(`${at}：${k} 必须是文字`);
  if (typeof e.date === 'string' && e.date < prevDate) warn.push(`${at}：日期早于上一条，建议按时间顺序排列`);
  prevDate = typeof e.date === 'string' ? e.date : prevDate;
}
for (const t of threads) {
  if (!t.slug || !/^[a-z0-9-]+$/.test(t.slug)) err(`线索 ${t.title}：slug 只能用小写字母、数字与连字符`);
  if (!t.title || !t.dek || !t.intro) err(`线索 ${t.slug}：需要 title、dek、intro`);
  if (t.chart && !['price', 'users', 'capital'].includes(t.chart)) err(`线索 ${t.slug}：chart 只能是 price / users / capital`);
  if (!events.some((e) => (e.threads ?? []).includes(t.slug))) warn.push(`线索 ${t.slug} 还没有任何事件`);
}
const allEventIds = new Set(events.map((e) => e.id));
const todayIso = new Date().toISOString().slice(0, 10);
const endOf = (s) => (/^\d{4}$/.test(s) ? `${s}-12-31` : /^\d{4}-\d{2}$/.test(s) ? `${s}-28` : s);
for (const p of predictions) {
  const at = `预测 ${p.date} ${p.who}`;
  if (!VERDICTS.includes(p.verdict)) err(`${at}：verdict 必须是 ${VERDICTS.join(' / ')} 之一`);
  if (!p.quote || !p.reason || !p.source) err(`${at}：需要 quote、reason、source`);
  for (const id of p.evidence ?? []) if (!allEventIds.has(id)) err(`${at}：evidence 引用了不存在的事件 #${id}`);
  if (p.kind && !['pledge', 'rhetorical'].includes(p.kind)) err(`${at}：kind 只能是 pledge（自我承诺）或 rhetorical（反问）`);
  if (p.verdict === '未到期' && !p.test) err(`${at}：未到期的预测需要 test（到期时怎么判）；写不出可测量的标准，就判“无法检验”`);
  if (typeof p.zh === 'string' && p.zh.startsWith('（')) err(`${at}：zh 是原话的中译，不要写成括号里的说明（说明放 context）`);
  if (p.verdict === '未到期' && !p.window) err(`${at}：未到期的预测需要 window（时间窗）`);
  if (p.verdict === '未到期' && p.window && !p.window.open) {
    const end = p.window.to ?? p.window.from;
    if (end && endOf(String(end)) < todayIso) warn.push(`${at}：时间窗已在 ${end} 结束，判定还是“未到期”，该重新判定了`);
  }
  if (p.window?.checkpoint?.verdict && !['说中', '说错'].includes(p.window.checkpoint.verdict)) err(`${at}：checkpoint.verdict 只能是 说中 / 说错`);
}

// 线索页图表的数据：每一条都要有可以点开的原始来源（补充说明写在 sourceNote）
const metricsData = load('metrics.yaml');
const enMetrics = load('en/metrics.yaml');
for (const k of ['wau', 'prices', 'valuations']) {
  for (const p of metricsData[k]?.points ?? []) {
    const at = `metrics.yaml ${k} ${p.date ?? p.month} ${p.model ?? p.company ?? ''}`;
    if (!/^https?:\/\//.test(String(p.source ?? ''))) err(`${at}：source 必须是网址（补充说明请写在 sourceNote）`);
    if (p.sourceNote && !enMetrics[k]?.sourceNotes?.[p.sourceNote]) err(`${at}：en/metrics.yaml 的 ${k}.sourceNotes 里缺这条说明的英文：“${p.sourceNote}”`);
    if (k === 'valuations' && /[\u4e00-\u9fff]/.test(p.company) && !enMetrics.valuations?.companies?.[p.company]) err(`${at}：en/metrics.yaml 的 valuations.companies 里缺“${p.company}”的英文名`);
  }
}

const eventIds = new Set(events.map((e) => e.id));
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
  for (const r of ['出现', '突破', '普及']) if (roles.filter((x) => x === r).length !== 1) err(`${at}：“${r}”节点必须恰好一个`);
  for (const m of c.milestones ?? []) {
    if (!eventIds.has(m.id)) err(`${at}：节点引用了不存在的事件 #${m.id}`);
    if (!m.label) err(`${at}：节点 #${m.id} 缺少 label`);
  }
}

// ---------- 英文译文（src/data/en/）：缺译文只提醒，页面会先沿用中文 ----------
const HAN = /\p{Script=Han}/u;
const enEvents = new Map(load('en/events.yaml').map((e) => [e.id, e]));
for (const e of events) {
  const t = enEvents.get(e.id);
  if (!t || !t.title || !t.summary) {
    warn.push(`事件 #${e.id}：en/events.yaml 里还没有英文 title / summary`);
    continue;
  }
  for (const k of ['note', 'dateNote', 'verify']) if (e[k] && !t[k]) warn.push(`事件 #${e.id}：缺少英文 ${k}`);
  if (e.video?.label && !t.videoLabel) warn.push(`事件 #${e.id}：缺少英文 videoLabel`);
  for (const [k, v] of Object.entries(t)) if (typeof v === 'string' && HAN.test(v)) warn.push(`事件 #${e.id}：英文 ${k} 里还有中文`);
}
for (const id of enEvents.keys()) if (!eventIds.has(id)) err(`en/events.yaml：#${id} 在 events.yaml 里不存在`);
const enThreads = new Set(load('en/threads.yaml').map((t) => t.slug));
for (const t of threads) if (!enThreads.has(t.slug)) warn.push(`线索 ${t.slug}：en/threads.yaml 里还没有英文`);
const enPredictions = load('en/predictions.yaml');
predictions.forEach((p, i) => {
  const t = enPredictions[i];
  if (!t) warn.push(`预测 ${p.date} ${p.who}：en/predictions.yaml 里还没有英文`);
  else if (String(t.date) !== String(p.date)) err(`en/predictions.yaml 第 ${i + 1} 条的日期 ${t.date} 与 predictions.yaml（${p.date}）对不上：两边要按同样的顺序排列`);
  else if (HAN.test(p.quote) && !t.quote) warn.push(`预测 ${p.date} ${p.who}：中文原话缺少英译 quote`);
});
const enEras = load('en/eras.yaml');
for (const y of eras.years ?? []) if (!enEras.years?.some((x) => x.no === y.no)) warn.push(`eras.yaml 第 ${y.no} 年：en/eras.yaml 里还没有英文`);

for (const w of warn) console.warn('⚠ ' + w);
if (errors.length) {
  for (const e of errors) console.error('✗ ' + e);
  console.error(`\n数据检查未通过：${errors.length} 处错误`);
  process.exit(1);
}
console.log(`✓ 数据检查通过：${events.length} 条事件、${threads.length} 条线索、${predictions.length} 条预测`);
