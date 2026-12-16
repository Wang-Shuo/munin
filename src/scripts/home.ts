// 年轮页的浏览器脚本。几块功能各自独立：一块出错只在控制台报错，不连累其余几块。
// 放在 .ts 文件里而不是页面的 <script> 里，是为了让 `npm run build` 前的 tsc 能检查到它。
import { getSpiral, type Spiral } from './spiral';
import { anniversaryOffset, isoOfDay, todayDay } from '../lib/dates';
import { dayName, docLang, localePath, monthDay, yearName, type Text } from '../i18n';

const lang = docLang();
const t = <T,>(v: Text<T>): T => v[lang];

const desktop = matchMedia('(min-width: 1024px)');
const still = matchMedia('(prefers-reduced-motion: reduce)');

function run(name: string, fn: () => void) {
  try {
    fn();
  } catch (err) {
    console.error(`[home] ${name}:`, err);
  }
}

const hero = getSpiral(document.querySelector('.spiral--hero'));

// ---- 往年今日与“你的那一天”：同一张卡片，默认看今天，换一天就看那一天 ----
function initDayCard(spiral: Spiral) {
  const form = document.querySelector<HTMLFormElement>('[data-day]');
  if (!form) return;
  type Bead = (typeof spiral.beads)[number];
  const label = form.querySelector<HTMLElement>('[data-day-label]')!;
  const pick = form.querySelector<HTMLElement>('.mast-day-pick')!;
  const input = form.querySelector<HTMLInputElement>('[data-day-input]')!;
  const sum = form.querySelector<HTMLElement>('[data-day-sum]')!;
  // 两块结果：往年今日的在换日期那一行前面，选了日期的结果在它后面。文档顺序和画面顺序一致，键盘和读屏也按这个顺序走
  const todayList = form.querySelector<HTMLElement>('[data-day-today]')!;
  const list = form.querySelector<HTMLElement>('[data-day-list]')!;
  const pickLabel = form.querySelector<HTMLElement>('label[for="day-input"]');
  const pickLabelDefault = pickLabel?.textContent ?? '';
  const setPicked = (on: boolean) => {
    form.classList.toggle('has-pick', on);
    todayList.hidden = on;
    list.hidden = !on;
    if (pickLabel) pickLabel.textContent = on ? t({ zh: '换一天', en: 'Date' }) : pickLabelDefault;
  };
  // 窄屏上年轮带吸顶：选了日期后，如果“你的那一天”藏在它底下，往下挪一点让它露出来
  const revealLabel = () => {
    if (desktop.matches) return;
    const band = document.querySelector<HTMLElement>('.mast-ring');
    if (!band || getComputedStyle(band).position !== 'sticky') return;
    const bottom = band.getBoundingClientRect().bottom;
    const top = label.getBoundingClientRect().top;
    if (top < bottom + 8) scrollBy({ top: top - bottom - 16, behavior: still.matches ? 'auto' : 'smooth' });
  };
  const reset = form.querySelector<HTMLButtonElement>('[data-day-reset]');
  const copyBtn = form.querySelector<HTMLButtonElement>('[data-day-copy]');
  // 年轮自己的读屏播报区：换了日期也在这里念一遍结果
  const live = spiral.root.querySelector<HTMLElement>('[data-sp-live]');
  const announce = () => {
    if (live) live.textContent = [label.textContent, sum.hidden ? '' : sum.textContent].filter(Boolean).join(t({ zh: '。', en: '. ' }));
  };
  const now = new Date();
  const today = todayDay(now);
  const todayIso = isoOfDay(today);
  input.max = todayIso;
  // 换日期只有脚本在时才有用，所以输入框由脚本显示出来
  pick.hidden = false;

  const ringOf = (day: number) => {
    const iso = isoOfDay(day);
    // 周年日按 11 月 30 日划分，用平均年长会在周年前后错一圈。
    return yearName(lang, Number(iso.slice(0, 4)) - 2022 + Number(iso.slice(5) >= '11-30'));
  };
  // 月日在一年里的位置（按平年算），用来比较“往年的同一天”
  const dayOfYear = (m: number, d: number) => Math.round((Date.UTC(2001, m - 1, d) - Date.UTC(2001, 0, 1)) / 86_400_000);
  const gap = (a: number, b: number) => {
    const g = Math.abs(a - b) % 365;
    return Math.min(g, 365 - g);
  };
  const beadDayOfYear = (b: Bead) => {
    const [, m, d] = b.dt.split('.').map(Number);
    return d ? dayOfYear(m, d) : null;
  };
  /** 2024-02-30 这类日期 Date 会自动进位成 3 月 1 日，这里要拦下来 */
  const isRealDate = (y: number, m: number, d: number) => {
    const dt = new Date(y, m - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
  };

  const render = (items: { b: Bead; tag: string }[], empty: string, target = list) => {
    if (!items.length) {
      if (!empty) return target.replaceChildren();
      const none = document.createElement('span');
      none.className = 'mast-day-none';
      none.textContent = empty;
      target.replaceChildren(none);
      return;
    }
    target.replaceChildren(
      ...items.map(({ b, tag }) => {
        const a = document.createElement('a');
        a.className = 'now-item';
        a.href = localePath(lang, `/chronicle/#e${b.id}`);
        const y = document.createElement('span');
        y.className = 'num';
        y.textContent = tag;
        const title = document.createElement('span');
        title.textContent = b.t;
        a.append(y, title);
        return a;
      }),
    );
  };

  /** 只给一句说明、不列事件：日期没填完整或者不存在 */
  const explain = (text: string) => {
    label.textContent = t({ zh: '这一天', en: 'On this date' });
    sum.textContent = text;
    sum.hidden = false;
    render([], '');
    spiral.pick(null);
    if (reset) reset.hidden = false;
    if (copyBtn) copyBtn.hidden = true;
    setPicked(true);
    announce();
  };

  // 默认：往年今日（只看至少 300 天前的事）
  const showToday = () => {
    const all = spiral.beads
      .map((b) => ({ b, off: anniversaryOffset(b.dt.replaceAll('.', '-'), now) }))
      .filter((x): x is { b: Bead; off: number } => x.off !== null);
    const exact = all.filter((x) => x.off === 0);
    const picked = (exact.length ? exact : all.filter((x) => x.off <= 7)).sort((a, z) => a.off - z.off || z.b.d - a.b.d).slice(0, 3);
    label.textContent = `${exact.length ? t({ zh: '往年今日', en: 'On this day' }) : t({ zh: '往年这几天', en: 'Around this day' })} · ${monthDay(lang, now.getMonth() + 1, now.getDate())}`;
    sum.hidden = true;
    render(
      picked.map(({ b }) => ({ b, tag: b.dt })),
      t({ zh: '往年这几天没有收录的事。', en: 'Nothing recorded around this day in past years.' }),
      todayList,
    );
    spiral.pick(null);
    if (reset) reset.hidden = true;
    if (copyBtn) copyBtn.hidden = true;
    setPicked(false);
  };

  /** 返回 false 表示这个日期不成立 */
  const show = (iso: string): boolean => {
    const [y, m, d] = iso.split('-').map(Number);
    if (!y || !m || !d || !isRealDate(y, m, d)) {
      explain(t({ zh: `${iso.replaceAll('-', '.')} 这一天不存在，换一个日期试试。`, en: `${iso.replaceAll('-', '.')} isn’t a real date. Try another one.` }));
      return false;
    }
    const day = todayDay(new Date(y, m - 1, d));
    const dot = iso.replaceAll('-', '.');
    label.textContent = t({ zh: '这一天', en: 'On this date' });
    if (day >= 0 && day <= today) {
      // 在这几年里：指向那一天，列出前后三天
      const byGap = [...spiral.beads].sort((a, z) => Math.abs(a.d - day) - Math.abs(z.d - day));
      const near = byGap.filter((b) => Math.abs(b.d - day) <= 3).slice(0, 3);
      const shown = near.length ? near : byGap.slice(0, 1);
      sum.textContent = t({
        zh: `${ringOf(day)} · 第 ${day} 天 · ${near.length ? '前后三天的记录' : '附近三天没有记录，以下是最近的一件事。'}`,
        en: `${ringOf(day)} · Day ${day} · ${near.length ? 'Within three days' : 'No entries within three days. Closest event below.'}`,
      });
      // 挑的时候按离那天的远近，列出来按日期先后
      render(
        [...shown].sort((a, z) => a.d - z.d).map((b) => ({ b, tag: b.dt })),
        '',
      );
      spiral.pick({ ids: shown.map((b) => b.id), day, top: dot, title: dayName(lang, day), meta: ringOf(day) });
    } else {
      // 不在这几年里（生日，或者还没到的日子）：指向这个月日最近一次落在年轮上的那天，列出往年这几天
      let target = 0;
      for (let k = now.getFullYear(); k >= 2022; k--) {
        if (!isRealDate(k, m, d)) continue;
        const td = todayDay(new Date(k, m - 1, d));
        if (td >= 0 && td <= today) {
          target = td;
          break;
        }
      }
      const ref = dayOfYear(m, d);
      const near = spiral.beads
        .filter((b) => {
          const md = beadDayOfYear(b);
          return md !== null && gap(md, ref) <= 3;
        })
        .sort((a, z) => z.d - a.d)
        .slice(0, 3);
      const why =
        day > today
          ? t({ zh: `这一天还没到，年轮只记到今天（${todayIso.replaceAll('-', '.')}）。`, en: `That day hasn’t come yet; the rings run only to today (${todayIso.replaceAll('-', '.')}). ` })
          : t({ zh: '那时 ChatGPT 还没发布。', en: 'That was before ChatGPT. ' });
      sum.textContent = t({
        zh: `${why}${m} 月 ${d} 日在每一圈年轮上都会经过一次。${near.length ? '往年这几天：' : ''}`,
        en: `${why}${monthDay(lang, m, d)} comes round once on every ring.${near.length ? ' Around this day in past years:' : ''}`,
      });
      render(
        near.map((b) => ({ b, tag: b.dt })),
        t({ zh: '往年这几天没有收录的事。', en: 'Nothing recorded around this day in past years.' }),
      );
      // 指针指向这个月日最近一次出现在年轮上的那天；直接写出那天的日期，不说“落在第几年”
      const lastDot = isoOfDay(target).replaceAll('-', '.');
      spiral.pick({ ids: near.map((b) => b.id), day: target, top: dot, title: monthDay(lang, m, d), meta: t({ zh: `最近一次：${lastDot}`, en: `Most recently ${lastDot}` }) });
    }
    sum.hidden = false;
    if (reset) reset.hidden = false;
    if (copyBtn) {
      copyBtn.dataset.copy = localePath(lang, `/rings/#day=${iso}`);
      copyBtn.hidden = false;
    }
    setPicked(true);
    announce();
    return true;
  };

  const apply = () => {
    requestAnimationFrame(revealLabel);
    if (input.validity.badInput) {
      // 只填了一半：value 是空的，但框里有字
      explain(t({ zh: '日期还没填完整：年、月、日都要填。', en: 'The date isn’t complete yet: fill in the year, month and day.' }));
      history.replaceState(null, '', location.pathname);
    } else if (input.value) {
      const ok = show(input.value);
      history.replaceState(null, '', ok ? `#day=${input.value}` : location.pathname);
    } else {
      showToday();
      history.replaceState(null, '', location.pathname);
    }
  };
  input.addEventListener('change', apply);
  // 只填了一半时 change 不会触发：离开输入框或按回车时也检查一次
  input.addEventListener('blur', () => {
    if (input.validity.badInput) apply();
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      apply();
    }
  });
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    apply();
  });
  reset?.addEventListener('click', () => {
    input.value = '';
    apply();
    announce();
    input.focus();
  });
  // 回放和往下读时的生长都会清掉年轮上的指向；结束以后把选好的那一天指回来
  const restore = () => {
    if (input.value && !input.validity.badInput) show(input.value);
  };
  spiral.on('stop', restore);
  spiral.on('scrub-end', restore);

  // 分享出去的链接带着那一天；同一页里改了网址里的日期也跟着换
  const fromHash = () => {
    const shared = location.hash.match(/^#day=(\d{4}-\d{2}-\d{2})$/);
    if (shared) {
      // 网址里的日期不成立（比如 2024-02-30）：说明一句，把它从网址里拿掉；成立了才写进日期框
      const ok = show(shared[1]);
      input.value = ok ? shared[1] : '';
      if (!ok) history.replaceState(null, '', location.pathname);
      else if (!desktop.matches) {
        // 分享日期直接落在年轮起点，所选日期和相应的事件紧跟在图下。
        requestAnimationFrame(() => spiral.root.scrollIntoView({ block: 'start' }));
      }
    } else {
      input.value = '';
      showToday();
    }
  };
  addEventListener('hashchange', fromHash);
  fromHash();
}

