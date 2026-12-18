// 从分章索引进入图表，再带着同一统计口径查原表、分享或切换语言。
import assert from 'node:assert/strict';

const charts = [
  ['usage', 'chatgpt-usage', 'ChatGPT 用途'],
  ['china', 'china-generative-ai', 'CNNIC'],
  ['computer', 'computer-task-completion', 'OSWorld'],
  ['arc', 'arc-agi-cost', 'ARC-AGI-2'],
];

export async function checkYearbook(page, prefix, activate) {
  const find = selector => page.locator(selector);
  const base = prefix + '/data/';
  await page.goto(base);
  await page.evaluate(() => document.fonts.ready);
  const directory = find('.dt-index [data-preview]');
  assert.deepEqual(await directory.evaluateAll(links => links.map(a => a.hash)),
    await find('.dt-sec:has([data-chart])').evaluateAll(sections => sections.map(s => '#' + s.id)));
  assert.ok(await directory.evaluateAll(links => links.every(a => a.getBoundingClientRect().height >= 44)));
  for (const [key, slug] of charts) {
    await activate(`[data-preview="${key}"]`);
    await page.waitForURL(base + '#' + key);
    await page.waitForFunction(key => {
      const top = document.getElementById(key).getBoundingClientRect().top;
      const edge = Math.max(...['.nav', '.dt-toc'].map(s => document.querySelector(s).getBoundingClientRect().bottom));
      return document.querySelector('.dt-index [aria-current]')?.hash === '#' + key && top >= edge - 1 && top < innerHeight;
    }, key);
    const section = find('#' + key);
    if (key === 'usage') {
      const tip = section.locator('[data-chart-tip]');
      const month = section.locator('[data-chart-range]');
      await activate(section.locator('[data-chart-jump]').nth(1));
      assert.match(await tip.innerText(), /2025\.03/);
      for (const value of ['28.4%', '28.2%', '5.4%']) assert.ok((await tip.innerText()).includes(value));
      assert.equal(await section.locator('.c-hover-ring circle').count(), 3);
      await month.press('ArrowRight');
      assert.match(await month.getAttribute('aria-valuetext'), /2025\.04/);
      await month.press('Home');
      assert.match(await tip.innerText(), /2024\.07/);
      await month.press('End');
      assert.equal(await month.inputValue(), await month.getAttribute('max'));
      await month.press('Escape');
      assert.ok(await tip.isHidden());
    }
    for (const button of await section.locator('[data-group-btn]').all()) {
      await activate(button);
      const value = await button.getAttribute('data-group-btn');
      assert.equal(await section.locator('[data-reading]:visible').getAttribute('data-reading'), value);
      assert.equal(await find(`[data-preview="${key}"] svg:not([hidden])`).getAttribute('data-series'), value);
      assert.equal(await section.locator('[data-chart]').getAttribute('data-group'), value);
    }
    const selected = await section.locator('[data-chart]').getAttribute('data-group');
    const stat = await section.locator('.dt-stat:visible').innerText();
    await activate(section.locator('.dt-links [data-chart-link]'));
    await page.waitForURL(url => url.pathname === base + slug + '/' && url.hash === '#chart' && url.searchParams.get(key) === selected);
    await find('#chart [data-ready]').waitFor();
    assert.equal(await find('.ds-head .ds-stat:visible').innerText(), stat);
    assert.ok(await find('.chart-table[open] .chart-src a').first().isVisible());
    for (const kind of ['citation', 'embed']) {
      const copy = await find(`[data-copy-kind="${kind}"]`).getAttribute('data-copy');
      assert.ok(copy.includes('/' + slug + '/' + (selected ? '?' + key + '=' + selected : '')), copy);
    }
    const [png] = await Promise.all([page.waitForEvent('download'), activate('[data-export-png]')]);
    assert.equal(png.suggestedFilename(), ['munin', slug, selected].filter(Boolean).join('-') + '.png');
    assert.equal(await png.failure(), null);
    const embed = await find('[data-copy-kind=embed]').getAttribute('data-copy');
    const code = await page.evaluate(html => {
      const frame = new DOMParser().parseFromString(html, 'text/html').querySelector('iframe');
      const url = new URL(frame.src);
      return { path: url.pathname + url.search, height: Number(frame.height) };
    }, embed);
    await activate('[data-lang-switch]');
    await page.waitForURL(url => url.pathname === (prefix ? '' : '/en') + '/data/' + slug + '/' && url.searchParams.get(key) === selected);
    await find('#chart [data-ready]').waitFor();
    assert.equal(await find('[data-chart]').getAttribute('data-group'), selected);
    await page.goto(code.path);
    await find('.emb [data-ready]').waitFor();
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await find('.emb [data-chart]').getAttribute('data-group'), selected);
    assert.ok(await find('.emb-foot').evaluate((el, height) => el.getBoundingClientRect().bottom <= height, code.height), slug);
    await page.goto(base);
  }

  await activate('[data-search-open]');
  const input = find('[data-search-dialog] input');
  for (const [, slug, term] of charts) {
    await input.fill(term);
    const result = find(`[data-result="chart-${slug}"]`);
    await result.waitFor();
    assert.equal(await result.getAttribute('href'), base + slug + '/#chart');
  }
  await input.press('Enter');
  await page.waitForURL(base + 'arc-agi-cost/#chart');
  await page.goBack();
  await find('[data-last-read]:focus').waitFor();
  assert.equal(await input.inputValue(), 'ARC-AGI-2');
  await page.keyboard.press('Escape');
}
