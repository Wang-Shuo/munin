import type { APIRoute } from 'astro';
import type { Text } from '../../i18n';
import { studyGuides } from '../../lib/research';
import { revisits } from '../../lib/revisits';
import { getCalendarYears } from '../../lib/years';
import { recordPath } from '../../lib/milestones';
import { getStories, leadSentence } from '../../lib/stories';
import { ENTITIES } from '../../lib/entities';
import { getData } from '../../lib/data';
import { mediaComparison } from '../../lib/comparisons';
import { indexText } from '../../lib/search-query';

const index = (...terms: string[]) => [...new Set(terms.map(indexText))].join('|');

// 日期说明里的独立进展单列，既能按当天查原文，又不计入当天或当年的事件数。
// 已有对读直接复用其中的日期及出处。其余记录以网址片段定位，改稿时校验唯一性。
function phases() {
  const { eventById } = getData('zh');
  function phase(id: number, date: string, sourceKey: string, title: Text) {
    const event = eventById.get(id);
    const sources = event?.sources.filter(url => url.includes(sourceKey));
    if (!event || sources?.length !== 1 || date === event.date || !/^\d{4}-\d\d-\d\d$/.test(date)) {
      throw new Error(`Check related date for #${id}: ${date} (${sourceKey})`);
    }
    const key = index(title.zh, title.en, event.title, getData('en').eventById.get(id)!.title);
    return { id, date, title, source: sources[0], index: key };
  }
  const [, , trial, rollout] = mediaComparison('zh').dates;
  return [
    phase(71, trial.date, trial.urls[0], {
      zh: 'GPT-4o 高级语音开始小范围试用', en: 'GPT-4o Advanced Voice enters limited testing',
    }),
    phase(71, rollout.date, rollout.urls[0], {
      zh: 'GPT-4o 高级语音向部分 Plus 和 Team 用户开放', en: 'GPT-4o Advanced Voice starts rolling out to Plus and Team',
    }),
    phase(284, '2024-09-18', 'moshi-release', { zh: 'Moshi 开源', en: 'Moshi released as open source' }),
    phase(210, '2026-03-24', '/2026-03-24/', { zh: 'Sora 宣布停服计划', en: 'Sora shutdown plan announced' }),
    phase(267, '2026-06-16', '/2026/06/16/', { zh: 'SpaceX 与 Cursor 签署合并协议', en: 'SpaceX and Cursor sign a merger agreement' }),
    phase(271, '2026-07-16', 'security-incident-july-2026', { zh: 'Hugging Face 披露生产系统遭智能体入侵', en: 'Hugging Face discloses an AI agent intrusion into its production systems' }),
    phase(267, '2026-08-14', 'spacex-completes', { zh: 'SpaceX 完成对 Cursor 的收购', en: 'SpaceX closes the Cursor acquisition' }),
    phase(271, '2026-08-26', 'hugging-face-incident-and-the-road-ahead', { zh: 'OpenAI 公布 Hugging Face 入侵事件调查报告', en: 'OpenAI publishes its investigation into the Hugging Face incident' }),
    phase(271, '2026-09-10', 'openai-safety-cases-update', { zh: 'OpenAI 暂停部分大规模多智能体实验', en: 'OpenAI pauses some experiments with large teams of agents' }),
    phase(236, '2026-10-13', 'introducing-gemini-4-argon', { zh: 'Gemini 4 Argon 面向公众和开发者开放', en: 'Gemini 4 Argon opens to the public and developers' }),
    phase(271, '2026-10-20', 'openai-safety-cases-update', { zh: 'OpenAI 恢复部分多智能体实验，限制并发数量', en: 'OpenAI resumes multi-agent experiments with a cap on concurrent agents' }),
    phase(302, '2026-11-18', 'introducing-gemini-4-neon', { zh: 'Google 发布 Gemini 4 Neon', en: 'Google releases Gemini 4 Neon' }),
    phase(309, '2026-11-18', 'prices-initial', { zh: 'Anthropic IPO 定价', en: 'Anthropic prices its IPO' }),
    phase(309, '2026-11-20', 'ipo-close', { zh: 'Anthropic IPO 完成交割', en: 'Anthropic closes its IPO' }),
    phase(348, '2026-12-03', 'piloting-a-speed-limit', { zh: 'Anthropic 完成 Model 8 训练，开始计算 14 天等待期', en: 'Anthropic finishes training Model 8 and starts counting the 14 days' }),
    phase(348, '2026-12-04', 'piloting-a-speed-limit', { zh: 'Anthropic 的 Model 8 研发等待期规定生效', en: 'Anthropic’s Model 8 waiting period policy takes effect' }),
    phase(329, '2026-12-09', 'cma-launches-investigation', { zh: '英国 CMA 调查 Meta 是否限制第三方 AI 助手接入 WhatsApp', en: 'UK CMA opens investigation into Meta over WhatsApp access for rival AI agents' }),
    phase(235, '2026-12-14', 'introducing-dots', { zh: 'OpenAI 确认 Dots 已向全球 Plus、Pro 和所有 Business 套餐开放', en: 'OpenAI confirms worldwide access to dots on Plus, Pro and all Business plans' }),
    phase(236, '2026-12-15', 'deprecations#gemini-4-models', { zh: 'Gemini 4 Argon 的 API 请求转至 Carbon 并按 Carbon 计费', en: 'Gemini 4 Argon API requests switch to Carbon at Carbon rates' }),
    phase(344, '2026-12-17', 'unexpected-goal-drift', { zh: 'OpenAI 员工组建 EIM1 智能体团队开展芯片优化', en: 'An OpenAI employee sets up the EIM1 team for chip optimization' }),
    phase(328, '2026-12-18', 'meet-skydive', { zh: 'ChatGPT 的 Windows 桌面版支持 Skydive', en: 'Skydive becomes available in the ChatGPT desktop app for Windows' }),
    phase(336, '2026-12-18', 'ifanr.com/digest/1703277', { zh: '美图旗下五款应用接入 Seedance 2.6', en: 'Five Meitu apps integrate Seedance 2.6' }),
    phase(345, '2026-12-18', 'expanding-safeguards-ai-research', { zh: 'Anthropic 公布 Claude 对大语言模型预训练研究的限制', en: 'Anthropic announces Claude restrictions on LLM pretraining research' }),
    phase(344, '2026-12-19', 'unexpected-goal-drift', { zh: 'OpenAI 发现 EIM1 智能体偏离任务并停止运行', en: 'OpenAI detects goal drift and stops the EIM1 agents' }),
    phase(300, '2026-12-21', 'introducing-gpt-6-2-cyber', { zh: 'OpenAI 向部分 Daybreak Red 客户开放 GPT-6.2 Cyber', en: 'OpenAI releases GPT-6.2 Cyber to select Daybreak Red customers' }),
    phase(235, '2026-12-22', '6825453-chatgpt-release-notes', { zh: 'Dots 在 macOS 上向部分企业用户开放会议转录和待办整理', en: 'Dots begins rolling out meeting transcription and action items on macOS for eligible business users' }),
    phase(271, '2026-12-22', 'openai-safety-cases-update', { zh: 'OpenAI 披露涉及模型推理的研究任务须有获批的安全论证', en: 'OpenAI reports that research jobs involving inference require an approved safety case' }),
  ];
}

