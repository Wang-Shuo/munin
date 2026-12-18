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
  const back = detail && !chart.dataset.fixedDate ? readReturn() : '';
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
  const version = chart.querySelector<HTMLInputElement>('[data-version-choice] [value=fixed]');
  const edition = chart.dataset.matchDate;
  const files = [...chart.querySelectorAll<HTMLAnchorElement>('[data-chart-file]')].map(a => ({ a, url: a.href }));
  const versioned = (url: string, date?: string) => {
    const dest = new URL(url);
    if (date && !chart.dataset.fixedDate) dest.pathname = dest.pathname.replace(/\/(data|embed)\//, '/$1/editions/' + date + '/');
    return dest;
  };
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
    // 存档、固定分享和嵌入回链写明默认口径，换了默认档位也能还原选中值。
    const explicit = new URLSearchParams(active);
    if (metric && chart.dataset.group) explicit.set(metric, chart.dataset.group);
    if (extra && chart.dataset[extra]) explicit.set(extra, chart.dataset[extra]!);
    for (const { a, base } of links) {
      const dest = new URL(base);
      if (detail && back && !a.hasAttribute('data-edition-link')) new URLSearchParams(back).forEach((value, key) => {
        if (context.includes(key) && !owned.includes(key)) dest.searchParams.set(key, value);
      });
      const params = chart.dataset.fixedDate || a.hasAttribute('data-edition-link') ? explicit : active;
      params.forEach((value, key) => dest.searchParams.set(key, value));
      a.href = dest.href;
    }

    if (!copies.length) return;
    const zh = docLang() === 'zh';
    const date = dotDate(isoOfDay(todayDay()));
    const label = [option?.textContent?.trim(), chart.dataset.compareLabel].filter(Boolean).join(' · ');
    const source = row?.querySelector<HTMLAnchorElement>('.chart-src a')?.href
      ?? chart.querySelector<HTMLAnchorElement>('.chart-common-source a')?.href;
    const fixed = chart.dataset.fixedDate ?? (version?.checked ? edition : undefined);
    const query = fixed ? explicit : active;
    const csv = files.find(({ url }) => url.endsWith('.csv'))?.url;
    const archive = csv && edition && new URL(versioned(csv, edition).pathname, copies[0].url).href;
    for (const { a, url } of files) {
      a.href = versioned(url, fixed).href;
      if (a.hasAttribute('download')) {
        a.download = chart.dataset.exportSlug + (fixed ? '-' + fixed : '') + '.csv';
      }
    }
    chart.dataset.exportQuery = query.toString();
    chart.dataset.exportReading = selected?.reading ?? '';
    chart.dataset.exportEdition = fixed ?? '';
    for (const { button, url, template } of copies) {
      const dest = versioned(url, fixed);
      dest.search = query.toString();
      if (button.dataset.copyKind === 'embed') {
        const kind = fixed ? (zh ? '固定版 ' : 'Fixed edition ') + dotDate(fixed) : (zh ? '随数据更新' : 'Live chart');
        button.dataset.copy = template.replace(url, dest.href.replaceAll('&', '&amp;')).replace('title="', 'title="' + kind + ' · ');
      } else if (button.dataset.copyKind === 'link') {
        button.dataset.copy = dest.href + '#chart';
      } else {
        const title = chart.dataset.exportTitle!;
        const cite = template.replace(url, '').trim().replace(title, label ? title + ' · ' + label : title);
        const reading = selected?.reading ?? chart.dataset.effortReading;
        button.dataset.copy = [
          [cite, reading && reading + (zh ? '。' : '.')].filter(Boolean).join(zh ? '' : ' '),
          (fixed ? (zh ? '固定版 ' : 'Fixed edition ') + dotDate(fixed) : (zh ? '随数据更新' : 'Live chart')) + ' ' + dest.href + '#chart',
          source && (zh ? '原始出处 ' : 'Original source ') + source,
          archive && (zh ? '存档 CSV ' : 'Archived CSV ') + archive,
          (zh ? '访问日期 ' : 'Accessed ') + date,
        ].filter(Boolean).join('  ');
      }
    }
  }
  chart.querySelector('[data-version-choice]')?.addEventListener('change', () => update());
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
