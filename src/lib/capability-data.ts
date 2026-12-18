import type { Lang } from '../i18n';
import type { ChronicleEvent } from './data';
import type { DatasetMeta, DatasetView } from './datasets';
import { dotDate } from './dates';
import { compareEffort } from './chart-readings';
import results from '../data/capability-results.json';

// 从公开评测快照中复算，更新方法见 scripts/curate-capability.mjs。
const leaderboard = 'https://arcprize.org/leaderboard';
const workflows = 'https://osworld-v2.xlang.ai/';
const official = 'https://osworld-v2.xlang.ai/static/data/leaderboard/official-results.json';

export const cutoffs = [80, 85, 90];
export const efforts = ['max', 'xhigh', 'high', 'medium', 'low'];
const labels: Record<string, string> = { low: 'Low', medium: 'Medium', high: 'High', xhigh: 'XHigh', max: 'Max' };
export const effortName = (key: string) => labels[key];
export const arcPrice = (amount: number) => '$' + amount.toFixed(amount >= 1 ? 2 : 3);
export const arcModel = ({ model, effort }: { model: string; effort: string }) => [model, effort].filter(Boolean).join(' ');

export function capabilityMetrics(lang: Lang) {
  const zh = lang === 'zh';
  const { arc, computer } = results;
  return {
    arc: {
      ...arc,
      title: zh ? 'ARC-AGI-2 达标成本' : 'ARC-AGI-2 cost to reach a target score',
      unit: zh ? '美元 / 题 · 对数轴' : 'USD per task · log scale',
      note: zh
        ? `根据 ${dotDate(arc.asOf)} 的 ARC Prize 官方榜，按模型发布月回算。圆点标出达到所选分数时的最低平均每题费用，横线表示纪录未变。`
        : `Based on the ARC Prize leaderboard on ${dotDate(arc.asOf)}, grouped by model release month. Each point marks a new low in average cost per task at or above the target score.`,
      source: leaderboard,
      dataset: 'v2_Semi_Private',
    },
    computer: {
      ...computer,
      title: zh ? 'OSWorld 电脑操作 · Claude Opus 5' : 'OSWorld computer use · Claude Opus 5',
      unit: zh ? 'v2.1 全集 · 最多 500 步 · 批量工具调用' : 'v2.1 full set · 500-step limit · batched tools',
      note: zh
        ? '部分得分按各项要求分别给分。完整完成率统计整件事都办妥的任务占比。输出量按每题平均 token 数计算。两档使用同一模型、题集、工具和步数上限，结果仅适用于这次测试。'
        : 'Partial credit rewards individual requirements. Full completion counts tasks that met all requirements. Output tokens are averaged per task. The model, tasks, tools and step limit are fixed. Results apply to this test alone.',
      source: workflows,
      points: computer.points.map(p => ({ ...p, source: official })),
    },
  };
}

