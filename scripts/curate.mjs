// 一次性整理：在 import-md.mjs 的解析结果上加编辑层（线索归属、编者按、视频标注），输出 src/data/*.yaml。
// 用法：node scripts/import-md.mjs && node scripts/curate.mjs
// 输出之后 src/data/*.yaml 就是唯一数据源，日常更新直接改 YAML。重新运行本脚本会覆盖手工修改。
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import YAML from 'yaml';

const inDir = resolve('scripts/.import');
const outDir = resolve('src/data');
const read = (f) => JSON.parse(readFileSync(resolve(inDir, f), 'utf8'));
const events = read('events.json');
const metrics = read('metrics.json');
const predictions = read('predictions.json');

// ---------- 线索（主题）：每条线索是一组穿过时间的事件 ----------
const THREADS = {
  agents: [17, 46, 63, 91, 93, 97, 106, 109, 114, 118, 127, 131, 134, 148, 166, 168, 171, 173, 176, 179, 180, 187, 190, 197, 199, 208, 212, 218, 222, 235, 240],
  price: [8, 10, 46, 69, 71, 74, 80, 99, 158, 169, 177, 208, 225, 231, 232, 233, 234, 238],
  users: [1, 4, 33, 35, 46, 94, 95, 113, 155, 168, 182, 201, 220, 228, 237],
  china: [12, 14, 19, 26, 27, 31, 32, 33, 40, 41, 42, 47, 57, 67, 69, 74, 76, 87, 99, 100, 102, 104, 107, 108, 116, 118, 119, 125, 126, 128, 136, 137, 139, 140, 144, 146, 150, 152, 153, 160, 163, 169, 173, 178, 182, 183, 185, 186, 188, 189, 190, 192, 193, 194, 196, 198, 205, 209, 211, 216, 220, 224, 227, 229, 232],
  open: [7, 9, 12, 18, 22, 23, 26, 28, 30, 31, 39, 47, 53, 68, 81, 87, 99, 100, 102, 124, 128, 139, 144, 146, 152, 153, 156, 169, 173, 190, 193, 198, 209, 224, 227],
  capital: [3, 25, 34, 38, 65, 88, 101, 105, 107, 117, 122, 133, 135, 138, 147, 161, 164, 165, 170, 172, 175, 179, 183, 184, 185, 186, 189, 191, 195, 202, 207, 213, 215, 217, 229, 230, 242],
  science: [10, 70, 82, 89, 90, 98, 130, 142, 149],
  media: [13, 30, 36, 54, 59, 72, 76, 96, 120, 123, 125, 132, 136, 137, 140, 141, 157, 159, 163, 167, 192, 194, 210],
  rules: [16, 21, 24, 27, 29, 32, 42, 43, 44, 52, 55, 64, 75, 83, 103, 110, 126, 129, 151, 154, 160, 162, 181, 203, 205, 211, 221, 231, 234, 236],
  people: [20, 21, 49, 50, 66, 73, 78, 89, 90, 112, 138, 143, 147, 197],
};

