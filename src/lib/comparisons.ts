import type { Lang, Text } from '../i18n';
import { getData } from './data';
import { pairs } from './pairs';
import { dayOf } from './dates';
import { recordPath } from './milestones';

// 三篇早期对读保留原锚点及专用版式。一个事件可以关联多组对读。
const entries = [
  ...pairs.map(({ ids, path, title, thread }) => ({ ids, path, title, thread })),
  {
    ids: [59, 71, 96], thread: 'media', path: '/threads/media/#sora-voice',
    title: { zh: 'Sora 和高级语音，谁先发布？', en: 'Which came first, Sora or Advanced Voice?' },
  },
  {
    ids: [99, 102, 255], thread: 'reasoning', path: recordPath(102) + '#training-costs',
    title: { zh: 'V3 和 R1 的训练费怎么算？', en: 'What did the V3 and R1 cost estimates cover?' },
  },
  {
    ids: [114, 134], thread: 'agents', path: '/stories/agents/#claude-code-release',
    title: { zh: 'Claude Code 正式发布时多了什么？', en: 'What changed when Claude Code launched?' },
  },
];

// 同一份顺序生成目录、结构化数据、搜索索引和篇末的下一题。每组最后一题回到目录。
const sections = [
  {
    title: { zh: '怎样才算做到了？', en: 'What counts as success?' },
    keys: ['laundry-score', 'shopping-agent', 'two-clocks', 'imo-cutoffs'],
  },
  {
    title: { zh: '钱花在哪儿，谁收到了？', en: 'Where did the money go?' },
    keys: ['token-bill', 'training-costs', 'funding-flows', 'quarter-vs-year'],
  },
  {
    title: { zh: '哪一天才算数？', en: 'Which date counts?' },
    keys: ['sora-voice', 'claude-code-release', 'two-roles'],
  },
  {
    title: { zh: '能商用吗，能当真吗？', en: 'Rights and authenticity' },
    keys: ['qwen-licenses', 'image-signals'],
  },
];
const remaining = new Map(entries.map(item => [item.path.split('#')[1], item]));
export const comparisonGroups = sections.map(({ title, keys }) => ({
  title,
  items: keys.map(key => {
    const item = remaining.get(key);
    if (!item) throw new Error(`Missing or repeated comparison: ${key}`);
    remaining.delete(key);
    return { ...item, key };
  }),
}));
export const comparisons = comparisonGroups.flatMap(group => group.items);
if (remaining.size || comparisons.length !== entries.length) throw new Error('Check comparison directory coverage');

export function comparisonsFor(id: number, lang: Lang) {
  return comparisons.filter(c => c.ids.includes(id)).map(c => ({ path: c.path, title: c.title[lang] }));
}
export function comparisonFor(id: number, lang: Lang) {
  const matches = comparisonsFor(id, lang);
  if (matches.length > 1) throw new Error(`Ambiguous comparison for #${id}`);
  return matches[0];
}

export function codeComparison(lang: Lang) {
  const { eventById } = getData(lang);
  const preview = eventById.get(114);
  const release = eventById.get(134);
  if (!preview || !release || release.follows !== preview.id || preview.approx || release.approx || release.day <= preview.day) {
    throw new Error('Claude Code requires dated preview and release events');
  }
  return { preview, release, days: release.day - preview.day };
}

// 两篇论文的列顺序不同。保留原表各项 GPU 小时，金额由同一租金假设算出。
export const hourlyUSD = 2;
function trainingCost(hours: number[]) {
  const total = hours.reduce((sum, value) => sum + value, 0);
  return { hours, total, usd: total * hourlyUSD };
}
export const v3 = trainingCost([2_664_000, 119_000, 5_000]); // 预训练、扩展上下文、后训练
export const r1 = trainingCost([101_000, 5_000, 41_000]); // R1-Zero、制作监督微调数据、R1

export function mediaComparison(lang: Lang) {
  const { eventById } = getData(lang);
  // 7 月试用和 9 月推送在 #71 的日期说明中，单独列出以免把演示日当成开放日。
  function point(id: number, match: string, description: Text, date?: string, also?: string) {
    const event = eventById.get(id);
    if (!event || event.approx) throw new Error(`Missing media date #${id}`);
    const urls = (also ? [match, also] : [match]).map(key => {
      const matches = event.sources.filter(url => url.includes(key));
      if (matches.length !== 1) throw new Error(`Check media source #${id} (${key})`);
      return matches[0];
    });
    const when = date ?? event.date;
    return { date: when, day: dayOf(when), urls, description: description[lang] };
  }
  const film = point(59, '/index/sora/', {
    zh: 'OpenAI 公开 Sora 生成的首批视频样片。', en: 'OpenAI shared its first sample videos from Sora.',
  });
  const voice = point(71, 'hello-gpt-4o', {
    zh: 'OpenAI 演示 GPT-4o 的实时语音对话。', en: 'OpenAI demonstrated real-time voice conversations with GPT-4o.',
  });
  const trial = point(71, '/2024/07/30/', {
    zh: '少数 Plus 用户开始试用高级语音。', en: 'A small group of Plus subscribers got to try Advanced Voice.',
  }, '2024-07-30');
  const voicePlus = point(71, 'x.com/OpenAI/status/', {
    zh: '高级语音开始向支持地区的 Plus 和 Team 用户分批推送。', en: 'The wider rollout of Advanced Voice began for Plus and Team users in supported regions.',
  }, '2024-09-24', '/2024/09/24/');
  const filmPlus = point(96, 'sora-is-here', {
    zh: '支持地区的 Plus 和 Pro 用户可以用 Sora 生成视频。', en: 'Plus and Pro subscribers in supported regions could make videos with Sora.',
  });
  const dates = [film, voice, trial, voicePlus, filmPlus];
  if (!dates.every((d, i) => d.date.startsWith('2024-') && (!i || d.day > dates[i - 1].day))) {
    throw new Error('Check the 2024 Sora and Advanced Voice timeline');
  }
  return { dates, film, voice, voicePlus, filmPlus, demoDays: voice.day - film.day, rolloutDays: filmPlus.day - voicePlus.day };
}
