---
target: 首页
total_score: 29
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/Users/wangshuo/SideProjects/ai_chronicle_opus/src/pages/index.astro"
target_fingerprint: "sha256:5589af4133e56b0c190eaaffbdb7a2fc9c7793794e05d3c48b1872211d240cfa"
target_path: /Users/wangshuo/SideProjects/ai_chronicle_opus/src/pages/index.astro
timestamp: 2026-11-03T06-58-16Z
slug: src-pages-index-astro
---
Method: dual-agent (A: design review sub-agent · B: detector + browser sub-agent)

# 首页评审 · 第 7 轮 — 29/40 (Good)

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility | 3 | No sense of position across ~5500px growth; paused replay bar disagrees with scroll-driven ring |
| 2 | Real world | 3 | 卷 / 第二年 / 一圈 used for one concept on one screen |
| 3 | Control | 3 | First scroll wipes the full ring |
| 4 | Consistency | 3 | Native date placeholder; CJK number phrases break mid-word on phone; volume h2 before list-label h2 |
| 5 | Error prevention | 3 | Date edge cases handled |
| 6 | Recognition | 2 | 273 unlabelled beads; legend 13px, below picker, inert during growth; 周活/估值 links opaque |
| 7 | Flexibility | 3 | Great ring keys/deep links; no find-an-event route |
| 8 | Minimalism | 3 | Long empty green in growth; pile of 13px text at masthead bottom |
| 9 | Error recovery | 3 | Plain date errors |
| 10 | Help | 3 | Context hints swap well; selection rule stated |

Specificity: authored. Footer giant CTA and predictions quote cards are category defaults.
Detector: index.astro clean; components 7 advisories (font-size 15/17/9.5 in charts/Seal, radius 1/4px chart legends) all DESIGN.md-documented exceptions; overlay cream-palette = paper token (FP). No overflow/console errors; heading outline ok; contrast all AA (thinnest: gold 4.78, umber range line 4.84); reduced motion static. Tap targets: nav trio FP (::after areas); real: .grow-when date/kind pairs 51x20/63x20, .cap-labels 48x15.

## Priority issues
- [P1] First scroll replaces the full ring with an empty 12-spoke clock (cue-click). Fix: ghost the unreached track/beads at 10–15%. /impeccable animate
- [P1] Growth section long empty green (2025.03.03→09.02 ~330px; 11,507 vs 9,413px), ring centre carries no content. Fix: show last milestone passed in ring centre (reuse replay); or clamp gaps 10–30svh (direction decision). /impeccable layout
- [P2] At end of growth the tip note is clipped under the nav (g1440-grow-09, "Anthropic 公开"). Fix: tuck tip note inward when sticky or reserve top room. /impeccable polish
- [P2] Replay bar stays at ~30% while scroll drives ring to day 95. Fix: hide bar while growth owns the ring. /impeccable polish
- [P2] Wayfinding all 13px/78%, cues ~400px below the replay button; two exits to #threads-h. Fix: one 16px cue in action row, drop 直接看线索, legend next to ring and not inert. /impeccable clarify

## Persona red flags
- Jordan: 8 first-viewport actions; tiny 往下读; replay lacks "what you get"; empty clock looks broken.
- Sam: 64 tab stops before threads (2 per note); volume h2s precede #grow-h; ArrowRight starts at day 0.
- Casey: sticky ring band ~40% of viewport (also under reduced motion); 3.3px beads; "一 / 百万 token".
- Researcher: no homepage search; day results sorted by distance; 待核实/日期说明 only inside the card.

## Minor
Nav 第 1434 天 duplicates ring centre; predictions subhead is an editorial claim (1/23 wrong); native date chrome unstyled; dark-mode masthead edge abrupt; PRODUCT.md still lists 卷年鉴.

## Questions
1. Does scroll growth earn its 2,000+ extra px vs replay + static yearly page?
2. Why is the only object empty for most of the scroll?
3. Keep only three of the first-viewport actions — which?
