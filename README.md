# AI 纪年 · Munin

在变化中，看见脉络。／ Explore the milestones. Follow the threads.

AI 纪年从 2022-11-30 ChatGPT 发布起逐日记录 AI 大事。读者可以从一个问题开始，沿着不同线索读事件，也可以在大事记里直接检索和查证来源。中英文站均由 Astro 静态生成。

## 本地运行

需要 Node 18.20+ / 20.3+ / 22+（本项目用 Astro 5；Astro 7 要求 Node ≥ 22.23）。

```bash
npm install
npm run dev        # 开发：http://localhost:4321（端口被占用时会自动顺延）
npm run build      # 校验数据和类型，生成 dist/，再自动执行全站 SEO 检查
npm run preview    # 本地预览构建结果
npm run validate   # 只校验数据（含中英文完整性与跨周年提醒）
npm run check:editorial # 提示需人工对照来源的措辞，可追加 -- --core 或 -- 69 139
npm run check:links # 巡检全站外部来源与视频链接（按需手动运行，不阻塞构建）
npm run check:seo  # 单独复查已构建的 HTML、站点地图、抓取规则、内链和图片
npm run check:reader # 构建后用 Playwright 验证桌面和手机的阅读、查证与漫游
npm run check:decade # 构建后用十年模拟记录检查大事记和年轮
npm run typecheck  # 类型检查（src/scripts、src/lib、src/pages/*.ts）
npm run sync:md    # 把 YAML 数据同步回《AI四年-大事记.md》的几张表
npm run sync:dates # 根据数据与内容改动自动更新 page-dates.yaml 的 revised 日期（支持 --dry-run）
```

`check:reader`、`check:decade` 和 `og` 都使用可选的 Playwright。可以通过 `PLAYWRIGHT_MODULE` 指向已安装的 `playwright/index.mjs`，通过 `CHROMIUM_PATH` 指向本机的 Chrome 或 Chromium。常规构建无需安装浏览器。

## 页面

| 路径 | 内容 |
|---|---|
| `/` | 首页封面门户。包含纪元天数与定位、全局快搜、原创专题与年度回看、全部六篇版画故事、AI 数据年鉴四章快照、近期收录与公司/年份快捷入口、原创对读目录 `#comparisons`，以及合并协调后的本机续读与编辑更新状态带 |
| `/stories/<slug>/` | 独立故事页。从一幅版画和一个日常问题读进三个时刻，展开区间可查其间的事，每段直达出处或从这里漫游。篇末回应开场问题，在 `#afterword` 查阅带原文的后续 |
| `/research/`、`/research/<slug>/` | 原创专题目录与五篇独立专题页（`developer-productivity`、`costs`、`reliability`、`open`、`money`），各自配独立分享图、结构化引用与一手复算工具 |
| `/revisited/`、`/year/<year>/` | 从当年的判断回查新证据。年度页与回看页双向链接，单例保留可复制的锚点 |
| `/data/editions/<date>/<slug>/`、`/embed/editions/<date>/<slug>/` | 带日期的固定图表与同版嵌入。按原始样本和口径复现读数 |
| `/#comparisons`、`/en/#comparisons` | 13 组原创对读目录。按问题直达故事、线索、事件档案和数据页里的图解与出处 |
| `/explore/` | 漫游。点彩线或线名，在同一件事上切换阅读线索。左右方向键前后翻阅，点日期查同日事件，点开目录可查整条线索和各条出处。时间尺支持点选和拖动。可用 `/explore/?event=102&thread=open` 分享当前位置 |
| `/rings/` | 刊头年轮（全部事件的螺旋时间线：悬停预览、点击同日或密集处先选事件、键盘逐条浏览、一分钟回放、指向今天的“往年今日”指针）+ 最近收录 + “你的那一天”（默认是往年今日；换任意一天，年轮的指针转到那一天并列出前后三天的事，这几年以外的日期按月日找往年同一天；分享用 `/rings/#day=2024-05-13`，原来的 `/#day=2024-05-13` 仍有效）+ 逐卷生长（往下读时年轮从第 0 天重新长到今天，每到一卷翻开它的布面封面与年度统计）+ 四条能力线 + 指向独立线索目录与数据年鉴的延伸入口 |
| `/chronicle/` | 大事记按自然月展示收录分布，正文按周年与月份排列。可组合搜索、类别、里程碑、视频和线索条件，切换正倒序，用标尺拖动跳转，或用 `#e123` 直达某条 |
| `/threads/`、`/threads/<slug>/` | 按主题分组的线索目录，附累计收录曲线。详情将同一主题的事放回年轮和时间线，部分线索附导读和图表 |
| `/data/` | AI 数据年鉴分四章收录十张图。“本期发现”直达可操作的对照，目录与站内搜索可定位图表。每张图附来源表、独立详情页和可嵌入版本，页尾集中下载 CSV 和 JSON。从漫游带入 `?event=102&thread=open` 后，横轴覆盖该日的图表会标明日期，点标记说明回到原线索 |
| `/about/` | 读图说明、收录与核实方法、数据下载 |
| `/data/*.json`、`/rss.xml`、`/sitemap.xml` | 开放数据、事件订阅与站点地图 |
| `/updates.xml`、`/en/updates.xml` | 按实质修订日期发布的编辑更新，历史材料的更正也会出现 |
| `/en/...` | 英文版：上面每一页（含 `/en/data/*.json`、`/en/rss.xml`）都有对应的英文页，导航栏右侧切换语言 |

