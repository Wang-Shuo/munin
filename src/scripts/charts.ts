// 图表悬停：最近点吸附 + 提示框。提示只是增强，所有数值都在下方数据表里。
interface HoverPoint {
  x: number;
  y: number;
  v: string;
  l: string;
  s: string;
  g?: string;
}

export function initCharts() {
  document.querySelectorAll<HTMLElement>('[data-chart]').forEach((chart) => {
    if (chart.dataset.ready) return;
    chart.dataset.ready = '1';
    const tip = chart.querySelector<HTMLElement>('[data-chart-tip]')!;
    const pressed = chart.querySelector<HTMLElement>('[data-group-btn][aria-pressed="true"]');
    if (pressed && !chart.dataset.group) chart.dataset.group = pressed.dataset.groupBtn;
    const body = chart.querySelector<HTMLElement>('.chart-body')!;

    chart.querySelectorAll<SVGSVGElement>('svg[data-points]').forEach((svg) => {
      const all: HoverPoint[] = JSON.parse(svg.dataset.points || '[]');
      const ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      ring.setAttribute('class', 'c-hover-ring');
      ring.setAttribute('r', '8');
      ring.style.display = 'none';
      svg.appendChild(ring);

      const show = (p: HoverPoint | null) => {
        if (!p) {
          tip.hidden = true;
          ring.style.display = 'none';
          return;
        }
        ring.setAttribute('cx', String(p.x));
        ring.setAttribute('cy', String(p.y));
        ring.style.display = '';
        tip.querySelector('[data-tip-v]')!.textContent = p.v;
        tip.querySelector('[data-tip-l]')!.textContent = p.l;
        tip.querySelector('[data-tip-s]')!.textContent = p.s;
        const ctm = svg.getScreenCTM()!;
        const b = body.getBoundingClientRect();
        const sx = p.x * ctm.a + ctm.e - b.left;
        const sy = p.y * ctm.d + ctm.f - b.top;
        tip.hidden = false;
        const half = tip.offsetWidth / 2;
        tip.style.left = `${Math.max(half, Math.min(b.width - half, sx))}px`;
        tip.style.top = `${sy}px`;
      };

      svg.addEventListener('pointermove', (e) => {
        // 只在当前可见的那组数据里找（价格图有输入 / 输出两组）
        const group = chart.dataset.group;
        const pts = group ? all.filter((p) => !p.g || p.g === group) : all;
        const pt = svg.createSVGPoint();
        pt.x = e.clientX;
        pt.y = e.clientY;
        const loc = pt.matrixTransform(svg.getScreenCTM()!.inverse());
        let best: HoverPoint | null = null;
        let bestD = 46;
        for (const p of pts) {
          const d = Math.hypot(p.x - loc.x, (p.y - loc.y) * 0.6);
          if (d < bestD) {
            bestD = d;
            best = p;
          }
        }
        show(best);
      });
      svg.addEventListener('pointerleave', () => show(null));
    });

    // 输入 / 输出切换
    chart.querySelectorAll<HTMLButtonElement>('[data-group-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        chart.dataset.group = btn.dataset.groupBtn;
        chart.querySelectorAll('[data-group-btn]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        tip.hidden = true;
      });
    });
  });
}
