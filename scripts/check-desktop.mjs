// 由 check-reader.mjs 在已有的本地预览与浏览器会话中运行。
import assert from 'node:assert/strict';

async function covers(page, stories) {
  for (const [width, prefix] of [[1024, ''], [1280, '/en']]) {
    await page.setViewportSize({ width, height: 720 });
    await page.goto(prefix + `/stories/${stories[0].slug}/`);
    const next = page.locator('.turn [rel=next]');
    await page.evaluate(() => document.fonts.ready);
    const first = await next.boundingBox();
    await next.focus();
    // 只聚焦一次。每翻一篇都检查旧坐标下的命中目标和下一次按键的接收者。
    for (const story of [...stories.slice(1), stories[0]]) {
      await page.keyboard.press('ArrowRight');
      await page.locator(`[data-story="${story.slug}"] .turn [rel=next]:focus`).waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert.ok(await next.evaluate((el, box) =>
        el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)), first), story.slug);
    }
  }
  await page.setViewportSize({ width: 761, height: 680 });
  await page.goto('/en/stories/reasoning/');
  assert.equal(await page.locator('.moment:nth-child(2) .interval-track i:visible').count(), 0);
  assert.ok(await page.locator('.moment:nth-child(2) .interval-open').isVisible());
}

async function explore(page) {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/explore/?event=124&thread=open');
  const ruler = page.locator('.ruler');
  await ruler.focus();
  for (let i = 0; i < 3; i++) {
    const before = Number(await ruler.getAttribute('aria-valuenow'));
    await page.keyboard.press('ArrowRight');
    assert.equal(Number(await ruler.getAttribute('aria-valuenow')), before + 1);
    assert.ok(await ruler.evaluate(el => el === document.activeElement &&
      el.getBoundingClientRect().bottom + 5 <= innerHeight &&
      document.querySelector('.ruler-selection').getBoundingClientRect().top >= document.querySelector('.nav').getBoundingClientRect().bottom));
    assert.equal(await page.locator('.ruler-selection span').innerText(), await page.locator('h1').innerText());
  }
  await page.goto('/explore/?event=102&thread=reasoning');
  await page.evaluate(() => scrollTo(0, 145));
  await page.locator('[data-sources]').click();
  const aside = await page.locator('.inline-proof').boundingBox();
  const fabric = await page.locator('.fabric').boundingBox();
  assert.ok(aside.x >= fabric.x + fabric.width - 1);
  assert.ok(aside.y > (await page.locator('.nav').boundingBox()).height);
  await page.locator('[data-proof-close]').press('Escape');
  assert.ok(await page.locator('[data-sources]:focus').count());
}

async function archive(page, last) {
  await page.goto('/chronicle/#e102');
  await page.locator('#e102.is-target').waitFor();
  await page.locator('[data-f-sort]').click();
  await page.locator('#e102 .ev-anchor:focus').waitFor();
  assert.equal(new URL(page.url()).hash, '#e102');
  await page.locator('[data-lang-switch]').click();
  await page.waitForURL('/en/chronicle/?sort=desc#e102');
  await page.locator('#e102 .ev-anchor:focus').waitFor();
  await page.locator('[data-f-sort]').click();
  await page.locator('[data-f-jump]').selectOption('latest');
  await page.locator(`#e${last.id} .ev-anchor:focus`).waitFor();
  assert.equal(new URL(page.url()).hash, '#e' + last.id);
  await page.keyboard.press('Tab');
  assert.equal(await page.locator(':focus').evaluate(el => el.closest('.ev')?.id), 'e' + last.id);
}

