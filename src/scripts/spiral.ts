// 年轮的浏览器端控制器：悬停 / 键盘浏览、线索与年份高亮、开场生长动画、一分钟回放。
import { anniversaryOffset, todayDay } from '../lib/dates';
import { makeGeo, polar, R0, trackPath, type Geo } from '../lib/spiral';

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
  sources: string[];
}
let detailsMap: Map<number, EventDetail> | null = null;
let detailsPromise: Promise<void> | null = null;
function loadDetails() {
  detailsPromise ??= fetch('/data/events.json')
    .then((r) => r.json() as Promise<EventDetail[]>)
    .then((list) => {
      detailsMap = new Map(list.map((e) => [e.id, e]));
    })
    .catch(() => {
      detailsPromise = null;
    });
  return detailsPromise;
}
const clock = (t: number) => {
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const sec = String(t % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
};
const host = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, '');
  } catch {
    return u;
  }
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
  private anniv: number;
  private kickerText: string;
  private active: number[] = [];
  private hovered = -1;
  private selected = -1;
  private card: HTMLElement | null;
  private threadTitles: Record<string, string>;
  private playState: { raf: number; t: number; last: number; paused: boolean; plan: PlayPlan } | null = null;
  private pickState: PickState | null = null;
  private listeners: Record<string, ((s: Spiral) => void)[]> = {};

  constructor(root: HTMLElement) {
    this.root = root;
    this.svg = root.querySelector('svg')!;
    this.data = JSON.parse(root.querySelector('[data-sp-beads]')!.textContent || '[]');
    this.beadEls = [...root.querySelectorAll<SVGCircleElement>('.sp-bead')];
    this.track = root.querySelector('.sp-track')!;
    this.future = root.querySelector('.sp-future')!;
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
    this.threadTitles = JSON.parse(root.dataset.threadTitles || '{}');
    this.geo = makeGeo(Number(root.dataset.turns) * 365.25 - 1);
    this.anniv = Number(root.dataset.anniv);
    this.today = Math.min(todayDay(), this.anniv);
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

  on(evt: 'play' | 'stop', fn: (s: Spiral) => void) {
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
    this.future.setAttribute('d', trackPath(this.geo, this.today, this.anniv));
    const p = polar(this.geo, this.today);
    this.tip.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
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
    if (this.live) this.live.textContent = `${state.top}，${state.title}，${state.meta}`;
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
      const k = Math.min(1, (now - start) / dur);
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
      let bestD = 30;
      for (const i of this.active) {
        const b = this.data[i];
        const d = Math.hypot(b.x - p.x, b.y - p.y) - b.r;
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      return best;
    };

    this.svg.addEventListener('pointermove', (e) => {
      if (this.playState || e.pointerType === 'touch') return;
      const i = nearest(e);
      this.svg.style.cursor = i >= 0 ? 'pointer' : '';
      this.hover(i);
    });
    this.svg.addEventListener('pointerleave', () => {
      if (!this.playState) this.hover(this.selected);
    });
    this.svg.addEventListener('click', (e) => {
      if (this.playState) return;
      const i = nearest(e);
      if (i < 0) {
        this.closeCard();
        return this.hover(-1);
      }
      this.select(i);
    });
    this.card?.querySelector('[data-sp-card-close]')?.addEventListener('click', () => {
      this.closeCard();
      this.hover(-1);
      this.root.focus({ preventScroll: true });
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
      if (this.playState) {
        if (e.key === 'Escape') this.stop();
        return;
      }
      if (e.key === 'Escape' && this.selected >= 0) {
        this.closeCard();
        return;
      }
      const list = this.active;
      if (!list.length) return;
      const pos = list.indexOf(this.hovered);
      let next = -2;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = list[pos < 0 ? 0 : Math.min(list.length - 1, pos + 1)];
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = list[pos < 0 ? list.length - 1 : Math.max(0, pos - 1)];
      else if (e.key === 'Home') next = list[0];
      else if (e.key === 'End') next = list[list.length - 1];
      else if (e.key === 'Escape') next = -1;
      else if (e.key === 'Enter' && this.hovered >= 0) {
        e.preventDefault();
        this.select(this.hovered);
        return;
      }
      if (next === -2) return;
      e.preventDefault();
      this.hover(next);
      if (next >= 0 && this.live) {
        const b = this.data[next];
        this.live.textContent = `${b.dt}，${b.t}，${b.c}${b.k ? '，里程碑' : ''}`;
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
      this.seek((e.clientX - r.left) / r.width);
    };
    bar.addEventListener('pointerdown', (e) => {
      seekTo(e);
      bar.setPointerCapture(e.pointerId);
    });
    bar.addEventListener('pointermove', (e) => {
      if (bar.hasPointerCapture(e.pointerId)) seekTo(e);
    });
    bar.addEventListener('keydown', (e) => {
      const s = this.playState;
      if (!s) return;
      if (e.key === 'ArrowRight') this.seek(s.t / s.plan.total + 0.05);
      else if (e.key === 'ArrowLeft') this.seek(s.t / s.plan.total - 0.05);
      else return;
      e.preventDefault();
    });
    this.onProgress = (k) => {
      fill.style.width = `${(k * 100).toFixed(2)}%`;
      bar.setAttribute('aria-valuenow', String(Math.round(k * 100)));
    };
    this.on('play', () => {
      player.hidden = false;
      toggle.setAttribute('aria-label', this.playing ? '暂停' : '继续');
    });
    this.on('stop', () => {
      player.hidden = true;
    });
  }
  private onProgress: (k: number) => void = () => {};

  // ---------- 详情卡 ----------
  select(i: number) {
    if (!this.card || i < 0) return;
    this.selected = i;
    this.hovered = -1; // 强制刷新：中心回到计数器，详情交给卡片
    this.hover(i);
    this.renderCard(i);
    const b = this.data[i];
    if (this.live) this.live.textContent = `已打开：${b.dt}，${b.t}`;
    loadDetails().then(() => {
      if (this.selected === i) this.renderCard(i);
    });
  }

  closeCard() {
    if (!this.card || this.selected < 0) return;
    this.selected = -1;
    this.card.hidden = true;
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
    set('.sp-card-date', `${b.dt} · ${b.d === 0 ? '起点' : `第 ${b.d} 天`}`).classList.toggle('is-core', !!b.k);
    set('.sp-card-title', b.t);
    set('.sp-card-sum', d?.summary ?? '…');
    const note = set('.sp-card-note', d?.note ?? '');
    note.hidden = !d?.note;
    const meta = card.querySelector<HTMLElement>('.sp-card-meta')!;
    meta.replaceChildren();
    const link = (href: string, text: string, cls: string, external = false) => {
      const a = document.createElement('a');
      a.href = href;
      a.textContent = text;
      a.className = cls;
      if (external) {
        a.target = '_blank';
        a.rel = 'noopener';
      }
      meta.append(a);
    };
    const tag = document.createElement('span');
    tag.className = 'sp-card-cat num';
    tag.textContent = b.k ? `${b.c} · 里程碑` : b.c;
    meta.append(tag);
    for (const th of b.th) link(`/threads/${th}/`, this.threadTitles[th] ?? th, 'sp-card-thread');
    if (d?.video) {
      const v = d.video;
      const href = v.t ? `${v.url}${v.url.includes('?') ? '&' : '?'}t=${v.t}s` : v.url;
      link(href, `▶ ${v.t ? clock(v.t) + ' ' : ''}${v.label ?? '视频'}`, 'sp-card-video', true);
    }
    for (const src of d?.sources ?? []) link(src, host(src), 'sp-card-src num', true);
    card.querySelector<HTMLAnchorElement>('.sp-card-more')!.href = `/chronicle/#e${b.id}`;
    card.hidden = false;
    this.positionCard();
  }

  /** 宽屏：贴在珠子旁边、朝年轮外侧打开；窄屏：底部抽屉 */
  private positionCard() {
    const card = this.card!;
    const i = this.selected;
    if (i < 0) return;
    const sheet = matchMedia('(max-width: 640px), (hover: none)').matches;
    card.classList.toggle('sp-card--sheet', sheet);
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
    if (i < 0 && this.selected >= 0 && !this.playState) i = this.selected;
    if (i === this.hovered) return;
    this.hovered = i;
    if (i < 0) {
      // 选了“你的那一天”时，鼠标离开珠子后回到那一天
      if (this.pickState) return this.drawPick();
      this.hoverG.classList.remove('on');
      this.showCenter(null);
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
    this.hoverG.classList.add('on');
    this.showCenter(i === this.selected ? null : b);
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
    this.centerEvent.querySelector('.sp-ev-meta')!.textContent = `第 ${b.d} 天 · ${b.c}`;
    this.centerDefault.hidden = true;
    this.centerEvent.hidden = false;
  }

  // ---------- 生长：开场动画与回放共用 ----------
  private seenUpTo = -1;
  private renderDay(D: number) {
    this.track.setAttribute('d', trackPath(this.geo, 0, Math.max(0.5, D)));
    this.countEl.textContent = String(Math.round(D));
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
    this.root.classList.remove('is-drawing');
    this.beadEls.forEach((b) => b.classList.remove('seen'));
    this.track.setAttribute('d', trackPath(this.geo, 0, this.today));
    this.countEl.textContent = String(this.today);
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

  play() {
    if (this.playState) {
      this.playState.paused = !this.playState.paused;
      this.playState.last = performance.now();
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
    const step = (now: number) => {
      const s = this.playState;
      if (!s) return;
      if (!s.paused) {
        s.t += Math.min(64, now - s.last);
        const { day, dwell } = s.plan.at(s.t);
        this.renderDay(day);
        if (dwell >= 0) {
          this.showCenter(this.data[dwell]);
        } else {
          this.showCenter(null);
          this.kickerEl.textContent = isoDot(day);
        }
        this.onProgress(Math.min(1, s.t / s.plan.total));
        if (s.t >= s.plan.total) return this.stop();
      }
      s.last = now;
      s.raf = requestAnimationFrame(step);
    };
    this.playState.raf = requestAnimationFrame(step);
    this.emit('play');
  }

  seek(fraction: number) {
    const s = this.playState;
    if (!s) return;
    s.t = Math.max(0, Math.min(1, fraction)) * s.plan.total;
    this.seenUpTo = -1;
    this.beadEls.forEach((b) => b.classList.remove('seen'));
  }

  stop() {
    if (!this.playState) return;
    cancelAnimationFrame(this.playState.raf);
    this.playState = null;
    this.root.classList.remove('is-playing', 'is-paused');
    this.onProgress(0);
    this.showCenter(null);
    this.finishGrowth();
    this.emit('stop');
  }
}

interface PlayPlan {
  total: number;
  at(t: number): { day: number; dwell: number };
}

const EPOCH = Date.UTC(2022, 10, 30);
function isoDot(day: number) {
  return new Date(EPOCH + Math.round(day) * 86_400_000).toISOString().slice(0, 10).replaceAll('-', '.');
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
