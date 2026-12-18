import { sourceLabels } from '../lib/source-labels';
// 年轮的浏览器端控制器：悬停 / 键盘浏览、线索与年份高亮、开场生长动画、一分钟回放。
import { anniversaryOffset, dotDate, isoOfDay, todayDay } from '../lib/dates';
import { geometryForTurns, polar, R0, trackPath, type Geo } from '../lib/spiral';
import { dayName, docLang, localePath, type Text } from '../i18n';

const lang = docLang();
const t = <T>(v: Text<T>): T => v[lang];

interface BeadData {
  id: number;
  d: number;
  t: string;
  dt: string;
  c: string;
  k: 0 | 1;
  th: string[];
  era: string;
  x: number;
  y: number;
  r: number;
}

interface EventDetail {
  id: number;
  date: string;
  day: number;
  title: string;
  summary: string;
  category: string;
  core?: boolean;
  note?: string;
  dateNote?: string;
  verify?: string;
  threads: string[];
  video?: { title: string; url: string; t?: number; label?: string };
  echo?: { date: string; who: string; quote: string; source: string };
  prev?: { id: number; date: string; title: string };
  next?: { id: number; date: string; title: string }[];
  sources: string[];
}
let detailsMap: Map<number, EventDetail> | null = null;
let detailsPromise: Promise<void> | null = null;
/** 上一次加载详情失败：卡片上说一声，而不是一直显示“…” */
let detailsFailed = false;
function loadDetails(url = localePath(lang, '/data/events.json')) {
  detailsPromise ??= fetch(url)
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<EventDetail[]>;
    })
    .then((list) => {
      detailsFailed = false;
      detailsMap = new Map(list.map((e) => [e.id, e]));
    })
    .catch(() => {
      detailsPromise = null;
      detailsFailed = true;
    });
  return detailsPromise;
}
const clock = (t: number) => {
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const sec = String(t % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
};
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** 首页“你的那一天”交给年轮画的内容 */
export interface PickState {
  /** 点亮的珠子（事件 id） */
  ids: number[];
  /** 指针指向第几天 */
  day: number;
  top: string;
  title: string;
  meta: string;
}

export class Spiral {
  readonly root: HTMLElement;
  private svg: SVGSVGElement;
  private data: BeadData[];
  private beadEls: SVGCircleElement[];
  private track: SVGPathElement;
  private future: SVGPathElement;
  private ghost: SVGPathElement | null;
  private tip: SVGGElement;
  private hoverG: SVGGElement;
  private ring: SVGCircleElement;
  private hand: SVGLineElement;
  private centerDefault: HTMLElement;
  private centerEvent: HTMLElement;
  private countEl: HTMLElement;
  private kickerEl: HTMLElement;
  private live: HTMLElement | null;
  private geo: Geo;
  private today: number;
  /** 访客当天的真实纪元天数（即使跨过周年尚未重新构建，中心计数器仍与导航栏一致） */
  private realToday: number;
  private anniv: number;
  private kickerText: string;
  private active: number[] = [];
  private hovered = -1;
  private selected = -1;
  private card: HTMLElement | null;
  private pager: HTMLElement | null;
  private threadTitles: Record<string, string>;
  private playState: { raf: number; t: number; last: number; paused: boolean; plan: PlayPlan } | null = null;
  private dragging: number | null = null;
  private pickState: PickState | null = null;
  private listeners: Record<string, ((s: Spiral) => void)[]> = {};

  constructor(root: HTMLElement) {
    this.root = root;
    this.svg = root.querySelector('svg')!;
    const beadsEl = root.querySelector('[data-sp-beads]') ?? (root.dataset.spBeadsRef ? document.getElementById(root.dataset.spBeadsRef) : null);
    this.data = JSON.parse(beadsEl?.textContent || '[]');
    this.beadEls = [...root.querySelectorAll<SVGCircleElement>('.sp-bead')];
    this.track = root.querySelector('.sp-track')!;
    this.future = root.querySelector('.sp-future')!;
    this.ghost = root.querySelector('.sp-ghost');
    this.tip = root.querySelector('.sp-tip')!;
    this.hoverG = root.querySelector('.sp-hover')!;
    this.ring = root.querySelector('.sp-hover-ring')!;
    this.hand = root.querySelector('.sp-hover-hand')!;
    this.centerDefault = root.querySelector('.sp-center-default')!;
    this.centerEvent = root.querySelector('.sp-center-event')!;
    this.countEl = this.centerDefault.querySelector('.sp-count')!;
    this.kickerEl = this.centerDefault.querySelector('.sp-caption')!;
    this.kickerText = this.kickerEl.textContent || '';
    this.live = root.querySelector('[data-sp-live]');
    this.card = root.querySelector('[data-sp-card]');
    this.pager = root.querySelector('[data-sp-pager]');
    this.threadTitles = JSON.parse(root.dataset.threadTitles || '{}');
    this.geo = geometryForTurns(Number(root.dataset.turns));
    this.anniv = Number(root.dataset.anniv);
    this.realToday = todayDay();
    this.today = Math.min(this.realToday, this.anniv);
    this.active = this.data.map((_, i) => i);

    this.syncToday();
    this.applyInitialMode();
    this.bind();
    this.bindPlayer();
    if (root.hasAttribute('data-intro')) this.intro();
  }

  /** 只读的珠子数据（首页“往年今日”等模块使用） */
  get beads(): readonly BeadData[] {
    return this.data;
  }

  /** 双栏线索页可直接定位正文，窄屏仍用详情卡。 */
  locate?: (id: number) => boolean;
  get hoveredId() {
    return this.data[this.hovered]?.id;
  }
  get hasSelection() {
    return this.selected >= 0;
  }

  on(evt: 'play' | 'stop' | 'scrub-start' | 'scrub-end' | 'hover', fn: (s: Spiral) => void) {
    (this.listeners[evt] ??= []).push(fn);
  }
  private emit(evt: string) {
    this.listeners[evt]?.forEach((fn) => fn(this));
  }

  /** 访客的“今天”与构建日不同时，把生长尖端移到今天 */
  private syncToday() {
    const build = Number(this.root.dataset.buildDay);
    if (this.today === build) return;
    const now = new Date();
    this.data.forEach((b, i) => {
      if (!b.dt) return;
      const off = anniversaryOffset(b.dt.replaceAll('.', '-'), now);
      this.beadEls[i].classList.toggle('sp-anniv', off !== null && off <= 3);
    });
    const spoke = this.root.querySelector('.sp-today-spoke');
    if (spoke) {
      const tp = polar(this.geo, this.today);
      const r0 = R0 - 14;
      spoke.setAttribute('x1', (r0 * Math.sin(tp.a)).toFixed(1));
      spoke.setAttribute('y1', (-r0 * Math.cos(tp.a)).toFixed(1));
      spoke.setAttribute('x2', ((tp.r - 11) * Math.sin(tp.a)).toFixed(1));
      spoke.setAttribute('y2', (-(tp.r - 11) * Math.cos(tp.a)).toFixed(1));
    }
    this.track.setAttribute('d', trackPath(this.geo, 0, this.today));
    this.ghost?.setAttribute('d', trackPath(this.geo, 0, this.today));
    this.future.setAttribute('d', trackPath(this.geo, this.today, this.anniv));
    const p = polar(this.geo, this.today);
    this.tip.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
    const tipLabel = this.tip.querySelector<SVGTextElement>('.sp-tip-label');
    if (tipLabel) {
      const right = Math.sin(p.a) >= 0;
      tipLabel.setAttribute('x', right ? '16' : '-16');
      tipLabel.setAttribute('text-anchor', right ? 'start' : 'end');
    }
    if (this.realToday > this.today && this.countEl.hasAttribute('data-today-count')) {
      this.countEl.textContent = String(this.realToday);
    }
  }

  private applyInitialMode() {
    const t = this.root.dataset.thread;
    if (t) this.active = this.data.flatMap((b, i) => (b.th.includes(t) ? [i] : []));
  }

  // ---------- 模式：线索 / 年份 ----------
  setThread(slug: string | null) {
    if (this.playState) return;
    const lines = this.root.querySelectorAll<SVGPolylineElement>('.sp-line');
    if (!slug) return this.clearMode();
    this.root.dataset.mode = 'thread';
    this.active = [];
    this.data.forEach((b, i) => {
      const on = b.th.includes(slug);
      this.beadEls[i].classList.toggle('on', on);
      if (on) this.active.push(i);
    });
    lines.forEach((l) => {
      const on = l.dataset.thread === slug;
      l.classList.toggle('on', on);
      if (on) this.drawLine(l);
    });
    this.root.querySelectorAll('.sp-era').forEach((s) => s.classList.remove('on'));
  }

  /** 高亮一整圈年轮（第 N 年） */
  setEra(key: string | null) {
    if (this.playState) return;
    if (!key) return this.clearMode();
    this.root.dataset.mode = 'era';
    this.active = [];
    this.data.forEach((b, i) => {
      const on = b.era === key;
      this.beadEls[i].classList.toggle('on', on);
      if (on) this.active.push(i);
    });
    this.root.querySelectorAll<SVGPathElement>('.sp-era').forEach((s) => s.classList.toggle('on', s.dataset.era === key));
    this.root.querySelectorAll('.sp-line').forEach((l) => l.classList.remove('on'));
  }

  /** “你的那一天”：点亮一组珠子，指针指向某一天，中心写上这一天是什么 */
  pick(state: PickState | null) {
    if (this.playState) return;
    this.pickState = state;
    if (!state) {
      this.hoverG.classList.remove('on');
      this.showCenter(null);
      this.clearMode();
      return;
    }
    this.root.dataset.mode = 'pick';
    const ids = new Set(state.ids);
    this.active = [];
    this.data.forEach((b, i) => {
      const on = ids.has(b.id);
      this.beadEls[i].classList.toggle('on', on);
      if (on) this.active.push(i);
    });
    this.root.querySelectorAll('.sp-era, .sp-line').forEach((s) => s.classList.remove('on'));
    this.drawPick();
    if (this.live) this.live.textContent = [state.top, state.title, state.meta].join(t({ zh: '，', en: ', ' }));
  }

  private drawPick() {
    const s = this.pickState!;
    const p = polar(this.geo, s.day);
    const r0 = R0 - 10;
    this.hand.setAttribute('x1', (r0 * Math.sin(p.a)).toFixed(1));
    this.hand.setAttribute('y1', (-r0 * Math.cos(p.a)).toFixed(1));
    this.hand.setAttribute('x2', p.x.toFixed(1));
    this.hand.setAttribute('y2', p.y.toFixed(1));
    this.ring.setAttribute('cx', p.x.toFixed(1));
    this.ring.setAttribute('cy', p.y.toFixed(1));
    this.ring.setAttribute('r', '9');
    this.hoverG.classList.add('on');
    this.hovered = -1;
    const date = this.centerEvent.querySelector<HTMLElement>('.sp-ev-date')!;
    date.textContent = s.top;
    date.classList.remove('is-core');
    this.centerEvent.querySelector('.sp-ev-title')!.textContent = s.title;
    this.centerEvent.querySelector('.sp-ev-meta')!.textContent = s.meta;
    this.centerDefault.hidden = true;
    this.centerEvent.hidden = false;
  }

  clearMode() {
    if (this.root.dataset.thread) return; // 线索页固定高亮
    delete this.root.dataset.mode;
    this.active = this.data.map((_, i) => i);
    this.beadEls.forEach((b) => b.classList.remove('on'));
    this.root.querySelectorAll('.sp-era, .sp-line').forEach((s) => s.classList.remove('on'));
  }

  /** 连线逐段画出来（不依赖 dasharray，避免与非缩放描边冲突） */
  private drawLine(line: SVGPolylineElement) {
    const full = line.dataset.points ?? line.getAttribute('points') ?? '';
    line.dataset.points = full;
    if (reduceMotion()) return line.setAttribute('points', full);
    const pts = full.split(' ').map((p) => p.split(',').map(Number));
    const start = performance.now();
    const dur = Math.min(900, 260 + pts.length * 18);
    const step = (now: number) => {
      const k = Math.max(0, Math.min(1, (now - start) / dur));
      const pos = easeInOut(k) * (pts.length - 1);
      const n = Math.floor(pos);
      const out = pts.slice(0, n + 1).map((p) => p.join(','));
      if (n < pts.length - 1) {
        const a = pts[n];
        const b = pts[n + 1];
        const u = pos - n;
        out.push(`${(a[0] + (b[0] - a[0]) * u).toFixed(1)},${(a[1] + (b[1] - a[1]) * u).toFixed(1)}`);
      }
      line.setAttribute('points', out.join(' '));
      if (k < 1 && line.classList.contains('on')) requestAnimationFrame(step);
      else line.setAttribute('points', full);
    };
    requestAnimationFrame(step);
  }

  // ---------- 悬停与键盘 ----------
  private bind() {
    const toSvg = (e: PointerEvent | MouseEvent) => {
      const pt = this.svg.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      return pt.matrixTransform(this.svg.getScreenCTM()!.inverse());
    };
    const nearest = (e: PointerEvent | MouseEvent) => {
      const p = toSvg(e);
      let best = -1;
      // 判定范围按屏幕距离算：至少 22px（手机上 300px 宽的年轮里，珠子只有两三个像素）
      let bestD2 = Math.max(30, 22 / (this.svg.getScreenCTM()?.a || 1)) ** 2;
      for (const i of this.active) {
        const b = this.data[i];
        if (!b.id) continue;
        // 密集区域按圆心距离排序，避免大珠遮住小珠的可点范围。
        const d2 = (b.x - p.x) ** 2 + (b.y - p.y) ** 2;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = i;
        }
      }
      return best;
    };

    // 首次悬停或聚焦年轮时静默预取详情 JSON，点击珠子时立刻呈现，不闪“…”
    const prefetch = () => { if (!this.locate) void loadDetails(this.root.dataset.eventsUrl); };
    this.root.addEventListener('pointerenter', prefetch, { once: true });
    this.root.addEventListener('focusin', prefetch, { once: true });

    this.svg.addEventListener('pointermove', (e) => {
      if (this.playState || e.pointerType === 'touch') return;
      const i = nearest(e);
      this.svg.style.cursor = i >= 0 ? 'pointer' : '';
      this.hover(i);
    });
    this.svg.addEventListener('pointerleave', () => {
      if (!this.playState) this.hover(this.selected);
    });
    const tipNote = this.root.querySelector<HTMLElement>('.sp-tipnote[data-tipnote-id]');
    if (tipNote) {
      const id = Number(tipNote.dataset.tipnoteId);
      const onEnter = () => {
        if (!this.playState) this.hoverById(id);
      };
      const onLeave = () => {
        if (!this.playState) this.hover(this.selected);
      };
      tipNote.addEventListener('pointerenter', onEnter);
      tipNote.addEventListener('focus', onEnter);
      tipNote.addEventListener('pointerleave', onLeave);
      tipNote.addEventListener('blur', onLeave);
    }
    const choices = this.root.querySelector<HTMLDialogElement>('[data-sp-choices]')!;
    const choose = (index: number) => {
      if (!this.locate?.(this.data[index].id)) this.select(index);
    };
    choices.querySelector('[data-sp-dismiss]')!.addEventListener('click', () => choices.close());
    choices.addEventListener('click', e => {
      if (e.target !== choices) return;
      const rect = choices.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) choices.close();
    });
    const disambiguate = (indices: number[]) => {
      const day = this.data[indices[0]];
      const sameDay = indices.every(index => this.data[index].d === day.d);
      const heading = choices.querySelector<HTMLElement>('[data-sp-heading]')!;
      const label = sameDay ? day.dt : t({ zh: '附近事件', en: 'Nearby events' });
      heading.textContent = t({ zh: `${label} · ${indices.length} 件事`, en: `${label} · ${indices.length} events` });
      const options = choices.querySelector('[data-sp-options]')!;
      options.replaceChildren(...indices.map(index => {
        const b = this.data[index];
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.spEvent = String(b.id);
        const meta = document.createElement('span');
        meta.className = 'num';
        meta.textContent = [sameDay ? '' : b.dt, b.c, '#' + b.id].filter(Boolean).join(' · ');
        button.append(meta, b.t);
        button.addEventListener('click', () => {
          choices.close();
          choose(index);
          if (this.card && !this.card.hidden) this.card.focus({ preventScroll: true });
        });
        item.append(button);
        return item;
      }));
      this.closeCard();
      this.root.focus({ preventScroll: true });
      choices.showModal();
      choices.scrollTop = 0;
      heading.focus({ preventScroll: true });
    };
    this.svg.addEventListener('click', (e) => {
      if (this.playState) return;
      const i = nearest(e);
      if (i < 0) {
        this.closeCard();
        return this.hover(-1);
      }
      const hit = this.data[i];
      const same = this.active.filter(index => this.data[index].id && this.data[index].d === hit.d);
      if (same.length > 1) return disambiguate(same);
      // 鼠标可精确到像素，触屏也列出相邻的几颗珠子。键盘已有逐件焦点。
      const tolerance = ('pointerType' in e && e.pointerType === 'touch') ? 7 : 2;
      const scale = Math.abs(this.svg.getScreenCTM()?.a || 1);
      const near = this.active.filter(index => {
        const b = this.data[index];
        return b.id && Math.hypot(b.x - hit.x, b.y - hit.y) * scale <= tolerance;
      });
      if (near.length > 1) return disambiguate(near);
      choose(i);
    });
    this.card?.querySelector('[data-sp-card-close]')?.addEventListener('click', () => {
      this.closeCard();
      this.announceClosed();
      this.hover(-1);
      this.root.focus({ preventScroll: true });
    });
    this.card?.querySelector('[data-sp-locate]')?.addEventListener('click', () => {
      this.closeCard();
      this.announceClosed();
      this.hover(-1);
    });
    this.pager?.querySelectorAll<HTMLButtonElement>('[data-sp-step]').forEach(button => {
      button.addEventListener('click', () => {
        const next = this.active[this.active.indexOf(this.selected) + Number(button.dataset.spStep)];
        if (next !== undefined) this.select(next);
      });
    });
    // 点到年轮以外的地方就收起详情卡
    document.addEventListener('pointerdown', (e) => {
      if (this.selected >= 0 && !this.root.contains(e.target as Node)) {
        this.closeCard();
        this.hover(-1);
      }
    });
    addEventListener('resize', () => {
      if (this.selected >= 0) this.positionCard();
    });

    this.root.addEventListener('keydown', (e) => {
      if (choices.open) return;
      if (this.playState) {
        // 往下读接管年轮时，回放的按键先不起作用（回到上面再用）
        if (this.scrubbing || e.altKey || e.ctrlKey || e.metaKey) return;
        const s = this.playState;
        const slider = (e.target as Element).hasAttribute('data-player-bar');
        if (e.key === 'Escape') this.stop();
        else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || (slider && (e.key === 'ArrowUp' || e.key === 'ArrowDown'))) {
          e.preventDefault();
          this.seek(s.t / s.plan.total + (e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 0.05 : -0.05));
        } else if (slider && (e.key === 'Home' || e.key === 'End')) {
          e.preventDefault();
          this.seek(e.key === 'Home' ? 0 : 1);
        } else if (e.key === ' ' && (e.target === this.root || slider)) {
          e.preventDefault();
          this.play();
        }
        return;
      }
      if (e.key === 'Escape' && this.selected >= 0) {
        this.closeCard();
        this.announceClosed();
        this.root.focus({ preventScroll: true });
        return;
      }
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const list = this.active;
      if (!list.length) return;
      const pos = list.indexOf(this.hovered);
      let next = -2;
      // 还没指向任何一件时，方向键先落在最近的一件（今天这头），再往回逐件看
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = list[pos < 0 ? list.length - 1 : Math.min(list.length - 1, pos + 1)];
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = list[pos < 0 ? list.length - 1 : Math.max(0, pos - 1)];
      else if (e.key === 'Home') next = list[0];
      else if (e.key === 'End') next = list[list.length - 1];
      else if (e.key === 'PageDown' || e.key === 'PageUp') {
        // 跳一圈（一年）：落到离一年后（前）最近的那件事
        const from = pos < 0 ? (e.key === 'PageDown' ? -1 : list.length) : pos;
        const day = from >= 0 && from < list.length ? this.data[list[from]].d : e.key === 'PageDown' ? -Infinity : Infinity;
        const goal = day + (e.key === 'PageDown' ? 365 : -365);
        const ahead = e.key === 'PageDown' ? list.slice(from + 1) : list.slice(0, Math.max(0, from)).reverse();
        let best = ahead[0] ?? list[from];
        for (const i of ahead) if (Math.abs(this.data[i].d - goal) < Math.abs(this.data[best].d - goal)) best = i;
        next = best ?? -2;
      } else if (e.key === 'Escape') next = -1;
      else if (e.key === 'Enter' && this.hovered >= 0 && e.target === this.root) {
        e.preventDefault();
        if (this.locate?.(this.data[this.hovered].id)) return;
        this.select(this.hovered);
        // 用键盘打开的卡片，焦点跟进去，Tab 能走到卡片里的链接
        if (this.card && !this.card.hidden) this.card.focus({ preventScroll: true });
        return;
      }
      if (next === -2) return;
      e.preventDefault();
      if (this.hasSelection && next >= 0) {
        if (next !== this.selected) this.select(next);
        return;
      }
      this.hover(next);
      if (next >= 0 && this.live) {
        const b = this.data[next];
        this.live.textContent = t({ zh: `${b.dt}，${b.t}，${b.c}${b.k ? '，里程碑' : ''}`, en: `${b.dt}, ${b.t}, ${b.c}${b.k ? ', milestone' : ''}` });
      }
    });
    this.root.addEventListener('focusout', (e) => {
      if (!this.playState && !this.root.contains(e.relatedTarget as Node) && this.selected < 0) this.hover(-1);
    });
  }

  private bindPlayer() {
    const player = this.root.querySelector<HTMLElement>('[data-player]');
    if (!player) return;
    const bar = player.querySelector<HTMLElement>('[data-player-bar]')!;
    const fill = bar.querySelector<HTMLElement>('i')!;
    const toggle = player.querySelector<HTMLButtonElement>('[data-player-toggle]')!;
    toggle.addEventListener('click', () => this.play());
    player.querySelector('[data-player-stop]')!.addEventListener('click', () => this.stop());
    const seekTo = (e: PointerEvent) => {
      const r = bar.getBoundingClientRect();
      if (r.width) this.seek((e.clientX - r.left) / r.width);
    };
    bar.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button !== 0 || this.dragging !== null) return;
      this.dragging = e.pointerId;
      this.schedulePlayback();
      bar.setPointerCapture(e.pointerId);
      seekTo(e);
    });
    bar.addEventListener('pointermove', (e) => {
      if (this.dragging === e.pointerId) seekTo(e);
    });
    bar.addEventListener('lostpointercapture', (e) => {
      if (this.dragging !== e.pointerId) return;
      this.dragging = null;
      this.schedulePlayback();
    });
    // 键盘交给年轮统一处理，避免同一次按键在滑杆与年轮上各前进一次。
    this.onProgress = (k, label) => {
      const percent = String(Math.round(k * 100));
      fill.style.width = `${(k * 100).toFixed(2)}%`;
      if (bar.getAttribute('aria-valuenow') !== percent) bar.setAttribute('aria-valuenow', percent);
      const description = `${percent}% · ${label}`;
      if (bar.getAttribute('aria-valuetext') !== description) bar.setAttribute('aria-valuetext', description);
    };
    this.on('play', () => {
      player.hidden = false;
      toggle.setAttribute('aria-label', this.playing ? t({ zh: '暂停', en: 'Pause' }) : t({ zh: '继续', en: 'Resume' }));
    });
    this.on('stop', () => {
      if (player.contains(document.activeElement)) this.root.focus({ preventScroll: true });
      player.hidden = true;
    });
  }
  private onProgress: (k: number, label: string) => void = () => {};

  // ---------- 详情卡 ----------
  select(i: number) {
    if (!this.card || i < 0) return;
    // 切换内容时，原来的链接会被替换。让焦点留在卡内，下一键仍能继续翻阅。
    if (this.card.contains(document.activeElement)) this.card.focus({ preventScroll: true });
    this.selected = i;
    this.hover(i);
    this.renderCard(i);
    this.card.scrollTop = 0;
    const b = this.data[i];
    if (this.live) this.live.textContent = t({ zh: `已打开：${b.dt}，${b.t}`, en: `Opened: ${b.dt}, ${b.t}` });
    if (!detailsMap) loadDetails(this.root.dataset.eventsUrl).then(() => {
      if (this.selected === i) this.renderCard(i);
    });
  }

  closeCard() {
    if (!this.card || this.selected < 0) return;
    this.selected = -1;
    this.card.hidden = true;
    if (this.pager) this.pager.hidden = true;
  }

  /** 读屏：用 Esc 或关闭按钮收起详情卡时说一声，不然播报区还停在“已打开” */
  private announceClosed() {
    if (this.live) this.live.textContent = t({ zh: '已关闭详情卡', en: 'Details closed' });
  }

  private renderCard(i: number) {
    const card = this.card!;
    const b = this.data[i];
    const d = detailsMap?.get(b.id);
    const set = (sel: string, text: string) => {
      const el = card.querySelector<HTMLElement>(sel)!;
      el.textContent = text;
      return el;
    };
    set('.sp-card-date', `${b.dt} · ${dayName(lang, b.d, true)}`).classList.toggle('is-core', !!b.k);
    set('.sp-card-title', b.t);
    set('.sp-card-sum', d?.summary ?? (detailsFailed ? t({ zh: '详情没能加载，可以点下面的链接到大事记里看这一条。', en: 'The details didn’t load. Use the link below to read this entry in the timeline.' }) : '…'));
    const note = set('.sp-card-note', d?.note ?? '');
    note.hidden = !d?.note;
    const echoFig = card.querySelector<HTMLElement>('.sp-card-echo')!;
    echoFig.hidden = !d?.echo;
    if (d?.echo) {
      echoFig.querySelector<HTMLElement>('.sp-card-echo-q')!.textContent = d.echo.quote;
      const by = echoFig.querySelector<HTMLElement>('.sp-card-echo-by')!;
      const tag = document.createElement('span');
      tag.className = 'sp-card-echo-tag';
      tag.textContent = t({ zh: '当年回响', en: 'Echo' });
      const src = document.createElement('a');
      src.href = d.echo.source;
      src.target = '_blank';
      src.rel = 'noopener';
      src.textContent = `${d.echo.who} · ${d.echo.date.replaceAll('-', '.')} ↗`;
      by.replaceChildren(tag, src);
    }
    const chain = card.querySelector<HTMLElement>('.sp-card-chain')!;
    const rels = [
      ...(d?.prev ? [{ kind: t({ zh: '← 前序', en: '← Earlier' }), item: d.prev }] : []),
      ...(d?.next ?? []).map((nx) => ({ kind: t({ zh: '后续 →', en: 'Later →' }), item: nx })),
    ];
    chain.hidden = !rels.length;
    chain.replaceChildren(
      ...rels.map(({ kind, item }) => {
        const a = document.createElement('a');
        a.className = 'sp-card-chain-link';
        a.href = localePath(lang, `/chronicle/#e${item.id}`);
        const k = document.createElement('span');
        k.className = 'num';
        k.textContent = `${kind} · ${item.date.slice(0, 7).replace('-', '.')}`;
        const tt = document.createElement('span');
        tt.textContent = item.title;
        a.append(k, tt);
        a.addEventListener('click', (ev) => {
          if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
          const idx = this.data.findIndex((x) => x.id === item.id);
          const th = this.root.dataset.thread;
          if (idx >= 0 && (!th || this.data[idx].th.includes(th))) {
            ev.preventDefault();
            this.select(idx);
          }
        });
        return a;
      }),
    );
    // 日期考据与待核实：和大事记里的写法一样，一个小标签加一句说明；详情还没加载完时先藏着
    const labelled = (sel: string, label: string, text?: string) => {
      const el = card.querySelector<HTMLElement>(sel)!;
      el.hidden = !text;
      if (!text) return el.replaceChildren();
      const tag = document.createElement('b');
      tag.textContent = label;
      el.replaceChildren(tag, text);
    };
    labelled('.sp-card-datenote', t({ zh: '日期说明', en: 'Date note' }), d?.dateNote);
    labelled('.sp-card-verify', t({ zh: '待核实', en: 'Unverified' }), d?.verify);
    const meta = card.querySelector<HTMLElement>('.sp-card-meta')!;
    meta.replaceChildren();
    const link = (href: string, text: string, cls: string, external = false, title?: string) => {
      const a = document.createElement('a');
      a.href = href;
      a.textContent = text;
      a.className = cls;
      if (title) a.title = title;
      if (external) {
        a.target = '_blank';
        a.rel = 'noopener';
      }
      meta.append(a);
    };
    const tag = document.createElement('span');
    tag.className = 'sp-card-cat num';
    tag.textContent = b.k ? `${b.c} · ${t({ zh: '里程碑', en: 'Milestone' })}` : b.c;
    meta.append(tag);
    for (const th of b.th) link(localePath(lang, `/threads/${th}/`), this.threadTitles[th] ?? th, 'sp-card-thread');
    if (d?.video) {
      const v = d.video;
      const href = v.t ? `${v.url}${v.url.includes('?') ? '&' : '?'}t=${v.t}s` : v.url;
      link(href, `▶ ${v.t ? clock(v.t) + ' ' : ''}${v.label ?? t({ zh: '视频', en: 'Video' })}`, 'sp-card-video', true, v.title);
    }
    const sources = d?.sources ?? [];
    const labels = sourceLabels(sources, lang);
    sources.forEach((src, idx) => link(src, labels[idx], 'sp-card-src num', true, src));
    card.querySelector<HTMLAnchorElement>('.sp-card-more')!.href = localePath(lang, `/chronicle/#e${b.id}`);
    const locate = card.querySelector<HTMLAnchorElement>('[data-sp-locate]');
    if (locate) locate.href = `#t-e${b.id}`;
    card.hidden = false;
    this.positionCard();
  }

  /** 刊头宽屏借用导语栏，卡片仍在年轮内，保留键盘顺序。其他年轮就近展开，窄屏用抽屉。 */
  private positionCard() {
    const card = this.card!;
    const i = this.selected;
    if (i < 0) return;
    const aside = matchMedia('(min-width: 1024px)').matches
      && this.root.closest('.mast:not(.is-reading)')?.querySelector('.mast-text');
    card.classList.toggle('sp-card--aside', !!aside);
    const sheet = !aside && matchMedia('(max-width: 640px), (hover: none)').matches;
    card.classList.toggle('sp-card--sheet', sheet);
    if (this.pager) {
      const pos = this.active.indexOf(i);
      this.pager.hidden = !aside || pos < 0;
      this.pager.querySelector('[data-sp-position]')!.textContent = `${pos + 1} / ${this.active.length}`;
      // 到达首尾仍保留焦点，反向按键可继续浏览。
      this.pager.querySelectorAll<HTMLButtonElement>('[data-sp-step]').forEach(button => {
        button.setAttribute('aria-disabled', String(this.active[pos + Number(button.dataset.spStep)] === undefined));
      });
    }
    if (aside) {
      const column = aside.getBoundingClientRect();
      card.style.left = `${column.left - this.root.getBoundingClientRect().left}px`;
      card.style.width = `${column.width}px`;
      card.style.top = '';
      return;
    }
    card.style.width = '';
    if (sheet) {
      card.style.left = card.style.top = '';
      return;
    }
    const b = this.data[i];
    const ctm = this.svg.getScreenCTM()!;
    const fig = this.root.getBoundingClientRect();
    const bx = b.x * ctm.a + ctm.e - fig.left;
    const by = b.y * ctm.d + ctm.f - fig.top;
    const w = card.offsetWidth;
    const h = card.offsetHeight;
    const gap = 22;
    let left = b.x > 0 ? bx - w - gap : bx + gap;
    left = Math.max(-40, Math.min(fig.width - w + 40, left));
    const top = Math.max(0, Math.min(fig.height - h, by - h / 2));
    card.style.left = `${left}px`;
    card.style.top = `${top}px`;
  }

  hoverById(id: number) {
    if (this.playState) return;
    this.hover(this.data.findIndex((b) => b.id === id));
  }

  hover(i: number) {
    // 详情打开时锁住同一件事，经过别的珠子不会改变圆心与指针。
    if (this.hasSelection) i = this.selected;
    if (i === this.hovered) return;
    if (i >= 0 && this.introRaf) {
      // 键盘可在开场动画结束前跳到最后一件，不能让选中的珠子仍处于未绘制状态。
      cancelAnimationFrame(this.introRaf);
      this.introRaf = 0;
      this.finishGrowth();
    }
    this.hovered = i;
    if (i < 0) {
      // 选了“你的那一天”时，鼠标离开珠子后回到那一天
      if (this.pickState) return this.drawPick();
      // 往下读时，鼠标离开珠子后回到正在读的那件事
      if (this.scrubbing && this.markIdx >= 0) return this.drawMark();
      this.hoverG.classList.remove('on');
      this.showCenter(null);
      this.emit('hover');
      return;
    }
    const b = this.data[i];
    const a = Math.atan2(b.x, -b.y);
    const r0 = R0 - 10;
    this.hand.setAttribute('x1', (r0 * Math.sin(a)).toFixed(1));
    this.hand.setAttribute('y1', (-r0 * Math.cos(a)).toFixed(1));
    this.hand.setAttribute('x2', String(b.x));
    this.hand.setAttribute('y2', String(b.y));
    this.ring.setAttribute('cx', String(b.x));
    this.ring.setAttribute('cy', String(b.y));
    this.ring.setAttribute('r', String(b.r + 6));
    this.hoverG.classList.remove('is-mark');
    this.hoverG.classList.add('on');
    this.showCenter(b);
    this.emit('hover');
  }

  private showCenter(b: BeadData | null) {
    if (!b) {
      this.centerEvent.hidden = true;
      this.centerDefault.hidden = false;
      return;
    }
    const date = this.centerEvent.querySelector<HTMLElement>('.sp-ev-date')!;
    date.textContent = b.dt;
    date.classList.toggle('is-core', !!b.k);
    this.centerEvent.querySelector('.sp-ev-title')!.textContent = b.t;
    this.centerEvent.querySelector('.sp-ev-meta')!.textContent = `${dayName(lang, b.d)} · ${b.c}`;
    this.centerDefault.hidden = true;
    this.centerEvent.hidden = false;
  }

  // ---------- 生长：开场动画与回放共用 ----------
  private seenUpTo = -1;
  private eraMarkEls: SVGGElement[] | null = null;
  private renderDay(D: number) {
    this.eraMarkEls ??= [...this.root.querySelectorAll<SVGGElement>('[data-era-mark]')];
    for (const g of this.eraMarkEls) g.classList.toggle('is-future', Number(g.dataset.start) > D);
    this.track.setAttribute('d', trackPath(this.geo, 0, Math.max(0.5, D)));
    this.countEl.textContent = String(Math.round(D));
    // 回拖进度条、向上滚动时，只收回晚于当前日的珠子，避免整圈闪烁。
    while (this.seenUpTo >= 0 && this.data[this.seenUpTo].d > D) {
      this.beadEls[this.seenUpTo--].classList.remove('seen');
    }
    while (this.seenUpTo + 1 < this.data.length && this.data[this.seenUpTo + 1].d <= D) {
      this.seenUpTo++;
      this.beadEls[this.seenUpTo].classList.add('seen');
    }
  }
  private resetGrowth() {
    this.seenUpTo = -1;
    this.beadEls.forEach((b) => b.classList.remove('seen'));
    this.root.classList.add('is-drawing');
  }
  private finishGrowth() {
    this.eraMarkEls?.forEach((g) => g.classList.remove('is-future'));
    this.root.classList.remove('is-drawing');
    this.beadEls.forEach((b) => b.classList.remove('seen'));
    this.track.setAttribute('d', trackPath(this.geo, 0, this.today));
    this.countEl.textContent = String(this.countEl.hasAttribute('data-today-count') ? this.realToday : this.today);
    this.kickerEl.textContent = this.kickerText;
  }

  private introRaf = 0;

  intro() {
    if (reduceMotion()) return this.finishGrowth();
    this.resetGrowth();
    const start = performance.now() + 250;
    const dur = 2600;
    const step = (now: number) => {
      const k = Math.max(0, Math.min(1, (now - start) / dur));
      this.renderDay(easeInOut(k) * this.today);
      if (k < 1) this.introRaf = requestAnimationFrame(step);
      else {
        this.introRaf = 0;
        this.finishGrowth();
      }
    };
    this.introRaf = requestAnimationFrame(step);
  }

  // ---------- 一分钟回放：在里程碑停留 ----------
  get playing() {
    return !!this.playState && !this.playState.paused;
  }

  // 自动播放、暂停定位和逐年阅读结束后，共用同一帧的日期、事件与进度。
  private renderPlayback() {
    const s = this.playState;
    if (!s) return;
    const { day, dwell } = s.plan.at(s.t);
    const event = dwell >= 0 ? this.data[dwell] : null;
    const date = event?.dt || isoDot(day);
    this.renderDay(day);
    this.kickerEl.textContent = date;
    this.showCenter(event);
    this.onProgress(s.t / s.plan.total, event ? `${date} · ${event.t}` : date);
  }

  private tickPlayback = (now: number) => {
    const s = this.playState;
    if (!s || s.paused || this.dragging !== null) return;
    s.t = Math.min(s.plan.total, s.t + Math.max(0, Math.min(64, now - s.last)));
    s.last = now;
    this.renderPlayback();
    if (s.t >= s.plan.total) return this.stop();
    s.raf = requestAnimationFrame(this.tickPlayback);
  };

  // 拖动时让进度停在指尖，松手后沿用拖动前的播放状态。暂停不空跑动画帧。
  private schedulePlayback() {
    const s = this.playState;
    if (!s) return;
    cancelAnimationFrame(s.raf);
    s.last = performance.now();
    if (!s.paused && this.dragging === null) s.raf = requestAnimationFrame(this.tickPlayback);
  }

  play() {
    if (this.scrubbing) return;
    if (this.playState) {
      this.playState.paused = !this.playState.paused;
      this.schedulePlayback();
      this.root.classList.toggle('is-paused', this.playState.paused);
      this.emit('play');
      return;
    }
    if (this.introRaf) {
      cancelAnimationFrame(this.introRaf);
      this.introRaf = 0;
    }
    this.closeCard();
    this.pickState = null;
    this.clearMode();
    this.hover(-1);
    const plan = buildPlan(this.data, this.today);
    this.resetGrowth();
    this.root.classList.add('is-playing');
    this.playState = { raf: 0, t: 0, last: performance.now(), paused: false, plan };
    this.renderPlayback();
    this.schedulePlayback();
    this.emit('play');
  }

  // ---------- 外部驱动的生长：首页往下滚时，年轮从第 0 天长到今天 ----------
  private scrubDay = -1;
  get scrubbing() {
    return this.scrubDay >= 0;
  }
  /** 画到第 D 天；传 null 结束，年轮回到今天。前后来回滚都可以 */
  scrub(D: number | null) {
    if (D === null) {
      if (!this.scrubbing) return;
      this.scrubDay = -1;
      this.markIdx = -1;
      this.hoverG.classList.remove('on', 'is-mark');
      this.root.classList.remove('is-scrubbing');
      if (this.playState) {
        // 回放还暂停着：画回暂停的那一帧，和进度条对得上；点“继续回放”就从这里接着长
        this.renderPlayback();
      } else this.finishGrowth();
      this.emit('scrub-end');
      return;
    }
    if (!this.scrubbing) {
      this.emit('scrub-start');
      if (this.playState && !this.playState.paused) {
        this.playState.paused = true;
        this.schedulePlayback();
        this.root.classList.add('is-paused');
        this.emit('play');
      }
      if (this.introRaf) {
        cancelAnimationFrame(this.introRaf);
        this.introRaf = 0;
      }
      this.closeCard();
      this.pickState = null;
      this.clearMode();
      this.hover(-1);
      // 回放停在某件事上时中心是那件事：换回天数
      this.showCenter(null);
      this.markIdx = -1;
      this.resetGrowth();
      this.root.classList.add('is-scrubbing');
    }
    this.scrubDay = Math.max(0, D);
    this.renderDay(this.scrubDay);
    this.kickerEl.textContent = isoDot(this.scrubDay);
  }

  // ---------- 里程碑只决定光圈，圆心的天数与日期由同一个阅读进度决定 ----------
  private markIdx = -1;
  markScrub(id: number | null) {
    if (!this.scrubbing) return;
    this.markIdx = id === null ? -1 : this.data.findIndex((b) => b.id === id);
    this.drawMark();
  }
  private drawMark() {
    if (this.hasSelection) return;
    const i = this.markIdx;
    // 鼠标悬停过别的珠子时中心换成了那件事：回到天数 + 日期
    this.showCenter(null);
    if (i < 0) {
      this.hoverG.classList.remove('on', 'is-mark');
      return;
    }
    const b = this.data[i];
    this.ring.setAttribute('cx', String(b.x));
    this.ring.setAttribute('cy', String(b.y));
    this.ring.setAttribute('r', String(b.r + 7));
    this.hoverG.classList.add('on', 'is-mark');
    this.hovered = -1;
  }

  seek(fraction: number) {
    const s = this.playState;
    if (!s || this.scrubbing) return;
    s.t = Math.max(0, Math.min(1, fraction)) * s.plan.total;
    this.renderPlayback();
  }

  stop() {
    if (!this.playState) return;
    cancelAnimationFrame(this.playState.raf);
    this.playState = null;
    this.dragging = null;
    this.root.classList.remove('is-playing', 'is-paused');
    this.onProgress(0, isoDot(0));
    this.showCenter(null);
    this.finishGrowth();
    this.emit('stop');
  }
}

