// 运行 npm run build 后执行。只在浏览器内替换 dist 的行、年轮和数据响应，不写入构建目录。
// 每月十件，四件同日，五分之一为里程碑。按 11 月 30 日分卷，覆盖 2024、2028 和 2032 三个闰年。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import ts from 'typescript';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
const read = path => readFileSync('dist' + path, 'utf8');
const events = JSON.parse(read('/data/events.json'));
const epoch = Date.UTC(2022, 10, 30);
const elapsed = utc => (utc - epoch) / 86400000;
const days = [1, 4, 8, 8, 8, 8, 14, 19, 23, 27];
const samples = Array.from({ length: 120 * days.length }, (_, i) => {
  const source = events[i % events.length];
  const utc = Date.UTC(2022, 11 + Math.floor(i / days.length), days[i % days.length]);
  const id = 10001 + i;
  return {
    id, template: source.id, date: new Date(utc).toISOString().slice(0, 10), day: elapsed(utc),
    title: '样本 ' + id + ' · ' + source.title, summary: source.summary, category: source.category,
    threads: source.threads, sources: source.sources, core: i % 5 === 0, era: String(Math.floor(i / 120) + 1),
  };
});
const years = Array.from({ length: 10 }, (_, i) => ({
  key: String(i + 1), start: elapsed(Date.UTC(2022 + i, 10, 30)), end: elapsed(Date.UTC(2023 + i, 10, 29)),
}));
const last = years.at(-1).end;
function median(times) {
  const sorted = [...times].sort((a, b) => a - b);
  const middle = (sorted.length - 1) / 2;
  return Number(((sorted[Math.floor(middle)] + sorted[Math.ceil(middle)]) / 2).toFixed(1));
}