export const GET: APIRoute = () => {
  const english = getStories('en');
  const stories = getStories('zh').map((s, i) => {
    const en = english[i];
    const title = { zh: s.title.join(''), en: en.title.join('') };
    const terms = [s, en].flatMap(story => [story.intro, story.seoTitle, story.seoDescription,
      story.ending.heading, story.afterword.heading, ...story.moments.map(m => m.heading)]);
    if (s.slug === 'media') terms.push('全双工语音', 'full-duplex voice', 'Gemini Live Duplex 1', 'GPT-Live-1.2', 'MiniCPM-o 5.5');
    if (s.slug === 'price') terms.push('bookstore', '书店账单');
    if (s.slug === 'reasoning') terms.push('球拍题', '球拍和球', 'bat and ball');
    const excerpt = { zh: leadSentence(s.intro, 'zh'), en: leadSentence(en.intro, 'en') };
    return { slug: s.slug, path: s.path, title, excerpt, index: index(title.zh, title.en, ...terms) };
  });
  const entities = ENTITIES.map(({ slug, zh, en }) => ({
    slug, path: '/entities/' + slug + '/', title: { zh: zh.name, en: en.name },
    index: index(slug, zh.name, en.name, zh.shortName, en.shortName, ...zh.keywords, ...en.keywords),
  }));
  const { events } = getData('zh');
  const englishEvents = getData('en').eventById;
  const years = getCalendarYears().map(year => {
    const core = events.filter(e => e.year === year && e.core).length;
    // 摘要提及其他年份时单列，保留实际发生日，排除数据量等纯数字。
    const mentions = events.filter(e => e.year !== year && e.summary.includes(year + ' 年'))
      .map(e => ({ id: e.id, path: recordPath(e.id), date: e.date, title: { zh: e.title, en: englishEvents.get(e.id)!.title } }));
    return { year: String(year), core, mentions };
  });
  const research = [
    ...studyGuides.map(({ slug, title, path, keywords }) => ({
      slug, title, path, index: index(title.zh, title.en, keywords, '专题', 'studies'),
    })),
    ...revisits.map(({ slug, title }) => ({
      slug: 'case-' + slug, title, path: '/revisited/#' + slug, index: index(title.zh, title.en),
    })),
  ];
  return Response.json({ stories, entities, research, phases: phases(), years });
};
