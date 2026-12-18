// 目录承担两种阅读方式。宽屏始终可见四章，手机用一行切图，展开时共用同一份索引。
export function initYearbook() {
  const nav = document.querySelector<HTMLElement>('.dt-nav')!;
  const header = document.querySelector<HTMLElement>('.nav')!;
  const toc = nav.querySelector<HTMLElement>('.dt-toc')!;
  const picker = nav.querySelector<HTMLButtonElement>('.dt-picker')!;
  const prev = nav.querySelector<HTMLButtonElement>('[data-move="-1"]')!;
  const next = nav.querySelector<HTMLButtonElement>('[data-move="1"]')!;
  const chapters = [...toc.querySelectorAll('a')];
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('[data-preview]')];
  const charts = links.map(a => document.getElementById(a.dataset.preview!)!);
  const files = document.getElementById('open-data')!;
  const mobile = matchMedia('(max-width: 970px)');
  const lang = document.querySelector<HTMLAnchorElement>('[data-lang-switch]')!;
  let active = -1;
  let frame = 0;
  nav.dataset.ready = '';
  function show(open: boolean) {
    picker.setAttribute('aria-expanded', String(open));
    nav.toggleAttribute('data-open', open);
    if (open) {
      const list = nav.querySelector<HTMLElement>('.dt-index')!;
      // 首屏或横屏打开时，留出足够的可滚动空间，让目录底部也能点到。
      if (list.getBoundingClientRect().bottom > innerHeight) {
        window.scrollBy({ top: nav.getBoundingClientRect().top - parseFloat(getComputedStyle(nav).top), behavior: 'instant' });
      }
      const link = links[active] ?? links[0];
      list.scrollTop = link.offsetTop - 48;
    }
  }
  function syncIndex() {
    frame = 0;
    const threshold = Math.max(header.getBoundingClientRect().bottom + toc.offsetHeight + 10, innerHeight * .25);
    let current = 0;
    for (let i = 1; i < charts.length; i++) {
      if (charts[i].getBoundingClientRect().top > threshold) break;
      current = i;
    }
    const atFiles = files.getBoundingClientRect().top <= threshold;
    const beforeCharts = charts[0].getBoundingClientRect().top > threshold;
    lang.dataset.readingAnchor = atFiles ? '#open-data' : beforeCharts ? '' : links[current].hash;
    if (current === active && atFiles === nav.hasAttribute('data-files')) return;
    nav.toggleAttribute('data-files', atFiles);
    links[active]?.removeAttribute('aria-current');
    if (!atFiles) links[current].setAttribute('aria-current', 'location');
    const group = links[current].parentElement!;
    chapters.forEach(a => {
      if (!atFiles && a.hash === group.querySelector('a')!.hash) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
    picker.querySelector('.dt-pos')!.textContent = atFiles ? 'CSV' : String(current + 1).padStart(2, '0') + ' / ' + charts.length;
    picker.querySelector('b')!.textContent = atFiles ? files.querySelector('h2')!.textContent : links[current].dataset.label!;
    prev.disabled = current === 0;
    next.disabled = current === charts.length - 1;
    active = current;
  }
  const schedule = () => { if (!frame) frame = requestAnimationFrame(syncIndex); };
  document.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  document.addEventListener('toggle', schedule, true);
  window.addEventListener('pageshow', schedule);
  mobile.addEventListener('change', () => show(false));
  picker.addEventListener('click', () => show(!nav.hasAttribute('data-open')));
  // 目录下方的遮罩属于导航本身。点按只收起目录，不能点到下面的图表。
  nav.addEventListener('click', event => {
    if (event.target === nav) show(false);
  });
  nav.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.hasAttribute('data-open')) {
      show(false);
      picker.focus({ preventScroll: true });
    }
  });
  const dismiss = (e: Event) => {
    if (nav.hasAttribute('data-open') && !nav.contains(e.target as Node)) show(false);
  };
  document.addEventListener('pointerdown', dismiss);
  document.addEventListener('focusin', dismiss);
  for (const button of [prev, next]) button.addEventListener('click', () => {
    const i = nav.hasAttribute('data-files') ? charts.length - 1 : active + Number(button.dataset.move);
    links[i]?.click();
  });
  // 换图时去掉上一张图独有的行号。其他图的指标、故事来路和显式月份都保留。
  document.querySelectorAll<HTMLAnchorElement>('.dt-nav a, .dt-file-row a:not([download]), [data-finding]').forEach(a => {
    a.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      show(false);
      const target = document.getElementById(a.hash.slice(1));
      if (!target) return;
      const url = new URL(location.href);
      if (url.hash !== a.hash || a.hasAttribute('data-finding')) {
        url.searchParams.delete('point');
        url.searchParams.delete('measure');
      }
      url.hash = a.hash;
      new URL(a.href).searchParams.forEach((value, key) => url.searchParams.set(key, value));
      if (a.hasAttribute('data-finding')) {
        if (a.hash === '#computer') url.searchParams.delete('compare');
        if (a.hash === '#usage') {
          url.searchParams.delete('topic');
          target.querySelector<HTMLDetailsElement>('.usage-rank')!.open = true;
        }
      }
      event.preventDefault();
      if (url.href !== location.href) {
        history.pushState(null, '', url);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }
      target.scrollIntoView({ block: 'start' });
      target.focus({ preventScroll: true });
      schedule();
    });
  });
  const openIndex = () => {
    if (location.hash === '#chart-index' && mobile.matches) show(true);
  };
  window.addEventListener('hashchange', openIndex);
  syncIndex();
  openIndex();
}
