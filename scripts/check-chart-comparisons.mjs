import assert from 'node:assert/strict';

// 以固定月份和同一批评测为样例，核对图、读数、排行、来源行及可分享状态。
export async function checkChartComparisons(page, prefix, activate) {
  const base = prefix + '/data/';
  const param = key => new URL(page.url()).searchParams.get(key);
  const chart = key => page.locator('#' + key + ' [data-chart]');
  await page.goto(base + '?month=2026-09#usage');
  const usage = chart('usage');
  const topic = usage.locator('[data-usage-topic]');
  await topic.selectOption('information');
  assert.equal(param('topic'), 'information');
  assert.equal(param('month'), '2026-09');
  assert.match(await usage.locator('[data-chart-range]').getAttribute('aria-valuetext'), /20\.2%/);
  assert.match(await usage.locator('[data-table-row][aria-current] td').nth(3).textContent(), /20\.2%/);
  assert.equal(await usage.locator('[data-legend-label]').getAttribute('data-legend-label'),
    await topic.locator('option:checked').textContent());
  await page.evaluate(() => document.fonts.ready);
  const labels = usage.locator('.chart-svg:visible .c-label');
  assert.equal(await labels.count(), 3);
  assert.ok(await labels.evaluateAll(nodes => {
    const boxes = nodes.map(node => node.getBoundingClientRect()).sort((a, b) => a.top - b.top);
    return boxes.slice(1).every((box, i) => box.top >= boxes[i].bottom);
  }), '相邻用途的折线终点标注重叠');
  if (!await usage.locator('.usage-rank').evaluate(el => el.open)) await activate(usage.locator('.usage-rank summary'));
  const rows = usage.locator('[data-topic-row]');
  assert.deepEqual(await rows.evaluateAll(list => list.map(row => row.dataset.topicRow)),
    ['guidance', 'writing', 'information', 'expression', 'multimedia', 'other', 'technical']);
  assert.deepEqual(await rows.nth(1).locator('td').allTextContents(), ['34.1%', '21.4%', '−12.7']);
  await activate('#usage .dt-links [data-chart-link]');
  await page.waitForURL(url => url.pathname === base + 'chatgpt-usage/' && url.hash === '#chart');
  await chart('chart').locator('[data-usage-topic]').waitFor();
  assert.equal(await chart('chart').locator('[data-usage-topic]').inputValue(), 'information');
  assert.equal(await chart('chart').getAttribute('data-month'), '2026-09');
  assert.match(await page.locator('[data-copy-kind=citation]').getAttribute('data-copy'), /20\.2%/);
  await activate('[data-chart-jump="0"]');
  assert.equal(await page.locator('[data-topic-row]').first().getAttribute('data-topic-row'), 'writing');

  await page.goto(base + '?computer=xhigh#computer');
  const comp = chart('computer');
  const reference = comp.locator('[data-effort-base]');
  assert.equal(await reference.inputValue(), 'high');
  const deltas = comp.locator('.chart-svg:visible [data-effort-change]');
  assert.deepEqual((await deltas.allTextContents()).map(d => d.split(' ')[0]), ['+4.19', '−3.56', '+34.8%']);
  await reference.selectOption('low');
  await activate(comp.locator('[data-group-btn=medium]'));
  assert.equal(param('compare'), 'low');
  assert.equal(param('computer'), 'medium');
  assert.deepEqual((await deltas.allTextContents()).map(d => d.split(' ')[0]), ['+5.76', '+14.20', '+66.4%']);
  await activate('#computer .dt-links [data-chart-link]');
  await page.waitForURL(url => url.pathname === base + 'computer-task-completion/' && url.hash === '#chart');
  await chart('chart').locator('[data-effort-base]').waitFor();
  assert.equal(await chart('chart').locator('[data-effort-base]').inputValue(), 'low');
  assert.equal(await chart('chart').getAttribute('data-group'), 'medium');
  const citation = page.locator('[data-copy-kind=citation]');
  assert.match(await citation.getAttribute('data-copy'), /Low → Medium.*\+5\.76.*\+14\.20.*\+66\.4%/);
  for (const kind of ['citation', 'embed']) {
    const copy = await page.locator(`[data-copy-kind="${kind}"]`).getAttribute('data-copy');
    assert.ok(copy.includes('computer=medium') && copy.includes('compare=low'), copy);
  }
}