按 `/` 打开快速搜索。在大事记页面，快捷键直接聚焦筛选框。两处共用 `src/lib/search-query.ts`，支持中英文、型号和固定编号（如 `#102` 或 `#e102`）。`2025.1.20`、`2025-01-20`、`2025/1/20`、`20250120` 和 `2025年1月20日` 都精确查找当天的记录。只写年月可查整月，无效日期会显示提示。自然年只按发生日计数，另列年度档案、其他年份正文提到的记录和有原文的分阶段日期。可以搜「球拍」「书店」「DeepSeek 2025」「GPT-4o 价格」。故事、研究、年度回看、实体和分阶段日期来自 `src/pages/data/search-pages.json.ts`，图表样本从双语导出表生成。

快速搜索最多预览六项，其中最多两道原创对读题。搜索「洗衣机」「7 小时」「Qwen 3B 商用」或英文别名可以直接打开对应问题。整词没有结果时，会放宽到前后两段相隔不超过八个字的记录，并标明是相近结果，例如用「诺贝尔奖」找到「诺贝尔物理学奖」。唯一命中时回车直达，多条时回车查看完整结果。上下方向键选中预览链接，事件条目可按 Tab 切到原文。预览数据请求失败时，表单仍能提交到大事记。进入预览结果后可后退或点「返回搜索」，恢复原查询、滚动位置与选中项。主动关闭后清除。分享的事件链接不含快搜词。

## 数据维护

历史导入脚本已移除（可在 Git 历史中回溯）。新增或修订内容一律直接编辑 `src/data/*.yaml`。

### 原创研究与回看

- `src/data/studies.yaml` 与 `src/lib/research.ts` 编排专题目录、双语搜索词和相关档案。每项研究说明样本、比较对象、计量单位和局限。引用原始数据时核查数据版本、分母和审稿状态，另找使用者反馈、独立评测与失败案例，写清与厂商说法的差别。
- 编程研究在 `src/components/research/`。按文末说明保存两个指定版本的 CSV，和 `reproduce-developer-study.py` 放在同一目录后执行 `python3 reproduce-developer-study.py`。脚本先验证摘要，再重算各组耗时与置信区间。数字、核对日期和下一次复核日期在 `developer-study-data.ts`，正常构建不依赖 Python 或联网。
- 在 `src/data/revisits.yaml`（由 `src/lib/revisits.ts` 校验读取）按最初事件年份选题，每年三例。区分原作者陈述与重建的编辑判断。证据按实际节点日排序，补充后续时保留原始问题和链接，写明什么材料可以改变结论。改完后可用 `npm run sync:dates` 自动同步 `page-dates.yaml` 的修订日，并在 `updates.yaml` 记录实质更新。