// ---- 一分钟回放 ----
function initReplay(spiral: Spiral) {
  const btn = document.querySelector<HTMLButtonElement>('[data-play]');
  if (!btn) return;
  btn.hidden = false;
  const text = btn.querySelector<HTMLElement>('[data-play-label]');
  const idle = text?.textContent ?? '';
  const visual = spiral.root.closest<HTMLElement>('.mast-visual');
  const mast = spiral.root.closest<HTMLElement>('.mast');
  // 按钮宽度按“一分钟回放”定住：换成“暂停回放”时不变窄，旁边的链接不跟着挪
  btn.style.minWidth = `${btn.offsetWidth}px`;
  // 按钮文字跟着回放的状态走：没在放是“一分钟回放”，放着是“暂停回放”，停住了是“继续回放”
  const sync = () => {
    const paused = spiral.root.classList.contains('is-paused');
    btn.classList.toggle('is-playing', spiral.playing);
    btn.classList.toggle('is-paused', !spiral.playing && paused);
    // 往下读接管年轮时，读图说明换回平常那句：回放的按键这时不起作用
    visual?.classList.toggle('is-replaying', spiral.root.classList.contains('is-playing') && !mast?.classList.contains('is-scrubbing'));
    if (text) text.textContent = spiral.playing ? t({ zh: '暂停回放', en: 'Pause replay' }) : paused ? t({ zh: '继续回放', en: 'Resume replay' }) : idle;
    describe();
  };
  // 读屏：年轮的说明是键盘的用法，回放时换成回放的按键
  const describe = () => spiral.root.setAttribute('aria-describedby', visual?.classList.contains('is-replaying') ? 'ring-play' : 'ring-keys');
  describe();
  btn.addEventListener('click', () => {
    if (!spiral.playing && !spiral.root.classList.contains('is-paused') && !desktop.matches) spiral.root.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'center' });
    spiral.play();
    spiral.root.focus({ preventScroll: true });
  });
  spiral.on('play', sync);
  spiral.on('scrub-start', sync);
  spiral.on('scrub-end', sync);
  // 往下读接管年轮时，回放被暂停（不是停止）：按钮显示“继续回放”，回到上面可以接着放；读屏念一句
  spiral.on('scrub-start', () => {
    if (!spiral.playing) return;
    const live = spiral.root.querySelector<HTMLElement>('[data-sp-live]');
    if (live) live.textContent = t({ zh: '回放已暂停：往下读时年轮跟着滚动生长，回到上面可以继续回放。', en: 'Replay paused: the rings now follow your reading; scroll back up to resume.' });
  });
  spiral.on('stop', () => {
    spiral.root.classList.remove('is-paused');
    sync();
  });
}

