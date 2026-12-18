// 与 check-reader 使用同一个浏览器。预览、筛选、返回、按日期查证应能在两种语言下复现。
import assert from 'node:assert/strict';

export async function checkSearchJourneys(page, prefix) {
  await page.goto(prefix + '/chronicle/');
  const archive = page.locator('[data-f-q]');
  const rows = page.locator('.ev[data-id]:not([hidden])');
  const count = page.locator('[data-search-count]');
  const field = page.locator('[data-search-dialog] input');
  const quick = page.locator('[data-search-results]');
  const related = page.locator('[data-f-comparisons]');
  const filter = async query => {
    await archive.fill(query);
    await page.waitForFunction(value => new URLSearchParams(location.search).get('q') === value, query);
  };
  const expected = await page.locator('.ev[data-date^="2025-"]').count();
  assert.ok(expected > 0);
  await page.locator('[data-search-open]').click();
  await quick.locator('li').first().waitFor();
  for (const value of ['2025', '2025年', '２０２５ 年']) {
    await field.fill(value);
    assert.match(await count.innerText(), new RegExp('\\b' + expected + '\\b'));
    assert.equal(await quick.locator('[data-result]').first().getAttribute('href'), prefix + '/year/2025/#yr-brief-h');
    assert.equal(await quick.locator('[data-result="mention-83"]').count(), 1);
    assert.equal(await quick.locator('time:not([datetime^="2025-"])').count(), 0);
  }
  for (const [query, id] of [
    ['ChatGPT 发布时间', '1'], ['When did ChatGPT launch?', '1'], ['GPT-4 release date', '10'],
    ['GPT-5.5 发布日期', '208'], ['DeepSeek R1 发布时间', '102'], ['深度求索 R1', '102'], ['GPT-4o 语音', '71'],
  ]) {
    await field.fill(query);
    assert.equal(await quick.locator('[data-result]').first().getAttribute('data-result'), id, query);
  }
  await field.fill('METR');
  assert.equal(await quick.locator('[data-result="82"], [data-result="imo-cutoffs"]').count(), 0);
  await field.fill('2025年');
  await field.press('Enter');
  await page.waitForURL(url => url.searchParams.get('q') === '2025年');
  await page.waitForFunction(n => document.querySelectorAll('.ev[data-id]:not([hidden])').length === n, expected);
  assert.equal(await page.locator('#e83:not([hidden])').count(), 0);
  for (const query of ['DeepSeek 2025', '2025年DeepSeek', '深度求索 2025年1月']) {
    await filter(query);
    await page.locator('#e102:not([hidden])').waitFor();
    assert.ok(await rows.count() >= 2);
    assert.ok(await rows.evaluateAll(nodes => nodes.every(el => el.dataset.date.startsWith('2025-'))));
  }
  // 从同一页面连续检查两个入口，既看是否命中，也核对实际地址与读数口径。
  for (const [query, key, path, expectedSource] of [
    ['球拍', 'story-reasoning', '/stories/reasoning/'], ['想一想', 'story-reasoning', '/stories/reasoning/'], ['bat and ball', 'story-reasoning', '/stories/reasoning/'],
    ['编程耗时', 'research-developer-productivity', '/research/developer-productivity/'],
    ['prompt caching', 'research-costs', '/research/#costs'],
    ['后来呢', 'research-revisited', '/revisited/'],
    ['bookshop', 'story-price', '/stories/price/'],
    ['书店', 'story-price', '/stories/price/'], ['DeepSeek', 'entity-deepseek', '/entities/deepseek/'],
    ['Claude Code 发布时间', 'claude-code-release', '/stories/agents/#claude-code-release'],
    ['P80', 'chart-ai-time-horizon', '/data/ai-time-horizon/#chart'],
    ['GPT-4o 价格', 'chart-llm-api-pricing', '/data/llm-api-pricing/?point=5#chart'],
    ['GPT-4o API 价格', 'chart-llm-api-pricing', '/data/llm-api-pricing/?point=5#chart'],
    ['GPT-4o output price', 'chart-llm-api-pricing', '/data/llm-api-pricing/?price=output&point=5#chart'],
    ['Gemini 1.5 上下文', 'chart-model-context-windows', '/data/model-context-windows/#chart'],
    ['METR GPT-4o P50', 'chart-ai-time-horizon', '/data/ai-time-horizon/?horizon=p50&point=3#chart'],
    ['ARC 85%', 'chart-arc-agi-cost', '/data/arc-agi-cost/?arc=85#chart'],
    ['2024.7.30', 'phase-71-2024-07-30', '/explore/?event=71', /2024\/07\/30/],
    ['2024年9月24日', 'phase-71-2024-09-24', '/explore/?event=71', /x\.com\/OpenAI/],
    ['Argon 2026-10-13', 'phase-236-2026-10-13', '/explore/?event=236', /introducing-gemini-4-argon/],
    ['WhatsApp 2026-12-09', 'phase-329-2026-12-09', '/explore/?event=329', /cma-launches-investigation/],
    ['Argon 2026-12-15', 'phase-236-2026-12-15', '/explore/?event=236', /deprecations#gemini-4-models/],
  ]) {
    await filter(query);
    const selector = `[data-result="${key}"]`;
    await related.locator(selector).waitFor();
    assert.equal(await related.locator(selector).getAttribute('href'), prefix + path, query);
    await page.locator('[data-search-open]').click();
    await field.fill(query);
    await quick.locator(selector).waitFor();
    assert.equal(await quick.locator(selector).getAttribute('href'), prefix + path, query);
    if (key.startsWith('story-')) {
      assert.equal(await quick.locator('[data-result]').first().getAttribute('data-result'), key);
      assert.ok(await quick.locator(selector + ' .result-excerpt').textContent());
      if (key === 'story-price') assert.equal(await quick.locator('[data-result="token-bill"]').count(), 1);
    }
    if (key.startsWith('phase-')) {
      const source = await related.locator(selector + ' + [data-original]').getAttribute('href');
      assert.match(source, expectedSource);
      assert.equal(await quick.locator(selector + ' + [data-original]').getAttribute('href'), source);
      assert.equal(await rows.count(), 0);
    }
    await field.press('Escape');
  }
  await page.locator('[data-search-open]').click();
  await field.fill('GPT-4o 价格');
  await field.press('Enter');
  await page.waitForURL(prefix + '/data/llm-api-pricing/?point=5#chart');
  await page.locator('[data-chart-tip]:visible').waitFor();
  assert.match(await page.locator('[data-chart-tip]:visible').innerText(), /GPT-4o\b/);
  await page.goBack();
  await quick.locator('[data-last-read]:focus').waitFor();
  assert.equal(await field.inputValue(), 'GPT-4o 价格');
  await field.press('Escape');
}

// 同日的下一件、当前线索与同一事件的后续，应该始终是三种独立的选择。
export async function checkExploreDirections(page, prefix) {
  const origin = prefix + '/explore/?event=102&thread=reasoning&story=reasoning.102';
  await page.goto(origin);
  const nearby = page.locator('#nearby-heading');
  const active = page.locator('.line-switch[aria-pressed=true] span');
  const chain = page.locator('.event-chain a');
  const checkLabels = async () => {
    assert.ok((await nearby.innerText()).includes(await active.innerText()));
    assert.equal(await page.locator('.switches > span').innerText(), prefix ? 'Switch threads at this event' : '换条线看这件事');
    assert.equal(await page.locator('#chain-heading').innerText(), prefix ? 'Follow this event' : '追踪这件事');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.deepEqual(await chain.evaluateAll(as => as.map(a => a.dataset.event)), ['252', '255']);
  };
  await page.locator('.explore[data-ready]').waitFor();
  await checkLabels();
  const story = await page.locator('[data-return]').getAttribute('href');
  assert.equal(story, prefix + '/stories/reasoning/#moment-102');
  const next = page.locator('.neighbor:last-child');
  assert.equal(await next.getAttribute('data-event'), '104');
  assert.match(await next.innerText(), /Kimi/);
  await page.locator('button[data-line=open]').click();
  await page.waitForURL(origin.replace('thread=reasoning', 'thread=open'));
  await checkLabels();
  await page.locator('button[data-line=reasoning]').press('Enter');
  await page.waitForURL(origin);
  await page.keyboard.press('ArrowRight');
  await page.waitForURL(origin.replace('event=102', 'event=104'));
  assert.match(await page.locator('h1').innerText(), /Kimi/);
  await page.goBack();
  await page.waitForURL(origin);
  await chain.last().press('Enter');
  await page.waitForURL(url => url.searchParams.get('event') === '255');
  await page.locator('h1:focus').waitFor();
  assert.equal(await page.locator('[data-return]').getAttribute('href'), story);
}
