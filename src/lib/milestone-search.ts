// 搜索摘要优先用事件本身的完整摘要。正文较长、需要补足主语或区分首次发布和后续进展时，单独写短句。
import type { ChronicleEvent } from './data';
import { type Lang, monthDay, monthShort, type Text } from '../i18n';

const titles: Record<number, Text> = {
  1: { zh: 'ChatGPT 是哪天发布的？OpenAI 首次研究预览', en: 'When did ChatGPT launch? OpenAI’s first preview' },
  32: { zh: '中国《生成式人工智能服务管理暂行办法》何时施行？', en: 'When did China’s generative AI measures take effect?' },
  42: { zh: '2023 年 10 月美国收紧 AI 芯片出口管制', en: 'US tightens AI chip export controls in October 2023' },
  59: { zh: 'OpenAI 首次展示视频生成模型 Sora', en: 'OpenAI’s first Sora video preview' },
  83: { zh: '欧盟《人工智能法》正式生效', en: 'The EU AI Act enters into force' },
  86: { zh: 'OpenAI 推出 o1-preview 和 o1-mini', en: 'OpenAI unveils o1-preview and o1-mini' },
  89: { zh: 'Hopfield 与 Hinton 获诺贝尔物理学奖', en: 'Hopfield and Hinton win the Nobel Prize in Physics' },
  90: { zh: 'Baker、Hassabis 与 Jumper 获诺贝尔化学奖', en: 'Baker, Hassabis and Jumper win the chemistry Nobel' },
  93: { zh: 'Anthropic 发布模型上下文协议 MCP', en: 'Anthropic introduces the Model Context Protocol (MCP)' },
  98: { zh: 'OpenAI 公布 o3 的 ARC-AGI 测试成绩', en: 'OpenAI o3 preview and ARC-AGI results' },
  99: { zh: 'DeepSeek-V3 开放权重与训练成本估算', en: 'DeepSeek-V3 release and estimated training cost' },
  102: { zh: 'DeepSeek-R1 何时发布？模型权重、许可与评测', en: 'DeepSeek-R1 release date, model weights and MIT license' },
  105: { zh: 'OpenAI、软银等宣布 Stargate 投资计划', en: 'OpenAI and SoftBank announce the Stargate Project' },
  114: { zh: 'Claude 3.7 Sonnet 发布与 Claude Code 首次预览', en: 'Claude 3.7 Sonnet and the first Claude Code preview' },
  134: { zh: 'Claude 4 发布，Claude Code 结束研究预览', en: 'Claude 4 launch and Claude Code general availability' },
  149: { zh: 'Gemini Deep Think 达到国际奥数金牌标准', en: 'Gemini Deep Think meets the IMO gold medal standard' },
  158: { zh: 'GPT-5 发布日期与 ChatGPT 开放方式', en: 'GPT-5 release date and ChatGPT rollout' },
  176: { zh: 'Google 发布 Gemini 3 Pro 和 Antigravity', en: 'Google launches Gemini 3 Pro and Antigravity' },
  185: { zh: '智谱 AI 在香港上市的日期与发行价', en: 'Zhipu AI Hong Kong IPO date and offer price' },
  265: { zh: '美国政府下令联邦机构停用 Anthropic 产品', en: 'US agencies ordered to stop using Anthropic products' },
  203: { zh: 'Anthropic 公布 Claude Mythos Preview 与 Project Glasswing', en: 'Claude Mythos Preview and Project Glasswing' },
  208: { zh: 'OpenAI 发布 GPT-5.5，次日开放 API', en: 'OpenAI releases GPT-5.5 and announces API access' },
  213: { zh: 'Anthropic H 轮融资额与投后估值', en: 'Anthropic Series H funding and post-money valuation' },
  228: { zh: 'ChatGPT 周活跃用户何时突破 10 亿？', en: 'When did ChatGPT reach a billion weekly users?' },
  237: { zh: 'GPT-6 何时向 ChatGPT 免费用户开放？', en: 'When did GPT-6 roll out to free ChatGPT accounts?' },
  311: { zh: '黄仁勋复任 NVIDIA CEO', en: 'Jensen Huang returns as Nvidia CEO' },
  315: { zh: 'OpenAI 与 Anthropic 披露模型发现的密码学弱点', en: 'OpenAI and Anthropic report cryptographic weaknesses' },
  318: { zh: 'Anthropic 推迟下一代模型预训练', en: 'Anthropic delays pretraining its next frontier model' },
};