// ---- 招牌动效：刊头年轮的几圈轮流亮起，每一圈淡入 1.6 秒、停 5 秒多，像光在房间里移动 ----
// 访客一碰年轮、选了日期、开始回放、刊头离开视野或切走标签页，就停下来把年轮还给访客
function initAmbient(spiral: Spiral) {
  const mast = document.querySelector<HTMLElement>('.mast')!;
  const eras = JSON.parse(mast.dataset.eras || '[]') as { key: string; name: string; title: string }[];
  const caption = spiral.root.querySelector<HTMLElement>('.sp-caption');
  const original = caption?.textContent ?? '';
  const dayInput = document.querySelector<HTMLInputElement>('[data-day-input]');
  const HOLD = 5600;
  let step = -1;
  let timer = 0;
  let swap = 0;
  let inView = true;
  let engaged = false;

  // 回放暂停着（is-playing 还在）时也不轮转，免得把停在半路的年轮换掉
  const quiet = () =>
    still.matches || document.hidden || !inView || engaged || spiral.hasSelection || spiral.root.matches(':focus-within') ||
    spiral.root.classList.contains('is-playing') || !!dayInput?.value || spiral.root.classList.contains('is-drawing');
  const setCaption = (text: string) => {
    if (!caption || caption.textContent === text) return;
    caption.classList.add('is-swapping');
    clearTimeout(swap);
    swap = window.setTimeout(() => {
      caption.textContent = text;
      caption.classList.remove('is-swapping');
    }, 600);
  };
  const rest = () => {
    clearTimeout(timer);
    timer = 0;
    step = -1;
    if (!spiral.root.classList.contains('is-ambient')) return;
    spiral.root.classList.remove('is-ambient');
    clearTimeout(swap);
    if (caption) {
      caption.classList.remove('is-swapping');
      caption.textContent = original;
    }
    if (!dayInput?.value && !spiral.playing) spiral.clearMode();
  };
  const tick = () => {
    timer = 0;
    if (quiet()) return rest();
    step = (step + 1) % (eras.length + 1);
    spiral.root.classList.add('is-ambient');
    const era = eras[step];
    if (era) {
      spiral.setEra(era.key);
      setCaption(`${era.name}${t({ zh: '：', en: ': ' })}${era.title}`);
    } else {
      spiral.clearMode();
      setCaption(original);
    }
    timer = window.setTimeout(tick, HOLD);
  };
  const wake = () => {
    if (!timer && !quiet()) timer = window.setTimeout(tick, step < 0 ? 1600 : HOLD);
  };

  const engage = () => {
    engaged = true;
    rest();
  };
  const release = () => {
    engaged = false;
    wake();
  };
  spiral.root.addEventListener('pointerenter', engage);
  spiral.root.addEventListener('pointerleave', release);
  spiral.root.addEventListener('focusin', engage);
  spiral.root.addEventListener('focusout', release);
  dayInput?.addEventListener('change', () => (dayInput.value ? rest() : wake()));
  spiral.on('play', rest);
  spiral.on('stop', wake);
  document.addEventListener('visibilitychange', () => (document.hidden ? rest() : wake()));
  // 刊头连着下面的逐年统计，整块很高；只看第一屏那段文字还在不在视野里
  new IntersectionObserver(
    ([en]) => {
      inView = en.isIntersecting;
      if (inView) wake();
      else rest();
    },
    { threshold: 0.3 },
  ).observe(mast.querySelector('.mast-text') ?? mast);
  spiral.on('scrub-end', wake);
  // 开场生长动画结束后再开始
  window.setTimeout(wake, 3200);
}

