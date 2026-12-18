import type { APIRoute } from 'astro';
import { comparisons } from '../../lib/comparisons';
import { indexText } from '../../lib/search-query';

// 题名之外，收录读者可能记住的事物、用词和两边比较的对象。两种语言共用这一小份索引。
const aliases: Record<string, string> = {
  'token-bill': '书店|书店账单|bookshop|bookstore|分词器|分词账单|分词实验|词元|中文摘要|tokenizer|tokenization|token bill|GPT-4 Turbo|GPT-4o|tiktoken',
  'laundry-score': '叠衣服|叠衣机器人|折衣服|叠T恤|衣篮|归位|具身智能|π0|pi0|Physical Intelligence|folding clothes|laundry|shirt',
  'funding-flows': 'OpenAI融资|估值|员工卖股|老股转让|132亿美元|OpenAI funding|share sale|valuation|secondary shares',
  'imo-cutoffs': '奥数金牌线|IMO|Gemini Deep Think|DeepMind|AlphaProof|AlphaGeometry|gold medal|cutoff',
  'image-signals': 'AI标识|生成合成内容|平台标识|图片水印|隐式标识|截图能当实拍吗|元数据|SynthID|C2PA|AI image|watermark|metadata|screenshot',
  'qwen-licenses': 'Qwen许可|Qwen3|通义千问|商用许可|开源协议|权重|Apache 2.0|license|licence|commercial use',
  'two-roles': 'OpenAI董事会|奥特曼|回归|复职|Sam Altman|100天|108天|board of directors|reinstatement',
  'two-clocks': 'Claude Opus 4|双时钟|7小时|20分钟|100分钟|任务时长|成功率|乐天|METR|Rakuten|time horizon|7 hours|20 minutes',
  'quarter-vs-year': '英伟达财报|英伟达营收|数据中心|季营收|财季|季度收入|NVIDIA revenue|quarterly sales|FY25 Q3',
  'shopping-agent': '买洗衣机|购物助手|确认购买|下单|代购|Operator|deep research|ChatGPT agent|AI shopping|washing machine',
  'sora-voice': 'Sora发布|高级语音|Advanced Voice Mode|语音模式',
  'training-costs': 'DeepSeek训练成本|训练费用|GPU小时|DeepSeek-V3|DeepSeek-R1|training costs|GPU hours',
  'claude-code-release': 'Claude Code发布|编程助手|研究预览|Claude Code launch|general availability',
};

export const GET: APIRoute = () => Response.json(comparisons.map(({ title, path }) => {
  const terms = aliases[path.split('#')[1]] ?? '';
  return { title, path, index: [title.zh, title.en, ...terms.split('|')].map(indexText).join('|') };
}));