### 回访、读者研究与长期容量

- 故事段落、已读更新和关注线索只存于当前浏览器的 `munin.reading.v1`。两种语言共用编号。在 `/about/#reading-h` 暂停或清除。首访仅建立基线，补录的旧事件按新增编号出现，展开时才请求公共事件数据。存储不可用时仍可阅读和查证。
- [离线主持工具](docs/reader-study/index.html)与[实测手册](docs/reader-study/README.md)用于自愿参加的双语读者测试。计时、首击、查证、两日回忆和 28 日主动复用由主持人记录。导出的访谈结果保存在研究者本机，勿提交到仓库。自动化回归中的临时数据不得当作真实用户结果。
- `npm run check:decade` 在隔离的 Chromium 页面中注入 10 卷、120 个月、1,200 件模拟事件。检查周年切换、筛选、排序、锚点、密集事件点选与键盘操作，不改写 `dist/`。对照运行用同一设备和构建，分别报告桌面及手机视口，时间只用于本地回归。

### 编辑更新与故事后续

- 在 `src/data/updates.yaml` 顶部追加实质更新，使用固定的 `id`、日期、双语标题、摘要和站内路径。可选的 `kind` 区分内容与史料更新（默认 `content`）和站点结构/界面改版（`site`），首页默认呈现最新实质内容更新，关于页支持按类型筛选。可选的 `teaser` 用作首页短问题。首页、关于页和独立 RSS 共用这一份清单。保留旧事件发生日，日常构建及错字修正无需发更新。
- 每篇故事在 `stories.yaml` 里选一条 `afterword`，填写双语标题、正文及来源短名。使用同线稍晚事件的 `event` 和唯一的来源网址片段 `match`，或用 `chart: computer` 引用 OSWorld 实测。调整评测样本时请同步核对 High、XHigh、Max 三档的方向及文字结论。
- 修订事件时核对双语标题、摘要、日期说明与编者按。运行 `npm run check:editorial` 查找待核措辞，再逐句读原文。这个清单只用于选题，不能自动判真伪。

### 搜索与查证

- 在 `src/data/page-dates.yaml` 按带尾斜杠的页面路径登记首发日 `published` 和最近实质修订日 `revised`。中英版默认共用记录，英文版有独立日期时另列完整的 `/en/…/` 记录。线索页的首发日默认沿用对应语言的 `threads.yaml`。日期不确定时可省略，例行构建不用刷新日期。
- 文章署期、结构化数据和站点地图共享上述记录。事件和 RSS 保留历史发生日，数据表单独标注统计周期。修改事件或数据后，检查哪些页面需要更新修订日。
- 独立档案页的网址登记在 `src/data/dossiers.yaml`，只增不删。里程碑降级时去掉 `core`，档案页、事实核对和旧链接照常保留。年末复核的名单变化写入 `updates.yaml`。
- 每个里程碑在 `src/data/perspectives.yaml` 写一条「为什么重要」。`why` 是一句能被后来事实检验的判断，`before`、`change`、`now` 依次写之前、改变和回看，每段都要有 `refs`。`holds` 记录回看的结论（`yes` / `partly` / `open`）。年底逐条复核后更新 `reviewed`。缺少这一条时 `npm run validate` 只提醒，不阻塞构建。
- 里程碑的双语搜索文案在 `src/lib/milestone-search.ts`。需要澄清的问题按事件编号写在 `src/data/clarifications.yaml`，每条包含中英文 `q`、`a` 和出处 `refs`。单一来源可直接写事件编号，多来源用唯一网址片段选定材料，例如 `refs: [{event: 102, match: api-docs}]`。构建时会检查出处是否匹配。
- 需要直达原表时，可在 `refs` 中用 `at` 指定同一来源的相对路径或页码，如 `at: '#page=28'`。页面上的出处和结构化数据使用同一链接。
- `npm run check:seo` 读取静态产物，检查标题和摘要、规范网址、双语互链、结构化数据、图片、站内链接与锚点。新增公开页面时同步维护 `src/lib/page-paths.ts` 和分享图模板，并从同语种首页两步内提供可直接访问的链接。

