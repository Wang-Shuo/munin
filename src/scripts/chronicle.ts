// 大事记页：筛选与搜索、左侧标尺（滚动同步 + 拖动跳转）、锚点高亮。
import { isoOfDay } from '../lib/dates';
import { dayName, docLang } from '../i18n';

export function initChronicle() {
  const lang = docLang();
  const rows = [...document.querySelectorAll<HTMLElement>('.ev[data-id]')];
  const months = [...document.querySelectorAll<HTMLElement>('.mo')];
  const years = [...document.querySelectorAll<HTMLElement>('.st')];
  const chips = [...document.querySelectorAll<HTMLButtonElement>('[data-f]')];
  const q = document.querySelector<HTMLInputElement>('[data-f-q]')!;
  const countEl = document.querySelector<HTMLElement>('[data-f-count]')!;
  const empty = document.querySelector<HTMLElement>('[data-f-empty]')!;
  const emptyMsg = empty.querySelector<HTMLElement>('[data-f-empty-msg]');
  const emptyActs = empty.querySelector<HTMLElement>('[data-f-empty-acts]');
  const jump = document.querySelector<HTMLSelectElement>('[data-f-jump]');
  const railBox = document.querySelector<HTMLElement>('[data-rail-box]');
  const filters = document.querySelector<HTMLElement>('[data-filters]')!;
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

  // ---------- 筛选 ----------
  const params = new URLSearchParams(location.search);
  const state = {
    core: params.get('core') === '1',
    cat: params.get('cat'),
    q: params.get('q') ?? '',
  };
  q.value = state.q;

  let visible: HTMLElement[] = rows;
  // 和 EventRow 生成搜索文本时同一个规则：小写，去掉空格、连字符、点等
  const norm = (s: string) => s.toLowerCase().replace(/[\s\-._·・/—–]+/g, '');
  const catLabel = (cat: string) => chips.find((c) => c.dataset.cat === cat)?.title || cat;
  const zh = lang !== 'en';

  function apply(push = true) {
    const needle = norm(state.q.trim());
    const hasCore = (r: HTMLElement) => r.dataset.core === '1';
    const hasText = (r: HTMLElement) => !needle || (r.dataset.text ?? '').includes(needle);
    visible = [];
    for (const r of rows) {
      const ok = (!state.core || hasCore(r)) && (!state.cat || r.dataset.cat === state.cat) && hasText(r);
      r.hidden = !ok;
      ticks.get(r.dataset.id!)?.classList.toggle('is-out', !ok);
      if (ok) visible.push(r);
    }
    // 每个筛选按钮上的数字按“加上它以后”有几件来算；凑在一起一件都没有的变淡
    for (const c of chips) {
      const f = c.dataset.f;
      const n =
        f === 'all'
          ? rows.filter(hasText).length
          : f === 'core'
            ? rows.filter((r) => hasCore(r) && (!state.cat || r.dataset.cat === state.cat) && hasText(r)).length
            : rows.filter((r) => r.dataset.cat === c.dataset.cat && (!state.core || hasCore(r)) && hasText(r)).length;
      const nEl = c.querySelector('.n');
      if (nEl) nEl.textContent = String(n);
      c.classList.toggle('is-zero', n === 0);
    }
    for (const m of months) m.hidden = !m.querySelector('.ev:not([hidden])');
    for (const s of years) s.hidden = !s.querySelector('.ev:not([hidden])');
    empty.hidden = visible.length > 0;
    if (!visible.length) renderEmpty();
    const filtered = state.core || state.cat || needle;
    countEl.textContent =
      lang === 'en'
        ? filtered
          ? `Showing ${visible.length} of ${rows.length}`
          : `${rows.length} events`
        : filtered
          ? `显示 ${visible.length} / ${rows.length} 件`
          : `共 ${rows.length} 件`;
    for (const c of chips) {
      const f = c.dataset.f;
      // “全部”指不限类别、不限里程碑；搜索词另算，按“全部”不会清掉它
      const on = f === 'all' ? !state.core && !state.cat : f === 'core' ? state.core : state.cat === c.dataset.cat;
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
      } else if (f === 'core') state.core = !state.core;
      else state.cat = state.cat === c.dataset.cat ? null : c.dataset.cat!;
      apply();
      if (filters.getBoundingClientRect().top <= navH() + 1) {
        if (visible.length) scrollToRow(visible[0], 'auto');
        else scrollToFilters();
      }
    });
  }

  // 没有结果：说清是哪几个条件凑在一起，每个条件一个“去掉”的按钮；并把这句话挪进视野（不然页面塌下去，只看得到页脚）
  function renderEmpty() {
    if (!emptyMsg || !emptyActs) return;
    const parts: { label: string; drop: () => void }[] = [];
    if (state.core) parts.push({ label: zh ? '里程碑' : 'milestones', drop: () => (state.core = false) });
    if (state.cat) parts.push({ label: catLabel(state.cat), drop: () => (state.cat = null) });
    if (state.q.trim())
      parts.push({
        label: zh ? `搜索“${state.q.trim()}”` : `search “${state.q.trim()}”`,
        drop: () => {
          state.q = '';
          q.value = '';
        },
      });
    const names = parts.map((p) => p.label).join(' + ');
    // 只有一个条件时不说“同时”：比如“没有符合搜索“xyz”的事。”
    emptyMsg.textContent =
      parts.length > 1
        ? zh
          ? `${names}：没有同时符合这些条件的事。`
          : `No events match ${names} together.`
        : zh
          ? `没有符合${names}的事。`
          : `No events match ${names}.`;
    emptyActs.replaceChildren(
      ...(parts.length > 1 ? parts : []).map((p) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip';
        b.textContent = zh ? `去掉${p.label}` : `Drop ${p.label}`;
        b.addEventListener('click', () => {
          p.drop();
          apply();
          scrollToFilters();
        });
        return b;
      }),
    );
  }
  function scrollToFilters() {
    const top = docTop(filters) - navH();
    if (scrollY > top) scrollTo({ top, behavior: 'auto' });
  }
  let qTimer = 0;
  q.addEventListener('input', () => {
    clearTimeout(qTimer);
    qTimer = window.setTimeout(() => {
      state.q = q.value;
      apply();
      if (!visible.length) scrollToFilters();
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
      if (pill && scrollY > 300 && footTop > innerHeight) {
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

  // 筛选栏的实际高度（会折成两三行）：标尺和吸顶的月份都从它下沿开始
  const setFiltersH = () => document.documentElement.style.setProperty('--filters-h', `${filters.offsetHeight}px`);
  setFiltersH();
  if ('ResizeObserver' in window) new ResizeObserver(setFiltersH).observe(filters);

  // 标尺什么时候让开：筛选栏还没吸顶时（刊头和第一页扉页在屏幕上）、扉页经过屏幕中间时、页脚进入视野时
  if (railBox) {
    const openerEls = [...document.querySelectorAll<HTMLElement>('[data-opener]')];
    let footerIn = false;
    const syncRail = () => {
      const below = navH() + filters.offsetHeight;
      const stuck = filters.getBoundingClientRect().top <= navH() + 1;
      // 扉页一出现在筛选栏下沿以下就让开（不等它到屏幕中间）：标尺是整条竖的，扉页任何一段进来都会被它压住。
      // 下沿按筛选栏的实际高度算，折成两三行时也对
      const opener = openerEls.some((o) => {
        if (o.closest('[hidden]')) return false;
        const r = o.getBoundingClientRect();
        return r.bottom > below && r.top < innerHeight;
      });
      railBox.classList.toggle('is-away', !stuck || opener || footerIn);
    };
    if ('IntersectionObserver' in window) {
      const foot = document.querySelector('footer');
      if (foot)
        new IntersectionObserver((entries) => {
          footerIn = entries.some((en) => en.isIntersecting);
          syncRail();
        }).observe(foot);
    }
    addEventListener('scroll', syncRail, { passive: true });
    syncRail();
  }

  // 扉页上的循环视频：右下角的按钮暂停 / 播放
  document.querySelectorAll<HTMLButtonElement>('[data-vid-toggle]').forEach((b) => {
    const v = b.parentElement?.querySelector('video');
    if (!v) return;
    const sync = () => {
      b.classList.toggle('is-paused', v.paused);
      b.setAttribute('aria-label', (v.paused ? b.dataset.labelPlay : b.dataset.labelPause) ?? '');
    };
    b.addEventListener('click', () => {
      if (v.paused) v.play().catch(() => {});
      else v.pause();
    });
    v.addEventListener('play', sync);
    v.addEventListener('pause', sync);
    sync();
  });

  // 窄屏的跳转选单：跳到某一卷的扉页，或最新一件
  jump?.addEventListener('change', () => {
    const v = jump.value;
    jump.value = '';
    if (!v) return;
    if (v === 'latest') return scrollToRow(visible[visible.length - 1], 'auto');
    const sec = document.getElementById(v);
    if (sec && !sec.hidden) scrollTo({ top: docTop(sec) - navH() - filters.offsetHeight, behavior: 'auto' });
    else {
      // 这一卷被筛选掉了：跳到它之后最近的一件
      const start = Number(sec?.dataset.start ?? 0);
      scrollToRow(visible.find((r) => Number(r.dataset.day) >= start) ?? visible[visible.length - 1], 'auto');
    }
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
