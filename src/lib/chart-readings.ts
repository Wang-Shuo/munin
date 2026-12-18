// 静态页面、图内对照和无脚本回退都按同一套单位计算。占比直接相减，输出量按相对变化计算。
import type { Lang } from '../i18n';

const labels = {
  guidance: ['实用建议', 'Practical guidance'],
  writing: ['写作', 'Writing'],
  multimedia: ['多媒体', 'Multimedia'],
  information: ['信息查询', 'Information'],
  technical: ['技术帮助', 'Technical help'],
  expression: ['自我表达', 'Self-expression'],
  other: ['其他或未知', 'Other / unknown'],
} as const;
export type Topic = keyof typeof labels;
export type Shares = Record<Topic, number>;
export const topics = Object.keys(labels) as Topic[];
export const topicLabel = (key: Topic, lang: Lang) => labels[key][lang === 'zh' ? 0 : 1];
export const share = (n: number) => n.toFixed(1) + '%';
const change = (n: number, decimals: number) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n).toFixed(decimals);

export function writingChange(first: Shares, current: Shares, lang: Lang) {
  const difference = change(current.writing - first.writing, 1);
  return lang === 'zh' ? `写作较首月 ${difference} 个百分点` : `Writing vs. start ${difference} pp`;
}

export function rankedTopics(first: Shares, current: Shares, lang: Lang) {
  return [...topics].sort((a, b) => current[b] - current[a]).map(key => ({
    key, label: topicLabel(key, lang), initial: share(first[key]), current: share(current[key]),
    delta: change(current[key] - first[key], 1),
  }));
}

export interface EffortPoint {
  effort: string;
  partial: number;
  complete: number;
  outputTokensPerTask: number;
}
export function compareEffort(base: EffortPoint, current: EffortPoint, lang: Lang) {
  const zh = lang === 'zh';
  const ratio = (current.outputTokensPerTask / base.outputTokensPerTask - 1) * 100;
  return [
    ...(['partial', 'complete'] as const).map(key => ({
      label: key === 'partial' ? zh ? '部分得分' : 'Partial credit' : zh ? '完整完成率' : 'Full completion',
      base: base[key].toFixed(2) + '%', current: current[key].toFixed(2) + '%',
      delta: change(current[key] - base[key], 2) + (zh ? ' 个百分点' : ' pp'),
    })),
    {
      label: zh ? '平均输出 token' : 'Output tokens',
      base: base.outputTokensPerTask.toLocaleString('en-US'),
      current: current.outputTokensPerTask.toLocaleString('en-US'),
      delta: change(ratio, 1) + '%',
    },
  ];
}
