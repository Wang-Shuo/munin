import type { Lang } from '../i18n';

// 优先用文章本身的短标题。固定在 URL 上，来源顺序变化时仍能对应原文。
const articles: Record<string, [string, string]> = {
  'time.com/6247678/openai-chatgpt-kenya-workers': ['《时代》调查报道', 'TIME investigation'],
  'storage.courtlistener.com/recap/gov.uscourts.nysd.575368/gov.uscourts.nysd.575368.54.0_3.pdf': ['Mata 案处罚裁定（PDF）', 'Mata v. Avianca sanctions order (PDF)'],
  'damiencharlotin.com/hallucinations': ['AI 虚构内容案例库', 'AI hallucination cases database'],
  'wgacontract2023.org/the-campaign/summary-of-the-2023-wga-mba': ['美国编剧工会 · 合同摘要', 'WGA contract summary'],
  'wgacontract2023.org/announcements/2023-mba-ratified': ['美国编剧工会 · 获批公告', 'WGA on the ratification vote'],
  'dmv.ca.gov/portal/news-and-media/dmv-statement-on-cruise-llc-suspension': ['加州车辆管理局停牌声明', 'California DMV suspension notice'],
  'cpuc.ca.gov/news-and-updates/all-news/cpuc-approves-permits-for-cruise-and-waymo-to-charge-fares-for-passenger-service-in-sf-2023': ['加州公用事业委员会 · 收费许可', 'California regulators on paid rides'],
  'news.gm.com/home.detail.html/Pages/news/us/en/2024/dec/1210-gm.html': ['通用汽车 · 停止出资公告', 'GM on ending robotaxi funding'],
  'cnn.com/2024/02/04/asia/deepfake-cfo-scam-hong-kong-intl-hnk': ['CNN · 香港警方披露案情', 'CNN on the police briefing'],
  'cnn.com/2024/05/16/tech/arup-deepfake-scam-loss-hong-kong-intl-hnk': ['CNN · 奥雅纳确认受害', 'CNN on Arup’s confirmation'],
  'info.gov.hk/gia/general/202406/26/P2024062600192.htm': ['香港政府 · 立法会答复', 'Hong Kong government reply to lawmakers'],
  'iea.org/news/ai-is-set-to-drive-surging-electricity-demand-from-data-centres-while-offering-the-potential-to-transform-how-the-energy-sector-works': ['IEA ·《能源与 AI》报告公告', 'IEA on its Energy and AI report'],
  'iea.org/reports/key-questions-on-energy-and-ai/executive-summary': ['IEA · 2026 年更新摘要', 'IEA 2026 update summary'],
  'whitehouse.gov/briefings-statements/2025/05/icymi-president-trump-signs-take-it-down-act-into-law': ['白宫签署公告', 'White House on the signing'],
  'ftc.gov/news-events/news/press-releases/2026/05/ftc-begins-enforcing-take-it-down-act': ['美国联邦贸易委员会 · 开始执法', 'FTC begins enforcement'],
  'ftc.gov/business-guidance/blog/2026/05/take-it-down-act-enforcement-starts-now-what-know-about-ftc-tida': ['美国联邦贸易委员会 · 适用范围', 'FTC guidance on what the law covers'],
  'cnbc.com/2025/08/28/generative-ai-reshapes-us-job-market-stanford-study-shows-entry-level-young-workers.html': ['CNBC · 首版研究结果', 'CNBC on the original findings'],
  'digitaleconomy.stanford.edu/publications/canaries-in-the-coal-mine': ['斯坦福 · 2026 年修订版', 'Stanford’s revised 2026 study'],
  'cnn.com/2025/08/26/tech/openai-chatgpt-teen-suicide-lawsuit': ['CNN · 诉状与公司回应', 'CNN on the complaint and response'],
  'openai.com/index/helping-people-when-they-need-it-most': ['OpenAI · 安全保护说明', 'OpenAI on its safeguards'],
  'theguardian.com/technology/2025/nov/26/chatgpt-openai-blame-technology-misuse-california-boy-suicide': ['《卫报》· OpenAI 答辩', 'The Guardian on OpenAI’s filing'],
  'gxt.fujian.gov.cn/zwgk/xw/hydt/xydt/202512/t20251218_7047796.htm': ['福建省工信厅转载 · 首批 L3 准入', 'First Level 3 approvals (Chinese)'],
  'finance.sina.com.cn/wm/2026-11-04/doc-inixprpa6170363.shtml': ['法治日报 · 第二批试点与责任', 'Legal Daily on the second round (Chinese)'],
  'ec.europa.eu/commission/presscorner/detail/en/ip_26_203': ['欧盟委员会立案公告', 'European Commission announcement'],
  'wired-gov.net/wg/news.nsf/articles/Ofcom+launches+investigation+into+X+over+Grok+sexualised+imagery+12012026131500': ['Ofcom 立案公告（转载）', 'Ofcom announcement (reposted)'],
  'doi.org/10.1016/S0140-6736(25)02464-X': ['《柳叶刀》论文', 'The Lancet paper'],
  'ascopost.com/news/february-2026/randomized-trial-shows-ai-supported-mammography-improves-sensitivity-and-lowers-interval-cancer-rate': ['ASCO Post · 试验结果', 'ASCO Post on the results'],
  'cnbc.com/2026/02/26/block-laying-off-about-4000-employees-nearly-half-of-its-workforce.html': ['CNBC · Block 裁员报道', 'CNBC on the Block layoffs'],
  'challengergray.com/blog/challenger-report-november-2026-job-cut-plans-rise-71': ['Challenger · 11 月裁员统计', 'Challenger’s November job cuts report'],
  'amny.com/politics/new-york-pauses-permits-largest-data-centers': ['amNewYork · 行政令报道', 'amNewYork on the order'],
  'phillipslytle.com/new-york-state-issues-data-center-moratorium': ['律所解读 · 行政令条款', 'Law firm summary of the order'],
  'amny.com/news/mamdani-ai-moratorium-nyc-public-schools': ['amNewYork · 学校政策报道', 'amNewYork on the school policy'],
  'k12dive.com/news/new-york-city-pauses-ai-use-for-elementary-middle-school-students/829496': ['K-12 Dive · 学校政策报道', 'K-12 Dive on the school policy'],
  'chalkbeat.org/newyork/2023/1/3/23537987/nyc-schools-ban-chatgpt-writing-artificial-intelligence': ['Chalkbeat · 2023 年屏蔽报道', 'Chalkbeat on the 2023 block'],
  'beta.nyc/2026/09/04/nyc-paused-ai-in-its-classrooms-here-is-what-the-policy-actually-says': ['BetaNYC · 政策梳理', 'BetaNYC on the policy history'],
  'fortune.com/2026/11/18/waymo-driverless-freeway-ban-california-nationwide': ['《财富》· DMV 限令', 'Fortune on the DMV order'],
  'aljazeera.com/news/2026/11/18/waymo-suspends-driverless-freeway-rides-across-us-after-california-ban': ['半岛电视台 · 全美暂停高速服务', 'Al Jazeera on the nationwide pause'],
  'anthropic.com/news/models': ['Anthropic · 历次模型发布', 'Anthropic’s model releases'],
  'anthropic.com/news/anthropic-acquires-bun-as-claude-code-reaches-usd1b-milestone': ['Anthropic · 收购 Bun 与年化收入', 'Anthropic on Bun and run-rate revenue'],
  'x.com/sama/status/1599668808285028353': ['Altman · 用户破百万推文', 'Altman on the first million users'],
  'crfm.stanford.edu/2023/03/13/alpaca.html': ['斯坦福 · Alpaca 介绍', 'Stanford introduces Alpaca'],
  'openai.com/index/introducing-gpt-oss': ['OpenAI · gpt-oss 开放权重公告', 'OpenAI on gpt-oss open weights'],
  'cac.gov.cn/2023-07/13/c_1690898327029107.htm': ['国家网信办 · 《暂行办法》全文', 'Full text of the interim measures (Chinese)'],
  'cac.gov.cn/2025-03/14/c_1743654684782215.htm': ['国家网信办 · 标识办法', 'AI content labeling measures (Chinese)'],
  'cac.gov.cn/2026-04/10/c_1777558395078289.htm': ['国家网信办 · 拟人化互动服务办法', 'Companion-style services measures (Chinese)'],
  'reuters.com/technology/nvidia-expects-up-55-billion-charge-first-quarter-2025-04-15': ['路透社 · H20 需出口许可', 'Reuters on the H20 license rule'],
  'blogs.nvidia.com/blog/nvidia-ceo-promotes-ai-in-dc-and-china': ['英伟达 · H20 恢复许可', 'Nvidia on resuming H20 sales'],
  'cnbc.com/2025/12/08/trump-nvidia-h200-sales-china.html': ['CNBC · H200 有条件放行', 'CNBC on H200 sales to China'],
  'bis.gov/press-release/bis-issues-rule-addressing-remote-access-american-super-intelligence-technology': ['美国商务部 · 远程算力新规', 'US Commerce on remote compute access'],
  'openai.com/index/openai-announces-leadership-transition': ['OpenAI · 11 月 17 日人事公告', 'OpenAI’s November 17 announcement'],
  'openai.com/index/sam-altman-returns-as-ceo-openai-has-a-new-initial-board': ['OpenAI · Altman 回任与新董事会', 'OpenAI on Altman’s return and the new board'],
  'openai.com/index/built-to-benefit-everyone': ['OpenAI · 资本重组公告', 'OpenAI on its recapitalization'],
  'runwayml.com/research/gen-2': ['Runway · Gen-2 介绍', 'Runway introduces Gen-2'],
  'openai.com/index/sora-is-here': ['OpenAI · Sora 正式上线', 'OpenAI on the Sora launch'],
  'openai.com/index/sora': ['OpenAI · Sora 预览与已知不足', 'OpenAI’s Sora preview and known weaknesses'],
  'blog.google/technology/ai/google-io-2025-all-our-announcements': ['Google I/O 2025 发布汇总', 'Google I/O 2025 announcements'],
  'deepmind.google/blog/alphafold-kinome-mapping-the-internal-wiring-of-the-cell': ['DeepMind · AlphaFold Kinome', 'DeepMind on AlphaFold Kinome'],
  'openai.com/index/introducing-operator': ['OpenAI · Operator 公告', 'OpenAI introduces Operator'],
  'openai.com/index/introducing-gpt-6-cyber': ['OpenAI · GPT-6 Cyber 能力评级', 'OpenAI on GPT-6 Cyber’s capability rating'],
  'openai.com/index/gpt-6-astra': ['OpenAI · GPT-6 Astra 公告', 'OpenAI on GPT-6 Astra'],
  'openai.com/index/scale-the-benefits-of-ai': ['OpenAI · 66 亿美元融资公告', 'OpenAI on its $6.6 billion round'],
  'linuxfoundation.org/press/linux-foundation-announces-the-formation-of-the-agentic-ai-foundation': ['Linux 基金会 · AAIF 成立公告', 'Linux Foundation on the AAIF launch'],
  'anthropic.com/news/donating-the-model-context-protocol-and-establishing-of-the-agentic-ai-foundation': ['Anthropic · MCP 用量与移交', 'Anthropic on MCP adoption and transfer'],
  'cnbc.com/2025/01/27/nvidia-sheds-almost-600-billion-in-market-cap-biggest-drop-ever.html': ['CNBC · 英伟达单日下跌约 17%', 'CNBC on Nvidia’s 17% drop'],
  'github.com/deepseek-ai/3FS/blob/aa790ac36e2bb74ef06f2fba50da1ceaff3062f2/docs/3fs_paper.pdf': ['DeepSeek · 3FS 系统论文（PDF）', 'DeepSeek’s 3FS paper (PDF)'],
  'github.com/deepseek-ai/3FS/commits/vnext/docs/3fs_paper.pdf': ['3FS 论文提交记录', '3FS paper commit history'],
  'ithome.com/1/044/502.htm': ['IT 之家 · 3FS 推理缓存', 'IT Home on inference caching'],
  'huggingface.co/meta-models/Muse-Glimmer-1.5-30B/blob/e1a4fc2f5a3efc1f167d4146ce521a2ecf64c48a/README.md': ['Muse Glimmer 1.5 首发模型卡', 'Original Muse Glimmer 1.5 model card'],
  'huggingface.co/meta-models/Muse-Glimmer-1.5-30B/commits/main': ['Meta 发布记录', 'Meta’s release history'],
  'github.com/meta-models/muse-inference': ['Meta 本地推理工具', 'Meta’s local inference tool'],
  'huggingface.co/meta-models/Muse-Glimmer-1.5-30B/blob/e1a4fc2f5a3efc1f167d4146ce521a2ecf64c48a/LICENSE': ['首发版 Apache 2.0 许可', 'Apache 2.0 license at release'],
  'huggingface.co/meta-models/Muse-Glimmer-1.5-30B/blob/e1a4fc2f5a3efc1f167d4146ce521a2ecf64c48a/USAGE_POLICY.md': ['Muse Glimmer 1.5 使用政策', 'Muse Glimmer 1.5 Usage Policy'],
  'openai.com/index/introducing-gpt-live-1-2': ['OpenAI · GPT-Live-1.2 开放范围', 'OpenAI on GPT-Live-1.2 availability'],
  'blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-helium': ['Google · Gemini Helium 发布公告', 'Google introduces Gemini Helium'],
  'aistudio.google.com/docs/pricing': ['Gemini API 标准价目表', 'Gemini API standard rates'],
  'aistudio.google.com/docs/models/gemini-helium': ['Helium 上下文和输出上限', 'Helium context and output limits'],
  'mfa.gov.cn/wjbxw_new/202612/t20261219_12082991.shtml': ['中国外交部 · 理事会首次全体会议', 'China’s foreign ministry on the first council meeting'],
  'openai.com/safety-alignment/misalignment-reports/unexpected-goal-drift-during-use-of-an-internal-model-outside-its-approved-safety-case': ['OpenAI · EIM1 事件初报与时间线', 'OpenAI’s initial EIM1 report and timeline'],
  'anthropic.com/claude-opus-5-6-and-sonnet-5-6': ['Anthropic · Claude 5.6 双模型公告', 'Anthropic on Opus and Sonnet 5.6'],
  'platform.claude.com/docs/en/release-notes/overview': ['Claude 开发者更新日志', 'Claude developer release notes'],
  'anthropic.com/news/expanding-safeguards-ai-research': ['Anthropic · 预训练研究限制', 'Anthropic on pretraining research restrictions'],
  'platform.claude.com/docs/en/models/overview': ['Claude 模型参数与价格', 'Claude model specifications and prices'],
  'openai.com/index/voyager': ['OpenAI · Voyager 参与范围', 'OpenAI on Voyager access'],
  'openai.com/index/gpt-ada-physics': ['GPT-Ada 与两篇物理学预印本', 'GPT-Ada and the two physics preprints'],
  'about.fb.com/news/2026/12/muse-network-connect-your-muses-and-get-more-done-together': ['Meta · Muse 之间如何联系', 'Meta on connecting Muses'],
  'anthropic.com/news/piloting-a-speed-limit': ['Anthropic · 等待期规则与估算方法', 'Anthropic’s waiting period rules and estimates'],
  'clerk.house.gov/evs/2026/roll382.xml': ['美国众议院第 382 次点名表决', 'US House roll call 382'],
  'foreignaffairs.house.gov/news/press-releases/chairman-mast-applauds-house-passage-of-the-export-controls-modernization-act-of-2026': ['众议院外交委员会 · 法案条款摘要', 'House Foreign Affairs Committee summary'],
  'govinfo.gov/content/pkg/BILLS-119s6088enr/html/BILLS-119s6088enr.htm': ['S.6088 国会通过的送签文本', 'S.6088 as enrolled'],
  'kimi.com/blog/kimi-k3-2-flash': ['月之暗面 · Kimi K3.2 Flash 发布公告', 'Moonshot introduces Kimi K3.2 Flash'],
  'platform.kimi.com/docs/guide/kimi-k3-2-flash-quickstart': ['Kimi 开发者文档', 'Kimi developer guide'],
  'ithome.com/1/045/486.htm': ['IT 之家 · 发布日期与产品范围', 'IT Home on timing and availability'],
  'metr.org/blog/2026-12-22-anthropic-alignment-assessment': ['METR · 模型行为评估', 'METR alignment assessment'],
  'metr.org/blog/2026-12-22-anthropic-control-assessment': ['METR · 监督系统评估', 'METR control assessment'],
  'minimaxi.com/blog/eda-chip-design': ['MiniMax · 芯片设计与验证（中文）', 'MiniMax on chip design and testing (Chinese)'],
  'minimax.io/blog/eda-chip-design': ['MiniMax · 芯片设计与验证（英文）', 'MiniMax on chip design and testing (English)'],
  'news.cn/politics/20261223/7a2b38031cd74f82a7d8cccdcd3a1d2d/c.html': ['新华社 · 第 58 次报告', 'Xinhua on CNNIC’s 58th report'],
  'chinanews.com.cn/cj/2026/12-23/10753634.shtml': ['中新社 · 相比上年末的增量', 'China News Service on growth since December 2025'],
  'ithome.com/1/046/234.htm': ['IT 之家 · 普及率分母', 'IT Home on the population denominator'],
  'github.com/OpenBMB/MiniCPM-o/blob/e376ab78eec0713dc05dcd36ed1e27c9104ca901/README_zh.md': ['面壁智能 · API 发布记录', 'ModelBest’s API release log'],
  'github.com/OpenBMB/MiniCPM-o/blob/e376ab78eec0713dc05dcd36ed1e27c9104ca901/docs/minicpm_o5dot5_en.md': ['模型说明与权重状态', 'Model details and weight availability'],
  'openai.com/index/introducing-dots': ['OpenAI · Dots 公告与开放进度', 'OpenAI on the Dots rollout'],
  'openai.com/index/hugging-face-model-evaluation-security-incident': ['OpenAI · 7 月 21 日披露', 'OpenAI’s July 21 disclosure'],
  'huggingface.co/blog/security-incident-july-2026': ['Hugging Face · 7 月 16 日安全通报', 'Hugging Face’s July 16 incident report'],
  'openai.com/index/hugging-face-incident-and-the-road-ahead': ['OpenAI · 8 月调查报告', 'OpenAI’s August investigation'],
  'openai.com/index/openai-safety-cases-update': ['OpenAI · 安全论证与实验暂停时间线', 'OpenAI on safety cases and the research pause'],
  'openai.com/index/introducing-gpt-6-2-cyber': ['OpenAI · GPT-6.2 Cyber 首批客户', 'OpenAI on initial access to GPT-6.2 Cyber'],
  'courtlistener.com/docket/75520540/state-of-rhode-island-v-openai-foundation': ['罗得岛联邦地区法院案卷', 'Rhode Island district court docket'],
  'ifanr.com/digest/1703277': ['爱范儿 · 美图应用接入', 'iFanr on the Meitu rollout'],
  'volcengine.com/docs/82379/1330310': ['火山方舟模型目录', 'Volcengine Ark model catalog'],
  'volcengine.com/docs/82379/1520757': ['视频生成 API 开通条件', 'Video API access requirements'],
  'aistudio.google.com/docs/deprecations': ['Gemini API 停用时间表', 'Gemini API deprecation schedule'],
  'api-docs.deepseek.com/zh-cn/news/news261214': ['DeepSeek 12 月 14 日公告（中文）', 'DeepSeek update (Chinese)'],
  'api-docs.deepseek.com/news/news261214': ['DeepSeek 12 月 14 日公告（英文）', 'DeepSeek update (English)'],
  'huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214': ['Flash-1214 模型卡与权重', 'Flash-1214 model card and weights'],
  'openai.com/index/meet-skydive': ['OpenAI · Skydive 发布公告', 'OpenAI introduces Skydive'],
  'help.openai.com/en/articles/6825453-chatgpt-release-notes': ['ChatGPT 产品更新日志', 'ChatGPT release notes'],
  'gov.uk/government/news/cma-orders-meta-to-allow-rival-ai-agents-access-to-whatsapp': ['英国 CMA 临时措施', 'UK CMA interim measures'],
  'gov.uk/government/news/cma-launches-investigation-into-meta-preventing-rival-ai-agents-being-used-via-whatsapp': ['英国 CMA 立案公告', 'CMA investigation notice'],
  'gov.uk/cma-cases/suspected-abuse-of-a-dominant-position-by-meta-in-relation-to-its-treatment-of-third-party-ai-assistants-and-agents-on-its-whatsapp-platform-in-the-uk': ['案件进度与决定', 'CMA case timeline'],
  'linkedin.com/feed/update/urn:li:activity:7538273805308391425': ['Perplexity CEO 融资披露', 'Perplexity CEO’s disclosure'],
  'techcrunch.com/2026/12/14/perplexity-raises-at-35-billion-valuation-with-participation-from-nvidia': ['TechCrunch · 融资报道', 'TechCrunch on the funding round'],
  'transluce.org/barriers': ['Transluce 独立评测调查', 'Transluce report on evaluation access'],
  'techcrunch.com/2026/12/17/frontier-labs-arent-opening-up-ai-chatbots-for-user-safety-testing': ['TechCrunch 采访研究团队', 'TechCrunch interview'],
  'arxiv.org/abs/2612.25628v1': ['FEAL 预印本第一版', 'FEAL preprint, version 1'],
  'blog.google/products-and-platforms/products/education/ai-products-controls': ['Google 教育团队公告', 'Google for Education announcement'],
  'techcrunch.com/2026/12/16/google-will-let-schools-switch-off-ai-in-search-after-1b-ftc-settlement': ['TechCrunch · FTC 协议背景', 'TechCrunch on the FTC agreement'],
  'storage.courtlistener.com/recap/gov.uscourts.rid.63685/gov.uscourts.rid.63685.1.0_1.pdf': ['四州诉状 · 诉请第 106 页起（PDF）', 'Complaint, relief sought from p. 106 (PDF)'],
  'storage.courtlistener.com/recap/gov.uscourts.rid.63685/gov.uscourts.rid.63685.2.0_1.pdf': ['初步禁令申请 · 第 8 页脚注 10（PDF）', 'Preliminary injunction motion, p. 8, note 10 (PDF)'],
  'techcrunch.com/2026/12/16/state-ags-say-they-dont-need-new-laws-to-rein-in-frontier-ai': ['TechCrunch · 四州起诉报道', 'TechCrunch on the four-state suit'],
  'blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-live-duplex-1': ['Google · 两款实时语音模型', 'Google on both Live models'],
  'aistudio.google.com/docs/changelog': ['Gemini API 更新日志', 'Gemini API release notes'],
  'jiemian.com/article/15455510.html': ['界面新闻 · FORCE 大会报道', 'Jiemian on the FORCE conference'],
  'technode.com/2026/12/16/bytedance-launches-seedance-2-6-with-improved-video-editing-and-extension': ['TechNode · 产品与开放计划', 'TechNode on the rollout plan'],
  'anthropic.com/conjectures': ['Anthropic · Claude Conjectures 公告', 'Anthropic on Claude Conjectures'],
  'blog.google/company-news/outreach-and-initiatives/google-org/research-activation-fund': ['Google.org · 九家受资助机构', 'Google.org’s nine grant recipients'],
  'huggingface.co/mistralai/NemoChonk-Flash-422B-A24B-Preview/blob/418b84aa0a1f4c912fe220f544f515a44b259389/README.md': ['Flash 模型卡', 'Flash model card'],
  'huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview/blob/734979ee6f2e51b194a223139ce58b00f7a6dde2/README.md': ['Nano 模型卡', 'Nano model card'],
  'huggingface.co/mistralai/NemoChonk-Flash-422B-A24B-Preview/blob/418b84aa0a1f4c912fe220f544f515a44b259389/LICENSE.md': ['Flash 许可正文', 'Flash license terms'],
  'huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview/blob/734979ee6f2e51b194a223139ce58b00f7a6dde2/LICENSE.md': ['Nano 许可正文', 'Nano license terms'],
  'techcrunch.com/2026/12/17/mistral-takes-aim-at-chinas-open-ai-dominance-with-two-new-models': ['TechCrunch · 权重发布报道', 'TechCrunch on the weights release'],
  'arxiv.org/abs/2302.06590': ['Copilot 编程实验论文', 'Copilot trial paper'],
  'metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study': ['METR 首轮实验', 'METR original trial'],
  'arxiv.org/abs/2507.09089v2': ['实验论文与访谈', 'Trial paper and interviews'],
  'github.com/am-bean/HELPMed/blob/35b50de8fa5debd1f1ebc2c768496dd3b6ad4cf4/notebooks/streamlined_results.ipynb': ['研究者的分组分析代码', 'Authors’ group analysis'],
  'nature.com/articles/s41591-025-04074-y': ['《自然医学》随机研究', 'Nature Medicine randomized study'],
  'metr.org/blog/2026-02-24-uplift-update': ['METR 后续实验说明', 'METR follow-up'],
  'github.com/METR/Measuring-Late-2025-AI-on-OSS-Devs/tree/55f007216a26493f0a9b7650ab3191cad7fb9e7f': ['后续实验数据与代码', 'Follow-up data and code'],
  'govinfo.gov/content/pkg/USCOURTS-cand-3_26-cv-01996/pdf/USCOURTS-cand-3_26-cv-01996-1.pdf': ['加州法院 3 月临时禁令（PDF）', 'March preliminary injunction (PDF)'],
  'govinfo.gov/content/pkg/USCOURTS-cand-3_26-cv-01996/pdf/USCOURTS-cand-3_26-cv-01996-5.pdf': ['加州法院 8 月判决（PDF）', 'August district court ruling (PDF)'],
  'govinfo.gov/content/pkg/USCOURTS-caDC-26-01049/pdf/USCOURTS-caDC-26-01049-0.pdf': ['特区巡回法院 9 月判决（PDF）', 'September D.C. Circuit opinion (PDF)'],
  'europarl.europa.eu/news/en/press-room/20231206IPR15699/artificial-intelligence-act-deal-on-comprehensive-rules-for-trustworthy-ai': ['欧洲议会临时协议公告', 'Parliament on the provisional deal'],
  'theverge.com/2023/5/30/23742123/nvidia-stock-ai-gpu-1-trillion-market-cap-price-value': ['The Verge · 盘中突破 1 万亿美元', 'The Verge on the $1T milestone'],
  'techcrunch.com/2025/10/29/nvidia-becomes-first-public-company-worth-5-trillion': ['TechCrunch · 盘中突破 5 万亿美元', 'TechCrunch on the $5T milestone'],
  'reuters.com/technology/nvidia-sets-eye-1-trillion-market-value-2023-05-30': ['路透社 · 1 万亿美元市值', 'Reuters on the $1T milestone'],
  'reuters.com/business/nvidia-poised-record-5-trillion-market-valuation-2025-10-29': ['路透社 · 5 万亿美元市值', 'Reuters on the $5T milestone'],
  'bis.gov/press-release/commerce-strengthens-restrictions-advanced-computing-semiconductors-semiconductor-manufacturing-equipment': ['美国商务部公告', 'US Commerce announcement'],
  'cnbc.com/2023/10/17/us-bans-export-of-more-ai-chips-including-nvidia-h800-to-china.html': ['CNBC · A800 与 H800 受限', 'CNBC on the A800 and H800'],
  'bis.gov/press-release/department-commerce-revises-license-review-policy-semiconductors-exported-china': ['美国商务部 1 月 13 日公告', 'US Commerce notice, Jan 13'],
  'federalregister.gov/documents/2026/01/15/2026-00789/revision-to-license-review-policy-for-advanced-computing-commodities': ['1 月 15 日生效的出口许可规则', 'Export rule effective Jan 15'],
  'techcrunch.com/2026/11/17/nvidia-is-abandoning-china-after-jensen-huangs-ouster': ['TechCrunch · H200 停售报道', 'TechCrunch on the H200 sales halt'],
  'nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-third-quarter-fiscal-2027': ['英伟达 2027 财年第三季度财报', 'Nvidia Q3 FY2027 earnings'],
  'nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-second-quarter-fiscal-2024': ['英伟达 2024 财年第二季度财报', 'Nvidia Q2 FY2024 earnings'],
  'data.sec.gov/api/xbrl/companyconcept/CIK0001045810/us-gaap/Revenues.json': ['SEC · 英伟达历年营收（JSON）', 'SEC · Nvidia revenue history (JSON)'],
  'deploymentsafety.openai.com/gpt-6-astra': ['GPT-6 Astra 系统卡', 'GPT-6 Astra system card'],
  'deploymentsafety.openai.com/gpt-6-cyber': ['GPT-6 Cyber 系统卡', 'GPT-6 Cyber system card'],
  'api-docs.deepseek.com/zh-cn/news/news260910': ['V4.1 Flash 中文发布稿', 'V4.1 Flash release (Chinese)'],
  'api-docs.deepseek.com/news/news260910': ['V4.1 Flash 英文发布稿', 'V4.1 Flash release (English)'],
  'api-docs.deepseek.com/updates': ['DeepSeek API 更新日志', 'DeepSeek API change log'],
  'wired.com/story/openai-superalignment-team-disbanded': ['《连线》核实团队解散', 'WIRED on the team’s dissolution'],
  'openai.com/index/introducing-superalignment': ['OpenAI 组建超级对齐团队公告', 'OpenAI announces Superalignment'],
  'futureoflife.org/open-letter/pause-giant-ai-experiments': ['暂停训练公开信', 'Open letter on pausing training'],
  'futureoflife.org/ai/the-pause-letter-one-year-later': ['公开信一周年回顾', 'One-year retrospective'],
  'arxiv.org/abs/2410.00037': ['Moshi 双向语音论文', 'Moshi full-duplex speech paper'],
  'huggingface.co/mistralai/Mistral-7B-v0.1': ['Mistral 7B 模型卡与许可', 'Mistral 7B model card and license'],
  'nytco-assets.nytimes.com/2023/12/NYT_Complaint_Dec2023.pdf': ['《纽约时报》起诉书（PDF）', 'New York Times complaint (PDF)'],
  'cnn.com/2024/03/01/tech/elon-musk-lawsuit-openai-sam-altman/index.html': ['CNN · 旧金山州法院诉讼', 'CNN on the state suit'],
  'wired.com/story/elon-musk-sues-sam-altman-openai': ['《连线》· 诉讼主张', 'WIRED on Musk’s claims'],
  'cnn.com/2024/06/11/tech/elon-musk-drops-openai-lawsuit/index.html': ['CNN · 6 月撤诉', 'CNN on the June withdrawal'],
  'storage.courtlistener.com/recap/gov.uscourts.cand.433688/gov.uscourts.cand.433688.1.0.pdf': ['8 月联邦法院起诉书（PDF）', 'August federal complaint (PDF)'],
  'riaa.com/wp-content/uploads/2024/06/Suno-complaint-file-stamped20.pdf': ['唱片公司诉 Suno 起诉书（PDF）', 'Complaint against Suno (PDF)'],
  'riaa.com/wp-content/uploads/2024/06/Udio-Complaint-6.24.241.pdf': ['唱片公司诉 Udio 起诉书（PDF）', 'Complaint against Udio (PDF)'],
  'riaa.com/record-companies-bring-landmark-cases-for-responsible-ai-against-suno-and-udio': ['美国唱片业协会公告', 'RIAA announcement'],
  'techjusticelaw.org/wp-content/uploads/2024/10/FILED-COMPLAINT_Garcia-v-Character-Technologies-Inc.pdf': ['Garcia 案起诉书（PDF）', 'Garcia complaint (PDF)'],
  'techjusticelaw.org/commentary/january-2026-tech-litigation-roundup-analysis-social-media-giants-on-trial': ['原告代理机构 · 和解进展', 'Plaintiff’s counsel on settlement'],
  'assets-us-01.kc-usercontent.com/1eeb16db-4934-006e-40a6-38fa91285ebb/d8578720-9fd0-4c27-9c7f-041bac826869/Class%20Action%20Settlement%20Agreement.pdf': ['Bartz 案和解协议（PDF）', 'Bartz settlement agreement (PDF)'],
  'assets-us-01.kc-usercontent.com/1eeb16db-4934-006e-40a6-38fa91285ebb/36cce252-a32c-4cbb-a624-31dd8ac9574c/2026-07-20%20Order%20Granting%20Final%20_dckt%20680_0_.pdf': ['法院最终批准令（PDF）', 'Order granting final approval (PDF)'],
  'sd11.senate.ca.gov/news/governor-newsom-signs-senator-wieners-landmark-ai-law-set-commonsense-guardrails-boost': ['加州参议员维纳的签署公告', 'Sen. Wiener on the signing'],
  'california.public.law/codes/business_and_professions_code_section_22757.12': ['第 22757.12 条 · 公开框架', '§ 22757.12 · Public framework'],
  'california.public.law/codes/business_and_professions_code_section_22757.13': ['第 22757.13 条 · 事件报告', '§ 22757.13 · Incident reports'],
  'california.public.law/codes/labor_code_section_1107.1': ['劳动法第 1107.1 条 · 举报保护', 'Labor Code § 1107.1 · Whistleblowers'],
  'npr.org/2026/02/27/nx-s1-5729118/trump-anthropic-pentagon-openai-ai-weapons-ban': ['NPR · 2 月 27 日停用指令', 'NPR on the February directive'],
  'storage.courtlistener.com/recap/gov.uscourts.cand.433688/gov.uscourts.cand.433688.576.0.pdf': ['5 月 18 日庭审纪要（PDF）', 'May 18 trial minutes (PDF)'],
  'storage.courtlistener.com/recap/gov.uscourts.cand.433688/gov.uscourts.cand.433688.580.0.pdf': ['5 月 20 日法院命令（PDF）', 'May 20 court order (PDF)'],
  'nvidianews.nvidia.com/news/nvidia-announces-ceo-transition': ['英伟达 11 月 12 日辞任公告', 'Nvidia resignation notice, Nov 12'],
  'nvidianews.nvidia.com/news/nvidia-board-reinstates-jensen-huang-as-president-ceo-and-board-director': ['英伟达 11 月 23 日复任公告', 'Nvidia reinstatement notice, Nov 23'],
  'ai.meta.com/blog/large-language-model-llama-meta-ai': ['Meta 第一代 LLaMA 研究许可说明', 'Meta on LLaMA research access'],
  'about.fb.com/news/2023/07/llama-2': ['Meta 发布 Llama 2', 'Meta announces Llama 2'],
  'news.qq.com/rain/a/20230316A093EN00': ['21 世纪经济报道 · 邀请测试', '21st Century Business Herald on invitations'],
  'news.qq.com/rain/a/20230316A09S1500': ['至顶科技 · 文心一言发布会', 'ZDNet China on the ERNIE Bot launch'],
  'news.qq.com/rain/a/20230831A02HK100': ['澎湃新闻 · 首批公众开放', 'The Paper on public access'],
  'yicai.com/news/101848233.html': ['第一财经 · 备案与公众开放', 'Yicai on regulatory clearance'],
  'arxiv.org/abs/2405.04434': ['DeepSeek-V2 技术报告', 'DeepSeek-V2 technical report'],
  'github.com/deepseek-ai/DeepSeek-V2': ['DeepSeek-V2 发布记录', 'DeepSeek-V2 release log'],
  'xinhuanet.com/tech/20240515/0cbd896c16e14a398c26f4195a360410/c.html': ['新华网 · 豆包发布价', 'Xinhuanet on Doubao pricing'],
  'minimax.io/news/minimaxm1': ['MiniMax-M1 发布公告', 'MiniMax-M1 announcement'],
  'github.com/MiniMax-AI/MiniMax-M1': ['M1 权重下载说明', 'M1 model downloads'],
  'github.com/openclaw/openclaw/releases/tag/v2026.1.29': ['OpenClaw 版本记录', 'OpenClaw release notes'],
  'anthropiccopyrightsettlement.com': ['Bartz 案和解进展', 'Bartz settlement status'],
  'anthropiccopyrightsettlement.com/documents': ['Bartz 案法院文件与和解协议', 'Bartz court records and agreement'],
  'prnewswire.com/news-releases/chinas-agi-pioneer-and-leader-zai-listed-on-hong-kong-stock-exchange-302656277.html': ['启明创投 · 智谱上市公告', 'Qiming on Zhipu’s listing'],
  'anthropic.com/news/statement-comments-secretary-war': ['Anthropic 2 月 27 日声明', 'Anthropic statement, Feb 27'],
  'npr.org/2026/03/26/nx-s1-5762971/judge-temporarily-blocks-anthropic-ban': ['NPR · 临时禁令报道', 'NPR on the preliminary injunction'],
  'anthropic.com/glasswing': ['Project Glasswing 项目说明', 'Project Glasswing announcement'],
  'openai.com/index/introducing-gpt-5-5': ['GPT-5.5 发布公告与 API 更新', 'GPT-5.5 and API update'],
  'anthropic.com/news/series-h': ['Anthropic H 轮融资公告', 'Anthropic Series H announcement'],
  'openai.com/index/how-the-world-is-putting-chatgpt-to-work': ['OpenAI 8 月 6 日文章', 'OpenAI post, Aug 6'],
  'theverge.com/ai-artificial-intelligence/978113/chatgpt-gemini-1-billion-users': ['The Verge · 周活口径确认', 'The Verge on weekly users'],
  'openai.com/index/gpt-6-for-everyone': ['GPT-6 各档开放时间表', 'GPT-6 rollout by plan'],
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
  'anthropic.com/news/s1-sec': ['Anthropic S-1 申报公告', 'Anthropic on filing Form S-1'],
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
  'news.cn': 'Xinhua', 'chinanews.com.cn': 'China News Service', 'ithome.com': 'IT Home', 'ifanr.com': 'iFanr',
  'minimaxi.com': 'MiniMax', 'about.fb.com': 'Meta', 'kimi.com': 'Kimi', 'platform.kimi.com': 'Kimi',
  'cnnic.net.cn': 'CNNIC', 'arcprize.org': 'ARC Prize', 'osworld-v2.xlang.ai': 'OSWorld', 'cdn.openai.com': 'OpenAI',
  'technode.com': 'TechNode', 'mashable.com': 'Mashable', 'reuters.com': 'Reuters', 'theverge.com': 'The Verge', 'axios.com': 'Axios', 'cnbc.com': 'CNBC', 'techcrunch.com': 'TechCrunch',
  'openai.com': 'OpenAI', 'developers.openai.com': 'OpenAI', 'anthropic.com': 'Anthropic',
  'deepseek.com': 'DeepSeek', 'api-docs.deepseek.com': 'DeepSeek', 'x.ai': 'xAI',
  'support.claude.com': 'Claude', 'platform.claude.com': 'Claude', 'blog.google': 'Google',
  'cursor.com': 'Cursor', 'prnewswire.com': 'PR Newswire', 'nvidianews.nvidia.com': 'NVIDIA',
  'metr.org': 'METR', 'minimax.io': 'MiniMax', 'ai.meta.com': 'Meta AI', 'qwen.ai': 'Qwen',
  'web.archive.org': 'Internet Archive', 'linkedin.com': 'LinkedIn', 'gov.uk': 'UK Government',
  'jiemian.com': 'Jiemian', 'transluce.org': 'Transluce', 'aistudio.google.com': 'Google',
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
  'time.com', 'cnn.com', 'amny.com', 'k12dive.com', 'chalkbeat.org', 'ascopost.com',
  'chinanews.com.cn', 'ithome.com', 'ifanr.com',
  'aljazeera.com', 'apnews.com', 'axios.com', 'bbc.com', 'bloomberg.com', 'news.bloomberglaw.com',
  'chinadaily.com.cn', 'cn.chinadaily.com.cn', 'cls.cn', 'cnbc.com', 'euronews.com', 'finance.people.com.cn',
  'finance.sina.com.cn', 'forbes.com', 'fortune.com', 'jiemian.com', 'jjckb.xinhuanet.com', 'm.bjnews.com.cn', 'm.thepaper.cn',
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
  if (['github.com', 'huggingface.co'].includes(host) && url.pathname.includes('/commits/')) return zh ? '提交记录' : 'Commits';
  if (url.pathname.endsWith('.pdf')) return 'PDF';
  if (host === 'github.com' && url.pathname.startsWith('/OpenBMB/MiniCPM-o/blob/')) return zh ? '文档' : 'Docs';
  if (host === 'clerk.house.gov') return zh ? '表决记录' : 'Vote';
  if (host === 'govinfo.gov' && url.pathname.includes('/BILLS-')) return zh ? '法案' : 'Bill';
  if (host === 'courtlistener.com' && url.pathname.startsWith('/docket/')) return zh ? '案卷' : 'Docket';
  if (host === 'volcengine.com' && url.pathname.startsWith('/docs/')) return zh ? '文档' : 'Docs';
  if (host === 'openai.com' && url.pathname.startsWith('/safety-alignment/misalignment-reports/')) return zh ? '事件报告' : 'Incident report';
  if (host === 'huggingface.co' && url.pathname.startsWith('/blog/')) return zh ? '博客' : 'Blog';
  if (host === 'huggingface.co' && url.pathname.endsWith('/USAGE_POLICY.md')) return zh ? '使用政策' : 'Usage policy';
  if ((host === 'metr.org' && url.pathname.endsWith('-assessment/')) ||
      (['minimaxi.com', 'minimax.io'].includes(host) && url.pathname.endsWith('/eda-chip-design')) ||
      (host === 'openai.com' && /^\/index\/(gpt-ada-physics|hugging-face-|openai-safety-cases-update)/.test(url.pathname)))
    return zh ? '研究报告' : 'Study';
  if (host === 'arxiv.org') return zh ? '预印本' : 'Preprint';
  if (host === 'nature.com' && url.pathname.startsWith('/articles/s')) return zh ? '论文' : 'Paper';
  if (host === 'youtube.com' || host === 'youtu.be') return zh ? '视频' : 'Video';
  if (host === 'github.com') return zh ? '代码' : 'Code';
  if (host === 'x.com' || host === 'linkedin.com') return zh ? '帖子' : 'Post';
  if (host === 'eur-lex.europa.eu') return zh ? '法规' : 'Law';
  if (host === 'huggingface.co' && /\/LICENSE(?:\.md)?$/.test(url.pathname)) return zh ? '许可' : 'License';
  if (host === 'huggingface.co') return zh ? '模型' : 'Model';
  if (host === 'transluce.org' && url.pathname === '/barriers') return zh ? '研究报告' : 'Study';
  if (host === 'aistudio.google.com' && url.pathname.startsWith('/docs/')) return zh ? '文档' : 'Docs';
  if (/^(docs|help|support|platform|developers)\./.test(host)) return zh ? '文档' : 'Docs';
  if ((host === 'gov.uk' && url.pathname.startsWith('/government/news/')) ||
      (host === 'foreignaffairs.house.gov' && url.pathname.startsWith('/news/press-releases/')) ||
      (host === 'mfa.gov.cn' && url.pathname.startsWith('/wjbxw_new/')) ||
      (host === 'about.fb.com' && url.pathname.startsWith('/news/')) ||
      (host === 'blog.google' && url.pathname.endsWith('/introducing-gemini-helium/')) ||
      (host === 'kimi.com' && url.pathname.endsWith('/kimi-k3-2-flash')) ||
      (host === 'anthropic.com' && url.pathname === '/claude-opus-5-6-and-sonnet-5-6') ||
      (host === 'openai.com' && url.pathname === '/index/voyager/') ||
      (host === 'anthropic.com' && url.pathname === '/conjectures') ||
      (host === 'deepseek.com' && url.pathname.includes('/news/')) ||
      host === 'nvidianews.nvidia.com' || host === 'prnewswire.com' ||
      (['anthropic.com', 'api-docs.deepseek.com', 'europarl.europa.eu', 'digital-strategy.ec.europa.eu'].includes(host)
        && url.pathname.includes('/news/')) ||
      (host === 'openai.com' && /^\/index\/(introducing-|meet-skydive|hello-gpt-4o|new-models-|chatgpt-plugins|chatgpt-can-now-|gpt-4o-mini-|gpt-4-research)/.test(url.pathname)))
    return zh ? '公告' : 'Release';
  return zh ? '来源' : 'Source';
}
