// 每张图使用自己的查询参数，同时保留日期标记、语言切换与浏览历史。
export function bindMetric(chart: HTMLElement, onChange: () => void) {
  const key = chart.querySelector<HTMLElement>('[data-metric]')?.dataset.metric;
  const buttons = [...chart.querySelectorAll<HTMLButtonElement>('[data-group-btn]')];
  if (!key || !buttons.length) return;
  const scope = chart.closest('.dt-sec, .ds, .emb, [data-thread-chart]');
  const links = scope?.querySelectorAll<HTMLAnchorElement>('[data-chart-link]');
  const copies = [...chart.querySelectorAll<HTMLButtonElement>('[data-copy-url]')].map(button => ({
    button, url: button.dataset.copyUrl!, template: button.dataset.copy!,
  }));
  const select = (button: HTMLButtonElement, write: boolean) => {
    const value = button.dataset.groupBtn!;
    const update = (url: URL) => {
      if (button === buttons[0]) url.searchParams.delete(key);
      else url.searchParams.set(key, value);
      return url;
    };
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
    links?.forEach(link => { link.href = update(new URL(link.href)).href; });
    for (const { button: copy, url, template } of copies) {
      const title = chart.dataset.exportTitle!;
      copy.dataset.copy = template.replace(url, update(new URL(url)).href)
        .replace(title, `${title} · ${button.textContent?.trim()}`);
    }
    if (write && scope) {
      const url = update(new URL(location.href));
      if (scope.matches('.dt-sec')) url.hash = scope.id;
      history.replaceState(history.state, '', url);
      window.dispatchEvent(new Event('munin:metric-change'));
    }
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
