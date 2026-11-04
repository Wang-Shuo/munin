// 一次性导入：把《AI四年-大事记.md》解析成结构化数据。
// 用法：node scripts/import-md.mjs [源文件] [--out 目录]
// 导入完成后，src/data/*.yaml 才是唯一数据源；之后的更新请直接编辑 YAML，不要再跑本脚本覆盖。
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const args = process.argv.slice(2);
const src = resolve(args.find((a) => !a.startsWith('--')) ?? 'AI四年-大事记.md');
const outIdx = args.indexOf('--out');
const outDir = resolve(outIdx >= 0 ? args[outIdx + 1] : 'scripts/.import');

const md = readFileSync(src, 'utf8');
const lines = md.split('\n');

/** 取某个标题下第一张表格的数据行 */
function tableAfter(heading) {
  const start = lines.findIndex((l) => l.trim() === heading);
  if (start < 0) throw new Error(`找不到标题：${heading}`);
  const rows = [];
  let inTable = false;
  for (let i = start + 1; i < lines.length; i++) {
    const l = lines[i];
    if (l.startsWith('#')) break;
    if (l.startsWith('|')) {
      inTable = true;
      rows.push(l);
    } else if (inTable && l.trim() === '') {
      break;
    }
  }
  // 去掉表头与分隔行
  return rows.slice(2).map(splitRow);
}

/** 按未转义的 | 切分表格行 */
function splitRow(row) {
  const cells = [];
  let cur = '';
  for (let i = 1; i < row.length; i++) {
    const ch = row[i];
    if (ch === '\\' && row[i + 1] === '|') {
      cur += '|';
      i++;
    } else if (ch === '|') {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  return cells;
}

const linkRe = /\[([^\]]+)\]\(([^)]+)\)/g;
const links = (s) => [...s.matchAll(linkRe)].map((m) => ({ label: m[1], url: m[2] }));
const strip = (s) => s.replace(/\*\*/g, '').trim();

function tsToSeconds(t) {
  const parts = t.split(':').map(Number);
  return parts.reduce((acc, v) => acc * 60 + v, 0);
}

// ---------- 时间线 ----------
const timelineRows = tableAfter('## 时间线');
const events = timelineRows.map((cells, i) => {
  const [date, body, category, stage, sources] = cells;
  const parts = body.split('<br>');
  const head = strip(parts[0]);
  const segs = head.split(' · ');
  const title = segs[0].trim();
  const flags = segs.slice(1);
  const core = flags.some((f) => f.includes('核心时刻'));
  const unknownFlags = flags.filter((f) => !f.includes('核心时刻') && !/视频素材 \d+ 条/.test(f));
  if (unknownFlags.length) console.warn(`#${i + 1} 未识别的标记：`, unknownFlags);
  let summary = '';
  let verify = '';
  for (const p of parts.slice(1)) {
    const t = p.trim();
    if (t.startsWith('⚠️')) verify = t.replace(/^⚠️\s*待核实[:：]\s*/, '');
    else summary += (summary ? ' ' : '') + t;
  }
  return {
    id: i + 1,
    date,
    title,
    summary,
    category,
    stage,
    core,
    ...(verify ? { verify } : {}),
    sources: links(sources),
  };
});

