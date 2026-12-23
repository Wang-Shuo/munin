// 对照构建产物。目录、图表、下载与机器可读摘要应指向同一批带出处的记录。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stablePointIds } from '../src/lib/point-keys.mjs';

const registry = JSON.parse(readFileSync('src/data/point-registry.json', 'utf8'));

// 中文下载带 BOM，备注可含逗号、双引号和换行。
function parseCsv(csv, path) {
  const data = csv.replace(/^\uFEFF/, '').replace(/\r?\n?$/, '\n');
  const field = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r?\n)/y;
  const rows = [];
  let row = [];
  while (field.lastIndex < data.length) {
    const match = field.exec(data);
    assert(match, path + ' CSV 格式错误，记录 ' + (rows.length + 1));
    row.push(match[1]?.replaceAll('""', '"') ?? match[2]);
    if (match[3] === ',') continue;
    assert(!rows.length || row.length === rows[0].length, path + ' CSV 列数有误');
    rows.push(row);
    row = [];
  }
  return rows;
}

const required = {
  usage: 'chatgpt-usage', wau: 'chatgpt-users', china: 'china-generative-ai',
  computer: 'computer-task-completion', horizon: 'ai-time-horizon', context: 'model-context-windows',
  arc: 'arc-agi-cost', prices: 'llm-api-pricing', valuations: 'ai-valuations', compute: 'nvidia-datacenter-revenue',
};

