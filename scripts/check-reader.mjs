// 本地回归检查。复用 og.mjs 的可选 Playwright 配置，发布构建无需安装浏览器。
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { preview } from 'astro';
import YAML from 'yaml';
import { checkStudies } from './check-studies.mjs';
import { checkEditionReading } from './check-edition-reading.mjs';
import { checkReadingHistory } from './check-reading-history.mjs';
import { checkReaderStudy } from './check-reader-study.mjs';
import { checkEvidence, checkRingChoices } from './check-evidence.mjs';
import { checkChartComparisons } from './check-chart-comparisons.mjs';
import { checkChartReading } from './check-chart-reading.mjs';
import { checkYearbook } from './check-yearbook.mjs';
import { checkSearchJourneys, checkExploreDirections } from './check-search.mjs';
import { checkPairs } from './check-pairs.mjs';
import { checkDesktop } from './check-desktop.mjs';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const catalog = YAML.parse(await readFile(new URL('../src/data/stories.yaml', import.meta.url), 'utf8'));
const cover = YAML.parse(await readFile(new URL('../src/data/cover.yaml', import.meta.url), 'utf8'));
const offset = catalog.findIndex(s => s.slug === cover.story);
assert.ok(offset >= 0);
const stories = [...catalog.slice(offset), ...catalog.slice(0, offset)];

