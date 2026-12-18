import type { Lang } from '../i18n';

// 优先用文章本身的短标题。固定在 URL 上，来源顺序变化时仍能对应原文。
const articles: Record<string, [string, string]> = {
  'openai.com/index/chatgpt': ['ChatGPT 研究预览', 'ChatGPT research preview'],
  'openai.com/index/chatgpt-plus': ['Plus 订阅公告', 'Plus subscription announcement'],
  'openai.com/index/announcing-the-stargate-project': ['Stargate 投资计划', 'Stargate investment plan'],
  'anthropic.com/news/claude-4': ['Claude 4 发布公告', 'Claude 4 announcement'],
  'anthropic.com/news/model-context-protocol': ['MCP 协议介绍', 'Introducing MCP'],
  'arxiv.org/abs/2412.19437': ['DeepSeek-V3 技术报告', 'DeepSeek-V3 technical report'],
  'arcprize.org/blog/oai-o3-pub-breakthrough': ['ARC Prize 测试记录', 'ARC Prize evaluation'],
  'nobelprize.org/prizes/physics/2024/press-release': ['诺贝尔物理学奖授奖说明', 'Nobel Prize in Physics announcement'],
  'nobelprize.org/prizes/chemistry/2024/press-release': ['诺贝尔化学奖授奖说明', 'Nobel Prize in Chemistry announcement'],
  'commission.europa.eu/news/ai-act-enters-force-2024-08-01_en': ['欧委会生效公告', 'EU notice of entry into force'],
  'digital-strategy.ec.europa.eu/en/news/eu-rules-general-purpose-ai-models-start-apply-bringing-more-transparency-safety-and-accountability': ['欧委会通用模型规则说明', 'EU guidance on general-purpose models'],
  'openai.com/index/navier-stokes-solution': ['OpenAI 研究说明与用量统计', 'OpenAI research and token counts'],
  'arxiv.org/abs/2610.08144': ['对 Lean 验证的质疑 · 预印本', 'Preprint on the Lean verification gap'],
  'anthropic.com/news/risk-report-updates': ['Anthropic 风险报告更新', 'Anthropic risk report update'],
  'anthropic.com/dec-2026-aird-risk-update': ['自动化研发风险评估', 'Automated R&D risk assessment'],
  'deepmind.google/discover/blog/ai-solves-imo-problems-at-silver-medal-level': ['DeepMind 2024 年奥数解题过程', 'DeepMind on its 2024 Olympiad solutions'],
  'deepmind.google/discover/blog/advanced-version-of-gemini-with-deep-think-officially-achieves-gold-medal-standard-at-the-international-mathematical-olympiad': ['DeepMind 2025 年奥数成绩与评分', 'DeepMind on its 2025 Olympiad results'],
  'openai.com/index/introducing-openai-o1-preview': ['o1-preview 发布公告', 'o1-preview announcement'],
  'openai.com/index/introducing-gpt-5': ['GPT-5 发布公告', 'GPT-5 announcement'],
  'openai.com/index/chatgpt-plugins': ['ChatGPT 插件公告', 'ChatGPT plugins announcement'],
  'anthropic.com/news/3-5-models-and-computer-use': ['Claude 电脑操作演示与说明', 'Claude computer use demo'],
  'anthropic.com/news/claude-3-7-sonnet': ['Claude Code 研究预览公告', 'Claude Code research preview'],
  'openai.com/index/chatgpt-can-now-see-hear-and-speak': ['ChatGPT 看图与语音公告', 'ChatGPT voice and vision announcement'],
  'deepmind.google/discover/blog/rt-2-new-model-translates-vision-and-language-into-action': ['DeepMind 介绍 RT-2', 'DeepMind on RT-2'],
  'openai.com/index/gpt-4-research': ['GPT-4 研究与定价说明', 'GPT-4 research and pricing'],
  'openai.com/index/gpt-4o-mini-advancing-cost-efficient-intelligence': ['GPT-4o mini 发布与定价', 'GPT-4o mini launch pricing'],
  'europarl.europa.eu/news/en/press-room/20240308IPR19015/artificial-intelligence-act-meps-adopt-landmark-law': ['欧洲议会表决结果', 'European Parliament vote'],
  'static-content.springer.com/esm/art%3A10.1038%2Fs41586-025-09422-z/MediaObjects/41586_2025_9422_MOESM1_ESM.pdf': ['R1 论文附表 4 · 计算费估算（PDF）', 'R1 supplement, Table 4 · Compute costs (PDF)'],
  'youtube.com/watch?v=Sq1QZB5baNw': ['Figure 01 现场演示', 'Figure 01 demo'],
  'mashable.com/article/figure-01-open-ai': ['Mashable 演示报道', 'Mashable on the demo'],
  'techcrunch.com/2025/01/27/deepseek-displaces-chatgpt-as-the-app-stores-top-app': ['美国 App Store 免费榜报道', 'US App Store free chart report'],
  'openai.com/index/hello-gpt-4o': ['GPT-4o 发布公告', 'GPT-4o announcement'],
  'techcrunch.com/2024/07/30/openai-releases-chatgpts-super-realistic-voice-feature': ['7 月语音试用报道', 'July voice trial report'],
  'x.com/OpenAI/status/1838642444365369814': ['OpenAI 语音开放公告', 'OpenAI voice rollout post'],
  'techcrunch.com/2024/09/24/openai-rolls-out-advanced-voice-mode-with-more-voices-and-a-new-look': ['9 月语音开放报道', 'September voice rollout report'],
  'digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai': ['欧委会适用时间表', 'EU application timeline'],
  'digital-strategy.ec.europa.eu/en/news/first-rules-artificial-intelligence-act-are-now-applicable': ['欧委会首批规则说明', 'EU notice on the first rules'],
  'anthropic.com/news/anthropic-prices-initial-public-offering': ['Anthropic 上市定价公告', 'Anthropic IPO pricing'],
  'anthropic.com/news/ipo-close': ['Anthropic 交割公告', 'Anthropic IPO closing'],
  'technode.com/2026/12/11/deepseek-reportedly-targets-250-billion-valuation-in-ipo-planned-for-mid-2027': ['TechNode 转述路透社报道', 'TechNode citing Reuters'],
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
  'cnnic.net.cn': 'CNNIC', 'arcprize.org': 'ARC Prize', 'osworld-v2.xlang.ai': 'OSWorld', 'cdn.openai.com': 'OpenAI',
  'technode.com': 'TechNode', 'mashable.com': 'Mashable', 'reuters.com': 'Reuters', 'theverge.com': 'The Verge', 'axios.com': 'Axios', 'cnbc.com': 'CNBC', 'techcrunch.com': 'TechCrunch',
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
    const key = host + url.pathname.replace(/\/$/, '');
    const pair = articles[key + url.search] ?? articles[key] ?? descriptions[host];
    if (pair) return pair[lang === 'zh' ? 0 : 1];
    const kind = sourceKind(source, lang);
    return kind === '来源' || kind === 'Source' ? publisherName(host) : publisherName(host) + ' · ' + kind;
  });
  return labels.map((label, i) => labels.indexOf(label) === labels.lastIndexOf(label)
    ? label : label + ' ' + labels.slice(0, i + 1).filter(t => t === label).length);
}

