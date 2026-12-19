// 核心实体时间线矩阵（自动从 events.yaml 与 en/events.yaml 匹配归类，支持事件级 entities / excludeEntities 精准覆写）。
import { getData, type ChronicleEvent } from './data';
import { type DatasetSlug } from './datasets';
import { type Lang } from '../i18n';

export type EntityGroup = 'frontier' | 'ecosystem' | 'china';

export interface EntityDef {
  slug: string;
  group: EntityGroup;
  match: RegExp;
  datasets?: DatasetSlug[];
  threads?: string[];
  zh: {
    name: string;
    shortName: string;
    dek: string;
    intro: string;
    seoTitle: string;
    seoDescription: string;
    keywords: string[];
  };
  en: {
    name: string;
    shortName: string;
    dek: string;
    intro: string;
    seoTitle: string;
    seoDescription: string;
    keywords: string[];
  };
}

export const ENTITIES: EntityDef[] = [
  {
    slug: 'openai',
    group: 'frontier',
    match: /\b(openai|chatgpt|gpt-?\d|gpt-?4o|gpt-oss|o1-preview|\bo1\b|\bo3\b|\bo4-mini|sora|dall[·.]?e|whisper api|codex|sam altman)\b/i,
    datasets: ['chatgpt-users', 'chatgpt-usage', 'llm-api-pricing', 'arc-agi-cost', 'ai-valuations', 'model-context-windows'],
    threads: ['users', 'agents', 'reasoning', 'price'],
    zh: {
      name: 'OpenAI 与 ChatGPT',
      shortName: 'OpenAI',
      dek: '从 ChatGPT 发布、GPT-4、o1 推理、GPT-5 到 GPT-6 与超过 12 亿的周活用户',
      intro: '自 2022 年 11 月 30 日发布 ChatGPT 起，OpenAI 成为生成式 AI 浪潮的原点。本页按时间整理 OpenAI 的模型发布、产品演进、董事会风波、估值融资与监管诉讼，每条附来源。',
      seoTitle: 'OpenAI 发展时间线｜ChatGPT 与 GPT 系列模型发布记录',
      seoDescription: 'ChatGPT、GPT-4 和 o1 分别何时发布？按日期查阅 OpenAI 的模型更新、董事会变动、融资和诉讼。',
      keywords: ['OpenAI 时间线', 'ChatGPT 发展史', 'GPT 模型发布历史', 'OpenAI 估值与大事记'],
    },
    en: {
      name: 'OpenAI & ChatGPT',
      shortName: 'OpenAI',
      dek: 'From ChatGPT’s launch, GPT-4, and o1 reasoning to GPT-6 and over 1.2B weekly users',
      intro: 'Starting with ChatGPT’s launch on November 30, 2022, this timeline tracks OpenAI’s model releases (GPT-4 through GPT-6 and o1/o3), product milestones, leadership upheaval, funding valuations, and lawsuits—every entry sourced.',
      seoTitle: 'OpenAI timeline and ChatGPT release history',
      seoDescription: 'When did ChatGPT, GPT-4 and o1 launch? Look up OpenAI model releases, board changes, funding rounds and lawsuits by date.',
      keywords: ['OpenAI timeline', 'ChatGPT version history', 'GPT release dates', 'OpenAI milestones'],
    },
  },
  {
    slug: 'anthropic',
    group: 'frontier',
    match: /\b(anthropic|claude|model context protocol|\bmcp\b|dario amodei)\b/i,
    datasets: ['ai-valuations', 'llm-api-pricing', 'ai-time-horizon', 'computer-task-completion', 'model-context-windows'],
    threads: ['agents', 'capital', 'rules', 'price'],
    zh: {
      name: 'Anthropic 与 Claude',
      shortName: 'Anthropic',
      dek: '从第一代 Claude 到纳斯达克上市，按发行价计算的完全稀释估值约 1.5 万亿美元',
      intro: '追踪 Anthropic 从首批 Claude 模型、Artifacts、计算机操作、开放协议 MCP 与 Claude Code，到安全博弈、版权和解与纳斯达克上市的时间线。',
      seoTitle: 'Anthropic 发展时间线｜Claude 各版本、MCP 与 Claude Code',
      seoDescription: '从最初的 Claude 到操作电脑、调用工具和编写代码，按日期查阅模型更新、MCP 发布和 Anthropic 的上市记录。',
      keywords: ['Anthropic 时间线', 'Claude 版本发布历史', 'Claude Code 发展史', 'Anthropic IPO'],
    },
    en: {
      name: 'Anthropic & Claude',
      shortName: 'Anthropic',
      dek: 'From Claude 1 to a Nasdaq listing at a fully diluted valuation of about $1.5T',
      intro: 'A sourced chronology of Anthropic and the Claude model family—from Claude 2 and 3 through Computer Use, MCP, Claude Code, Mythos Preview, US government disputes, and its Nasdaq IPO.',
      seoTitle: 'Anthropic timeline and Claude model release dates',
      seoDescription: 'Trace Claude from its first release to computer use and Claude Code. Check when Anthropic introduced MCP and when it listed on Nasdaq.',
      keywords: ['Anthropic timeline', 'Claude release history', 'Claude Code launch', 'Anthropic IPO'],
    },
  },
  {
    slug: 'google-deepmind',
    group: 'frontier',
    match: /\b(google|deepmind|gemini|bard|alphafold|alphaproof|alphageometry|alphaevolve|alphagenome|\bveo\b|\bgenie\b|notebooklm|antigravity|rt-2|demis hassabis)\b/i,
    datasets: ['model-context-windows', 'ai-time-horizon', 'llm-api-pricing', 'arc-agi-cost'],
    threads: ['science', 'entry', 'media', 'embodied'],
    zh: {
      name: 'Google DeepMind 与 Gemini',
      shortName: 'Google DeepMind',
      dek: '从 Bard 到 Gemini 4，追踪蛋白质结构预测和达到国际奥数金牌标准的解题系统',
      intro: '梳理 Google Brain 与 DeepMind 合并以来在基础模型（Gemini 1 到 4）、长上下文、AI for Science（AlphaFold 3、AlphaGenome）、Veo 视频、Genie 世界模型与搜索入口的完整脉络。',
      seoTitle: 'Google DeepMind 时间线｜Gemini、AlphaFold 与 AI 科研进展',
      seoDescription: '从 Google Brain 与 DeepMind 合并到 Gemini 系列发布，查阅 AlphaFold 3 的研究成果、奥数成绩和视频模型 Veo 的演进。',
      keywords: ['Google Gemini 时间线', 'DeepMind 大事记', 'Gemini 版本历史', 'AlphaFold 3'],
    },
    en: {
      name: 'Google DeepMind & Gemini',
      shortName: 'Google DeepMind',
      dek: 'From Bard to Gemini 4, protein structure prediction and the Math Olympiad gold medal standard',
      intro: 'Every major Google and DeepMind AI milestone since 2023: the Brain-DeepMind merger, Gemini 1 through 4, million-token context, AlphaFold 3, gold-standard Olympiad results, Veo, and Genie world models.',
      seoTitle: 'Google DeepMind timeline, from Gemini to AlphaFold',
      seoDescription: 'Follow the Google Brain and DeepMind merger, Gemini releases, AlphaFold 3 research, Math Olympiad results and Veo video models.',
      keywords: ['Google Gemini timeline', 'DeepMind milestones', 'Gemini release history', 'AlphaFold 3'],
    },
  },
  {
    slug: 'nvidia',
    group: 'ecosystem',
    match: /\b(nvidia|blackwell|vera rubin|\brubin\b|h100|h200|\bh20\b|jensen huang|groq)\b|英伟达|黄仁勋/i,
    datasets: ['nvidia-datacenter-revenue'],
    threads: ['capital', 'china'],
    zh: {
      name: 'NVIDIA 与 AI 算力',
      shortName: 'NVIDIA',
      dek: '从市值 1 万亿到 5 万亿美元、Blackwell/Rubin 平台与芯片出口管制',
      intro: '从 Blackwell 到 Rubin，英伟达怎样更新芯片平台？沿时间线对照市值、数据中心营收、对华出口管制，以及 2026 年 11 月的两份人事公告。',
      seoTitle: '英伟达 NVIDIA 时间线｜AI 芯片、数据中心营收与市值',
      seoDescription: 'Blackwell 和 Rubin 何时亮相？按日期查阅 NVIDIA 的芯片发布、出口管制和市值变化，对照每季度的数据中心营收。',
      keywords: ['NVIDIA AI 时间线', '英伟达大事记', 'Blackwell Rubin 芯片', '英伟达市值与营收'],
    },
    en: {
      name: 'Nvidia & AI Compute',
      shortName: 'Nvidia',
      dek: 'From $1T to $5T market cap, Blackwell & Rubin chips, and export controls',
      intro: 'Follow Nvidia from Blackwell to Rubin, with market valuations, data center revenue, US export controls and the two November 2026 announcements about Jensen Huang’s roles.',
      seoTitle: 'Nvidia timeline of AI chips, revenue and market value',
      seoDescription: 'Look up the Blackwell and Rubin announcements, follow changes in US chip export controls and compare Nvidia’s quarterly data center revenue.',
      keywords: ['Nvidia AI timeline', 'Nvidia Blackwell Rubin', 'Nvidia market cap history', 'Jensen Huang'],
    },
  },
  {
    slug: 'coding-agents',
    group: 'ecosystem',
    match: /\b(cursor|devin|windsurf|claude code|codex|antigravity|grok build|github copilot|swe-bench)\b/i,
    datasets: ['ai-time-horizon'],
    threads: ['agents', 'capital'],
    zh: {
      name: 'AI 编程与代码 Agent',
      shortName: 'AI 编程 Agent',
      dek: '从编辑器补全代码到终端里的开发助手，再到 Cursor 并购',
      intro: '从 GitHub Copilot 到 Claude Code，哪些工具可以修改文件、运行测试？按时间查阅这些工具的发布记录和 Cursor 的融资、收购进展。',
      seoTitle: 'AI 编程工具时间线｜Cursor、Claude Code、Codex 与 Devin',
      seoDescription: '从补全代码到独立修复故障，按发布时间查阅 Cursor、Devin、Claude Code 和 Codex 的功能变化，以及相关公司的融资与收购。',
      keywords: ['AI 编程 Agent 时间线', 'Claude Code 发展史', 'Cursor 估值收购', 'AI 代码助手演进'],
    },
    en: {
      name: 'AI Coding Agents',
      shortName: 'Coding agents',
      dek: 'From code completion and terminal assistants to the acquisition of Cursor',
      intro: 'Which tools can edit files and run tests? Follow GitHub Copilot, Claude Code and other releases alongside the funding rounds and acquisition of Cursor.',
      seoTitle: 'AI coding tools timeline, from Devin to Claude Code',
      seoDescription: 'When did coding assistants begin fixing bugs and running tests? Check releases, funding and acquisitions involving Cursor, Devin, Claude Code and Codex.',
      keywords: ['AI coding agents timeline', 'Claude Code history', 'Cursor acquisition', 'Devin AI'],
    },
  },
  {
    slug: 'meta-llama',
    group: 'frontier',
    match: /\b(meta|llama|segment anything|yann lecun|scale ai|superintelligence lab)\b/i,
    datasets: ['model-context-windows'],
    threads: ['open', 'people', 'embodied'],
    zh: {
      name: 'Meta 与 Llama 生态',
      shortName: 'Meta / Llama',
      dek: '从 LLaMA 的研究许可到 Llama 2 的商用条件与后续版本',
      intro: '第一代 LLaMA 由 Meta 逐一审核研究申请，Llama 2 开始允许有条件商用。沿时间线查看后续模型发布、SAM 图像分割和团队变动。',
      seoTitle: 'Meta AI 时间线｜LLaMA 与 Llama 2、3、4 的发布和开放',
      seoDescription: '第一代 LLaMA 向哪些人开放？按时间追踪 Llama 模型权重的发布、Meta 对 Scale AI 的投资与研究团队的变化。',
      keywords: ['Meta Llama 时间线', 'Llama 版本发布历史', 'Meta AI 开源', 'Yann LeCun'],
    },
    en: {
      name: 'Meta & Llama',
      shortName: 'Meta / Llama',
      dek: 'From research access to LLaMA to commercial terms for Llama 2 and later releases',
      intro: 'Meta reviewed individual research applications for LLaMA. Llama 2 allowed commercial use subject to conditions. Follow the model releases, SAM image segmentation and changes to the research team.',
      seoTitle: 'Meta AI timeline and Llama model release history',
      seoDescription: 'Who could access the original LLaMA? Follow Meta’s model releases, changes in access to weights, investment in Scale AI and research team moves.',
      keywords: ['Meta AI timeline', 'Llama release history', 'Llama 3 Llama 4', 'Yann LeCun Meta'],
    },
  },
  {
    slug: 'xai',
    group: 'frontier',
    match: /\b(xai|grok|elon musk|spacex|colossus)\b|马斯克/i,
    datasets: ['llm-api-pricing', 'ai-valuations'],
    threads: ['capital', 'people', 'agents'],
    zh: {
      name: 'xAI、Grok 与马斯克',
      shortName: 'xAI / Grok',
      dek: '从起诉 OpenAI、Grok 系列迭代到 SpaceX 合并 xAI 并收购 Cursor',
      intro: '沿时间线查看 Grok 的版本更新、xAI 的算力集群建设、马斯克诉 OpenAI 案的一审裁决，以及 SpaceX 收购 xAI 和 Cursor 的进展。',
      seoTitle: 'xAI 与 Grok 时间线｜模型发布、OpenAI 诉讼与 SpaceX 收购',
      seoDescription: '查阅 Grok 各版本的发布时间，沿时间线了解 xAI 如何建设算力集群、马斯克与 OpenAI 的诉讼经过，以及 SpaceX 收购 xAI 的进展。',
      keywords: ['xAI 时间线', 'Grok 版本历史', 'SpaceX 收购 xAI', '马斯克 OpenAI 诉讼'],
    },
    en: {
      name: 'xAI, Grok & SpaceX',
      shortName: 'xAI / Grok',
      dek: 'From suing OpenAI and Grok releases to SpaceX’s xAI merger and Cursor deal',
      intro: 'Follow Grok releases, xAI’s computing clusters, the trial court’s ruling in Musk’s suit against OpenAI and SpaceX’s acquisitions of xAI and Cursor.',
      seoTitle: 'xAI timeline of Grok releases and the SpaceX acquisition',
      seoDescription: 'Find Grok launch dates and follow xAI’s computing investments, Elon Musk’s lawsuit against OpenAI and the SpaceX acquisition of xAI.',
      keywords: ['xAI timeline', 'Grok release history', 'SpaceX acquires xAI', 'Musk OpenAI lawsuit'],
    },
  },
  {
    slug: 'mistral',
    group: 'frontier',
    match: /\b(mistral|mixtral|nemochonk)\b/i,
    threads: ['open', 'price'],
    zh: {
      name: 'Mistral AI',
      shortName: 'Mistral',
      dek: '从 Mistral 7B、Mixtral 8x7B 开源 MoE 到万亿参数 Large 4 与 Mistral 5 预览版许可',
      intro: '追踪法国 AI 实验室 Mistral AI 从 7B 与 Mixtral 8x7B 混合专家模型起步，经由 Mistral Large 商业合作，到开放万亿参数权重与 Mistral 5 预览版许可条款的演进。',
      seoTitle: 'Mistral AI 时间线｜Mistral 7B、Mixtral 与 Mistral 5 发布记录',
      seoDescription: '查阅 Mistral 7B、Mixtral 8x7B、Mistral Large 4 与 Mistral 5 Flash/Nano 预览版的发布日期、权重许可与原始出处。',
      keywords: ['Mistral AI 时间线', 'Mistral 7B', 'Mixtral 8x7B', 'Mistral Large'],
    },
    en: {
      name: 'Mistral AI',
      shortName: 'Mistral',
      dek: 'From Mistral 7B and Mixtral 8x7B MoE to trillion-parameter Large 4 and Mistral 5 previews',
      intro: 'Follow French lab Mistral AI from Mistral 7B and Mixtral 8x7B through Mistral Large, trillion-parameter open weights in Large 4, and the Mistral 5 Flash and Nano preview licenses.',
      seoTitle: 'Mistral AI timeline, from Mistral 7B to Mistral 5 previews',
      seoDescription: 'Look up release dates, open-weight terms and primary sources for Mistral 7B, Mixtral 8x7B, Mistral Large 4 and Mistral 5 previews.',
      keywords: ['Mistral AI timeline', 'Mistral 7B release', 'Mixtral 8x7B', 'Mistral Large'],
    },
  },
  {
    slug: 'apple',
    group: 'ecosystem',
    match: /\b(apple intelligence|siri)\b|\bapple\b(?=.*(?:siri|ai|intelligence|gemini))/i,
    threads: ['entry', 'agents'],
    zh: {
      name: 'Apple 与 Siri AI',
      shortName: 'Apple',
      dek: '从 WWDC 发布 Apple Intelligence、引入 Gemini 底层能力到推出新版 Siri AI',
      intro: '梳理苹果将生成式 AI 融入系统级入口与语音助手的路径：2024 年 WWDC 公布 Apple Intelligence，2026 年确认引入 Gemini 能力并推出新版 Siri AI。',
      seoTitle: '苹果 Apple AI 时间线｜Apple Intelligence 与新版 Siri AI',
      seoDescription: '按日期查阅苹果发布 Apple Intelligence、选用 Gemini 升级底层能力以及推出 Siri AI 的关键记录与出处。',
      keywords: ['Apple Intelligence 时间线', '苹果 AI 大事记', 'Siri AI', 'Apple Gemini'],
    },
    en: {
      name: 'Apple & Siri AI',
      shortName: 'Apple',
      dek: 'From Apple Intelligence at WWDC to adopting Gemini and launching Siri AI',
      intro: 'Track Apple’s path into system-wide generative AI: announcing Apple Intelligence in June 2024, partnering on Gemini for a rebuilt Siri, and launching Siri AI in June 2026.',
      seoTitle: 'Apple AI timeline, from Apple Intelligence to Siri AI',
      seoDescription: 'Check dates and primary sources for Apple Intelligence, Apple’s Gemini partnership for Siri and the launch of Siri AI.',
      keywords: ['Apple AI timeline', 'Apple Intelligence launch', 'Siri AI', 'Apple Gemini'],
    },
  },
  {
    slug: 'perplexity',
    group: 'ecosystem',
    match: /\bperplexity\b/i,
    datasets: ['ai-valuations'],
    threads: ['entry', 'capital'],
    zh: {
      name: 'Perplexity',
      shortName: 'Perplexity',
      dek: '从 2022 年底推出带引用的答案引擎，到估值连续跃升至 350 亿美元',
      intro: '记录 Perplexity 自 2022 年 12 月上线带引用的答案搜索引擎以来，在搜索入口竞争与多轮高额融资估值中的关键节点，每条附原始出处。',
      seoTitle: 'Perplexity 时间线｜AI 答案搜索上线与多轮融资估值',
      seoDescription: 'Perplexity 何时上线，又在哪些节点披露 200 亿至 350 亿美元估值？按日期查阅完整来源与估值对照。',
      keywords: ['Perplexity 时间线', 'Perplexity 估值', 'AI 搜索引擎历史', 'Perplexity 融资'],
    },
    en: {
      name: 'Perplexity',
      shortName: 'Perplexity',
      dek: 'From launching a citation-backed answer engine in late 2022 to a $35B valuation',
      intro: 'A sourced chronology of Perplexity from its December 2022 answer-engine launch through successive valuation milestones reaching $35 billion in December 2026.',
      seoTitle: 'Perplexity timeline, from launch to $35B valuation',
      seoDescription: 'When did Perplexity launch, and how did its valuation move from $20B to $35B? Check sourced dates and valuation records.',
      keywords: ['Perplexity timeline', 'Perplexity valuation', 'AI answer engine history', 'Perplexity funding'],
    },
  },
  {
    slug: 'microsoft',
    group: 'ecosystem',
    match: /\b(microsoft|copilot|bing|azure|inflection|suleyman|phi-)\b|微软/i,
    threads: ['entry', 'capital', 'people'],
    zh: {
      name: 'Microsoft 与 Copilot',
      shortName: 'Microsoft',
      dek: '从百亿美元投资 OpenAI、新 Bing、Microsoft 365 Copilot 到招揽 Inflection',
      intro: '梳理微软在生成式 AI 周期中的关键落子：Azure 独家云合作、新 Bing 与 Edge 挑战搜索、全线办公套件接入 Copilot 以及 Inflection 人才与技术授权交易。',
      seoTitle: '微软 AI 时间线｜OpenAI 合作、必应与 Microsoft 365 Copilot',
      seoDescription: '微软如何把生成式 AI 带进搜索和办公软件？查看与 OpenAI 的合作、新版必应、Microsoft 365 Copilot 和 Inflection 团队的关键日期。',
      keywords: ['微软 AI 时间线', 'Microsoft Copilot 发展史', '微软 OpenAI 合作', '新 Bing'],
    },
    en: {
      name: 'Microsoft & Copilot',
      shortName: 'Microsoft',
      dek: 'From multibillion OpenAI backing and new Bing to Microsoft 365 Copilot and Inflection',
      intro: 'Follow Microsoft’s AI strategy since 2023: expanding its OpenAI partnership, launching AI-powered Bing, embedding Copilot across Microsoft 365, and hiring Inflection’s co-founders.',
      seoTitle: 'Microsoft AI timeline, from Bing to Microsoft 365 Copilot',
      seoDescription: 'Trace Microsoft’s OpenAI partnership, the launch of AI search in Bing, Copilot in Microsoft 365 and the arrival of Inflection’s co-founders.',
      keywords: ['Microsoft AI timeline', 'Microsoft Copilot history', 'Microsoft OpenAI partnership', 'Bing AI'],
    },
  },
  {
    slug: 'deepseek',
    group: 'china',
    match: /\bdeepseek\b|\bdeepinfer\b/i,
    datasets: ['llm-api-pricing', 'model-context-windows'],
    threads: ['china', 'open', 'reasoning', 'price'],
    zh: {
      name: 'DeepSeek 深度求索',
      shortName: 'DeepSeek',
      dek: '从 V2 的推理效率、V3 的训练费用到 R1 的论文与许可',
      intro: 'DeepSeek 先后公布了哪些技术和费用数据？从 V2 与前代模型的比较开始，核对 V3 和 R1 的训练费用，再看 V4 与 DeepInfer 支持哪些硬件。',
      seoTitle: 'DeepSeek 发展时间线｜V2、V3、R1 和 V4 发布记录',
      seoDescription: 'DeepSeek-R1 何时开放权重，论文又何时刊登在《自然》？查阅 V2 的推理效率测试、V3 的训练费用和 V4 的发布记录。',
      keywords: ['DeepSeek 时间线', 'DeepSeek-R1 发布日期', 'DeepSeek-V3 V4', '深度求索大事记'],
    },
    en: {
      name: 'DeepSeek',
      shortName: 'DeepSeek',
      dek: 'From V2 inference and V3 training costs to R1’s paper and license',
      intro: 'Compare DeepSeek’s V2 results with the previous model, check which costs the V3 and R1 reports cover, and follow the release of V4 and the DeepInfer inference framework.',
      seoTitle: 'DeepSeek timeline and release dates for V2, V3, R1 and V4',
      seoDescription: 'When did DeepSeek release R1’s weights and publish its Nature paper? Check V2 inference results, V3 training costs and the V4 launch.',
      keywords: ['DeepSeek timeline', 'DeepSeek-R1 release date', 'DeepSeek V3 V4 history', 'DeepSeek open source'],
    },
  },
  {
    slug: 'alibaba-qwen',
    group: 'china',
    match: /\b(alibaba|qwen|tongyi)\b|阿里|通义千问|千问/i,
    datasets: ['model-context-windows'],
    threads: ['china', 'open'],
    zh: {
      name: '阿里巴巴与通义千问 Qwen',
      shortName: '阿里 Qwen',
      dek: '从通义千问发布、Qwen-7B 开源到 Qwen3 混合推理与 Qwen4-Max',
      intro: '记录阿里云与通义千问（Qwen）家族的持续演进：2023 年首批发布与开源 Qwen-7B，随后 Qwen2.5、Qwen3 混合思考与 Qwen4-Max 成为全球最具影响力的开源权重家族之一。',
      seoTitle: '阿里通义千问时间线｜Qwen 模型发布与权重开放',
      seoDescription: '按时间追踪阿里云的通义千问系列，从早期 Qwen-7B 的权重开放，到 Qwen3 的混合推理和 Qwen4-Max 的长上下文。',
      keywords: ['通义千问时间线', 'Qwen 版本发布历史', '阿里 AI 开源', 'Qwen3 Qwen4'],
    },
    en: {
      name: 'Alibaba & Qwen',
      shortName: 'Alibaba Qwen',
      dek: 'From Tongyi Qianwen and Qwen-7B open weights to Qwen3 and Qwen4-Max',
      intro: 'Tracking Alibaba’s Qwen (Tongyi Qianwen) family from its 2023 launch and first open-source weights through Qwen2.5, Qwen3 hybrid reasoning, and million-token Qwen4-Max.',
      seoTitle: 'Alibaba Qwen timeline and model release history',
      seoDescription: 'Trace Alibaba’s Tongyi Qianwen models from the release of Qwen-7B weights to hybrid reasoning in Qwen3 and long context in Qwen4-Max.',
      keywords: ['Alibaba Qwen timeline', 'Qwen release history', 'Qwen3 Qwen4', 'Tongyi Qianwen'],
    },
  },
  {
    slug: 'bytedance-doubao',
    group: 'china',
    match: /\b(bytedance|doubao|seedance|volcano engine)\b|字节|豆包|火山引擎/i,
    threads: ['china', 'users', 'price', 'media'],
    zh: {
      name: '字节跳动、豆包与 Seedance',
      shortName: '字节 / 豆包',
      dek: '从豆包开启“厘时代”降价、日活破亿、日均 180 万亿 token 到 Seedance 视频模型',
      intro: '汇总字节跳动与火山引擎在消费级 AI 应用（豆包 App 日活破亿）、API 低价普及、多模态视频生成（Seedance）与日均调用规模上的关键里程碑。',
      seoTitle: '字节跳动 AI 时间线｜豆包用户、API 价格与 Seedance',
      seoDescription: '豆包日活跃用户何时过亿？查阅字节跳动的 API 降价、火山引擎每日 token 调用量，以及 Seedance 视频模型的发布记录。',
      keywords: ['字节豆包时间线', '豆包日活数据', 'Seedance 视频模型', '火山引擎大模型'],
    },
    en: {
      name: 'ByteDance, Doubao & Seedance',
      shortName: 'ByteDance / Doubao',
      dek: 'From aggressive API price cuts and 100M+ Doubao DAU to Seedance video models',
      intro: 'A sourced chronology of ByteDance’s AI push: Doubao’s 2024 price cuts, passing 100M daily active users, scaling to 180T daily token calls on Volcano Engine, and Seedance video generation.',
      seoTitle: 'ByteDance AI timeline for Doubao and Seedance',
      seoDescription: 'When did Doubao reach 100 million daily users? Track ByteDance’s API price cuts, daily token volume on Volcano Engine and Seedance video releases.',
      keywords: ['ByteDance AI timeline', 'Doubao DAU users', 'Seedance video model', 'Volcano Engine AI'],
    },
  },
  {
    slug: 'minimax',
    group: 'china',
    match: /\b(minimax|hailuo)\b|海螺/i,
    datasets: ['model-context-windows'],
    threads: ['china', 'open', 'media'],
    zh: {
      name: 'MiniMax 与海螺',
      shortName: 'MiniMax',
      dek: '从海螺视频、400 万上下文 MiniMax-01、M1 推理开源到港股上市',
      intro: '记录 MiniMax 在长上下文线性注意力架构（MiniMax-01）、海螺视频生成、开源推理模型 MiniMax-M1 以及 2026 年初登陆香港联交所的完整时间线。',
      seoTitle: 'MiniMax 时间线｜海螺视频、M1 推理模型与港股上市',
      seoDescription: '从海螺视频到 MiniMax-01 的 400 万 token 上下文，按日期查阅产品发布、M1 权重开放与香港上市的记录。',
      keywords: ['MiniMax 时间线', 'MiniMax 上市', 'MiniMax-01 M1', '海螺视频 AI'],
    },
    en: {
      name: 'MiniMax & Hailuo',
      shortName: 'MiniMax',
      dek: 'From Hailuo video and 4M-context MiniMax-01 to M1 open weights and Hong Kong IPO',
      intro: 'Tracking MiniMax across Hailuo video generation, the 4M-token linear-attention MiniMax-01, open-source reasoning model MiniMax-M1, and its January 2026 Hong Kong Stock Exchange IPO.',
      seoTitle: 'MiniMax timeline, from Hailuo video to its Hong Kong IPO',
      seoDescription: 'Find dates and sources for Hailuo video, the four-million-token context window in MiniMax-01, the release of M1 weights and the Hong Kong listing.',
      keywords: ['MiniMax timeline', 'MiniMax Hong Kong IPO', 'MiniMax-01 M1', 'Hailuo AI video'],
    },
  },
  {
    slug: 'moonshot-kimi',
    group: 'china',
    match: /\b(moonshot|kimi)\b|月之暗面/i,
    threads: ['china', 'reasoning', 'open'],
    zh: {
      name: '月之暗面与 Kimi',
      shortName: '月之暗面 / Kimi',
      dek: '从 200 万字长文本出圈、k1.5 推理对标 o1 到 K2 Thinking 开源',
      intro: '梳理月之暗面（Moonshot AI）与 Kimi 的关键里程碑：长上下文对话应用破圈、与 DeepSeek-R1 同日发布 k1.5，以及支持连续数百次工具调用的 Kimi K2 Thinking 开放权重。',
      seoTitle: '月之暗面 Kimi 时间线｜长文本、k1.5 与 K2 Thinking',
      seoDescription: 'Kimi k1.5 与 DeepSeek-R1 在同一天发布。回看月之暗面从长文本对话到推理和连续调用工具的进展。',
      keywords: ['Kimi 时间线', '月之暗面大事记', 'Kimi k1.5', 'Kimi K2 Thinking'],
    },
    en: {
      name: 'Moonshot AI & Kimi',
      shortName: 'Moonshot / Kimi',
      dek: 'From long-context breakout and k1.5 reasoning to open-weight Kimi K2 Thinking',
      intro: 'Follow Moonshot AI and Kimi from its long-context consumer surge and same-day k1.5 reasoning launch alongside DeepSeek-R1 to open-weight Kimi K2 Thinking with sustained tool use.',
      seoTitle: 'Moonshot AI timeline for Kimi k1.5 and K2 Thinking',
      seoDescription: 'Kimi k1.5 arrived on the same day as DeepSeek-R1. Follow Moonshot AI’s work on long context, reasoning and tool use in K2 Thinking.',
      keywords: ['Moonshot AI timeline', 'Kimi AI history', 'Kimi k1.5', 'Kimi K2 Thinking'],
    },
  },
  {
    slug: 'zhipu-glm',
    group: 'china',
    match: /\b(zhipu|chatglm|glm-?\d|z\.ai)\b|智谱/i,
    datasets: ['ai-valuations'],
    threads: ['china', 'open'],
    zh: {
      name: '智谱 AI 与 GLM',
      shortName: '智谱 / GLM',
      dek: '从 ChatGLM-6B 到 GLM 系列发布与智谱在香港上市',
      intro: '2023 年 3 月，智谱和清华大学发布 ChatGLM-6B。跟随 GLM 系列的发布记录，查阅智谱在 2026 年 1 月 8 日上市的发行价与首日开盘价。',
      seoTitle: '智谱 AI 时间线｜ChatGLM、GLM 系列与港股上市',
      seoDescription: '从智谱与清华大学共同发布 ChatGLM-6B 到 GLM-4 和 GLM-5，查看各版本的开放记录和智谱在香港上市的日期与发行价。',
      keywords: ['智谱 AI 时间线', '智谱港股上市', 'ChatGLM GLM 历史', '智谱发行价'],
    },
    en: {
      name: 'Zhipu AI & GLM',
      shortName: 'Zhipu / GLM',
      dek: 'From ChatGLM-6B and the GLM series to Zhipu’s Hong Kong listing',
      intro: 'Zhipu and Tsinghua University released ChatGLM-6B in March 2023. Follow the GLM series and compare the offer and opening prices when Zhipu listed in Hong Kong on January 8, 2026.',
      seoTitle: 'Zhipu AI timeline, from ChatGLM to its Hong Kong IPO',
      seoDescription: 'Follow Zhipu AI and Tsinghua University’s ChatGLM-6B release, later GLM models and the date and offer price of Zhipu’s Hong Kong listing.',
      keywords: ['Zhipu AI timeline', 'Zhipu Hong Kong IPO', 'ChatGLM GLM history', 'Zhipu offer price'],
    },
  },
  {
    slug: 'baidu-ernie',
    group: 'china',
    match: /\b(baidu|ernie)\b|百度|文心/i,
    threads: ['china', 'open'],
    zh: {
      name: '百度与文心大模型',
      shortName: '百度 / 文心',
      dek: '从文心一言邀请测试、向公众开放到文心 4.5 开放权重',
      intro: '2023 年 3 月 16 日，百度开始邀请用户测试文心一言。8 月 31 日，普通用户可以自行注册。后来的文心 4.5 又向开发者开放了模型权重。',
      seoTitle: '百度文心时间线｜文心一言发布、公众开放与文心 4.5',
      seoDescription: '文心一言从邀请测试到向公众开放，间隔了多久？查阅百度的发布记录、备案进展和文心 4.5 的权重开放时间。',
      keywords: ['百度文心一言时间线', 'ERNIE 4.5 开源', '百度大模型大事记'],
    },
    en: {
      name: 'Baidu & ERNIE',
      shortName: 'Baidu / ERNIE',
      dek: 'From ERNIE Bot’s invitation test and public rollout to ERNIE 4.5 weights',
      intro: 'Baidu began inviting testers to ERNIE Bot on March 16, 2023. The service opened to the public on August 31. With ERNIE 4.5, developers later gained access to model weights.',
      seoTitle: 'Baidu ERNIE timeline, from invitation tests to open weights',
      seoDescription: 'How long did it take ERNIE Bot to move from invitations to public access? Check Baidu’s launch dates, regulatory approval and ERNIE 4.5 release.',
      keywords: ['Baidu ERNIE timeline', 'ERNIE Bot launch date', 'ERNIE 4.5 open source'],
    },
  },
];