async function checkStories(page, prefix, activate) {
  // 从首页翻完一圈，再反向翻篇并切换语言。篇数、顺序和问题均从导读取。
  const checkPage = async (story, root, home = false) => {
    const expected = story.question[root ? 'en' : 'zh'].replaceAll('*', '');
    await page.waitForURL(root + (home ? '/' : `/stories/${story.slug}/`));
    assert.equal((await page.locator('h1').textContent()).trim(), expected);
    assert.equal(await page.locator('.moment [data-original]').count(), story.parts.length);
    const lang = root ? 'en' : 'zh';
    assert.equal(await page.locator('#ending-h').textContent(), story.ending.heading[lang]);
    assert.equal(await page.locator('.ending-copy p').textContent(), story.ending.body[lang]);
    assert.deepEqual((await page.locator('.ending-links a').allTextContents()).map(s => s.trim()), (story.ending.links ?? []).map(l => l.label[lang]));
    assert.equal(await page.locator('#afterword-h').textContent(), story.afterword.heading[lang]);
    assert.match(await page.locator('#afterword [data-original]').getAttribute('href'), /^https:\/\//);
    assert.equal(await page.locator('.shelf a').count(), stories.length - 1);
    assert.ok(await page.locator('.cover-plate img').evaluate(img => img.naturalWidth > 0));
  };
  await page.goto(prefix + `/stories/${stories[0].slug}/`);
  const read = page.locator('.opening a[href$="#moments-h"]:visible');
  if (await read.count()) {
    await activate(read);
    await page.waitForURL(`**/stories/${stories[0].slug}/#moments-h`);
    await page.waitForFunction(() => {
      const title = document.querySelector('.moment h3').getBoundingClientRect();
      return title.top >= document.querySelector('.nav').getBoundingClientRect().bottom && title.bottom < innerHeight;
    });
    await page.goBack();
  }
  for (const story of stories) {
    await checkPage(story, prefix, false);
    if (story.slug === 'price') {
      const costs = () => page.locator('[data-story-cost] span:visible').allTextContents();
      assert.deepEqual(await costs(), ['$36.00', '$13.00', '$0.21']);
      await page.locator('#cost-total').press('ArrowLeft');
      assert.deepEqual(await costs(), ['$30.00', '$10.00', '$0.15']);
      await activate('label[for=cost-total]');
      assert.deepEqual(await costs(), ['$36.00', '$13.00', '$0.21']);
      assert.equal(await page.locator('#story-bill a').getAttribute('href'), prefix + '/data/llm-api-pricing/?price=output#chart');
    }
    if (story.slug === 'rules') assert.deepEqual(await page.locator('.moment').evaluateAll(rows => rows.map(r => r.id)),
      ['moment-64', 'moment-83', 'moment-110']);
    if (story.slug === 'embodied') {
      assert.match(await page.locator('#moment-280 [data-original]').getAttribute('href'), /youtube.com\/watch\?v=Sq1QZB5baNw/);
      assert.match(await page.locator('.ending-links a').first().getAttribute('href'), /mashable.com/);
    }
    await activate('a[rel=next]');
  }
  await checkPage(stories[0], prefix);
  // 只在翻篇控件内接管方向键，不干扰搜索或正文浏览。
  await page.locator('.turn [rel=next]').press('ArrowRight');
  await checkPage(stories[1], prefix);
  await page.locator('.turn [rel=prev]').press('ArrowLeft');
  await checkPage(stories[0], prefix);
  await activate('a[rel=prev]');
  await checkPage(stories.at(-1), prefix);
  await activate('[data-lang-switch]');
  await checkPage(stories.at(-1), prefix ? '' : '/en');
}

async function checkRecordLinks(page, prefix, activate) {
  await page.goto(prefix + '/');
  assert.equal(await page.locator('.full-archive').getAttribute('href'), prefix + '/chronicle/');
  await page.goto(prefix + '/stories/reasoning/');
  await activate('#moment-102 .record-link');
  await page.waitForURL(prefix + '/events/deepseek-r1-open-source/');
  const sources = await page.locator('.ms-faq dd a').evaluateAll(links => links.map(a => a.hostname));
  assert(sources.includes('api-docs.deepseek.com') && sources.includes('www.nature.com'));
  await page.goBack();
  await page.locator('#moment-102 .record-link').waitFor();
  await page.goto(prefix + '/');
  await activate('.full-archive');
  await page.waitForURL(prefix + '/chronicle/');

  for (const query of ['', '?utm_source=reader']) {
    await page.goto(prefix + '/explore/' + query);
    await page.locator('.line-switch[aria-pressed=true]').waitFor();
    const base = await page.locator('meta[property="og:title"]').getAttribute('content');
    assert.equal(await page.title(), base);
    await activate(page.locator('.line-switch[aria-pressed=false]:visible').first());
    assert.equal(await page.title(), await page.locator('h1').textContent() + ' · ' + base);
    await page.goBack();
    await page.waitForFunction(title => document.title === title, base);
  }
}

async function checkComparisons(page, prefix, activate) {
  const find = selector => page.locator(selector);
  const media = prefix + '/threads/media/#sora-voice';
  const costs = prefix + '/events/deepseek-r1-open-source/#training-costs';
  const story = prefix + '/stories/agents/#claude-code-release';
  await page.goto(prefix + '/stories/media/');
  await activate('.ending-links a[href$="#sora-voice"]');
  await page.waitForURL(media);
  const answer = () => find('#sv-answer h3:visible b').innerText();
  assert.match(await answer(), /^88 /);
  await find('#sora-voice input:checked').press('ArrowRight');
  assert.match(await answer(), /^76 /);
  await activate('#sora-voice label:first-child');
  assert.match(await answer(), /^88 /);
  assert.ok(await find('#sora-voice .order').evaluate(el => {
    const graphic = el.querySelector('svg').getBoundingClientRect();
    const column = el.querySelector('ol').getBoundingClientRect();
    return graphic.height > 0 && Math.abs(graphic.height - column.height) < 1;
  }));
  await activate('#sora-voice summary');
  assert.deepEqual(await find('#sora-voice details li:has(a[data-original]) time').evaluateAll(ts => ts.map(t => t.dateTime)),
    ['2024-02-15', '2024-05-13', '2024-07-30', '2024-09-24', '2024-12-09']);

  await page.goto(prefix + '/stories/reasoning/');
  await activate('.ending-links a[href$="#training-costs"]');
  await page.waitForURL(costs);
  assert.deepEqual(await find('#training-costs .amount strong').allTextContents(),
    prefix ? ['$5,576,000', '$294,000'] : ['557.6', '29.4']);
  await activate('#training-costs summary');
  assert.deepEqual(await find('#training-costs a[data-original]:visible').evaluateAll(as => as.map(a => a.hash)),
    ['#S1.T1', '#page=28']);
  assert.equal(await find('#training-costs .formula:visible').count(), 2);

  await page.goto(prefix + '/explore/?event=114');
  await activate('[data-comparison]');
  await page.waitForURL(story);
  const note = find('#claude-code-release');
  await note.waitFor();
  assert.equal(await note.locator('.span b').textContent(), '87');
  assert.deepEqual(await note.locator('a[data-original]').evaluateAll(as => as.map(a => a.pathname)),
    ['/news/claude-3-7-sonnet', '/news/claude-4']);
  await activate('.code-followup summary');
  assert.ok(await note.isHidden());
  await activate('.code-followup summary');
  assert.ok(await note.isVisible());
}

async function checkInterval(page, prefix, activate) {
  const { slug, parts } = stories.find(s => s.slug === 'reasoning');
  const events = await (await page.request.get(prefix + '/data/events.json')).json();
  const thread = events.filter(e => e.threads.includes(slug));
  const positions = parts.map(p => thread.findIndex(e => e.id === p.id));
  await page.goto(prefix + '/stories/reasoning/');
  // 按线索顺序核对每一段，包含日期相同、编号不同的事件。
  for (const [i, part] of parts.entries()) {
    const interval = thread.slice(positions[i] + 1, positions[i + 1]);
    const links = page.locator(`#moment-${part.id} dialog a[href*="/explore/"]`);
    const ids = await links.evaluateAll(as => as.map(a => Number(new URL(a.href).searchParams.get('event'))));
    assert.deepEqual(ids, interval.map(e => e.id));
  }
  const trigger = page.locator('.interval-open').first();
  assert.match(await trigger.getAttribute('aria-label'), /\d{4}\.\d{2}\.\d{2} — \d{4}\.\d{2}\.\d{2}/);
  const origin = await trigger.evaluate(button => button.closest('.moment').id);
  await activate(trigger);
  const dialog = page.locator('dialog[open]');
  const entry = dialog.locator('a[href*="/explore/"]').first();
  const destination = await entry.evaluate(a => a.href);
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await activate(trigger);
  await activate(entry);
  await page.waitForURL(destination);
  await activate('[data-index-open]');
  const index = page.locator('#thread-index[open]');
  const selected = index.locator('[aria-current]:focus');
  assert.equal(await selected.evaluate(a => a.href), destination);
  assert.deepEqual(await index.locator('[data-event]').evaluateAll(nodes => nodes.map(n => Number(n.dataset.event))),
    thread.map(e => e.id));
  assert.deepEqual(await index.locator('[data-original]').evaluateAll(nodes => nodes.map(n => n.getAttribute('href'))),
    thread.map(e => e.sources[0]));
  await page.keyboard.press('Home');
  await page.keyboard.press('Enter');
  await index.waitFor({ state: 'hidden' });
  assert.equal(await page.locator('h1').innerText(), thread[0].title);

  // 模拟允许和拒绝写入，不触碰本机剪贴板。分享链接不带个人来路。
  const share = new URL(prefix + '/explore/', page.url());
  share.searchParams.set('event', thread[0].id);
  share.searchParams.set('thread', slug);
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    configurable: true, value: { writeText: async text => { window.copied = text; } },
  }));
  await activate('[data-permalink]');
  assert.equal(await page.evaluate(() => window.copied), share.href);
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await activate('[data-permalink]');
  assert.equal(await page.locator('.copy-manually input:visible').inputValue(), share.href);
  await page.keyboard.press('Escape');
  await activate('[data-return]');
  await page.waitForURL(prefix + `/stories/${slug}/#` + origin);
  assert.equal(await dialog.count(), 0);
}