interface PlayPlan {
  total: number;
  at(t: number): { day: number; dwell: number };
}

function isoDot(day: number) {
  return dotDate(isoOfDay(Math.round(day)));
}

/** 匀速前进，遇到里程碑停留 1 秒；整段约 50 秒 */
function buildPlan(data: BeadData[], today: number): PlayPlan {
  const DWELL = 1000;
  const MOVE_TOTAL = 21000;
  const v = today / MOVE_TOTAL;
  type Seg = { t0: number; t1: number; d0: number; d1: number; dwell: number };
  const segs: Seg[] = [];
  let t = 0;
  let d = 0;
  data.forEach((b, i) => {
    if (!b.k) return;
    const mv = (b.d - d) / v;
    if (mv > 0) segs.push({ t0: t, t1: t + mv, d0: d, d1: b.d, dwell: -1 });
    t += Math.max(0, mv);
    segs.push({ t0: t, t1: t + DWELL, d0: b.d, d1: b.d, dwell: i });
    t += DWELL;
    d = b.d;
  });
  const mv = (today - d) / v;
  segs.push({ t0: t, t1: t + mv, d0: d, d1: today, dwell: -1 });
  t += mv;
  return {
    total: t,
    at(time: number) {
      const s = segs.find((x) => time < x.t1) ?? segs[segs.length - 1];
      const u = s.t1 > s.t0 ? Math.min(1, (time - s.t0) / (s.t1 - s.t0)) : 1;
      return { day: s.d0 + (s.d1 - s.d0) * u, dwell: s.dwell };
    },
  };
}

const registry = new WeakMap<HTMLElement, Spiral>();

export function initSpirals() {
  document.querySelectorAll<HTMLElement>('[data-spiral]').forEach((el) => {
    if (!registry.has(el)) registry.set(el, new Spiral(el));
  });
}

export function getSpiral(el: Element | null): Spiral | undefined {
  if (!el) return undefined;
  initSpirals();
  return registry.get(el as HTMLElement);
}
