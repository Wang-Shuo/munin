// 图表悬停与触屏点按：最近点吸附 + 提示框。提示只是增强，所有数值都在下方数据表里。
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
    const clearAll: (() => void)[] = [];

    chart.querySelectorAll<SVGSVGElement>('svg[data-points]').forEach((svg) => {
      const all: HoverPoint[] = JSON.parse(svg.dataset.points || '[]');
      const ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      ring.setAttribute('class', 'c-hover-ring');
      ring.setAttribute('r', '8');
      ring.style.display = 'none';
      svg.appendChild(ring);
      let active: HoverPoint | null = null;

      const show = (p: HoverPoint | null) => {
        active = p;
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
      clearAll.push(() => show(null));

      const findNearest = (e: PointerEvent) => {
        // 只在当前可见的那组数据里找（价格图有输入 / 输出两组）
        const group = chart.dataset.group;
        const pts = group ? all.filter((p) => !p.g || p.g === group) : all;
        const pt = svg.createSVGPoint();
        pt.x = e.clientX;
        pt.y = e.clientY;
        const loc = pt.matrixTransform(svg.getScreenCTM()!.inverse());
        let best: HoverPoint | null = null;
        let bestD = e.pointerType === 'touch' ? 60 : 46;
        for (const p of pts) {
          const d = Math.hypot(p.x - loc.x, (p.y - loc.y) * 0.6);
          if (d < bestD) {
            bestD = d;
            best = p;
          }
        }
        return best;
      };

      svg.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        show(findNearest(e));
      });
      svg.addEventListener('pointerdown', (e) => {
        if (e.pointerType !== 'touch') return;
        const hit = findNearest(e);
        // 再次点同一数据点或点空白处时收起提示
        show(hit && hit === active ? null : hit);
      });
      svg.addEventListener('pointerleave', (e) => {
        if (e.pointerType !== 'touch') show(null);
      });
    });

    // 触屏点图表外部时收起提示框
    document.addEventListener('pointerdown', (e) => {
      if (!tip.hidden && !chart.contains(e.target as Node)) clearAll.forEach((fn) => fn());
    });

    // 输入 / 输出切换
    chart.querySelectorAll<HTMLButtonElement>('[data-group-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        chart.dataset.group = btn.dataset.groupBtn;
        chart.querySelectorAll('[data-group-btn]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        clearAll.forEach((fn) => fn());
      });
    });
  });
}