async function checkFilters(page, prefix, activate) {
  // 与存档对照，确保组合条件、计数、刷新后的状态和空结果恢复一致。
  await page.goto(prefix + '/chronicle/?q=2025.01');
  const rows = page.locator('.ev[data-id]:not([hidden])');
  const ids = () => rows.evaluateAll(nodes => nodes.map(n => Number(n.dataset.id)));
  const events = await (await page.request.get('/data/events.json')).json();
  const matches = events.filter(e => e.date.startsWith('2025-01') && e.core && e.video
    && e.category === '模型' && e.threads.includes('reasoning')).map(e => e.id);
  assert.ok(matches.length > 0);
  await activate('[data-f-open]');
  await activate('[data-f=core]');
  await activate('[data-f=video]');
  await activate('[data-f=cat][data-cat="模型"]');
  await page.locator('[data-f-thread]').selectOption('reasoning');
  assert.equal(Number((await page.locator('[data-f-show]').innerText()).match(/\d+/)?.[0]), matches.length);
  await activate('[data-f-show]');
  assert.deepEqual(await ids(), matches);
  assert.deepEqual(Object.fromEntries(new URL(page.url()).searchParams),
    { core: '1', video: '1', cat: '模型', thread: 'reasoning', q: '2025.01' });
  await page.reload();
  assert.deepEqual(await ids(), matches);
  const q = page.locator('[data-f-q]');
  await q.fill('#e103');
  await page.locator('[data-f-empty]').waitFor();
  assert.deepEqual(await ids(), []);
  await activate('[data-f-active] [data-f-remove]');
  assert.equal(await q.inputValue(), '#e103');
  assert.deepEqual(await ids(), [103]);
}

