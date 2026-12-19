import { docLang, localePath } from '../i18n';
import { dotDate } from '../lib/dates';

type Position = { story: string; part: string };
type Progress = {
  paused?: boolean;
  position?: Position;
  editions?: string[];
  follows?: Record<string, number[]>;
};
interface Catalog {
  editions: string[];
  threads: { slug: string; title: string; ids: number[] }[];
  stories: { slug: string; title: string; path: string; parts: Record<string, string> }[];
}
type Entry = { id: number; date: string; title: string };

const key = 'munin.reading.v1';

// Never store URLs, search terms, timestamps, a list of visited pages or translated text.
// Keep the identifiers of the last acknowledged edition, not the last page load. This
// catches same-day updates and backfilled events without depending on the reader's clock.
function read(): Progress | null {
  let raw: string | null;
  try { raw = localStorage.getItem(key); } catch { return null; }
  if (!raw) return {};
  try {
    const data: Progress = JSON.parse(raw);
    const state: Progress = {};
    if (data.paused === true) state.paused = true;
    if (typeof data.position?.story === 'string' && typeof data.position.part === 'string') state.position = data.position;
    if (Array.isArray(data.editions) && data.editions.every(id => typeof id === 'string')) state.editions = data.editions;
    if (data.follows && typeof data.follows === 'object') {
      state.follows = Object.fromEntries(Object.entries(data.follows).filter(([slug, ids]) =>
        /^[a-z0-9-]+$/.test(slug) && Array.isArray(ids) && ids.every(Number.isSafeInteger)));
    }
    return state;
  } catch { return {}; }
}

