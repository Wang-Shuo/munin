import { docLang, localePath } from '../i18n';
import { dayOf, dotDate } from '../lib/dates';
import { type Archive, type Reading, explore, gapText, startId, titleSize } from '../lib/explore';
import { color, ink } from '../lib/ribbons';
import { bindReadingTools } from './explore-tools';

const svgNS = 'http://www.w3.org/2000/svg';

function svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) {
  const node = document.createElementNS(svgNS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  return node;
}

export function initExplore() {
  const data = document.querySelector<HTMLScriptElement & { archive?: Archive }>('#archive')!;
  const archive: Archive = data.archive ?? JSON.parse(data.textContent!);
  const lang = docLang();
  const zh = lang === 'zh';
  const href = (path: string) => localePath(lang, path);
  const view = document.querySelector<HTMLTemplateElement>('#explore-view')!;
  const page = document.querySelector<HTMLElement>('.explore') ?? view.content.querySelector<HTMLElement>('.explore')!;
  const get = <T extends Element = HTMLElement>(selector: string) => page.querySelector<T>(selector)!;
  const link = (selector: string) => get<HTMLAnchorElement>(selector);
  const slider = get('.ruler');
  const popup = get<HTMLDialogElement>('.same-day');
  const originalTitle = data.dataset.baseTitle ?? document.title;
  const buttons = [...page.querySelectorAll<HTMLButtonElement>('.evidence [aria-controls]')];
  const pick = (id: number, slug?: string | null) => explore(archive, id, slug);
  const fromAddress = () => {
    const query = new URLSearchParams(location.search);
    const raw = query.get('event');
    const id = raw === null ? startId : archive.events.find((e) => String(e.id) === raw)?.id;
    return id === undefined ? null : pick(id, query.get('thread'));
  };
  const initial = fromAddress();
  if (!initial) return;
  // 来源只接受构建时列出的故事节点，不把查询参数当作跳转地址。
  const origin = new URLSearchParams(location.search).get('story') ?? '';
  const story = Object.hasOwn(archive.stories, origin) ? archive.stories[origin] : null;
  const storyQuery = story ? '&story=' + encodeURIComponent(origin) : '';
  const urlFor = (id: number, slug: string) => href(`/explore/?event=${id}&thread=${encodeURIComponent(slug)}${storyQuery}`);
  let current: Reading = initial;
  let positions: number[] = [];
  const refreshTools = bindReadingTools(page, () => current, urlFor);

  function togglePanel(control?: HTMLButtonElement) {
    for (const button of buttons) {
      const panel = get('#' + button.getAttribute('aria-controls'));
      const open = button === control && panel.hidden;
      button.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
    }
  }

  function showEvidence({ event }: Reading) {
    const { sources, echo, video, note, dateNote, verify } = event;
    togglePanel();
    get('.warning').hidden = !verify;
    get('.warning span').textContent = verify ?? '';
    link('.evidence [data-original]').href = sources[0];
    get('[aria-controls="sources"]').hidden = sources.length < 2;
    get('[aria-controls="sources"] span').textContent = String(sources.length);
    const hosts = sources.map((url) => new URL(url).hostname.replace(/^www\./, ''));
    get('#sources').replaceChildren(...sources.map((url, i) => {
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.dataset.original = '';
      a.title = url;
      const host = document.createElement('b');
      const sameHost = hosts.filter((h) => h === hosts[i]);
      const number = hosts.slice(0, i + 1).filter((h) => h === hosts[i]).length;
      host.textContent = sameHost.length > 1 ? `${hosts[i]} ${number}` : hosts[i];
      const action = document.createElement('span');
      action.append(zh ? '打开原文' : 'View source', get('.evidence [data-original] svg:last-child').cloneNode(true));
      a.append(host, action);
      return a;
    }));
    get('[aria-controls="echo"]').hidden = !echo;
    if (echo) {
      get('#echo blockquote').textContent = '“' + echo.quote + '”';
      get('#echo span').textContent = `${echo.who} · ${dotDate(echo.date)}`;
      link('#echo a').href = echo.source;
    }
    get('[aria-controls="notes"]').hidden = !note && !dateNote;
    get('[aria-controls="notes"] span').textContent = dateNote
      ? (zh ? '日期考据' : 'Date note') : (zh ? '编者按' : 'Editor’s note');
    get('[data-note]').hidden = !note;
    get('[data-note] span').textContent = note ?? '';
    get('[data-date-note]').hidden = !dateNote;
    get('[data-date-note] span').textContent = dateNote ?? '';
    const clip = link('[data-video]');
    clip.hidden = !video;
    if (video) {
      clip.href = video.url;
      clip.title = video.label ?? video.title;
    }
  }

  function showEvent(reading: Reading) {
    const { event, sameDay } = reading;
    const title = get('h1');
    title.textContent = event.title;
    title.dataset.size = titleSize(event.title);
    document.title = event.title + ' · ' + originalTitle;
    // 保留原文，避免在型号或短语中间换行。
    const segments = event.summary.split(/(MIT 许可|App Store|[\w.]+(?:-[\w.]+)+)/);
    get('.event-lead').replaceChildren(...segments.map((text, i) => {
      if (i % 2 === 0) return text;
      const term = document.createElement('span');
      term.textContent = text;
      return term;
    }));
    showEvidence(reading);
    const time = get<HTMLTimeElement>('.when time');
    time.textContent = dotDate(event.date);
    time.dateTime = event.date;
    get('.when span').textContent = event.date.length < 10
      ? (zh ? '日期待定' : 'Day unknown') : zh ? `第 ${event.day} 天` : `Day ${event.day}`;
    get<HTMLButtonElement>('.when').disabled = !sameDay.length;
    get('.same').hidden = sameDay.length < 2;
    get('.same span').textContent = zh ? `同日 ${sameDay.length} 件` : `${sameDay.length} events`;
    link('[data-archive]').href = href(`/chronicle/#e${event.id}`);
  }

  function showThreads({ event, slug, routes, ribbons, title, previous, next, items, index }: Reading) {
    page.style.setProperty('--route', color(slug));
    page.style.setProperty('--route-ink', ink(slug));
    get('.journey').setAttribute('aria-label', title);
    get('.loom').replaceChildren(...ribbons.map((line) => {
      const g = svg('g', { 'data-line': line.slug, stroke: color(line.slug), fill: 'none' });
      const label = svg('title', {});
      label.textContent = archive.titles[line.slug];
      g.append(label, svg('path', { d: line.path, 'vector-effect': 'non-scaling-stroke' }),
        svg('path', { d: line.hit, stroke: 'transparent', 'stroke-width': 20, 'vector-effect': 'non-scaling-stroke' }));
      return g;
    }));
    get('.switches > span').textContent = routes.length > 1
      ? (zh ? '换条线读' : 'Read along') : (zh ? '当前线索' : 'Reading');
    const template = get<HTMLTemplateElement>('[data-line-button]');
    get('.switches > div').replaceChildren(...routes.map((s) => {
      const button = template.content.firstElementChild!.cloneNode(true) as HTMLButtonElement;
      button.dataset.line = s;
      button.setAttribute('aria-pressed', String(s === slug));
      button.style.setProperty('--line', color(s));
      button.style.setProperty('--line-ink', ink(s));
      button.querySelector('span')!.textContent = archive.titles[s];
      return button;
    }));
    page.querySelectorAll<HTMLAnchorElement>('.neighbor').forEach((a, i) => {
      const entry = i ? next : previous;
      const label = a.querySelector('.gap span')!;
      const heading = a.querySelector('strong')!;
      if (entry) {
        a.href = urlFor(entry.id, slug);
        a.dataset.event = String(entry.id);
        a.title = `${entry.date} · ${entry.title}`;
        label.textContent = entry.date.length < 10 || event.date.length < 10
          ? dotDate(entry.date) : gapText(entry.day - event.day, lang);
        heading.textContent = entry.title;
      } else {
        a.href = href('/threads/');
        delete a.dataset.event;
        a.removeAttribute('title');
        label.textContent = i ? (zh ? '已读到最后一件' : 'Last in this thread') : (zh ? '这是第一件' : 'First in this thread');
        heading.textContent = zh ? '换条线读' : 'Explore threads';
      }
    });
    get('.outline h2 span').textContent = title;
    get('.outline small').textContent = zh ? `第 ${index+1} 件，共 ${items.length} 件` : `${index+1} of ${items.length}`;
    link('[data-full]').href = href(slug === 'all' ? `/chronicle/#e${event.id}` : `/threads/${slug}/#t-e${event.id}`);
    refreshTools();
    const chartUrl = href(`/data/?event=${event.id}&thread=${encodeURIComponent(slug)}${storyQuery}`);
    link('[data-compare]').href = chartUrl;
    link('[data-compare]').hidden = event.date.length < 10;
    const dataNav = document.querySelector<HTMLAnchorElement>('[data-nav=data]')!;
    dataNav.href = event.date.length < 10 ? href('/data/') : chartUrl;
    drawRuler();
  }

  function drawRuler() {
    const { items, event, index } = current;
    const w = slider.clientWidth;
    const start = items[0].day;
    const span = items[items.length - 1].day - start || 1;
    const x = (day: number) => 9 + (day - start) * (w - 18) / span;
    // 保持按日期定位。同日或相距太近的点仅留一点间隔，确保每件事都能选中。
    positions = items.map((e) => x(e.day));
    const step = Math.min(6, (w - 18) / items.length * .35);
    for (let i = 1; i < positions.length; i++) positions[i] = Math.max(positions[i], positions[i-1] + step);
    positions[positions.length-1] = Math.min(positions[positions.length-1], w - 9);
    for (let i = positions.length - 2; i >= 0; i--) positions[i] = Math.min(positions[i], positions[i+1] - step);

    const root = get<SVGSVGElement>('.ruler svg');
    root.setAttribute('viewBox', `0 0 ${w} 68`);
    root.replaceChildren(svg('line', { x1: 9, x2: w - 9, y1: 24, y2: 24, stroke: 'var(--rule)' }));
    root.append(svg('line', { x1: 9, x2: positions[index], y1: 24, y2: 24, stroke: 'var(--route-ink)', opacity: .55 }));
    items.forEach((item, i) => {
      if (index !== i) root.append(svg('circle', { cx: positions[i], cy: 24, r: item.core ? 3.6 : 2.3,
        fill: item.core ? 'var(--ink)' : 'var(--ink-3)', opacity: item.core ? 1 : .65, stroke: 'var(--paper)' }));
    });
    root.append(svg('line', { x1: positions[index], x2: positions[index], y1: 7, y2: 40, stroke: 'var(--route-ink)' }),
      svg('circle', { cx: positions[index], cy: 24, r: 6.5, fill: 'var(--route-ink)', stroke: 'var(--paper)', 'stroke-width': 2 }));
    let lastLabel = -50;
    const firstYear = Number(items[0].date.slice(0, 4));
    for (let year = firstYear; year <= Number(items[items.length-1].date.slice(0, 4)); year++) {
      const pos = Math.min(w-16, Math.max(16, x(dayOf(year + '-01-01'))));
      if (pos - lastLabel < 42) continue;
      const label = svg('text', { x: pos, y: 56, 'text-anchor': 'middle', 'font-size': 12,
        fill: event.date.startsWith(String(year)) ? 'var(--route-ink)' : 'var(--ink-3)' });
      label.textContent = String(year);
      root.append(label);
      lastLabel = pos;
    }
    slider.setAttribute('aria-valuemax', String(items.length));
    slider.setAttribute('aria-valuenow', String(index + 1));
    slider.setAttribute('aria-valuetext', event.date + ' · ' + event.title);
  }

  function render(next: Reading, initial = false) {
    const changed = initial || next.event.id !== current.event.id;
    const restoreLine = document.activeElement?.matches('.line-switch');
    current = next;
    tip.hidden = true;
    if (popup.open) popup.close();
    if (changed) showEvent(current);
    showThreads(current);
    if (restoreLine) get('.line-switch[aria-pressed=true]').focus({ preventScroll: true });
    get('[data-reading-status]').textContent = [current.event.title, current.title, current.previous?.title, current.next?.title].filter(Boolean).join(' · ');
    if (!initial && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      get('.loom g:last-child').animate([{ opacity: .45 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' });
      get('.neighbors').animate([{ opacity: .35, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 230, easing: 'ease-out' });
    }
  }

  function visit(id: number, slug = current.slug) {
    const next = pick(id, slug);
    const changed = next.event.id !== current.event.id;
    if (!changed && next.slug === current.slug) return;
    history.pushState({ explore: true }, '', urlFor(next.event.id, next.slug));
    render(next);
    // 确认翻页才调整视口。换线、预览和浏览器后退均保留原有阅读位置。
    if (changed) {
      const bounds = get('h1').getBoundingClientRect();
      const top = document.querySelector('.nav')!.getBoundingClientRect().bottom;
      if (bounds.top < top || bounds.bottom > innerHeight) page.scrollIntoView({ block: 'start' });
    }
  }
  window.addEventListener('popstate', () => {
    const next = fromAddress();
    if (next) render(next);
    else location.reload();
  });
  const back = link('[data-return]');
  if (story) {
    back.href = story.url;
    back.title = story.question;
    const label = zh ? '返回故事' : 'Back to story';
    get('[data-return] span').textContent = label;
    back.setAttribute('aria-label', label + ' · ' + story.question);
  }
  back.addEventListener('click', (ev) => {
    if (story || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
    if (history.state?.explore || (document.referrer.startsWith(location.origin + '/') && history.length > 1)) {
      ev.preventDefault();
      history.back();
    }
  });
  for (const button of buttons) button.addEventListener('click', () => togglePanel(button));
  const shuffle = get('[data-shuffle]');
  shuffle.hidden = false;
  shuffle.addEventListener('click', () => {
    const options = archive.events.filter((e) => e.id !== current.event.id && e.core && e.threads.length > 1);
    if (options.length) visit(options[Math.floor(Math.random() * options.length)].id);
  });
  // 线束和它的文字标签互相指认，只有确认点击才会切换阅读线索与相邻事件。
  const journey = get('.journey');
  const lineAt = (target: EventTarget | null) =>
    target instanceof Element ? target.closest<HTMLElement>('[data-line]')?.dataset.line : undefined;
  const previewLine = (target: EventTarget | null) => {
    const slug = lineAt(target);
    journey.querySelectorAll<HTMLElement>('[data-line]').forEach((node) =>
      node.toggleAttribute('data-lit', node.dataset.line === slug));
  };
  journey.addEventListener('pointerover', (ev) => {
    if (ev.pointerType === 'mouse' && lineAt(ev.target) !== lineAt(ev.relatedTarget)) previewLine(ev.target);
  });
  journey.addEventListener('pointerleave', () => previewLine(null));
  journey.addEventListener('focusin', (ev) => {
    if ((ev.target as Element).matches(':focus-visible')) previewLine(ev.target);
  });
  journey.addEventListener('focusout', () => previewLine(null));
  page.addEventListener('click', (ev) => {
    if (ev.metaKey || ev.altKey || ev.ctrlKey || ev.shiftKey) return;
    const target = (ev.target as Element).closest<HTMLElement>('[data-line], [data-event]');
    if (!target) return;
    ev.preventDefault();
    if (target.dataset.line) {
      visit(current.event.id, target.dataset.line);
      if (ev.detail === 0) get('.line-switch[aria-pressed=true]').focus({ preventScroll: true });
    } else {
      visit(Number(target.dataset.event));
      if (ev.detail === 0) get('h1').focus({ preventScroll: true });
    }
  });

  function openDay() {
    get('#day-title').textContent = dotDate(current.event.date);
    get('.same-day p').hidden = current.sameDay.length === 1;
    link('[data-day-archive]').href = href('/chronicle/?q=' + current.event.date);
    get('.same-day ul').replaceChildren(...current.sameDay.map((entry) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = urlFor(entry.id, current.slug);
      a.textContent = entry.title;
      if (entry.id === current.event.id) a.setAttribute('aria-current', 'true');
      a.dataset.event = String(entry.id);
      const source = document.createElement('a');
      source.href = entry.sources[0];
      source.target = '_blank';
      source.rel = 'noopener';
      source.dataset.original = '';
      source.title = source.href;
      source.setAttribute('aria-label', (zh ? '原文' : 'Source') + ' · ' + entry.title);
      source.append(zh ? '原文' : 'Source', get('.evidence [data-original] svg:last-child').cloneNode(true));
      li.append(a, source);
      return li;
    }));
    popup.showModal();
  }
  get('.when').addEventListener('click', openDay);
  get('.same').addEventListener('click', openDay);
  popup.addEventListener('click', (ev) => {
    if (ev.target === popup || (ev.target as Element).closest('[data-event]')) popup.close();
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.altKey || document.querySelector('dialog[open]')) return;
    if ((ev.target as HTMLElement).closest('input, select, textarea, [contenteditable]')) return;
    if (ev.key === 'Escape') return togglePanel();
    const { items, next, previous } = current;
    let entry = ev.key === 'ArrowLeft' ? previous : ev.key === 'ArrowRight' ? next : null;
    if (ev.target === slider && ev.key === 'Home') entry = items[0];
    if (ev.target === slider && ev.key === 'End') entry = items[items.length - 1];
    if (entry) {
      ev.preventDefault();
      visit(entry.id);
    }
  });

  const tip = get('.ruler output');
  function nearest(ev: PointerEvent) {
    const x = ev.clientX - slider.getBoundingClientRect().left;
    return positions.reduce((best, pos, i) => Math.abs(pos - x) < Math.abs(positions[best] - x) ? i : best, 0);
  }
  function preview(ev: PointerEvent) {
    const i = nearest(ev);
    const entry = current.items[i];
    slider.style.setProperty('--preview-x', positions[i] + 'px');
    tip.textContent = dotDate(entry.date) + ' · ' + entry.title;
    tip.hidden = false;
    tip.style.left = Math.max(0, Math.min(slider.clientWidth - tip.offsetWidth, positions[i] - tip.offsetWidth/2)) + 'px';
  }
  slider.addEventListener('pointerdown', (ev) => {
    if (!ev.isPrimary || ev.button !== 0) return;
    slider.setPointerCapture(ev.pointerId);
    preview(ev);
  });
  slider.addEventListener('pointermove', (ev) => { if (ev.isPrimary) preview(ev); });
  slider.addEventListener('lostpointercapture', () => tip.hidden = true);
  slider.addEventListener('pointercancel', () => tip.hidden = true);
  slider.addEventListener('pointerleave', () => tip.hidden = true);
  // 换事件会改变标题高度。阻止触屏在松手后对新移到指尖下的链接再发一次 click。
  slider.addEventListener('touchend', (ev) => ev.preventDefault(), { passive: false });
  slider.addEventListener('pointerup', (ev) => {
    tip.hidden = true;
    if (ev.isPrimary && ev.button === 0 && slider.hasPointerCapture(ev.pointerId)) visit(current.items[nearest(ev)].id);
  });
  document.querySelector('[data-explore-fallback]')?.replaceWith(page);
  page.dataset.ready = '';
  render(current, true);
  new ResizeObserver(drawRuler).observe(slider);
}
