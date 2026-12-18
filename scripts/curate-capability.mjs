// 用本地保存的原始材料复算。构建不联网，仓库只保留达标纪录和同一配置下的五组对照。
// ARC https://arcprize.org/leaderboard 的网页源文件（不是运行脚本后的 DOM）
// OSWorld https://osworld-v2.xlang.ai/static/data/leaderboard/official-results.json
// node scripts/curate-capability.mjs leaderboard.html official-results.json 2026-12-18
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const [arcFile, osFile, asOf] = process.argv.slice(2);
assert.match(asOf || '', /^\d{4}-\d{2}-\d{2}$/, 'Provide the ARC snapshot date as YYYY-MM-DD');
const html = readFileSync(arcFile, 'utf8');
// 仅读取官网下发的 JSON，不执行网页脚本。官网改版时停止生成并人工复核。
const payload = [...html.matchAll(/<script[^>]*>self\.__next_f\.push\((\[1,.*?\])\)<\/script>/gs)]
  .map(match => JSON.parse(match[1])[1]).join('');
const line = payload.split('\n').find(line => line.includes('"groups":['));
assert(line, 'Missing ARC leaderboard groups');
let groups;
JSON.parse(line.slice(line.indexOf(':') + 1), (key, value) => {
  if (key === 'groups') groups = value;
  return value;
});
const arc = [];
for (const threshold of [80, 85, 90]) {
  const monthly = new Map();
  for (const group of groups) {
    if (group.provider.id === 'Human' || !group.releaseDate || group.releaseDate.slice(0, 10) > asOf) continue;
    const month = group.releaseDate.slice(0, 7);
    for (const item of group.rows) {
      // 该列还包含仅供参照的竞赛成绩，必须核对底层题集。
      const test = item.evaluations?.v2_Semi_Private;
      if (test?.datasetId !== 'v2_Semi_Private' || !test.display || !(test.score >= threshold / 100)) continue;
      const cost = test.costPerTask;
      if (!Number.isFinite(cost) || cost <= 0 || cost >= (monthly.get(month)?.cost ?? Infinity)) continue;
      const source = new URL(test.resultsUrl || '/leaderboard', 'https://arcprize.org').href;
      const model = group.name.replace(/ \(\d+\/\d+\)$/, '');
      monthly.set(month, { month, threshold, model, effort: item.effort === '—' ? '' : item.effort,
        score: Number((100 * test.score).toFixed(2)), cost, source });
    }
  }
  assert(monthly.size, 'No qualifying ARC records at ' + threshold);
  let best = Infinity;
  for (const month of [...monthly.keys()].sort()) {
    const point = monthly.get(month);
    if (point.cost >= best) continue;
    best = point.cost;
    arc.push(point);
  }
}
const os = JSON.parse(readFileSync(osFile, 'utf8'));
assert.equal(os.benchmarkVersion, 'OSWorld 2.0');
const spec = { model: 'Claude Opus 5', releaseVersion: 'v2.1', datasetScope: 'full', stepBudget: 500, toolSetting: 'batch tool' };
const results = os.results.filter(r => r.official && Object.entries(spec).every(([k, v]) => r[k] === v));
const computer = ['low', 'medium', 'high', 'xhigh', 'max'].map(effort => {
  const matching = results.filter(row => row.reasoning === effort);
  assert.equal(matching.length, 1, 'Expected one OSWorld record for ' + effort);
  const { partialScore: partial, binaryAccuracy: complete, outputTokensPerTask } = matching[0];
  assert([partial, complete].every(v => Number.isFinite(v) && v >= 0 && v <= 100));
  return { effort, partial, complete, outputTokensPerTask };
});
console.log(JSON.stringify({ arc: { asOf, points: arc }, computer: { asOf: os.updatedAt, ...spec, points: computer } }, null, 2));
