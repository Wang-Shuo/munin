// 仅提示需要人工对照原文的措辞，不联网、不据此判定正误，也不阻止发布。
// node scripts/check-editorial-risk.mjs [311 69 …]  或  node scripts/check-editorial-risk.mjs --core
import { readFileSync } from 'node:fs';
import YAML from 'yaml';

const load = name => YAML.parse(readFileSync(new URL('../src/data/' + name, import.meta.url), 'utf8'));
const events = load('events.yaml');
const translations = new Map(load('en/events.yaml').map(e => [e.id, e]));
const args = process.argv.slice(2);
const ids = new Set(args.filter(arg => arg !== '--core').map(Number));
for (const id of ids) {
  if (!events.some(e => e.id === id)) throw new Error('请输入有效的事件编号，例如 69 311 或 --core');
}

// 标题也要检查。引文、视频标题和核实提示原样保留。已注明归属的说法仍可能需要复核。
const rules = [
  ['因果归属', /引发|引爆|触发|掀起|导致|推动了|促使|受.{1,18}冲击|游说下|\b(?:sparked|ignited|triggered|caused|drove|led to|set off|prompted|lobbying)\b/i],
  ['首创或排名范围', /全球首|史上|首[个家部破]|首次(?!公开发行)|第一[家股名次]|最大|最强|最快|最早的|登顶|超越|\b(?:world[’']s first|first[- ]ever|first (?:company|chipmaker|time)|largest|biggest|fastest|strongest|record[- ]breaking|outperformed)\b/i],
  ['个人或法律主张', /调查|指控|被诉|起诉|游说|获批|泄露|外泄|泄密|国安|国家安全|禁令|裁定|判决|和解|败诉|胜诉|封杀|\b(?:alleged|sued|lawsuit|ruling|injunction|settlement|leaked|investigation|national security|blacklist)\b/i],
  ['主观评价', /爆红|震撼|轰动|惊艳|史诗级|改写.{0,5}格局|遥遥领先|暴打|碾压|断崖式|\b(?:game.changing|revolutionized|unprecedented|dramatic|historic leap)\b/i],
];
let scanned = 0;
let flagged = 0;
for (const e of events) {
  if ((args.includes('--core') && !e.core) || (ids.size && !ids.has(e.id))) continue;
  scanned++;
  const matches = [];
  for (const [lang, entry] of [['zh', e], ['en', translations.get(e.id)]]) {
    for (const field of ['title', 'summary', 'note', 'dateNote']) {
      const value = entry?.[field];
      if (!value) continue;
      for (const [rule, pattern] of rules) {
        const hit = value.match(pattern);
        if (hit) matches.push(lang + '.' + field + ' ' + rule + '「' + hit[0] + '」');
      }
    }
  }
  if (!matches.length) continue;
  flagged++;
  console.log('#' + e.id + ' ' + e.title + '（' + e.sources.length + ' 个来源）\n  ' + matches.join('、'));
}
console.log('检查 ' + scanned + ' 条，提示复核 ' + flagged + ' 条。请逐句核对主体、比较范围和时间，未命中不代表事实已核实。');
