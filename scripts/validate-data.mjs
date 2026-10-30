// 数据检查：npm run validate（构建前自动执行）。发现错误时以非零状态退出。
import { readFileSync } from 'node:fs';
import YAML from 'yaml';

const load = (f) => YAML.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8'));
const events = load('events.yaml');
const threads = load('threads.yaml');
const predictions = load('predictions.yaml');
const eras = load('eras.yaml');

const CATEGORIES = ['模型', '产品', '公司与融资', '政策与安全', '硬件与算力', '论文与技术', '人物'];
const VERDICTS = ['说中', '部分说中', '说错', '尚无定论'];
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
for (const p of predictions) {
  if (!VERDICTS.includes(p.verdict)) err(`预测 ${p.date} ${p.who}：verdict 必须是 ${VERDICTS.join(' / ')} 之一`);
  if (!p.quote || !p.reason || !p.source) err(`预测 ${p.date} ${p.who}：需要 quote、reason、source`);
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

for (const w of warn) console.warn('⚠ ' + w);
if (errors.length) {
  for (const e of errors) console.error('✗ ' + e);
  console.error(`\n数据检查未通过：${errors.length} 处错误`);
  process.exit(1);
}
console.log(`✓ 数据检查通过：${events.length} 条事件、${threads.length} 条线索、${predictions.length} 条预测`);
