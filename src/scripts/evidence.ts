import { docLang } from '../i18n';
import { dotDate } from '../lib/dates';
import type { Reading } from '../lib/explore';
import { sourceLabels, sourceKind } from '../lib/source-labels';
import { bindSheet } from './sheet';

// 宽屏在旁栏展开，手机将同一份资料移入底部对话框。切屏或换事件时放回原处。
export function bindEvidence(page: HTMLElement, storySources: Set<string>) {
  const zh = docLang() === 'zh';
  const get = <T extends HTMLElement = HTMLElement>(query: string) => page.querySelector<T>(query)!;
  const primary = get<HTMLAnchorElement>('.evidence [data-original]');
  const sourcesButton = get<HTMLButtonElement>('[data-sources]');
  const extras = get<HTMLButtonElement>('[data-extras]');
  const buttons = [...page.querySelectorAll<HTMLButtonElement>('.evidence button:not([data-extras])')];
  const panels = buttons.map(button => get('#' + button.getAttribute('aria-controls')));
  const home = get('.inline-proof');
  const sheet = get<HTMLDialogElement>('#reading-sheet');
  const body = get('.sheet-content');
  const clip = get<HTMLAnchorElement>('.clip-link');
  const small = matchMedia('(max-width: 760px)');
  const asSheet = () => small.matches && typeof sheet.showModal === 'function';
  bindSheet(sheet);

  function collapse() {
    if (home.contains(document.activeElement)) {
      buttons.find(button => button.getAttribute('aria-expanded') === 'true')?.focus({ preventScroll: true });
    }
    home.hidden = true;
    panels.forEach((panel, i) => {
      panel.hidden = true;
      if (asSheet()) buttons[i].removeAttribute('aria-expanded');
      else buttons[i].setAttribute('aria-expanded', 'false');
      if (panel.parentElement !== home) home.append(panel);
    });
    if (sheet.open) sheet.close();
  }
  function layout() {
    collapse();
    page.toggleAttribute('data-handheld', asSheet());
    sourcesButton.setAttribute('aria-controls', asSheet() ? 'reading-sheet' : 'sources');
    if (asSheet()) sourcesButton.setAttribute('aria-haspopup', 'dialog');
    else sourcesButton.removeAttribute('aria-haspopup');
  }
  layout();
  small.addEventListener('change', layout);
  sheet.addEventListener('close', () => {
    if (!sheet.open && body.querySelector('.proof')) collapse();
  });

  function openSheet(sources: boolean) {
    collapse();
    get('#reading-title').textContent = sources
      ? (zh ? '查阅来源' : 'Sources') : (zh ? '相关资料' : 'More about this event');
    panels.forEach((panel, i) => {
      if (buttons[i].hidden || (buttons[i] === sourcesButton) !== sources) return;
      panel.hidden = false;
      body.insertBefore(panel, clip);
    });
    clip.hidden = sources || get('[data-video]').hidden;
    sheet.showModal();
    body.scrollTop = 0;
  }
  extras.addEventListener('click', () => openSheet(false));
  get('[data-proof-close]').addEventListener('click', collapse);
  buttons.forEach((button, i) => button.addEventListener('click', () => {
    if (asSheet()) return openSheet(button === sourcesButton);
    const open = panels[i].hidden;
    collapse();
    if (open) {
      home.hidden = false;
      get('.inline-proof h2').textContent = button === sourcesButton
        ? (zh ? '查阅来源' : 'Sources') : button.textContent!.trim();
      panels[i].hidden = false;
      panels[i].scrollTop = 0;
      button.setAttribute('aria-expanded', 'true');
    }
  }));

  function update(event: Reading['event'], cited?: string) {
    const { sources, echo, video, note, dateNote, verify } = event;
    collapse();
    get('#reading-event').textContent = dotDate(event.date) + ' · ' + event.title;
    get('.warning').hidden = !verify;
    get('.warning span').textContent = verify ?? '';
    const labels = sourceLabels(sources, docLang());
    const first = cited && sources.includes(cited) ? cited : sources[0];
    primary.href = first;
    primary.title = labels[sources.indexOf(first)];
    const action = sourceKind(first, docLang());
    primary.querySelector('span')!.textContent = zh ? '查看' + action : action;
    primary.setAttribute('aria-label', action + ' · ' + primary.title);
    sourcesButton.hidden = sources.length < 2;
    sourcesButton.querySelector('span')!.textContent = String(sources.length);
    get('#sources').replaceChildren(...sources.map((url, i) => {
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.dataset.original = '';
      a.title = url;
      const info = document.createElement('div');
      const label = document.createElement('b');
      label.textContent = labels[i];
      info.append(label);
      if (storySources.has(url)) {
        const flag = document.createElement('small');
        flag.textContent = zh ? '故事引用' : 'Cited in story';
        info.append(flag);
      }
      const host = a.hostname.replace(/^www\./, '');
      if (!labels[i].startsWith(host)) {
        const domain = document.createElement('span');
        domain.textContent = host;
        info.append(domain);
      }
      const action = document.createElement('span');
      action.append(zh ? '打开' + sourceKind(url, 'zh') : 'Open', primary.querySelector('svg:last-child')!.cloneNode(true));
      a.append(info, action);
      return a;
    }));
    get('[aria-controls=echo]').hidden = !echo;
    if (echo) {
      get('#echo blockquote').textContent = '“' + echo.quote + '”';
      get('#echo span').textContent = `${echo.who} · ${dotDate(echo.date)}`;
      get<HTMLAnchorElement>('#echo a').href = echo.source;
    }
    get('[aria-controls=notes]').hidden = !note && !dateNote;
    get('[aria-controls=notes] span').textContent = dateNote
      ? (zh ? '日期说明' : 'Date note') : (zh ? '编者按' : 'Editor’s note');
    get('[data-note]').hidden = !note;
    get('[data-note] span').textContent = note ?? '';
    get('[data-date-note]').hidden = !dateNote;
    get('[data-date-note] span').textContent = dateNote ?? '';
    const watch = get<HTMLAnchorElement>('[data-video]');
    watch.hidden = !video;
    if (video) {
      watch.href = clip.href = video.url;
      watch.title = [video.title, video.label].filter(Boolean).join(' · ');
      get('.clip-link span').textContent = (zh ? '视频 · ' : 'Video · ') + watch.title;
    }
    extras.hidden = !video && !echo && !note && !dateNote;
    const names = [echo && (zh ? '当年回响' : 'In their words'), dateNote && (zh ? '日期说明' : 'Date note'),
      note && (zh ? '编者按' : 'Editor’s note'), video && (zh ? '视频' : 'Video')].filter(Boolean);
    extras.setAttribute('aria-label', extras.textContent!.trim() + ' · ' + names.join(zh ? '、' : ', '));
  }
  return { collapse, update };
}
