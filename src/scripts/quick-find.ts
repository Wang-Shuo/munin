import { docLang, localePath } from '../i18n';
import type { RawEvent } from '../lib/data';
import { dotDate } from '../lib/dates';
import { normSearch, parseSearchQuery } from '../lib/search-query';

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
  const defaultLabel = submit.textContent;
  const lang = docLang();
  const zh = lang === 'zh';
  let entries: { event: RawEvent; index: string; title: string }[] | undefined;
  const load = async <T>(file: string): Promise<T> => {
    const res = await fetch(localePath(lang, '/data/' + file));
    if (!res.ok) throw new Error(file);
    return res.json();
  };

  function update() {
    suggestions.hidden = !!q.value.trim();
    if (!entries) return;
    const query = parseSearchQuery(q.value);
    const { key } = query;
    const matches = entries.filter(({ event, index }) => query.matches(event.id, event.date, index));
    if (key) {
      const rank = (title: string) => title === key ? 0 : title.startsWith(key) ? 1 : title.includes(key) ? 2 : 3;
      // 多个标题都以同一个型号开头时，优先给出发布等里程碑。
      matches.sort((a, b) => rank(a.title) - rank(b.title)
        || (a.title.includes(key) ? Number(!!b.event.core) - Number(!!a.event.core) : 0));
    }
    submit.textContent = key && matches.length > 1
      ? (zh ? `在大事记中查看全部 ${matches.length} 件` : `See all ${matches.length} in the archive`) : defaultLabel;
    status.textContent = query.invalidDate ? (zh ? '日期无效，请检查月份和日期。' : 'Invalid date. Check the month and day.')
      : !key ? (zh ? '最近收录' : 'Recent additions') : !matches.length
      ? (zh ? '没有匹配的记录，试试型号或日期。' : 'No matches. Try a model or date.')
      : zh ? `找到 ${matches.length} 件事` : `${matches.length} result${matches.length === 1 ? '' : 's'}`;
    results.replaceChildren(...matches.slice(0, 6).map(({ event }) => {
      const item = document.createElement('li');
      const date = document.createElement('time');
      date.dateTime = event.date;
      date.textContent = dotDate(event.date);
      const link = document.createElement('a');
      link.href = localePath(lang, `/explore/?event=${event.id}`);
      const title = document.createElement('span');
      title.textContent = event.title;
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
      source.textContent = zh ? '原文' : 'Source';
      source.setAttribute('aria-label', `${source.textContent} · ${event.title}`);
      item.append(link, source);
      return item;
    }));
    results.scrollTop = 0;
  }

  async function show() {
    dialog!.showModal();
    results.scrollTop = 0;
    q.focus();
    q.select();
    if (entries) return;
    status.textContent = zh ? '正在读取档案…' : 'Loading archive…';
    try {
      const [events, index] = await Promise.all([
        load<RawEvent[]>('events.json'),
        load<Record<string, string>>('search-index.json'),
      ]);
      entries = events.reverse().map((event) => ({ event, index: index[event.id] ?? normSearch(event.title), title: normSearch(event.title) }));
      update();
    } catch {
      status.textContent = zh ? '暂时无法预览，请在大事记中搜索。' : 'Preview unavailable. Search the archive below.';
    }
  }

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
      dialog!.close();
      return;
    }
    const links = [...results.querySelectorAll<HTMLAnchorElement>('li > a:first-child')];
    if (!links.length) return;
    if (ev.key === 'Enter' && ev.target === q && links.length === 1 && q.value.trim()) {
      ev.preventDefault();
      links[0].click();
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
    if (ev.target === dialog || (ev.target as Element).closest('[data-close],a')) dialog.close();
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== '/' || ev.ctrlKey || ev.altKey || ev.metaKey || ev.isComposing || document.querySelector('dialog[open]')) return;
    const target = ev.target as HTMLElement;
    if (target.isContentEditable || target.matches('input, select, textarea') || document.querySelector('[data-f-q]')) return;
    ev.preventDefault();
    show();
  });
}
