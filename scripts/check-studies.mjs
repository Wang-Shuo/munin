import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Exercise the public navigation and the evidence a reader actually encounters.
export async function checkStudies(page, prefix, activate) {
  const get = selector => page.locator(selector);
  const fits = async () => assert.ok(await page.evaluate(() =>
    document.documentElement.scrollWidth <= innerWidth + 1), page.url());
  const phone = async () => get('.nav-menu').isVisible();
  await page.goto(prefix + '/');
  if (await phone()) {
    await activate('.nav-menu');
    const extra = get('.nav-list a');
    const xs = await extra.evaluateAll(as => as.map(a => a.getBoundingClientRect().left));
    assert.equal(xs.length, 6);
    assert.equal(new Set(xs).size, 2);
  } else {
    const more = get('.nav-more summary');
    await more.press('Enter');
    await page.keyboard.press('Tab');
    assert.ok(await get('.nav-list a:focus').count());
    await page.keyboard.press('Escape');
    assert.ok(await get('.nav-more summary:focus').count());
    assert.equal(await get('.nav-list a:visible').count(), 0);
    await activate(more);
    await activate('h1');
    assert.equal(await get('.nav-list a:visible').count(), 0);
  }
  await activate('[data-nav=research]');
  await page.waitForURL(prefix + '/research/');
  assert.equal(await get('.catalog-card').count(), 4);
  await fits();
  await activate('#costs a');
  await page.waitForURL(prefix + '/research/costs/');
  const sliders = get('[data-cache-bill] input');
  const bill = get('[data-cache-bill] output');
  assert.match(await bill.innerText(), /28\.6%/);
  await sliders.first().press('End');
  await sliders.last().press('Home');
  assert.match(await bill.innerText(), /50\.0%/);
  await sliders.first().press('Home');
  assert.match(await bill.innerText(), /\$2\.50.*\b0\.0%/);
  await fits();
  await page.goto(prefix + '/research/reliability/');
  assert.equal(await get('#reliability tbody tr').count(), 5);
  await activate('#reliability summary');
  await get('#reliability details p').waitFor();
  await fits();
  await page.goto(prefix + '/research/open/');
  const preview = get('#open #mistral-5');
  const muse = get('#open #muse-glimmer');
  assert.ok(await preview.locator('p').first().isVisible());
  const terms = await preview.innerText();
  assert.match(terms, prefix ? /any consecutive 12 months/ : /任意连续 12 个月/);
  assert.match(terms, prefix ? /temporary internal use/ : /临时在内部/);
  const evidence = await preview.locator('a[data-original]:visible').evaluateAll(as => as.map(a => a.href));
  assert.equal(evidence.length, 4);
  for (const model of ['Flash', 'Nano']) {
    const card = evidence.find(url => url.includes('/mistralai/NemoChonk-' + model + '-') && url.endsWith('/README.md'));
    assert.match(card, /\/blob\/[a-f0-9]{40}\/README\.md$/);
    assert.ok(evidence.includes(card.replace('/README.md', '/LICENSE.md')));
  }
  assert.ok(await muse.locator('p').first().isVisible());
  const glimmerTerms = await muse.innerText();
  assert.match(glimmerTerms, /Apache 2\.0/);
  assert.match(glimmerTerms, prefix ? /[Rr]edistribution/ : /再分发/);
  assert.match(glimmerTerms, prefix ? /Meta’s separate Usage Policy/ : /Meta 单独列出的《使用政策》/);
  assert.match(glimmerTerms, prefix ? /private or sensitive information/ : /私密或敏感信息/);
  const glimmerEvidence = await muse.locator('a[data-original]:visible').evaluateAll(as => as.map(a => a.href));
  const revision = 'https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B/blob/e1a4fc2f5a3efc1f167d4146ce521a2ecf64c48a/';
  assert.deepEqual(glimmerEvidence.toSorted(), ['LICENSE', 'README.md', 'USAGE_POLICY.md'].map(file => revision + file));
  const schema = await get('script[type="application/ld+json"]').evaluateAll(nodes =>
    nodes.flatMap(node => JSON.parse(node.textContent)['@graph'] ?? []));
  const citations = schema.find(item => item['@type'] === 'Article')?.citation ?? [];
  for (const url of [...evidence, ...glimmerEvidence]) assert.ok(citations.includes(url), url);
  for (const summary of await get('#open details:not(#mistral-5):not(#muse-glimmer) summary').all()) await activate(summary);
  assert.equal(await get('#open details a[data-original]:visible').count(), 10);
  await fits();
  await page.goto(prefix + '/research/money/');
  await activate('#money details:last-of-type summary');
  assert.match(await get('#money details:last-of-type').innerText(), /313,253,007/);
  await fits();
  await page.goto(prefix + '/research/open/');
  await activate(preview.locator('a[href$="#e338"]'));
  await page.waitForURL(prefix + '/chronicle/#e338');
  await activate('#e338 .ev-study');
  await page.waitForURL(prefix + '/research/open/');
  await preview.locator('p').first().waitFor();
  await activate(muse.locator('a[href$="#e340"]'));
  await page.waitForURL(prefix + '/chronicle/#e340');
  await activate('#e340 .ev-study');
  await page.waitForURL(prefix + '/research/open/#muse-glimmer');
  await get('#muse-glimmer:target[open]').waitFor();
  await fits();
  await page.goto(prefix + '/research/');
  await activate('.studies .lead');
  await page.waitForURL(prefix + '/research/developer-productivity/');
  await activate('a[href="#developer-test"]');
  const calc = get('[data-developer-comparison]');
  const total = calc.locator('[data-result]');
  await calc.locator('input').last().fill('28');
  assert.match(await total.innerText(), /70/);
  await calc.locator('input').last().fill('-1');
  assert.equal(await calc.locator('[aria-invalid=true]').count(), 1);
  await activate(calc.locator('[data-restore]'));
  assert.match(await total.innerText(), /7\.1%/);
  await activate('#developer-reproduce summary');
  const asset = await get('#developer-reproduce a[download]').getAttribute('href');
  const script = await page.request.get(asset);
  assert.ok(script.ok());
  assert.equal(await script.text(), await readFile('src/components/research/reproduce-developer-study.py', 'utf8'));
  assert.ok(await get('.study .sources li a[data-original]').count() >= 10);
  await fits();
  if (await phone()) await activate('.nav-menu');
  else await activate('.nav-more summary');
  await activate('[data-nav=revisited]');
  await page.waitForURL(prefix + '/revisited/');
  const statuses = await get('[data-verdict]').evaluateAll(nodes => nodes.map(n => n.dataset.verdict));
  assert.deepEqual(new Set(statuses), new Set(['supported','refuted','changed','partial','pending']));
  for (const year of [2023,2024,2025,2026]) {
    assert.equal(await get('#year-' + year + ' .review').count(), 3);
  }
  await activate('#pause summary');
  assert.equal(await get('#pause [data-original]:visible').count(), 2);
  await activate('#year-2023 header a');
  await page.waitForURL(prefix + '/year/2023/');
  await activate('.yr-review a[href$="#pause"]');
  await page.waitForURL(prefix + '/revisited/#pause');
  await get('#pause:target').waitFor();
  await fits();
}