async function checkDirectory(page, prefix, activate) {
  await page.goto(prefix + '/threads/');
  const links = page.locator('.groups a[href^="#"]');
  assert.equal(await links.count(), await page.locator('.index section').count());
  assert.equal(await page.locator('.topic .story').count(), stories.length);
  for (const link of (await links.all()).reverse()) {
    const hash = await link.getAttribute('href');
    await activate(link);
    await page.waitForURL(url => url.hash === hash);
    await page.waitForFunction(hash => {
      const active = document.querySelector('.groups [aria-current]');
      const rect = document.querySelector(hash).getBoundingClientRect();
      const nav = document.querySelector('.groups');
      const sticky = getComputedStyle(nav).position === 'sticky' ? nav : document.querySelector('.nav');
      return active?.hash === hash && rect.top >= sticky.getBoundingClientRect().bottom && rect.bottom <= innerHeight;
    }, hash);
  }
}

async function checkSearch(page, prefix) {
  const input = page.locator('[data-search-dialog] input');
  const hits = page.locator('[data-search-results] li');
  await page.goto(prefix + '/');
  const menu = page.locator('.nav-menu');
  if (await menu.isVisible()) {
    await menu.click();
    assert.equal(await page.locator('.nav-links a:visible').count(), 10);
    await page.keyboard.press('Escape');
    assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    assert.ok(await menu.evaluate(el => document.activeElement === el));
  }
  await page.locator('[data-search-open]').click();
  await hits.first().waitFor();
  for (const [query, ...keys] of [
    ['金牌线', 'imo-cutoffs', 'research-case-math'], ['分词器', 'token-bill'], ['7 小时', 'two-clocks'],
    ['截图', 'image-signals'], ['Qwen 3B 商用', 'qwen-licenses', 'research-open'], ['washing machine', 'shopping-agent'],
    ['Mistral 5 商用', 'research-open'], ['Mistral 5 license', 'research-open'],
    ['Muse Glimmer 商用', 'research-open'], ['Muse Glimmer license', 'research-open'],
  ]) {
    await input.fill(query);
    assert.deepEqual(await hits.locator('a:only-child').evaluateAll(as => as.map(a => a.dataset.result)), keys, query);
  }
  await input.fill('对读');
  assert.equal(await hits.locator('a:only-child').count(), 2);
  await input.fill('洗衣机');
  await input.press('Enter');
  await page.waitForURL(prefix + '/threads/agents/#shopping-agent');
  await page.goBack();
  await page.locator('[data-last-read]:focus').waitFor();
  assert.equal(await input.inputValue(), '洗衣机');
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
  await page.locator('[data-suggest-date]').click();
  assert.equal(await input.inputValue(), '2025.02');
  assert.ok(await hits.count());
  for (const [query, id] of [['GPT-5', '158'], ['GPT-4', '10'], ['深度求索 R1', '102'], ['102', '102']]) {
    await input.fill(query);
    assert.equal(await hits.first().locator('[data-result]').getAttribute('data-result'), id, query);
  }
  assert.equal(await hits.first().locator('[data-id-match]').textContent(), '#102');
  await input.fill('GPT-5.1');
  assert.match(await hits.first().innerText(), /GPT-5\.1/);
  await input.fill('OpenAI');
  assert.ok(await page.locator('[data-search-submit]').isVisible());
  const total = Number((await page.locator('[data-search-submit]').innerText()).match(/\d+/)?.[0]);
  assert.ok(total > 6);
  assert.ok(await page.locator('[data-search-submit]').evaluate(button =>
    button.getBoundingClientRect().bottom <= button.closest('dialog').getBoundingClientRect().bottom));
  await input.press('Enter');
  await page.waitForURL('**/chronicle/?q=OpenAI');
  const rows = page.locator('.ev[data-id]:not([hidden])');
  await page.waitForFunction(n => document.querySelectorAll('.ev[data-id]:not([hidden])').length === n, total);
  const filter = page.locator('[data-f-q]');
  await filter.fill('洗衣机');
  await page.waitForFunction(() => new URLSearchParams(location.search).get('q') === '洗衣机');
  const question = page.locator('[data-f-comparisons] a');
  await question.first().waitFor();
  assert.equal(await question.getAttribute('href'), prefix + '/threads/agents/#shopping-agent');
  assert.equal(await rows.count(), 0);
  assert.ok(await page.locator('[data-f-empty]').isHidden());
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
  const top = await page.locator('[data-search-results]').evaluate(el => el.scrollTop);
  await page.keyboard.press('Enter');
  await page.waitForURL(url => url.pathname + url.search === selected);
  assert.ok(!page.url().includes('DeepSeek'));
  const restored = page.locator('[data-last-read]:focus');
  await page.goBack();
  await restored.waitFor();
  assert.equal(await input.inputValue(), 'DeepSeek');
  assert.equal(await restored.getAttribute('href'), selected);
  assert.equal(await page.locator('[data-search-results]').evaluate(el => el.scrollTop), top);
  // 反复前进、后退仍能回到刚才的搜索，主动关闭才清除。
  await page.goForward();
  await page.locator('[data-return]').click();
  await restored.waitFor();
  assert.equal(await restored.getAttribute('href'), selected);
  await page.keyboard.press('Escape');
  await page.locator('[data-search-open]').click();
  assert.equal(await input.inputValue(), '');
  await page.keyboard.press('Escape');
}

