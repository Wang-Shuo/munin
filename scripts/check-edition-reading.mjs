// 首期的数值、默认口径、月份、下限和双指标。即使新图数据改变，旧版也必须能复读。
import assert from 'node:assert/strict';
const date = '2026-12-18';
const cases = [
  ['llm-api-pricing', 'price=output&point=5', ['$15', 'GPT-4o']],
  ['ai-time-horizon', 'horizon=p50&point=3', ['GPT-4o']],
  ['chatgpt-usage', 'topic=information&month=2025-03', ['17.8%']],
  ['china-generative-ai', 'china=users&point=5', ['2026.06']],
  ['computer-task-completion', 'computer=medium&compare=low&point=2&measure=complete', ['33.01%']],
];
const local = url => url.pathname + url.search + url.hash;
const query = param => Object.fromEntries(new URLSearchParams(param));

export async function checkEditionReading(page, prefix) {
  const chart = page.locator('[data-chart][data-ready]');
  const open = async path => {
    await page.goto(path);
    await chart.waitFor();
  };
  const copies = () => chart.evaluate(node => {
    const copy = kind => node.querySelector('[data-copy-kind="' + kind + '"]').dataset.copy;
    const frame = new DOMParser().parseFromString(copy('embed'), 'text/html').querySelector('iframe');
    return {
      citation: copy('citation'), link: copy('link'), embed: frame.src, reading: node.dataset.exportReading,
      files: [...node.querySelectorAll('[data-chart-file]')].map(a => a.pathname),
      edition: node.dataset.exportEdition,
    };
  });
  const check = (state, slug, version) => {
    const folder = version ? 'editions/' + version + '/' : '';
    const data = prefix + '/data/' + folder;
    const url = new URL(state.link);
    assert.equal(url.pathname, data + slug + '/');
    assert.equal(url.hash, '#chart');
    assert.equal(url.origin, 'https://aimunin.com');
    assert.equal(new URL(state.embed).pathname, prefix + '/embed/' + folder + slug + '/');
    assert.equal(new URL(state.embed).search, url.search);
    assert.equal(new URL(state.embed).origin, url.origin);
    assert(state.citation.includes(state.link) && state.citation.includes(state.reading), state.citation);
    assert(!/localhost|127\.0\.0\.1/.test(state.citation), state.citation);
    assert.deepEqual(state.files, [data + slug + '.csv', data + 'metrics.json']);
    assert.equal(state.edition, version || '');
    if (version) assert(state.citation.includes(url.origin + state.files[0]), state.citation);
  };
  for (const [slug, params, values] of cases) {
    await open(prefix + '/data/' + slug + '/?' + params + '#chart');
    const live = await copies();
    check(live, slug);
    const match = await chart.getAttribute('data-match-date');
    const path = page.url();
    if (match) {
      await chart.locator('[data-version-choice] [value=fixed]').check();
      const selected = await copies();
      check(selected, slug, match);
      assert.equal(selected.reading, live.reading);
      assert.equal(page.url(), path, '选择分享版本不应改写当前阅读地址');
      const preview = new URL(await chart.locator('[data-edition-link]').getAttribute('href'));
      assert.equal(local(preview), local(new URL(selected.link)));
      await chart.locator('[data-version-choice] [value=live]').check();
      assert.deepEqual(await copies(), live);
    }
    await open(prefix + '/data/editions/' + date + '/' + slug + '/?' + params + '#chart');
    const fixed = await copies();
    check(fixed, slug, date);
    if (slug === 'china-generative-ai') {
      assert(fixed.reading.includes(prefix ? 'Over 700M' : '超 7 亿'), fixed.reading);
      assert.doesNotMatch(fixed.citation, /2026\.09|September|news\.cn\//);
    }
    assert.deepEqual(query(new URL(fixed.link).search), query(params));
    if (match === date) assert.equal(fixed.reading, live.reading);
    for (const value of values) assert(fixed.reading.includes(value), fixed.reading);
    const source = await chart.locator('tr[data-table-row]').evaluateAll((rows, index) =>
      rows[index].querySelector('.chart-src a').href, Number(await chart.getAttribute('data-row')));
    assert(fixed.citation.includes(source), fixed.citation);
    for (const selector of ['[data-latest]', '[data-lang-switch]']) {
      const target = new URL(await page.locator(selector).getAttribute('href'));
      assert.deepEqual(query(target.search), query(params));
      assert.equal(target.pathname, selector === '[data-latest]' ? prefix + '/data/' + slug + '/'
        : (prefix ? '' : '/en') + '/data/editions/' + date + '/' + slug + '/');
    }
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), fixed.link);
    await open(local(new URL(fixed.embed)));
    const backlink = new URL(await page.locator('.emb-foot [data-chart-link]').getAttribute('href'));
    assert.equal(backlink.href, fixed.link);
    const displayed = await chart.locator('[data-chart-tip]').innerText();
    for (const value of values) assert(displayed.includes(value), displayed);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), fixed.embed);
  }
  await open(prefix + '/data/editions/' + date + '/llm-api-pricing/?point=retired');
  assert(await chart.locator('[data-point-missing]').isVisible());
  assert.equal((await copies()).reading, '');
}
