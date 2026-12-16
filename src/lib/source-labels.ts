import type { Lang } from '../i18n';

// 优先用文章本身的短标题。固定在 URL 上，来源顺序变化时仍能对应原文。
const articles: Record<string, [string, string]> = {
  'deepseek.com/en/news/deepseek-r1': ['R1 官网发布稿', 'R1 release announcement'],
  'api-docs.deepseek.com/news/news250120': ['R1 开发者公告', 'R1 developer announcement'],
  'deepseek.com/en/news/deepseek-v3': ['V3 官网发布稿', 'V3 release announcement'],
  'kyutai.org/blog/2024-07-03-meet-moshi': ['Moshi 首次演示', 'Introducing Moshi'],
  'kyutai.org/blog/2024-09-18-moshi-release': ['Moshi 开源公告', 'Moshi open-source release'],
  'github.com/kyutai-labs/moshi': ['Moshi 代码仓库', 'Moshi source code'],
  'physicalintelligence.company/blog/pi0': ['π₀ 模型介绍', 'Introducing π₀'],
  'arxiv.org/abs/2410.24164': ['π₀ 研究论文', 'π₀ research paper'],
  'arxiv.org/abs/2307.15818': ['RT-2 研究论文', 'RT-2 research paper'],
  'openai.com/index/new-models-and-developer-products-announced-at-devday': ['DevDay 开发者公告', 'DevDay product announcements'],
  'openai.com/index/introducing-apps-in-chatgpt': ['ChatGPT 应用发布公告', 'Introducing apps in ChatGPT'],
  'openai.com/index/openai-amd-strategic-partnership': ['OpenAI 与 AMD 合作公告', 'OpenAI and AMD partnership'],
  'nature.com/articles/s41586-025-09422-z': ['DeepSeek-R1 研究论文', 'DeepSeek-R1 research paper'],
  'nature.com/articles/d41586-025-03015-6': ['《自然》新闻报道', 'Nature news report'],
  'techcrunch.com/2026/06/12/spacex-ipo-closes-up-19-and-delivers-the-worlds-first-trillionaire': ['SpaceX 上市首日表现', 'SpaceX’s first day of trading'],
  'techcrunch.com/2026/06/15/spacexs-biggest-ever-ipo-just-grew-to-85-7-billion-raised': ['SpaceX 募资额更新', 'Updated SpaceX IPO proceeds'],
  'blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-carbon-now-available': ['Gemini 4 Carbon 开放公告', 'Gemini 4 Carbon availability'],
  'blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon': ['Gemini 4 Neon 发布稿', 'Introducing Gemini 4 Neon'],
  'blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-argon': ['Gemini 4 Argon 模型介绍', 'Gemini 4 Argon overview'],
  'blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-argon': ['Gemini 4 Argon 发布稿', 'Introducing Gemini 4 Argon'],
};
const descriptions: Record<string, [string, string]> = {
  'deepmind.google': ['DeepMind 研究博客', 'DeepMind research blog'],
  'api-docs.deepseek.com': ['DeepSeek 开发者文档', 'DeepSeek API docs'],
  'deepseek.com': ['DeepSeek 官网', 'DeepSeek'],
  'openai.com': ['OpenAI 官网', 'OpenAI'],
  'anthropic.com': ['Anthropic 官网', 'Anthropic'],
  'blog.google': ['Google 官方博客', 'Google blog'],
  'ai.meta.com': ['Meta AI 博客', 'Meta AI blog'],
  'arxiv.org': ['论文预印本', 'Research preprint'],
  'huggingface.co': ['模型资料', 'Model on Hugging Face'],
  'github.com': ['代码仓库', 'Source repository'],
  'reuters.com': ['路透社报道', 'Reuters report'],
  'techcrunch.com': ['TechCrunch 报道', 'TechCrunch report'],
  'theverge.com': ['The Verge 报道', 'The Verge report'],
  'cnbc.com': ['CNBC 报道', 'CNBC report'],
  'news.qq.com': ['腾讯新闻报道', 'Tencent News report'],
  'finance.sina.com.cn': ['新浪财经报道', 'Sina Finance report'],
  'nature.com': ['《自然》文章', 'Nature article'],
  'theguardian.com': ['《卫报》报道', 'The Guardian report'],
  'help.openai.com': ['OpenAI 帮助文档', 'OpenAI help article'],
  'eur-lex.europa.eu': ['欧盟法规原文', 'EU legislation'],
  'consilium.europa.eu': ['欧盟理事会公告', 'Council of the EU press release'],
};

// 表格里留给来源的空间很小，优先显示机构名。新域名仍能直接查证。
const names: Record<string, string> = {
  'theverge.com': 'The Verge', 'axios.com': 'Axios', 'cnbc.com': 'CNBC', 'techcrunch.com': 'TechCrunch',
  'openai.com': 'OpenAI', 'developers.openai.com': 'OpenAI', 'anthropic.com': 'Anthropic',
  'deepseek.com': 'DeepSeek', 'api-docs.deepseek.com': 'DeepSeek', 'x.ai': 'xAI',
  'support.claude.com': 'Claude', 'platform.claude.com': 'Claude', 'blog.google': 'Google',
  'cursor.com': 'Cursor', 'prnewswire.com': 'PR Newswire', 'nvidianews.nvidia.com': 'NVIDIA',
  'metr.org': 'METR', 'minimax.io': 'MiniMax', 'ai.meta.com': 'Meta AI', 'qwen.ai': 'Qwen',
  'web.archive.org': 'Internet Archive',
};
export const publisherName = (host: string) => names[host] ?? host;

export function sourceLabels(sources: string[], lang: Lang) {
  const labels = sources.map(source => {
    const url = new URL(source);
    const host = url.hostname.replace(/^www\./, '');
    const pair = articles[host + url.pathname.replace(/\/$/, '')] ?? descriptions[host];
    return pair?.[lang === 'zh' ? 0 : 1] ?? publisherName(host);
  });
  return labels.map((label, i) => labels.indexOf(label) === labels.lastIndexOf(label)
    ? label : label + ' ' + labels.slice(0, i + 1).filter(t => t === label).length);
}