export function capabilityView(meta: DatasetMeta, lang: Lang, events: Map<number, ChronicleEvent>): DatasetView {
  const zh = lang === 'zh';
  const { arc, computer } = capabilityMetrics(lang);
  const related = (id: number, reading: string, source: string, row?: number) => {
    const event = events.get(id);
    if (!event) throw new Error(`${meta.slug}: missing event #${id}`);
    return { event, reading, source, row };
  };
  if (meta.metricKey === 'arc') {
    const variants = cutoffs.map(threshold => {
      const records = arc.points.filter(p => p.threshold === threshold);
      const first = records[0], last = records.at(-1)!;
      const factor = Number((first.cost / last.cost).toPrecision(3));
      return {
        value: String(threshold),
        stat: arcPrice(last.cost),
        sub: zh ? `每题 · 得分至少 ${threshold}% · ${arcModel(last)}` : `Per task at ${threshold}% or higher · ${arcModel(last)}`,
        tldr: zh ? [
          `按模型发布月计算，${dotDate(first.month)} 首次有配置得分达到 ${threshold}% 或更高。当月达标配置中，${arcModel(first)} 最省钱，平均每题 ${arcPrice(first.cost)}。`,
          `到 ${dotDate(last.month)}，${arcModel(last)} 得到 ${last.score.toFixed(2)}%，每题约 ${arcPrice(last.cost)}。起初的费用约为这笔钱的 ${factor} 倍。`,
          '费用按所有测试题平均，答错的题也计入。模型按发布月份排列，评测可能在后来才进行。',
        ] : [
          `The first release month with a score of at least ${threshold}% was ${dotDate(first.month)}. The cheapest qualifying setting that month was ${arcModel(first)} at ${arcPrice(first.cost)} per task.`,
          `By ${dotDate(last.month)}, ${arcModel(last)} scored ${last.score.toFixed(2)}% at about ${arcPrice(last.cost)} per task. The first qualifying cost was about ${factor} times as high.`,
          'The average includes failed attempts. Dates refer to model releases. Testing may have taken place later.',
        ],
      };
    });
    const gpt = arc.points.find(p => p.model === 'GPT-5.5' && p.threshold === 80)!;
    return {
      ...meta, variants, ...variants[0],
      heading: zh ? '同一套图形推理题，过线要花多少钱？' : 'How much does it cost to clear a score on ARC-AGI-2?',
      shortLabel: zh ? '推理达标成本' : 'Cost per task',
      seoTitle: zh ? 'ARC-AGI-2 达标成本｜80%、85%、90% 得分门槛下的每题费用 · AI 纪年' : 'ARC-AGI-2 cost per task at 80%, 85% and 90% · Munin',
      seoDescription: zh ? '根据 ARC Prize 半私有题集的官方评测，按模型发布月回算得分达到 80%、85% 和 90% 的最低平均每题费用，附模型配置、来源与 CSV。' : 'Track the lowest average cost per ARC-AGI-2 task at 80%, 85% and 90% on verified semi-private tests, by model release month. Includes settings, sources and CSV.',
      lede: zh
        ? '看几组彩色方格，找出变换规律，再补上最后一幅图。给 AI 划一条及格线，每个月底已发布的模型里，哪种配置过线最省钱？'
        : 'Study a few colored grids, infer the rule and fill in the missing grid. Set a target score and compare the cheapest qualifying settings among models released by each month’s end.',
      pointCount: arc.points.length, temporalStart: arc.points[0].month, temporalEnd: arc.asOf, benchmarkUpdated: arc.asOf,
      keywords: zh ? ['ARC-AGI-2', 'AI 推理成本', '每题费用', 'ARC Prize'] : ['ARC-AGI-2', 'AI reasoning cost', 'cost per task', 'ARC Prize'],
      variableMeasured: zh ? '达到指定分数的最低平均每题费用（美元）' : 'Lowest average cost per task meeting a score threshold (USD)',
      faqs: zh ? [
        { q: '每个月的最低费用是怎样算出来的？', a: '只取 ARC Prize 官方验证榜的 ARC-AGI-2 半私有题集，排除人类参照和缺少费用的记录。按月底已发布的模型筛选达到门槛的配置，再取平均每题费用的最低值。图上保留首次达标和刷新纪录的月份。' },
        { q: '这个价格能用来估算日常调用的费用吗？', a: '这套测试只考图形推理。模型的推理强度、答题机会和所用的 token 都会影响费用。估算其他任务时，应使用自己的输入、输出量和对应的 API 单价。' },
      ] : [
        { q: 'How is the monthly minimum calculated?', a: 'We use the ARC Prize verified semi-private ARC-AGI-2 set, excluding human results and rows without a cost. Among eligible settings on models released by each month’s end, we take the lowest average cost per task. Points mark the first qualifying result and subsequent records.' },
        { q: 'Can I use this to estimate my own API bill?', a: 'These tasks test visual reasoning. Effort settings, attempts and token usage affect the cost. For other tasks, use your input and output volumes with the applicable API rates.' },
      ],
      relatedEvents: [
        related(98, zh ? 'o3 当时参加的是第一版测试。这里单列第二版的纪录。' : 'The o3 announcement covered the first edition. This chart tracks the second.', 'https://arcprize.org/blog/oai-o3-pub-breakthrough'),
        related(208, zh ? `High 档得分 ${gpt.score}%，平均每题 ${arcPrice(gpt.cost)}。` : `High effort scored ${gpt.score}% at ${arcPrice(gpt.cost)} per task.`, gpt.source, arc.points.indexOf(gpt)),
      ],
      csvHead: zh ? ['模型发布月', '得分门槛（%）', '模型', '推理强度', '得分（%）', '平均每题费用（美元）', '题集', '榜单快照', '来源'] : ['release_month', 'threshold_pct', 'model', 'effort', 'score_pct', 'usd_per_task', 'dataset', 'snapshot', 'source'],
      csvRows: arc.points.map(p => [p.month, p.threshold, p.model, p.effort, p.score, p.cost, arc.dataset, arc.asOf, p.source]),
    };
  }

  const high = computer.points.find(p => p.effort === 'high')!;
  const xhigh = computer.points.find(p => p.effort === 'xhigh')!;
  const [part, done, tokens] = compareEffort(high, xhigh, lang);
  const variants = efforts.map(value => {
    const point = computer.points.find(p => p.effort === value)!;
    const setting = effortName(value), partial = point.partial.toFixed(2), complete = point.complete.toFixed(2);
    return {
      value, stat: complete + '%',
      sub: zh ? `完整完成率 · ${computer.model} · ${setting} 档` : `Full completion · ${computer.model} · ${setting} effort`,
      tldr: zh ? [
        `${setting} 档按各项要求分别评分，部分得分为 ${partial}%。只有全部要求都满足才算办完，完整完成率为 ${complete}%。`,
        `这批电脑任务每题最多允许 500 步。模型在这一档平均每题输出 ${point.outputTokensPerTask.toLocaleString('en-US')} 个 token。`,
        value === 'high' || value === 'xhigh'
          ? `本次测试从 High 到 XHigh，部分得分 ${part.delta}，完整完成率 ${done.delta}，每题输出量 ${tokens.delta}。这两档的差异不能推及其他任务或模型。`
          : `在 ${setting} 档，部分得分与完整完成率相差 ${(point.partial - point.complete).toFixed(2)} 个百分点。这个差值无法告诉我们有多少任务只差一步就能办完。`,
      ] : [
        `At ${setting} effort, the model earned ${partial}% partial credit. It met every requirement on ${complete}% of tasks.`,
        `The benchmark allows up to 500 steps per task. At this setting the model averaged ${point.outputTokensPerTask.toLocaleString('en-US')} output tokens per task.`,
        value === 'high' || value === 'xhigh'
          ? `From High to XHigh, partial credit changed by ${part.delta}, full completion by ${done.delta}, and output tokens per task by ${tokens.delta}. These results apply to this model and benchmark only.`
          : `At ${setting}, the gap between partial credit and full completion was ${(point.partial - point.complete).toFixed(2)} percentage points. That gap cannot tell us how many tasks fell one step short.`,
      ],
    };
  });
  return {
    ...meta, variants, ...variants[0],
    heading: zh ? 'AI 做对了许多步骤，能把整件事办完吗？' : 'How often does an AI agent finish the whole task?',
    shortLabel: zh ? '电脑任务完成率' : 'Computer tasks',
    seoTitle: zh ? 'OSWorld 电脑任务完成率｜Claude Opus 5 五档推理强度对照 · AI 纪年' : 'OSWorld task completion at five Claude Opus 5 effort levels · Munin',
    seoDescription: zh ? '对照 Claude Opus 5 在 OSWorld 2.0 的 v2.1 全集上的部分得分与完整完成率。固定 500 步上限与批量工具调用，查看五档推理强度及官方结果。' : 'Compare partial credit and end-to-end task completion for Claude Opus 5 at five effort levels on the OSWorld v2.1 full set with batched tools and a 500-step limit.',
    lede: zh
      ? '请 AI 帮你报销。它从邮件里找到了发票，核对了金额，填好了表格，最后却忘了提交。按步骤打分，它能拿到不少分。这笔钱能报下来吗？'
      : 'Imagine an agent finds a receipt in your email, checks the amount and fills out the expense form. Then it forgets to submit. It earned credit along the way. Will you get reimbursed?',
    pointCount: computer.points.length, temporalStart: computer.asOf, temporalEnd: computer.asOf, benchmarkUpdated: computer.asOf,
    keywords: zh ? ['OSWorld 2.0', 'Claude Opus 5', '电脑操作', '智能体完成率'] : ['OSWorld 2.0', 'Claude Opus 5', 'computer use', 'agent completion rate'],
    variableMeasured: zh ? '固定推理强度下的部分得分与完整完成率（%）' : 'Partial score and full completion by reasoning effort (%)',
    faqs: zh ? [
      { q: '两项百分数相减，能算出差一步就办完的任务占比吗？', a: '不能。部分得分衡量各项要求满足了多少。完整完成率只看哪些任务通过整体验收。要知道有多少任务只差一步，需要逐题查看操作记录。' },
      { q: '为什么这张图只比较一个模型？', a: '把模型固定为 Claude Opus 5，使用 OSWorld 2.0 的 v2.1 全集、批量工具调用和 500 步上限，才能单看推理强度变化时的结果。换一批任务、工具或步数，成绩也可能改变。' },
    ] : [
      { q: 'Does the gap tell us how many tasks fell one step short?', a: 'No. Partial credit measures how many requirements were met. Full completion counts tasks that passed the entire evaluation. To count near misses, you would need the individual task logs.' },
      { q: 'Why compare one model at a time?', a: 'Holding Claude Opus 5, the OSWorld 2.0 v2.1 full set, batched tools and the 500-step limit fixed lets us examine differences across effort settings. Other tasks, tools or step limits may give different results.' },
    ],
    relatedEvents: [
      related(91, zh ? '从看截图、移动鼠标到提交整笔报销，看看一次完整操作有哪些要求。' : 'From reading a screenshot to filing a whole expense claim, see what a full workflow requires.', workflows),
      related(225, zh ? '对照这次发布的模型在五档推理强度下的官方记录。' : 'Compare the five official effort settings for this model.', official),
    ],
    csvHead: zh ? ['基准更新', '模型', '题集版本', '测试范围', '步数上限', '工具调用', '推理强度', '部分得分（%）', '完整完成率（%）', '每题平均输出 token', '来源'] : ['updated', 'model', 'release', 'scope', 'max_steps', 'tools', 'effort', 'partial_pct', 'complete_pct', 'output_tokens_per_task', 'source'],
    csvRows: computer.points.map(p => [computer.asOf, computer.model, computer.releaseVersion, computer.datasetScope, computer.stepBudget, computer.toolSetting, p.effort, p.partial, p.complete, p.outputTokensPerTask, p.source]),
  };
}
