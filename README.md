# AI 纪年 · Eraweave

在变化中，看见脉络。／ A living history of AI.

从 2022-11-30 ChatGPT 发布起逐日记录 AI 大事的静态网站：年轮式时间线、十条线索专题、三组数据曲线、预测记分板。数据来自《AI四年-大事记.md》，每条事件附原始来源。

## 本地运行

需要 Node 18.20+ / 20.3+ / 22+（本项目用 Astro 5；Astro 7 要求 Node ≥ 22.23）。

```bash
npm install
npm run dev        # 开发：http://localhost:4321（端口被占用时会自动顺延）
npm run build      # 先校验数据，再输出静态站点到 dist/
npm run preview    # 本地预览构建结果
npm run validate   # 只校验数据
npm run sync:md    # 把 YAML 数据同步回《AI四年-大事记.md》的几张表
```

## 页面

| 路径 | 内容 |
|---|---|
| `/` | 年轮（全部事件的螺旋时间线：悬停预览、点击展开详情卡、键盘浏览、一分钟回放、指向今天的“往年今日”指针）+ 最近收录与往年今日 + 四圈年轮（每年一张卡，滚动时高亮对应的一圈）+ 线索 + 四条能力线 + 数据 + 预测 |
| `/chronicle/` | 大事记：按阶段、月份排列；类别 / 里程碑筛选、搜索（按 `/` 聚焦）；左侧标尺可拖动跳转；`#e123` 直达某条 |
| `/threads/`、`/threads/<slug>/` | 十条线索：每条在年轮上把相关事件按时间串成一串，价格 / 用户 / 资本三条附图表 |
| `/predictions/` | 23 条预测的印章判定与倒计时 |
| `/about/` | 读图说明、收录与核实方法、数据下载 |
| `/data/*.json`、`/rss.xml` | 开放数据与订阅 |

## 数据：唯一来源是 `src/data/*.yaml`

`scripts/import-md.mjs` 与 `scripts/curate.mjs` 只用于首次从 Markdown 导入，**不要再运行**，否则会覆盖手工修改。之后一律直接编辑 YAML。

### 新增一件事

在 `src/data/events.yaml` 末尾追加（按日期顺序排列；`id` 取当前最大值 + 1，永不复用，网址锚点 `#e243` 依赖它）：

```yaml
- id: 243
  date: 2026-11-30            # 只知道月份时写 2026-11，页面会标“日期待定”
  title: ChatGPT 四周年
  summary: 一句话说明发生了什么，只写来源里有的事实。
  category: 产品              # 模型 / 产品 / 公司与融资 / 政策与安全 / 硬件与算力 / 论文与技术 / 人物
  core: true                  # 可选：里程碑（年轮上朱红色）
  threads: [users, agents]    # 可选：归入哪些线索（见 threads.yaml 的 slug）
  note: 可选的编者按：补充“为什么重要”，不要复述 summary。
  dateNote: 可选：日期考据，如“官方文章发布于 11-29”，以小字显示。
  verify: 可选：待核实的原因。
  video:                      # 可选
    title: 视频标题
    url: https://www.youtube.com/watch?v=xxxx
    t: 96                     # 可选：起始秒数
    label: 可选：这一刻是什么
  sources:
    - https://example.com/announcement
```

然后 `npm run build`。首页计数、年轮、标尺、线索、RSS 都会自动更新。年轮每过一个 11 月 30 日会自动多长一圈。

### 其他数据

- `threads.yaml`：线索的标题、导语、可选图表（`price` / `users` / `capital`）。新增线索时写一条，再在事件的 `threads` 里引用它的 slug。
- `predictions.yaml`：预测与判定（`说中` / `部分说中` / `说错` / `尚无定论`）；`window` 字段让它出现在“还在倒计时”里。
- `metrics.yaml`：ChatGPT 周活、API 价格、估值三组数据，图表直接读取。
- `eras.yaml`：年轮分期（每一圈的主题，日期按 11 月 30 日周年自动计算）与四条能力线（会说 / 会看会听 / 会想 / 会做，每条三个节点，引用事件编号）。每年 11 月 30 日之后，记得给新的一圈写个主题。
- `src/config.ts`：站点名、类别。

`npm run validate` 会检查日期格式、类别、线索引用、来源链接、id 重复等，构建前自动执行。

### 同步回 Markdown 文档

《AI四年-大事记.md》里的时间线、四个阶段、数据线索与当年的预测几张表由网站数据生成：改完 YAML 后运行 `npm run sync:md`。表格里的“#”是固定编号，与网站一致，文档其他章节引用的 #102 之类编号不会因新增事件而错位。主片骨架、视频素材等章节仍手工维护，脚本不会动它们。

## 部署

纯静态，`dist/` 可以放到任何静态托管（Vercel、Netlify、Cloudflare Pages、GitHub Pages）。部署前：

1. 把 `astro.config.mjs` 里的 `site` 改成正式域名（RSS、分享卡片、canonical 链接用到）。
2. 分享卡片 `public/og.png` 是 `/og/` 页面的截图（1200×630），改名或更新数据后可重新截一张。

## 设计备忘

- **年轮**：一圈 = 一个“AI 年”（11 月 30 日起），也是网站的分期单位；第 0 天在内圈 12 点方向，顺时针向外生长；虚线是到下一个周年还没走完的部分。几何在 `src/lib/spiral.ts`，服务端渲染 SVG 与浏览器动画共用。
- **能力线**：会说、会看会听、会想、会做不是四个互斥的阶段，而是四条叠加的线，各自从出现、突破走到普及（`src/components/CapabilityChart.astro`）。视频仍可用“四次跃迁”做章节。
- **珠子与线**：每件事是年轮上的一颗珠子；线索是一根线，点亮属于它的珠子，按时间先后串起来。比喻只用两套：年轮管时间，珠子和线管事件与线索，写文案时不再引入星图之类的其他意象。
- **墨与朱**：纸色底、墨色字，朱红只给重点（里程碑、今天、注释）。深浅色跟随系统，可手动切换。
- **字体**：标题思源宋体（Noto Serif SC 500），数字 Instrument Serif，日期与元数据 Geist Mono，正文用系统黑体。中文字体按 unicode-range 分片，`astro.config.mjs` 里的小插件在构建时只保留站点实际用到的字，渲染阻塞的 CSS 从 177KB 降到约 26KB。
- **计数器**：“第 N 天”在浏览器里按访客当天日期计算，不重新构建也会每天 +1。
