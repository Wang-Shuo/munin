import type { Text } from '../../i18n';

export const developerChecked = '2026-12-18';
export const developerNextReview = '2027-03-18';

interface DeveloperSource {
  id: string;
  date: string;
  url: string;
  publisher: string;
  title: Text;
}

// Dates on GitHub entries refer to the pinned snapshots, not the dates of the experiments.
export const developerSources = [
  {
    id: 'copilot', date: '2023-02-13', publisher: 'Peng et al. · arXiv',
    url: 'https://arxiv.org/abs/2302.06590',
    title: { zh: 'GitHub Copilot 实验，见论文第 3 至 5 页', en: 'GitHub Copilot experiment, pp. 3–5' },
  },
  {
    id: 'trial', date: '2025-07-10', publisher: 'METR',
    url: 'https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/',
    title: { zh: '首轮实验公告及后续更新提示', en: 'Original trial announcement and update notice' },
  },
  {
    id: 'paper', date: '2025-07-25', publisher: 'METR · arXiv',
    url: 'https://arxiv.org/abs/2507.09089v2',
    title: { zh: '研究论文第 2 版，见第 2.3、3.2 节及附录 C、D', en: 'Research paper, v2. See §§ 2.3, 3.2 and appendices C and D' },
  },
  {
    id: 'first-data', date: '2026-02-23', publisher: 'METR · GitHub',
    url: 'https://github.com/METR/Measuring-Early-2025-AI-on-Exp-OSS-Devs/tree/7ff2d7670235f531dff77eff58355bd77392f396',
    title: { zh: '首轮匿名数据与分析代码，固定版本', en: 'Original trial data and analysis code, pinned version' },
  },
  {
    id: 'follow-up', date: '2026-02-24', publisher: 'METR',
    url: 'https://metr.org/blog/2026-02-24-uplift-update/',
    title: { zh: '为什么要更改开发者生产率实验设计', en: 'Why METR changed its developer productivity experiment' },
  },
  {
    id: 'later-data', date: '2026-02-24', publisher: 'METR · GitHub',
    url: 'https://github.com/METR/Measuring-Late-2025-AI-on-OSS-Devs/tree/55f007216a26493f0a9b7650ab3191cad7fb9e7f',
    title: { zh: '后续实验匿名数据与分析代码，固定版本', en: 'Follow-up data and analysis code, pinned version' },
  },
  {
    id: 'merge', date: '2026-03-10', publisher: 'METR',
    url: 'https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/',
    title: { zh: '研究札记 · 通过 SWE-bench 测试的代码能合并吗？', en: 'Research note on merging patches that pass SWE-bench' },
  },
  {
    id: 'survey', date: '2026-05-11', publisher: 'METR',
    url: 'https://metr.org/blog/2026-05-11-ai-usage-survey/',
    title: { zh: '349 名技术工作者自述 AI 对工作价值的影响', en: 'Survey of 349 technical workers on the value of their work' },
  },
  {
    id: 'shipping', date: '2026-09-06', publisher: 'Demirer, Musolff & Yang',
    url: 'https://www.mertdemirer.com/Papers/Demirer_Writing_vs_shipping_code.pdf',
    title: { zh: '工作论文 · 从提交代码到发布软件（PDF）', en: 'Working paper on writing and shipping code (PDF)' },
  },
  {
    id: 'pilot', date: '2026-11-30', publisher: 'METR',
    url: 'https://metr.org/notes/2026-11-30-measuring-ai-uplift-on-a-fixed-research-task/',
    title: { zh: '研究札记 · 在同一道优化题上比较两款模型', en: 'Research note comparing two models on one fixed task' },
  },
] as const satisfies readonly DeveloperSource[];

// Recalculated from the pinned trial CSV. Minutes per task, with within-arm
// mean imputation for post-review time (7 missing values without AI, 9 with).
export const trialTimes = [
  { allowed: false, n: 110, predicted: 106.1818181818, before: 90.9, after: 9.7087378641 },
  { allowed: true, n: 136, predicted: 116.0588235294, before: 119.5404411765, after: 14.9448818898 },
] as const;

// 100 × (exp(β) − 1) for AI assignment in log(total) ~ assignment + log(forecast without AI).
// Both trials use HC3 confidence intervals here, so the estimates share a common precision.
// The follow-up numbers are for completed tasks with valid times, not all 57 people enrolled.
export const trialEstimates = [
  { group: { zh: '首轮', en: 'Original' }, people: 16, tasks: 246, pct: 18.8, low: 1.3, high: 39.4 },
  { group: { zh: '后续 · 回访', en: 'Returning' }, people: 9, tasks: 137, pct: -18.1, low: -38.4, high: 8.8 },
  { group: { zh: '后续 · 新加入', en: 'New' }, people: 44, tasks: 690, pct: -3.6, low: -14.7, high: 9.0 },
] as const;