async function checkArchiveReturn(page, prefix, activate) {
  await page.goto(prefix + '/chronicle/?q=2025.01.20');
  await activate('#e103 a[href="#e43"]');
  await page.locator('#e43.is-target').waitFor();
  await page.goBack();
  await page.locator('#e103 .ev-chain-link:focus').waitFor();
  assert.equal(await page.locator('[data-f-q]').inputValue(), '2025.01.20');
  assert.equal(await page.locator('.ev[data-id]:not([hidden])').count(), 3);
  await page.waitForFunction(() => document.querySelector('[data-pos-pill]').textContent.startsWith('2025.01'));
  await page.goForward();
  await page.locator('#e43.is-target').waitFor();
  assert.equal(await page.locator('[data-f-q]').inputValue(), '');
  for (const [path, id] of [['/chronicle/#e102', 'e102'], ['/threads/reasoning/#t-e102', 't-e102']]) {
    await page.goto(prefix + path);
    await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
    const copy = page.locator('#' + id + ' .ev-copy');
    await activate(copy);
    const field = page.locator('#ev-copy-url:focus');
    assert.equal(await field.inputValue(), new URL(prefix + '/chronicle/#e102', page.url()).href);
    assert.match(await page.locator('[data-copy-live]').textContent(), /手动复制|manually/);
    assert.ok(await field.evaluate(el => !el.selectionStart && el.selectionEnd === el.value.length));
    await activate('.ev-copy-manual button');
    assert.ok(await copy.evaluate(el => el === document.activeElement));
  }
}

