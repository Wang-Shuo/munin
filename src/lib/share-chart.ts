// 分享图展示一条口径明确的序列，避免把不同公司、币种或交易口径连在一起。
import type { Lang } from '../i18n';
import { horizonRecords, linePath, linear, niceLinearScale, r1, valuationBasis } from './chart';
import { getData } from './data';
import { dayOf, dotDate } from './dates';
import type { MetricKey } from './datasets';
import { text } from './share-text';

interface Series {
  title: string;
  unit: string;
  source: string;
  points: { date: string; value: number; over?: boolean }[];
}

function series(key: MetricKey, lang: Lang): Series {
  const zh = lang === 'zh';
  const m = getData(lang).metrics;
  switch (key) {
    case 'wau':
      return {
        title: m.wau.title, unit: m.wau.unit, source: zh ? 'OpenAI 公告与媒体报道' : 'OpenAI and press reports',
        points: m.wau.points.filter(p => p.qualifier !== 'forecast')
          .map(p => ({ date: p.month, value: p.value, over: p.qualifier === 'over' })),
      };
    case 'prices':
      return {
        title: zh ? 'OpenAI 旗舰模型输入价' : 'OpenAI flagship input prices',
        unit: m.prices.unit, source: zh ? 'OpenAI 定价页及发布公告' : 'OpenAI pricing and release notes',
        points: m.prices.points.filter(p => p.series === 'flagship').map(p => ({ date: p.date, value: p.input })),
      };
    case 'valuations':
      return {
        title: zh ? 'OpenAI 融资投后估值' : 'OpenAI post-money valuation',
        unit: m.valuations.unit, source: zh ? 'OpenAI 融资公告' : 'OpenAI funding announcements',
        points: m.valuations.points.filter(p => p.company === 'OpenAI' && !p.currency && valuationBasis(p) === 'post_money'),
      };
    case 'compute':
      return {
        title: m.compute.title, unit: m.compute.unit, source: zh ? 'NVIDIA 季度财报' : 'Nvidia quarterly results',
        points: m.compute.points.map(p => ({ date: p.date, value: p.datacenter })),
      };
    case 'horizon':
      return {
        title: zh ? '80% 成功率下的任务时长纪录' : 'Record task horizon at 80% success',
        unit: m.horizon.unit, source: 'METR Time Horizon 1.1',
        points: horizonRecords(m.horizon.points, 'p80').map(p => ({ date: p.date, value: p.p80 })),
      };
    case 'context':
      return {
        title: zh ? 'OpenAI 模型上下文窗口' : 'OpenAI model context windows',
        unit: m.context.unit, source: zh ? 'OpenAI 模型文档与发布公告' : 'OpenAI model docs and release notes',
        points: m.context.points.filter(p => p.series === 'openai').map(p => ({ date: p.date, value: p.tokens })),
      };
  }
}

export function shareChart(key: MetricKey, lang: Lang, accent: string) {
  const { title, unit, points, source } = series(key, lang);
  const first = points[0], last = points.at(-1)!;
  const { domainMax, ticks } = niceLinearScale(Math.max(...points.map(p => p.value)));
  const x = linear(dayOf(first.date), dayOf(last.date), 680, 1110);
  const y = linear(0, domainMax, 438, 230);
  const path = linePath(points.map(p => [x(dayOf(p.date)), y(p.value)]));
  const gray = '#525954';
  const svg = [
    text(unit, 680, 194, 23, gray, 355),
    ...ticks.map(v => `<path d="M680 ${y(v)}H1110" stroke="#c8c9bf"/>` + text(String(v), 666, y(v) + 7, 23, gray, 55, 'end')),
    `<path d="${path}" fill="none" stroke="${accent}" stroke-width="4" stroke-linejoin="round"/>`,
    ...points.map(p => `<circle cx="${r1(x(dayOf(p.date)))}" cy="${r1(y(p.value))}" r="7" fill="${accent}" stroke="#faf9f4" stroke-width="2"/>`),
    text((last.over ? '>' : '') + last.value, 1110, y(last.value) - 20, 33, accent, 140, 'middle'),
    text(dotDate(first.date), 680, 481, 24, gray, 180),
    text(dotDate(last.date), 1110, 481, 24, gray, 180, 'end'),
  ].join('');
  return { title, svg, source: (lang === 'zh' ? '来源 · ' : 'Source · ') + source };
}
