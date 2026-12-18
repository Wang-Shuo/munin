import { findQuestions, loadQuestions } from './comparison-search';
import { sourceKind } from '../lib/source-labels';
import { docLang, localePath, type Text } from '../i18n';
import type { RawEvent } from '../lib/data';
import { dotDate } from '../lib/dates';
import { indexText, normSearch, parseSearchQuery } from '../lib/search-query';

interface SearchPosition { query: string; top: number; selected?: string }
interface ChartEntry { slug: string; title: Text; index: string }
// 先找完整短语，再找组合词。只在同一张图里匹配，不把单个汉字拆成任意子串。
function matchCharts(charts: ChartEntry[], term: string, raw: string) {
  const exact = charts.filter(c => c.index.includes(term));
  const parts = raw.normalize('NFKC').replace(/(?:图表|charts?)$/i, '')
    .match(/[a-z0-9]+(?:[-.][a-z0-9]+)*|[\p{Script=Han}]+/giu)?.map(normSearch) ?? [];
  if (parts.length < 2 || parts.some(word => word.length < 2)) return exact;
  return [...exact, ...charts.filter(c => !exact.includes(c) && parts.every(word => c.index.includes(word)))];
}
const arrivalKey = 'munin:search-arrival';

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
  const open = document.querySelector<HTMLAnchorElement>('[data-search-open]');
  if (!dialog?.showModal || !open) return;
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
  let questions: Awaited<ReturnType<typeof loadQuestions>> = [];
  let charts: ChartEntry[] = [];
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
    const query = parseSearchQuery(q.value);
    const { key, suggestedId } = query;
    const allCharts = charts.length > 0 && /^(图表|图表索引|数据图表|数据目录|年鉴|数据年鉴|ai数据年鉴|charts?|chartindex|allcharts|datasets?|(?:ai)?(?:data)?yearbook)$/.test(key);
    const matches = allCharts ? [] : entries.filter(({ event, index }) => query.matches(event.id, event.date, index));
    if (key) {
      // 版本号后面紧接发布动作的标题排在同系列衍生版本前，避免 GPT-4o、GPT-4.5 挤掉 GPT-4。
      const model = /\d/.test(key);
      const rank = ({ event, title }: typeof matches[number]) => {
        if (event.id === suggestedId) return 0;
        if (title === key) return 1;
        if (!title.startsWith(key)) return title.includes(key) ? 4 : 5;
        if (model && /^(发布|开源|上线|公布|正式|launch|goesopensource|released|unveiled)/.test(title.slice(key.length))) return 2;
        return 3;
      };
      matches.sort((a, b) => rank(a) - rank(b)
        || (a.title.includes(key) ? Number(!!b.event.core) - Number(!!a.event.core) : 0));
    }
    const comparisons = allCharts ? [] : findQuestions(questions, query, q.value);
    const count = comparisons.length;
    const term = key.replace(/(?:图表|charts?)$/, '');
    const searchCharts = query.needsIndex && suggestedId === null && term.length >= 2 && !/^[a-z]{2}$/.test(term);
    const chartHits = allCharts ? charts : searchCharts ? matchCharts(charts, term, q.value) : [];
    const preferChart = inYearbook && chartHits.length === 1;
    const onlyCharts = chartHits.length > 0 && !matches.length && !count;
    toDirectory = onlyCharts && chartHits.length > 1;
    suggestions.hidden = !!key && !!(matches.length || count || chartHits.length);
    if (!suggestions.hidden) {
      const month = query.suggestedMonth;
      dateSample.textContent = month && entries.some(({ event }) => event.date.startsWith(month))
        ? month.replace('-', '.') : defaultDate;
    }
    submit.textContent = key && matches.length > 1
      ? (zh ? `在大事记中查看全部 ${matches.length} 件` : `See all ${matches.length} in the archive`) : defaultLabel;
    const total = zh ? `${count} 组对读` : `${count} comparison${count === 1 ? '' : 's'}`;
    if (count && !matches.length) {
      submit.textContent = count === 1 ? (zh ? '打开这组对读' : 'Open comparison')
        : (zh ? `查看全部 ${total}` : `View all ${total}`);
    }
    if (toDirectory) submit.textContent = zh ? `查看全部 ${charts.length} 张图` : `View all ${charts.length} charts`;
    else if (preferChart || onlyCharts) submit.textContent = zh ? '打开这张图' : 'Open chart';
    const found = [];
    if (matches.length) found.push(zh ? `找到 ${matches.length} 件事` : `${matches.length} event${matches.length === 1 ? '' : 's'}`);
    if (count) found.push(total);
    if (chartHits.length) found.push(zh ? `${chartHits.length} 张图` : `${chartHits.length} chart${chartHits.length === 1 ? '' : 's'}`);
    if (query.invalidDate) status.textContent = zh ? '日期无效，请检查月份和日期。' : 'Invalid date. Check the month and day.';
    else if (!key) status.textContent = zh ? '最近收录' : 'Recent additions';
    else if (inYearbook && !found.length) status.textContent = zh
      ? '没有匹配的记录。试试「普及率」「任务时长」或「API 价格」。'
      : 'No matches. Try “adoption”, “task length” or “API prices”.';
    else status.textContent = found.join(' · ') || (zh ? '没有匹配的记录，试试型号或日期。' : 'No matches. Try a model or date.');
    const reading = (title: string, url: string, id: string, kind: string) => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.dataset.result = id;
      link.href = url;
      const label = document.createElement('span');
      label.textContent = kind;
      link.append(label, document.createTextNode(title));
      item.append(link);
      return item;
    };
    const related = comparisons.slice(0, 2).map(({ title, url }) =>
      reading(title, url, url.split('#')[1], zh ? '原创对读' : 'Comparison'));
    const chartLinks = chartHits.map(({ slug, title }) =>
      reading(title[lang], localePath(lang, `/data/${slug}/#chart`), 'chart-' + slug, zh ? '数据图表' : 'Chart'));
    const preview = matches.slice(0, 6 - related.length).map(({ event }) => {
      const item = document.createElement('li');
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
      const source = document.createElement('a');
      source.href = event.sources[0];
      source.target = '_blank';
      source.rel = 'noopener';
      source.title = source.hostname.replace(/^www\./, '');
      source.dataset.original = '';
      source.textContent = sourceKind(source.href, lang);
      source.setAttribute('aria-label', `${source.textContent} · ${event.title}`);
      item.append(link, source);
      return item;
    });
    // 型号和事件名的前两条保留在原位。问题词只命中事件正文时，先给读者看题目。
    const at = matches[0]?.title.includes(key) ? 2 : 0;
    preview.splice(at, 0, ...related);
    // 年鉴内先给指标入口，其他页面优先保留事件和对读的顺序。
    preview.splice(inYearbook ? 0 : 2 + related.length, 0, ...chartLinks);
    singleReading = preferChart || (!toDirectory && !matches.length && (count === 1 || onlyCharts))
      ? preview[0].querySelector('a') : null;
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
        const [events, index, comparisons, chartIndex] = await Promise.all([
          load<RawEvent[]>('events.json'),
          load<Record<string, string>>('search-index.json'),
          loadQuestions(),
          load<ChartEntry[]>('chart-index.json', 'zh').catch(() => []),
        ]);
        questions = comparisons;
        charts = chartIndex;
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
  open.addEventListener('click', (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
    ev.preventDefault();
    show();
  });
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
    const primary = inYearbook && singleReading ? [singleReading] : originals.length ? originals : links;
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
    document.querySelector<HTMLElement>('.explore h1')?.focus();
    document.querySelector('.explore')?.scrollIntoView({ block: 'start' });
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== '/' || ev.ctrlKey || ev.altKey || ev.metaKey || ev.isComposing || document.querySelector('dialog[open]')) return;
    const target = ev.target as HTMLElement;
    if (target.isContentEditable || target.matches('input, select, textarea') || document.querySelector('[data-f-q]')) return;
    ev.preventDefault();
    show();
  });
}