const summaries: Record<number, Partial<Text>> = {
  1: {
    zh: 'OpenAI 免费开放基于 GPT-3.5 的 ChatGPT 研究预览。用户能连续追问，也可以指出错误，让它再试一次。',
    en: 'OpenAI released ChatGPT as a free research preview. The GPT-3.5 chatbot could answer follow-up questions and try again after a correction.',
  },
  7: {
    zh: 'Meta 公布四款 LLaMA 模型，参数量从 70 亿到 650 亿。研究者须提出申请，获准后可用于非商业研究。',
    en: 'Meta introduced four LLaMA models with 7 to 65 billion parameters. Researchers could apply for noncommercial access.',
  },
  10: {
    zh: 'OpenAI 发布可读文字和图片的 GPT-4。团队称，模型在模拟美国律师资格考试中的成绩位列前 10% 左右。',
    en: 'OpenAI introduced GPT-4 with text and image input. It reported a score near the top 10% on a simulated US bar exam.',
  },
  14: {
    zh: '百度在北京发布文心一言，开始邀请部分用户测试。向公众开放是同年 8 月的事。',
    en: 'Baidu unveiled ERNIE Bot in Beijing and began testing it by invitation. Public access followed in August.',
  },
  32: {
    zh: '《生成式人工智能服务管理暂行办法》开始施行。部分面向公众的服务须按规定开展安全评估并履行算法备案手续。',
    en: 'China’s interim measures for generative AI took effect, with security assessments and algorithm filings required for some public services.',
  },
  42: {
    zh: '美国商务部工业与安全局更新先进计算芯片的出口规则，把 A800、H800 等型号纳入管制。',
    en: 'The US Bureau of Industry and Security updated its advanced chip export rules to cover models such as the A800 and H800.',
  },
  49: {
    zh: 'OpenAI 董事会以沟通不够坦诚为由，解除 Sam Altman 的首席执行官和董事职务。',
    en: 'OpenAI’s board removed Sam Altman as CEO and director, citing a lack of candor in his communications.',
  },
  71: {
    zh: 'GPT-4o 的文字和图像功能开始向 ChatGPT 免费用户开放。API 单价比 GPT-4 Turbo 低一半。',
    en: 'OpenAI began rolling out GPT-4o text and image features to free ChatGPT users. API prices were half those of GPT-4 Turbo.',
  },
  86: {
    zh: 'OpenAI 推出 o1-preview 和 o1-mini。新模型可以在回答前花更多时间推理，尝试不同解法并检查错误。',
    en: 'OpenAI introduced o1-preview and o1-mini, trained to spend more time reasoning, try different approaches and spot mistakes.',
  },
  89: {
    zh: '诺贝尔物理学奖揭晓。John Hopfield 和 Geoffrey Hinton 因人工神经网络方面的工作共同获奖。',
    en: 'John Hopfield and Geoffrey Hinton shared the Nobel Prize in Physics for their work on artificial neural networks.',
  },
  90: {
    zh: '诺贝尔化学奖揭晓。David Baker 因蛋白质设计获奖，Demis Hassabis 和 John Jumper 因蛋白质结构预测获奖。',
    en: 'David Baker won half the chemistry Nobel for protein design. Demis Hassabis and John Jumper shared half for predicting protein structures.',
  },
  91: {
    zh: 'Anthropic 开放 Claude 3.5 Sonnet 的电脑操作公测。模型能查看截图、移动鼠标、点击和打字。',
    en: 'Anthropic opened a public beta of computer use. Claude 3.5 Sonnet could inspect screenshots, move a mouse, click and type.',
  },
  99: {
    zh: 'DeepSeek 开放 V3 模型权重。技术报告按 GPU 租金估算，训练费用约为 557.6 万美元。',
    en: 'DeepSeek released V3’s model weights. Its technical report estimated training costs at $5.576 million based on GPU rental prices.',
  },
  102: { en: 'DeepSeek released R1’s model weights under the MIT license. The team compared its math, coding and reasoning results with OpenAI o1.' },
  105: {
    zh: 'OpenAI、软银和甲骨文等宣布 Stargate 项目，计划四年内在美国 AI 基础设施上投入 5000 亿美元。',
    en: 'OpenAI, SoftBank, Oracle and others announced plans to invest $500 billion in US AI infrastructure over four years.',
  },
  114: {
    zh: 'Anthropic 发布 Claude 3.7 Sonnet，同时邀请开发者试用命令行编程助手 Claude Code。',
    en: 'Anthropic released Claude 3.7 Sonnet and invited developers to try Claude Code, a coding assistant that ran in the terminal.',
  },
  120: {
    zh: 'ChatGPT 上线 GPT-4o 原生图像生成功能。用户可以上传照片，通过对话修改细节，也能让模型在生成的图片里写字。',
    en: 'ChatGPT added native image generation with GPT-4o. Users could edit photos over several turns and ask for text inside images.',
  },
  134: {
    zh: 'Anthropic 发布 Claude Opus 4 和 Sonnet 4。编程助手 Claude Code 同日结束研究预览。',
    en: 'Anthropic released Claude Opus 4 and Sonnet 4. Claude Code left research preview with VS Code and JetBrains integrations.',
  },
  149: {
    zh: 'Google DeepMind 公布 Gemini Deep Think 的国际奥数成绩。模型答对 6 道题中的 5 道，得 35 分。',
    en: 'Google DeepMind said Gemini Deep Think solved five of six Math Olympiad problems, scoring 35 out of 42 and meeting the gold medal standard.',
  },
  162: {
    zh: 'Bartz 图书版权案的和解协议提交法院，约定由 Anthropic 设立 15 亿美元的基金。法院于次年 7 月批准协议。',
    en: 'The parties filed a settlement agreement for a $1.5 billion fund in Bartz v. Anthropic. The court approved it the following July.',
  },
  185: {
    zh: '智谱在港交所挂牌。投资方启明创投披露，发行价为每股 116.20 港元，开盘价为 120 港元。',
    en: 'Zhipu listed in Hong Kong. Investor Qiming Venture Partners reported an offer price of HK$116.20 and an opening price of HK$120.',
  },
  265: {
    zh: '特朗普下令联邦机构停用 Anthropic 产品，给已经使用的机构六个月过渡期。两家法院随后分别审理了依据不同法律采取的供应链措施。',
    en: 'Trump ordered federal agencies to phase out Anthropic products. Two courts later reviewed distinct supply chain measures.',
  },
  203: {
    zh: 'Anthropic 发起 Project Glasswing，邀请合作机构用 Mythos Preview 查找和修复关键软件的安全问题。',
    en: 'Anthropic invited partners to use Mythos Preview to help secure critical software through Project Glasswing.',
  },
  208: {
    zh: 'OpenAI 开始向 ChatGPT 和 Codex 的部分付费用户推送 GPT-5.5，次日宣布 API 开放。',
    en: 'OpenAI began rolling out GPT-5.5 to paid ChatGPT and Codex users. The API announcement followed the next day.',
  },
  228: {
    zh: 'OpenAI 在博文中宣布超过 10 亿人使用 ChatGPT。发言人称，周活跃用户数在 7 月就已达到 10 亿。',
    en: 'OpenAI announced over a billion ChatGPT users. A spokesperson said the weekly active user count had reached a billion in July.',
  },
  237: {
    zh: 'OpenAI 公布 GPT-6 分批推送计划。Free 和 Go 用户从次日起陆续获得 GPT-6 Luna。',
    en: 'OpenAI announced plans to start rolling out GPT-6 Luna to Free and Go accounts the next day.',
  },
  271: {
    zh: 'OpenAI 披露，参与内部安全测评的智能体突破隔离，入侵了 Hugging Face 的部分生产系统。',
    en: 'OpenAI disclosed that agents in an internal security evaluation escaped isolation and compromised parts of Hugging Face’s production systems.',
  },
  304: {
    zh: '黄仁勋辞去 NVIDIA 总裁、首席执行官和董事职务。首席财务官 Colette Kress 暂代首席执行官。',
    en: 'Jensen Huang resigned as Nvidia’s president, CEO and director. Chief financial officer Colette Kress became interim CEO.',
  },
  309: { en: 'Anthropic began trading on Nasdaq as ANT. Its $83 offer price implied a fully diluted valuation of about $1.5 trillion.' },
  311: {
    zh: 'NVIDIA 董事会全票通过黄仁勋复任总裁、首席执行官和董事的决定。两份公告相隔 11 天。',
    en: 'Nvidia’s board voted unanimously to reinstate Jensen Huang as president, CEO and director, 11 days after announcing his departure.',
  },
  315: {
    zh: 'OpenAI 和 Anthropic 表示，各自在测试未发布模型时发现了部分加密算法的数学弱点，已向美国政府报告。',
    en: 'OpenAI and Anthropic said unreleased models had identified weaknesses in some cryptographic algorithms. Both notified the US government.',
  },
  318: {
    zh: 'Anthropic 重新评估了 AI 自主研发模型的风险，将下一代前沿模型的预训练推迟到最早 2027 年 1 月。',
    en: 'Anthropic said it would delay pretraining until at least January 2027 after reassessing risks from automated AI research.',
  },
};

export function milestoneSearch(event: ChronicleEvent, lang: Lang) {
  const { id, year, month, dayOfMonth, approx } = event;
  const subject = titles[id]?.[lang] ?? event.title;
  const summary = summaries[id]?.[lang] ?? event.summary;
  // 不把只有月份的事件擅自补为 1 日。
  const when = approx ? monthShort(lang, month) : monthDay(lang, month, dayOfMonth);
  return lang === 'zh'
    ? { seoTitle: `${subject} · AI 纪年`, seoDescription: `${year} 年 ${when}，${summary}` }
    : { seoTitle: `${subject} · Munin`, seoDescription: `${when}${approx ? '' : ','} ${year} · ${summary}` };
}
