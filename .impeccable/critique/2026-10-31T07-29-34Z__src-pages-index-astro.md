---
target: 首页
total_score: 27
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/Users/wangshuo/SideProjects/ai_chronicle_opus/src/pages/index.astro"
target_fingerprint: "sha256:cba378bfc4b06d1a6942feea89b755fd845a020c158661d6a70c38ee26101baa"
target_path: /Users/wangshuo/SideProjects/ai_chronicle_opus/src/pages/index.astro
timestamp: 2026-10-31T07-29-34Z
slug: src-pages-index-astro
closed: true
---
# 首页评审：AI 纪年（src/pages/index.astro）

Method: dual-agent（A 设计评审 · B 检测器与浏览器取证，隔离运行）。A 评审时页面脚本崩溃（24/40）；修复 monthDay 遮蔽与 spiral.ts drawLine 负进度两个 bug 后，按修复后的实际表现重评。

## Design Health Score
| # | Heuristic | Score | Key Issue |
|---|---|---|---|
| 1 | Visibility of System Status | 3 | 未来日期不提示“还没到” |
| 2 | Match System / Real World | 3 | 卷 / 年 / 圈三名并用；“第五卷”与“第 5 卷” |
| 3 | User Control and Freedom | 3 | 详情卡 Esc / 关闭 / 点外部均可；清空日期回到往年今日 |
| 4 | Consistency and Standards | 3 | .trow 4px、tooltip 与 skip-link 6px 圆角；.facts-top h2 字重 400 |
| 5 | Error Prevention | 2 | 手动输入的未来日期仍被处理；noscript ?d= 无效 |
| 6 | Recognition Rather Than Recall | 3 | 键盘操作从无提示 |
| 7 | Flexibility and Efficiency | 2 | 只能逐颗走 273 颗珠子，无按年跳转 |
| 8 | Aesthetic and Minimalist Design | 3 | 第 N 天出现三次；十条线索 h3 字号约 1600px |
| 9 | Error Recovery | 2 | 非法 / 未来日期无说明 |
| 10 | Help and Documentation | 3 | 缺“怎么读 / 键盘”提示 |
| Total | | 27/40 | Acceptable（接近 Good） |

## Design Specificity Verdict
为本产品量身：年轮即数据、布面年鉴世界贯彻始终、文案具体可核。较通用：三条曲线区、最近收录网格。
检测器：源码 11 条建议级（design-system-radius ×6 位置、font-size ×4、color ×1）；渲染扫描：script-error（已修）、skipped-heading（隐藏详情卡空 h3）、cream-palette（误报：灰骨色纸）、en line-length（.chart-note 约 148 字符/行）。

## Priority Issues
- [P1] 写死“四年”“十条”（index.astro:148, 223, 230–231, 238, 268–269），第五圈 2026-11-30 到来 → 用 eras.length / threads.length 推算，并以 5 圈数据渲染验证。/impeccable clarify
- [P1] “你的那一天”无校验与错误提示（未来日期、noscript ?d=）→ 校验 + 卡内说明 + 计算前清空。/impeccable harden + clarify
- [P2] 构建无类型检查，页面脚本一处出错全部停摆 → build 加 astro check，拆分脚本。/impeccable harden
- [P2] 卷 / 年 / 圈三名、第 N 天三次、线索年轮中心与标题重复 → 每处一个叫法，去重。/impeccable distill
- [P2] 手机：.trow margin -20px 溢出（394/390）；≤560px .vb font-size:0 只剩颜色 → 外扩限于 gutter，图例移到条下。/impeccable adapt

## Persona Red Flags
- 研究者：未来日期无说明；无法按年跳；最近收录卡日期无年份。
- Sam：无键盘提示；详情卡打开焦点不移入；空 h3 进入标题大纲。
- 英文读者：线索小标题 “across four years” 与中文“十条线索”不对应。
- Casey：页面约 10,700px；线索细条刻度约 1px；横向晃动。

## Minor Observations
日期卡变高致刊头标题跳约 84px；12 点方向“四周年”与“第四年”标签拥挤；h2 全角逗号空洞（halt / text-spacing-trim）；数据区说明话没说完、对数刻度无标注；未固定卷卡内容不到一半宽；en .chart-note 无限宽；深色模式连贯。

## Questions to Consider
- 首页为什么画两遍年轮？能否让线索区驱动刊头年轮？
- 刊头四个入口里哪个是正门？
- 有人用 5 圈数据渲染过首页吗？
