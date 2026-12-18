// 每张图使用自己的查询参数，同时保留日期标记、语言切换与浏览历史。
export function bindMetric(chart: HTMLElement, onChange: () => void) {
  const key = chart.querySelector<HTMLElement>('[data-metric]')?.dataset.metric;
  const buttons = [...chart.querySelectorAll<HTMLButtonElement>('[data-group-btn]')];
  if (!key || !buttons.length) return;
  const scope = chart.closest('.dt-sec, .ds, .emb, [data-thread-chart]');
  const select = (button: HTMLButtonElement, write: boolean) => {
    const value = button.dataset.groupBtn!;
    chart.dataset.group = value;
    scope?.querySelectorAll<HTMLElement>('[data-reading]').forEach(el => {
      el.hidden = el.dataset.reading !== value;
    });
    if (scope?.matches('.dt-sec')) {
      document.querySelectorAll<SVGSVGElement>(`[data-preview="${scope.id}"] [data-series]`).forEach(svg => {
        svg.toggleAttribute('hidden', svg.dataset.series !== value);
      });
    }
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    chart.dispatchEvent(new CustomEvent('munin:group-change', { detail: { write } }));
    if (write && scope) window.dispatchEvent(new Event('munin:metric-change'));
    onChange();
  };
  const restore = () => {
    const value = new URLSearchParams(location.search).get(key);
    select(buttons.find(b => b.dataset.groupBtn === value) ?? buttons[0], false);
  };
  restore();
  if (scope) {
    window.addEventListener('popstate', restore);
    window.addEventListener('munin:pair-change', event => {
      if ((event as CustomEvent<string>).detail === key) restore();
    });
  }
  buttons.forEach(button => button.addEventListener('click', () => select(button, true)));
}