async function checkMobileCharts(page, activate) {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/data/');
  const tables = page.locator('.dt-sec .chart-table');
  assert.equal(await tables.count(), 10);
  for (const table of await tables.all()) {
    await activate(table.locator('summary'));
    assert.ok(await table.locator('.chart-table-scroll').evaluate(el => el.scrollWidth <= el.clientWidth));
    assert.ok(await table.locator('.chart-src a:visible, .chart-common-source a:visible').evaluateAll(links =>
      links.length > 0 && links.every(link => {
        const r = link.getBoundingClientRect();
        return r.left >= 0 && r.right <= innerWidth && r.height >= 44;
      })));
    await activate(table.locator('summary'));
  }
  const chart = page.locator('.dt-sec [data-chart]').first();
  const tip = chart.locator('[data-chart-tip]');
  const step = chart.locator('[data-chart-step="1"]');
  await activate(step);
  const first = await tip.innerText();
  await activate(step);
  assert.notEqual(await tip.innerText(), first);
  await step.press('Escape');
  assert.ok(await tip.isHidden());

  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/rings/');
  await activate('[data-play]');
  await activate('[data-player-toggle]');
  const bar = page.locator('[data-player-bar]');
  const size = await bar.boundingBox();
  assert.ok(size.width >= 160 && size.height >= 44);
  await bar.tap({ position: { x: size.width * 0.75, y: size.height / 2 } });
  const progress = async () => Number(await bar.getAttribute('aria-valuenow'));
  const paused = await progress();
  assert.ok(Math.abs(paused - 75) <= 1);
  assert.equal(await page.locator('[data-player-toggle]').getAttribute('aria-label'), '继续');
  assert.ok(await page.locator('.sp-bead.seen').count() > 0);
  const date = await page.locator('.spiral--hero .sp-caption').innerText();
  assert.ok((await bar.getAttribute('aria-valuetext')).includes(date));
  await bar.press('ArrowRight');
  assert.equal(await progress(), paused + 5);
  await bar.press('ArrowLeft');
  assert.equal(await progress(), paused);
  await page.setViewportSize({ width: 375, height: 667 });
}

