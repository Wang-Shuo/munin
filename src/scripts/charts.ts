// 大屏悬停，触屏点选或逐点翻读。原始表始终可直接展开。
interface HoverPoint {
  x: number;
  y: number;
  v: string;
  l: string;
  s: string;
  g?: string;
}

export function initCharts() {
  const inline = matchMedia('(max-width: 760px), (pointer: coarse)');
  document.querySelectorAll<HTMLElement>('[data-chart]').forEach((chart) => {
    if (chart.dataset.ready) return;
    chart.dataset.ready = '1';
    const tip = chart.querySelector<HTMLElement>('[data-chart-tip]')!;
    const pressed = chart.querySelector<HTMLElement>('[data-group-btn][aria-pressed="true"]');
    if (pressed && !chart.dataset.group) chart.dataset.group = pressed.dataset.groupBtn;
    const body = chart.querySelector<HTMLElement>('.chart-body')!;
    const ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    ring.setAttribute('class', 'c-hover-ring');
    ring.setAttribute('r', '8');
    let active: HoverPoint | null = null;
    let touch: PointerEvent | null = null;

    const clear = () => {
      active = null;
      touch = null;
      tip.hidden = true;
      ring.remove();
    };

    const show = (svg: SVGSVGElement, point: HoverPoint | null) => {
      if (!point) return clear();
      if (point === active) return;
      active = point;
      ring.setAttribute('cx', String(point.x));
      ring.setAttribute('cy', String(point.y));
      svg.appendChild(ring);
      tip.querySelector('[data-tip-v]')!.textContent = point.v;
      tip.querySelector('[data-tip-l]')!.textContent = point.l;
      tip.querySelector('[data-tip-s]')!.textContent = point.s;
      tip.hidden = false;
      if (inline.matches) return;
      const ctm = svg.getScreenCTM()!;
      const b = body.getBoundingClientRect();
      const sx = point.x * ctm.a + ctm.e - b.left;
      const sy = point.y * ctm.d + ctm.f - b.top;
      const half = tip.offsetWidth / 2;
      tip.style.left = `${Math.max(half, Math.min(b.width - half, sx))}px`;
      tip.style.top = `${sy}px`;
    };

    const views = [...chart.querySelectorAll<SVGSVGElement>('svg[data-points]')].map(svg => {
      const all: HoverPoint[] = JSON.parse(svg.dataset.points || '[]');
      // 多条曲线按横轴合并，同一时刻仍能逐条查看。
      all.sort((a, b) => a.x - b.x);
      const points = () => all.filter(p => !p.g || p.g === chart.dataset.group);
      const findNearest = (e: PointerEvent) => {
        const pt = svg.createSVGPoint();
        pt.x = e.clientX;
        pt.y = e.clientY;
        const loc = pt.matrixTransform(svg.getScreenCTM()!.inverse());
        let best: HoverPoint | null = null;
        let bestD = e.pointerType === 'touch' ? 36 : 46;
        for (const p of points()) {
          const d = Math.hypot(p.x - loc.x, (p.y - loc.y) * 0.6);
          if (d < bestD) {
            bestD = d;
            best = p;
          }
        }
        return best;
      };

      // 等手指离开才选点。滑动、捏合和被浏览器接管的手势都不触发。
      svg.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'touch') return;
        if (!e.isPrimary || (e.target as Element).closest('a')) return clear();
        touch = e;
      });
      svg.addEventListener('pointermove', e => {
        if (e.pointerType !== 'touch') return show(svg, findNearest(e));
        if (touch && Math.hypot(e.clientX - touch.clientX, e.clientY - touch.clientY) > 8) clear();
      });
      svg.addEventListener('pointerup', e => {
        if (!touch || touch.pointerId !== e.pointerId) return;
        const origin = touch;
        touch = null;
        if (Math.hypot(e.clientX - origin.clientX, e.clientY - origin.clientY) > 8) return clear();
        const hit = findNearest(e);
        show(svg, hit === active ? null : hit);
      });
      svg.addEventListener('pointercancel', clear);
      svg.addEventListener('pointerleave', e => {
        if (e.pointerType !== 'touch' && !inline.matches) clear();
      });
      return { svg, points };
    });

    chart.querySelectorAll<HTMLButtonElement>('[data-chart-step]').forEach(button => {
      button.addEventListener('click', () => {
        const view = views.find(v => v.svg.getClientRects().length);
        if (!view) return;
        const list = view.points();
        if (!list.length) return;
        const step = Number(button.dataset.chartStep);
        const i = active ? list.indexOf(active) : step > 0 ? -1 : 0;
        show(view.svg, list[(i + step + list.length) % list.length]);
      });
    });

    document.addEventListener('pointerdown', e => {
      if ((active || touch) && !body.contains(e.target as Node)) clear();
    });
    chart.addEventListener('keydown', e => { if (e.key === 'Escape') clear(); });
    matchMedia('(max-width: 600px)').addEventListener('change', clear);
    inline.addEventListener('change', clear);

    chart.querySelectorAll<HTMLButtonElement>('[data-group-btn]').forEach(btn => {
      btn.addEventListener('click', () => {
        chart.dataset.group = btn.dataset.groupBtn;
        chart.querySelectorAll('[data-group-btn]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        clear();
      });
    });
  });
}
