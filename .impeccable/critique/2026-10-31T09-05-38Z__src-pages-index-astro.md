---
target: 首页
total_score: 27
max_score: 36
na_heuristics: 10
p0_count: 0
p1_count: 0
target_identity: "file:/Users/wangshuo/SideProjects/ai_chronicle_opus/src/pages/index.astro"
target_fingerprint: "sha256:267cea442da0292c1a8f94ebec8473f8ffbecadd348b0be2634165794c90a711"
target_path: /Users/wangshuo/SideProjects/ai_chronicle_opus/src/pages/index.astro
timestamp: 2026-10-31T09-05-38Z
slug: src-pages-index-astro
closed: true
---
# 首页评审（第三次）：AI 纪年（src/pages/index.astro）

Method: dual-agent（A 设计评审 · B 检测器与浏览器取证，隔离运行）。H10 判为 n/a（体验型页面），满分 36；按前两次的算法补上 H10=3 则为 30/40。

## Design Health Score
| # | Heuristic | Score | Key Issue |
|---|---|---|---|
| 1 | Visibility of System Status | 3 | 日期框只填一半无反馈（change 不触发，Enter 不提交） |
| 2 | Match System / Real World | 3 | 线索刻度条无年份，圈界标记 ink-5 太淡 |
| 3 | User Control and Freedom | 3 | 固定卷年鉴 200svh 无法跳过；无效 #day 留在网址 |
| 4 | Consistency and Standards | 3 | 你的那一天列 2/3/4 条；卷年鉴 Shift+Tab 落书脊 |
| 5 | Error Prevention | 3 | 半填无反应 |
| 6 | Recognition Rather Than Recall | 3 | 手机珠子约 2.5px，点哪颗靠猜 |
| 7 | Flexibility and Efficiency | 3 | 首页无搜索 |
| 8 | Aesthetic and Minimalist Design | 3 | 结尾重复、十行 h3 线索、卷年鉴空档 |
| 9 | Error Recovery | 3 | 说明友好，有往年同日替代 |
| 10 | Help and Documentation | n/a | 体验型页面 |
| Total | | 27/36 | Good（75%） |

## Design Specificity Verdict
高度量身：年轮、卷年鉴、指针、回放停留、依次点亮、印章。通用补丁：数字行三连、三条曲线指标卡、预测引语卡。
检测器：源码 7 条建议级（全为 DESIGN.md 已登记例外）；渲染中英各 1 条 cream-palette（误报）；0 报错、390 无溢出、标题完整。补充：390 下小于 44px 的目标——品牌小标 22×22、导航高 37–40、浏览大事记高 31.5、往年今日条目高 26、EN 扩展后宽 39、主题切换扩展后宽 42。

## Priority Issues
- [P2] 卷年鉴空档（1440 下打开卷止于 1016、色边起于 1334，约 318px 光纸）且撑不到第十卷（--open 固定，n=10 时 1440 下 232px、1024 下 184px）→ 打开卷宽按容器−书脊−色边由 JS 计算；书脊随 n 收窄；固定时保留卷号标签。/impeccable layout + harden
- [P2] 手机上看不见脉络（.axis-side 1023 以下隐藏）；刊头年轮点击判定按 SVG 单位 → 窄屏点线索原地展开迷你年轮；点击判定按屏幕约 22px 吸附。/impeccable adapt
- [P2] 你的那一天长出第一屏（1990-06-15 时重置在 y≈890）、条数 2/3/4 不一、功能无名 → 统一 3 条；重置挪到顶部做清除 ×；加用途提示；考虑固定高度。/impeccable clarify + layout
- [P3] 结尾三遍（收尾标题 + 页脚第五卷 + 看最近收录与刊头重复；页脚约 450px 空绿）→ 首页去掉页脚下一卷，或与订阅合并；压缩页脚空白。/impeccable distill
- [P3] 回放时键盘说明说错（除 Esc 外按键被忽略）；手机“结束”26×19、暂停 28×28；播放条压住 5–6 月；按钮变宽挤动链接 16px → 回放时换提示、方向键拖进度、控件 ≥44px、播放条移到下方、按钮最小宽度。/impeccable harden + polish

## Persona Red Flags
- 研究者：首页无搜索；卡片盖住约 1/3 年轮，下面的珠子点不到。
- Jordan：“换一天”没说用途；刻度条无坐标；三条曲线不自明；30、23 像凑数。
- Casey：点珠不准；线索区无年轮；页长约 10,266px；卷卡底部折行；回放中心标题词中断开；EN 360 宽 CTA 掉出首屏。

## Minor Observations
无效 #day 时日期框空、网址日期仍在；Shift+Tab 落书脊不翻卷；1440 下数字行说明离标题约 660px；1024 下日期框贴卡片边；深色与英文连贯。

## Questions to Consider
- 刊头两张卡能否变成年轮的两种状态？
- 4 卷时 1800px 固定滚动值得吗？第十卷时怎样？
- 三条曲线与数字行能否装订进年鉴？