async function checkReadingContext(page, prefix, activate) {
  const find = selector => page.locator(selector);
  await page.goto(prefix + '/rings/');
  assert.deepEqual(await find('#olympiad a').evaluateAll(links => links.map(a => a.hash)), ['#e82', '#e149']);
  const finalColumn = await find('.chart-milestones thead tr > :last-child').textContent();
  assert.match(finalColumn, /首尾间隔|between first and last/);
  assert.equal(await find('.rings-bridge').count(), 2);
  await page.goto(prefix + '/');
  await activate('.data-card[href*="ai-time-horizon"]');
  await find('#chart [data-group=p80]').waitFor();
  assert.match(await find('.ds-head .ds-sub:visible').innerText(), /80%/);
  await activate('[data-group-btn=p50]');
  assert.match(await find('.ds-head .ds-sub:visible').innerText(), /16/);
  await page.goto(prefix + '/data/model-context-windows/');
  const entries = find('.ds-events li');
  assert.equal(await entries.count(), 5);
  assert.equal(await entries.locator('p a[href^="https://"]').count(), 5);
  assert.match(await entries.nth(2).innerText(), /Llama 4 Scout/);
  assert.match(await entries.nth(3).innerText(), /Gemini Helium/);
  assert.match(await entries.last().innerText(), /Claude Opus 5\.6.*Claude Sonnet 5\.6/s);
  await page.goto(prefix + '/threads/price/');
  await activate('[data-group-btn=output]');
  await activate('[data-thread-chart] [data-chart-link]');
  await find('#chart [data-group=output]').waitFor();
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  const citation = find('[data-copy-kind=citation]');
  await activate(citation);
  assert.equal(await find('#ev-copy-url:focus').inputValue(), await citation.getAttribute('data-copy'));
  await page.keyboard.press('Escape');
  assert.ok(await citation.evaluate(el => el === document.activeElement));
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

async function checkStaticComparisons(browser, baseURL) {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false, viewport: { width: 320, height: 640 } });
  const find = selector => page.locator(selector);
  for (const [path, heading] of [
    ['/stories/embodied/#laundry-score', '#laundry-score-title'],
    ['/data/ai-valuations/#funding-flows', '#funding-flows-title'],
    ['/events/deepseek-r1-open-source/#training-costs', '#training-costs dt'],
    ['/stories/agents/#claude-code-release', '.code-followup summary'],
    ['/threads/media/#sora-voice', '#sv-heading'],
  ]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);
    const nav = await find('.nav-links').boundingBox();
    const box = await find(heading).boundingBox();
    assert.ok(box.y >= nav.y + nav.height && box.y < 640, path);
    if (await find('[data-pair]').count()) {
      const answer = find('[data-pair] .pair-summary');
      assert.ok(await answer.isHidden());
      await find('label[for=laundry-more], .flow-reveal summary').click();
      assert.ok(await answer.isVisible());
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path);
  }
  await find('#sora-voice label').last().click();
  assert.match(await find('#sv-answer').innerText(), /76 天/);
  await find('#sora-voice summary').click();
  assert.equal(await find('#sora-voice details li:visible').count(), 5);
  await page.goto('/data/');
  assert.equal(await find('.dt-sec .chart-svg:visible').count(), 10);
  assert.equal(await find('.dt-sec .dt-stat:visible').count(), 10);
  assert.equal(await find('[data-metric]:visible, [data-chart-range]:visible').count(), 0);
  await find('#arc summary').click();
  assert.ok(await find('#arc .chart-src a').first().isVisible());
  for (const prefix of ['', '/en']) {
    await page.goto(prefix + '/research/costs/');
    const bill = find('[data-cache-bill]');
    assert.match(await bill.innerText(), /80%.*(10 万|100,000).*\$3\.50/s);
    assert.match(await bill.innerText(), /\$2\.50.*28\.6%/s);
    assert.equal(await bill.locator('input:visible').count(), 0);
  }
  await page.close();

  // 小屏判分后，第四格的结果必须出现在当前视口，不靠读者继续往下翻。
  const phone = await browser.newPage({ baseURL, isMobile: true, hasTouch: true, viewport: { width: 375, height: 667 } });
  await phone.goto('/stories/embodied/#laundry-score');
  await phone.evaluate(() => document.fonts.ready);
  await phone.locator('label[for=laundry-more]').tap();
  assert.ok(await phone.locator('.verdict').evaluate(el => {
    const rect = el.getBoundingClientRect();
    return rect.top > document.querySelector('.nav').getBoundingClientRect().bottom && rect.bottom <= innerHeight;
  }));
  await phone.close();
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
let server;
try {
  server = await preview({ server: { host: '127.0.0.1', port: 4321 }, logLevel: 'silent' });
  const baseURL = `http://127.0.0.1:${server.server.address().port}`;
  await checkStaticComparisons(browser, baseURL);
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      baseURL, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce',
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 920 },
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.route('https://**/*', (route) => route.abort());
    const find = (selector) => page.locator(selector);
    const activate = (target) => {
      const link = typeof target === 'string' ? find(target) : target;
      return mobile ? link.tap() : link.click();
    };
    const path = () => new URL(page.url()).pathname + new URL(page.url()).search;
    page.setDefaultTimeout(7000);
    const prefix = mobile ? '/en' : '';
    if (!mobile) {
      await checkReadingHistory(page);
      await checkReaderStudy(browser);
    }
    await checkStories(page, prefix, activate);
    await checkEvidence(page, prefix, activate);
    await checkStudies(page, prefix, activate);
    await checkRingChoices(page, prefix, activate);
    await checkRecordLinks(page, prefix, activate);
    await checkComparisons(page, prefix, activate);
    await checkPairs(page, prefix, activate);
    await checkInterval(page, prefix, activate);
    await checkFilters(page, prefix, activate);
    await checkArchiveReturn(page, prefix, activate);
    await checkDirectory(page, prefix, activate);
    await checkYearbook(page, prefix, activate);
    await checkChartReading(page, prefix, activate);
    await checkChartComparisons(page, prefix, activate);
    await checkEditionReading(page, prefix);

    await page.goto('/');
    assert.equal(await find('.story-card').count(), stories.length);
    assert.equal(await find('.recent-list [data-original][href^="https://"]').count(), 6);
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
    if (mobile) assert.ok(await find('.same-day').evaluate(el => Math.abs(innerHeight - el.getBoundingClientRect().bottom) < 1));
    await page.keyboard.press('Escape');
    await activate('[data-compare]');
    await find('[data-marked-date]').waitFor();
    assert.deepEqual(await find('[data-date-legend]:visible').evaluateAll(links => links.map(a => a.closest('section').id)),
      ['usage', 'users', 'china', 'horizon', 'context', 'price', 'capital', 'compute']);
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
      await activate('[data-extras]');
      assert.ok(await find('#reading-sheet #echo blockquote').isVisible());
      assert.ok(await find('#reading-sheet .clip-link').isVisible());
      await page.keyboard.press('Escape');
      await page.evaluate(() => window.scrollTo(0, 295));
      await ruler.tap({ position });
      assert.equal(await find('[data-archive]').getAttribute('href'), '/chronicle/#e82');
      assert.ok(await page.evaluate(() =>
        document.querySelector('h1').getBoundingClientRect().top >= document.querySelector('.nav').getBoundingClientRect().bottom
        && document.querySelector('.event-lead').getBoundingClientRect().bottom <= innerHeight));
    }

    // 从指定段落漫游，经过换线、翻页、图表、语言切换后仍能返回同一段。
    await page.goto('/stories/reasoning/');
    const cited = await find('#moment-102 [data-original]').getAttribute('href');
    await activate('#moment-102 .verify-links a:last-child');
    await find('.explore[data-ready]').waitFor();
    assert.equal(await find('.evidence [data-original]').getAttribute('href'), cited);
    assert.match(await find('.neighbor:last-child').innerText(), /Kimi/);
    assert.deepEqual(await find('.event-chain a').evaluateAll(links => links.map(a => Number(a.dataset.event))), [252, 255]);
    await find('.event-chain [data-event="255"]').press('Enter');
    assert.equal(path(), '/explore/?event=255&thread=reasoning&story=reasoning.102');
    assert.match(await find('h1:focus').textContent(), /R1/);
    assert.equal(await find('[data-return]').getAttribute('href'), '/stories/reasoning/#moment-102');
    await page.goBack();
    await find('.event-chain [data-event="255"]').waitFor();
    assert.equal(await find('.evidence [data-original]').getAttribute('href'), cited);
    if (mobile) assert.ok(await find('.evidence').evaluate(el => el.offsetHeight <= 45));
    await activate('[data-sources]');
    assert.equal(await find('#sources a:has(small)').getAttribute('href'), cited);
    await page.keyboard.press('Escape');
    await activate('button[data-line=open]');
    await activate('.neighbor:last-child');
    await activate('[data-compare]');
    await activate('[data-lang-switch]');
    await activate('[data-marked-date] a:first-child');
    await find('.explore[data-ready]').waitFor();
    assert.equal(await find('[data-return]').getAttribute('href'), '/en/stories/reasoning/#moment-102');
    await activate('[data-return]');
    await page.waitForURL('**/en/stories/reasoning/#moment-102');
    await activate('.all-link');
    await find('#t-events-h').waitFor();
    assert.match(await find('#t-events-h').innerText(), /reasoning/i);
    assert.equal(await find('.ev-guide').count(), 3);
    assert.equal(await find('.sp-bead.sp-story').count(), 3);
    assert.equal(await find('#t-e102 .ev-guide').getAttribute('href'), '/en/stories/reasoning/#moment-102');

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
      await checkMobileCharts(page, activate);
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
    await checkSearch(page, prefix);
    await checkSearchJourneys(page, prefix);
    await checkExploreDirections(page, prefix);
    if (!mobile) await checkDesktop(page, stories);
    await checkReadingContext(page, prefix, activate);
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
