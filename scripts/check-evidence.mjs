import assert from 'node:assert/strict';

// 从故事出发查表、核对档案和追踪来源。在双语与手机触控下覆盖相同的阅读任务。
export async function checkEvidence(page, prefix, activate) {
  await page.goto(prefix + '/');
  assert.ok(await page.locator('.edition .teaser').evaluate(a => a.getBoundingClientRect().bottom <= innerHeight));
  assert.equal(await page.locator('link[rel=alternate][href$="/updates.xml"]').count(), 1);
  await page.goto(prefix + '/stories/reasoning/');
  await page.locator('#afterword').scrollIntoViewIfNeeded();
  const answer = await page.locator('.afterword-text p').textContent();
  assert.match(answer, /OSWorld/);
  assert.match(answer, /High.*XHigh.*Max/s);
  await activate('.afterword-links a[href*="#computer"]');
  await page.locator('#computer [data-group=xhigh]').waitFor();
  assert.equal(await page.locator('#computer [data-group-btn]').count(), 5);
  await activate('#computer a[href$="#afterword"]');
  await page.waitForURL(prefix + '/stories/reasoning/#afterword');
  await page.locator('#afterword').waitFor();

  await page.goto(prefix + '/events/deepseek-r1-open-source/');
  const firstSource = page.locator('.ms-evidence a').first();
  assert.ok(await firstSource.evaluate(a => a.getBoundingClientRect().bottom < innerHeight));
  const cite = await page.locator('[data-cite-entry]').getAttribute('data-copy');
  for (const part of ['#102', '2025-01-20', '/events/deepseek-r1-open-source/', await firstSource.getAttribute('href')]) {
    assert.ok(cite.includes(part), part);
  }
  await activate('.ms-correction summary');
  assert.match(await page.locator('.ms-correction a').getAttribute('href'), /issues\/new\?title=.*%23102/);
  await activate('.ms-actions a[href="#training-costs"]');
  await page.waitForURL('**/#training-costs');
  assert.equal(await page.locator('#training-costs [data-original]').count(), 2);

  for (const [event, slug, model] of [
    ['gpt-5-launch', 'llm-api-pricing', /GPT-5\b/],
    ['claude-mythos-preview-glasswing', 'ai-time-horizon', /Mythos/],
    ['gpt-5-5-launch', 'arc-agi-cost', /GPT-5\.5/],
  ]) {
    await page.goto(prefix + '/events/' + event + '/');
    await activate('.ms-observation[href*="/' + slug + '/"]');
    await page.waitForURL(url => url.pathname === prefix + '/data/' + slug + '/' && url.hash === '#chart');
    await page.locator('#chart [data-chart-tip]:visible').waitFor();
    assert.match(await page.locator('#chart [data-chart-tip]').innerText(), model);
    assert.equal(await page.locator('[data-table-row][aria-current=true]').getAttribute('data-point-id'),
      new URL(page.url()).searchParams.get('point'));
  }
  await page.goto(prefix + '/data/llm-api-pricing/?point=5#chart');
  assert.match(await page.locator('[data-chart-tip]').innerText(), /GPT-4o/);
  const citation = await page.locator('[data-copy-kind=citation]').getAttribute('data-copy');
  assert.ok(!citation.includes('/editions/2026-12-18/'), '新数据不能借用首期存档');
  assert.ok(citation.includes('2024.05.13') && citation.includes('point=5') && citation.includes('$5'));
  await page.goto(prefix + '/data/editions/2026-12-18/llm-api-pricing/?point=5#chart');
  const fixed = await page.locator('[data-copy-kind=citation]').getAttribute('data-copy');
  assert.ok(fixed.includes('/data/editions/2026-12-18/llm-api-pricing.csv'));
  assert.ok(fixed.includes('GPT-4o') && fixed.includes('point=5') && fixed.includes('$5'));
  await page.goto(prefix + '/data/llm-api-pricing/?point=retired#chart');
  await page.locator('[data-point-missing]:visible').waitFor();
  assert.equal(await page.locator('[data-table-row][aria-current=true]').count(), 0);
  await activate('[data-chart-step="1"]');
  assert.ok(await page.locator('[data-point-missing]').isHidden());
}

export async function checkRingChoices(page, prefix, activate) {
  await page.goto(prefix + '/rings/');
  const ring = page.locator('.spiral--hero');
  const records = JSON.parse(await ring.locator('[data-sp-beads]').textContent());
  const clickBead = async id => {
    const idx = records.findIndex(b => b.id === id);
    const bead = ring.locator('.sp-bead').nth(idx);
    await bead.scrollIntoViewIfNeeded();
    const b = await bead.boundingBox();
    const x = b.x + b.width / 2, y = b.y + b.height / 2;
    if (await page.evaluate(() => navigator.maxTouchPoints)) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
  };
  for (const [first, second] of [[14, 15], [318, 321]]) {
    await clickBead(first);
    const dialog = ring.locator('dialog[open]');
    await dialog.locator('[data-sp-heading]:focus').waitFor();
    const day = records.find(b => b.id === first).d;
    const options = await dialog.locator('[data-sp-event]').evaluateAll(els => els.map(el => Number(el.dataset.spEvent)));
    for (const b of records.filter(b => b.d === day)) assert.ok(options.includes(b.id), 'missing #' + b.id);
    await page.keyboard.press('Escape');
    await ring.locator('dialog').waitFor({ state: 'hidden' });
    assert.ok(await ring.evaluate(el => el === document.activeElement));
    await clickBead(first);
    await activate(dialog.locator('[data-sp-event="' + second + '"]'));
    await ring.locator('[data-sp-card]:visible').waitFor();
    assert.equal(await ring.locator('.sp-card-more').getAttribute('href'), prefix + '/chronicle/#e' + second);
    await page.keyboard.press('Escape');
  }
}