// ---- 往下读：逐年统计排在一条竖着的时间轴上，读线（屏幕中间偏下）走到哪天，年轮就长到哪天 ----
function initGrow(spiral: Spiral) {
  const mast = document.querySelector<HTMLElement>('.mast');
  const grow = mast?.querySelector<HTMLElement>('[data-grow]');
  if (!mast || !grow) return;
  // 读线经过的每一处：每卷封面的开头（卷首那天）、封面里的每个里程碑、最后的“今天”。按文档顺序就是按日子
  const marks = [...grow.querySelectorAll<HTMLElement>('[data-day]')];
  // 封面里的里程碑行：读过的点亮，正在读的最亮
  const notes = marks.filter((el) => el.closest('.gv-core'));
  if (marks.length < 2) return;
  const days = marks.map((el) => Number(el.dataset.day));
  // 页面构建以后过去的日子：最后一段按访客的今天算
  days[days.length - 1] = Math.max(days[days.length - 1], todayDay());
  const volumes = grow.querySelector<HTMLElement>('#grow-notes');
  // 往下读以后收起的几块：往年今日（读完也不再出现，回到页首才回来；读图说明只在窄屏上收起）；窄屏下的最近收录只在生长时收起。收起时也不让键盘落进去
  const tucked = [...mast.querySelectorAll<HTMLElement>('.mast-day, .visual-hint')];
  const latest = mast.querySelector<HTMLElement>('.mast-latest');
  let tucking = false;
  let tops: number[] = [];
  let raf = 0;
  let current = '';
  let belowRing = 0;

  const measure = () => {
    tops = marks.map((el) => el.getBoundingClientRect().top + scrollY);
    // 用卷首锚点的留白来算吸顶年轮下的读线，避免年轮收放时触发反复切换。
    belowRing = !desktop.matches && volumes
      ? parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + parseFloat(getComputedStyle(volumes).scrollMarginTop) + 96
      : 0;
  };
  const update = () => {
    raf = 0;
    if (!mast.classList.contains('is-growing')) return;
    const y = scrollY + Math.max(innerHeight * 0.55, belowRing);
    let at = -1;
    while (at + 1 < tops.length && tops[at + 1] <= y) at++;
    // 读线在第一条之前，或已经过了“今天”：年轮回到今天，交还给访客
    const inside = at >= 0 && at < tops.length - 1;
    mast.classList.toggle('is-scrubbing', inside);
    const reading = at >= 0;
    mast.classList.toggle('is-reading', reading);
    if (reading !== tucking) {
      tucking = reading;
      tucked.forEach((el) => (el.inert = reading));
    }
    if (latest) latest.inert = inside;
    if (inside) {
      const k = (y - tops[at]) / Math.max(1, tops[at + 1] - tops[at]);
      spiral.scrub(days[at] + (days[at + 1] - days[at]) * Math.min(1, Math.max(0, k)));
    } else spiral.scrub(null);
    // “当前”既看读到哪一处，也看是否还在生长段里：读完以后不再残留
    const key = `${inside ? 1 : 0}:${at}`;
    if (key === current) return;
    current = key;
    const reached = notes.filter((li) => marks.indexOf(li) <= at);
    const last = reached[reached.length - 1];
    notes.forEach((li) => {
      li.classList.toggle('is-reached', reached.includes(li) && !(inside && li === last));
      li.classList.toggle('is-current', inside && li === last);
    });
    // 光圈标出左栏的里程碑。圆心日期连续推进，不停在上一件事上。
    spiral.markScrub(inside && last ? Number(last.dataset.id) : null);
  };
  const onScroll = () => {
    if (!raf) raf = requestAnimationFrame(update);
  };
  const setMode = () => {
    const on = !still.matches;
    mast.classList.toggle('is-growing', on);
    if (!on) {
      spiral.scrub(null);
      mast.classList.remove('is-scrubbing', 'is-reading');
      tucked.forEach((el) => (el.inert = false));
      if (latest) latest.inert = false;
      tucking = false;
      notes.forEach((li) => li.classList.remove('is-reached', 'is-current'));
      current = '';
      return;
    }
    measure();
    update();
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => {
    measure();
    onScroll();
  });
  // 换日期、开始回放会改变卷首位置。只在整体高度变化时重算。
  if ('ResizeObserver' in window)
    new ResizeObserver(() => {
      measure();
      onScroll();
    }).observe(mast);
  // 字体加载完后行高会变，位置要重新量
  document.fonts?.ready.then(() => {
    measure();
    onScroll();
  });
  still.addEventListener('change', setMode);
  setMode();
}

