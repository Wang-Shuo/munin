import assert from 'node:assert/strict';

// 从读者看到的目录取地址。检查切换后的可见结果，防止隐藏内容提前给出答案。
export async function checkPairs(page, prefix, activate) {
  const find = selector => page.locator(selector);
  await page.goto(prefix + '/#comparisons');
  assert.equal(await find('#comparisons ol a:visible').count(), 3);
  await activate('#comparisons summary');
  const paths = new Map(await find('#comparisons ol a:visible').evaluateAll(as => as.map(a => [a.hash.slice(1), a.getAttribute('href')])));
  assert.equal(paths.size, 13);
  async function visit(key) {
    await page.goto(paths.get(key));
    const pair = find('#' + key);
    await pair.waitFor();
    assert.ok(await pair.evaluate(el => el.scrollWidth <= el.clientWidth + 1), key);
    assert.equal(await pair.locator('[data-copy]').getAttribute('data-copy'), paths.get(key));
  }

  await activate('#comparisons a[href$="#token-bill"]');
  await page.waitForURL(paths.get('token-bill'));
  for (const [lang, counts, bills] of [
    ['zh', ['64', '42'], ['$0.132780', '$0.049195']],
    ['en', ['40', '38'], ['$0.094550', '$0.046815']],
  ]) {
    await activate('label[for=sample-' + lang + ']');
    assert.deepEqual(await find('#sample-results .pages h3:visible b').allTextContents(), counts);
    assert.deepEqual(await find('#sample-results .line:visible b').allTextContents(), bills);
  }
  await activate('#token-bill .sources summary');
  assert.equal(await find('#token-bill .sources a:visible').count(), 3);
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    configurable: true, value: { writeText: async text => { window.copied = text; } },
  }));
  await activate('#token-bill [data-copy]');
  assert.equal(await page.evaluate(() => window.copied), page.url());
  await activate('[data-lang-switch]');
  const other = prefix ? '' : '/en';
  await page.waitForURL(other + paths.get('token-bill').slice(prefix.length));
  await activate('#token-bill .index');
  await page.waitForURL(other + '/#comparisons');

  await visit('laundry-score');
  assert.ok(await find('#laundry-score .pair-summary').isHidden());
  for (const answer of ['done', 'more']) {
    await activate('label[for=laundry-' + answer + ']');
    assert.ok(await find('#laundry-answer h3.' + answer).isVisible());
    assert.equal(await find('#laundry-answer h3:visible').count(), 1);
    assert.ok(await find('#laundry-score .pair-summary').isVisible());
  }

  await visit('funding-flows');
  assert.ok(await find('#funding-flows .pair-summary').isHidden());
  await activate('.flow-reveal summary');
  assert.ok(await find('#funding-flows .pair-summary').isVisible());
  assert.deepEqual(await find('.destinations strong:visible').allTextContents(),
    ['OpenAI', prefix ? 'Employees who sold shares' : '卖股的员工']);

  await visit('imo-cutoffs');
  assert.deepEqual(await find('#marks .scale').evaluateAll(scales => scales.map(el => el.querySelectorAll('.filled').length)), [28, 35]);
  assert.equal(await find('#marks .cut:visible').count(), 2);
  await activate('#imo-cutoffs .key label');
  assert.equal(await find('#marks .cut:visible').count(), 0);

  await visit('image-signals');
  for (const stage of ['file', 'capture', 'post']) {
    await activate('#image-signals label:has([value=' + stage + '])');
    assert.ok(await find('#image-explanation .' + stage).isVisible());
    assert.equal(await find('#image-explanation h3:visible').count(), 1);
  }

  await visit('qwen-licenses');
  assert.deepEqual(await find('.edition .count b').allTextContents(), ['5 / 7', '8 / 8']);
  const licenses = await find('.edition a[data-original]').evaluateAll(as => as.map(a => a.pathname));
  assert.equal(new Set(licenses).size, 15);
  assert.ok(licenses.every(path => /\/blob\/[a-f0-9]{40}\/LICENSE$/.test(path)));

  await visit('two-roles');
  await activate('#two-roles .body > details summary');
  assert.deepEqual(await find('#two-roles blockquote:visible time').evaluateAll(ts => ts.map(t => t.dateTime)),
    ['2023-11-29', '2024-03-08']);

  await visit('two-clocks');
  const times = () => find('#opus-dials .value span:visible b').allTextContents();
  assert.deepEqual(await times(), ['7', '20.4']);
  await find('[name=opus-success]:checked').press('ArrowRight');
  assert.deepEqual(await times(), ['7', '100.4']);

  await visit('quarter-vs-year');
  const quarter = () => find('.quarter-reading:visible time').getAttribute('datetime');
  assert.equal(await quarter(), '2024-10-27');
  await find('[name=nvidia-quarter]:checked').press('ArrowLeft');
  assert.equal(await quarter(), '2024-07-28');
  assert.match(await find('.quarter-reading:visible span').innerText(), prefix ? /0\.67B short/ : /还差约 6\.7 亿/);

  await visit('shopping-agent');
  for (const step of ['read', 'compare', 'fill', 'buy']) {
    await activate('#shopping-agent label:has([value=' + step + '])');
    assert.equal(await find('#shopping-actions p.' + step + ':visible').count(), 3);
    assert.equal(await find('#shopping-actions p:visible').count(), 3);
  }

  for (const [id, keys] of [[71, ['token-bill', 'sora-voice']], [134, ['two-clocks', 'claude-code-release']]]) {
    await page.goto(prefix + '/explore/?event=' + id);
    await find('.explore[data-ready]').waitFor();
    assert.deepEqual(await find('[data-comparison]:visible').evaluateAll(as => as.map(a => a.getAttribute('href'))),
      keys.map(key => paths.get(key)));
    await activate('.neighbor:last-child');
    assert.equal(await find('[data-comparison-extra]').count(), 0);
  }
}
