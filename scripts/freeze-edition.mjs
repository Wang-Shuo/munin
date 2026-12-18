// 手动执行一次。先构建、核对再运行 node scripts/freeze-edition.mjs YYYY-MM-DD。
// 可以接续已发布的同版 CSV，不能覆盖档案或把同一天的更改混到旧版。
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { chartSignal, sha256 } from './edition-signal.mjs';

const [, , date, build = 'dist'] = process.argv;
assert(/^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(date).toISOString().slice(0, 10) === date, '请指定存档日期 YYYY-MM-DD');
const target = 'src/data/chart-editions/' + date + '.json';
assert(!existsSync(target), '已发布的日期版不能覆盖，请另选日期');
const read = file => readFileSync(join(build, file), 'utf8');
const pending = new Map();
const plan = (path, data) => {
  if (existsSync(path)) assert.equal(sha256(readFileSync(path)), sha256(data), '已存档数据不可改写 ' + path);
  else pending.set(path, data);
};

const catalog = JSON.parse(read('data/chart-index.json'));
const manifest = { date, json: {}, charts: {} };
for (const lang of ['zh', 'en']) {
  const base = lang === 'zh' ? 'data/' : 'en/data/';
  const dir = 'public/' + base + 'editions/' + date + '/';
  const json = read(base + 'metrics.json');
  const metrics = JSON.parse(json);
  manifest.json[lang] = sha256(json);
  plan(dir + 'metrics.json', json);
  for (const { slug, anchor, title } of catalog) {
    const keys = Object.keys(metrics).filter(key => metrics[key].title === title[lang]);
    assert.equal(keys.length, 1, '找不到唯一的指标 ' + slug);
    const key = keys[0];
    const metric = metrics[key];
    assert(metric.checkedOn <= date && metric.coverage.last <= date, '记录或核对日期晚于存档日期 ' + slug);
    const page = chartSignal(read(base + slug + '/index.html'));
    assert(page.citation && page.rows === metric.points.length, '请先核对图表与导出数据 ' + slug);
    assert.equal(page.ids.length, anchor === 'usage' ? 0 : page.rows);
    const chart = manifest.charts[slug] ??= { key, anchor, ids: page.ids };
    assert.equal(chart.key, key);
    assert.deepEqual(chart.ids, page.ids, '中英样本标识不一致 ' + slug);
    const csv = read(base + slug + '.csv');
    chart[lang] = { csv: sha256(csv), readings: page.hash, citation: page.citation };
    plan(dir + slug + '.csv', csv);
  }
}
assert(catalog.length > 0 && catalog.length === Object.keys(manifest.charts).length);
plan(target, JSON.stringify(manifest, null, 2) + '\n');
for (const [file, data] of pending) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, data, { flag: 'wx' });
}
console.log('已存档 ' + date + '，共 ' + catalog.length + ' 张中英文图表。重新构建并运行 npm run check:reader 以检验版本页与嵌入。');