### 原创对读

- 新题在 `src/lib/pairs/` 按所在页面类型维护计算、双语问题、结论、事件编号和出处。在 `index.ts` 登记主线索，在 `src/lib/comparisons.ts` 的 `sections` 中编排阅读顺序，每组末题回目录，用 `src/components/pairs/Comparison.astro` 在原页包裹该题的图解。只确定到月份的记录不参与精确天数比较。图内可点的原件也要登记到 `inlineSources`。
- `src/lib/comparisons.ts` 汇总新题和最早三组对读。大事记和漫游通过 `comparisonsFor` 列出同一事件的全部关联。故事的 `ending.links` 可在仅关联一组对读的 `event` 旁设置 `comparison: true`。构建会检查目录、双语锚点、结构化引用和两个 llms 文件，`npm run check:reader` 检查交互。
- 首页题目目录的每行可用 `/#compare-题目键` 定位。各题在 `src/pages/data/comparisons.json.ts` 补充检索词，快搜与未叠加分类等筛选的大事记共用双语索引。每题的 `WebPageElement` 和页面引用从同一份题目记录生成。
- 影响结论的一组单选项在容器上声明 `data-pair-param`，提供一个默认项及稳定、双语通用的 `value`。例如 `/data/ai-time-horizon/?horizon=p80#two-clocks` 会同步主图和表盘。猜测、判分和展开原文不写入地址。
- 分词实验使用 2026-12-18 存档的 322 则双语摘要。将 `public/data/token-study/` 下的 `measure.py` 和 `summaries.json` 复制到临时目录后运行 `uv run measure.py`。生成的 `per-event.csv` 和 `token-study.json` 分别与下载目录和 `src/lib/pairs/` 中的文件核对。建站无需 Python，日常改稿保留实验快照。

### 编辑故事

在 `src/data/stories.yaml` 中按顺序编排故事。每篇都有 `/stories/<slug>/` 固定地址。修改 `src/data/cover.yaml` 的 `story` 切换首页推荐，不必调整目录顺序。早期分享的推理篇书签在换封后仍可定位。每篇有中英文问题、导语和三个按日期递增的事件编号。问题里的一对 `*` 标出强调词。独立故事可用双语 `seoTitle` 和 `seoDescription` 单独编写搜索标题与摘要。里程碑的段落正文用一对 `*` 标出链接到独立档案的文字，例如 `*推理模型 R1*`。普通事件通过日期链接到大事记。每段填写标题、正文和发布者，日期和来源地址从事件档案中提取。`source` 是来源列表中从 0 起算的下标，默认取第一条。需要精确指明材料时用双语 `label` 写短标题，省略时显示发布者与材料类型。构建会检查事件所属线索、先后顺序、结尾和来源。

六篇导读分别从球拍题、开销表、语音、家务机器人、书店账单和欧盟《人工智能法》切入。每篇的 `ending` 需要双语 `heading` 和 `body`。`ending.links` 每项写 `event` 和双语 `label`，默认回到档案，填写 `source` 则打开该条目的指定来源。调换来源次序时一并核查正文和结尾。书店账单的读写费用由 `StoryBill.astro` 从模型发布价计算，不依赖浏览器脚本。

导语后可以选填 `aside`，读者点开后就地阅读补充解释。标签和正文都要有中英文。

```yaml
  aside:
    label: { zh: 验算一下, en: Check the math }
    text:
      zh: 球 5 角，球拍 10 元 5 角，正好 11 元。
      en: A 50¢ ball and a $10.50 bat add up to $11.
```

