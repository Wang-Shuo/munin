// 从构建结果校验每一期。允许最新版本继续修订，但旧链接必须重现当时的数据、样本和口径。
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parse } from 'parse5';
import { chartSignal, sha256 } from './edition-signal.mjs';

export function checkEditions({ read, origin, elements, attr, text }) {
  const dir = 'src/data/chart-editions/';
  const files = readdirSync(dir).filter(file => file.endsWith('.json'));
  assert(files.length, '缺少图表版本清单');
  const nodesOf = html => [...elements(parse(html))];
  const has = key => n => attr(n, key) !== undefined;
  const by = (key, value) => n => attr(n, key) === value;
  const href = n => attr(n, 'href');
  const hasClass = name => n => attr(n, 'class')?.split(/\s+/).includes(name);
  let charts = 0;
  for (const file of files) {
    const issue = JSON.parse(readFileSync(dir + file, 'utf8'));
    const { date } = issue;
    assert.equal(file, date + '.json');
    for (const lang of ['zh', 'en']) {
      const prefix = lang === 'zh' ? '' : '/en';
      const data = prefix + '/data/editions/' + date + '/';
      const raw = read(data + 'metrics.json');
      assert.equal(sha256(raw), issue.json[lang], data + '指标文件已改写');
      const metrics = JSON.parse(raw);
      assert.equal(Object.keys(metrics).length, Object.keys(issue.charts).length, data + '图表数不符');
      for (const [slug, chart] of Object.entries(issue.charts)) {
        const message = data + slug;
        const live = prefix + '/data/' + slug + '/';
        const fixed = message + '/';
        const embed = prefix + '/embed/editions/' + date + '/' + slug + '/';
        const record = chart[lang];
        const points = metrics[chart.key].points;
        assert.equal(sha256(read(message + '.csv')), record.csv, message + ' CSV 已改写');
        const checkSnapshot = (html, path) => {
          const signal = chartSignal(html);
          assert.deepEqual(signal.ids, chart.ids, path + ' 读数标识已改变');
          assert.equal(signal.rows, points.length, path + ' 样本行数不符');
          assert.equal(signal.hash, record.readings, path + ' 图中口径或读数与存档不符');
          return signal;
        };
        for (const path of [fixed, embed]) {
          const html = read(path + 'index.html');
          const signal = checkSnapshot(html, path);
          const nodes = nodesOf(html);
          assert.equal(attr(nodes.find(has('data-chart')), 'data-fixed-date'), date, path);
          assert.match(attr(nodes.find(by('name', 'robots')), 'content'), /noindex/, path);
          assert.equal(href(nodes.find(by('rel', 'canonical'))), origin + live, path);
          assert.equal(nodes.filter(has('data-version-choice')).length, 0, path);
          assert(!nodes.some(n => n.tagName === 'nav' || has('data-search-open')(n)), path + ' 存档不加载站点导航');
          for (const script of nodes.filter(n => n.tagName === 'script')) {
            const src = attr(script, 'src') ?? '';
            assert.equal(new URL(src, origin).origin, origin, path + ' 不应加载外站脚本');
            assert(!/gtag\(|googletagmanager|\/Base\.astro/.test(src + text(script)), path + ' 不应加载跟踪器或通用导航');
          }
          const sources = nodes.filter(hasClass('chart-src')).map(cell => href([...elements(cell)].find(n => n.tagName === 'a')));
          assert.deepEqual(sources, points.map(p => p.source), path + ' 来源表与存档不符');
          if (path === embed) {
            assert.equal(href(nodes.find(has('data-chart-link'))), origin + fixed + '#chart', path + ' 署名应回到同一版本');
            continue;
          }
          assert.equal(signal.citation, record.citation, path + ' 引用口径被改写');
          assert.deepEqual(nodes.filter(has('data-chart-file')).map(href), [message + '.csv', data + 'metrics.json'], path);
          for (const kind of ['citation', 'link', 'embed']) {
            const button = nodes.find(by('data-copy-kind', kind));
            const target = origin + (kind === 'embed' ? embed : fixed);
            assert.equal(attr(button, 'data-copy-url'), target, path);
            assert(attr(button, 'data-copy').includes(target), path);
          }
        }

        const html = read(live + 'index.html');
        const nodes = nodesOf(html);
        const match = attr(nodes.find(has('data-chart')), 'data-match-date');
        assert.equal(nodes.some(has('data-version-choice')), !!match, live + ' 分享选项与版本状态不符');
        assert(nodes.some(n => href(n)?.split('#')[0] === fixed), live + ' 缺少过往版本 ' + date);
        if (match === date) {
          checkSnapshot(html, live);
          assert.equal(sha256(read(prefix + '/data/' + slug + '.csv')), record.csv, live);
          assert.deepEqual(JSON.parse(read(prefix + '/data/metrics.json'))[chart.key], metrics[chart.key], live);
        }
        charts++;
      }
    }
  }
  console.log('✓ ' + files.length + ' 期图表存档，' + charts + ' 张双语图表和对应嵌入页的读数、出处与下载一致');
}