export const ENTITY_BY_SLUG = new Map(ENTITIES.map((e) => [e.slug, e]));

export interface EntityView {
  slug: string;
  group: EntityGroup;
  name: string;
  shortName: string;
  dek: string;
  intro: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  datasets: DatasetSlug[];
  threads: string[];
  events: ChronicleEvent[];
  core: ChronicleEvent[];
  sourceCount: number;
}

let matchCache: Map<string, Set<number>> | null = null;

function buildMatchCache(): Map<string, Set<number>> {
  if (matchCache) return matchCache;
  const zh = getData('zh').events;
  const enById = getData('en').eventById;
  matchCache = new Map();
  for (const def of ENTITIES) {
    const ids = new Set<number>();
    for (const e of zh) {
      if (e.excludeEntities?.includes(def.slug)) continue;
      if (e.entities?.includes(def.slug)) {
        ids.add(e.id);
        continue;
      }
      const ee = enById.get(e.id);
      const hay = [e.title, e.summary, ee?.title, ee?.summary].filter(Boolean).join(' ');
      if (def.match.test(hay)) ids.add(e.id);
    }
    matchCache.set(def.slug, ids);
  }
  return matchCache;
}

export function getEntityView(slug: string, lang: Lang): EntityView {
  const def = ENTITY_BY_SLUG.get(slug)!;
  const { events: allEvents } = getData(lang);
  const ids = buildMatchCache().get(slug) ?? new Set<number>();
  const events = allEvents.filter((e) => ids.has(e.id));
  const core = events.filter((e) => e.core);
  const sourceCount = new Set(events.flatMap((e) => e.sources)).size;
  const copy = def[lang];
  const zh = lang === 'zh';
  const brand = zh ? 'AI 纪年' : 'Munin';
  const seoTitle = `${copy.seoTitle} · ${brand}`;

  return {
    slug: def.slug,
    group: def.group,
    name: copy.name,
    shortName: copy.shortName,
    dek: copy.dek,
    intro: copy.intro,
    seoTitle,
    seoDescription: copy.seoDescription,
    keywords: copy.keywords,
    datasets: def.datasets ?? [],
    threads: def.threads ?? [],
    events,
    core,
    sourceCount,
  };
}

export function getEntitiesForEvent(eventId: number, lang: Lang): { slug: string; shortName: string }[] {
  const cache = buildMatchCache();
  return ENTITIES.filter((def) => cache.get(def.slug)?.has(eventId)).map((def) => ({
    slug: def.slug,
    shortName: def[lang].shortName,
  }));
}
