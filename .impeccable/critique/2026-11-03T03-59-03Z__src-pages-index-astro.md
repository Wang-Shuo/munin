---
target: 首页
total_score: 27
max_score: 36
na_heuristics: 10
p0_count: 0
p1_count: 2
target_identity: "file:/Users/wangshuo/SideProjects/ai_chronicle_opus/src/pages/index.astro"
target_fingerprint: "sha256:4c03c96fff1a16be549f4f621bee20697c995b64e743219c167fc560361ba9b7"
target_path: /Users/wangshuo/SideProjects/ai_chronicle_opus/src/pages/index.astro
timestamp: 2026-11-03T03-59-03Z
slug: src-pages-index-astro
closed: true
---
# 首页评审（第六次）：AI 纪年（src/pages/index.astro）

Method: dual-agent（A 设计评审 · B 检测器与浏览器取证，隔离运行）。A 首次运行因 API 402 中断，本报告用其重跑结果（截图于 2026-11-03 重拍，天数 1434）。H10 判为 n/a（体验型页面），满分 36。

## Design Health Score
| # | Heuristic | Score | Key Issue |
|---|---|---|---|
| 1 | Visibility of System Status | 3 | 回放暂停后回到顶上，年轮画今天、进度条停 4%，继续又跳回 2023 |
| 2 | Match System / Real World | 3 | 手机年轮中心只剩“1434 天”，缺“ChatGPT 之后” |
| 3 | User Control and Freedom | 3 | 刊头+生长段约 5,180px；“跳过这一段”在第一屏之下 |
| 4 | Consistency and Standards | 3 | 生长段结尾“第 1431 天”与年轮、导航的 1434 不一致 |
| 5 | Error Prevention | 3 | 半填只在失焦/回车时提示 |
| 6 | Recognition Rather Than Recall | 3 | 手机珠子 4px，需悬停才知 |
| 7 | Flexibility and Efficiency | 3 | 第一屏无直达区块的捷径 |
| 8 | Aesthetic and Minimalist Design | 3 | 英文卷名压日期栏；1440 左栏约 380px 空带；手机旁注日期排布别扭 |
| 9 | Error Recovery | 3 | 无效 #day 时日期框为空 |
| 10 | Help and Documentation | n/a | 体验型页面 |
| Total | | 27/36 | Good（75%） |

## Design Specificity Verdict
专门为本产品做：年轮几何即主张、随读重新生长、卷年鉴布面书脊、金色克制、单一衬线。较接近惯例：线索列表与预测三卡、大按钮页脚、泳道式能力线图。
检测器：源码 7 条建议级与渲染 cream-palette 全为已登记例外/定色；三宽度真实滚动 0 报错、无溢出、标题完整、减少动态内容完整；旁注 32 链接全可达；卷年鉴键盘焦点可见（卡内、未被裁，四封面对比 6.75–10.3:1，Tab/Shift+Tab 正确）。另：手机顶栏扩展点击区重叠——EN 被主题切换盖住 27%（.lang-switch margin-right:-20px），年轮小标与第一导航链接重叠约 3px；窄窗口但 hover:hover 时刊头文字链接无扩展（约 23px 高）。

## Priority Issues
- [P1] 生长段结尾“今天”过时：index.astro:254 写死 BUILD_DAY、无 data-today-count；Base.astro:76 只刷新带该属性的元素 → 1431 vs 1434。修：包 <span data-today-count>，home.ts:396 同步。/impeccable harden
- [P1] 英文卷名压日期栏：.vol-title nowrap（index.astro:951）在 ≥1024 两栏中，1440 时卷名止于 x=837、日期列始于 790；1024/1280 亦重叠。修：≥1024 去 nowrap 用 text-wrap:balance，或仅中文保留 nowrap。/impeccable adapt
- [P2] 暂停的回放回到顶上画面对不上：scrub(null) 画今天而进度条停在 4%，继续跳回 2023.03（home.ts:285）。修：交还年轮时若处于暂停，画回暂停那一帧（playState.t）。/impeccable harden
- [P2] 手机顶栏点击区重叠（检测器）：EN 被主题切换盖 27%，年轮小标与导航重叠约 3px；窄窗口鼠标时刊头链接未扩展。修：去 .lang-switch 负边距或改为只向外扩；扩展规则不只依赖 hover:none。/impeccable adapt
- [P2] 第一屏无绕开生长段的出口：刊头整节约 5,180px（手机约 4,900）。修：“往下读”旁加“直接看卷年鉴”；手机可减小 GROW_SVH_PER_DAY。/impeccable layout

## Persona Red Flags
- 研究者：日期查询与 #day= 好用；卷年鉴与线索藏在约 5.7 屏后；1431/1434 对不上损害信任；尖端标注链 #e273 好。
- 英文读者：每个桌面宽度第二卷卷名压日期；手机三行标题把 Browse 推到 y≈700；文案自然。
- Sam：整体扎实；Esc 关卡后播报区停在“已打开”；“往下读”焦点框 224×95 显得别扭。
- Casey：底部抽屉好用；吸顶年轮带占 40%；栏目链接脱离旁注。

## Minor Observations
手机旁注日期与栏目上下拉开 26px（可改同一行、::after 保 44px）；回放时 240px 年轮中心标题断成“Meta 发 / 布 LLaMA”（keep-all + balance）；尖端标注压过金色焦点圈；选日期后日期出现三次；打开的卷中部仍空、每卷滚动距离约 225px 易跳过；减少动态时主动回放仍播放（DESIGN.md 未写明）；当前旁注句子 78%→100% 变化淡；home.ts:249 先写入再校验致原生警告。

## Questions to Consider
- 生长段与卷年鉴是否把四年讲了两遍？“每卷开始”旁注能否变成卷年鉴？
- 日期选择器是否该留在第一屏，还是放到收尾之后？
- 11 月 30 日第五卷零事件时页面会怎样？