async function charts(page) {
  await page.goto('/data/#users');
  await page.evaluate(() => document.fonts.ready);
  // 把同一个数据点放在吸顶目录下沿和视口底部，检查浮层能否自动换向。
  const dot = page.locator('#users .chart-svg--wide .c-dot').last();
  const edge = await page.locator('.dt-toc').evaluate(el => el.getBoundingClientRect().bottom);
  const height = page.viewportSize().height;
  for (const y of [edge + 24, height - 24]) {
    await page.mouse.move(1, 1);
    await dot.evaluate((el, y) => {
      const rect = el.getBoundingClientRect();
      window.scrollBy(0, rect.top + rect.height / 2 - y);
    }, y);
    const point = await dot.boundingBox();
    await page.mouse.move(point.x + point.width / 2, point.y + point.height / 2);
    const tip = await page.locator('#users [data-chart-tip]:visible').boundingBox();
    assert.ok(tip.y >= edge && tip.y + tip.height <= height);
    assert.ok(tip.y > point.y + point.height || tip.y + tip.height < point.y);
  }
  for (const [key, value] of [['price', 'output'], ['horizon', 'p50']]) {
    const section = page.locator('#' + key);
    await section.locator(`[data-group-btn="${value}"]`).click();
    const stat = await section.locator('.dt-stat:visible').innerText();
    await section.locator('.dt-links [data-chart-link]').click();
    await page.waitForURL(url => url.hash === '#chart' && url.searchParams.get(key) === value);
    for (const reload of [false, true]) {
      if (reload) await page.reload();
      await page.locator(`#chart [data-group="${value}"]`).waitFor();
      assert.equal(await page.locator('.ds-stat:visible').innerText(), stat);
      await page.waitForFunction(() => {
        const box = document.querySelector('[data-export-png]').getBoundingClientRect();
        return box.top > document.querySelector('.nav').getBoundingClientRect().bottom && box.bottom <= innerHeight;
      });
    }
    // WebKit 会为隐藏图层内的文字返回宽高，只有当前系列参与避让。
    await page.evaluate(() => document.fonts.ready);
    const overlaps = await page.locator('#chart .chart-svg--wide').evaluate(svg => {
      const labels = [...svg.querySelectorAll('.c-label,.c-note,.c-anno-text,.c-tick')]
        .filter(el => el.getClientRects().length && getComputedStyle(el.parentElement).display !== 'none')
        .map(el => ({ text: el.textContent.trim(), box: el.getBoundingClientRect() }));
      return labels.flatMap(({ text, box: a }, i) => labels.slice(i + 1)
        .filter(({ box: b }) => a.right > b.left + 1 && b.right > a.left + 1
          && a.bottom > b.top + 1 && b.bottom > a.top + 1)
        .map(b => [text, b.text]));
    });
    assert.deepEqual(overlaps, [], value);
    const step = page.locator('[data-chart-step="1"]');
    await step.press('Home');
    const tip = page.locator('[data-chart-tip]');
    const first = await tip.innerText();
    await page.keyboard.press('ArrowRight');
    assert.notEqual(await tip.innerText(), first);
    await page.keyboard.press('Escape');
    assert.ok(await tip.isHidden());
    const [png] = await Promise.all([page.waitForEvent('download'), page.locator('[data-export-png]').click()]);
    assert.ok(png.suggestedFilename().endsWith('-' + value + '.png'));
    assert.equal(await png.failure(), null);
    await page.goBack();
    await section.locator(`[data-group="${value}"]`).waitFor();
  }
}

async function rings(page, last) {
  await page.goto('/threads/');
  const china = page.locator('[data-path=china]');
  await china.locator('circle').hover();
  assert.equal(await page.locator('[data-plot-label]').innerText(), await page.locator('#topic-china').getAttribute('data-caption'));
  await china.press('Enter');
  await page.waitForURL('**/#topic-china');
  await page.mouse.move(1, 1);
  await page.goto('/threads/reasoning/#t-events-h');
  const thread = page.locator('[data-thread-spiral] [data-spiral]');
  await thread.press('Home');
  const position = await page.locator('[data-thread-list] .ev').evaluateAll(rows => rows.findIndex(row => row.id === 't-e102'));
  assert.ok(position >= 0);
  for (let i = 0; i < position; i++) await page.keyboard.press('ArrowRight');
  await page.locator('#t-e102.is-reading').waitFor({ state: 'attached' });
  assert.equal(new URL(page.url()).hash, '#t-events-h');
  await page.keyboard.press('Enter');
  await page.waitForURL('**/#t-e102');
  await page.locator('#t-e102 :focus').waitFor();

  await page.goto('/rings/');
  const hero = page.locator('.spiral--hero');
  await hero.press('Home');
  await page.keyboard.press('Enter');
  await page.keyboard.press('End');
  await hero.locator('.sp-card--aside').waitFor();
  for (const target of ['.sp-ev-title', '.sp-card-title', '[data-sp-live]']) {
    assert.ok((await hero.locator(target).textContent()).includes(last.title));
  }
  assert.equal(await hero.locator('.sp-card-more').getAttribute('href'), '/chronicle/#e' + last.id);
  await page.keyboard.press('Escape');
  assert.ok(await hero.locator('.sp-card').isHidden());

  // 两个相邻里程碑之间，日期也必须连续变化。
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.locator('.mast.is-growing').waitFor();
  await page.locator('#grow-notes').evaluate(el => el.scrollIntoView());
  await page.evaluate(() => window.scrollBy(0, 460));
  await page.locator('.mast.is-scrubbing').waitFor();
  // 滚动会在下一动画帧刷新圆心，等读线离开起点并在同一帧取出两个值。
  await page.waitForFunction(() => Number(document.querySelector('.spiral--hero .sp-count').textContent) > 0);
  const [days, caption] = await hero.evaluate(root => [
    Number(root.querySelector('.sp-count').textContent), root.querySelector('.sp-caption').textContent,
  ]);
  assert.equal(caption, new Date(Date.UTC(2022, 10, 30 + days)).toISOString().slice(0, 10).replaceAll('-', '.'));
  await page.emulateMedia({ reducedMotion: 'reduce' });
}

export async function checkDesktop(page, stories) {
  const last = (await (await page.request.get('/data/events.json')).json()).at(-1);
  await covers(page, stories);
  await explore(page);
  await page.setViewportSize({ width: 1366, height: 768 });
  await archive(page, last);
  await charts(page);
  await rings(page, last);
  console.log('✓ 桌面连续翻篇、时间尺、档案焦点、图表口径与下载、线索对读和年轮日期');
}
