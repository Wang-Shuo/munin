// 本地回归检查。复用 og.mjs 的可选 Playwright 配置，发布构建无需安装浏览器。
import assert from 'node:assert/strict';
import { preview } from 'astro';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');

async function checkSearch(page, prefix) {
  const input = page.locator('[data-search-dialog] input');
  const hits = page.locator('[data-search-results] li');
  await page.goto(prefix + '/');
  await page.locator('[data-search-open]').click();
  await hits.first().waitFor();
  // 用完整档案作对照，逐日检查不补零的写法。超过六条时只检查预览上限和日期。
  const failures = await input.evaluate(async (field, prefix) => {
    const events = await fetch(prefix + '/data/events.json').then(r => r.json());
    const dates = new Map();
    for (const { date } of events) {
      if (date.length === 10) dates.set(date, (dates.get(date) ?? 0) + 1);
    }
    const failures = [];
    for (const [date, count] of dates) {
      field.value = date.split('-').map(Number).join('.');
      field.dispatchEvent(new Event('input', { bubbles: true }));
      const visible = [...document.querySelectorAll('[data-search-results] time')];
      if (visible.length !== Math.min(6, count) || visible.some(t => t.dateTime !== date)) failures.push(date);
    }
    return failures;
  }, prefix);
  assert.deepEqual(failures, []);
  const dates = ['2025.01.20', '2025.1.20', '2025年1月20日', '2025/1/20', '20250120'];
  for (const date of dates) {
    await input.fill(date);
    assert.deepEqual(await hits.locator('time').allTextContents(), Array(3).fill('2025.01.20'));
  }
  await input.fill('2025-02-29');
  assert.equal(await hits.count(), 0);
  assert.match(await page.locator('[data-search-count]').innerText(), /日期无效|Invalid date/);
  await input.fill('GPT-5.1');
  assert.match(await hits.first().innerText(), /GPT-5\.1/);
  await input.fill('OpenAI');
  const total = Number((await page.locator('[data-search-submit]').innerText()).match(/\d+/)?.[0]);
  assert.ok(total > 6);
  assert.ok(await page.locator('[data-search-submit]').evaluate(button =>
    button.getBoundingClientRect().bottom <= button.closest('dialog').getBoundingClientRect().bottom));
  await input.press('Enter');
  await page.waitForURL('**/chronicle/?q=OpenAI');
  const rows = page.locator('.ev[data-id]:not([hidden])');
  await page.waitForFunction(n => document.querySelectorAll('.ev[data-id]:not([hidden])').length === n, total);
  const filter = page.locator('[data-f-q]');
  for (const query of [...dates, '2025-02-29', 'GPT-5.1', '#e102']) {
    await filter.fill(query);
    await page.waitForFunction(q => new URLSearchParams(location.search).get('q') === q, query);
    const ids = await rows.evaluateAll(nodes => nodes.map(n => n.id));
    if (query === '2025-02-29') {
      assert.deepEqual(ids, []);
      assert.match(await page.locator('[data-f-empty-msg]').innerText(), /日期无效|Invalid date/);
    } else if (query === 'GPT-5.1') assert.ok(ids.includes('e174'));
    else if (query === '#e102') assert.deepEqual(ids, ['e102']);
    else assert.deepEqual(ids, ['e102', 'e103', 'e104']);
  }
  await page.locator('[data-search-open]').click();
  await input.fill('DeepSeek');
  await hits.nth(1).waitFor();
  await input.press('ArrowDown');
  assert.ok(await hits.first().locator('a:first-child:focus').count());
  await page.keyboard.press('Tab');
  assert.ok(await hits.first().locator('[data-original]:focus').count());
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('ArrowDown');
  const selected = await hits.nth(1).locator('a:focus').getAttribute('href');
  await page.keyboard.press('Enter');
  await page.waitForURL(url => url.pathname + url.search === selected);
}

