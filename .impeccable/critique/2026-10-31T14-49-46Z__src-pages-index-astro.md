---
target: 首页
total_score: 30
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 1
target_identity: "file:/Users/wangshuo/SideProjects/ai_chronicle_opus/src/pages/index.astro"
target_fingerprint: "sha256:3423a924f5dbfa4cdf04165725fecb0a1bf53ace4cc1ce3e49af824aecf257b8"
target_path: /Users/wangshuo/SideProjects/ai_chronicle_opus/src/pages/index.astro
timestamp: 2026-10-31T14-49-46Z
slug: src-pages-index-astro
closed: true
---
# 首页评审（第五次）：AI 纪年（src/pages/index.astro）

Method: dual-agent（A 设计评审 · B 检测器与浏览器取证，隔离运行；滚动驱动部分用真实滚动测试）。十项全部计分。

## Design Health Score
| # | Heuristic | Score | Key Issue |
|---|---|---|---|
| 1 | Visibility of System Status | 3 | 回放被滚动停掉，只有按钮文字变；手机生长时中心只剩天数 |
| 2 | Match System / Real World | 3 | API 标价、投后估值、卷需读者自领会 |
| 3 | User Control and Freedom | 3 | 回放与生长抢同一张年轮，回放总输 |
| 4 | Consistency and Standards | 3 | 区块标题起笔不一；当前旁注日期不变金 |
| 5 | Error Prevention | 3 | 日期上下限与不存在日期都拦住 |
| 6 | Recognition Rather Than Recall | 3 | 珠子需悬停/点按才知是什么（图本身性质） |
| 7 | Flexibility and Efficiency | 3 | 首页无搜索 |
| 8 | Aesthetic and Minimalist Design | 3 | 固定卷年鉴下方约 260px 空纸、卷卡中间空；线索连线穿过中心数字 |
| 9 | Error Recovery | 3 | events.json 加载失败时卡片停在“…”（spiral.ts loadDetails catch） |
| 10 | Help and Documentation | 3 | 刊头未链到方法说明 |
| Total | | 30/40 | Good |

## Design Specificity Verdict
高度量身：单一年轮随读重新生长、按天数间距、卷年鉴书脊、指针、依次点亮。下半部分（预测三卡、左题右注、大按钮页脚）较通用但仍在品牌内。
检测器：源码 7 条建议级与渲染 cream-palette 全为已登记例外/定色；三宽度真实滚动 0 报错、0 失败请求、390 无溢出、标题完整、减少动态内容完整；旁注 32 条链接全部可达。另：旁注日期与栏目链接扩展点击区重叠（栏目盖住日期下半部，日期扩展后 43.5px）；CapabilityChart.astro:155 宽屏 17px 超出图表标签例外（font 简写，检测器漏报）。

## Priority Issues
- [P1] 卷年鉴键盘焦点看不见：焦点框外偏 3px（global.css:198）被 .vols-pin.is-pinned .vol（index.astro:1033）与 .vols-deck（:1025）的 overflow:hidden 裁掉；第一卷墨绿底墨绿框也看不清。修：卡内焦点框，outline-offset:-6px，封面字色。/impeccable harden
- [P2] 旁注日期与栏目链接点击区重叠（上一轮引入）：.grow-when gap 6px（index.astro:550–552），两个 ::after 各扩 12px；点日期下半部打开线索页。修：只向外侧扩或拉开间距。/impeccable adapt
- [P2] 回放一滚动就被停掉（spiral.ts scrub 调 stop；home.ts:272–283）。修：回放期间延后接管并说明，或改为暂停（继续回放）。/impeccable harden
- [P2] 固定卷年鉴空白：舞台一屏高、卷年鉴 clamp(420px,56svh,560px)（index.astro:1013 vs :1024），下方约 260px 空纸、卡中约 250px 空。修：卷年鉴占满并填内容，或舞台变矮居中。/impeccable layout
- [P3] 当前旁注标记弱且残留：.grow-when a.num 颜色（:768）压过当前变金（:825）；home.ts:426 提前返回致生长结束后最后一条仍为 current。修：提高规则优先级，进出生长段时刷新标记。/impeccable polish

## Persona Red Flags
- Sam：卷年鉴焦点不可见；待机轮转无暂停钮；鼠标点年轮触发键盘说明。
- Casey：吸顶年轮带占约 300/844px 且切掉正在读的文字；回放中心标题折行拥挤；吸顶带重复“十条线索”。
- 研究者 Lin：首页无搜索/查找；旁注直达事件好；两条旁注同链 #e46 看似重复；卡片“待核实”很好。

## Minor Observations
区块标题偏离 42% 轴线（卷年鉴/能力线/预测）需调整或在 DESIGN.md 注明；回放圆按钮与卡片圆形关闭钮违背“圆形只属于珠子”；第一屏按钮与“往下读”间约 380px 空；跳到旁注后“往下读”半压在导航下；线索连线穿过中心数字；选日期后标签与输入提示重复、手机标签藏在吸顶带下；CapabilityChart 17px。半填、无效 hash、英文、深色、减少动态均正常。

## Questions to Consider
- 回放与生长能否合成一个控件（回放即自动往下读）？
- 卷年鉴值得第二段固定滚动吗？静态书架是否更好？
- 刊头能否提供“找某件事”的入口？