export function initReadingHistory() {
  const panel = document.querySelector<HTMLElement>('[data-reading]');
  if (!panel) return;
  const lang = docLang();
  const tx = (zh: string, en: string) => lang === 'zh' ? zh : en;
  const href = (path: string) => localePath(lang, path);
  const catalog: Catalog = JSON.parse(panel.dataset.catalog!);
  const placement = panel.dataset.reading;
  const management = placement === 'about';
  const find = <T extends HTMLElement = HTMLElement>(sel: string) => panel.querySelector<T>(sel);
  const feedback = find('[data-feedback]')!;
  const bookmark = find<HTMLAnchorElement>('[data-resume]');
  const editions = find<HTMLDetailsElement>('[data-editions]');
  const following = find<HTMLDetailsElement>('[data-following]');
  const filter = find<HTMLSelectElement>('[data-filter]');
  const list = find('[data-event-list]');
  const pause = find('[data-pause]');
  const clear = find('[data-clear]');
  const confirm = find('[data-confirm]');
  const controls = [...document.querySelectorAll<HTMLButtonElement>('button[data-follow]')];
  const article = document.querySelector<HTMLElement>('article[data-story]');
  const current = article?.dataset.story;
  const story = catalog.stories.find(s => s.slug === current);
  let state = read();
  let unread = new Map<string, number[]>();
  let events: Entry[] | undefined;

  function unavailable() {
    state = null;
    panel!.hidden = !management && !controls.length;
    for (const button of controls) button.hidden = true;
    find('.reading-bar')!.hidden = true;
    const actions = find('.preference-actions');
    if (actions) actions.hidden = true;
    if (confirm) confirm.hidden = true;
    feedback.textContent = tx('此浏览器无法保存阅读记录。你仍可正常阅读和查阅所有线索。', 'This browser cannot save reading records. You can still read every story and thread.');
  }

  // Always mutate a fresh copy. A background tab must not silently undo a pause or a clear.
  function save(change: (data: Progress) => void, allowPaused = false, erase = false) {
    if (!state) return false;
    const next = read();
    if (!next) { unavailable(); return false; }
    if (next.paused && !allowPaused) return false;
    if (!erase) next.editions ??= catalog.editions;
    change(next);
    try {
      if (erase && !next.paused) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(next));
    } catch { unavailable(); return false; }
    state = next;
    return true;
  }

  function newIds(slug = '') {
    return new Set(slug ? unread.get(slug) : [...unread.values()].flat());
  }

  function renderEvents() {
    if (!list || !filter || !events) return;
    const ids = newIds(filter.value);
    const rows = events.filter(e => ids.has(e.id)).reverse();
    const complete = rows.length === ids.size;
    find('[data-read-additions]')!.hidden = !complete || !ids.size;
    list.replaceChildren();
    for (const e of rows) {
      const li = document.createElement('li');
      const link = document.createElement('a');
      link.href = href('/chronicle/#e' + e.id);
      const date = document.createElement('time');
      date.dateTime = e.date;
      date.textContent = dotDate(e.date);
      link.append(date, e.title);
      li.append(link);
      list.append(li);
    }
    if (!complete) list.append(tx('部分事件暂未载入，请刷新后再试。', 'Some events could not be loaded. Refresh to try again.'));
  }

  // This is the same public file for every reader. No follow list or progress leaves the browser.
  async function loadEvents() {
    if (!following?.open || !list || !newIds().size) return;
    if (events) { renderEvents(); return; }
    if (list.hasAttribute('aria-busy')) return;
    list.setAttribute('aria-busy', 'true');
    list.textContent = tx('正在读取事件…', 'Loading events…');
    find('[data-read-additions]')!.hidden = true;
    try {
      const response = await fetch(href('/data/events.json'), { credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (!Array.isArray(data)) throw new Error();
      events = data;
      renderEvents();
    } catch {
      list.textContent = tx('暂时无法读取事件。可先打开上方线索，或收起后再试。', 'Events are unavailable. Open a thread above or close and reopen this list to retry.');
    } finally { list.removeAttribute('aria-busy'); }
  }

  function render() {
    if (!state) { unavailable(); return; }
    const paused = !!state.paused;
    panel!.hidden = paused && !management;
    const position = state.position;
    const last = catalog.stories.find(s => s.slug === position?.story);
    if (bookmark) {
      const valid = !!last && !!position && Object.hasOwn(last.parts, position.part)
        && (placement !== 'stories' || last.slug === current);
      bookmark.hidden = !valid;
      if (valid) {
        bookmark.href = last.path + '#' + position.part;
        bookmark.querySelector('b')!.textContent = last.title;
        bookmark.querySelector('[data-section]')!.textContent = last.parts[position.part];
      }
    }
    const newEditions = catalog.editions.filter(id => state!.editions && !state!.editions.includes(id));
    if (editions) {
      editions.hidden = !newEditions.length;
      editions.querySelector('summary span')!.textContent = tx(newEditions.length + ' 条编辑更新', newEditions.length + ' new update' + (newEditions.length === 1 ? '' : 's'));
      for (const item of editions.querySelectorAll<HTMLElement>('[data-edition]')) item.hidden = !newEditions.includes(item.dataset.edition!);
    }
    const follows = state.follows ?? {};
    const threads = catalog.threads.filter(th => Object.hasOwn(follows, th.slug));
    for (const control of controls) {
      control.hidden = paused;
      const th = catalog.threads.find(t => t.slug === control.dataset.follow);
      if (!th) continue;
      const on = Object.hasOwn(follows, th.slug);
      control.setAttribute('aria-pressed', String(on));
      control.textContent = on ? tx('✓ 已关注', '✓ Following') : placement === 'thread' ? tx('＋ 关注这条线索', '+ Follow this thread') : tx('＋ 关注', '+ Follow');
      control.setAttribute('aria-label', (on ? tx('取消关注', 'Unfollow') : tx('关注', 'Follow')) + ' · ' + th.title + tx('，仅本机', ', this browser only'));
    }
    if (following && filter) {
      following.hidden = !threads.length;
      unread = new Map(threads.map(th => {
        const seen = new Set(follows[th.slug]);
        return [th.slug, th.ids.filter(id => !seen.has(id))];
      }));
      const count = newIds().size;
      const n = threads.length;
      const summary = tx('已关注 ' + n + ' 条线索', 'Following ' + n + (n === 1 ? ' thread' : ' threads'));
      following.querySelector('summary span')!.textContent = summary + (count ? tx(' · 新收录 ' + count + ' 件', ' · ' + count + ' new') : '');
      const selected = filter.value;
      filter.replaceChildren(new Option(tx('全部关注', 'All followed threads'), ''));
      const links = find('[data-follow-links]')!;
      links.replaceChildren();
      for (const th of threads) {
        const a = document.createElement('a');
        a.href = href('/threads/' + th.slug + '/');
        a.textContent = th.title;
        links.append(a);
        if (unread.get(th.slug)?.length) filter.add(new Option(th.title, th.slug));
      }
      if (unread.get(selected)?.length) filter.value = selected;
      filter.parentElement!.hidden = filter.options.length <= 2;
      find('[data-additions]')!.hidden = count === 0;
      void loadEvents();
    }
    if (pause && clear) {
      pause.textContent = paused ? tx('恢复记录', 'Resume saving') : tx('暂停记录', 'Pause saving');
      clear.hidden = !state.position && !state.editions && !threads.length;
    }
    if (!management && placement !== 'thread') {
      panel!.hidden = paused || ![bookmark, editions, following].some(el => el && !el.hidden);
    }
  }

  // Only the initial visit sets a baseline. Refreshes, language changes and reading
  // another story never advance the list of acknowledged IDs.
  if (state && !state.paused && !state.editions && (placement === 'home' || article)) save(() => {});
  render();
  if (!state) return;
  for (const control of controls) {
    control.addEventListener('click', () => {
      const th = catalog.threads.find(t => t.slug === control.dataset.follow);
      if (!th || !save(data => {
        const follows = data.follows ??= {};
        if (Object.hasOwn(follows, th.slug)) delete follows[th.slug];
        else follows[th.slug] = th.ids;
      })) return;
      render();
    });
  }
  editions?.addEventListener('toggle', () => { if (editions.open && following) following.open = false; });
  following?.addEventListener('toggle', () => {
    if (following.open && editions) editions.open = false;
    void loadEvents();
  });
  filter?.addEventListener('change', renderEvents);

  function acknowledge(details: HTMLDetailsElement) {
    details.open = false;
    render();
    // Keep focus on a visible control after removing a batch.
    const target = panel!.hidden ? document.querySelector<HTMLElement>('.home-hero a, .home-hero button, .opening a, .ab-head a')
      : panel!.querySelector<HTMLElement>('details:not([hidden]) summary, [data-resume]:not([hidden]), .local, [data-pause]');
    target?.focus({ preventScroll: true });
  }
  find('[data-read-editions]')?.addEventListener('click', () => {
    if (save(data => { data.editions = [...new Set([...(data.editions ?? []), ...catalog.editions])]; }, true)) acknowledge(editions!);
  });
  find('[data-read-additions]')?.addEventListener('click', () => {
    const ids = newIds(filter!.value);
    if (save(data => {
      for (const th of catalog.threads) {
        const seen = data.follows?.[th.slug];
        if (seen) data.follows![th.slug] = [...new Set([...seen, ...th.ids.filter(id => ids.has(id))])];
      }
    }, true)) acknowledge(following!);
  });
  pause?.addEventListener('click', () => {
    if (!save(data => { data.paused = !data.paused; }, true)) return;
    confirm!.hidden = true;
    render();
    feedback.textContent = state?.paused
      ? tx('记录已暂停。已保存的内容会保留，首页不再显示。', 'Saving paused. Existing records are kept and hidden on the home page.')
      : tx('已恢复记录。', 'Saving resumed.');
  });
  clear?.addEventListener('click', () => { confirm!.hidden = false; find('[data-cancel]')?.focus(); });
  find('[data-cancel]')?.addEventListener('click', () => { confirm!.hidden = true; clear?.focus(); });
  find('[data-erase]')?.addEventListener('click', () => {
    if (!save(data => { delete data.position; delete data.editions; delete data.follows; }, true, true)) return;
    confirm!.hidden = true;
    render();
    pause?.focus();
    feedback.textContent = tx('已清除本机阅读记录和关注。', 'Local reading records and followed threads cleared.');
  });

  let timer = 0;
  function refresh() {
    // A pending scroll in this tab must not recreate a position cleared in another.
    clearTimeout(timer);
    state = read();
    render();
  }
  window.addEventListener('storage', event => { if (event.key === key || event.key === null) refresh(); });
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });

  if (!article || !story) return;
  const parts = Object.keys(story.parts).map(id => document.getElementById(id)).filter((el): el is HTMLElement => !!el);
  const block = (el: HTMLElement) => el.closest<HTMLElement>('.story-ending') ?? el;
  const partAt = (target: EventTarget | null) => parts.find(el => target instanceof Node && block(el).contains(target));
  // Keep the banner stable while reading. Opening the cover alone never overwrites a bookmark.
  function remember(part?: HTMLElement) {
    if (!part || !current || state?.paused || document.hidden) return;
    if (state?.position?.story === current && state.position.part === part.id) return;
    save(data => { data.position = { story: current, part: part.id }; });
  }
  function anchor() {
    const target = document.getElementById(location.hash.slice(1));
    remember(target?.id === 'moments-h' ? parts[0] : partAt(target));
  }
  anchor();
  window.addEventListener('hashchange', anchor);
  article.addEventListener('click', event => remember(partAt(event.target)));
  article.addEventListener('focusin', event => remember(partAt(event.target)));

  // The three moments may share a row. Prefer the last deliberately selected
  // column while it is in view, and let either touch or keyboard select another.
  window.addEventListener('scroll', () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (scrollY <= 0 || !state || state.paused) return;
      const line = innerHeight * 0.38;
      const visible = parts.filter(el => {
        const rect = block(el).getBoundingClientRect();
        return rect.top <= line && rect.bottom > line;
      });
      const previous = state.position;
      remember(visible.find(el => previous && previous.story === current && previous.part === el.id) ?? visible[0]);
    }, 380);
  }, { passive: true });
}
