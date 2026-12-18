// 核心实体时间线矩阵（16 个高搜索量机构/产品生态，自动从 events.yaml 与 en/events.yaml 匹配归类，零日常维护成本）。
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
      intro: 'A sourced chronology of Anthropic and the Claude model family—from Claude 2 and 3 through Computer Use, MCP, Claude Code, Mythos Preview, US government disputes, and its record Nasdaq IPO.',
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
      intro: '记录英伟达在生成式 AI 算力周期中的全部关键节点：市值跃升、单日历史级波动、Blackwell 与 Rubin 芯片路线、对华出口管制反复以及黄仁勋辞职又复职事件。',
      seoTitle: '英伟达 NVIDIA 时间线｜AI 芯片、数据中心营收与市值',
      seoDescription: 'Blackwell 和 Rubin 何时亮相？按日期查阅 NVIDIA 的芯片发布、出口管制和市值变化，对照每季度的数据中心营收。',
      keywords: ['NVIDIA AI 时间线', '英伟达大事记', 'Blackwell Rubin 芯片', '英伟达市值与营收'],
    },
    en: {
      name: 'Nvidia & AI Compute',
      shortName: 'Nvidia',
      dek: 'From $1T to $5T market cap, Blackwell & Rubin chips, and export controls',
      intro: 'Tracking Nvidia’s role at the center of AI compute: $1T to $5T market value, Blackwell and Vera Rubin architectures, US export controls on H20/H200, and Jensen Huang’s dramatic November 2026 leadership episode.',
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
      dek: '从 Devin、Cursor、Claude Code 年化 25 亿美元到 SpaceX 收购 Cursor',
      intro: '软件工程是 AI Agent 最先规模化落地的领域。本页汇总 Devin、Claude Code、Codex、Cursor、Windsurf、Antigravity 与 Grok Build 的关键发布、收入与并购节点。',
      seoTitle: 'AI 编程工具时间线｜Cursor、Claude Code、Codex 与 Devin',
      seoDescription: '从补全代码到独立修复故障，按发布时间查阅 Cursor、Devin、Claude Code 和 Codex 的功能变化，以及相关公司的融资与收购。',
      keywords: ['AI 编程 Agent 时间线', 'Claude Code 发展史', 'Cursor 估值收购', 'AI 代码助手演进'],
    },
    en: {
      name: 'AI Coding Agents',
      shortName: 'Coding agents',
      dek: 'From Devin, Cursor, and Claude Code’s $2.5B run rate to SpaceX’s $60B acquisition',
      intro: 'Software engineering became the breakout arena for autonomous AI agents. Follow the sourced timeline of Devin, Claude Code, OpenAI Codex, Cursor, Windsurf, Antigravity, and Grok Build.',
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
      dek: '从 LLaMA 权重外泄引爆开源、Llama 2/3/4 到 LeCun 离职与高薪挖角',
      intro: '梳理 Meta 自 2023 年开放 LLaMA 权重以来在开源大模型（Llama 2、Llama 3.1 405B、Llama 4）、SAM 视觉分割、投资 Scale AI 与人才重组上的完整记录。',
      seoTitle: 'Meta AI 时间线｜LLaMA 与 Llama 2、3、4 的发布和开放',
      seoDescription: '第一代 LLaMA 向哪些人开放？按时间追踪 Llama 模型权重的发布、Meta 对 Scale AI 的投资与研究团队的变化。',
      keywords: ['Meta Llama 时间线', 'Llama 版本发布历史', 'Meta AI 开源', 'Yann LeCun'],
    },
    en: {
      name: 'Meta & Llama',
      shortName: 'Meta / Llama',
      dek: 'From leaked LLaMA weights and Llama 2–4 to LeCun’s exit and the superintelligence lab',
      intro: 'Tracing Meta’s AI arc from LLaMA’s 2023 leak that ignited open-weight LLMs through Llama 2, Llama 3.1 405B, Llama 4, SAM, Scale AI investment, and Yann LeCun’s departure.',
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
      intro: '记录马斯克与 xAI 的关键事件：Grok 模型迭代、大规模算力集群建设、起诉 OpenAI 案终结、SpaceX 合并 xAI 上市以及收购 Cursor 整合 Grok Build。',
      seoTitle: 'xAI 与 Grok 时间线｜模型发布、OpenAI 诉讼与 SpaceX 收购',
      seoDescription: '查阅 Grok 各版本的发布时间，沿时间线了解 xAI 如何建设算力集群、马斯克与 OpenAI 的诉讼经过，以及 SpaceX 收购 xAI 的进展。',
      keywords: ['xAI 时间线', 'Grok 版本历史', 'SpaceX 收购 xAI', '马斯克 OpenAI 诉讼'],
    },
    en: {
      name: 'xAI, Grok & SpaceX',
      shortName: 'xAI / Grok',
      dek: 'From suing OpenAI and Grok releases to SpaceX’s xAI merger and Cursor deal',
      intro: 'A sourced record of Elon Musk’s AI push: xAI’s Grok model releases, the OpenAI lawsuit verdict, SpaceX’s merger with xAI and IPO, and the $60B Cursor acquisition rolled into Grok Build.',
      seoTitle: 'xAI timeline of Grok releases and the SpaceX acquisition',
      seoDescription: 'Find Grok launch dates and follow xAI’s computing investments, Elon Musk’s lawsuit against OpenAI and the SpaceX acquisition of xAI.',
      keywords: ['xAI timeline', 'Grok release history', 'SpaceX acquires xAI', 'Musk OpenAI lawsuit'],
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
      dek: '从 V2 价格战、V3 开源、R1 震动华尔街登上《自然》到 V4 与昇腾适配',
      intro: '完整记录 DeepSeek 改写全球 AI 格局的关键节点：DeepSeek-V2 触发 API 降价潮、V3 与 MIT 许可的 R1 开源并登上《自然》、登顶美国 App Store 引发算力股震荡，以及 V4 与 DeepInfer。',
      seoTitle: 'DeepSeek 发展时间线｜V2、V3、R1 和 V4 发布记录',
      seoDescription: 'DeepSeek-R1 何时开放权重，论文又何时刊登在《自然》？查阅 V2 的 API 定价、V3 的训练费用和 V4 的发布记录。',
      keywords: ['DeepSeek 时间线', 'DeepSeek-R1 发布日期', 'DeepSeek-V3 V4', '深度求索大事记'],
    },
    en: {
      name: 'DeepSeek',
      shortName: 'DeepSeek',
      dek: 'From V2’s price war and open-source V3/R1 to Nature publication and V4',
      intro: 'Every milestone in DeepSeek’s rise: V2 triggering China’s API price war, open-source V3 and MIT-licensed R1 (published in Nature and rattling Nvidia’s stock), V4, and DeepInfer for Huawei Ascend.',
      seoTitle: 'DeepSeek timeline and release dates for V2, V3, R1 and V4',
      seoDescription: 'When did DeepSeek release R1’s weights and publish its Nature paper? Check the timeline alongside V2 pricing, V3 training costs and the V4 launch.',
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
      dek: '从开源 ChatGLM-6B 启蒙中文社区到港股上市“大模型第一股”',
      intro: '记录智谱 AI 与 GLM 系列的发展轨迹：2023 年 3 月联合清华开源 ChatGLM-6B、GLM-4/5 持续开源迭代，以及 2026 年 1 月 8 日在港交所挂牌成为“大模型第一股”。',
      seoTitle: '智谱 AI 时间线｜ChatGLM、GLM 系列与港股上市',
      seoDescription: '从智谱与清华大学共同发布 ChatGLM-6B 到 GLM-4 和 GLM-5，查看各版本的开放记录和智谱在香港上市的日期与发行价。',
      keywords: ['智谱 AI 时间线', '智谱港股上市', 'ChatGLM GLM 历史', '大模型第一股'],
    },
    en: {
      name: 'Zhipu AI & GLM',
      shortName: 'Zhipu / GLM',
      dek: 'From open-source ChatGLM-6B to China’s first listed LLM company in Hong Kong',
      intro: 'Tracing Zhipu AI and the GLM series from open-sourcing ChatGLM-6B with Tsinghua University in March 2023 through GLM-4/5 open weights and its landmark January 2026 Hong Kong IPO.',
      seoTitle: 'Zhipu AI timeline, from ChatGLM to its Hong Kong IPO',
      seoDescription: 'Follow Zhipu AI and Tsinghua University’s ChatGLM-6B release, later GLM models and the date and offer price of Zhipu’s Hong Kong listing.',
      keywords: ['Zhipu AI timeline', 'Zhipu Hong Kong IPO', 'ChatGLM GLM history', 'first listed LLM company'],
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
      dek: '从国内大厂首发文心一言、首批备案开放到文心 4.5 走向开源',
      intro: '梳理百度与文心大模型（ERNIE）的演进节点：2023 年 3 月 16 日率先发布文心一言、8 月首批通过备案向公众开放，以及从闭源路线转向开源文心 4.5 的战略转折。',
      seoTitle: '百度文心时间线｜文心一言发布、公众开放与文心 4.5',
      seoDescription: '文心一言从邀请测试到向公众开放，间隔了多久？查阅百度的发布记录、备案进展和文心 4.5 的权重开放时间。',
      keywords: ['百度文心一言时间线', 'ERNIE 4.5 开源', '百度大模型大事记'],
    },
    en: {
      name: 'Baidu & ERNIE',
      shortName: 'Baidu / ERNIE',
      dek: 'From China’s first Big Tech ChatGPT rival to open-sourcing ERNIE 4.5',
      intro: 'Tracking Baidu’s ERNIE trajectory from launching ERNIE Bot on March 16, 2023 and opening in China’s first approved batch to pivoting toward open weights with ERNIE 4.5.',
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
