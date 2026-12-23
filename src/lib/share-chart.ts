// 分享图展示一条口径明确的序列，避免把不同公司、币种或交易口径连在一起。
import type { Lang } from '../i18n';
import { arcPrice, cutoffs, effortName } from './capability-data';
import { horizonRecords, linePath, linear, log, logDecadeScale, niceLinearScale, r1, valuationBasis } from './chart';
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

function series(key: Exclude<MetricKey, 'china' | 'computer'>, lang: Lang): Series {
  const zh = lang === 'zh';
  const m = getData(lang).metrics;
  switch (key) {
    case 'usage':
      return {
        title: zh ? '请它写作，\n还是问办法？' : 'More requests for advice or for writing?',
        unit: zh ? '实用建议占比减去写作占比（百分点）' : 'Guidance minus writing (percentage points)',
        source: m.usage.version + (zh ? ' · 个人版 ChatGPT 消息' : ' · Individual ChatGPT messages'),
        points: m.usage.points.map(p => ({ date: p.month, value: r1(p.guidance - p.writing) })),
      };
    case 'arc':
      return {
        title: zh ? `ARC-AGI-2 达到 ${cutoffs[0]}% 的最低成本` : `Lowest cost to score ${cutoffs[0]}% on ARC-AGI-2`,
        unit: m.arc.unit,
        source: (zh ? 'ARC Prize 官方榜 · 按模型发布月回算' : 'ARC Prize Verified · By model release month') + ' · ' + dotDate(m.arc.asOf),
        points: m.arc.points.filter(p => p.threshold === cutoffs[0]).map(p => ({ date: p.month, value: p.cost })),
      };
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

const gray = '#525954';
const rule = '#c8c9bf';

// 同一模型的不同推理强度和不连续的调查截面用独立的柱表示。斜线柱只画到已知下限。
function bars(points: { label: string; value: number; over?: boolean; unconfirmed?: boolean }[], accent: string) {
  const stride = 500 / points.length;
  const width = stride * .56;
  const y = linear(0, Math.max(...points.map(p => p.value)), 438, 243);
  return `<defs><pattern id="bound" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
      <rect width="4" height="8" fill="${accent}"/></pattern></defs>` +
    points.map(({ label, value, over, unconfirmed }, i) => {
      const x = 635 + (i + .5) * stride;
      const top = y(value);
      const outline = unconfirmed ? ` fill-opacity=".12" stroke="${accent}" stroke-width="2"` : '';
      return `<rect x="${x - width / 2}" y="${top}" width="${width}" height="${438 - top}" fill="${over ? 'url(#bound)' : accent}"${outline}/>` +
        text((over ? '>' : '') + value + '%', x, top - 12, 25, accent, stride - 12, 'middle') +
        text(label, x, 476, 22, gray, stride - 8, 'middle');
    }).join('') + `<path d="M635 438H1135" stroke="${rule}"/>`;
}

export function shareChart(key: MetricKey, lang: Lang, accent: string) {
  const zh = lang === 'zh';
  const credit = zh ? '来源 · ' : 'Source · ';
  if (key === 'china') {
    const { points } = getData(lang).metrics.china;
    return {
      title: zh ? '中国生成式 AI 普及率' : 'Generative AI adoption in China',
      svg: text(zh ? '占总人口的比例' : 'Share of the population', 640, 184, 23, gray, 490) +
        bars(points.map(p => ({ label: dotDate(p.month), value: p.rate, over: p.qualifier === 'over', unconfirmed: p.method === 'unconfirmed' })), accent),
      source: credit + (zh ? 'CNNIC · 2026 年 6 月为测算下限，9 月抽样方法待核实' : 'CNNIC · June 2026 lower bound · September method unconfirmed'),
    };
  }
  if (key === 'computer') {
    const c = getData(lang).metrics.computer;
    return {
      title: zh ? `${c.model}\n能办完多少\n电脑任务？` : `Computer tasks completed by ${c.model}`,
      svg: text(zh ? '按推理强度看完整完成率' : 'Full completion rate by reasoning effort', 640, 184, 23, gray, 490) +
        bars(c.points.map(p => ({ label: effortName(p.effort), value: p.complete })), accent),
      source: credit + `OSWorld 2.0 · ${c.releaseVersion} · ${c.stepBudget} ` +
        (zh ? '步 · 批量工具调用' : 'steps · Batched tools') + ' · ' + dotDate(c.asOf),
    };
  }
  const { title, unit, points, source } = series(key, lang);
  const first = points[0], last = points.at(-1)!;
  const values = points.map(p => Math.abs(p.value));
  const min = Math.min(...values), max = Math.max(...values);
  const scale = key === 'arc'
    ? logDecadeScale(min, max, min, max)
    : { ...niceLinearScale(max), domainMin: undefined };
  const x = linear(dayOf(first.date), dayOf(last.date), 680, 1110);
  const { domainMax, ticks } = scale;
  const domainMin = key === 'usage' ? -domainMax : 0;
  const y = scale.domainMin === undefined ? linear(domainMin, domainMax, 438, 230) : log(scale.domainMin, domainMax, 438, 230);
  const labels = key === 'usage' ? [...ticks.slice(1).reverse().map(v => -v), ...ticks] : ticks;
  const coords: [number, number][] = points.map(p => [x(dayOf(p.date)), y(p.value)]);
  const path = key === 'arc'
    ? coords.map(([x, y], i) => i ? `H${r1(x)}V${r1(y)}` : `M${r1(x)} ${r1(y)}`).join('')
    : linePath(coords);
  const figure = key === 'arc' ? arcPrice(last.value)
    : key === 'usage' ? (last.value > 0 ? '+' : '') + last.value : null;
  const svg = [
    text(unit, 680, 194, 23, gray, 355),
    ...labels.map(v => `<path d="M680 ${y(v)}H1110" stroke="${key === 'usage' && v === 0 ? gray : rule}"/>` +
      text(String(v), 666, y(v) + 7, 23, gray, 55, 'end')),
    `<path d="${path}" fill="none" stroke="${accent}" stroke-width="4" stroke-linejoin="round"/>`,
    ...coords.map(([cx, cy], i) => `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${key === 'usage' && i && i !== coords.length - 1 ? 4 : 7}" fill="${accent}" stroke="#faf9f4" stroke-width="2"/>`),
    figure ? text(figure, 1128, 194, 33, accent, 130, 'end')
      : text((last.over ? '>' : '') + last.value, 1110, y(last.value) - 20, 33, accent, 140, 'middle'),
    text(dotDate(first.date), 680, 481, 24, gray, 180),
    text(dotDate(last.date), 1110, 481, 24, gray, 180, 'end'),
  ].join('');
  return { title, svg, source: credit + source };
}