// 不固定总条数、最新日期或纪录值。新增月份和新低价同样按各自的口径核对。
function checkMeasures(key, metric, rows, stats, en, displayed) {
  const { points, asOf } = metric;
  const last = points.at(-1);
  const checkRows = fields => assert.deepEqual(rows, points.map(p => fields(p).map(String)), key + ' CSV 和 JSON 的字段不一致');
  if (key === 'wau') checkRows(p => [p.month, p.value, p.source, p.qualifier ?? '']);
  if (key === 'context') checkRows(p => [p.date, p.vendor, p.model, p.tokens, p.sourceNote ?? '', p.source]);
  if (key === 'prices') checkRows(p => [p.date, p.vendor, p.model, p.input, p.output, p.sourceNote ?? '', p.source, p.tierLimit ?? '']);
  if (key === 'valuations') {
    const basis = { closed: 'post_money', reported: 'unspecified', secondary: 'secondary', pending: 'pre_money' };
    checkRows(p => {
      const status = ['pending', 'secondary', 'reported'].find(flag => p[flag]) ?? 'closed';
      return [p.date, p.company, p.value, p.currency ?? 'USD', status, p.sourceNote ?? '', p.source, p.basis ?? basis[status]];
    });
  }
  if (key === 'horizon') {
    let max50 = -Infinity, max80 = -Infinity;
    for (const p of points) {
      assert.equal(p.p50RecordOrTie, p.p50 >= max50, p.model + ' 50% 纪录');
      assert.equal(p.p80RecordOrTie, p.p80 >= max80, p.model + ' 80% 纪录');
      assert.equal(!!p.sota, p.p50 > max50, p.model + ' 前沿标记的口径需要复核');
      max50 = Math.max(max50, p.p50);
      max80 = Math.max(max80, p.p80);
    }
    checkRows(p => [p.date, p.vendor, p.model, p.p50, p.p80, !!p.sota, p.source,
      p.sourceNote ?? '', p.p50RecordOrTie, p.p80RecordOrTie]);
  }
  if (key === 'compute') {
    for (const [i, p] of points.entries()) {
      const prior = points[i - 4];
      assert.equal(p.share, Math.round(1000 * p.datacenter / p.total) / 10);
      assert.equal(p.yoy, prior ? Math.round(1000 * (p.datacenter / prior.datacenter - 1)) / 10 : null);
    }
    checkRows(p => [p.quarter, p.date, p.datacenter, p.total, p.share, p.source, p.yoy ?? '']);
  }
  if (key === 'usage') {
    const shares = p => [p.guidance, p.writing, p.multimedia, p.information, p.technical, p.expression, p.other];
    checkRows(p => [p.month, ...shares(p), p.source, metric.version]);
    for (const p of points) {
      const values = shares(p);
      assert(values.every(v => Number.isFinite(v) && v >= 0 && v <= 100) &&
        Math.abs(values.reduce((a, b) => a + b, 0) - 100) <= 0.35, '消息占比合计有误 ' + p.month);
    }
    assert.equal(stats.get(''), last.guidance + '%', '默认读数应为实用建议占全部消息的比例');
  }
  if (key === 'china') {
    checkRows(p => [p.month, p.rate, p.users, p.qualifier ?? '', p.method, p.source]);
    const bound = points.find(p => p.month === '2026-06');
    assert(bound?.method === 'estimate' && bound.qualifier === 'over' && bound.rate === 50 && bound.users === 700,
      'CNNIC 2026 年 6 月的平台测算仅给出两个下限');
    const sept = points.find(p => p.month === '2026-09');
    assert(sept?.method === 'unconfirmed' && !sept.qualifier && sept.rate === 50.6 && sept.users === 711,
      'CNNIC 2026 年 9 月披露了人数和普及率，统计方法仍待确认');
    assert(displayed[points.indexOf(sept)].includes(en ? 'Method unconfirmed' : '抽样方法待核实'));
    const prefix = last.qualifier === 'over' ? (en ? 'Over ' : '超 ') : '';
    assert.equal(stats.get('rate'), prefix + last.rate + '%', '普及率限定有误');
    assert.equal(stats.get('users'), prefix + (en ? last.users + 'M' : last.users / 100 + ' 亿'), '用户规模或限定有误');
  }
  if (key === 'computer') {
    const { model, releaseVersion, datasetScope, stepBudget, toolSetting } = metric;
    checkRows(p => [asOf, model, releaseVersion, datasetScope, stepBudget, toolSetting, p.effort,
      p.partial, p.complete, p.outputTokensPerTask, p.source]);
    assert(model && releaseVersion === 'v2.1' && datasetScope === 'full' && stepBudget === 500 &&
      toolSetting === 'batch tool', 'OSWorld 评测条件有变化，请同步核实图注和比较口径');
    assert.equal(new Set(points.map(p => p.effort)).size, points.length, 'OSWorld 推理强度重复');
    for (const effort of ['low', 'medium', 'high', 'xhigh', 'max']) assert(stats.has(effort), 'OSWorld 缺少 ' + effort);
    for (const [i, p] of points.entries()) {
      assert(Number.isFinite(p.outputTokensPerTask) && p.outputTokensPerTask > 0, 'OSWorld 每题输出 token 有误 ' + p.effort);
      assert(p.complete >= 0 && p.complete <= p.partial && p.partial <= 100, 'OSWorld 部分得分或完成率有误 ' + p.effort);
      assert(displayed[i].includes(p.outputTokensPerTask.toLocaleString('en-US')), '表格缺少每题平均输出量 ' + p.effort);
      assert.equal(stats.get(p.effort), p.complete.toFixed(2) + '%', '应显示完整完成率 ' + p.effort);
    }
  }
  if (key === 'arc') {
    assert.equal(metric.dataset, 'v2_Semi_Private', 'ARC 评测题集变化');
    checkRows(p => [p.month, p.threshold, p.model, p.effort, p.score, p.cost, metric.dataset, asOf, p.source]);
    const records = new Map();
    for (const p of points) {
      const prior = records.get(p.threshold);
      assert(p.score >= p.threshold && p.score <= 100 && p.month <= asOf.slice(0, 7) &&
        Number.isFinite(p.cost) && p.cost > 0 && (!prior || (p.month > prior.month && p.cost < prior.cost)),
        'ARC 必须达到门槛并刷新每题最低费用 ' + p.threshold + '% ' + p.month);
      records.set(p.threshold, p);
    }
    for (const threshold of [80, 85, 90]) assert(records.has(threshold), '缺少 ARC 门槛 ' + threshold);
    for (const [threshold, { cost }] of records) {
      assert.equal(stats.get(String(threshold)), '$' + cost.toFixed(cost >= 1 ? 2 : 3), 'ARC 达标成本有误 ' + threshold);
    }
  }
}