// ---- 线索：悬停或滚到哪一条，左侧年轮就串起哪一条 ----
function initThreads() {
  const side = getSpiral(document.querySelector('.axis-side .spiral'));
  if (!side) return;
  const rows = [...document.querySelectorAll<HTMLElement>('.trow')];
  const center = side.root.querySelector<HTMLElement>('.sp-center-default');
  const caption = center?.querySelector<HTMLElement>('.sp-caption');
  const count = center?.querySelector<HTMLElement>('.sp-count');
  const unit = center?.querySelector<HTMLElement>('.sp-unit');
  const original = [caption?.textContent, count?.textContent, unit?.textContent];
  const live = side.root.querySelector<HTMLElement>('[data-sp-live]');
  // 窄屏上年轮中心太小，当前线索写在年轮旁边这一行
  const now = document.querySelector<HTMLElement>('[data-axis-now]');
  const nowDefault = now?.textContent ?? '';
  let hover: string | null = null;
  let current: string | null = null;
  const apply = () => {
    const key = hover ?? current;
    if (key) side.setThread(key);
    else side.clearMode();
    // 只有一行算“当前”：悬停的那行优先，滚动带来的高亮让开
    rows.forEach((r) => r.classList.toggle('is-current', !hover && r.dataset.thread === current));
    const row = rows.find((r) => r.dataset.thread === key);
    if (caption && count && unit) {
      caption.textContent = row ? row.dataset.title! : original[0]!;
      count.textContent = row ? row.dataset.count! : original[1]!;
      unit.textContent = row ? t({ zh: '件事', en: 'events' }) : original[2]!;
    }
    if (now) now.textContent = row ? t({ zh: `${row.dataset.title}，${row.dataset.count} 件事`, en: `${row.dataset.title}: ${row.dataset.count} events` }) : nowDefault;
  };
  rows.forEach((row) => {
    const key = row.dataset.thread!;
    row.addEventListener('pointerenter', () => ((hover = key), apply()));
    row.addEventListener('pointerleave', () => ((hover = null), apply()));
    row.addEventListener('focusin', () => {
      hover = key;
      apply();
      if (live) live.textContent = t({ zh: `年轮上串起了“${row.dataset.title}”的 ${row.dataset.count} 件事`, en: `The rings now string together ${row.dataset.count} events of “${row.dataset.title}”` });
    });
    row.addEventListener('focusout', () => ((hover = null), apply()));
  });
  const inBand = new Set<string>();
  // 宽屏和窄屏都按滚动位置串起当前那条线（窄屏上年轮是吸顶的一条）
  const io = new IntersectionObserver(
    (entries) => {
      for (const en of entries) {
        const key = (en.target as HTMLElement).dataset.thread!;
        if (en.isIntersecting) inBand.add(key);
        else inBand.delete(key);
      }
      // 读线中间那条窄带里同时有两行时，取靠下的那行（刚滚进来的）
      current = rows.filter((r) => inBand.has(r.dataset.thread!)).pop()?.dataset.thread ?? null;
      apply();
    },
    { rootMargin: '-46% 0px -46% 0px' },
  );
  rows.forEach((r) => io.observe(r));
}