// 与 Spiral.astro 使用同一份几何实现，不在测试里另建一条螺旋线。
const compiled = ts.transpileModule(readFileSync('src/lib/spiral.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { makeGeo, layoutBeads, trackPath } = await import('data:text/javascript;base64,' + Buffer.from(compiled.outputText).toString('base64'));
const geo = makeGeo(last);
assert.equal(geo.turns, 10, '2032.11.29 仍在第十年');
assert.equal(makeGeo(last + 1).turns, 11, '2032.11.30 开始第十一年');
// 另测集中发布日。即使超过七个原有候选位置，按实际 SVG 的一位小数仍可区分。
const batch = layoutBeads(geo, Array.from({ length: 12 }, () => ({ day: 2800 })), 7.2, 4.4);
assert.equal(new Set(batch.map(b => b.x.toFixed(1) + ',' + b.y.toFixed(1))).size, batch.length);
const times = [];
let points;
for (let run = 0; run < 6; run++) {
  const start = performance.now();
  points = layoutBeads(geo, samples, 7.2, 4.4);
  if (run) times.push(performance.now() - start);
}
assert.equal(points.length, samples.length);
const beads = samples.map(({ id, day, title, date, category, core, threads, era }, i) => {
  const { x, y, r } = points[i];
  assert(r > 0 && Math.hypot(x, y) + r <= 520, '年轮坐标越界 #' + id);
  return { id, d: day, t: title, dt: date.replaceAll('-', '.'), c: category, k: Number(core), th: threads, era,
    x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), r };
});
const centers = new Set(beads.map(b => b.x + ',' + b.y)).size;
let overlaps = 0;
for (const [i, a] of beads.entries()) {
  for (let j = 0; j < i; j++) {
    const b = beads[j];
    if (Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r) overlaps++;
  }
}
console.log('十年样本 · 10 卷 / 120 个月 / 1,200 件 / 120 组同日四件');
console.log('年轮布局中位数 ' + median(times) + ' ms，唯一圆心 ' + centers + '，圆面相交 ' + overlaps + ' 对');

// 离屏解析真实页面。保留构建用到的样式属性、事件正文长度和交互脚本，避免将造数据时间算入渲染。
function createFixtures({ chronicle, rings, samples, years, beads, last, path }) {
  const parse = html => new DOMParser().parseFromString(html, 'text/html');
  const archive = parse(chronicle);
  const clone = (el, selector) => el.querySelector(selector).cloneNode(true);
  const rows = new Map([...archive.querySelectorAll('.ev[data-id]')].map(row => [Number(row.dataset.id), row]));
  const volume = clone(archive, '.st');
  const month = clone(volume, '.mo');
  const yearLink = clone(archive, '.rail-year');
  const tick = clone(archive, '.rail-tick');
  const cursor = archive.querySelector('[data-rail-cursor]');
  const select = archive.querySelector('[data-f-jump]');
  const empty = archive.querySelector('[data-f-empty]');
  archive.querySelectorAll('.st, .rail-year, .rail-tick, .rail-y, [data-f-jump] option[value^="year-"]').forEach(el => el.remove());
  archive.querySelectorAll('[data-today-count]').forEach(el => { el.textContent = last; });
  volume.querySelectorAll('.mo').forEach(el => el.remove());
  month.querySelector('.mo-list').replaceChildren();
  let list;
  for (const { key, start, end } of years) {
    const section = volume.cloneNode(true);
    section.id = 'year-' + key;
    Object.assign(section.dataset, { year: key, start, end });
    section.querySelector('.st-verb').textContent = '第 ' + key + ' 年';
    select.add(new Option(key, section.id));
    const link = yearLink.cloneNode(true);
    link.href = '#' + section.id;
    link.dataset.year = key;
    link.textContent = key;
    link.style.top = start / last * 100 + '%';
    link.style.height = (end - start) / last * 100 + '%';
    cursor.before(link);
    empty.before(section);
    for (const entry of samples.filter(e => e.era === key)) {
      const { id, day, date, title, core } = entry;
      if (list?.parentElement.dataset.month !== date.slice(0, 7)) {
        const group = month.cloneNode(true);
        group.dataset.month = date.slice(0, 7);
        group.querySelector('.mo-m').textContent = date.slice(5, 7) + ' 月';
        group.querySelector('.mo-y').textContent = date.slice(0, 4) + ' 年';
        list = group.querySelector('.mo-list');
        section.append(group);
      }
      const row = rows.get(entry.template).cloneNode(true);
      row.id = 'e' + id;
      Object.assign(row.dataset, { id, day, date, core: Number(core) });
      row.classList.toggle('ev--core', core);
      row.querySelector('.ev-id').textContent = '#' + id;
      row.querySelector('.ev-d-n').textContent = date.slice(-2);
      row.querySelector('.ev-day').textContent = date;
      row.querySelector('.ev-anchor').textContent = title;
      row.querySelector('.ev-anchor').href = '#' + row.id;
      list.append(row);
      const mark = tick.cloneNode(true);
      mark.dataset.id = id;
      mark.classList.toggle('core', core);
      mark.style.top = day / last * 100 + '%';
      cursor.before(mark);
    }
  }
  const chart = parse(rings);
  chart.querySelector('[data-sp-beads]').textContent = JSON.stringify(beads).replaceAll('<', '\\u003c');
  for (const fig of chart.querySelectorAll('[data-spiral]')) {
    Object.assign(fig.dataset, { turns: years.length, anniv: last + 1, buildDay: last });
    fig.querySelectorAll('.sp-track, .sp-ghost').forEach(line => line.setAttribute('d', path));
    fig.querySelector('.sp-future').removeAttribute('d');
    const circle = clone(fig, '.sp-bead');
    fig.querySelector('.sp-beads').replaceChildren(...beads.map(b => {
      const node = circle.cloneNode(true);
      node.setAttribute('class', 'sp-bead' + (b.k ? ' core' : ''));
      node.setAttribute('cx', b.x);
      node.setAttribute('cy', b.y);
      node.setAttribute('r', b.r);
      return node;
    }));
  }
  const html = doc => '<!doctype html>' + doc.documentElement.outerHTML;
  return { '/chronicle/': html(archive), '/rings/': html(chart) };
}

// 计时从控件收到 click 到下一次绘制之后的第一帧，包含排版，排除 Playwright 定位及等待。
async function timedClick(locator) {
  await locator.evaluate(el => {
    el.addEventListener('click', () => {
      const start = performance.now();
      window.nextPaint = new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.now() - start))));
    }, { once: true, capture: true });
  });
  await locator.click();
  return locator.page().evaluate(() => window.nextPaint);
}

async function checkArchive(page) {
  const visible = () => page.locator('.ev:not([hidden])').evaluateAll(nodes => nodes.map(n => Number(n.dataset.id)));
  const all = samples.map(e => e.id);
  const core = samples.filter(e => e.core).map(e => e.id);
  const target = samples[935];
  // 浏览器固定在第十卷末日。导航耗时由外部单调时钟测量，避免把上页交互计入新页。
  const start = performance.now();
  await page.goto('/chronicle/#e' + target.id, { waitUntil: 'domcontentloaded' });
  const confirmAnchor = () => page.waitForFunction(({ id, day }) => {
    const row = document.getElementById('e' + id);
    const gap = row.getBoundingClientRect().top - document.querySelector('[data-filters]').getBoundingClientRect().bottom;
    return row.classList.contains('is-target') && gap > 0 && gap < 24 &&
      document.querySelector('[data-rail-label]').title.endsWith('第 ' + day + ' 天');
  }, target);
  await confirmAnchor();
  const ready = performance.now() - start;
  assert.equal(await page.locator('.mo').count(), 120);
  assert.deepEqual(await visible(), all);
  const sort = [], filter = [];
  for (let i = 0; i < 6; i++) {
    sort.push(await timedClick(page.locator('[data-f-sort]')));
    assert.deepEqual(await visible(), i % 2 ? all : [...all].reverse());
    await confirmAnchor();
  }
  await page.locator('[data-f-open]').click();
  for (let i = 0; i < 6; i++) {
    filter.push(await timedClick(page.locator('[data-f=core]')));
    assert.deepEqual(await visible(), i % 2 ? all : core);
  }
  await page.locator('[data-f-show]').click();
  await page.locator('[data-f-q]').fill('2031-05-08');
  await page.waitForFunction(() => document.querySelectorAll('.ev:not([hidden])').length === 4);
  assert.deepEqual(await visible(), samples.filter(e => e.date === '2031-05-08').map(e => e.id));
  await page.locator('[data-f-clear]').click();
  assert.deepEqual(await visible(), all);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  return { anchor: Math.round(ready), filter: median(filter), sort: median(sort) };
}

