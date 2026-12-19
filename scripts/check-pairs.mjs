import assert from 'node:assert/strict';

// 从读者看到的目录取地址。检查切换后的可见结果，防止隐藏内容提前给出答案。
export async function checkPairs(page, prefix, activate) {
  const find = selector => page.locator(selector);
  await page.goto(prefix + '/');
  const menu = find('.nav-menu');
  if (await menu.isVisible()) {
    await activate(menu);
    const entities = find('.nav-links [data-nav=entities]');
    assert.ok(await entities.isVisible());
    assert.equal(await entities.getAttribute('href'), prefix + '/entities/');
    await activate('.nav-links [data-nav=comparisons]');
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
  } else {
    await activate('.nav-more summary');
    await activate('.nav-list [data-nav=comparisons]');
  }
  await page.waitForURL(prefix + '/#comparisons');
  const paths = new Map(await find('#comparisons ol a:visible').evaluateAll(as => as.map(a => [a.hash.slice(1), a.getAttribute('href')])));
  assert.equal(paths.size, 13);
  const groups = await find('#comparisons [data-comparison-group]').evaluateAll(groups =>
    groups.map(group => Array.from(group.querySelectorAll('a'), link => link.hash.slice(1))));
  assert.equal(groups.length, 4);
  assert.deepEqual(groups.flat(), [...paths.keys()]);
  // 从每组的第一题逐一查看实际接读链接。任意回环、跳题或跨组都会在这里失败。
  const visited = new Set();
  for (const group of groups) {
    let target = paths.get(group[0]);
    for (const key of group) {
      assert.ok(!visited.has(target), 'Comparison loop at ' + target);
      visited.add(target);
      assert.equal(target, paths.get(key), 'Unexpected reading order at ' + key);
      const response = await page.request.get(target);
      assert.ok(response.ok(), target);
      const markup = await response.text();
      target = await page.evaluate(({ markup, key }) => {
        const doc = new DOMParser().parseFromString(markup, 'text/html');
        return doc.getElementById(key)?.querySelector(`[data-reading-next="${key}"]`)?.getAttribute('href');
      }, { markup, key });
    }
    assert.equal(target, prefix + '/#comparisons', 'Missing directory link at the end of ' + group[0]);
  }
  assert.equal(visited.size, paths.size);
  async function visit(key) {
    await page.goto(paths.get(key));
    const pair = find('#' + key);
    await pair.waitFor();
    assert.ok(await pair.evaluate(el => el.scrollWidth <= el.clientWidth + 1), key);
    assert.equal(await pair.locator('[data-copy]').getAttribute('data-copy'), paths.get(key));
    const next = await pair.locator('.related').getAttribute('href');
    assert.ok(next !== paths.get(key) && (next === prefix + '/#comparisons' || [...paths.values()].includes(next)));
    assert.ok(await pair.locator('.archive-links a').count());
  }

  async function reopen(key, params) {
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
      configurable: true, value: { writeText: async text => { window.copied = text; } },
    }));
    await activate('#' + key + ' [data-copy]');
    const link = new URL(await page.evaluate(() => window.copied));
    assert.equal(link.pathname + link.hash, paths.get(key));
    assert.deepEqual(Object.fromEntries(link.searchParams), params);
    await page.goto(prefix + '/');
    await page.goto(link.href);
    for (const [name, value] of Object.entries(params)) {
      assert.equal(await find(`[data-pair-param="${name}"] :checked`).inputValue(), value);
    }
  }

  await activate('#comparisons a[href$="#token-bill"]');
  await page.waitForURL(paths.get('token-bill'));
  for (const [lang, counts, bills] of [
    ['zh', ['64', '42'], ['13.28', '6.64', '4.92']],
    ['en', ['40', '38'], ['9.46', '4.73', '4.68']],
  ]) {
    await activate('label[for=sample-' + lang + ']');
    assert.deepEqual(await find('#sample-results .pages h3:visible b').allTextContents(), counts);
    assert.deepEqual(await find('#sample-results .ledger:visible li b').allTextContents(), bills);
  }
  await activate('#token-bill .study details summary');
  const exact = await find('#token-bill .exact').allTextContents();
  assert.match(exact[0], /0\.132780.*0\.066390.*0\.049195/);
  assert.match(exact[1], /0\.094550.*0\.047275.*0\.046815/);
  assert.deepEqual(await find('#token-bill tbody tr td:last-child:not(.exact)').allTextContents(), ['+17', '+8', '+3', '+1']);
  await activate('#token-bill .sources summary');
  assert.equal(await find('#token-bill .sources [data-original]:visible').count(), 3);
  await reopen('token-bill', { sample: 'en' });
  await activate('[data-lang-switch]');
  const other = prefix ? '' : '/en';
  await page.waitForURL(other + '/stories/price/?sample=en#token-bill');
  assert.ok(await find('#sample-en').isChecked());
  await activate('#token-bill .index');
  await page.waitForURL(other + '/#compare-token-bill');

  await visit('laundry-score');
  assert.ok(await find('#laundry-score .pair-summary').isHidden());
  for (const answer of ['done', 'more']) {
    await activate('label[for=laundry-' + answer + ']');
    assert.ok(await find('#laundry-answer h3.' + answer).isVisible());
    assert.equal(await find('#laundry-answer h3:visible').count(), 1);
    assert.ok(await find('#laundry-score .pair-summary').isVisible());
    assert.equal(await find('#laundry-score .verdict:visible').innerText(), '3 / 4');
    assert.equal(await find('#laundry-answer dd').count(), 2);
  }

  await visit('funding-flows');
  assert.ok(await find('#funding-flows .pair-summary').isHidden());
  await activate('.flow-reveal summary');
  assert.ok(await find('#funding-flows .pair-summary').isVisible());
  assert.deepEqual(await find('.destinations strong:visible').allTextContents(),
    ['OpenAI', prefix ? 'Employees who sold shares' : '卖股的员工']);

  assert.deepEqual(await find('.destinations .raised b').allTextContents(),
    prefix ? ['$6.6B', '$0'] : ['66 亿美元', '0 美元']);
  assert.match(await find('#funding-flows .pair-summary').innerText(), prefix ? /13\.2B/ : /132 亿/);

  await visit('imo-cutoffs');
  assert.deepEqual(await find('#marks .scale').evaluateAll(scales => scales.map(el => el.querySelectorAll('.filled').length)), [28, 35]);
  assert.equal(await find('#marks .cut:visible').count(), 2);
  await activate('#imo-cutoffs .key label:has([value=gap])');
  const lines = await find('#marks .scale .line').evaluateAll(as => as.map(a => a.getBoundingClientRect().left));
  assert.ok(Math.abs(lines[0] - lines[1]) < 1);
  assert.deepEqual(await find('#marks .cut .gap:visible').allTextContents(), ['28 − 29 = −1', '35 − 35 = 0']);
  await reopen('imo-cutoffs', { score: 'gap' });

  await visit('image-signals');
  for (const stage of ['file', 'capture', 'post']) {
    await activate('#image-signals label:has([value=' + stage + '])');
    assert.ok(await find('#image-explanation .' + stage).isVisible());
    assert.equal(await find('#image-explanation h3:visible').count(), 1);
  }

  for (const signal of ['metadata', 'declared', 'traces']) {
    await activate(`#image-signals label:has([value=${signal}])`);
    assert.ok(await find(`#image-signals figcaption .post.${signal}`).isVisible());
    assert.ok(await find(`#image-explanation .post .${signal}`).isVisible());
    assert.equal(await find('#image-signals figcaption span:visible').count(), 1);
  }
  await reopen('image-signals', { image: 'post', signal: 'traces' });
  await activate('#image-signals label:has([value=capture])');
  assert.ok(!new URL(page.url()).searchParams.has('signal'));

  await visit('qwen-licenses');
  assert.deepEqual(await find('.edition .count b').allTextContents(), ['5 / 7', '8 / 8']);
  const licenses = await find('.edition a[data-original]').evaluateAll(as => as.map(a => a.pathname));
  assert.equal(new Set(licenses).size, 15);
  assert.ok(licenses.every(path => /\/blob\/[a-f0-9]{40}\/LICENSE$/.test(path)));

  assert.equal(await find('.edition a[href$="#L16"]').count(), 1);
  assert.equal(await find('.edition a[href$="#L27"]').count(), 1);
  assert.equal(await find('.edition a[href$="#L67"]').count(), 13);

  await visit('two-roles');
  await activate('#two-roles .body > details summary');
  assert.match(await find('#two-roles .body > details').innerText(), /108.*100[\s\S]*Bret Taylor/);
  assert.deepEqual(await find('#two-roles blockquote:visible time').evaluateAll(ts => ts.map(t => t.dateTime)),
    ['2023-11-29', '2024-03-08']);

  await visit('two-clocks');
  const times = () => find('#opus-dials .value span:visible b').allTextContents();
  const chart = () => find('[data-metric=horizon] [aria-pressed=true]').getAttribute('data-group-btn');
  assert.deepEqual(await times(), ['7', '20.4']);
  assert.equal(await chart(), 'p80');
  await find('[name=opus-success]:checked').press('ArrowLeft');
  assert.deepEqual(await times(), ['7', '100.4']);
  assert.equal(await chart(), 'p50');
  await reopen('two-clocks', { horizon: 'p50' });
  assert.equal(await chart(), 'p50');
  assert.deepEqual(await times(), ['7', '100.4']);
  await activate('[data-group-btn=p80]');
  assert.deepEqual(await times(), ['7', '20.4']);
  await reopen('two-clocks', {});
  assert.deepEqual(await times(), ['7', '20.4']);

  await visit('quarter-vs-year');
  const quarter = () => find('.quarter-reading:visible time').getAttribute('datetime');
  assert.equal(await quarter(), '2024-10-27');
  await find('[name=nvidia-quarter]:checked').press('ArrowLeft');
  assert.equal(await quarter(), '2024-07-28');
  assert.match(await find('.quarter-reading:visible span').innerText(), prefix ? /0\.67B short/ : /还差约 6\.7 亿/);

  const reports = new Set();
  for (const option of await find('[name=nvidia-quarter]').all()) {
    await activate(option.locator('..'));
    assert.equal(await quarter(), await option.inputValue());
    reports.add(await find('.quarter-reading:visible a[data-original]').getAttribute('href'));
  }
  assert.equal(reports.size, 8);
  await activate('#quarter-vs-year label:has([value="2023-07-30"])');
  await reopen('quarter-vs-year', { quarter: '2023-07-30' });
  assert.match(await find('.quarter-reading:visible a').getAttribute('href'), /second-quarter-fiscal-2024/);

  await visit('shopping-agent');
  for (const step of ['read', 'compare', 'fill', 'buy']) {
    await activate('#shopping-agent label:has([value=' + step + '])');
    assert.equal(await find('#shopping-actions p.' + step + ':visible').count(), 3);
    assert.equal(await find('#shopping-actions p:visible').count(), 3);
  }

  assert.deepEqual(await find('#shopping-actions .handoff:visible').allTextContents(),
    prefix ? ['You approve', 'Your turn', 'You approve'] : ['需你确认', '你接手', '需你确认']);
  await reopen('shopping-agent', { step: 'buy' });
  await activate('#shopping-agent .index');
  await page.waitForURL(prefix + '/#compare-shopping-agent');
  await find('#compare-shopping-agent:focus').waitFor();
  assert.equal(await find('#comparisons ol a:visible').count(), 13);

  for (const [id, keys] of [[71, ['token-bill', 'sora-voice']], [134, ['two-clocks', 'claude-code-release']]]) {
    await page.goto(prefix + '/explore/?event=' + id);
    await find('.explore[data-ready]').waitFor();
    assert.deepEqual(await find('[data-comparison]:visible').evaluateAll(as => as.map(a => a.getAttribute('href'))),
      keys.map(key => paths.get(key)));
    await activate('.neighbor:last-child');
    assert.equal(await find('[data-comparison-extra]').count(), 0);
  }
}
