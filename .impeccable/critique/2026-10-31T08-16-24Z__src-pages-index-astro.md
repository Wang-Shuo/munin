---
target: 首页
total_score: 30
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 1
target_identity: "file:/Users/wangshuo/SideProjects/ai_chronicle_opus/src/pages/index.astro"
target_fingerprint: "sha256:7b24089ee7e098e8cd1ee06e90fd846d35d26afcb7a516aa4a7c6b9e0cee28a2"
target_path: /Users/wangshuo/SideProjects/ai_chronicle_opus/src/pages/index.astro
timestamp: 2026-10-31T08-16-24Z
slug: src-pages-index-astro
closed: true
---
# 首页评审（第二次）：AI 纪年（src/pages/index.astro）

Method: dual-agent（A 设计评审 · B 检测器与浏览器取证，隔离运行）。

## Design Health Score
| # | Heuristic | Score | Key Issue |
|---|---|---|---|
| 1 | Visibility of System Status | 3 | 回放清掉已选日期且不恢复（spiral.ts:636）；线索年轮中心不显示当前线索 |
| 2 | Match System / Real World | 3 | 第 N 年（11-30 起）与公历年标签并存；2019 日期答“落在第四年” |
| 3 | User Control and Freedom | 3 | 无“回到今天”，需清空日期框 |
| 4 | Consistency and Standards | 3 | 四种日期写法；页脚“第 5 卷”vs“第五卷”；两条线索行可同时高亮 |
| 5 | Error Prevention | 3 | min/max、hash 校验、未来与 2022 前日期处理得体 |
| 6 | Recognition Rather Than Recall | 3 | 线索年轮不显示亮的是哪条 |
| 7 | Flexibility and Efficiency | 3 | 年轮键盘完整；卷年鉴键盘跳不过去 |
| 8 | Aesthetic and Minimalist Design | 3 | 最近收录 ×3、第五卷 2026.11.30 ×3、大事记链接 ×3 |
| 9 | Error Recovery | 3 | 不存在日期有说明，但 aria-live 未更新（home.ts explain） |
| 10 | Help and Documentation | 3 | 首页未链到关于页的读图说明 |
| Total | | 30/40 | Good |

## Design Specificity Verdict
为本产品量身：年轮是真导航、卷年鉴像装订的书、深色模式用心。下半页退回通用编辑块（指标卡、统计条、3×2 网格、六个同构区块头）；线索区之后年轮从叙事中消失。
检测器：源码 7 条建议级（font-size ×4 均为已登记例外；radius ×3 为 ChartFrame 图例小色块 :144/:155/:171）；渲染扫描中英各 1 条 cream-palette（误报：灰骨色纸）；零报错、390 无溢出、标题无跳级。另：英文 h1 两句间缺空格。

## Priority Issues
- [P1] 年轮详情卡不显示 verify / dateNote（spiral.ts renderCard；数据 1 条 verify、19 条 dateNote；#272 Navier–Stokes 读如定论）→ 卡片加“待核实”与日期考据，可选空心珠子。/impeccable clarify
- [P2] 卷年鉴固定后键盘与读屏到不了后面几卷（home.ts aria-hidden + tabIndex=-1）→ 全部可聚焦，focusin 时 goTo，去 aria-hidden。/impeccable harden
- [P2] 年轮模式不同步：回放清掉已选日期、线索年轮中心不更新、两行同时高亮、explain 不写 aria-live → 逐项修。/impeccable harden
- [P2] 书脊卷名贴右边（.vol-spine justify-content:center 于竖排）→ flex-start + align-items:center。/impeccable polish
- [P2] 内容重复、结尾弱（最后的最近收录重复刊头卡；第五卷 ×3；页脚“第 5 卷”）→ 去重，以下一卷倒计时收尾。/impeccable distill

## Persona Red Flags
- 研究者：日期考据与待核实在首页卡片里看不到。
- 英文读者：三行 h1 把卡片推到约 823px；Year 4 / Volume 4 两名；h1 缺空格。
- Sam：卷年鉴藏起后几卷；aria-live 陈旧；线索年轮无播报。
- Casey：EN（27×25）与主题切换（30×34）小于 44px；页长约 10,749px；手机线索区无年轮。

## Minor Observations
数字行两个“30”相邻；回放中按钮文字不变；数据区悬停 --accent 对比度约 2.6:1（index.astro:924）及迷你折线终点；1024 宽“换一天”竖排；未来日期卡片变高致年轮移约 33px；键盘说明可改为聚焦时出现；手机年轮月份约 7px；卷卡中部大片空白、固定首卷右侧 360px 无提示。

## Questions to Consider
- 能力线与三条曲线能否放到同一张年轮上读？
- 待核实能否画在年轮上（空心珠子）？
- 第十圈时卷年鉴还放得下吗？
- 页面是否以下一卷倒计时收尾？