async function checkRings(page, mobile) {
  const start = performance.now();
  await page.goto('/rings/', { waitUntil: 'domcontentloaded' });
  const hero = page.locator('.spiral--hero');
  const circles = hero.locator('.sp-bead');
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const ready = performance.now() - start;
  assert.equal(await circles.count(), samples.length);
  assert(await circles.evaluateAll(nodes => nodes.every(n => n.getBBox().width > 0 && n.getScreenCTM())));
  // 同一天的四个相邻点：从第一个点打开选单，明确选择最后一件。
  const i = 902;
  const point = circles.nth(i);
  await point.scrollIntoViewIfNeeded();
  const rect = await point.boundingBox();
  const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
  if (mobile) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  const choices = hero.locator('dialog[open] [data-sp-event]');
  await choices.first().waitFor();
  assert.deepEqual(await choices.evaluateAll(nodes => nodes.map(n => Number(n.dataset.spEvent))),
    samples.filter(e => e.day === samples[i].day).map(e => e.id));
  const selection = await timedClick(choices.last());
  const card = hero.locator('[data-sp-card]');
  const chosen = samples[i + 3];
  await card.locator('.sp-card-src').first().waitFor();
  assert.equal(await card.locator('.sp-card-title').textContent(), chosen.title);
  assert.equal(await card.locator('.sp-card-more').getAttribute('href'), '/chronicle/#e' + chosen.id);
  await page.keyboard.press('Escape');
  await hero.press('End');
  await hero.press('Enter');
  await card.waitFor();
  assert.equal(await card.locator('.sp-card-title').textContent(), samples.at(-1).title);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  return { rings: Math.round(ready), selection: Math.round(selection) };
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const builder = await browser.newPage();
  await builder.route('**/*', route => route.abort());
  const pages = await builder.evaluate(createFixtures, {
    chronicle: read('/chronicle/index.html'), rings: read('/rings/index.html'), samples, years, beads, last,
    path: trackPath(geo, 0, last),
  });
  await builder.close();
  console.log('合成 HTML 的 gzip 体积', Object.fromEntries(Object.entries(pages).map(([key, html]) => [key, gzipSync(html).length + ' B'])));
  const index = JSON.parse(read('/data/search-index.json'));
  pages['/data/events.json'] = JSON.stringify(samples);
  pages['/data/search-index.json'] = JSON.stringify(Object.fromEntries(samples.map(s => [s.id, index[s.template]])));
  // 只为获取同源浏览器环境。每个请求都由 route 处理，无需监听端口或访问外部网络。
  const baseURL = 'http://127.0.0.1:45197';
  for (const mobile of [false, true]) {
    const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 960 };
    const page = await browser.newPage({ baseURL, viewport, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', timezoneId: 'Asia/Shanghai' });
    page.setDefaultTimeout(9000);
    await page.clock.setFixedTime(new Date('2032-11-29T12:00:00+08:00'));
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => {
      const { origin, pathname } = new URL(route.request().url());
      if (origin !== baseURL) return route.abort();
      if (Object.hasOwn(pages, pathname)) return route.fulfill({ body: pages[pathname],
        contentType: pathname.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8' });
      return route.fulfill({ path: 'dist' + pathname });
    });
    const archive = await checkArchive(page);
    const rings = await checkRings(page, mobile);
    assert.deepEqual(errors, []);
    console.log(viewport.width + 'px · ms（归档锚点定位 / 筛选与排序中位数 / 年轮 DOM 就绪后两帧 / 选中）', { ...archive, ...rings });
    await page.close();
  }
  assert.equal(centers, samples.length, '按 SVG 精度排布后不能出现完全重叠的珠子');
  assert.equal(overlaps, 0, '每月四件同日的十年样本不能重叠');
} finally {
  await browser.close();
}