把白底、无文字的 3∶2 版画放在 `public/images/stories/`，以线索的 `slug` 命名。封面用 `<slug>.webp`（1374 × 916），可选的目录缩略图用 `<slug>-small.webp`（480 × 320）。构建按原画生成 240、336、640、960 和 1120 像素宽的 WebP，浏览器按版面与屏幕密度选图。故事缺图时用渡鸦插图，线索目录仍保留文字入口。检查深浅两种模式及手机横竖屏。故事页标题使用本地 Noto Serif SC 子集。标题用到新汉字时，`npm run validate` 会列出缺少的字，运行 `uv run scripts/title-font.py` 补齐，免得同一个标题混用两种宋体。

### 新增一件事

在 `src/data/events.yaml` 末尾追加（按日期顺序排列；`id` 取当前最大值 + 1，永不复用，网址锚点 `#e243` 依赖它）：

```yaml
- id: 243
  date: 2026-11-30            # 只知道月份时写 2026-11，页面会标“日期待定”
  title: ChatGPT 四周年
  summary: 一句话说明发生了什么，只写来源里有的事实。
  category: 产品              # 模型 / 产品 / 公司与融资 / 政策与安全 / 硬件与算力 / 论文与技术 / 人物
  core: true                  # 可选：里程碑（年轮上大一号的珠子）。须先在 dossiers.yaml 登记档案页网址
  candidate: 2027-02-28       # 可选：里程碑候补的复核日，与 core 只留一个。到期后 npm run validate 会提醒
  threads: [users, agents]    # 可选：归入哪些线索（见 threads.yaml 的 slug）
  note: 可选的编者按：补充“为什么重要”，不要复述 summary。
  dateNote: 可选：日期说明，如“官方文章发布于 11-29”，以小字显示。
  verify: 可选：待核实的原因。
  video:                      # 可选
    title: 视频标题
    url: https://www.youtube.com/watch?v=xxxx
    t: 96                     # 可选：起始秒数
    label: 可选：这一刻是什么
  follows: 1                  # 可选：前序事件 id，构建时自动双向生成“前序 / 后续”链接
  echo:                       # 可选：当年回响（一手历史原话摘录，不作主观评判）
    date: 2022-12-11
    who: Sam Altman
    quote: 公开场合或文章里的一手原话。
    source: https://example.com/quote-source
  sources:
    - https://example.com/announcement
  archives:                   # 可选：原始来源 -> 网页归档快照（如 Wayback Machine），防范外链失效
    https://example.com/announcement: https://web.archive.org/web/20261201/https://example.com/announcement
  entities: [openai]          # 可选：显式指定归属实体 slug
  excludeEntities: [apple]    # 可选：显式排除误匹配的实体 slug
```

然后 `npm run build`。故事中的线索计数、漫游、年轮、标尺、线索、RSS 都会自动更新。年轮每过一个 11 月 30 日会自动多长一圈。

### 维护数据年鉴

