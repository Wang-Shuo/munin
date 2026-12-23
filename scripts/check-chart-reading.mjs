// 跨图的读数回归。用实际曲线和表格推导可选行，月份增加后不用更新行号。
import assert from 'node:assert/strict';

export async function checkChartReading(page, prefix, activate) {
  const base = prefix + '/data/';
  const find = selector => page.locator('#chart ' + selector);
  const next = find('[data-chart-step="1"]');
  const selected = find('[data-table-row][aria-current=true]');
  const visible = find('[data-table-row]:visible');
  const points = () => find('svg[data-points]:visible').evaluate(svg => JSON.parse(svg.dataset.points));
  const query = key => new URL(page.url()).searchParams.get(key);

  await page.goto(base + 'chatgpt-usage/#chart');
  const range = find('[data-chart-range]');
  const initial = Number(await range.inputValue());
  const months = await points();
  const checkMonth = async i => {
    const { month, v } = months[i];
    assert.equal(await range.inputValue(), String(i));
    assert.equal(await find('[data-tip-v]').innerText(), v);
    assert.ok((await page.locator('.ds-head [data-usage-selected]').textContent()).includes(v));
    assert.equal(await selected.getAttribute('data-table-row'), String(i));
    assert.ok((await selected.innerText()).includes(v));
    assert.equal(await visible.count(), 3);
    assert.equal(await find('.chart-common-source a:visible').count(), 1);
    assert.equal(await find('.chart-src a:visible').count(), 0);
    return month;
  };
  await checkMonth(initial);
  const citation = await find('[data-copy-kind=citation]').getAttribute('data-copy');
  assert.ok(citation.includes('month=' + months[initial].month));
  assert.ok(citation.includes(months[initial].v));
  assert.doesNotMatch(citation, /· (多媒体|Multimedia)(》|\.”)/);
  await activate(next);
  assert.equal(query('month'), await checkMonth(initial + 1));
  await range.press('ArrowLeft');
  assert.equal(query('month'), await checkMonth(initial));
  await range.press('ArrowRight');
  await page.reload();
  assert.equal(query('month'), await checkMonth(initial + 1));
  // 在第三条线上选月，主图、滑块、引用地址仍需一致。
  await activate(find('svg[data-points]:visible .c-dot').last());
  assert.equal(query('month'), await checkMonth(months.length - 1));
  assert.equal(await next.getAttribute('aria-disabled'), 'true');
  await activate(find('[data-table-toggle]'));
  assert.equal(await visible.count(), months.length);
  await activate(find('[data-locate-row]'));
  assert.ok(await selected.evaluate(row => row === document.activeElement));

  // 6 月的旧链接保留下限，新增的 9 月读数按统计月定位，不能覆盖旧版。
  await page.goto(base + 'china-generative-ai/?china=users&point=5#chart');
  const tip = find('[data-chart-tip]');
  assert.match(await tip.innerText(), prefix ? /Over 700M/ : /超 7 亿/);
  await activate(next);
  const sept = query('point');
  assert.match(sept, /^s-[a-f0-9]{16}$/);
  assert.equal(await selected.getAttribute('data-point-id'), sept);
  assert.match(await tip.innerText(), prefix ? /711M/ : /7\.11 亿/);
  const septSource = await selected.locator('.chart-src a').getAttribute('href');
  const septCopy = await find('[data-copy-kind=citation]').getAttribute('data-copy');
  assert(septCopy.includes(septSource) && septCopy.includes('2026.09') && septCopy.includes('point=' + sept), septCopy);
  await page.goto(base + 'china-generative-ai/?point=' + sept + '#chart');
  assert.match(await tip.innerText(), /50\.6%/);
  await page.goto(base + 'editions/2026-12-18/china-generative-ai/?point=' + sept + '#chart');
  await find('[data-point-missing]:visible').waitFor();
  assert.equal(await selected.count(), 0);
  await page.goto(base + '?event=353&thread=china#china');
  const report = page.locator('#china');
  await report.locator('[data-date-legend]:visible').waitFor();
  assert.match(await report.locator('[data-date-legend]').innerText(), /2026\.12\.23/);
  assert(await report.locator('svg[data-points]:visible').evaluate(svg => {
    const marker = svg.querySelector('[data-time-axis]');
    const x = JSON.parse(svg.dataset.points).find(p => p.s === '2026.09').x;
    return marker.getAttribute('display') !== 'none' && marker.transform.baseVal.getItem(0).matrix.e > x;
  }), '发布日应在 9 月统计值右侧');

  await page.goto(base + 'arc-agi-cost/?arc=90#chart');
  const records = await points();
  const checkTarget = async target => {
    const rows = records.filter(p => p.g === target).map(p => p.row);
    assert.deepEqual(await visible.evaluateAll(list => list.map(tr => Number(tr.dataset.tableRow))), rows);
    assert.ok((await visible.allInnerTexts()).every(text => text.includes('≥ ' + target + '%')));
  };
  await checkTarget('90');
  await activate(next);
  assert.equal(query('point'), await selected.getAttribute('data-point-id'));
  const source = await selected.locator('.chart-src a').getAttribute('href');
  assert.ok((await find('[data-copy-kind=citation]').getAttribute('data-copy')).includes(source));
  await activate(find('[data-table-toggle]'));
  assert.equal(await visible.count(), records.length);
  await activate(find('[data-group-btn="85"]'));
  await checkTarget('85');
  assert.equal(query('point'), null);

  await page.goto(base + 'computer-task-completion/#chart');
  await next.press('End');
  const reading = await find('[data-chart-tip]').innerText();
  assert.equal(query('measure'), 'complete');
  await page.reload();
  assert.equal(await find('[data-chart-tip]').innerText(), reading);

  // 两款 Claude 同日发布，窗口大小相同。每款仍有自己的选中行、引用和双语链接。
  const models = [['Gemini Helium', '$7.5'], ['Claude Opus 5.6', '$20'], ['Claude Sonnet 5.6', '$10']];
  for (const slug of ['llm-api-pricing', 'model-context-windows']) {
    const price = slug === 'llm-api-pricing';
    const path = base + slug + '/';
    await page.goto(path + (price ? '?price=output' : '') + '#chart');
    const ids = [];
    const all = await points();
    for (const [model, output] of models) {
      const point = all.find(p => p.l.includes(model) && (!price || p.g === 'output'));
      assert.equal(point?.v, price ? output : '1M tokens', model);
      const id = await find(`[data-table-row="${point.row}"]`).getAttribute('data-point-id');
      assert.match(id, /^s-[a-f0-9]{16}$/);
      ids.push(id);
      await page.goto(path + '?' + (price ? 'price=output&' : '') + 'point=' + id + '#chart');
      await selected.waitFor();
      assert.equal(await selected.getAttribute('data-point-id'), id);
      assert.ok((await selected.innerText()).includes(model));
      const copy = await find('[data-copy-kind=citation]').getAttribute('data-copy');
      assert.ok(copy.includes(model) && copy.includes(point.v) && copy.includes('point=' + id), copy);
      assert.ok(copy.includes(await selected.locator('.chart-src a').getAttribute('href')));
      assert.ok(!copy.includes('/editions/2026-12-18/'));
      const paired = find(`[data-chart-jump="${point.row}"] + a`);
      if (await paired.count()) {
        const target = new URL(await paired.getAttribute('href'), page.url());
        assert.equal(target.pathname, base + (price ? 'model-context-windows/' : 'llm-api-pricing/'));
        assert.equal(target.searchParams.get('point'), id);
      }
    }
    assert.equal(new Set(ids).size, models.length);
    await page.goto(base + 'editions/2026-12-18/' + slug + '/?point=' + ids[2] + '#chart');
    await find('[data-point-missing]:visible').waitFor();
    assert.equal(await selected.count(), 0);
  }

  // 从宽图分享出去的其他公司估值，窄图不画点，却仍能追溯到正确一行。
  await page.goto(base + 'ai-valuations/#chart');
  const observations = await find('svg.chart-svg--wide').evaluate(svg =>
    JSON.parse(svg.dataset.points).filter(p => p.l.includes('Perplexity')));
  const dots = await points();
  assert.equal(dots.length, await find('svg[data-points]:visible .c-dot').count());
  const edition = base + 'editions/2026-12-18/ai-valuations/';
  const archived = page.locator(`.ds-archive a[href="${edition}"]`);
  assert(await archived.isVisible());
  assert.notEqual(await find('[data-chart]').getAttribute('data-match-date'), '2026-12-18');
  for (const [date, idPattern, value] of [
    ['2025.09.10', /^5$/, prefix ? '$20B' : '200 亿美元'],
    ['2026.12.14', /^s-[a-f0-9]{16}$/, prefix ? '$35B' : '350 亿美元'],
  ]) {
    const needle = observations.find(p => p.s === date);
    assert.equal(needle.v, value);
    const id = await find(`[data-table-row="${needle.row}"]`).getAttribute('data-point-id');
    assert.match(id, idPattern);
    await page.goto(base + 'ai-valuations/?point=' + id + '#chart');
    assert.match(await selected.innerText(), /Perplexity/);
    assert.equal(await find('.c-hover-ring').count(), dots.some(p => p.row === needle.row) ? 1 : 0);
    const copy = await find('[data-copy-kind=citation]').getAttribute('data-copy');
    assert(copy.includes(value) && copy.includes(date) && copy.includes('point=' + id), copy);
    if (date === '2026.12.14') {
      assert.match(copy, /融资完成，未说明投前或投后|Closed, pre\/post-money unspecified/);
      assert(copy.includes('linkedin.com/') && !copy.includes('/editions/2026-12-18/'));
      await page.goto(edition + '?point=' + id + '#chart');
      await find('[data-point-missing]:visible').waitFor();
      assert.equal(await selected.count(), 0, '旧版不能把新增标识映射到其他交易');
      assert.equal(await find('tr[data-point-id="5"]').count(), 1);
    }
  }
}
