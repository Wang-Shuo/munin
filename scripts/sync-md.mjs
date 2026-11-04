// 把网站数据同步回《AI四年-大事记.md》：时间线表、四个阶段统计、数据线索三张表、当年的预测表与相关计数。
// 其余章节（主片骨架、视频素材、署名与授权等）原样保留。
// 用法：npm run sync:md（会直接改写 Markdown，先确认 src/data/*.yaml 已通过 npm run validate）
import { readFileSync, writeFileSync } from 'node:fs';
import YAML from 'yaml';

const MD = 'AI四年-大事记.md';
const load = (f) => YAML.parse(readFileSync(`src/data/${f}`, 'utf8'));
const events = load('events.yaml');
const predictions = load('predictions.yaml');
const metrics = load('metrics.yaml');
let md = readFileSync(MD, 'utf8');

// 四个阶段是视频的章节划分（网站已改用年轮分期），只在本文档里使用
const STAGES = [
  { name: '对话期', start: '2022-11-30' },
  { name: '多模态期', start: '2024-01-01' },
  { name: '推理期', start: '2024-09-12' },
  { name: 'Agent 期', start: '2025-02-24' },
];
const eraDefs = load('eras.yaml');
const stageOf = (date) => STAGES.filter((s) => (date.length === 7 ? `${date}-01` : date) >= s.start).pop().name;

const esc = (s) => String(s).replace(/\|/g, '\\|');
const host = (u) => {
  try {
    return new URL(u).hostname.replace(/^www\./, '');
  } catch {
    return u;
  }
};
const money = (v) => (v < 1 ? v.toFixed(2) : String(v));
const dayKey = (d) => (d.length === 7 ? `${d}-01` : d);
const lines = () => md.split('\n');