async function checkFallbacks(page, prefix) {
  const archiveLink = () => page.locator('[data-archive]').evaluate(a => a.pathname + a.hash);
  await page.goto(prefix + '/explore/?event=99999');
  assert.match(await page.locator('h1').innerText(), /没有找到这条记录|Event not found/);
  assert.equal(await archiveLink(), prefix + '/chronicle/#search');
  assert.equal(await page.locator('main [data-original]:visible').count(), 0);
  await page.route('**/_astro/*.js', route => route.abort());
  const events = await (await page.request.get(prefix + '/data/events.json')).json();
  for (const id of [86, 272]) {
    const event = events.find(e => e.id === id);
    await page.goto(prefix + '/explore/?event=' + id);
    assert.equal(await page.locator('h1').innerText(), event.title);
    assert.equal(await page.locator('main [data-original]').getAttribute('href'), event.sources[0]);
    assert.equal(await archiveLink(), prefix + '/chronicle/#e' + id);
    assert.equal(await page.locator('.warning').isVisible(), !!event.verify);
  }
  await page.unroute('**/_astro/*.js');
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
let server;
try {
  server = await preview({ server: { host: '127.0.0.1', port: 4321 }, logLevel: 'silent' });
  const baseURL = `http://127.0.0.1:${server.server.address().port}`;
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      baseURL, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce',
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 920 },
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('https://**/*', (route) => route.abort());
    const find = (selector) => page.locator(selector);
    const activate = (selector) => mobile ? find(selector).tap() : find(selector).click();
    const path = () => new URL(page.url()).pathname + new URL(page.url()).search;
    page.setDefaultTimeout(7000);

    await page.goto('/');
    assert.equal(await find('.moment').count(), 3);
    assert.equal(await find('.moment [data-original][href^="https://"]').count(), 3);
    await activate('[data-search-open]');
    const input = find('[data-search-dialog] input');
    await input.fill('#e102');
    await find('[data-search-results] li').first().waitFor();
    assert.equal(await find('[data-search-results] li').count(), 1);
    await input.press('Enter');
    await find('.line-switch[aria-pressed=true]').waitFor();
    assert.match(await find('h1').innerText(), /DeepSeek-R1/);
    await activate('button[data-line=open]');
    assert.equal(path(), '/explore/?event=102&thread=open');
    assert.match(await find('.neighbor:first-child').innerText(), /MiniMax-01/);
    await activate('.same');
    assert.ok(await find('.same-day [data-event="104"]').isVisible());
    await page.keyboard.press('Escape');
    await activate('[data-compare]');
    await find('[data-marked-date]').waitFor();
    assert.equal(await find('[data-date-legend]:visible').count(), 6);
    await activate('[data-lang-switch]');
    await find('[data-marked-date]').waitFor();
    await activate('[data-marked-date] a:first-child');
    await find('.line-switch[aria-pressed=true]').waitFor();
    assert.equal(path(), '/en/explore/?event=102&thread=open');
    await activate('button[data-line=reasoning]');
    await find('button[data-line=reasoning]').focus();
    await page.keyboard.press('ArrowRight');
    assert.match(await find('h1').innerText(), /Kimi/);
    assert.equal(await find('.line-switch[aria-pressed=true]:focus').count(), 1);

    // 此时选择第一件事，标题变短，触屏的合成 click 不应误点下方的档案链接。
    const ruler = find('.ruler');
    await ruler.scrollIntoViewIfNeeded();
    const position = { x: 10, y: 24 };
    if (mobile) await ruler.tap({ position });
    else await ruler.click({ position });
    assert.equal(await ruler.getAttribute('aria-valuenow'), '1');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    if (mobile) {
      await page.setViewportSize({ width: 375, height: 667 });
      await page.goto('/explore/?event=102&thread=reasoning');
      await activate('[aria-controls=echo]');
      await page.evaluate(() => window.scrollTo(0, 295));
      await ruler.tap({ position });
      assert.match(await find('h1').innerText(), /AlphaProof/);
      assert.ok(await page.evaluate(() =>
        document.querySelector('h1').getBoundingClientRect().top >= document.querySelector('.nav').getBoundingClientRect().bottom
        && document.querySelector('.event-lead').getBoundingClientRect().bottom <= innerHeight));
    }

    // 从指定段落漫游，经过换线、翻页、图表、语言切换后仍能返回同一段。
    await page.goto('/');
    await activate('#moment-102 .verify-links a:last-child');
    await activate('button[data-line=open]');
    await activate('.neighbor:last-child');
    await activate('[data-compare]');
    await activate('[data-lang-switch]');
    await activate('[data-marked-date] a:first-child');
    await find('.explore[data-ready]').waitFor();
    assert.equal(await find('[data-return]').getAttribute('href'), '/en/#moment-102');
    await activate('[data-return]');
    await page.waitForURL('**/en/#moment-102');
    await activate('.all-link');
    await find('#t-events-h').waitFor();
    assert.match(await find('#t-events-h').innerText(), /reasoning/i);
    assert.equal(await find('.ev-guide').count(), 3);
    assert.equal(await find('.sp-bead.sp-story').count(), 3);
    assert.equal(await find('#t-e102 .ev-guide').getAttribute('href'), '/en/#moment-102');

    // 延迟排版的月份高度会变化。分享链接的正文、手机提示和桌面标尺应当同步。
    for (const id of [102, 46]) {
      await page.goto('/chronicle/#e' + id);
      await find('#e' + id + '.is-target').waitFor();
      await page.waitForFunction(({ id, mobile }) => {
        const row = document.getElementById('e' + id);
        const expected = row.dataset.date.slice(0, 7).replace('-', '.') + ' · 第 ' + row.dataset.day + ' 天';
        const offset = row.getBoundingClientRect().top - document.querySelector('[data-filters]').getBoundingClientRect().bottom;
        return offset > 0 && offset < 24 && document.querySelector('[data-rail-label]').title === expected
          && (!mobile || document.querySelector('[data-pos-pill]').textContent === expected);
      }, { id, mobile });
    }

    if (mobile) {
      for (const prefix of ['', '/en']) {
        await page.goto(prefix + '/rings/');
        await page.evaluate(() => document.fonts.ready);
        for (const width of [320, 359, 360, 390]) {
          await page.setViewportSize({ width, height: 667 });
          assert.ok(await page.evaluate(() => {
            const rect = n => n.getBoundingClientRect();
            const buttons = [...document.querySelectorAll('.nav-actions > *')].map(rect);
            const labels = [...document.querySelectorAll('.chart-svg--narrow .cap-era')].map(rect);
            return document.documentElement.scrollWidth <= innerWidth
              && buttons.every((b, i) => b.width >= 24 && b.right <= innerWidth && (!i || b.left > buttons[i-1].right))
              && labels.length > 1 && labels.every((b, i) => !i || b.left > labels[i-1].right);
          }), prefix + ' ' + width);
        }
        assert.equal(await find('.chart:has(.cap-svg) table a').count(), 12);
      }
      await page.goto('/chronicle/#e46');
      await find('#e46.is-target').waitFor();
      const video = find('video[data-src]').first();
      await video.scrollIntoViewIfNeeded();
      assert.equal(await video.getAttribute('src'), null);
      const requested = page.waitForRequest(/\.mp4$/);
      await activate('[data-vid-toggle]');
      await requested;
    }
    const prefix = mobile ? '/en' : '';
    await checkSearch(page, prefix);
    await checkFallbacks(page, prefix);
    await page.goto('/#day=2024-05-13').catch((error) => {
      if (!error.message.includes('ERR_ABORTED')) throw error;
    });
    await page.waitForURL('**/rings/#day=2024-05-13');
    assert.equal(await find('[data-day-input]').inputValue(), '2024-05-13');
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`✓ ${mobile ? '手机' : '桌面'}阅读、查证、漫游、图表和年轮链接`);
  }
} finally {
  await browser.close();
  await server?.stop();
}
