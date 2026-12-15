import { docLang, localePath } from '../i18n';
import { linear } from '../lib/chart';
import { dotDate, isoOfDay } from '../lib/dates';

export function markChartDate() {
  const params = new URLSearchParams(location.search);
  const id = params.get('event');
  if (!id || !/^\d+$/.test(id)) return;
  const dates: Record<string, [number, string]> = JSON.parse(document.getElementById('chart-dates')!.textContent!);
  if (!dates[id]) return;
  const [day, title] = dates[id];
  const lang = docLang();
  const label = dotDate(isoOfDay(day)) + ' · ' + title;
  const url = new URL(localePath(lang, '/explore/'), location.origin);
  url.searchParams.set('event', id);
  const thread = params.get('thread');
  if (thread) url.searchParams.set('thread', thread);
  const story = params.get('story');
  if (story) url.searchParams.set('story', story);
  document.querySelector<HTMLAnchorElement>('[data-nav=explore]')!.href = url.href;
  const banner = document.querySelector<HTMLElement>('[data-marked-date]')!;
  banner.hidden = false;
  const back = banner.querySelector('a')!;
  back.href = url.href;
  back.textContent = label;

  // 宽、窄两套图分别用自身的横轴。超出范围时不把日期挤到图表边缘。
  document.querySelectorAll<SVGGElement>('[data-time-axis]').forEach((marker) => {
    const [start, end, left, right] = JSON.parse(marker.dataset.timeAxis!) as number[];
    if (day < start || day > end) return;
    const x = linear(start, end, left, right)(day);
    marker.setAttribute('transform', `translate(${x} 0)`);
    marker.removeAttribute('display');
    const legend = marker.closest('.dt-sec')!.querySelector<HTMLAnchorElement>('[data-date-legend]')!;
    legend.href = url.href;
    legend.textContent = label;
    legend.hidden = false;
  });
}
