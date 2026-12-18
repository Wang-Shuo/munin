import { docLang } from '../i18n';
import { linePath, r1 } from '../lib/chart';
import { compareEffort, rankedTopics, share, writingChange, type EffortPoint, type Shares, type Topic } from '../lib/chart-readings';

// 只接受服务端列出的选项。切换、分享和前进后退都从同一组控件读取数据。
function bindComparison(select: HTMLSelectElement, key: 'topic' | 'compare', render: (write: boolean) => void) {
  const chart = select.closest<HTMLElement>('[data-chart]')!;
  const initial = [...select.options].find(o => o.defaultSelected) ?? select.options[0];
  const update = (write: boolean) => {
    const value = select.value;
    const label = select.selectedOptions[0].text;
    chart.dataset[key] = value;
    chart.dataset[key + 'Label'] = key === 'topic' ? label : (docLang() === 'zh' ? '对照 ' : 'vs ') + label;
    render(write);
    chart.dispatchEvent(new CustomEvent('munin:comparison-change', { bubbles: true, detail: { key, value, write } }));
  };
  const restore = () => {
    const value = new URLSearchParams(location.search).get(key);
    select.value = [...select.options].find(o => o.value === value)?.value ?? initial.value;
    update(false);
  };
  select.addEventListener('change', () => update(true));
  window.addEventListener('popstate', restore);
  restore();
}

interface TopicPoint { x: number; ys: number[]; s: string; v: string }

export function initUsageComparison() {
  const lang = docLang();
  for (const select of document.querySelectorAll<HTMLSelectElement>('[data-usage-topic]')) {
    const chart = select.closest<HTMLElement>('[data-chart]')!;
    const values: Shares[] = JSON.parse(chart.querySelector<HTMLElement>('[data-topic-shares]')!.dataset.topicShares!);
    const legend = chart.querySelector<HTMLElement>('[data-legend="line-faint"]')!;
    legend.replaceChildren(legend.querySelector('i')!, select);
    select.hidden = false;
    const views = [...chart.querySelectorAll<SVGSVGElement>('svg[data-points]')].map(svg => ({
      svg, points: JSON.parse(svg.dataset.points!) as TopicPoint[],
    }));
    const table = chart.querySelector<HTMLTableElement>('.chart-table table')!;
    const rank = chart.querySelector<HTMLTableSectionElement>('.usage-rank tbody')!;
    const dates = chart.querySelectorAll<HTMLElement>('[data-topic-date]');
    const scope = chart.closest('.dt-sec, .ds');
    const showRank = (row: number) => {
      if (!values[row]) return;
      const date = views[0].points[row].v;
      const advice = share(values[row].guidance);
      const latest = views[0].points.at(-1)!.v;
      const lastShare = share(values.at(-1)!.guidance);
      scope?.querySelectorAll<HTMLElement>('[data-usage-stat]').forEach(el => { el.textContent = advice; });
      scope?.querySelectorAll<HTMLElement>('[data-usage-selected]').forEach(el => {
        const selected = row === values.length - 1 ? (lang === 'zh' ? '最新' : 'Latest') : (lang === 'zh' ? '选中' : 'Selected');
        el.textContent = selected + ' ' + date + (lang === 'zh' ? ' · 实用建议占比' : ' · Messages seeking advice');
      });
      scope?.querySelectorAll<HTMLElement>('[data-usage-latest]').forEach(el => {
        el.textContent = row === values.length - 1 ? '' :
          (lang === 'zh' ? '最近一期 ' : 'Latest ') + latest + ' · ' + lastShare;
      });
      dates.forEach(el => { el.textContent = views[0].points[row].v; });
      chart.querySelector('.usage-rank-hint')!.textContent = writingChange(values[0], values[row], lang);
      rankedTopics(values[0], values[row], lang).forEach((r, i) => {
        const tr = rank.rows[i];
        tr.dataset.topicRow = r.key;
        tr.cells[0].textContent = r.label;
        tr.cells[1].textContent = r.initial;
        tr.cells[2].textContent = r.current;
        tr.cells[3].textContent = r.delta;
      });
    };
    chart.addEventListener('munin:chart-select', e => showRank((e as CustomEvent).detail.row));
    showRank(Number(chart.dataset.row));

    bindComparison(select, 'topic', () => {
      const key = select.value as Topic;
      const label = select.selectedOptions[0].text;
      legend.dataset.legendLabel = label;
      // 表格第三项、两种尺寸的折线、读数与 PNG 图例保持同一类别。
      table.tHead!.rows[0].cells[3].textContent = label;
      [...table.tBodies[0].rows].forEach((row, i) => {
        const cell = row.cells[3];
        const field = cell.querySelector('.chart-field')!;
        field.textContent = label;
        cell.replaceChildren(field, share(values[i][key]));
      });
      for (const { svg, points } of views) {
        const group = svg.querySelector<SVGGElement>('[data-topic-line]')!;
        const dots = group.querySelectorAll('rect');
        const xy = points.map((point, i): [number, number] => {
          const value = values[i][key];
          const y = r1(Number(svg.dataset.baseline) - Number(svg.dataset.scale) * value);
          point.ys[2] = y;
          point.s = label + ' ' + share(value);
          dots[i].setAttribute('y', String(y - 3));
          return [point.x, y];
        });
        group.querySelector('path')!.setAttribute('d', linePath(xy));
        const caption = group.querySelector('text')!;
        caption.textContent = share(values.at(-1)![key]);
        caption.setAttribute('y', String(xy.at(-1)![1]));
        svg.dataset.points = JSON.stringify(points);
      }
      chart.dispatchEvent(new Event('munin:chart-refresh'));
    });
  }
}