- `src/lib/datasets.ts` 中的 `CHAPTERS` 决定目录和翻页顺序。`catalog` 关联图表锚点、详情网址、指标和线索。`DatasetChart.astro` 在总览、详情、线索和嵌入页间复用图表。新图要同步维护目录导读与缩略图、分享图、搜索别名及页面修订日期。
- 在 `src/lib/yearbook.ts` 维护来源发布日期和本站核对日期。统计期 `coverage` 来自样本，`sourceDate` 取来源公告、报告文件更新或榜单快照日期。`checkedOn` 只在核对收录记录与导出文件后更新。三者独立于页面修订日期。
- [OpenAI Signals v3.0](https://openai.com/signals/data-download/) 的 `share_of_messages_by_topic_month.csv` 保留发布包原件。更新后同步修改 `src/lib/usage-data.ts` 中的版本、校验和与发布日期。读入时检查每月七类齐全、合计、重复和连续性。图中固定实用建议与写作，可替换第三条线。月度排名、CSV 和 JSON 包含全部七类消息占比。
- 中国用户数以百万计，普及率的分母为总人口。更新 `usage-data.ts` 时按 CNNIC 报告中的统计月录入，保留调查与平台测算的区别。若报道给出统计值但未说明取样方法，先标记 `method: 'unconfirmed'`，等报告正文确认后再补。带 `qualifier: 'over'` 的两项数字都是下限，不能据此计算精确增量。
- 价格图和上下文图按日期、厂商和型号关联样本。两张图的行号可以不同。一次公告发布多款模型时，保留每款模型的独立读数、链接和来源，详情页的相关事件只列一次该公告。
- 将 [ARC Prize 榜单](https://arcprize.org/leaderboard) 的 HTML 源文件和 [OSWorld 官方结果](https://osworld-v2.xlang.ai/static/data/leaderboard/official-results.json) 存至本地。执行 `node scripts/curate-capability.mjs leaderboard.html official-results.json 2026-12-18 > /tmp/capability-results.json`，日期换成实际取样日。对照 `src/data/capability-results.json` 复核差异后再替换。ARC 只保留半私有题集在三个得分门槛下的每题费用新低，按模型发布月回算。OSWorld 只比较同一模型、版本、任务范围、步数和工具配置的五档推理强度。更换模型或题集时需要同时审阅双语导读、图注与检查项。
- `src/lib/chart.ts` 按成功率分别计算 METR 当时达到或追平的最高值。CSV 和 JSON 保留旧 `sota` 标记，新增两列对应 `p50RecordOrTie` 和 `p80RecordOrTie`。英伟达营收的 `share` 是当季数据中心占比，`yoy` 是这项业务的同比增长率，单位均为百分比。缺上年同期数据时同比留空。
- `src/scripts/chart-links.ts` 管理详情、引用和嵌入链接。例如 `/data/?month=2026-09&topic=information#usage`、`/data/?computer=xhigh&compare=low#computer`。`row` 只表示当前表中从 0 开始的位置。链接中的 `point` 由英文导出表的样本身份字段生成，两种语言共用。用途图沿用 `month`。
- `src/data/point-registry.json` 固定了最初九张图的旧编号映射。**不要用新表重建或重新排序 legacy**。新增记录自动获得稳定标识，撤回记录保留旧编号。改动模型名等身份字段时要同时核对旧映射。构建会模拟补录、撤回及换序，验证 `?point=5` 仍是 GPT-4o 发布价。
- `public/data/editions/` 和 `public/en/data/editions/` 保存十张图的双语 CSV 和 JSON。新一期先执行 `npm run build`，核对各图后运行 `node scripts/freeze-edition.mjs YYYY-MM-DD`，再构建并执行 `npm run check:reader`。日期目录与 `src/data/chart-editions/` 的清单一同保留，不覆盖旧版。清单校验数据、原文、稳定样本编号和展示读数。实时数据变化后，详情会单列历史版本，只有相同数据才能直接切到固定日期。
- 日常构建不联网更新样本。`npm run build` 核查双语图表、结构化引用、下载文件与模型索引的一致性，并复算主要指标。`npm run check:reader` 验证目录、查证、按月读数、切换指标、跨语言返回、PNG、嵌入和搜索。本站原创图文及编排使用 CC BY 4.0，第三方资料遵循各自的使用条款。

### 其他数据

- `threads.yaml`：线索的标题、导语、可选图表（`price` / `users` / `capital` / `horizon` / `context` / `china`）。新增线索时写一条，再在事件的 `threads` 里引用它的 slug，并在 `src/lib/ribbons.ts` 配色、在 `src/pages/threads/index.astro` 归组。
- 线索 `society`（生活里的变化）收录 AI 对工作、学校、出行、能源、家庭和司法的影响。诉讼写指控与回应，裁员写公司给出的理由，研究写明样本与能否证明因果。
- `metrics.yaml`：ChatGPT 周活、API 标价、公司估值、NVIDIA 数据中心季度营收、METR 自主任务时长与模型上下文窗口六组数据，图表直接读取。周活的 `qualifier` 区分预告和下限，分档价格的 `tierLimit` 以单次输入 token 数计，METR 用 `asOf` 记录基准页更新时间。估值的 `basis` 标明收购、IPO 或开盘市值。融资已完成但未说明投前或投后时，填写 `basis: unspecified`，并用 `sourceNote` 说明日期和披露范围。延伸阅读配对数据点和事件编号，见 `src/lib/datasets.ts`。
- `eras.yaml`：年轮分期（每一圈的主题，日期按 11 月 30 日周年自动计算）与四条能力线（会说 / 会看会听 / 会想 / 会做，每条三个节点，引用事件编号）。每年 11 月 30 日之后，记得给新的一圈写个主题。
- `src/config.ts`：站点名、类别。

`npm run validate` 会检查日期格式、类别、线索引用、来源链接、id 重复等，构建前自动执行。

### 英文版

中文是底本，英文译文放在 `src/data/en/`，只写需要翻译的字段，构建时合并到中文数据上：

- `en/events.yaml`：按 `id` 对应，写 `title`、`summary`，以及原文有的 `note` / `dateNote` / `verify` / `videoLabel` / `echo`（`quote` 与中文人名的 `who`；视频标题含中文时加 `videoTitle`）。新增事件后在这里补一条；没补的，英文页先沿用中文，`npm run validate` 会提示。
- `en/threads.yaml`（按 `slug`）、`en/eras.yaml`（按 `no` / `key` / 事件 `id`）、`en/metrics.yaml`（标题、单位、注释，以及含中文的来源说明）。

界面文案就地写成 `t({ zh: '…', en: '…' })`（见 `src/i18n.ts`）；英文页面 `src/pages/en/*` 只是复用中文页面，语言由网址判断。

### 同步回 Markdown 文档

《AI四年-大事记.md》里的时间线、四个阶段与数据线索几张表由网站数据生成：改完 YAML 后运行 `npm run sync:md`。表格里的“#”是固定编号，与网站一致，文档其他章节引用的 #102 之类编号不会因新增事件而错位。主片骨架、视频素材等章节仍手工维护，脚本不会动它们。

## 部署

纯静态站点，通过 GitHub Actions 自动构建并部署到 GitHub Pages（自定义域名 `https://aimunin.com`，见 `.github/workflows/deploy.yml` 与 `public/CNAME`）：

- 推送到 `main` 分支自动触发校验、构建与发布；
- 每天 UTC 00:15 自动重建一次，保持静态页与 RSS 中的天数和“往年今日”同步；
- `npm run build` 自动按站点地图中的页面生成中英文分享图。可在 `dist/share/zh/` 和 `dist/share/en/` 检查图片，例如 `home.png` 和 `data/chatgpt-users.png`。新页面类型需在 `src/pages/share/[...card].png.ts` 配置标题和配图。
- 通用备用图 `public/og.png` 与 `public/og-en.png` 仍由 `/og/`、`/en/og/` 截图生成。更换渡鸦版画、标志或站点标语后，可在装有 Playwright 的环境运行 `npm run build && npm run og && npm run build` 更新备用图。

## 故事与漫游

封面翻篇栏支持左右方向键，手机还可在题图上横划，或点「读三个时刻」直达正文。`src/lib/stories.ts` 按线索顺序取出三个时刻之间及最后一个时刻之后的事件。`StoryInterval.astro` 按真实日期标出区间小点，点击件数可看列表或直接打开来源。窄屏改为竖排，保留件数。日期直达大事记，完整时间线直达线索的事件列表。

漫游的多条线在当前事件相交，线名按钮与彩线等效。目录打开时定位到当前事件，复制的分享链接只带事件与线索。曲线几何和配色在 `src/lib/ribbons.ts`，布局在 `src/styles/reader.css`、`stories.css`、`explore.css`。详细约定见 [DESIGN.md](DESIGN.md)。

从故事出发时，`story=reasoning.102` 这样的参数指向原始段落，换线、翻页、切换语言和查看图表时保留。只解析构建时已知的故事与事件组合。漫游首选该段引用的材料。时间尺下用 `follows` 展示同一件事的前序与后续。`src/lib/source-labels.ts` 维护双语材料短标题和来源名称。手机在底部面板中展示来源、相关资料、同日事件和目录。线索页用同色圆点和可点击的「导读」序号标出三个时刻。

故事、档案和来源链接均为静态 HTML。漫游未指定编号时默认从 DeepSeek-R1 开始。带编号的地址在交互脚本下载失败时仍显示对应的摘要、核实状态、来源和档案链接。无效编号提供搜索入口。完全关闭 JavaScript 时可直接阅读大事记，静态托管无法按查询参数选择事件。

手机上，数据表保留全部字段，指标与来源按可用宽度换行。轻点图中标记或用箭头逐点查看读数。年轮回放可在暂停时拖动，方向键每次移动 5%。从筛选结果点进前序或后续事件，后退会恢复筛选与原阅读位置。

## 年轮与档案页设计备忘

- **年轮**：一圈 = 一个“AI 年”（11 月 30 日起），也是网站的分期单位；第 0 天在内圈 12 点方向，顺时针向外生长；虚线是到下一个周年还没走完的部分。几何在 `src/lib/spiral.ts`，服务端渲染 SVG 与浏览器动画共用。
- **能力线**：会说、会看会听、会想、会做各取起点、突破、后续三个具体时刻（`src/components/CapabilityChart.astro`）。首尾相隔的天数只描述这两个事件。年卷与自然年共用 `src/lib/years.ts` 的指标计算规则，起止日期各自独立。
- **珠子与线**：每件事是年轮上的一颗珠子；线索是一根线，点亮属于它的珠子，按时间先后串起来。比喻只用两套：年轮管时间，珠子和线管事件与线索，写文案时不再引入星图之类的其他意象。
- **印刷年鉴**：年轮与档案页按年分卷。年轮的一圈就是一卷；年轮页往下读时，每到一卷开始就翻开这一卷的布面封面；大事记里每一卷先翻到一整页封面色的扉页。
- **轴线**：标题与正文从左起 42% 处起笔（`--axis`，`.axis` 网格），左侧放靠轴线右对齐的旁注：大事记里是大号的月份与日子、第几天、类别，以及固定在最左的时间标尺（扉页经过屏幕中间时标尺让开）。窄屏时轴线收到左边距。
- **纸面与卷色**　全站用暖白纸（`#faf9f4`）、墨色（`#1d201e`）和朱红强调色。年轮刊头保留墨绿（`--green`）与金色（`--gold`）。四卷的封面色按墨绿、牛血红、赭黄、藏青循环。深浅色跟随系统，可手动切换。
- **字体**　英文与数字标题用自托管在 `public/fonts/` 的 Erode，中文标题优先使用本机宋体，全站正文与操作统一使用无衬线体。分享图在构建时从 Erode 和 Noto Serif SC 中读取字形，直接绘制为 PNG。
- **卷首视频**　初始只展示海报，视频进入视口时才请求并静音播放。手动暂停后滚回仍保持暂停。开启减少动态效果时，只在读者主动播放后请求视频。
- **版面**　章节用留白、细线和纸色区分。页码用于翻篇，编号用于图表定位。优先让图形表达时间、数量或选中状态。
- **图片**　故事封面使用主题版画。大事记每一卷的扉页配一张当年的真实照片，来自开放许可的图库，登记在 `src/lib/photos.ts`，署名统一显示在页脚。
- **入场动画**：给元素加 `reveal` 类，进入视口时上浮淡入，同一批错开 80ms；脚本没运行或系统要求减少动态效果时直接显示。
- **计数器**：“第 N 天”在浏览器里按访客当天日期计算，不重新构建也会每天 +1。
