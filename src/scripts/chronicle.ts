// 大事记页：筛选与搜索、左侧标尺（滚动同步 + 拖动跳转）、锚点高亮。
import { isoOfDay } from '../lib/dates';
import { dayName, docLang, localePath } from '../i18n';

export function initChronicle() {
  const lang = docLang();
  let rows = [...document.querySelectorAll<HTMLElement>('.ev[data-id]')];
  let months = [...document.querySelectorAll<HTMLElement>('.mo')];
  const years = [...document.querySelectorAll<HTMLElement>('.st')];
  const chips = [...document.querySelectorAll<HTMLButtonElement>('[data-f]')];
  const sortBtn = document.querySelector<HTMLButtonElement>('[data-f-sort]');
  const threadChip = document.querySelector<HTMLButtonElement>('[data-f-thread]');
  const q = document.querySelector<HTMLInputElement>('[data-f-q]')!;
  const qClear = document.querySelector<HTMLButtonElement>('[data-f-clear]');
  const countEl = document.querySelector<HTMLElement>('[data-f-count]')!;
  const empty = document.querySelector<HTMLElement>('[data-f-empty]')!;
  const emptyMsg = empty.querySelector<HTMLElement>('[data-f-empty-msg]');
  const emptyActs = empty.querySelector<HTMLElement>('[data-f-empty-acts]');
  const jump = document.querySelector<HTMLSelectElement>('[data-f-jump]');
  const railBox = document.querySelector<HTMLElement>('[data-rail-box]');
  const filters = document.querySelector<HTMLElement>('[data-filters]')!;
  const threadTitles = JSON.parse(filters.dataset.threadTitles || '{}') as Record<string, string>;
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

  // ---------- 筛选与排序 ----------
  const params = new URLSearchParams(location.search);
  const rawThread = params.get('thread');
  const state = {
    core: params.get('core') === '1',
    video: params.get('video') === '1',
    cat: params.get('cat'),
    thread: rawThread && threadTitles[rawThread] ? rawThread : null,
    q: params.get('q') ?? '',
    desc: params.get('sort') === 'desc',
  };
  q.value = state.q;

  let domDesc = false;
  function syncOrder() {
    if (state.desc === domDesc) return;
    years.reverse();
    for (const y of years) {
      empty.before(y);
      const mos = [...y.querySelectorAll<HTMLElement>(':scope > .mo')].reverse();
      y.append(...mos);
    }
    months = [...document.querySelectorAll<HTMLElement>('.mo')];
    for (const m of months) {
      const list = m.querySelector<HTMLElement>('.mo-list');
      if (list) list.append(...[...list.children].reverse());
    }
    rows = [...document.querySelectorAll<HTMLElement>('.ev[data-id]')];
    domDesc = state.desc;
  }

  let visible: HTMLElement[] = rows;
  // 和 search-index.json 生成索引时同一个规则：小写，去掉空格、连字符、点等；
  // 完整跨语种索引按需拉取，加载前先退回匹配当前行文本，保证首帧 HTML 不必携带 ~77KB 冗余属性
  const norm = (s: string) => s.toLowerCase().replace(/[\s\-._·・/—–]+/g, '');
  let searchIndex: Record<string, string> | null = null;
  let searchLoading: Promise<void> | null = null;
  const fallbackText = new WeakMap<HTMLElement, string>();
  const ensureSearchIndex = () => {
    if (searchIndex || searchLoading) return;
    searchLoading = fetch(localePath(lang, '/data/search-index.json'))
      .then((r) => (r.ok ? (r.json() as Promise<Record<string, string>>) : null))
      .then((data) => {
        if (data) {
          searchIndex = data;
          if (state.q.trim()) apply(false);
        }
      })
      .catch(() => {
        searchLoading = null;
      });
  };
  if (state.q.trim()) ensureSearchIndex();
  const textOf = (r: HTMLElement) => {
    const id = r.dataset.id ?? '';
    if (searchIndex && id in searchIndex) return searchIndex[id];
    let cached = fallbackText.get(r);
    if (cached === undefined) {
      cached = norm(r.textContent ?? '');
      fallbackText.set(r, cached);
    }
    return cached;
  };
  const catLabel = (cat: string) => chips.find((c) => c.dataset.cat === cat)?.title || cat;
  const zh = lang !== 'en';
  const hasThread = (r: HTMLElement, slug: string | null) => !slug || (r.dataset.threads ?? '').split(',').includes(slug);

  function apply(push = true) {
    syncOrder();
    const needle = norm(state.q.trim());
    const hasCore = (r: HTMLElement) => r.dataset.core === '1';
    const hasVideo = (r: HTMLElement) => r.dataset.video === '1';
    const hasText = (r: HTMLElement) => !needle || textOf(r).includes(needle);
    const inThread = (r: HTMLElement) => hasThread(r, state.thread);
    visible = [];
    for (const r of rows) {
      const ok =
        (!state.core || hasCore(r)) &&
        (!state.video || hasVideo(r)) &&
        (!state.cat || r.dataset.cat === state.cat) &&
        inThread(r) &&
        hasText(r);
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
            ? rows.filter((r) => hasCore(r) && (!state.video || hasVideo(r)) && (!state.cat || r.dataset.cat === state.cat) && inThread(r) && hasText(r)).length
            : f === 'video'
              ? rows.filter((r) => hasVideo(r) && (!state.core || hasCore(r)) && (!state.cat || r.dataset.cat === state.cat) && inThread(r) && hasText(r)).length
              : rows.filter((r) => r.dataset.cat === c.dataset.cat && (!state.core || hasCore(r)) && (!state.video || hasVideo(r)) && inThread(r) && hasText(r)).length;
      const nEl = c.querySelector('.n');
      if (nEl) nEl.textContent = String(n);
      c.classList.toggle('is-zero', n === 0);
    }
    if (threadChip) {
      threadChip.hidden = !state.thread;
      if (state.thread) {
        const title = threadTitles[state.thread] ?? state.thread;
        threadChip.textContent = zh ? `线索：${title} ×` : `Thread: ${title} ×`;
        threadChip.setAttribute('aria-label', zh ? `取消线索筛选：${title}` : `Remove thread filter: ${title}`);
      }
    }
    const filtered = Boolean(state.core || state.video || state.cat || state.thread || needle);
    for (const m of months) m.hidden = !m.querySelector('.ev:not([hidden])');
    // 未开任何筛选时保留刚开卷但尚无事件的空卷扉页，免得卷数、标尺和锚点落空
    for (const s of years) s.hidden = filtered ? !s.querySelector('.ev:not([hidden])') : false;
    for (const ry of railYears) {
      const sec = document.getElementById(`year-${ry.dataset.year}`);
      ry.classList.toggle('is-out', !!sec?.hidden);
    }
    empty.hidden = visible.length > 0;
    if (!visible.length) renderEmpty();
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
      // “全部”指不限类别、不限里程碑、不限附视频、不限线索；搜索词另算，按“全部”不会清掉它
      const on =
        f === 'all'
          ? !state.core && !state.video && !state.cat && !state.thread
          : f === 'core'
            ? state.core
            : f === 'video'
              ? state.video
              : state.cat === c.dataset.cat;
      c.setAttribute('aria-pressed', String(on));
    }
    sortBtn?.setAttribute('aria-pressed', String(state.desc));
    if (qClear) qClear.hidden = !q.value;
    if (push) {
      const p = new URLSearchParams();
      if (state.core) p.set('core', '1');
      if (state.video) p.set('video', '1');
      if (state.cat) p.set('cat', state.cat);
      if (state.thread) p.set('thread', state.thread);
      if (needle) p.set('q', state.q.trim());
      if (state.desc) p.set('sort', 'desc');
      const qs = p.toString();
      // 主动筛选把原来锚点对应的事件藏起来时，清掉旧 hash，免得刷新页面时又强行取消筛选跳回去
      let hash = location.hash;
      const hm = hash.match(/^#e(\d+)$/);
      if (hm && document.getElementById(`e${hm[1]}`)?.hidden) hash = '';
      history.replaceState(null, '', `${location.pathname}${qs ? '?' + qs : ''}${hash}`);
    }
    measure();
    onScroll();
  }

  for (const c of chips) {
    c.addEventListener('click', () => {
      const f = c.dataset.f;
      if (f === 'all') {
        state.core = false;
        state.video = false;
        state.cat = null;
        state.thread = null;
      } else if (f === 'core') state.core = !state.core;
      else if (f === 'video') state.video = !state.video;
      else state.cat = state.cat === c.dataset.cat ? null : c.dataset.cat!;
      apply();
      if (filters.getBoundingClientRect().top <= navH() + 1) {
        if (visible.length) scrollToRow(visible[0], 'auto');
        else scrollToFilters();
      }
    });
  }
  sortBtn?.addEventListener('click', () => {
    state.desc = !state.desc;
    apply();
    if (filters.getBoundingClientRect().top <= navH() + 1 && visible.length) {
      scrollToRow(visible[0], 'auto');
    }
  });
  threadChip?.addEventListener('click', () => {
    state.thread = null;
    apply();
  });

  // 没有结果：说清是哪几个条件凑在一起，每个条件一个“去掉”的按钮；并把这句话挪进视野（不然页面塌下去，只看得到页脚）
  function renderEmpty() {
    if (!emptyMsg || !emptyActs) return;
    const parts: { label: string; drop: () => void }[] = [];
    if (state.core) parts.push({ label: zh ? '里程碑' : 'milestones', drop: () => (state.core = false) });
    if (state.video) parts.push({ label: zh ? '附视频' : 'with video', drop: () => (state.video = false) });
    if (state.cat) parts.push({ label: catLabel(state.cat), drop: () => (state.cat = null) });
    if (state.thread) parts.push({ label: zh ? `线索“${threadTitles[state.thread]}”` : `thread “${threadTitles[state.thread]}”`, drop: () => (state.thread = null) });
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
  q.addEventListener('focus', ensureSearchIndex, { once: true });
  q.addEventListener('input', () => {
    ensureSearchIndex();
    if (qClear) qClear.hidden = !q.value;
    clearTimeout(qTimer);
    qTimer = window.setTimeout(() => {
      state.q = q.value;
      apply();
      if (!visible.length) scrollToFilters();
    }, 120);
  });
  qClear?.addEventListener('click', () => {
    q.value = '';
    state.q = '';
    apply();
    q.focus();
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
    state.video = false;
    state.cat = null;
    state.thread = null;
    state.q = '';
    q.value = '';
    apply();
  });
  document.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement;
    if (e.key === '/' && !/input|textarea|select/i.test(t.tagName) && !t.isContentEditable) {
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
      // 年份标题已越过定位线、这一年的第一条还没到：正序记在这一年开头，倒序记在这一年末尾
      const day =
        year && !year.contains(row)
          ? Number(state.desc ? Math.max(Number(year.dataset.start), Number(year.dataset.end ?? year.dataset.start)) : year.dataset.start)
          : Number(row.dataset.day);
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

  // 扉页上的循环视频：右下角的按钮暂停 / 播放；滚出视口时自动暂停，省电省解码
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll<HTMLButtonElement>('[data-vid-toggle]').forEach((b) => {
    const v = b.parentElement?.querySelector('video');
    if (!v) return;
    let userPaused = reduceMotion;
    const sync = () => {
      b.classList.toggle('is-paused', v.paused);
      b.setAttribute('aria-label', (v.paused ? b.dataset.labelPlay : b.dataset.labelPause) ?? '');
    };
    b.addEventListener('click', () => {
      if (v.paused) {
        userPaused = false;
        v.play().catch(() => {});
      } else {
        userPaused = true;
        v.pause();
      }
    });
    v.addEventListener('play', sync);
    v.addEventListener('pause', sync);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([en]) => {
        if (en.isIntersecting) {
          if (!userPaused && v.paused) v.play().catch(() => {});
        } else if (!v.paused) {
          v.pause();
        }
      }).observe(v);
    }
    sync();
  });

  const closestVisible = (day: number) => {
    let best = visible[0];
    let bestDiff = Infinity;
    for (const r of visible) {
      const diff = Math.abs(Number(r.dataset.day) - day);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = r;
      }
    }
    return best;
  };

  // 标尺上的卷名链接：这一卷被筛选掉时，跳到离它最近的一件（与窄屏选单一致）
  railYears.forEach((ry) => {
    ry.addEventListener('click', (e) => {
      const sec = document.getElementById(`year-${ry.dataset.year}`);
      if (!sec || !sec.hidden) return;
      e.preventDefault();
      scrollToRow(closestVisible(Number(sec.dataset.start ?? 0)), 'auto');
    });
  });

  // 窄屏的跳转选单：跳到某一卷的扉页，或最新一件
  jump?.addEventListener('change', () => {
    const v = jump.value;
    jump.value = '';
    if (!v) return;
    if (v === 'latest') return scrollToRow(state.desc ? visible[0] : visible[visible.length - 1], 'auto');
    const sec = document.getElementById(v);
    if (sec && !sec.hidden) scrollTo({ top: docTop(sec) - navH() - filters.offsetHeight, behavior: 'auto' });
    else scrollToRow(closestVisible(Number(sec?.dataset.start ?? 0)), 'auto');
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
      scrollToRow(closestVisible(day), behavior);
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
      state.video = false;
      state.cat = null;
      state.thread = null;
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
