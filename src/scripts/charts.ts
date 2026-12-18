// 鼠标悬停用浮层，键盘、触屏逐点翻读共用图外的读数栏。
import { placeLabels } from './chart-layout';
import { bindMetric } from './chart-metric';

interface HoverPoint {
  x: number;
  y: number;
  ys?: number[];
  v: string;
  l: string;
  s: string;
  g?: string;
}

export function initCharts() {
  const inline = matchMedia('(max-width: 760px), (pointer: coarse)');
  const narrow = matchMedia('(max-width: 600px)');
  const nav = document.querySelector('.nav');
  const index = document.querySelector('.dt-toc');
  const topEdge = () => Math.max(nav?.getBoundingClientRect().bottom ?? 0,
    index && getComputedStyle(index).position === 'sticky' ? index.getBoundingClientRect().bottom : 0);

  document.querySelectorAll<HTMLElement>('[data-chart]').forEach((chart) => {
    if (chart.dataset.ready) return;
    chart.dataset.ready = '1';
    const tip = chart.querySelector<HTMLElement>('[data-chart-tip]')!;
    const body = chart.querySelector<HTMLElement>('.chart-body')!;
    const probe = chart.querySelector<HTMLElement>('.chart-probe')!;
    const range = chart.querySelector<HTMLInputElement>('[data-chart-range]');
    const ns = 'http://www.w3.org/2000/svg';
    const ring = document.createElementNS(ns, 'g');
    ring.setAttribute('class', 'c-hover-ring');
    let active: HoverPoint | null = null;
    let touch: PointerEvent | null = null;

    const clear = () => {
      active = null;
      touch = null;
      tip.hidden = true;
      tip.removeAttribute('data-floating');
      ring.remove();
    };

    const positionTip = () => {
      if (!active || !tip.hasAttribute('data-floating')) return;
      const dot = ring.firstElementChild!.getBoundingClientRect();
      const x = dot.left + dot.width / 2;
      const y = dot.top + dot.height / 2;
      const b = body.getBoundingClientRect();
      const half = tip.offsetWidth / 2;
      const height = tip.offsetHeight;
      const min = topEdge() + 6;
      const max = innerHeight - height - 6;
      const above = y - height - 14;
      const top = above < min ? y + 14 : above;
      tip.style.left = `${Math.max(half, Math.min(b.width - half, x - b.left))}px`;
      tip.style.top = `${Math.max(min, Math.min(top, max)) - b.top}px`;
    };

    const show = (svg: SVGSVGElement, point: HoverPoint | null, floating = false) => {
      if (!point) return clear();
      if (point === active && floating === tip.hasAttribute('data-floating')) return;
      active = point;
      // 月度图同列的每条线都参与读数，点中哪一条都能看到完整的一组。
      ring.replaceChildren(...(point.ys ?? [point.y]).map(y => {
        const circle = document.createElementNS(ns, 'circle');
        circle.setAttribute('cx', String(point.x));
        circle.setAttribute('cy', String(y));
        circle.setAttribute('r', '8');
        return circle;
      }));
      if (range) {
        range.value = String(visible()!.points().indexOf(point));
        range.setAttribute('aria-valuetext', [point.v, point.l, point.s].join(' · '));
      }
      svg.appendChild(ring);
      tip.querySelector('[data-tip-v]')!.textContent = point.v;
      tip.querySelector('[data-tip-l]')!.textContent = point.l;
      tip.querySelector('[data-tip-s]')!.textContent = point.s;
      tip.toggleAttribute('data-floating', floating);
      tip.hidden = false;
      positionTip();
    };

    const views = [...chart.querySelectorAll<SVGSVGElement>('svg[data-points]')].map(svg => {
      const all: HoverPoint[] = JSON.parse(svg.dataset.points || '[]');
      // 多条曲线按横轴合并，同一时刻仍能逐条查看。
      // 条形图从上到下读，时间序列从左到右读。
      if (!svg.hasAttribute('data-row-order')) all.sort((a, b) => a.x - b.x);
      const points = () => all.filter(p => !p.g || p.g === chart.dataset.group);
      const findNearest = (e: PointerEvent) => {
        const pt = svg.createSVGPoint();
        pt.x = e.clientX;
        pt.y = e.clientY;
        const loc = pt.matrixTransform(svg.getScreenCTM()!.inverse());
        let best: HoverPoint | null = null;
        let bestD = e.pointerType === 'touch' ? 36 : 46;
        for (const p of points()) {
          // 同一个月有多条曲线时，任一曲线都能唤起该月的联合读数。
          const dy = p.ys ? Math.min(...p.ys.map(y => Math.abs(y - loc.y))) : p.y - loc.y;
          const d = Math.hypot(p.x - loc.x, dy * 0.6);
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
        if (e.pointerType !== 'touch') return show(svg, findNearest(e), !inline.matches);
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
      svg.addEventListener('pointerleave', () => { if (tip.hasAttribute('data-floating')) clear(); });
      return { svg, points };
    });
    const visible = () => views.find(v => v.svg.getClientRects().length);
    const layout = () => {
      const view = visible();
      if (view) placeLabels(view.svg);
    };
    const step = (direction: number | 'Home' | 'End') => {
      const view = visible();
      if (!view) return;
      const list = view.points();
      if (!list.length) return;
      const i = active ? list.indexOf(active) : -1;
      const next = direction === 'Home' ? 0 : direction === 'End' ? list.length - 1
        : i === -1 ? (direction > 0 ? 0 : list.length - 1) : (i + direction + list.length) % list.length;
      show(view.svg, list[next]);
    };
    const jump = (i: number) => {
      const view = visible();
      if (view) show(view.svg, view.points()[i]);
    };
    range?.addEventListener('input', () => jump(range.valueAsNumber));
    range?.addEventListener('focus', () => jump(range.valueAsNumber));
    chart.querySelectorAll<HTMLButtonElement>('[data-chart-jump]').forEach(button => {
      button.addEventListener('click', () => jump(Number(button.dataset.chartJump)));
    });
    probe.querySelectorAll<HTMLButtonElement>('[data-chart-step]').forEach(button => {
      button.addEventListener('click', () => step(Number(button.dataset.chartStep)));
    });
    probe.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') step(e.key === 'ArrowLeft' ? -1 : 1);
      else if (e.key === 'Home' || e.key === 'End') step(e.key);
      else return;
      e.preventDefault();
    });

    document.addEventListener('pointerdown', e => {
      if ((active || touch) && !body.contains(e.target as Node)) clear();
    });
    chart.addEventListener('keydown', e => { if (e.key === 'Escape') clear(); });
    chart.addEventListener('focusin', e => {
      // 某些浏览器在 Tab 反向进入滚动表格时会忽略根元素的 scroll-padding。
      const target = e.target as Element;
      if (!target.matches(':focus-visible')) return;
      const top = target.getBoundingClientRect().top;
      const edge = topEdge() + 10;
      if (top < edge) window.scrollBy({ top: top - edge, behavior: 'instant' });
    });
    document.addEventListener('scroll', positionTip, { passive: true });
    window.addEventListener('resize', positionTip);
    narrow.addEventListener('change', () => { clear(); layout(); });
    inline.addEventListener('change', clear);
    bindMetric(chart, () => { clear(); layout(); });
    document.fonts.ready.then(layout);
  });
}