/** 某个标题下的范围 [start, end)：到下一个同级或更高级标题为止 */
function section(heading) {
  const ls = lines();
  const start = ls.findIndex((l) => l.trim() === heading);
  if (start < 0) throw new Error(`找不到标题：${heading}`);
  const level = heading.match(/^#+/)[0].length;
  let end = ls.length;
  for (let i = start + 1; i < ls.length; i++) {
    const m = ls[i].match(/^(#+)\s/);
    if (m && m[1].length <= level) {
      end = i;
      break;
    }
  }
  return { ls, start, end };
}

/** 读出某节第一张表的数据行（已拆成单元格） */
function readTable(heading) {
  const { ls, start, end } = section(heading);
  const t0 = ls.findIndex((l, i) => i > start && i < end && l.startsWith('|'));
  let t1 = t0;
  while (t1 < end && ls[t1].startsWith('|')) t1++;
  const split = (row) => {
    const cells = [];
    let cur = '';
    for (let i = 1; i < row.length; i++) {
      if (row[i] === '\\' && row[i + 1] === '|') {
        cur += '\\|';
        i++;
      } else if (row[i] === '|') {
        cells.push(cur.trim());
        cur = '';
      } else cur += row[i];
    }
    return cells;
  };
  return { header: split(ls[t0]), rows: ls.slice(t0 + 2, t1).map(split), t0, t1 };
}

/** 用新表替换某节的第一张表 */
function replaceTable(heading, header, rows) {
  const { t0, t1 } = readTable(heading);
  const ls = lines();
  const table = [`| ${header.join(' | ')} |`, `|${header.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)];
  ls.splice(t0, t1 - t0, ...table);
  md = ls.join('\n');
}

function replaceOnce(re, fn) {
  if (!re.test(md)) throw new Error(`没有匹配：${re}`);
  md = md.replace(re, fn);
}

// ---------- 时间线 ----------
// “视频素材 N 条”是视频制作的标注，网站数据里没有：从现有表格里按编号带过来
const old = readTable('## 时间线');
const hasId = old.header[0] === '#';
const mediaCount = new Map();
old.rows.forEach((cells, i) => {
  const id = hasId ? Number(cells[0]) : i + 1;
  const m = cells[hasId ? 2 : 1].match(/视频素材 (\d+) 条/);
  if (m) mediaCount.set(id, Number(m[1]));
});

const sorted = [...events].sort((a, b) => dayKey(a.date).localeCompare(dayKey(b.date)) || a.id - b.id);
const timelineRows = sorted.map((e) => {
  const flags = [e.core ? '核心时刻' : '', mediaCount.get(e.id) ? `视频素材 ${mediaCount.get(e.id)} 条（见下方）` : ''].filter(Boolean);
  const summary = e.dateNote ? e.summary.replace(/。$/, '') + `（${e.dateNote.replace(/。$/, '')}）。` : e.summary;
  let body = `**${esc([e.title, ...flags].join(' · '))}**<br>${esc(summary)}`;
  if (e.verify) body += `<br>⚠️ 待核实：${esc(e.verify)}`;
  const sources = e.sources.map((u) => `[${host(u)}](${u})`).join('<br>');
  return [String(e.id), e.date, body, e.category, stageOf(e.date), sources];
});
replaceTable('## 时间线', ['#', '日期', '事件', '类别', '阶段', '来源'], timelineRows);
const N = events.length;
replaceOnce(/当前显示 \d+ \/ \d+ 条（时间正序[^）]*）/, () => `当前显示 ${N} / ${N} 条（时间正序；“#”是固定编号，与网站一致，新增事件取下一个编号）`);
replaceOnce(/^> 2022-11-30 至 [\d-]+ 的 \d+ 个事件/m, () => `> 2022-11-30 至 ${process.env.SYNC_DATE ?? new Date().toISOString().slice(0, 10)} 的 ${N} 个事件`);
replaceOnce(/3\. \[时间线\]\(#时间线\)（\d+ 条）/, () => `3. [时间线](#时间线)（${N} 条）`);

// ---------- 四个阶段 ----------
{
  const t = readTable('## 四个阶段');
  const rows = t.rows.map((r) => {
    const st = STAGES.find((s) => s.name === r[0]);
    if (!st) return r;
    const inStage = events.filter((e) => stageOf(e.date) === st.name);
    return [r[0], r[1], r[2], String(inStage.length), String(inStage.filter((e) => e.core).length)];
  });
  replaceTable('## 四个阶段', t.header, rows);
}

// ---------- 网站分期：四圈年轮与能力线（写在“四个阶段”一节末尾，用注释标记包住） ----------
{
  const DAY = 86_400_000;
  const toDay = (d) => Math.round((Date.parse(dayKey(d)) - Date.parse('2022-11-30')) / DAY);
  const iso = (n) => new Date(Date.parse('2022-11-30') + n * DAY).toISOString().slice(0, 10);
  const CN = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  const syncDay = toDay(process.env.SYNC_DATE ?? new Date().toISOString().slice(0, 10));
  const last = Math.max(syncDay, ...events.map((e) => toDay(e.date)));
  const years = [];
  for (let n = 1; toDay(`${2021 + n}-11-30`) <= last; n++) {
    const s0 = toDay(`${2021 + n}-11-30`);
    const s1 = toDay(`${2022 + n}-11-30`) - 1;
    const inYear = events.filter((e) => toDay(e.date) >= s0 && toDay(e.date) <= s1);
    const def = eraDefs.years.find((y) => y.no === n);
    years.push([`第${CN[n] ?? n}年`, `${iso(s0)} → ${iso(s1)}`, def?.title ?? '（待定）', String(inYear.length), String(inYear.filter((e) => e.core).length)]);
  }
  const byId = new Map(events.map((e) => [e.id, e]));
  const caps = eraDefs.capabilities.map((c) => {
    const ms = Object.fromEntries(c.milestones.map((m) => [m.role, m]));
    const cell = (r) => `${byId.get(ms[r].id).date} ${ms[r].label}（#${ms[r].id}）`;
    const days = toDay(byId.get(ms['普及'].id).date) - toDay(byId.get(ms['出现'].id).date);
    return [c.verb, cell('出现'), cell('突破'), cell('普及'), `${days} 天`];
  });
  const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n');
  const block = [
    '<!-- sync:eras -->',
    '**网站分期：四圈年轮。** 网站按“AI 年”分期（每年 11 月 30 日起，与首页年轮的每一圈对应），上表的四个阶段保留为视频章节。能力另用四条叠加的能力线表示：出现＝第一次以产品形态面向公众，突破＝能力或可用性的质变，普及＝进入大规模使用。主题与节点见 src/data/eras.yaml。',
    '',
    table(['年', '时间', '主题', '事件', '核心'], years),
    '',
    table(['能力', '出现', '突破', '普及', '出现到普及'], caps),
    '<!-- /sync:eras -->',
  ].join('\n');
  if (md.includes('<!-- sync:eras -->')) {
    md = md.replace(/<!-- sync:eras -->[\s\S]*?<!-- \/sync:eras -->/, () => block);
  } else {
    const { ls, end } = section('## 四个阶段');
    ls.splice(end, 0, block, '');
    md = ls.join('\n');
  }
}

// ---------- 数据线索 ----------
{
  const w = metrics.wau.points;
  replaceTable('### ChatGPT 周活跃用户（百万）', ['时间', '周活跃用户（百万）'], w.map((p) => [p.month, String(p.value)]));
  const srcLine = w.map((p) => `${p.month} ${/^https?:/.test(p.source) ? `[${host(p.source)}](${p.source})` : p.source}`).join('；');
  replaceOnce(/^来源依次为[^\n]*$|^来源：2023-11[^\n]*$/m, () => `来源：${srcLine}。${metrics.wau.note}`);

  const v = metrics.valuations.points;
  const qual = (p) => (p.pending ? '（洽谈中，投前）' : p.reported ? '（据报道）' : p.secondary ? '（老股转让）' : p.currency === 'HKD' ? '（IPO 市值，港元）' : '');
  replaceTable('### 估值里程碑（投后，十亿美元）', ['日期', '公司', '估值', '来源'], v.map((p) => [p.date, `${p.company}${qual(p)}`, String(p.value), esc(p.source)]));

  const pr = metrics.prices.points;
  replaceTable('### API 价格（美元 / 百万 token，输入 / 输出）', ['日期', '模型', '输入', '输出', '来源'], pr.map((p) => [p.date, p.model, money(p.input), money(p.output), esc(p.source)]));
}

// ---------- 当年的预测 ----------
{
  const rows = predictions.map((p) => [
    `${p.date}<br>**${esc(p.who)}**<br>[${esc(p.sourceLabel)}](${p.source})`,
    esc(p.quote),
    p.zh ? esc(p.zh) : p.context ? `（中文原文；${esc(p.context)}）` : '（中文原文）',
    `**${p.verdict}**<br>${esc(p.reason)}`,
  ]);
  replaceTable('### 当年的预测', ['日期 / 人物', '原话', '中文', '结果'], rows);
  const c = (v) => predictions.filter((p) => p.verdict === v).length;
  // 底稿里原来写的是“尚无定论 N 条”，判定拆成“未到期 / 无法检验”以后两种写法都认，写回新的
  replaceOnce(/说中 \d+ 条，部分说中 \d+ 条，说错 \d+ 条，(?:尚无定论 \d+ 条|未到期 \d+ 条，无法检验 \d+ 条)/, () => `说中 ${c('说中')} 条，部分说中 ${c('部分说中')} 条，说错 ${c('说错')} 条，未到期 ${c('未到期')} 条，无法检验 ${c('无法检验')} 条`);
  replaceOnce(/2022–2024 年的 \d+ 条公开预测/, () => `2022–2024 年的 ${predictions.length} 条公开预测`);
}

// ---------- 同步说明 ----------
if (!md.includes('- 网站数据同步：')) {
  replaceOnce(/^- 导出日期：.*$/m, (l) => `${l}\n- 网站数据同步：时间线、四个阶段、数据线索与当年的预测几张表由网站数据（src/data/*.yaml）生成，运行 \`npm run sync:md\` 更新；其余章节手工维护。`);
}

writeFileSync(MD, md);
console.log(`已同步 ${MD}：${N} 件事、${predictions.length} 条预测`);
