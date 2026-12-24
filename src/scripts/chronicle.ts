// 大事记页：筛选与搜索、左侧标尺（滚动同步 + 拖动跳转）、锚点高亮。
import { chartDirectory, emptyResources, findReadings, labels, loadResources } from './comparison-search';
import { sourceKind } from '../lib/source-labels';
import { isoOfDay } from '../lib/dates';
import { indexText, parseSearchQuery } from '../lib/search-query';
import { dayName, docLang, localePath } from '../i18n';

export function initChronicle() {
  const lang = docLang();
  let rows = [...document.querySelectorAll<HTMLElement>('.ev[data-id]')];
  let months = [...document.querySelectorAll<HTMLElement>('.mo')];
  const years = [...document.querySelectorAll<HTMLElement>('.st')];
  // 档案元数据在一次阅读期间固定。排序只重排节点，无需在每个按键后再解析属性。
  const attributes = new Map(rows.map(row => [row, {
    id: Number(row.dataset.id), date: row.dataset.date!, cat: row.dataset.cat!,
    core: row.dataset.core === '1', video: row.dataset.video === '1',
    threads: row.dataset.threads?.split(',') ?? [],
    month: row.closest<HTMLElement>('.mo')!, year: row.closest<HTMLElement>('.st')!,
  }]));
  const chips = [...document.querySelectorAll<HTMLButtonElement>('[data-f]')];
  const sortBtn = document.querySelector<HTMLButtonElement>('[data-f-sort]')!;
  const threadSelect = document.querySelector<HTMLSelectElement>('[data-f-thread]')!;
  const panel = document.querySelector<HTMLDialogElement>('#archive-filters')!;
  const openFilters = document.querySelector<HTMLButtonElement>('[data-f-open]')!;
  const showResults = document.querySelector<HTMLButtonElement>('[data-f-show]')!;
  let panelChanged = false;
  const q = document.querySelector<HTMLInputElement>('[data-f-q]')!;
  const qClear = document.querySelector<HTMLButtonElement>('[data-f-clear]');
  const countEl = document.querySelector<HTMLElement>('[data-f-count]')!;
  const related = document.querySelector<HTMLElement>('[data-f-comparisons]')!;
  const questionsList = related.querySelector('ul')!;
  const empty = document.querySelector<HTMLElement>('[data-f-empty]')!;
  const emptyMsg = empty.querySelector<HTMLElement>('[data-f-empty-msg]')!;
  const emptyTip = empty.querySelector<HTMLElement>('[data-f-empty-tip]')!;
  const emptyActs = empty.querySelector<HTMLElement>('[data-f-empty-acts]')!;
  const jump = document.querySelector<HTMLSelectElement>('[data-f-jump]');
  const railBox = document.querySelector<HTMLElement>('[data-rail-box]');
  const filters = document.querySelector<HTMLElement>('[data-filters]')!;
  filters.hidden = false;
  const threadTitles = JSON.parse(filters.dataset.threadTitles || '{}') as Record<string, string>;
  const track = document.querySelector<HTMLElement>('[data-rail]');
  const cursor = document.querySelector<HTMLElement>('[data-rail-cursor]');
  const cursorLabel = document.querySelector<HTMLElement>('[data-rail-label]');
  const pill = document.querySelector<HTMLElement>('[data-pos-pill]');
  const ticks = new Map([...document.querySelectorAll<HTMLElement>('.rail-tick')].map((t) => [t.dataset.id!, t]));
  const railYears = [...document.querySelectorAll<HTMLElement>('.rail-year')];
  const railYs = [...document.querySelectorAll<HTMLElement>('.rail-y')];
  railYs.forEach((y) => (y.dataset.pct = String(parseFloat(y.style.top))));
  const total = Number(document.querySelector('[data-today-count]')?.textContent) || 1;
  const lastDay = Math.max(...rows.map((r) => Number(r.dataset.day)));
  const maxDay = Math.max(total, lastDay);

  // ---------- 筛选与排序 ----------
  function filtersFromUrl() {
    const params = new URLSearchParams(location.search);
    const rawThread = params.get('thread');
    return {
      core: params.get('core') === '1',
      video: params.get('video') === '1',
      cat: chips.find((chip) => chip.dataset.cat === params.get('cat'))?.dataset.cat ?? null,
      thread: rawThread && Object.hasOwn(threadTitles, rawThread) ? rawThread : null,
      q: params.get('q') ?? '',
      desc: params.get('sort') === 'desc',
    };
  }
  const state = filtersFromUrl();
  q.value = state.q;

  let domDesc = false;
  function syncOrder() {
    if (state.desc === domDesc) return;
    years.reverse();
    for (const y of years) {
      empty.before(y);
      const mos = [...y.querySelectorAll<HTMLElement>(':scope > .mo')].reverse();
      y.append(...mos);
    }
    months = [...document.querySelectorAll<HTMLElement>('.mo')];
    for (const m of months) {
      const list = m.querySelector<HTMLElement>('.mo-list');
      if (list) list.append(...[...list.children].reverse());
    }
    rows = [...document.querySelectorAll<HTMLElement>('.ev[data-id]')];
    domDesc = state.desc;
  }

  let visible: HTMLElement[] = rows;
  let visibleMonths: HTMLElement[] = [];
  // 和 search-index.json 生成索引时同一个规则：小写，去掉空格、连字符、点等；
  // 完整跨语种索引按需拉取，加载前先退回匹配当前行文本，保证首帧 HTML 不必携带 冗余属性
  let resources = emptyResources;
  let searchIndex: Record<string, string> | null = null;
  let searchLoading: Promise<void> | null = null;
  const fallbackText = new WeakMap<HTMLElement, string>();
  const ensureSearchIndex = () => {
    if (searchIndex || searchLoading) return;
    const events = fetch(localePath(lang, '/data/search-index.json'))
      .then((r) => {
        if (!r.ok) throw new Error('Search index unavailable');
        return r.json() as Promise<Record<string, string>>;
      });
    searchLoading = Promise.all([events, loadResources()])
      .then(([data, documents]) => {
        resources = documents;
        searchIndex = data;
        if (state.q.trim()) apply(false);
      })
      .catch(() => {
        searchLoading = null;
      });
  };
  const textOf = (r: HTMLElement) => {
    const id = r.dataset.id ?? '';
    if (searchIndex && id in searchIndex) return searchIndex[id];
    let cached = fallbackText.get(r);
    if (cached === undefined) {
      cached = indexText(r.textContent ?? '');
      fallbackText.set(r, cached);
    }
    return cached;
  };
  const catLabel = (cat: string) => chips.find((c) => c.dataset.cat === cat)?.title || cat;
  const zh = lang !== 'en';
  const highlighted = new Set<HTMLElement>();

  function clearHighlights() {
    for (const row of highlighted) {
      row.querySelectorAll('mark.ev-hit').forEach((mark) => {
        const parent = mark.parentNode;
        if (!parent) return;
        parent.replaceChild(document.createTextNode(mark.textContent ?? ''), mark);
        parent.normalize();
      });
    }
    highlighted.clear();
  }

  function highlightTerms(rawQuery: string, loose: boolean): RegExp | null {
    const cleaned = rawQuery.replace(/#e?\d+/gi, ' ').trim();
    if (!cleaned) return null;
    const rawTokens = cleaned.match(/[A-Za-z0-9][A-Za-z0-9.+-]*|[\p{Script=Han}]+/gu) ?? [];
    const wanted = rawTokens.filter((tok) =>
      /[\p{Script=Han}]/u.test(tok) ? tok.length >= 1 : (tok.length >= 2 && !/^\d{4}$/.test(tok)),
    );
    // 放宽匹配时原词不会整段出现，改为标出它的前段或后段。
    const parts = loose ? wanted.filter((tok) => /^[\p{Script=Han}]{3,}$/u.test(tok)).flatMap((tok) =>
      Array.from({ length: tok.length - 2 }, (_, i) => [tok.slice(0, i + 2), tok.slice(i + 1)]).flat()) : [];
    const tokens = [...new Set([...wanted, ...parts])].sort((a, b) => b.length - a.length);
    if (!tokens.length) return null;
    const escaped = tokens.map((tok) => tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return new RegExp(`(${escaped.join('|')})`, 'gi');
  }

  function paintHighlights(rowsToMark: HTMLElement[], queryText: string, loose = false) {
    clearHighlights();
    const re = highlightTerms(queryText, loose);
    if (!re || !rowsToMark.length) return;
    for (const row of rowsToMark) {
      let touched = false;
      const targets = row.querySelectorAll<HTMLElement>('.ev-title a, .ev-sum, .ev-note');
      for (const target of targets) {
        const walker = document.createTreeWalker(target, NodeFilter.SHOW_TEXT);
        const textNodes: Text[] = [];
        let node: Node | null;
        while ((node = walker.nextNode())) {
          const parent = node.parentElement;
          if (parent?.closest('.ev-note > span')) continue;
          if (node.nodeValue && re.test(node.nodeValue)) {
            re.lastIndex = 0;
            textNodes.push(node as Text);
          }
        }
        for (const textNode of textNodes) {
          const text = textNode.nodeValue ?? '';
          const frag = document.createDocumentFragment();
          let last = 0;
          re.lastIndex = 0;
          let m: RegExpExecArray | null;
          while ((m = re.exec(text))) {
            if (m.index > last) frag.append(text.slice(last, m.index));
            const mark = document.createElement('mark');
            mark.className = 'ev-hit';
            mark.textContent = m[0];
            frag.append(mark);
            last = m.index + m[0].length;
          }
          if (last < text.length) frag.append(text.slice(last));
          textNode.parentNode?.replaceChild(frag, textNode);
          touched = true;
        }
      }
      if (touched) highlighted.add(row);
    }
  }

  function apply(push = true) {
    syncOrder();
    let query = parseSearchQuery(state.q);
    if (query.needsIndex || query.date.length === 10 || query.date.length === 4) ensureSearchIndex();
    const onlyCharts = resources.charts.length > 0 && chartDirectory(query);
    // 整词没有结果时才放宽，已有的精确结果不受影响。
    if (query.canLoosen && searchIndex && !findReadings(resources, query, lang).length &&
      !rows.some(row => query.matches(attributes.get(row)!.id, attributes.get(row)!.date, textOf(row)))) {
      query = parseSearchQuery(state.q, true);
    }
    const needle = query.key;
    visible = [];
    // 类别、线索各自单选。计数保留其他维度，表示切换到这个选项后能看到多少条。
    const byCategory = new Map<string, number>();
    const byThread = new Map<string, number>();
    let milestones = 0, videos = 0, allCategories = 0, allThreads = 0;
    const shown = new Set<HTMLElement>();
    for (const row of rows) {
      const { cat, core, video, threads, id, date, month, year } = attributes.get(row)!;
      const includeCat = !state.cat || state.cat === cat;
      const includeThread = !state.thread || threads.includes(state.thread);
      const metadata = (!state.core || core) && (!state.video || video);
      const match = !onlyCharts && (!needle || query.matches(id, date, query.needsIndex ? textOf(row) : ''));
      if (match && includeThread) {
        if (includeCat && core && (!state.video || video)) milestones++;
        if (includeCat && video && (!state.core || core)) videos++;
        if (metadata) {
          byCategory.set(cat, (byCategory.get(cat) ?? 0) + 1);
          allCategories++;
        }
      }
      if (match && includeCat && metadata) {
        allThreads++;
        for (const slug of threads) byThread.set(slug, (byThread.get(slug) ?? 0) + 1);
      }
      const ok = match && includeCat && includeThread && metadata;
      if (row.hidden === ok) {
        row.hidden = !ok;
        ticks.get(String(id))?.classList.toggle('is-out', !ok);
      }
      if (ok) {
        visible.push(row);
        shown.add(month);
        shown.add(year);
      }
    }
    for (const chip of chips) {
      const { f, cat } = chip.dataset;
      const n = f === 'all' ? allCategories : f === 'core' ? milestones : f === 'video' ? videos : (byCategory.get(cat!) ?? 0);
      const on = f === 'all' ? !state.cat : f === 'core' ? state.core : f === 'video' ? state.video : state.cat === cat;
      chip.querySelector('.n')!.textContent = String(n);
      chip.setAttribute('aria-pressed', String(on));
    }
    for (const opt of threadSelect.options) {
      const name = opt.value ? threadTitles[opt.value] : zh ? '全部线索' : 'All threads';
      const count = opt.value ? byThread.get(opt.value) ?? 0 : allThreads;
      opt.textContent = `${name} (${count})`;
    }
    threadSelect.value = state.thread ?? '';
    const parts = activeFilters();
    const filtered = !!(parts.length || needle);
    paintActive(parts);
    for (const month of months) if (month.hidden === shown.has(month)) month.hidden = !month.hidden;
    visibleMonths = months.filter(m => !m.hidden);
    for (const year of years) {
      // 在检索结果里直接读条目，清空筛选后再恢复卷首图文，包括刚开卷的空卷。
      year.hidden = filtered && !shown.has(year);
      year.querySelector<HTMLElement>('[data-opener]')!.hidden = filtered;
    }
    for (const ry of railYears) {
      const sec = document.getElementById(`year-${ry.dataset.year}`);
      ry.classList.toggle('is-out', !!sec?.hidden);
    }
    const n = visible.length;
    // 事件的分类和视频等筛选条件仅适用于大事记，避免把对读计入事件数。
    const found = parts.length ? [] : findReadings(resources, query, lang);
    related.hidden = !found.length;
    questionsList.replaceChildren(...found.map(({ id, kind, url, title, source, excerpt }) => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = url;
      link.dataset.result = id;
      const copy = document.createElement('span');
      const label = document.createElement('small');
      label.textContent = labels[kind][lang];
      copy.append(label, document.createTextNode(title));
      if (excerpt) {
        const detail = document.createElement('small');
        detail.textContent = excerpt;
        copy.append(detail);
      }
      link.append(copy);
      item.append(link);
      if (source) {
        const original = document.createElement('a');
        original.href = source;
        original.textContent = sourceKind(source, lang);
        original.target = '_blank';
        original.rel = 'noopener';
        original.dataset.original = '';
        original.setAttribute('aria-label', original.textContent + ' · ' + title);
        item.append(original);
      }
      return item;
    }));
    empty.hidden = n > 0 || !!found.length;
    paintHighlights(query.needsIndex && !query.invalidDate ? visible : [], query.text, query.loose);
    if (!n) {
      renderEmpty(query, parts);
      pill?.classList.remove('on');
    }
    countEl.textContent = zh
      ? (filtered ? `${query.loose && n ? '相近结果' : '找到'} ${n} 件` : `共 ${n} 件`)
      : `${n} ${filtered ? (n === 1 ? 'result' : 'results') : (n === 1 ? 'event' : 'events')}`;
    if (found.length && !n) countEl.textContent = zh ? `${found.length} 条相关内容` : `${found.length} related result${found.length > 1 ? 's' : ''}`;
    showResults.textContent = n
      ? (zh ? `查看 ${n} 件事` : `Show ${n} result${n === 1 ? '' : 's'}`)
      : found.length ? (zh ? '查看相关内容' : 'See related results')
      : (zh ? '无匹配，返回搜索' : 'No matches · Back to search');
    sortBtn.setAttribute('aria-pressed', String(state.desc));
    sortBtn.querySelector('span')!.textContent = state.desc ? (zh ? '从晚到早' : 'Newest first') : (zh ? '从早到晚' : 'Oldest first');
    sortBtn.title = state.desc ? (zh ? '切换到从早到晚' : 'Show oldest first') : (zh ? '切换到从晚到早' : 'Show newest first');
    sortBtn.disabled = n < 2;
    if (jump) {
      jump.disabled = !n;
      for (const option of jump.options) {
        if (option.value.startsWith('year-')) option.disabled = !!document.getElementById(option.value)?.hidden;
      }
    }
    if (qClear) qClear.hidden = !q.value;
    if (push) {
      const p = new URLSearchParams();
      if (state.core) p.set('core', '1');
      if (state.video) p.set('video', '1');
      if (state.cat) p.set('cat', state.cat);
      if (state.thread) p.set('thread', state.thread);
      if (needle) p.set('q', state.q.trim());
      if (state.desc) p.set('sort', 'desc');
      const qs = p.toString();
      // 筛选隐藏了原来的事件或卷时，刷新页面也不应强行清除筛选。
      const hash = hashTarget()?.hidden ? '' : location.hash;
      const data = { ...history.state };
      delete data.archiveOrigin;
      history.replaceState(data, '', `${location.pathname}${qs ? '?' + qs : ''}${hash}`);
    }
    onScroll();
  }

  type Criterion = { label: string; drop: () => void };
  function activeFilters(): Criterion[] {
    const parts: Criterion[] = [];
    if (state.core) parts.push({ label: zh ? '里程碑' : 'Milestones', drop: () => (state.core = false) });
    if (state.video) parts.push({ label: zh ? '附视频' : 'With video', drop: () => (state.video = false) });
    if (state.cat) parts.push({ label: catLabel(state.cat), drop: () => (state.cat = null) });
    if (state.thread) parts.push({ label: threadTitles[state.thread], drop: () => (state.thread = null) });
    return parts;
  }

  function dropButton({ label, drop }: Criterion) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label + ' ×';
    button.setAttribute('aria-label', zh ? `移除${label}` : `Remove ${label}`);
    button.addEventListener('click', () => {
      drop();
      apply();
      scrollToFilters();
      openFilters.focus({ preventScroll: true });
    });
    return button;
  }

  function paintActive(parts: Criterion[]) {
    const active = filters.querySelector<HTMLElement>('[data-f-active]')!;
    active.hidden = !parts.length;
    active.querySelector('[data-f-applied]')!.replaceChildren(...parts.map(dropButton));
    openFilters.classList.toggle('is-filtering', !!parts.length);
  }

  function resetFilters() {
    state.core = state.video = false;
    state.cat = state.thread = null;
  }

  openFilters.addEventListener('click', () => panel.showModal());
  panel.addEventListener('click', (e) => {
    if (e.target === panel) panel.close();
  });
  panel.addEventListener('close', () => {
    if (panelChanged) scrollToFilters();
    panelChanged = false;
  });
  for (const c of chips) {
    c.addEventListener('click', () => {
      const { f, cat } = c.dataset;
      if (f === 'all') state.cat = null;
      else if (f === 'core') state.core = !state.core;
      else if (f === 'video') state.video = !state.video;
      else state.cat = state.cat === cat ? null : cat!;
      panelChanged = true;
      apply();
    });
  }
  threadSelect.addEventListener('change', () => {
    state.thread = threadSelect.value || null;
    panelChanged = true;
    apply();
  });
  filters.querySelectorAll('[data-f-remove]').forEach((button) => button.addEventListener('click', () => {
    resetFilters();
    apply();
    if (panel.open) panelChanged = true;
    else {
      scrollToFilters();
      openFilters.focus({ preventScroll: true });
    }
  }));
  sortBtn.addEventListener('click', () => {
    state.desc = !state.desc;
    apply();
    // 有明确落点时围绕它重排。普通列表仍从新顺序的第一件开始。
    if (hashTarget()) highlightHash();
    else visible[0]?.scrollIntoView({ block: 'start', behavior: 'instant' });
  });

  function renderEmpty({ invalidDate, suggestedMonth: month }: ReturnType<typeof parseSearchQuery>, parts: Criterion[]) {
    const term = state.q.trim();
    emptyMsg.textContent = invalidDate
      ? (zh ? '日期无效，请检查月份和日期。' : 'Invalid date. Check the month and day.')
      : term
        ? (zh ? `没有找到与「${term}」相关的事件` : `No results for “${term}”`)
        : (zh ? '没有同时符合这些条件的事件' : 'No events match these filters');
    if (parts.length) {
      emptyTip.textContent = zh ? '移除一项筛选，扩大查找范围。' : 'Remove a filter to broaden your search.';
      emptyActs.replaceChildren(...parts.map(dropButton));
      return;
    }
    // 精确到日却无匹配时，提供一次点击即可展开的同月事件。
    const sameMonth = month ? rows.filter((r) => r.dataset.date!.startsWith(month)).length : 0;
    emptyTip.textContent = sameMonth
      ? (zh ? '日期不确定？可以先看这个月发生的事。' : 'Not sure of the day? Try the whole month.')
      : (zh ? '换个模型名、日期或事件编号试试。' : 'Try a model name, date or event ID.');
    const alternatives = month && sameMonth ? [month.replace('-', '.')] : ['GPT-4o', '2025.01.20', '#102'];
    emptyActs.replaceChildren(...alternatives.map((value) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = sameMonth
        ? (zh ? `${value} 的 ${sameMonth} 件事 →` : `${value} · ${sameMonth} event${sameMonth === 1 ? '' : 's'} →`)
        : value;
      button.addEventListener('click', () => {
        q.value = value;
        search();
        q.focus({ preventScroll: true });
      });
      return button;
    }));
  }

  function scrollToFilters() {
    const heading = document.querySelector('.chron-head')!;
    scrollTo({ top: scrollY + heading.getBoundingClientRect().bottom - navH(), behavior: 'auto' });
  }
  let qTimer = 0;
  function search() {
    clearTimeout(qTimer);
    state.q = q.value;
    apply();
    if (scrollY > 0 || innerHeight < 700) scrollToFilters();
  }
  q.addEventListener('input', (event) => {
    if (qClear) qClear.hidden = !q.value;
    clearTimeout(qTimer);
    if (!(event as InputEvent).isComposing) qTimer = window.setTimeout(search, 120);
  });
  q.addEventListener('compositionend', search);
  qClear?.addEventListener('click', () => {
    q.value = '';
    search();
    q.focus({ preventScroll: true });
  });
  q.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      q.value = '';
      search();
      q.blur();
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      search();
      const { suggestedId } = parseSearchQuery(state.q);
      if (!visible.length && !related.hidden) questionsList.querySelector('a')?.focus();
      else jumpTo(visible.find(row => Number(row.dataset.id) === suggestedId) ?? visible[0]);
    }
  });
  document.querySelector('[data-f-reset]')?.addEventListener('click', () => {
    resetFilters();
    q.value = '';
    search();
    q.focus({ preventScroll: true });
  });
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || document.querySelector('dialog[open]')) return;
    const t = e.target as HTMLElement;
    if (e.key === '/' && !/input|textarea|select/i.test(t.tagName) && !t.isContentEditable) {
      e.preventDefault();
      q.focus();
      q.select();
    }
  });

  // ---------- 位置：滚动同步标尺 ----------
  const navH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 60;
  // 屏外月份延迟排版，高度会变化。先定位月份，只测当前月的事件，避免缓存失效和全页强制排版。
  function currentAt(nodes: ArrayLike<HTMLElement>, line: number) {
    let lo = 0;
    let hi = nodes.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (nodes[mid].getBoundingClientRect().top <= line) lo = mid;
      else hi = mid - 1;
    }
    return nodes[lo];
  }
  /** 年份标题进入视口上部约三分之一，就算进入了这一年（锚点跳转后标题落在筛选栏下方，也能认出来） */
  function currentYear(line: number) {
    const spy = Math.max(line, innerHeight * 0.35);
    let cur: HTMLElement | undefined;
    for (const y of years) if (!y.hidden && y.getBoundingClientRect().top <= spy) cur = y;
    return cur;
  }

  let syncRail: (() => void) | undefined;
  let dragging = false;
  let pillTimer = 0;
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      syncRail?.();
      if (!visible.length) return;
      const line = navH() + filters.offsetHeight + 24;
      const monthNode = currentAt(visibleMonths, line);
      const row = currentAt(monthNode.querySelectorAll<HTMLElement>('.ev:not([hidden])'), line);
      const year = currentYear(line) ?? row.closest<HTMLElement>('.st') ?? undefined;
      // 年份标题已越过定位线、这一年的第一条还没到：正序记在这一年开头，倒序记在这一年末尾
      const day =
        year && !year.contains(row)
          ? Number(state.desc ? Math.max(Number(year.dataset.start), Number(year.dataset.end ?? year.dataset.start)) : year.dataset.start)
          : Number(row.dataset.day);
      const month = isoOfDay(day).replaceAll('-', '.').slice(0, 7);
      const label = `${month} · ${dayName(lang, day)}`;
      if (cursor && cursorLabel) {
        cursor.style.top = `${(day / maxDay) * 100}%`;
        // 游标的标签压到某个年份刻度上时，那个年份先收起
        const pct = (day / maxDay) * 100;
        const trackH = track?.clientHeight || 1;
        railYs.forEach((y) => y.classList.toggle('is-covered', Math.abs(((Number(y.dataset.pct) - pct) / 100) * trackH) < 14));
        // 标尺上只写年月：写长了会压到右边大号的月份
        cursorLabel.textContent = month;
        cursorLabel.title = label;
      }
      railYears.forEach((s) => s.classList.toggle('is-current', s.dataset.year === year?.dataset.year));
      // 页脚进入视野后不再弹出位置提示：页脚变矮以后，提示会压在页脚的图片来源上
      const footTop = document.querySelector('footer')?.getBoundingClientRect().top ?? Infinity;
      if (!pill) return;
      // 从完整年表返回短结果时，不能让上一条的月份在页脚上残留。
      pill.textContent = label;
      clearTimeout(pillTimer);
      const show = scrollY > 300 && footTop > innerHeight;
      pill.classList.toggle('on', show);
      if (show) pillTimer = window.setTimeout(() => pill.classList.remove('on'), 1100);
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);

  // 筛选栏的实际高度（会折成两三行）：标尺和吸顶的月份都从它下沿开始
  const setFiltersH = () => document.documentElement.style.setProperty('--filters-h', `${filters.offsetHeight}px`);
  setFiltersH();
  if ('ResizeObserver' in window) new ResizeObserver(setFiltersH).observe(filters);

  // 标尺什么时候让开：筛选栏还没吸顶时（刊头和第一页扉页在屏幕上）、扉页经过屏幕中间时、页脚进入视野时
  if (railBox) {
    railBox.hidden = false;
    const openerEls = [...document.querySelectorAll<HTMLElement>('[data-opener]')];
    let footerIn = false;
    syncRail = () => {
      const below = navH() + filters.offsetHeight;
      const stuck = filters.getBoundingClientRect().top <= navH() + 1;
      // 扉页一出现在筛选栏下沿以下就让开（不等它到屏幕中间）：标尺是整条竖的，扉页任何一段进来都会被它压住。
      // 下沿按筛选栏的实际高度算，折成两三行时也对
      const opener = openerEls.some((o) => {
        if (o.closest('[hidden]')) return false;
        const r = o.getBoundingClientRect();
        return r.bottom > below && r.top < innerHeight;
      });
      const hidden = !dragging && (!visible.length || !stuck || opener || footerIn);
      railBox.classList.toggle('is-away', hidden);
      railBox.inert = hidden;
    };
    if ('IntersectionObserver' in window) {
      const foot = document.querySelector('footer');
      if (foot)
        new IntersectionObserver((entries) => {
          footerIn = entries.some((en) => en.isIntersecting);
          syncRail?.();
        }).observe(foot);
    }
    if ('ResizeObserver' in window) new ResizeObserver(onScroll).observe(filters);
  }

  // 播放时才给视频地址。减少动态效果时只显示封面，仍允许主动播放。
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll<HTMLButtonElement>('[data-vid-toggle]').forEach((b) => {
    const v = b.parentElement?.querySelector('video');
    const src = v?.dataset.src;
    if (!v || !src) return;
    let userPaused = false;
    let inView = false;
    const sync = () => {
      b.classList.toggle('is-paused', v.paused);
      b.setAttribute('aria-label', (v.paused ? b.dataset.labelPlay : b.dataset.labelPause) ?? '');
    };
    const play = () => {
      if (!v.hasAttribute('src')) v.src = src;
      v.play().catch(sync);
    };
    const updatePlayback = () => {
      if (!inView || reduceMotion.matches || userPaused) v.pause();
      else if (v.paused) play();
    };
    b.addEventListener('click', () => {
      userPaused = !v.paused;
      if (userPaused) v.pause();
      else play();
    });
    v.addEventListener('play', sync);
    v.addEventListener('pause', sync);
    reduceMotion.addEventListener('change', updatePlayback);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([en]) => {
        inView = en.isIntersecting;
        updatePlayback();
      }).observe(v);
    }
    sync();
    b.hidden = false;
  });

  const closestVisible = (day: number) => {
    let best = visible[0];
    let bestDiff = Infinity;
    for (const r of visible) {
      const diff = Math.abs(Number(r.dataset.day) - day);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = r;
      }
    }
    return best;
  };

  // 标尺上的卷名链接：这一卷被筛选掉时，跳到离它最近的一件（与窄屏选单一致）
  railYears.forEach((ry) => {
    ry.addEventListener('click', (e) => {
      const sec = document.getElementById(`year-${ry.dataset.year}`);
      if (!sec || !sec.hidden) return;
      e.preventDefault();
      jumpTo(closestVisible(Number(sec.dataset.start ?? 0)));
    });
  });

  // 跳转选单：跳到某一卷的扉页，或最新一件
  jump?.addEventListener('change', () => {
    const v = jump.value;
    jump.value = '';
    if (!v) return;
    if (v === 'latest') return jumpTo(state.desc ? visible[0] : visible[visible.length - 1]);
    const sec = document.getElementById(v);
    jumpTo(sec && !sec.hidden ? sec : closestVisible(Number(sec?.dataset.start ?? 0)));
  });
  document.fonts?.ready.then(onScroll);

  function hashTarget() {
    const target = document.getElementById(location.hash.slice(1));
    return target?.matches('.ev, .st') ? target : null;
  }

  // 显式跳转沿用原生锚点历史。再次选择同一目标不会触发 hashchange，手动重新定位。
  function jumpTo(target: HTMLElement | undefined) {
    if (!target) return;
    if (hashTarget() === target) highlightHash();
    else location.hash = target.id;
  }

  // ---------- 标尺：点击或拖动跳到那一天 ----------
  if (track) {
    const rowAt = (e: PointerEvent) => {
      const r = track.getBoundingClientRect();
      const day = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) * maxDay;
      return closestVisible(day);
    };
    track.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0 || (e.target as HTMLElement).closest('.rail-year')) return;
      dragging = true;
      track.setPointerCapture(e.pointerId);
      rowAt(e)?.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
    track.addEventListener('pointermove', (e) => {
      if (track.hasPointerCapture(e.pointerId)) rowAt(e)?.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
    // 拖动只预览，松开后才写入一次历史并把焦点交给事件标题。
    track.addEventListener('pointerup', (e) => {
      if (track.hasPointerCapture(e.pointerId)) jumpTo(rowAt(e));
    });
    track.addEventListener('lostpointercapture', () => {
      dragging = false;
      onScroll();
    });
  }

  // 前序 / 后续可能在当前筛选以外。把出发位置留给「后退」，分享链接仍只含筛选与锚点。
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>('.ev-chain-link[href^="#e"]');
    const row = link?.closest<HTMLElement>('.ev');
    if (!link || !row || link.hash === location.hash) return;
    const archiveOrigin = { id: row.id, top: row.getBoundingClientRect().top, target: link.hash };
    history.replaceState({ ...history.state, archiveOrigin }, '');
  });

  // ---------- 锚点：#e123 或 #year-3 ----------
  function highlightHash(restore = false) {
    const origin = restore && history.state?.archiveOrigin;
    if (!origin && location.hash === '#search') return q.focus();
    const row = origin ? document.getElementById(origin.id) : hashTarget();
    if (!row) return;
    // 切换语言后，当前行的正文可能没有原查询词。等双语索引确认再决定是否清除筛选。
    if (row.hidden && !searchIndex && searchLoading && parseSearchQuery(state.q).needsIndex) {
      const url = location.href;
      void searchLoading.then(() => {
        if (location.href === url) highlightHash(restore);
      });
      return;
    }
    if (row.hidden) {
      resetFilters();
      state.q = '';
      q.value = '';
      apply();
    }
    requestAnimationFrame(() => {
      if (origin) {
        // 按条目的相对位置还原，不依赖延迟排版的其他月份曾经有多高。
        const link = [...row.querySelectorAll<HTMLAnchorElement>('.ev-chain-link')].find(a => a.hash === origin.target);
        link?.focus({ preventScroll: true });
        scrollBy({ top: row.getBoundingClientRect().top - origin.top, behavior: 'instant' });
        link?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      } else {
        // 筛选时卷首会隐藏，改为聚焦本卷第一件可见事件。下一次 Tab 从这里继续。
        const heading = row.querySelector<HTMLElement>('[data-opener]:not([hidden]) .st-verb, .ev:not([hidden]) .ev-anchor');
        if (!document.querySelector('dialog[open]')) heading?.focus({ preventScroll: true });
        row.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
      row.classList.remove('is-target');
      void row.offsetWidth;
      row.classList.add('is-target');
    });
  }
  // 同页的历史导航可能同时触发这两个事件。等浏览器恢复表单和滚动后再统一处理。
  let navigationFrame = 0;
  function onNavigate() {
    clearTimeout(qTimer);
    cancelAnimationFrame(navigationFrame);
    navigationFrame = requestAnimationFrame(() => {
      Object.assign(state, filtersFromUrl());
      q.value = state.q;
      apply(false);
      highlightHash(true);
    });
  }
  addEventListener('popstate', onNavigate);
  addEventListener('hashchange', onNavigate);

  apply(false);
  highlightHash();
  if ((state.q.trim() || activeFilters().length) && !location.hash) requestAnimationFrame(scrollToFilters);
}