// ---------- 编者按：由主片旁白改写，去掉视频里的相对时间（“两天后”“三周前”） ----------
const NOTES = {
  1: 'OpenAI 以“研究预览”的名义放出 ChatGPT。底下的模型 GPT-3.5 并不全新，新的是这个谁都能打字的聊天框。',
  7: 'Meta 把 LLaMA 交给研究者，权重很快流了出去——开源这条线就此埋下。',
  10: '一张手画的草图，拍给它，它就写出了一个网页。',
  14: '百度在北京发布文心一言——中国的追赶，从这一天正式开始。',
  46: '不到一年，每周有一亿人在用 ChatGPT。',
  49: '董事会开除了 Altman。五天里，员工联名请愿，他又回来了。',
  59: '东京下雪的街头，没有一帧是拍的。但要说清楚：能生成逼真的画面，不等于它正确理解了画面里发生的事。',
  65: '黄仁勋在台上举起新一代芯片 Blackwell。这些模型背后，是越来越多的算力。',
  69: 'DeepSeek 把价格打了下来；几天后豆包把输入价定到每千 token 0.0008 元，国内的价格战开始了。',
  71: 'GPT-4o 开口说话：会笑、会被打断、能实时翻译。',
  80: 'GPT-4 刚出来时，输入一百万 token 要 30 美元；GPT-4o mini 是 0.15。',
  86: 'o1 换了一条路：不是在训练时把模型做得更大，而是在回答前让它多想一会儿。',
  89: '诺贝尔物理学奖和化学奖连着两天颁给了做 AI 的人。',
  90: 'AlphaFold 是 DeepMind 自己的一条研究线，早在 ChatGPT 之前就开始了，不是 ChatGPT 带出来的。',
  91: 'Claude 开始自己移动鼠标、点按钮。很慢，但它在操作电脑了。',
  93: '连接模型与工具、数据的开放标准。一年后，它被移交给 Linux 基金会旗下的 Agentic AI Foundation。',
  98: '在专门考“举一反三”的 ARC-AGI 上拿到 75.7%。但会推理不等于不会错：分数再高，答案也还得有人检查。',
  99: '技术报告写着训练成本约 557.6 万美元——按 GPU 租金算。',
  102: 'R1 开源，水平对标 o1，App 冲上美国 App Store 第一。',
  114: 'Claude Code 出现在程序员的终端里。你说需求，它自己改代码、跑测试。',
  120: '全网的头像都变成了吉卜力画风，Altman 发推说 GPU 要融化了。',
  134: '从研究预览到正式发布，Claude Code 用了三个月。',
  149: 'AI 用自然语言做奥数题，拿到了 IMO 金牌标准。',
  172: '2023 年 5 月它的市值才第一次碰到 1 万亿美元。',
  185: '智谱在港交所挂牌，成了“大模型第一股”；第二天 MiniMax 也上市了。',
  203: 'Anthropic 做出了一个模型，却决定先不公开，只给少数伙伴拿去修漏洞。',
  213: '从 E 轮的 615 亿美元到 9650 亿，用了不到 15 个月。',
  228: '从每周一亿人到十亿人，用了不到三年。',
  237: '回答不再只是文字，而是能直接点的界面。',
};

// 主片骨架里明确标出的待复核数字
const EXTRA_VERIFY = {
  107: '跌幅与蒸发市值的数字需二次核实。',
};

// 核心时刻视频的入点说明（取自“入出点”一列）
const VIDEO_LABELS = {
  1: 'Chatting with ChatGPT 演示',
  10: '手绘草图 → 网站',
  46: '推出 GPTs',
  59: 'Tokyo Snow',
  65: 'Blackwell 登场',
  71: '情绪语音',
  86: 'Aha moment',
  89: '宣布获奖',
  98: 'GPQA',
  102: 'Market reaction',
  120: '“We are launching native images”',
  203: 'Mythos capabilities',
};

const threadsOf = {};
for (const [slug, ids] of Object.entries(THREADS)) {
  for (const id of ids) {
    if (!events.find((e) => e.id === id)) throw new Error(`线索 ${slug} 引用了不存在的事件 #${id}`);
    (threadsOf[id] ??= []).push(slug);
  }
}

const out = events.map((e) => {
  const o = {
    id: e.id,
    date: e.date,
    title: e.title,
    summary: e.summary,
    category: e.category,
  };
  if (e.core) o.core = true;
  if (threadsOf[e.id]) o.threads = threadsOf[e.id];
  if (NOTES[e.id]) o.note = NOTES[e.id];
  const verify = [e.verify, EXTRA_VERIFY[e.id]].filter(Boolean).join(' ');
  if (verify) o.verify = verify;
  if (e.video) {
    o.video = { title: e.video.title, url: e.video.url };
    if (e.video.t) o.video.t = e.video.t;
    if (VIDEO_LABELS[e.id]) o.video.label = VIDEO_LABELS[e.id];
  }
  o.sources = e.sources.map((s) => s.url);
  return o;
});