// ---- 页面收尾：离下一卷还有几天，按访客当天计算，不重新构建也会每天减一 ----
function initDaysLeft() {
  const head = document.querySelector<HTMLElement>('[data-days-left]');
  if (!head) return;
  const vol = head.dataset.volume!;
  const left = Number(head.dataset.daysLeft) - todayDay();
  // 页面还没随新的一圈重新构建时，不显示“0 天后”或负数，直接说新的一卷开始了
  head.textContent =
    left > 0
      ? t({ zh: `${left} 天后，${vol}开始`, en: `${vol} begins in ${left} day${left === 1 ? '' : 's'}` })
      : left === 0
        ? t({ zh: `${vol}今天开始`, en: `${vol} begins today` })
        : t({ zh: `${vol}已经开始`, en: `${vol} has begun` });
}

// ---- 宽屏的日期区排进左栏，年轮右侧独占整高；手机按阅读顺序排在年轮之后 ----
function initDayPlacement() {
  const form = document.querySelector<HTMLElement>('[data-day]');
  const text = document.querySelector<HTMLElement>('.mast-text');
  const hint = document.querySelector<HTMLElement>('.mast-visual .visual-hint');
  if (!form || !text || !hint) return;
  const place = () => {
    if (desktop.matches) {
      if (form.parentElement !== text) text.append(form);
    } else if (form.previousElementSibling !== hint) hint.after(form);
  };
  place();
  desktop.addEventListener('change', place);
}

if (hero) {
  run('day placement', initDayPlacement);
  run('day card', () => initDayCard(hero));
  run('replay', () => initReplay(hero));
  run('ambient', () => initAmbient(hero));
  run('grow', () => initGrow(hero));
}
run('threads', initThreads);
run('days left', initDaysLeft);