export function initEffortComparison() {
  const lang = docLang();
  for (const select of document.querySelectorAll<HTMLSelectElement>('[data-effort-base]')) {
    const chart = select.closest<HTMLElement>('[data-chart]')!;
    const points: EffortPoint[] = JSON.parse(select.dataset.efforts!);
    const current = () => chart.querySelector<HTMLButtonElement>('[data-group-btn][aria-pressed="true"]')!;
    const render = (announce: boolean) => {
      const base = points.find(p => p.effort === select.value)!;
      const selected = points.find(p => p.effort === current().dataset.groupBtn)!;
      const baseName = select.selectedOptions[0].text;
      const currentName = current().textContent!.trim();
      const rows = compareEffort(base, selected, lang);
      const summary = [baseName + ' → ' + currentName, ...rows.map(r =>
        `${r.label} ${r.base} → ${r.current} (${r.delta})`)].join(' · ');
      // 首次访问、前进或后退都要还原引用内容，读屏播报只跟随主动操作。
      chart.dataset.effortReading = summary;
      if (announce) chart.querySelector('[data-effort-status]')!.textContent = summary;
      for (const svg of chart.querySelectorAll<SVGSVGElement>('svg[data-points]')) {
        svg.setAttribute('aria-label', summary);
        svg.querySelector('[data-base-name]')!.textContent = baseName;
        svg.querySelector('[data-current-name]')!.textContent = currentName;
        const left = Number(svg.dataset.chartLeft);
        const width = (percent: number) => r1((svg.viewBox.baseVal.width - 2 * left) * percent / 100);
        svg.querySelectorAll('.effort-row').forEach((row, i) => {
          row.querySelector('[data-base-value]')!.textContent = rows[i].base;
          row.querySelector('[data-current-value]')!.textContent = rows[i].current;
          row.querySelector('[data-effort-change]')!.textContent = rows[i].delta;
          if (i === 2) return;
          const field = i === 0 ? 'partial' : 'complete';
          row.querySelector('[data-base-bar]')!.setAttribute('width', String(width(base[field])));
          row.querySelector('[data-current-bar]')!.setAttribute('width', String(width(selected[field])));
          row.querySelector('.computer-end')!.setAttribute('cx', String(left + width(selected[field])));
        });
      }
    };
    chart.addEventListener('munin:group-change', e => render((e as CustomEvent).detail.write));
    bindComparison(select, 'compare', render);
  }
}
