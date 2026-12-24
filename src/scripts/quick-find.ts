import { chartDirectory, emptyResources, findReadings, labels, loadResources, type Reading } from './comparison-search';
import { sourceKind } from '../lib/source-labels';
import { docLang, localePath } from '../i18n';
import type { RawEvent } from '../lib/data';
import { dotDate } from '../lib/dates';
import { indexText, normSearch, parseSearchQuery, releaseSubject } from '../lib/search-query';

interface SearchPosition { query: string; top: number; selected?: string }
const arrivalKey = 'munin:search-arrival';
const types = { research: '篇专题', year: '份年度档案', mention: '处正文提及', chart: '张图表', comparison: '篇对读', story: '篇故事', entity: '条时间线', phase: '个相关日期' };

// 只传递一次性的站内到达标记，不把查询词、选中项或来路拼进分享地址。
export function fromSearchResult() {
  try {
    const value = sessionStorage.getItem(arrivalKey);
    if (!value) return false;
    sessionStorage.removeItem(arrivalKey);
    const { target, time } = JSON.parse(value);
    return document.referrer.startsWith(location.origin + '/') && target === location.href && Date.now() - time < 30000;
  } catch { return false; }
}

// 沿用大事记的双语索引。只在第一次搜索时获取，失败时仍能提交页面上的 GET 表单。
export function initQuickFind() {
  const dialog = document.querySelector<HTMLDialogElement>('[data-search-dialog]');
  const openers = [...document.querySelectorAll<HTMLElement>('[data-search-open], [data-search-trigger]')];
  if (!dialog?.showModal || !openers.length) return;
  const q = dialog.querySelector('input')!;
  const status = dialog.querySelector<HTMLElement>('[data-search-count]')!;
  const results = dialog.querySelector('ul')!;
  const submit = dialog.querySelector<HTMLElement>('[data-search-submit]')!;
  const suggestions = dialog.querySelector<HTMLElement>('[data-suggestions]')!;
  const dateSample = suggestions.querySelector<HTMLButtonElement>('[data-suggest-date]')!;
  const defaultDate = dateSample.textContent;
  const defaultLabel = submit.textContent;
  const lang = docLang();
  const zh = lang === 'zh';
  const viewport = window.visualViewport;
  function fitKeyboard() {
    if (!viewport || !dialog?.open) return;
    dialog.style.setProperty('--search-height', viewport.height + 'px');
    dialog.style.setProperty('--search-top', viewport.offsetTop + 'px');
  }
  dialog.addEventListener('close', () => {
    viewport?.removeEventListener('resize', fitKeyboard);
    viewport?.removeEventListener('scroll', fitKeyboard);
  });
  let resources = emptyResources;
  const inYearbook = !!document.querySelector('.dt-guide, .ds #chart');
  let toDirectory = false;
  let singleReading: HTMLAnchorElement | null = null;
  let entries: { event: RawEvent; index: string; title: string }[] | undefined;
  const load = async <T>(file: string, language = lang): Promise<T> => {
    const res = await fetch(localePath(language, '/data/' + file));
    if (!res.ok) throw new Error(file);
    return res.json();
  };

  function update() {
    if (!entries) {
      suggestions.hidden = !!q.value.trim();
      return;
    }
    let query = parseSearchQuery(q.value);
    const allCharts = resources.charts.length > 0 && chartDirectory(query);
    const search = () => allCharts ? [] : entries!.filter(({ event, index }) => query.matches(event.id, event.date, index));
    let matches = search();
    let readings = findReadings(resources, query, lang);
    if (query.canLoosen && !matches.length && !readings.length) {
      query = parseSearchQuery(q.value, true);
      matches = search();
      readings = findReadings(resources, query, lang);
    }
    const { key, phrase, suggestedId } = query;
    if (phrase) {
      // 版本号后面紧接发布动作的标题排在同系列衍生版本前，避免 GPT-4o、GPT-4.5 挤掉 GPT-4。
      const model = /\d/.test(phrase);
      const rank = ({ event, title, index }: typeof matches[number]) => {
        if (event.id === suggestedId) return 0;
        if (title === phrase) return 1;
        // 英文标题可能在厂商与型号之间插入动词，双语索引仍能识别完整型号。
        if (model && releaseSubject(index, phrase)) return 2;
        if (!title.startsWith(phrase)) return title.includes(phrase) ? 4 : 5;
        if (model && /^(发布|开源|上线|公布|正式|launch|goesopensource|released|unveiled)/.test(title.slice(phrase.length))) return 2;
        return 3;
      };
      matches.sort((a, b) => rank(a) - rank(b)
        || (a.title.includes(phrase) ? Number(!!b.event.core) - Number(!!a.event.core) : 0));
    }
    const charts = readings.filter(r => r.kind === 'chart');
    const others = readings.filter(r => r.kind !== 'chart');
    // 已定位到唯一图表样本时，补充的专题不能改变按回车直达该读数的行为。
    const preferChart = charts.length === 1 && (inYearbook || (!matches.length &&
      others.every(r => r.kind === 'research') && /[?&](?:point|month)=/.test(charts[0].url)));
    toDirectory = allCharts;
    suggestions.hidden = !!key && !!(matches.length || readings.length);
    if (!suggestions.hidden) {
      const month = query.suggestedMonth;
      dateSample.textContent = month && entries.some(({ event }) => event.date.startsWith(month))
        ? month.replace('-', '.') : defaultDate;
    }
    submit.textContent = key && matches.length > 1
      ? (zh ? `在大事记中查看全部 ${matches.length} 件` : `See all ${matches.length} in the archive`) : defaultLabel;
    const exactDay = query.date.length === 10;
    if ((!matches.length && readings.length > 1) || (exactDay && matches.length && readings.length)) {
      submit.textContent = zh ? '查看全部结果' : 'View all results';
    }
    if (toDirectory) submit.textContent = zh ? `查看全部 ${charts.length} 张图` : `View all ${charts.length} charts`;
    else if (preferChart || (!matches.length && readings.length === 1)) {
      submit.textContent = zh ? '打开结果' : 'Open result';
    }
    const found: string[] = [];
    if (matches.length) {
      const year = query.date.length === 4 && !phrase ? query.date : '';
      found.push(zh ? `${year ? year + ' 年发生 ' : query.loose ? '' : '找到 '}${matches.length} 件事`
        : `${matches.length} event${matches.length === 1 ? '' : 's'}${year ? ' in ' + year : ''}`);
    }
    for (const kind of new Set(readings.map(item => item.kind))) {
      if (kind === 'year') continue;
      const n = readings.filter(r => r.kind === kind).length;
      const en = labels[kind].en.toLowerCase();
      found.push(zh ? `${n} ${types[kind]}` : n === 1 ? '1 ' + en : n + ' ' + (kind === 'story' ? 'stories' : kind === 'research' ? 'studies' : en + 's'));
    }
    if (query.invalidDate) status.textContent = zh ? '日期无效，请检查月份和日期。' : 'Invalid date. Check the month and day.';
    else if (!key) status.textContent = zh ? '近期发生' : 'Recent events';
    else if (inYearbook && !found.length) status.textContent = zh
      ? '没有匹配的记录。试试「普及率」「任务时长」或「API 价格」。'
      : 'No matches. Try “adoption”, “task length” or “API prices”.';
    else if (found.length && query.loose) status.textContent = (zh ? '没有完全匹配，相近的有 ' : 'No exact match. Similar: ') + found.join(' · ');
    else status.textContent = found.join(' · ') || (zh ? '没有匹配的记录，试试型号或日期。' : 'No matches. Try a model or date.');
    const sourceLink = (url: string, title: string) => {
      const source = document.createElement('a');
      source.href = url;
      source.target = '_blank';
      source.rel = 'noopener';
      source.title = source.hostname.replace(/^www\./, '');
      source.dataset.original = '';
      source.textContent = sourceKind(source.href, lang);
      source.setAttribute('aria-label', `${source.textContent} · ${title}`);
      return source;
    };
    const reading = ({ title, url, id, kind, source, excerpt }: Reading) => {
      const item = document.createElement('li');
      item.dataset.resultGroup = 'guide';
      const link = document.createElement('a');
      link.dataset.result = id;
      link.href = url;
      const label = document.createElement('span');
      label.textContent = labels[kind][lang];
      label.dataset.resourceKind = kind;
      const copy = document.createElement('span');
      copy.textContent = title;
      if (excerpt) {
        const detail = document.createElement('span');
        detail.className = 'result-excerpt';
        detail.textContent = excerpt;
        copy.append(detail);
      }
      link.append(label, copy);
      item.append(link);
      if (source) item.append(sourceLink(source, title));
      return item;
    };
    // 展开目录按图表顺序显示，其余查询优先保留型号命中及不同类型的阅读入口，并保持同类结果连续排布。
    const related = others.filter(item => item.kind === 'comparison').slice(0, 2);
    const guides = others.filter(item => item.kind !== 'comparison');
    const eventItems = matches.slice(0, 6).map(({ event }) => {
      const item = document.createElement('li');
      item.dataset.resultGroup = 'event';
      if (event.core) item.dataset.core = '1';
      const date = document.createElement('time');
      date.dateTime = event.date;
      date.textContent = dotDate(event.date);
      const link = document.createElement('a');
      link.dataset.result = String(event.id);
      link.href = localePath(lang, `/explore/?event=${event.id}`);
      const title = document.createElement('span');
      title.textContent = event.title;
      if (event.id === suggestedId) {
        const number = document.createElement('small');
        number.dataset.idMatch = '';
        number.textContent = '#' + event.id;
        title.prepend(number);
      }
      if (event.verify) {
        const flag = document.createElement('small');
        flag.textContent = zh ? '待核实' : 'Unverified';
        title.append(flag);
      }
      link.append(date, title);
      item.append(link, sourceLink(event.sources[0], event.title));
      return item;
    });
    const slots = Math.max(4, 6 - eventItems.length);
    const extras = [...guides, ...related, ...charts];
    const firstOfEach = extras.filter((item, i) => extras.findIndex(r => r.kind === item.kind) === i);
    const ordered = allCharts ? charts : [...new Set([...firstOfEach, ...extras])].slice(0, slots);
    const first = matches[0];
    const titleMatch = first && (first.title.includes(phrase) || releaseSubject(first.index, phrase));
    const leading = ordered.filter(item => {
      if (item.kind === 'year') return true;
      if (inYearbook || preferChart) return item.kind === 'chart';
      if (item.kind === 'story') return !matches.length;
      return item.kind === 'comparison' && !titleMatch;
    });
    const remaining = ordered.filter(item => !leading.includes(item));
    const preview: HTMLLIElement[] = [];
    if (allCharts) {
      preview.push(...charts.map(reading));
    } else {
      const yearLead = leading.some(item => item.kind === 'year');
      // 精确查某一天时，先留足当天的事件，再用剩余的预览位置列出其他事件的进展。
      const minEvents = exactDay ? eventItems.length : yearLead ? 4 : 2;
      const eventSlots = Math.max(minEvents, 6 - leading.length - remaining.length);
      const keptEvents = eventItems.slice(0, eventSlots);
      const keptRemaining = remaining.slice(0, Math.max(0, 6 - leading.length - keptEvents.length));
      preview.push(...leading.map(reading), ...keptEvents, ...keptRemaining.map(reading));
      if (preview.length > 6) preview.splice(6);
      // 混合命中事件与专题/图表时，用 CSS 分组眉标分隔，不插入额外列表项以保持键盘导航与索引一致。
      const hasEvents = preview.some(li => li.dataset.resultGroup === 'event');
      const hasGuides = preview.some(li => li.dataset.resultGroup === 'guide');
      if (hasEvents && hasGuides) {
        let prevGroup = '';
        for (const li of preview) {
          const group = li.dataset.resultGroup ?? '';
          if (group && group !== prevGroup) {
            li.dataset.groupHead = group === 'event'
              ? (zh ? '事件档案' : 'Archive events')
              : (zh ? '专题、图表与时间线' : 'Studies, charts & timelines');
            prevGroup = group;
          }
        }
      }
    }
    singleReading = !toDirectory && (preferChart || (!matches.length && readings.length === 1))
      ? (preferChart ? preview.find(item => item.querySelector('[data-resource-kind="chart"]')) : preview[0])?.querySelector('a') ?? null : null;
    results.replaceChildren(...preview);
    results.scrollTop = 0;
  }

  async function show(saved?: SearchPosition) {
    q.value = saved?.query ?? '';
    // 读者返回时先聚焦结果，避免软键盘弹起盖住刚才那一条。
    q.disabled = !!saved;
    dialog!.showModal();
    fitKeyboard();
    viewport?.addEventListener('resize', fitKeyboard);
    viewport?.addEventListener('scroll', fitKeyboard);
    q.disabled = false;
    if (!saved) q.focus({ preventScroll: true });
    update();
    if (!entries) {
      status.textContent = zh ? '正在读取档案…' : 'Loading archive…';
      try {
        const [events, index, documents] = await Promise.all([
          load<RawEvent[]>('events.json'),
          load<Record<string, string>>('search-index.json'),
          loadResources(),
        ]);
        resources = documents;
        entries = events.reverse().map((event) => ({ event, index: index[event.id] ?? indexText(event.title), title: normSearch(event.title) }));
        update();
      } catch {
        status.textContent = zh ? '暂时无法预览，请在大事记中搜索。' : 'Preview unavailable. Search the archive below.';
      }
    }
    if (saved && dialog!.open && q.value === saved.query) {
      results.scrollTop = saved.top;
      const selected = [...results.querySelectorAll<HTMLAnchorElement>('[data-result]')].find(a => a.dataset.result === saved.selected);
      if (selected) {
        selected.dataset.lastRead = '';
        selected.focus({ preventScroll: true });
        const box = selected.getBoundingClientRect(), list = results.getBoundingClientRect();
        if (box.top < list.top || box.bottom > list.bottom) selected.scrollIntoView({ block: 'nearest' });
      } else submit.closest('button')!.focus({ preventScroll: true });
    }
  }

  // 跳出时保存到出发页。反复前进、后退仍能找回，只有主动关闭才清除。
  function remember(link?: HTMLAnchorElement) {
    const quickFind: SearchPosition = { query: q.value, top: results.scrollTop, selected: link?.dataset.result };
    history.replaceState({ ...history.state, quickFind }, '');
    if (link) {
      try { sessionStorage.setItem(arrivalKey, JSON.stringify({ target: link.href, time: Date.now() })); } catch {}
    }
    dialog!.close();
  }
  function dismiss() {
    const { quickFind, ...rest } = history.state ?? {};
    if (quickFind) history.replaceState(rest, '');
    dialog!.close();
  }
  function restore() {
    const saved = history.state?.quickFind;
    if (saved && !dialog!.open) void show(saved);
    else if (!saved && dialog!.open) dialog!.close();
  }
  window.addEventListener('pageshow', restore);
  window.addEventListener('popstate', restore);
  dialog.addEventListener('cancel', dismiss);
  const form = dialog.querySelector('form')!;
  form.addEventListener('submit', ev => {
    if (toDirectory) {
      ev.preventDefault();
      const url = new URL(localePath(lang, '/data/#chart-index'), location.origin);
      if (url.href === location.href) {
        dismiss();
        document.getElementById('chart-index')?.scrollIntoView();
      } else {
        remember();
        location.assign(url);
      }
      return;
    }
    if (singleReading) {
      ev.preventDefault();
      return singleReading.click();
    }
    const dest = new URL(form.action);
    dest.searchParams.set('q', q.value);
    if (dest.href !== location.href) return remember();
    ev.preventDefault();
    dismiss();
    document.querySelector<HTMLElement>('[data-f-q]')?.focus();
  });
  for (const trigger of openers) {
    trigger.addEventListener('click', (ev) => {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      ev.preventDefault();
      show();
    });
  }
  suggestions.querySelectorAll('button').forEach(button => button.addEventListener('click', () => {
    q.value = button.textContent ?? '';
    q.focus();
    update();
  }));
  q.addEventListener('input', update);
  // 移动真实链接的焦点，保留 Tab 打开原文、浏览器在新标签页打开等原生行为。
  dialog.addEventListener('keydown', (ev) => {
    if (ev.isComposing || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
    if (ev.key === 'Escape') {
      ev.preventDefault();
      dismiss();
      return;
    }
    const links = [...results.querySelectorAll<HTMLAnchorElement>('li > a:first-child')];
    if (!links.length) return;
    // 若唯一的事件或对读同时命中了图表，回车仍打开原来的结果。
    const originals = links.filter(link => !link.dataset.result?.startsWith('chart-'));
    const primary = singleReading ? [singleReading] : originals.length ? originals : links;
    if (!toDirectory && ev.key === 'Enter' && ev.target === q && q.value.trim() && (primary.length === 1 || primary[0].querySelector('[data-id-match]'))) {
      ev.preventDefault();
      primary[0].click();
      return;
    }
    if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
    const i = links.indexOf(ev.target as HTMLAnchorElement);
    if (ev.target !== q && i < 0) return;
    ev.preventDefault();
    const next = ev.key === 'ArrowDown' ? i + 1 : i < 0 ? links.length - 1 : i - 1;
    (links[next] ?? q).focus();
  });
  dialog.addEventListener('click', (ev) => {
    const target = ev.target as Element;
    if (target === dialog || target.closest('[data-close]')) return dismiss();
    const link = target.closest<HTMLAnchorElement>('a[data-result]');
    if (!link || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    if (link.href !== location.href) return remember(link);
    // 再次选择已在阅读的事件，浏览器不会新增历史条目。
    ev.preventDefault();
    dismiss();
    const question = document.getElementById(link.hash.slice(1));
    if (question) {
      question.scrollIntoView({ block: 'start' });
      question.querySelector<HTMLElement>('a, input, summary')?.focus({ preventScroll: true });
      return;
    }
    const heading = document.querySelector<HTMLElement>('main h1');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      (heading.closest('.explore, .opening') ?? heading).scrollIntoView({ block: 'start' });
    }
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== '/' || ev.ctrlKey || ev.altKey || ev.metaKey || ev.isComposing || document.querySelector('dialog[open]')) return;
    const target = ev.target as HTMLElement;
    if (target.isContentEditable || target.matches('input, select, textarea') || document.querySelector('[data-f-q]')) return;
    ev.preventDefault();
    show();
  });
}