// 只描述点开后会读到的材料。未知网址用中性的“来源”，不替文章判断可信度。
const press = new Set([
  'aljazeera.com', 'apnews.com', 'axios.com', 'bbc.com', 'bloomberg.com', 'news.bloomberglaw.com',
  'chinadaily.com.cn', 'cn.chinadaily.com.cn', 'cls.cn', 'cnbc.com', 'euronews.com', 'finance.people.com.cn',
  'finance.sina.com.cn', 'forbes.com', 'fortune.com', 'jjckb.xinhuanet.com', 'm.bjnews.com.cn', 'm.thepaper.cn',
  'mashable.com', 'nbd.com.cn', 'news.cn', 'news.pedaily.cn', 'news.qq.com', 'npr.org', 'nytimes.com',
  'pandaily.com', 'reuters.com', 'stcn.com', 'techcrunch.com', 'technode.com', 'theguardian.com', 'thepaper.cn',
  'theverge.com', 'tmtpost.com', 'washingtonpost.com', 'xinhuanet.com', 'yicai.com', 'yicaiglobal.com',
]);

export function sourceKind(source: string, lang: Lang): string {
  const url = new URL(source);
  const host = url.hostname.replace(/^www\./, '');
  const zh = lang === 'zh';
  if (press.has(host) || (host === 'nature.com' && url.pathname.startsWith('/articles/d')))
    return zh ? '报道' : 'Report';
  if (url.pathname.endsWith('.pdf')) return 'PDF';
  if (host === 'arxiv.org') return zh ? '预印本' : 'Preprint';
  if (host === 'nature.com' && url.pathname.startsWith('/articles/s')) return zh ? '论文' : 'Paper';
  if (host === 'youtube.com' || host === 'youtu.be') return zh ? '视频' : 'Video';
  if (host === 'github.com') return zh ? '代码' : 'Code';
  if (host === 'x.com') return zh ? '帖子' : 'Post';
  if (host === 'eur-lex.europa.eu') return zh ? '法规' : 'Law';
  if (host === 'huggingface.co') return zh ? '模型' : 'Model';
  if (/^(docs|help|support|platform|developers)\./.test(host)) return zh ? '文档' : 'Docs';
  if ((host === 'deepseek.com' && url.pathname.includes('/news/')) ||
      host === 'nvidianews.nvidia.com' || host === 'prnewswire.com' ||
      (['anthropic.com', 'api-docs.deepseek.com', 'europarl.europa.eu', 'digital-strategy.ec.europa.eu'].includes(host)
        && url.pathname.includes('/news/')) ||
      (host === 'openai.com' && /^\/index\/(introducing-|hello-gpt-4o|new-models-|chatgpt-plugins|chatgpt-can-now-|gpt-4o-mini-|gpt-4-research)/.test(url.pathname)))
    return zh ? '公告' : 'Release';
  return zh ? '来源' : 'Source';
}