// ---------- 核心时刻清单（主片骨架）：主视频 + 时间点 + 旁白 ----------
const coreRows = tableAfter('### 核心时刻清单（T = Max 实录）');
const coreExtras = {};
for (const cells of coreRows) {
  const [, ev, , , material, , narration] = cells;
  const m = ev.match(/^#(\d+)\s*·/);
  if (!m) continue; // T1–T4 实录与结尾，不属于时间线事件
  const id = Number(m[1]);
  const [vLink] = links(material);
  const inout = (material.split('入出点：')[1] ?? '').replace(/<br>.*/, '').trim();
  // “待定位（全长 1:10）”“全片 1:04 内取 10 秒”里的时间是片长，不是入点
  const tsMatch = /待定位|全片|全长/.test(inout) ? null : inout.match(/(\d+:\d{2}(?::\d{2})?)/);
  const note = narration.split('<br>')[0].trim();
  coreExtras[id] = {
    note,
    ...(vLink && /youtube\.com/.test(vLink.url)
      ? {
          video: {
            title: vLink.label.replace(/\\\|/g, '|'),
            url: vLink.url,
            ...(tsMatch ? { t: tsToSeconds(tsMatch[1]), at: inout } : {}),
          },
        }
      : {}),
  };
}

// ---------- 视频素材表：每个事件挑一条低风险官方视频 ----------
const videoRows = tableAfter('## 视频素材');
const videosByKey = {};
for (const cells of videoRows) {
  const [evCell, material, uploadDur, tsCell, risk] = cells;
  const [date, ...rest] = evCell.split('<br>');
  const title = strip(rest.join(' '));
  const [vLink] = links(material);
  if (!vLink) continue;
  const channel = (material.split('<br>')[1] ?? '').replace(/^.*·\s*/, '').trim();
  const riskLevel = (risk.match(/\*\*(低|中|高)\*\*/) ?? [])[1] ?? '';
  const tsMatch = tsCell.match(/(?:^|[^\d:])(\d{1,2}:\d{2}(?::\d{2})?)/);
  const duration = (uploadDur.split('/')[1] ?? '').trim();
  const key = `${date.trim()}|${title}`;
  (videosByKey[key] ??= []).push({
    title: vLink.label.replace(/\\\|/g, '|'),
    url: vLink.url,
    channel,
    duration,
    risk: riskLevel,
    ...(tsMatch ? { t: tsToSeconds(tsMatch[1]) } : {}),
  });
}

let matchedVideo = 0;
for (const e of events) {
  const extra = coreExtras[e.id];
  if (extra?.note) e.note = extra.note;
  if (extra?.video) {
    e.video = extra.video;
  } else {
    const cands = (videosByKey[`${e.date}|${e.title}`] ?? []).filter(
      (v) => v.risk === '低' && /youtube\.com\/watch/.test(v.url),
    );
    if (cands[0]) {
      const v = cands[0];
      e.video = { title: v.title, url: v.url, ...(v.t ? { t: v.t } : {}) };
    }
  }
  if (e.video) matchedVideo++;
}

// ---------- 数据线索 ----------
const wau = tableAfter('### ChatGPT 周活跃用户（百万）').map(([month, v]) => ({ month, value: Number(v) }));
const valuations = tableAfter('### 估值里程碑（投后，十亿美元）').map(([date, company, value, source]) => ({
  date,
  company,
  value: Number(value),
  source,
}));
const prices = tableAfter('### API 价格（美元 / 百万 token，输入 / 输出）').map(([date, model, input, output, source]) => ({
  date,
  model,
  input: Number(input),
  output: Number(output),
  source,
}));

// ---------- 预测 ----------
const predictions = tableAfter('### 当年的预测').map((cells) => {
  const [who, quote, zh, result] = cells;
  const [date, nameRaw, srcRaw] = who.split('<br>');
  const [src] = links(srcRaw ?? '');
  const verdictMatch = result.match(/^\*\*(说中|部分说中|说错|未到期|无法检验|尚无定论)\*\*/);
  return {
    date: date.trim(),
    who: strip(nameRaw),
    quote: quote.trim(),
    zh: zh.trim() === '（中文原文）' ? '' : zh.trim(),
    ...(zh.includes('（中文原文；') ? { context: zh.trim().replace(/^（中文原文；|）$/g, '') } : {}),
    verdict: verdictMatch?.[1] ?? '',
    reason: result.replace(/^\*\*[^*]+\*\*<br>/, '').trim(),
    source: src ? { label: src.label, url: src.url } : null,
  };
});

mkdirSync(outDir, { recursive: true });
writeFileSync(resolve(outDir, 'events.json'), JSON.stringify(events, null, 2));
writeFileSync(resolve(outDir, 'metrics.json'), JSON.stringify({ wau, valuations, prices }, null, 2));
writeFileSync(resolve(outDir, 'predictions.json'), JSON.stringify(predictions, null, 2));
console.log(
  `事件 ${events.length} 条（核心 ${events.filter((e) => e.core).length}，待核实 ${events.filter((e) => e.verify).length}，带视频 ${matchedVideo}）；` +
    `预测 ${predictions.length} 条；周活 ${wau.length} 点；估值 ${valuations.length} 点；价格 ${prices.length} 点 → ${outDir}`,
);