// ---------- 预测：补上可度量的时间窗（只收录原话里明确给出的） ----------
const WINDOWS = {
  'Geoffrey Hinton|2023-05-12': { claim: '超越人类智能', from: '2028', to: '2043' },
  'Jensen Huang 黄仁勋|2023-11-29': { claim: 'AI 通过那些测试', to: '2028-11', met: '2025-07-21' },
  '杨植麟|2024-02-29|AGI': { claim: '一定程度的 AGI', to: '2027-02' },
  'Elon Musk|2024-03-13': { claim: '比全人类加起来更聪明', to: '2029', checkpoint: { date: '2025', label: '比任何单个人类更聪明' } },
  'Sam Altman|2024-09-23': { claim: '超级智能', to: '2030', approx: true },
  'Dario Amodei|2024-10': { claim: '强大 AI', from: '2026', open: true },
};
const predOut = predictions
  .map((p) => {
    const key = `${p.who}|${p.date}`;
    const win = WINDOWS[key] ?? (p.who === '杨植麟' && p.quote.includes('AGI') ? WINDOWS['杨植麟|2024-02-29|AGI'] : undefined);
    let reason = p.reason;
    // 主片骨架注明：LeCun 离开 Meta 创业一事待核
    if (p.who === 'Yann LeCun') reason = reason.replace(/(LeCun 2025 年离开 Meta 创[^，；。]*)/, '$1（待核实）');
    return {
      date: p.date,
      who: p.who,
      quote: p.quote,
      ...(p.zh ? { zh: p.zh } : {}),
      ...(p.context ? { context: p.context } : {}),
      verdict: p.verdict,
      reason,
      source: p.source.url,
      sourceLabel: p.source.label,
      ...(win ? { window: win } : {}),
    };
  })
  .sort((a, b) => a.date.localeCompare(b.date));

// ---------- 数据线索 ----------
const metricsOut = {
  wau: {
    title: 'ChatGPT 周活跃用户',
    unit: '百万',
    note: '时间间隔不均匀。2025-08 为 OpenAI“本周将达到”的说法。',
    points: metrics.wau.map((p, i) => ({
      month: p.month,
      value: p.value,
      source: [
        'https://www.theverge.com/2023/11/6/23948386/chatgpt-active-user-count-openai-developer-conference',
        'https://www.theverge.com/2024/12/4/24313097/chatgpt-300-million-weekly-users',
        'https://www.cnbc.com/2025/02/20/openai-tops-400-million-users-despite-deepseeks-emergence.html',
        'techcrunch.com',
        'https://www.cnbc.com/2025/08/04/openai-chatgpt-700-million-users.html',
        'https://openai.com/index/introducing-apps-in-chatgpt/',
        'https://techcrunch.com/2026/02/27/chatgpt-reaches-900m-weekly-active-users/',
        'https://www.theverge.com/ai-artificial-intelligence/978113/chatgpt-gemini-1-billion-users',
        'https://openai.com/index/gpt-6-for-everyone/',
      ][i],
    })),
  },
  prices: {
    title: 'API 标价',
    unit: '美元 / 百万 token',
    note: '均为来源页显示的当前或发布时标准价。',
    points: metrics.prices.map((p) => ({ ...p, vendor: p.model.startsWith('GPT') ? 'OpenAI' : p.model.startsWith('Claude') ? 'Anthropic' : 'xAI' })),
  },
  valuations: {
    title: '估值里程碑',
    unit: '十亿美元',
    note: '投后估值；智谱为 IPO 开盘市值（港元）；OpenAI 2026-10 为洽谈中的投前估值。',
    points: metrics.valuations.map((p) => {
      const company = p.company.replace(/（.*）/, '');
      const extra = {};
      if (p.company.includes('洽谈')) extra.pending = true;
      if (p.company.includes('据报道')) extra.reported = true;
      if (p.company.includes('港元')) extra.currency = 'HKD';
      return { date: p.date, company, value: p.value, ...extra, source: p.source };
    }),
  },
};

const header = (what) =>
  `# ${what}\n# 由 scripts/curate.mjs 从《AI四年-大事记.md》初次导入（2026-10-29）。此后直接编辑本文件，并运行 npm run validate 检查。\n`;

mkdirSync(outDir, { recursive: true });
const dump = (v) => {
  const doc = new YAML.Document(v);
  // 线索列表写成单行 [a, b]，便于手工编辑
  YAML.visit(doc, { Pair(_, pair) { if (pair.key?.value === 'threads') pair.value.flow = true; } });
  return doc.toString({ lineWidth: 0, flowCollectionPadding: false });
};
writeFileSync(resolve(outDir, 'events.yaml'), header('事件') + dump(out));
writeFileSync(resolve(outDir, 'predictions.yaml'), header('当年的预测') + dump(predOut));
writeFileSync(resolve(outDir, 'metrics.yaml'), header('数据线索') + dump(metricsOut));
console.log(`写入 ${out.length} 条事件、${predOut.length} 条预测 → ${outDir}`);
const untouched = out.filter((e) => !e.threads).length;
console.log(`未归入任何线索的事件：${untouched}`);
