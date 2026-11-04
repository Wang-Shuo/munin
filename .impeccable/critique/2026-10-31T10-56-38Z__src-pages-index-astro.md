---
target: 首页
total_score: 29
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/Users/wangshuo/SideProjects/ai_chronicle_opus/src/pages/index.astro"
target_fingerprint: "sha256:91e191bece8c68380d4c68be9163dcda8f2e31b20ad38e5aae448f3617dbcec0"
target_path: /Users/wangshuo/SideProjects/ai_chronicle_opus/src/pages/index.astro
timestamp: 2026-10-31T10-56-38Z
slug: src-pages-index-astro
closed: true
---
# 首页评审（第四次）：AI 纪年（src/pages/index.astro）

Method: dual-agent（A 设计评审 · B 检测器与浏览器取证，隔离运行）。十项全部计分。

## Design Health Score
| # | Heuristic | Score | Key Issue |
|---|---|---|---|
| 1 | Visibility of System Status | 2 | 卷号滚到前显示第四卷、滚过显示第一卷（--n 作用域错误）；滚进生长段时回放被悄悄取消 |
| 2 | Match System / Real World | 3 | “十二亿人”旁写“周活 1 亿”；英文 on the chart 指的图不在本页 |
| 3 | User Control and Freedom | 3 | “往下读”跳过整个生长段 |
| 4 | Consistency and Standards | 3 | 线索区从轴线起笔、其他区块从左边距；手机读图说明居中 |
| 5 | Error Prevention | 3 | 上下限、半填、2/30 都拦住 |
| 6 | Recognition Rather Than Recall | 3 | 默认提示没说珠子可悬停、点开 |
| 7 | Flexibility and Efficiency | 3 | 首页无法按编号或关键词跳转 |
| 8 | Aesthetic and Minimalist Design | 3 | 年轮下四层同分量小字；页脚约 500px 空绿 |
| 9 | Error Recovery | 3 | 半填提示没说缺哪部分 |
| 10 | Help and Documentation | 3 | 没解释旁注是什么、怎么挑的 |
| Total | | 29/40 | Good |

## Design Specificity Verdict
高度量身：单一年轮、按天数间距的生长、布面卷年鉴、指针。下半部分较常规但仍在系统内。
检测器：源码 7 条建议级（全为已登记例外）；渲染中文 1 条 cream-palette（误报），英文另有 3 条书脊 wide-tracking（原有）；0 报错、390 无溢出、标题完整、减少动态内容完整。手机刊头文字链接点击高约 23px。

## Priority Issues
- [P1] 卷年鉴固定滚动坏了（上一轮引入）：--n 在子元素 .vols-deck（index.astro:252），父 .vols-pin.is-pinned 高度读它（:924）→ 高度失效、range 为负 → 一直错卷。修：--n 挪到 .vols-pin，range() 防 ≤0，用实际滚动重验。/impeccable harden
- [P1] “往下读”指向 #grow-h（:157），直接跳过生长；“跳过这一段”（:208）也跳过；减少动态时文案仍说会生长。修：指向第一条旁注；非生长模式换文案。/impeccable clarify + harden
- [P2] 收束句与长完的年轮不同框（.grow-end 在吸顶范围外）。修：收束段进刊头网格第 3 行、年轮跨三行；手机年轮带读完收束段再松开。/impeccable layout
- [P2] 旁注规则漏掉周活 10 亿、12 亿；“十二亿人”标签旁写 1 亿；英文 on the chart；统计无来源路径。修：每序列加最新点；中性链接标签或日期链到事件；英文改 among models we track。/impeccable clarify
- [P3] 手机：年轮中心文字溢出；读图说明缩窄居中；旁注链接与“往下读”“跳过”点击高度不足 44px。/impeccable adapt

## Persona Red Flags
- 研究者：首页无搜索/编号跳转；悬停吸附未说明；旁注统计无来源。
- Jordan：“往下读”跳到结尾；先看到“第四卷 / 共 4 卷”；十二亿 vs 1 亿；“订阅更新”打开原始 RSS XML；滚动悄悄取消回放。
- Sam：卷年鉴 Tab 时页面挪动（负 range）；17 条旁注链接聚焦时把页面拉深；手机小目标。
- 英文读者：对等，仅 on the chart 措辞。

## Minor Observations
未长出的圈的刻度悬在 12 点；线索年轮直线穿心，深色像乱画；卷年鉴标题下约 250px 空；天数重复三次；第一屏左下空、“往下读”在底部易忽略；深色与对比度达标。

## Questions to Consider
- “往下读”能否成为生长的开关？
- 卷年鉴还需要第二段滚动驱动吗？
- 旁注日期能否链到记录它的事件？
