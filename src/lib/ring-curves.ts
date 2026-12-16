// 年轮页每幅小图只画标题所说的那组数据，末点与大字取自同一条记录。
import { formatHorizon, formatWau, horizonRecords, linear, linePath, log, METR_LIMIT_MINUTES, priceTier, r1, valuationBasis, yiFromBillions } from './chart';
import { dayOf, dotDate } from './dates';
import type { Metrics } from './data';
import { localePath, type Lang } from '../i18n';

export const CW = 280;
export const CH = 76;
export const CP = 8;

function spark<T extends { date: string }>(points: T[], value: (p: T) => number, scale: 'linear' | 'log' = 'linear', steps = false) {
  const values = points.map(value);
  const x = linear(dayOf(points[0].date), dayOf(points.at(-1)!.date), CP, CW - CP);
  const y = scale === 'linear'
    ? linear(0, Math.max(...values) * 1.1, CH - CP, CP)
    : log(Math.min(...values) * 0.75, Math.max(...values) * 1.3, CH - CP, CP);
  const xy: [number, number][] = [];
  for (const [i, p] of points.entries()) {
    const dx = r1(x(dayOf(p.date)));
    if (steps && i) xy.push([dx, xy.at(-1)![1]]);
    xy.push([dx, r1(y(values[i]))]);
  }
  return { primary: linePath(xy), dot: xy.at(-1)! };
}

function byDate<T extends { date: string }>(points: T[]) {
  return [...points].sort((a, b) => a.date.localeCompare(b.date));
}

export function ringCurves(metrics: Metrics, lang: Lang) {
  const zh = lang === 'zh';
  const href = (path: string) => localePath(lang, path);
  const money = (v: number) => zh ? `${yiFromBillions(v, lang)}美元` : `$${yiFromBillions(v, lang)}`;
  const wau = byDate(metrics.wau.points.filter(p => p.qualifier !== 'forecast').map(p => ({ ...p, date: p.month })));
  const last = wau.at(-1)!;
  const prices = byDate(metrics.prices.points);
  let low = prices[0];
  const lows = prices.map(p => {
    if (p.input < low.input) low = p;
    return { date: p.date, input: low.input };
  });
  const tier = low.tierLimit ? ` · ${priceTier(low.tierLimit, lang)}` : '';
  // 只在同一计价口径下比较，排除 IPO、老股、收购与谈判中的数字。
  const rounds = byDate(metrics.valuations.points.filter(p => !p.currency && valuationBasis(p) === 'post_money'));
  let top = rounds[0];
  const highs = rounds.map(p => {
    if (p.value > top.value) top = p;
    return { date: p.date, value: top.value };
  });
  const compute = byDate(metrics.compute.points);
  const start = compute[0];
  const end = compute.at(-1)!;
  const horizon = horizonRecords(byDate(metrics.horizon.points), 'p80');
  const task = horizon.at(-1)!;
  const warning = task.p80 > METR_LIMIT_MINUTES ? (zh ? ' · 超出可靠测量范围' : ' · Beyond reliable range') : '';
  const context = byDate(metrics.context.points);
  let peak = context[0];
  const windows = context.map(p => {
    if (p.tokens > peak.tokens) peak = p;
    return { date: p.date, tokens: peak.tokens };
  });
  return [
    {
      href: href('/data/chatgpt-users/'),
      title: zh ? 'ChatGPT 周活跃用户' : 'ChatGPT weekly users',
      value: formatWau(last, lang),
      sub: `${dotDate(wau[0].month)} · ${formatWau(wau[0], lang)} → ${dotDate(last.month)} · ${formatWau(last, lang)}`,
      ...spark(wau, p => p.value),
    },
    {
      href: href('/data/llm-api-pricing/'),
      title: zh ? '样本最低输入价 / 百万 token' : 'Lowest input price per million tokens',
      value: `$${low.input.toFixed(2)}`,
      sub: `${low.model}${tier}`,
      ...spark(lows, p => p.input, 'log', true),
    },
    {
      href: href('/data/ai-valuations/'),
      title: zh ? '样本最高融资投后估值' : 'Highest post-money valuation in sample',
      value: money(top.value),
      sub: `${top.company} · ${dotDate(top.date)}`,
      ...spark(highs, p => p.value, 'linear', true),
    },
    {
      href: href('/data/nvidia-datacenter-revenue/'),
      title: zh ? 'NVIDIA 数据中心季度营收' : 'Nvidia quarterly Data Center revenue',
      value: money(end.datacenter),
      sub: `${start.quarter} · ${money(start.datacenter)} → ${end.quarter}`,
      ...spark(compute, p => p.datacenter),
    },
    {
      href: href('/data/ai-time-horizon/') + '?horizon=p80#chart',
      title: zh ? 'METR · 成功率 80% 时的任务时长' : 'METR task horizon at 80% success',
      value: formatHorizon(task.p80, lang),
      sub: `${task.model} · ${zh ? '按人类专家耗时计算' : 'Measured in human expert time'}${warning}`,
      ...spark(horizon, p => p.p80, 'log'),
    },
    {
      href: href('/data/model-context-windows/'),
      title: zh ? '样本最大上下文窗口' : 'Largest context window in sample',
      value: `${peak.tokens >= 1000 ? peak.tokens / 1000 + 'M' : peak.tokens + 'K'} tokens`,
      sub: `${peak.model} · ${dotDate(peak.date)}`,
      ...spark(windows, p => p.tokens, 'log', true),
    },
  ];
}
