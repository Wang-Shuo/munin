import type { Text } from '../i18n';
import { getData } from './data';
import { recordPath } from './milestones';

const copy = (zh: string, en: string): Text => ({ zh, en });
export const verdicts = {
  supported: copy('后续证据支持', 'Supported'),
  partial: copy('部分得到验证', 'Partly supported'),
  changed: copy('成立条件发生变化', 'Conditions changed'),
  refuted: copy('遭到后续证据反驳', 'Contradicted'),
  pending: copy('仍待验证', 'Still open'),
};
export const reviewed = '2026-12-18';

// 日期指所核对的节点。一次事件有公告、交割等多个节点时明确指定，避免套用档案主日期。
function source(id: number, match: string, publisher: string, date?: string) {
  const event = getData('zh').eventById.get(id);
  const hits = event?.sources.filter(s => s.includes(match));
  if (!event || event.approx || event.verify || hits?.length !== 1) throw new Error(`Recheck #${id} (${match})`);
  return { url: hits[0], publisher, date: date ?? event.date, path: recordPath(id) };
}
type Evidence = Omit<ReturnType<typeof source>, 'path'> & { path?: string };
type Review = {
  slug: string; status: keyof typeof verdicts; title: Text; then: Text; now: Text; limit: Text;
  start: Evidence; later: Evidence[];
};
export const revisits: Review[] = [
  {
    slug: 'pause', status: 'refuted',
    title: copy('一封公开信能让实验室停下半年吗？', 'Would labs agree to a six-month pause?'),
    then: copy('公开信的联署会促使主要实验室共同行动，暂停训练比 GPT-4 更强的系统至少六个月。', 'The open letter would persuade leading labs to jointly pause training systems more powerful than GPT-4 for at least six months.'),
    now: copy('一年后，发起方 Future of Life Institute 在回顾中明确写道，AI 企业并未按倡议暂停训练。联署人数没有转化为行业共同执行的安排。', 'A year later, the Future of Life Institute, which organized the letter, wrote that AI companies had not adopted the pause. Signatures did not secure an industry agreement.'),
    limit: copy('发起方的回顾能说明共同暂停没有实现。单家实验室内部是否短暂停训，仍需训练记录。', 'The organizer addressed the collective pause. Establishing shorter interruptions at any one lab would require training logs.'),
    start: source(16, 'open-letter/', 'FLI'), later: [source(16, 'one-year-later', 'FLI', '2024-03-22')],
  },
  {
    slug: 'ernie', status: 'changed',
    title: copy('试用文心一言，邀请码会一直是门槛吗？', 'Would ERNIE Bot keep requiring invitations?'),
    then: copy('首批用户凭邀请码试用。发布时已计划逐步开放，普通人何时能直接注册还不清楚。', 'The first trial required invitations. Wider access was planned, but the public sign-up date remained unclear.'),
    now: copy('8 月 31 日，第一财经报道文心一言已向社会开放。原先限制第一批用户的邀请制度，不能再代表后来的公众入口。', 'On August 31, Yicai reported that ERNIE Bot had opened to the public. The initial invitation rule no longer described public access.'),
    limit: copy('公众能登录服务，与开发者能否下载权重是两项不同的权限。', 'Public access to a service says nothing about permission to download its weights.'),
    start: source(14, '20230316A093EN00', '21世纪经济报道'), later: [source(247, 'yicai.com', '第一财经')],
  },
  {
    slug: 'executive-order', status: 'changed',
    title: copy('美国的安全测试报告要求能沿用多久？', 'How long would the US reporting order last?'),
    then: copy('14110 号行政令要求商务部长向符合条件的两用基础模型开发商收集红队测试结果等资料。只要这道命令有效，便可据此跟踪义务。', 'Executive Order 14110 directed the commerce secretary to collect red-team test results and other information from covered developers of dual-use foundation models. That obligation could be tracked through the order while it stood.'),
    now: copy('2025 年 1 月 20 日，新政府的撤销清单明确列出 14110 号令。再引用旧命令判断当日之后的义务，就缺了一步。', 'The incoming administration explicitly listed 14110 among the orders it revoked on January 20, 2025. The old order alone no longer established the duty.'),
    limit: copy('判断一家企业今天需要报告什么，还要核查其他联邦和州规则。', 'Other federal and state rules may impose separate reporting requirements.'),
    start: source(43, 'bidenwhitehouse', 'White House'), later: [source(103, 'rescissions', 'White House')],
  },
  {
    slug: 'sora', status: 'partial',
    title: copy('预览里的 Sora 会成为长期可用的工具吗？', 'Would the Sora preview become a lasting service?'),
    then: copy('视频演示之后有两道门槛。创作者先得真正用上，还要能把它留在日常工作里。', 'The demo left two tests for creators. Could they get access, and could they keep it in their workflow?'),
    now: copy('2024 年 12 月，首批支持地区的 Plus 和 Pro 用户获得入口。2026 年 4 月 26 日，网页和 App 停服。调用接口的开发者多用了约五个月，直到 9 月 24 日。', 'Plus and Pro subscribers in supported regions got access in December 2024. The web and app services closed on April 26, 2026. API users had about five more months, until September 24.'),
    limit: copy('停服日期回答的是能用多久。它没有解释停服原因，也无法衡量创作者从中获得的价值。', 'The dates establish availability. They do not explain the closure or measure the value creators got.'),
    start: source(59, 'openai.com', 'OpenAI'), later: [source(96, 'sora-is-here', 'OpenAI'), source(210, 'discontinuation', 'OpenAI'), source(210, 'discontinuation', 'OpenAI API', '2026-09-24')],
  },
  {
    slug: 'math', status: 'supported',
    title: copy('少一道人工翻译，AI 也能达到奥数金牌线吗？', 'Could AI reach the IMO gold cutoff without human translation?'),
    then: copy('2024 年两套系统解出六题中的四题，拿到 28 分。若能直接读自然语言题目，下一道考验就是在这种条件下达到金牌线。', 'Two systems earned 28 points on four of six problems in 2024 after humans formalized the statements. Could AI read the originals and reach the gold cutoff?'),
    now: copy('2025 年，Gemini Deep Think 直接读题，解出五道，得到 35 分，达到当年的金牌标准。', 'In 2025, Gemini Deep Think read the natural-language problems directly and solved five. Its 35 points met that year’s gold standard.'),
    limit: copy('两年的试题和系统都变了。多出的 7 分不能单独归功于取消人工转写。', 'The problems and systems both changed. Removing translation alone cannot explain the seven-point difference.'),
    start: source(82, 'silver-medal', 'Google DeepMind'), later: [source(149, 'gold-medal', 'Google DeepMind')],
  },
  {
    slug: 'eu-act', status: 'supported',
    title: copy('欧盟 AI 法案会分批落地吗？', 'Would the EU AI Act take effect in stages?'),
    then: copy('法案生效时给出了分阶段适用的时间表。可以先看禁止性规则，再看通用模型提供者的义务。', 'The Act set a phased timetable. Two early tests were the bans on certain uses and the duties for general-purpose model providers.'),
    now: copy('欧委会文件显示，首批禁止性规则从 2025 年 2 月 2 日起适用，通用模型提供者的相关义务从 8 月 2 日起适用。', 'According to the Commission, the first bans applied from February 2, 2025, and obligations for general-purpose model providers from August 2.'),
    limit: copy('这里核对的是两批规定的适用日。特定模型还需按上市时间和过渡条款逐一判断。', 'These are two application dates. A specific model’s deadline can depend on when it entered the market and on transition rules.'),
    start: source(83, 'commission.europa', 'EU'), later: [source(110, 'first-rules', 'EU'), source(154, 'eu-rules-', 'EU')],
  },
  {
    slug: 'stargate', status: 'pending',
    title: copy('Stargate 的 5000 亿美元会全部投下去吗？', 'Will Stargate spend the full $500 billion?'),
    then: copy('项目宣布计划用四年在美国投资 5000 亿美元。验证它，要看四年内实际支出能否达到这个数。', 'The project announced plans to invest $500 billion in the US over four years. The test is how much is actually spent within that window.'),
    now: copy('2025 年 9 月公布五处新选址时，项目方把已有项目也算在内，计划未来三年投资超过 4000 亿美元。选址有了进展，但这份材料不能当成已付款 4000 亿美元的凭证。', 'A September 2025 update named five new sites and described over $400 billion in planned investment over three years, including existing projects. It documents site selection, not $400 billion paid.'),
    limit: copy('四年期限尚未届满。复核时要剔除合作方重复计算的承诺，查项目实际资本开支。', 'The four years have yet to elapse. A final check needs realized spending, with overlapping partner commitments removed.'),
    start: source(105, 'announcing-the-stargate', 'OpenAI'), later: [{ date: '2025-09-23', publisher: 'OpenAI', url: 'https://openai.com/index/five-new-stargate-sites/' }],
  },
  {
    slug: 'metr', status: 'pending',
    title: copy('换一代工具，熟悉项目的开发者用 AI 还会更慢吗？', 'Would developers still take longer with newer AI tools on familiar projects?'),
    then: copy('METR 首轮实验中，16 名开发者完成了 246 项任务。允许使用 AI 时，估计耗时增加了 19%。如果额外的核查工作一直抵消了写代码省下的时间，换用新工具后也可能更慢。', 'In the first METR trial, 16 developers completed 246 tasks. Allowing AI increased estimated time by 19%. If extra checking continued to outweigh time saved writing code, newer tools might still slow developers down.'),
    now: copy('我们复算了 METR 公布的后续数据。两组的估计值都偏向省时，但两个 95% 置信区间都包含零，无法确定耗时变化的方向。', 'We reanalyzed METR’s follow-up data. Both groups’ estimates favored time savings, but both 95% confidence intervals included zero. The direction of the effect remains uncertain.'),
    limit: copy('有些开发者不愿关掉 AI，另一些人只提交了部分任务。随机分组只能平衡已提交的任务，无法消除入选前的偏差。', 'Some developers were unwilling to switch AI off. Others held back tasks. Random assignment only covers submitted work and cannot correct for that selection.'),
    start: source(324, 'metr.org', 'METR'), later: [source(326, 'metr.org', 'METR')],
  },
  {
    slug: 'books', status: 'supported',
    title: copy('15 亿美元的图书和解案能过法院这一关吗？', 'Would the court approve the $1.5 billion book settlement?'),
    then: copy('作者与 Anthropic 提交了和解协议。设立基金的安排还需要法院最终批准。', 'Authors and Anthropic filed an agreement to establish a settlement fund. Final court approval was still required.'),
    now: copy('2026 年 7 月 20 日，法院签发最终批准令。从提交和解协议到法院最终批准，隔了十个多月。', 'The court granted final approval on July 20, 2026, more than ten months after the filing.'),
    limit: copy('批准协议并不等于每位作者已收到款项。要核对个人所得，还得看作品是否在列、权利份额和实际分配。', 'Approval does not show who has been paid. Individual proceeds depend on eligible works, rights shares and distribution.'),
    start: source(162, 'Settlement%20Agreement', 'Bartz v. Anthropic'), later: [source(162, 'Order%20Granting', 'N.D. Cal.', '2026-07-20')],
  },
  {
    slug: 'cursor', status: 'supported',
    title: copy('SpaceX 会真的买下 Cursor 吗？', 'Would SpaceX actually buy Cursor?'),
    then: copy('4 月的安排给了 SpaceX 一项选择权。要验证是否收购，至少得看到签约和交割。', 'April brought an option to acquire the maker of Cursor. A signed agreement and a closing would establish whether the deal went through.'),
    now: copy('双方在 6 月 16 日签署合并协议，8 月 14 日完成换股。到这一步，Anysphere 才成为 SpaceX 的全资子公司。', 'The parties signed a merger agreement on June 16 and closed the stock deal on August 14. Anysphere then became a wholly owned SpaceX subsidiary.'),
    limit: copy('交易以股票支付。不能把公告金额列成 Cursor 账户里新增的现金。', 'This was a stock deal. Its headline value cannot be counted as cash added to Cursor’s accounts.'),
    start: source(267, 'cnbc.com', 'CNBC'), later: [source(267, 'techcrunch', 'TechCrunch', '2026-06-16'), source(267, 'e0cb26ac', 'SpaceX · 8-K', '2026-08-14')],
  },
  {
    slug: 'ipo', status: 'supported',
    title: copy('交了上市草案，Anthropic 年内能挂牌吗？', 'Would Anthropic list before year-end?'),
    then: copy('6 月只确认秘密递交了草案。若要年内上市，接下来应该能看到公开招股书、发行定价与交易。', 'June confirmed a confidential draft filing. A listing that year would leave a public prospectus, a price and a trading record.'),
    now: copy('10 月 26 日，公司公开提交 S-1 注册声明，当时尚未确定发行价格区间。11 月 18 日定价，19 日以 ANT 挂牌，20 日完成交割。', 'The company publicly filed its Form S-1 on October 26, with the price range still undecided. The offering priced on November 18, trading began under ANT on November 19 and the offering closed on November 20.'),
    limit: copy('发行总额包含老股出售。判断公司拿到多少钱，还要扣掉售股股东的部分和费用。', 'The offering included existing shares. To calculate net proceeds to the company, subtract the selling shareholders’ share and expenses.'),
    start: source(215, 'draft-s1', 'Anthropic'), later: [source(273, '/news/s1-sec', 'Anthropic'), source(309, 'prices-initial', 'Anthropic', '2026-11-18'), source(309, 'ipo-close', 'Anthropic', '2026-11-20')],
  },
  {
    slug: 'nvidia', status: 'refuted',
    title: copy('英伟达这次换帅会持续到年底吗？', 'Would Nvidia’s CEO change last through December?'),
    then: copy('董事会宣布黄仁勋卸任，Colette Kress 暂代 CEO。若交接持续到年底，年内应不会再由黄仁勋担任 CEO。', 'The board announced Jensen Huang’s departure and named Colette Kress interim CEO. A transition lasting through December would keep Huang out of the role for the rest of the year.'),
    now: copy('只过了 11 天，董事会就宣布黄仁勋即日复任总裁、CEO 和董事。这份公告推翻了对任期长度的推断。', 'Eleven days later the board reinstated Huang as president, CEO and director with immediate effect, disproving that inference about duration.'),
    limit: copy('第一份公告写的是临时任命，没有承诺任期。两份人事公告也不足以还原全部离任原因。', 'The interim appointment carried no promised term. The two announcements also cannot establish every reason for the departure.'),
    start: source(304, 'transition', 'NVIDIA'), later: [source(311, 'reinstates', 'NVIDIA')],
  },
];
const ids = new Set<string>();
for (const item of revisits) {
  let last = '';
  if (ids.has(item.slug) || !item.later.length) throw new Error('Check review ' + item.slug);
  ids.add(item.slug);
  for (const e of [item.start, ...item.later]) {
    if (e.date <= last || e.date > reviewed || !e.url.startsWith('https://') ||
        new Date(e.date).toISOString().slice(0, 10) !== e.date) throw new Error('Check chronology ' + item.slug);
    last = e.date;
  }
}
export const reviewYears = [...new Set(revisits.map(r => Number(r.start.date.slice(0, 4))))];
export const reviewsFor = (year: number) => revisits.filter(r => r.start.date.startsWith(year + '-'));
