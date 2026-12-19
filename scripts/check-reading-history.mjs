// Use an isolated browser context. Test fixtures never touch the reader's existing profile.
// BASE_URL=http://127.0.0.1:4321 node scripts/check-reading-history.mjs
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

export async function checkReadingHistory(host) {
  if (host.url() === 'about:blank') await host.goto('/');
  const baseURL = new URL(host.url()).origin;
  const browser = host.context().browser();
  const context = await browser.newContext({ baseURL, reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const key = 'munin.reading.v1';
  const errors = [];
  const requests = [];
  page.setDefaultTimeout(8500);
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (request.url().includes('/data/events.json')) requests.push(request); });
  await context.route('https://**/*', route => route.abort());
  const get = selector => page.locator(selector);
  const load = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
  const checkFit = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  try {
    await page.goto('/');
    await page.waitForFunction(k => localStorage.getItem(k), key);
    assert.equal(await get('[data-reading]').isVisible(), false);
    assert.equal((await load()).position, undefined);
    await page.goto('/stories/agents/#moment-91');
    await page.waitForFunction(k => JSON.parse(localStorage.getItem(k)).position?.part === 'moment-91', key);
    await page.goto('/en/');
    const resume = get('[data-resume]');
    await resume.waitFor();
    assert.equal(new URL(await resume.getAttribute('href'), page.url()).pathname, '/en/stories/agents/');
    assert.match(await resume.getAttribute('href'), /#moment-91$/);
    assert.match(await resume.textContent(), /Continue reading/);
    assert.ok(await checkFit());
    await resume.click();
    await page.waitForURL('**/en/stories/agents/#moment-91');
    await page.goto('/#moment-102');
    await page.waitForURL('**/stories/reasoning/#moment-102');
    await page.locator('[data-story=reasoning] #moment-102:target').waitFor();
    await page.waitForFunction(k => JSON.parse(localStorage.getItem(k)).position?.part === 'moment-102', key);
    await page.goto('/en/stories/reasoning/');
    await resume.waitFor();
    assert.match(await resume.getAttribute('href'), /#moment-102$/);
    await page.goto('/threads/');
    await get('[data-follow=agents]').click();
    await get('[data-follow=reasoning]').click();
    assert.ok(await checkFit());
    await page.goto('/en/threads/agents/');
    assert.equal(await get('[data-follow=agents]').getAttribute('aria-pressed'), 'true');
    await get('[data-follow=agents]').click();
    assert.equal((await load()).follows.agents, undefined);
    await get('[data-follow=agents]').click();
    // Simulate an older acknowledged edition, including an older event added retroactively.
    const first = await page.evaluate(k => {
      const s = JSON.parse(localStorage.getItem(k));
      s.editions = s.editions.slice(2);
      const id = s.follows.agents.shift();
      s.follows.reasoning.pop();
      localStorage.setItem(k, JSON.stringify(s));
      return id;
    }, key);
    requests.length = 0;
    await page.goto('/');
    await page.reload();
    assert.equal(await get('[data-edition]:not([hidden])').count(), 2);
    assert.equal(await get('.edition').isVisible(), false);
    await get('[data-editions] summary').click();
    assert.equal(await get('[data-edition]:visible a').count(), 2);
    await page.goto('/en/');
    assert.equal(await get('[data-edition]:not([hidden])').count(), 2);
    assert.equal(requests.length, 0);
    await get('[data-following] summary').click();
    await get('[data-event-list] a').first().waitFor();
    assert.deepEqual(requests.map(r => r.url()), [baseURL + '/en/data/events.json']);
    assert.equal(requests[0].headers().referer, undefined);
    assert.equal(await get('[data-event-list] a').count(), 2);
    await get('[data-filter]').selectOption('agents');
    assert.equal(await get('[data-event-list] a').count(), 1);
    assert.match(await get('[data-event-list] a').getAttribute('href'), new RegExp('#e' + first + '$'));
    await get('[data-read-additions]').click();
    await page.reload();
    await get('[data-following] summary').click();
    await get('[data-event-list] a').first().waitFor();
    assert.equal(await get('[data-event-list] a').count(), 1);
    assert.ok(await checkFit());
    await get('[data-read-additions]').click();
    await get('[data-editions] summary').click();
    await get('[data-read-editions]').click();
    await page.reload();
    assert.equal(await get('[data-editions]').isVisible(), false);
    assert.equal(await get('[data-following]').isVisible(), true);
    const other = await page.context().newPage();
    await other.goto(baseURL + '/about/#reading-h');
    await other.locator('[data-pause]').click();
    await get('[data-reading]').waitFor({state:'hidden'});
    const saved = await load();
    await page.goto('/stories/price/#afterword');
    assert.deepEqual(await load(), saved);
    await other.locator('[data-clear]').click();
    await other.locator('[data-cancel]').click();
    assert.deepEqual(await load(), saved);
    await other.locator('[data-clear]').click();
    await other.locator('[data-erase]').click();
    assert.deepEqual(await load(), {paused:true});
    await other.locator('[data-pause]').click();
    await page.goto('/stories/agents/#ending-h');
    await page.waitForFunction(k => JSON.parse(localStorage.getItem(k)).position?.part === 'ending-h', key);
    await other.close();
    await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Disabled', 'SecurityError'); } }));
    await page.goto('/about/#reading-h');
    await get('[data-feedback]').waitFor();
    assert.match(await get('[data-feedback]').innerText(), /无法保存/);
    await page.goto('/stories/agents/');
    assert.equal(await get('[data-reading]').isVisible(), false);
    assert.ok(await get('.moment').first().isVisible());
    assert.deepEqual(errors, []);
  } finally { await page.context().close(); }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  try {
    const host = await browser.newPage({ baseURL: process.env.BASE_URL ?? 'http://127.0.0.1:4321' });
    await checkReadingHistory(host);
    console.log('Local reading, bilingual bookmarks, followed threads and privacy controls passed.');
  } finally { await browser.close(); }
}
