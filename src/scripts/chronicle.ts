// 大事记页：筛选与搜索、左侧标尺（滚动同步 + 拖动跳转）、锚点高亮。
import { isoOfDay } from '../lib/dates';

export function initChronicle() {
  const rows = [...document.querySelectorAll<HTMLElement>('.ev[data-id]')];
  const months = [...document.querySelectorAll<HTMLElement>('.mo')];
  const years = [...document.querySelectorAll<HTMLElement>('.st')];
  const chips = [...document.querySelectorAll<HTMLButtonElement>('[data-f]')];
  const q = document.querySelector<HTMLInputElement>('[data-f-q]')!;
  const countEl = document.querySelector<HTMLElement>('[data-f-count]')!;
  const empty = document.querySelector<HTMLElement>('[data-f-empty]')!;
  const filters = document.querySelector<HTMLElement>('[data-filters]')!;
  const track = document.querySelector<HTMLElement>('[data-rail]');
  const cursor = document.querySelector<HTMLElement>('[data-rail-cursor]');
  const cursorLabel = document.querySelector<HTMLElement>('[data-rail-label]');
  const pill = document.querySelector<HTMLElement>('[data-pos-pill]');
  const ticks = new Map([...document.querySelectorAll<HTMLElement>('.rail-tick')].map((t) => [t.dataset.id!, t]));
  const railYears = [...document.querySelectorAll<HTMLElement>('.rail-year')];
  const total = Number(document.querySelector('[data-today-count]')?.textContent) || 1;
  const lastDay = Math.max(...rows.map((r) => Number(r.dataset.day)));
  const maxDay = Math.max(total, lastDay);

  // ---------- 筛选 ----------
  const params = new URLSearchParams(location.search);
  const state = {
    core: params.get('core') === '1',
    cat: params.get('cat'),
    q: params.get('q') ?? '',
  };
  q.value = state.q;

  let visible: HTMLElement[] = rows;

  function apply(push = true) {
    const needle = state.q.trim().toLowerCase();
    visible = [];
    for (const r of rows) {
      const ok =
        (!state.core || r.dataset.core === '1') &&
        (!state.cat || r.dataset.cat === state.cat) &&
        (!needle || (r.dataset.text ?? '').includes(needle));
      r.hidden = !ok;
      ticks.get(r.dataset.id!)?.classList.toggle('is-out', !ok);
      if (ok) visible.push(r);
    }
    for (const m of months) m.hidden = !m.querySelector('.ev:not([hidden])');
    for (const s of years) s.hidden = !s.querySelector('.ev:not([hidden])');
    empty.hidden = visible.length > 0;
    const filtered = state.core || state.cat || needle;
    countEl.textContent = filtered ? `显示 ${visible.length} / ${rows.length} 件` : `共 ${rows.length} 件`;
    for (const c of chips) {
      const f = c.dataset.f;
      const on = f === 'all' ? !filtered : f === 'core' ? state.core : state.cat === c.dataset.cat;
      c.setAttribute('aria-pressed', String(on));
    }
    if (push) {
      const p = new URLSearchParams();
      if (state.core) p.set('core', '1');
      if (state.cat) p.set('cat', state.cat);
      if (needle) p.set('q', state.q.trim());
      const qs = p.toString();
      history.replaceState(null, '', `${location.pathname}${qs ? '?' + qs : ''}${location.hash}`);
    }
    measure();
    onScroll();
  }

  for (const c of chips) {
    c.addEventListener('click', () => {
      const f = c.dataset.f;
      if (f === 'all') {
        state.core = false;
        state.cat = null;
        state.q = '';
        q.value = '';
      } else if (f === 'core') state.core = !state.core;
      else state.cat = state.cat === c.dataset.cat ? null : c.dataset.cat!;
      apply();
      if (filters.getBoundingClientRect().top <= navH() + 1) scrollToRow(visible[0], 'auto');
    });
  }
  let qTimer = 0;
  q.addEventListener('input', () => {
    clearTimeout(qTimer);
    qTimer = window.setTimeout(() => {
      state.q = q.value;
      apply();
    }, 120);
  });
  q.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      q.value = '';
      state.q = '';
      apply();
      q.blur();
    }
  });
  document.querySelector('[data-f-reset]')?.addEventListener('click', () => {
    state.core = false;
    state.cat = null;
    state.q = '';
    q.value = '';
    apply();
  });
  document.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement;
    if (e.key === '/' && !/input|textarea/i.test(t.tagName)) {
      e.preventDefault();
      q.focus();
    }
  });

  // ---------- 位置：滚动同步标尺 ----------
  const navH = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 60;
  let tops: number[] = [];
  /** 文档里的纵向位置，不受入场动画的 transform 影响 */
  const docTop = (el: HTMLElement) => {
    let y = 0;
    for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
    return y;
  };
  function measure() {
    tops = visible.map((r) => docTop(r));
  }
  /** 定位线：筛选栏下沿再往下一点，越过它的那一行算“当前” */
  const posLine = () => scrollY + navH() + filters.offsetHeight + 24;
  function currentIndex(line: number) {
    let lo = 0;
    let hi = tops.length - 1;
    let ans = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (tops[mid] <= line) {
        ans = mid;
        lo = mid + 1;
      } else hi = mid - 1;
    }
    return ans;
  }
  /** 年份标题进入视口上部约三分之一，就算进入了这一年（锚点跳转后标题落在筛选栏下方，也能认出来） */
  function currentYear(line: number) {
    const spy = Math.max(line - scrollY, innerHeight * 0.35);
    let cur: HTMLElement | undefined;
    for (const y of years) if (!y.hidden && y.getBoundingClientRect().top <= spy) cur = y;
    return cur;
  }

  let pillTimer = 0;
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      if (!visible.length) return;
      const line = posLine();
      const row = visible[currentIndex(line)];
      const year = currentYear(line) ?? row.closest<HTMLElement>('.st') ?? undefined;
      // 年份标题已越过定位线、这一年的第一条还没到：位置记在这一年的第一天
      const day = year && !year.contains(row) ? Number(year.dataset.start) : Number(row.dataset.day);
      const label = `${isoOfDay(day).replaceAll('-', '.').slice(0, 7)} · 第 ${day} 天`;
      if (cursor && cursorLabel) {
        cursor.style.top = `${(day / maxDay) * 100}%`;
        cursorLabel.textContent = label;
      }
      railYears.forEach((s) => s.classList.toggle('is-current', s.dataset.year === year?.dataset.year));
      if (pill && scrollY > 300) {
        pill.textContent = label;
        pill.classList.add('on');
        clearTimeout(pillTimer);
        pillTimer = window.setTimeout(() => pill.classList.remove('on'), 1100);
      }
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => {
    measure();
    onScroll();
  });
  document.fonts?.ready.then(() => {
    measure();
    onScroll();
  });

  function scrollToRow(row: HTMLElement | undefined, behavior: ScrollBehavior = 'smooth') {
    if (!row) return;
    const top = docTop(row) - navH() - filters.offsetHeight - 16;
    scrollTo({ top, behavior });
  }

  // ---------- 标尺：点击或拖动跳到那一天 ----------
  if (track) {
    const seek = (e: PointerEvent, behavior: ScrollBehavior) => {
      const r = track.getBoundingClientRect();
      const day = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) * maxDay;
      let best = visible[0];
      for (const row of visible) {
        if (Number(row.dataset.day) <= day + 0.5) best = row;
        else break;
      }
      scrollToRow(best, behavior);
    };
    track.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('.rail-year')) return;
      track.setPointerCapture(e.pointerId);
      seek(e, 'auto');
    });
    track.addEventListener('pointermove', (e) => {
      if (track.hasPointerCapture(e.pointerId)) seek(e, 'auto');
    });
  }

  // ---------- 锚点：#e123 ----------
  function highlightHash() {
    const m = location.hash.match(/^#e(\d+)$/);
    if (!m) return;
    const row = document.getElementById(`e${m[1]}`);
    if (!row) return;
    if (row.hidden) {
      state.core = false;
      state.cat = null;
      state.q = '';
      q.value = '';
      apply();
    }
    requestAnimationFrame(() => {
      scrollToRow(row, 'auto');
      row.classList.remove('is-target');
      void row.offsetWidth;
      row.classList.add('is-target');
    });
  }
  addEventListener('hashchange', highlightHash);

  apply(false);
  highlightHash();
}
