// 只分享当前图的读数。原故事和其他图的选择随本标签页的阅读历史返回。
import { docLang } from '../i18n';
import { dotDate, isoOfDay, todayDay } from '../lib/dates';

type Selection = { row: number; measure?: 'complete'; month?: string; reading?: string; write: boolean };
type Comparison = { key: 'topic' | 'compare'; value: string; write: boolean };
const returnKey = 'munin:yearbook-return';
const defaults = { topic: 'multimedia', compare: 'high' };
const context = ['event', 'story', 'thread', 'price', 'horizon', 'china', 'arc', 'computer', 'month', 'topic', 'compare'];

function saveReturn(target: string, params: string) {
  try {
    sessionStorage.setItem(returnKey, JSON.stringify({ target, params, time: Date.now() }));
  } catch { /* 在禁用存储的浏览器中，图表选择仍由链接传递。 */ }
}

function readReturn(): string {
  try {
    const saved = sessionStorage.getItem(returnKey);
    sessionStorage.removeItem(returnKey);
    if (saved && document.referrer.startsWith(location.origin + '/')) {
      const { target, time, params } = JSON.parse(saved);
      if (target === location.href && Date.now() - time < 60000 && typeof params === 'string') {
        history.replaceState({ ...history.state, yearbook: params }, '');
      }
    }
  } catch { /* 直接访问时无需还原来路。 */ }
  return history.state?.yearbook ?? '';
}

export function bindChartLinks(chart: HTMLElement) {
  const scope = chart.closest<HTMLElement>('.dt-sec, .ds, .emb, [data-thread-chart]');
  if (!scope) return;
  const yearbook = scope.matches('.dt-sec');
  const anchor = scope.id;
  const detail = scope.matches('.ds');
  const back = detail ? readReturn() : '';
  const links = [...scope.querySelectorAll<HTMLAnchorElement>('[data-chart-link]')].map(a => ({ a, base: a.href }));
  if (yearbook) for (const { a } of links) {
    a.addEventListener('click', () => saveReturn(a.href, location.search));
  }
  if (back) {
    const lang = document.querySelector<HTMLAnchorElement>('[data-lang-switch]');
    lang?.addEventListener('click', () => {
      // 语言切换按钮在基础脚本里补齐当前的查询参数与锚点。
      const target = new URL(lang.href);
      target.search = location.search;
      target.hash = location.hash;
      saveReturn(target.href, back);
    });
  }

  const copies = [...chart.querySelectorAll<HTMLButtonElement>('[data-copy-url]')].map(button => ({
    button, url: button.dataset.copyUrl!, template: button.dataset.copy!,
  }));
  const snapshot = scope.querySelector<HTMLAnchorElement>('.ds-archive');
  const archive = snapshot?.dataset.archiveDate === chart.dataset.checked && snapshot?.getAttribute('href');
  const metric = chart.querySelector<HTMLElement>('[data-metric]')?.dataset.metric;
  const first = chart.querySelector<HTMLElement>('[data-group-btn]')?.dataset.groupBtn;
  const extra = chart.querySelector('[data-chart-range]') ? 'topic' : metric === 'computer' ? 'compare' : null;
  const owned = [metric, extra, extra === 'topic' ? 'month' : 'point', metric === 'computer' ? 'measure' : undefined].filter((key): key is string => !!key);
  let selected: Selection | undefined;

  function update(write = false) {
    const active = new URLSearchParams();
    const option = chart.querySelector<HTMLElement>('[data-group-btn][aria-pressed=true]');
    if (metric && chart.dataset.group && chart.dataset.group !== first) active.set(metric, chart.dataset.group);
    if (extra && chart.dataset[extra] && chart.dataset[extra] !== defaults[extra]) active.set(extra, chart.dataset[extra]!);
    const row = selected ? chart.querySelector<HTMLElement>(`[data-table-row="${selected.row}"]`) : null;
    if (selected?.month) active.set('month', selected.month);
    else if (row?.dataset.pointId) active.set('point', row.dataset.pointId);

    if (selected?.measure) active.set('measure', selected.measure);
    if (write) {
      const current = new URL(location.href);
      if (yearbook) {
        // point 只属于当前锚点，不能把另一张图的行号套过来。
        current.searchParams.delete('point');
        current.searchParams.delete('measure');
        current.hash = anchor;
      }
      for (const key of owned) current.searchParams.delete(key);
      active.forEach((value, key) => current.searchParams.set(key, value));
      if (current.href !== location.href) history.replaceState(history.state, '', current);
    }
    for (const { a, base } of links) {
      const dest = new URL(base);
      if (detail && back) new URLSearchParams(back).forEach((value, key) => {
        if (context.includes(key) && !owned.includes(key)) dest.searchParams.set(key, value);
      });
      active.forEach((value, key) => dest.searchParams.set(key, value));
      a.href = dest.href;
    }

    if (!copies.length) return;
    const zh = docLang() === 'zh';
    const date = dotDate(isoOfDay(todayDay()));
    const label = [option?.textContent?.trim(), chart.dataset.compareLabel].filter(Boolean).join(' · ');
    const source = row?.querySelector<HTMLAnchorElement>('.chart-src a')?.href
      ?? chart.querySelector<HTMLAnchorElement>('.chart-common-source a')?.href;
    chart.dataset.exportQuery = active.toString();
    chart.dataset.exportReading = selected?.reading ?? '';
    for (const { button, url, template } of copies) {
      const dest = new URL(url);
      dest.search = active.toString();
      if (button.dataset.copyKind === 'embed') {
        button.dataset.copy = template.replace(url, dest.href.replaceAll('&', '&amp;'));
      } else {
        const title = chart.dataset.exportTitle!;
        const cite = template.replace(url, '').trim().replace(title, label ? title + ' · ' + label : title);
        const reading = selected?.reading ?? chart.dataset.effortReading;
        button.dataset.copy = [
          [cite, reading && reading + (zh ? '。' : '.')].filter(Boolean).join(zh ? '' : ' '),
          (zh ? '图表 ' : 'Chart ') + dest.href,
          source && (zh ? '原始出处 ' : 'Original source ') + source,
          archive && (zh ? '存档 CSV ' : 'Archived CSV ') + new URL(archive, url).href,
          (zh ? '访问日期 ' : 'Accessed ') + date,
        ].filter(Boolean).join('  ');
      }
    }
  }
  chart.addEventListener('munin:chart-select', event => {
    const point = (event as CustomEvent<Selection>).detail;
    selected = point && point.row >= 0 ? point : undefined;
    update(point?.write);
  });
  chart.addEventListener('munin:comparison-change', event => {
    const { key, value, write } = (event as CustomEvent<Comparison>).detail;
    chart.dataset[key] = value;
    update(write);
  });
  chart.addEventListener('munin:group-change', event => {
    const { write } = (event as CustomEvent<{ write: boolean }>).detail;
    selected = undefined;
    update(write);
  });
  window.addEventListener('popstate', () => {
    selected = undefined;
    update();
  });
  update();
}
