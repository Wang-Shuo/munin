// 悬停只作预览。点按、滑块、键盘同时更新读数、来源表与可分享的选择。
import { placeLabels } from './chart-layout';
import { bindChartLinks } from './chart-links';
import { bindMetric } from './chart-metric';
import { bindChartTable } from './chart-table';

interface HoverPoint {
  x: number;
  y: number;
  ys?: number[];
  v: string;
  l: string;
  s: string;
  g?: string;
  row: number;
  month?: string;
  measure?: 'complete';
}

function readPoints(svg: SVGSVGElement) {
  const points: HoverPoint[] = JSON.parse(svg.dataset.points || '[]');
  points.forEach((point, i) => { point.row ??= svg.classList.contains('cap-svg') ? Math.floor(i / 3) : i; });
  if (!svg.hasAttribute('data-row-order')) points.sort((a, b) => a.x - b.x);
  return points;
}

function nearest(svg: SVGSVGElement, points: HoverPoint[], e: PointerEvent) {
  const matrix = svg.getScreenCTM();
  if (!matrix) return null;
  const pt = svg.createSVGPoint();
  pt.x = e.clientX;
  pt.y = e.clientY;
  const loc = pt.matrixTransform(matrix.inverse());
  let best: HoverPoint | null = null;
  let bestD = e.pointerType === 'touch' ? 36 : 46;
  for (const p of points) {
    // 同一个月有多条曲线时，任一曲线都能唤起该月的联合读数。
    const dy = p.ys ? Math.min(...p.ys.map(y => Math.abs(y - loc.y))) : p.y - loc.y;
    const d = Math.hypot(p.x - loc.x, dy * 0.6);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export function initCharts() {
  const inline = matchMedia('(max-width: 760px), (pointer: coarse)');
  const narrow = matchMedia('(max-width: 600px)');
  const nav = document.querySelector('.nav');
  const index = document.querySelector('.dt-toc');
  const topEdge = () => Math.max(nav?.getBoundingClientRect().bottom ?? 0, index?.getBoundingClientRect().bottom ?? 0);

  document.querySelectorAll<HTMLElement>('[data-chart]').forEach((chart) => {
    if (chart.dataset.ready) return;
    chart.dataset.ready = '1';
    bindChartLinks(chart);
    const syncTable = bindChartTable(chart);
    const tip = chart.querySelector<HTMLElement>('[data-chart-tip]')!;
    const tableHint = tip.querySelector<HTMLElement>('[data-tip-table]')!;
    const body = chart.querySelector<HTMLElement>('.chart-body')!;
    const probe = chart.querySelector<HTMLElement>('.chart-probe')!;
    const steps = probe.querySelectorAll<HTMLButtonElement>('[data-chart-step]');
    const status = probe.querySelector<HTMLElement>('[role=status]')!;
    const range = chart.querySelector<HTMLInputElement>('[data-chart-range]');
    const jumps = chart.querySelectorAll<HTMLButtonElement>('[data-chart-jump]');
    const metric = chart.querySelector<HTMLElement>('[data-metric]')?.dataset.metric;
    const section = chart.closest('.dt-sec');
    const ns = 'http://www.w3.org/2000/svg';
    const ring = document.createElementNS(ns, 'g');
    ring.setAttribute('class', 'c-hover-ring');
    ring.setAttribute('aria-hidden', 'true');
    const views = [...chart.querySelectorAll<SVGSVGElement>('svg[data-points]')].map(svg => {
      let all = readPoints(svg);
      return {
        svg,
        reload: () => { all = readPoints(svg); },
        points: () => all.filter(p => !p.g || p.g === chart.dataset.group),
      };
    });
    const visible = () => views.find(v => v.svg.getClientRects().length);
    const layout = () => {
      const view = visible();
      if (view) placeLabels(view.svg);
    };
    let selected: HoverPoint | null = null;
    let active: HoverPoint | null = null;
    let dismissed = false;
    let tableOnly = false;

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

    const draw = (svg: SVGSVGElement, point: HoverPoint | null, floating = false) => {
      const offPlot = tableOnly && point === selected;
      if (point === active && floating === tip.hasAttribute('data-floating') && offPlot === !tableHint.hidden) return;
      active = point;
      tip.toggleAttribute('data-floating', floating);
      tip.hidden = !point;
      if (!point) return ring.remove();
      const ys = point.ys ?? [point.y];
      ring.replaceChildren(...ys.map(y => {
        const circle = document.createElementNS(ns, 'circle');
        circle.setAttribute('cx', String(point.x));
        circle.setAttribute('cy', String(y));
        circle.setAttribute('r', '8');
        return circle;
      }));
      if (svg.dataset.baseline) {
        const line = document.createElementNS(ns, 'line');
        line.setAttribute('x1', String(point.x));
        line.setAttribute('x2', String(point.x));
        line.setAttribute('y1', String(Math.min(...ys)));
        line.setAttribute('y2', svg.dataset.baseline);
        ring.append(line);
      }
      tableHint.hidden = !offPlot;
      if (offPlot) ring.remove();
      else svg.appendChild(ring);
      tip.querySelector('[data-tip-v]')!.textContent = point.v;
      tip.querySelector('[data-tip-l]')!.textContent = point.l;
      tip.querySelector('[data-tip-s]')!.textContent = point.s;
      positionTip();
    };

    const missing = chart.querySelector<HTMLElement>('[data-point-missing]')!;
    const rows = [...chart.querySelectorAll<HTMLElement>('[data-point-id]')];
    const select = (point: HoverPoint | null, write = true) => {
      const view = visible();
      if (!view) return;
      if (write) missing.hidden = true;
      selected = point;
      dismissed = false;
      const list = view.points();
      const i = point ? list.indexOf(point) : -1;
      tableOnly = !!point && i === -1;
      const reading = point && [point.v, point.l, point.s].filter(Boolean).join(' · ');
      if (range && reading) {
        range.value = String(i);
        range.setAttribute('aria-valuetext', reading);
        steps.forEach(button => {
          const next = i + Number(button.dataset.chartStep);
          button.setAttribute('aria-disabled', String(next < 0 || next >= list.length));
        });
      }
      jumps.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.chartJump) === i)));
      if (point) chart.dataset.row = String(point.row);
      else delete chart.dataset.row;
      if (point?.month) chart.dataset.month = point.month;
      else delete chart.dataset.month;
      draw(view.svg, point);
      syncTable(point?.row ?? (metric === 'computer' ? list[0]?.row : undefined), list, tableOnly);
      chart.dispatchEvent(new CustomEvent('munin:chart-select', {
        bubbles: true,
        detail: { row: point?.row ?? -1, month: point?.month, measure: point?.measure, reading, write },
      }));
    };

    // month 在年鉴中仅属于用途图。通用 point 按稳定标识查找，且只对地址所指的图有效。
    const restore = () => {
      const list = visible()?.points();
      if (!list) return;
      const params = new URLSearchParams(location.search);
      let point: HoverPoint | undefined;
      let requested = false;
      if (range) {
        requested = params.has('month');
        point = list.find(p => p.month && p.month === params.get('month'));
      } else if (!section || location.hash === '#' + section.id) {
        requested = params.has('point');
        const id = params.get('point');
        const row = Number(rows.find(tr => tr.dataset.pointId === id)?.dataset.tableRow);
        const match = (p: HoverPoint) => p.row === row && (metric !== 'computer' ||
          p.measure === (params.get('measure') === 'complete' ? 'complete' : undefined));
        // 宽屏独有的交易在窄屏只列入表中。保留原来的读数与出处，不在空白处画圈。
        point = list.find(match) ?? views.flatMap(view => view.points()).find(match);
      }
      const initial = range ? list[Number(range.defaultValue)] : null;
      missing.hidden = !requested || !!point;
      select(point ?? initial, false);
    };
    const refresh = () => {
      const points = visible()?.points();
      if (!points) return;
      const prior = selected;
      const same = prior && (points.find(p => p.row === prior.row && p.v === prior.v)
        ?? points.find(p => p.row === prior.row) ?? prior);
      if (same) select(same, false);
      else restore();
      layout();
    };
    for (const { svg, points } of views) {
      let origin: PointerEvent | null = null;
      const reset = () => {
        origin = null;
        draw(svg, dismissed ? null : selected);
      };
      // 等手指离开才选点。滑动、捏合和被浏览器接管的手势都不触发。
      svg.addEventListener('pointerdown', e => {
        if (!e.isPrimary || e.button !== 0 || (e.target as Element).closest('a')) return reset();
        origin = e;
      });
      svg.addEventListener('pointermove', e => {
        if (origin && Math.hypot(e.clientX - origin.clientX, e.clientY - origin.clientY) > 8) origin = null;
        if (e.pointerType === 'touch') return;
        const hit = nearest(svg, points(), e);
        if (hit) {
          const same = selected && hit.x === selected.x && hit.y === selected.y;
          draw(svg, same ? selected : hit, !inline.matches);
        } else draw(svg, dismissed ? null : selected);
      });
      svg.addEventListener('pointerup', e => {
        if (!origin || origin.pointerId !== e.pointerId) return;
        const start = origin;
        origin = null;
        if (Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 8) return reset();
        const list = points();
        const hit = nearest(svg, list, e);
        if (!hit) return reset();
        // 同日同值的模型共享标记。再次点按时切换记录，仍按各自的行号生成链接。
        const matches = list.filter(p => p.x === hit.x && p.y === hit.y);
        const current = selected ? matches.indexOf(selected) : -1;
        select(matches[(current + 1) % matches.length]);
      });
      svg.addEventListener('pointercancel', reset);
      svg.addEventListener('pointerleave', reset);
    }
    const step = (direction: number | 'Home' | 'End') => {
      const list = visible()?.points();
      if (!list?.length) return;
      const i = selected ? list.indexOf(selected) : -1;
      const next = direction === 'Home' ? 0 : direction === 'End' ? list.length - 1
        : i === -1 ? (direction > 0 ? 0 : list.length - 1)
        : range ? Math.min(list.length - 1, Math.max(0, i + direction)) : (i + direction + list.length) % list.length;
      if (range && i === next && typeof direction === 'number') return;
      select(list[next]);
    };
    const jump = (i: number) => {
      const point = visible()?.points()[i];
      if (point) select(point);
    };
    range?.addEventListener('input', () => jump(range.valueAsNumber));
    range?.addEventListener('focus', () => {
      // 范围控件自带 aria-valuetext，读屏时避免状态栏再播报一遍。
      status.setAttribute('aria-live', 'off');
      const view = visible();
      if (view && selected) {
        dismissed = false;
        draw(view.svg, selected);
      }
    });
    range?.addEventListener('blur', () => status.removeAttribute('aria-live'));
    jumps.forEach(button => button.addEventListener('click', () => jump(Number(button.dataset.chartJump))));
    steps.forEach(button => {
      button.addEventListener('click', () => step(Number(button.dataset.chartStep)));
    });
    probe.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') step(e.key === 'ArrowLeft' ? -1 : 1);
      else if (e.key === 'Home' || e.key === 'End') step(e.key);
      else return;
      e.preventDefault();
    });
    chart.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      dismissed = true;
      const view = visible();
      if (view) draw(view.svg, null);
    });
    chart.addEventListener('focusin', e => {
      // 某些浏览器在 Tab 反向进入滚动表格时会忽略根元素的 scroll-padding。
      const target = e.target as Element;
      if (!target.matches(':focus-visible')) return;
      const top = target.getBoundingClientRect().top;
      const edge = topEdge() + 10;
      if (top < edge) window.scrollBy({ top: top - edge, behavior: 'instant' });
    });
    chart.addEventListener('munin:chart-refresh', () => {
      views.forEach(view => view.reload());
      refresh();
    });
    document.addEventListener('scroll', positionTip, { passive: true });
    window.addEventListener('resize', positionTip);
    narrow.addEventListener('change', refresh);
    inline.addEventListener('change', refresh);
    if (metric) bindMetric(chart, () => { restore(); layout(); });
    else {
      restore();
      window.addEventListener('popstate', restore);
    }
    document.fonts.ready.then(layout);
  });
}
