import { sourceKind } from '../lib/source-labels';
import { docLang } from '../i18n';
import { dotDate } from '../lib/dates';
import type { Reading } from '../lib/explore';

// 目录与分享都读取当前事件。只有打开目录时才生成这一条线上的链接。
export function bindReadingTools(
  page: HTMLElement,
  read: () => Reading,
  urlFor: (id: number, slug: string) => string,
) {
  const zh = docLang() === 'zh';
  const dialog = page.querySelector<HTMLDialogElement>('#thread-index')!;
  const list = dialog.querySelector('ol')!;
  const opener = page.querySelector<HTMLButtonElement>('[data-index-open]')!;
  const template = page.querySelector<HTMLTemplateElement>('[data-index-entry]')!;
  const fullThread = page.querySelector<HTMLAnchorElement>('[data-full]')!;
  if (typeof dialog.showModal !== 'function') opener.hidden = true;
  const indexLink = fullThread.cloneNode(true) as HTMLAnchorElement;
  indexLink.removeAttribute('data-full');
  dialog.querySelector('footer')!.append(indexLink);

  function locate() {
    const active = list.querySelector<HTMLAnchorElement>('[aria-current]')!;
    active.focus({ preventScroll: true });
    // 不让目录的定位动作滚动其下方的正文。
    list.scrollTop += active.getBoundingClientRect().top - list.getBoundingClientRect().top
      - (list.clientHeight - active.offsetHeight) / 2;
  }

  opener.addEventListener('click', () => {
    const { items, title, slug, index } = read();
    indexLink.href = fullThread.href;
    dialog.querySelector('#index-title')!.textContent = title;
    const period = dotDate(items[0].date) + ' – ' + dotDate(items[items.length - 1].date);
    dialog.querySelector('#index-range')!.textContent = period + ' · '
      + (zh ? `共 ${items.length} 件` : `${items.length} events`);
    list.replaceChildren(...items.map((entry, i) => {
      const row = template.content.firstElementChild!.cloneNode(true) as HTMLLIElement;
      const jump = row.querySelector<HTMLAnchorElement>('.index-jump')!;
      jump.dataset.event = String(entry.id);
      jump.href = urlFor(entry.id, slug);
      if (i === index) jump.setAttribute('aria-current', 'step');
      const date = row.querySelector('time')!;
      date.dateTime = entry.date;
      date.textContent = dotDate(entry.date);
      const label = jump.querySelector('span')!;
      label.textContent = entry.title;
      if (entry.verify) {
        const warning = document.createElement('small');
        warning.textContent = zh ? '待核实' : 'Unverified';
        label.prepend(warning);
      }
      const source = row.querySelector<HTMLAnchorElement>('.index-source')!;
      source.href = entry.sources[0];
      const host = source.hostname.replace(/^www\./, '');
      source.querySelector('span')!.textContent = host;
      const kind = sourceKind(source.href, docLang());
      source.querySelector('small')!.textContent = kind;
      source.title = source.href;
      source.setAttribute('aria-label', `${kind} · ${host} · ${entry.title}`);
      return row;
    }));
    dialog.showModal();
    locate();
  });
  dialog.querySelector('[data-current-entry]')!.addEventListener('click', locate);
  dialog.querySelector('[data-index-close]')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (ev) => {
    if ((ev.target as Element).closest('.index-jump')) dialog.close();
  });
  list.addEventListener('keydown', (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey || ev.shiftKey) return;
    const row = (ev.target as Element).closest('li');
    if (!row) return;
    const next = ev.key === 'ArrowDown' ? row.nextElementSibling
      : ev.key === 'ArrowUp' ? row.previousElementSibling
      : ev.key === 'Home' ? list.firstElementChild
      : ev.key === 'End' ? list.lastElementChild : null;
    if (next) {
      ev.preventDefault();
      next.querySelector<HTMLAnchorElement>('.index-jump')!.focus();
    }
  });

  const copy = page.querySelector<HTMLButtonElement>('[data-permalink]')!;
  const label = copy.querySelector<HTMLElement>('[data-copy-label]')!;
  const defaultLabel = label.textContent;
  const manual = page.querySelector<HTMLElement>('.copy-manually')!;
  const field = manual.querySelector('input')!;
  let timer = 0;
  copy.addEventListener('click', async () => {
    const reading = read();
    const url = new URL(urlFor(reading.event.id, reading.slug), location.origin);
    // 分享的是这件事及所在线索，读者自己的来路不应发给别人。
    url.searchParams.delete('story');
    try {
      await navigator.clipboard.writeText(url.href);
      if (reading !== read()) return;
      label.textContent = zh ? '已复制' : 'Copied';
      clearTimeout(timer);
      timer = window.setTimeout(() => { label.textContent = defaultLabel; }, 2000);
    } catch {
      if (reading !== read()) return;
      field.value = url.href;
      manual.hidden = false;
      field.focus();
      field.select();
    }
  });
  field.addEventListener('blur', () => { manual.hidden = true; });
  field.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') copy.focus();
  });

  return () => {
    if (dialog.open) dialog.close();
    clearTimeout(timer);
    label.textContent = defaultLabel;
    manual.hidden = true;
    copy.querySelector('[data-event-id]')!.textContent = '#' + read().event.id;
  };
}
