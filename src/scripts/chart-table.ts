import { docLang } from '../i18n';

// 行号始终指向源表，不能用当前 SVG 经筛选、按位置排序后的点序号代替。
export function bindChartTable(chart: HTMLElement) {
  const table = chart.querySelector<HTMLDetailsElement>('.chart-table')!;
  const rows = [...table.querySelectorAll<HTMLTableRowElement>('[data-table-row]')];
  const count = table.querySelector<HTMLElement>('[data-table-count]')!;
  const toggle = table.querySelector<HTMLButtonElement>('[data-table-toggle]')!;
  const locate = table.querySelector<HTMLButtonElement>('[data-locate-row]')!;
  const zh = docLang() === 'zh';
  const arc = chart.querySelector('[data-metric="arc"]');
  const compact = !arc && rows.length > 6;
  let expanded = false;
  let selected: number | undefined;
  let group: string | undefined;
  let matching = new Set<number>();

  const render = () => {
    // 短表直接对照。长表起初读最近三期，选中数据后保留其前后记录。
    const begin = Math.max(0, Math.min(rows.length - 3, (selected ?? rows.length) - 1));
    let shown = 0;
    rows.forEach((row, index) => {
      const include = arc ? matching.has(index) : !compact || (index >= begin && index < begin + 3);
      row.hidden = !expanded && !include;
      if (!row.hidden) shown++;
      if (index === selected) row.setAttribute('aria-current', 'true');
      else row.removeAttribute('aria-current');
    });
    const scope = expanded ? '' : arc ? `≥ ${group}% · ` : compact ? (zh ? '预览 ' : 'Preview ') : '';
    count.textContent = scope + (shown === rows.length ? String(shown) : `${shown} / ${rows.length}`);
    locate.hidden = selected === undefined;
    toggle.hidden = !compact && !arc;
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.textContent = !expanded
      ? zh ? `全部 ${rows.length} 条` : `Show all ${rows.length}`
      : arc ? (zh ? `只看 ≥ ${group}%` : `Only ≥ ${group}%`)
      : zh ? '收起完整表' : 'Show fewer rows';
  };
  toggle.addEventListener('click', () => {
    expanded = !expanded;
    render();
  });
  // 只有主动要求定位时才滚动和移交焦点。读数、切换门槛不打断当前阅读位置。
  locate.addEventListener('click', () => {
    if (selected === undefined) return;
    const row = rows[selected];
    row.tabIndex = -1;
    row.focus({ preventScroll: true });
    row.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
  });
  return (row: number | undefined, points: { row: number }[], tableOnly: boolean) => {
    if (arc && group !== chart.dataset.group) {
      group = chart.dataset.group;
      matching = new Set(points.map(p => p.row));
      expanded = false;
    }
    selected = row !== undefined && rows[row] ? row : undefined;
    render();
    if (tableOnly) table.open = true;
  };
}