export function checkDatasets({ pages, read, origin, elements, attr, text, llms, notes }) {
  const byClass = (nodes, name) => nodes.filter(n => attr(n, 'class')?.split(' ').includes(name));
  const values = (nodes, name) => byClass(nodes, name).map(n => text(n).trim());
  const hrefs = nodes => nodes.filter(n => n.tagName === 'a').map(n => attr(n, 'href'));
  const sources = nodes => byClass(nodes, 'chart-src').map(n => hrefs([...elements(n)])[0]);
  const lines = llms.split('\n');
  const zhSources = new Map();
  const zhIds = new Map();
  const catalog = [];
  for (const base of ['/data/', '/en/data/']) {
    const en = base === '/en/data/';
    const directory = pages.get(base);
    assert(directory, base + ' 缺少年鉴 Dataset');
    const { page, nodes } = directory;
    const metrics = JSON.parse(read(base + 'metrics.json'));
    const byTitle = new Map(Object.entries(metrics).map(([key, m]) => [m.title, key]));
    const total = Object.values(metrics).reduce((sum, m) => sum + m.points.length, 0);
    const previews = nodes.filter(n => attr(n, 'data-preview'));
    const chapters = [...new Set(previews.map(n => n.parentNode))];
    const toc = byClass(nodes, 'dt-toc')[0];
    assert(toc && chapters.length >= 4, base + ' 年鉴章节不完整');
    assert.deepEqual(hrefs([...elements(toc)]), chapters.map(n => hrefs([...elements(n)])[0]), base + ' 章节未指向首图');
    if (en) for (const chapter of chapters) {
      assert(lines.includes('### ' + attr(chapter, 'aria-label')), 'llms.txt 缺少年鉴章节');
    }
    assert.equal(previews.length, page.hasPart.length, base + ' 索引与结构化数据条目数量不同');
    assert.equal(previews.length, Object.keys(metrics).length, base + ' 目录与 JSON 数据集数量不同');
    assert.deepEqual(values(nodes, 'dt-meta')[0]?.match(/\d+/g)?.map(Number).slice(0, 2), [previews.length, total],
      base + ' 目录图表或记录数有误');
    assert(page.distribution.some(d => d.contentUrl === origin + base + 'metrics.json'), base + ' 缺少 JSON 下载');
    const downloads = hrefs([...elements(nodes.find(n => attr(n, 'id') === 'open-data'))]);
    const listed = new Map();
    for (const [i, part] of page.hasPart.entries()) {
      const key = byTitle.get(part.name);
      assert(key && !listed.has(key), base + ' 无法对应唯一数据集 ' + part.name);
      const slug = new URL(part.url).pathname.split('/').at(-2);
      const path = base + slug + '/', csv = base + slug + '.csv';
      listed.set(key, slug);
      const detail = pages.get(path);
      assert(detail && part.url === origin + path && part['@id'] === detail.page['@id'], path + ' 详情与目录不符');
      const anchor = attr(previews[i], 'data-preview');
      assert.equal(attr(previews[i], 'href'), '#' + anchor, path + ' 目录锚点有误');
      const target = nodes.find(n => attr(n, 'id') === anchor);
      assert(target, path + ' 缺少年鉴图表区块 ' + anchor);
      const section = [...elements(target)];
      const links = hrefs(section);
      assert(links.includes(path) && links.includes(csv) && hrefs(detail.nodes).includes(base + '#' + anchor),
        path + ' 年鉴、详情或 CSV 链接错位');
      for (const url of [base + 'metrics.json', csv]) {
        assert(detail.page.distribution.some(d => d.contentUrl === origin + url) && hrefs(detail.nodes).includes(url),
          path + ' 下载地址与结构化数据不一致 ' + url);
      }
      const metric = metrics[key];
      if (key === 'china') {
        const report = JSON.parse(read(base + 'events.json')).find(e => e.id === 353);
        const sept = metric.points.find(p => p.month === '2026-09');
        assert.equal(report.date, '2026-12-23');
        assert(metric.sourceDate >= report.date, 'CNNIC 报告发布日期晚于来源日期');
        assert.equal(sept.source, report.sources[0], 'CNNIC 数据和档案应引用同一篇报道');
        const entry = byClass(detail.nodes, 'ds-events').flatMap(list => [...elements(list)]).find(n =>
          n.tagName === 'li' && hrefs([...elements(n)]).includes((en ? '/en' : '') + '/chronicle/#e353'));
        assert(entry && hrefs([...elements(entry)]).includes(sept.source) && text(entry).includes('50.6%'),
          '中国生成式 AI 详情缺少 9 月读数、发布档案或报道');
      }
      if (key === 'valuations') {
        // 同一家公司有媒体报道、洽谈、已完成三种状态。带下限的洽谈不能成为精确样本。
        const events = JSON.parse(read(base + 'events.json'));
        const talks = events.find(e => e.id === 230);
        const news = events.find(e => e.id === 330);
        assert.equal(news.prev?.id, talks.id, '后续披露缺少洽谈背景');
        const observations = metric.points.filter(p => p.company === 'Perplexity');
        assert(!observations.some(p => p.date === talks.date), '不能把洽谈门槛当成已完成估值');
        const related = byClass(detail.nodes, 'ds-events').flatMap(list => [...elements(list)]).filter(n => n.tagName === 'li');
        for (const [id, value] of [[164, 20], [330, 35]]) {
          const event = events.find(e => e.id === id);
          const entries = observations.filter(p => p.date === event.date);
          assert.equal(entries.length, 1, 'Perplexity 应有唯一对应记录 #' + id);
          assert.equal(entries[0].value, value);
          assert.equal(entries[0].source, event.sources[0]);
          assert(event.title.includes(en ? '$' + value + ' billion' : value * 10 + ' 亿美元'),
            '档案标题与估值图读数不符 #' + id);
          assert.deepEqual(observations.filter(p => p.source === event.sources[0]), entries);
          const eventLink = (en ? '/en' : '') + '/chronicle/#e' + id;
          const entry = related.find(li => hrefs([...elements(li)]).includes(eventLink));
          assert(entry && hrefs([...elements(entry)]).includes(event.sources[0]) && text(entry).includes(en ? '$' + value + 'B' : value * 10 + ' 亿美元'),
            '估值详情缺少对应档案或原文 #' + id);
        }
        const point = observations.find(p => p.date === '2026-12-14');
        assert(point.basis === 'unspecified' && !point.pending && !point.secondary && !point.reported,
          '融资已完成，但投前或投后未说明');
        assert(point.source.includes('linkedin.com/') && point.sourceNote, '必须保留 CEO 原帖和披露日期说明');
        assert(metric.sourceDate >= point.date, '来源日期早于最新披露');
      }
      assert(downloads.includes(csv) && page.distribution.some(item => item.contentUrl === origin + csv),
        path + ' 下载目录或结构化数据缺少 CSV');
      const dates = metric.points.map(p => p.month ?? p.date ?? metric.asOf).sort();
      assert.deepEqual(metric.coverage, { first: dates[0], last: dates.at(-1) }, path + ' 收录期有误');
      for (const date of [metric.checkedOn, metric.sourceDate]) {
        assert.equal(new Date(date).toISOString().slice(0, 10), date, path + ' 日期有误');
        assert(metric.checkedOn >= date, path + ' 来源已更新，请复核');
        assert(values(detail.nodes, 'ds-meta')[0].includes(date.replaceAll('-', '.')), path + ' 详情缺少日期');
      }
      const [head, ...rows] = parseCsv(read(csv), csv);
      if (slug !== 'chatgpt-usage') {
        const ids = detail.nodes.filter(n => attr(n, 'data-table-row') != null).map(n => attr(n, 'data-point-id'));
        assert.equal(ids.length, rows.length, path);
        if (en) {
          const spec = registry[slug];
          assert.deepEqual(ids, zhIds.get(slug), path + ' 两种语言的样本标识不一致');
          assert.deepEqual(stablePointIds(spec, head, rows), ids, path);
          // 在最前面补录一条，随后换序、撤回一条。旧 URL 不能被其他模型占用。
          const insert = head.map(() => 'fixture');
          const more = stablePointIds(spec, head, [insert, ...rows]);
          assert.deepEqual(more.slice(1), ids, path);
          assert.match(more[0], /^s-[a-f0-9]+$/);
          assert.deepEqual(stablePointIds(spec, head, [...rows.slice(1), insert]), [...ids.slice(1), more[0]], path);
          if (slug === 'llm-api-pricing') {
            const gpt = rows[more.indexOf('5') - 1];
            assert.deepEqual([gpt[0], gpt[2], Number(gpt[3])], ['2024-05-13', 'GPT-4o', 5]);
          }
        } else zhIds.set(slug, ids);
      }
      const src = head.indexOf(en ? 'source' : '来源');
      const urls = metric.points.map(p => p.source);
      if (en) assert.deepEqual(urls, zhSources.get(key), path + ' 双语记录或出处不一致');
      else zhSources.set(key, urls);
      assert(src >= 0 && urls.length && urls.every(url => /^https?:\/\//.test(url) && detail.page.citation.includes(url)),
        path + ' 缺少原始来源或结构化引用');
      assert.deepEqual(rows.map(row => row[src]), urls, csv + ' 行数或逐条来源与 JSON 不一致');
      assert.deepEqual(sources(section), urls, path + ' 年鉴来源表与 JSON 不一致');
      assert.deepEqual(sources(detail.nodes), urls, path + ' 详情来源表与 JSON 不一致');
      const stats = values(detail.nodes, 'ds-stat');
      assert.deepEqual(values(section, 'dt-stat'), stats, path + ' 各档读数与年鉴不符');
      const statMap = new Map(byClass(detail.nodes, 'ds-stat').map((n, j) => [attr(n.parentNode, 'data-reading') ?? '', stats[j]]));
      const displayed = byClass(detail.nodes, 'chart-src').map(n => text(n.parentNode));
      checkMeasures(key, metric, rows, statMap, en, displayed);
      if (!en) continue;
      const sub = values(detail.nodes, 'ds-sub')[0];
      const line = lines.find(s => s.includes('](' + part.url + ')'));
      const zhUrl = origin + '/data/' + slug + '/';
      assert(line && [detail.page.name, stats[0], sub, origin + csv, zhUrl].every(s => line.includes(s)), 'llms.txt 入口有误 ' + path);
      const note = notes.find(s => s.startsWith(detail.page.name + '\n'));
      assert(note && [part.url, zhUrl, origin + csv, metric.note, stats[0] + ' (' + sub + ')'].every(s => note.includes(s)),
        'llms-full.txt 数据摘要有误 ' + path);
      const table = note.split('\n').filter(s => s.startsWith('| '));
      const markdown = cells => '| ' + cells.map(s => s.replaceAll('|', '\\|').replaceAll('\n', ' ')).join(' | ') + ' |';
      assert.deepEqual([table[0], ...table.slice(2)], [head, ...rows].map(markdown), 'llms-full.txt 与 CSV 表格不一致 ' + path);
    }
    for (const [key, slug] of Object.entries(required)) assert.equal(listed.get(key), slug, base + ' 缺少 ' + slug);
    catalog.push([...listed]);
  }
  assert.deepEqual(catalog[0], catalog[1], '双语年鉴顺序或数据集不一致');
  assert.equal(pages.size, 2 * (catalog[0].length + 1), '有数据详情未列入年鉴');
  console.log('✓ 双语数据年鉴、下载和机器可读索引一致，共 ' + catalog[0].length + ' 组');
}
