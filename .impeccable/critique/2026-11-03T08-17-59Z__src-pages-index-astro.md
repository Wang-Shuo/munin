---
target: 首页
total_score: 29
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 1
target_identity: "file:/Users/wangshuo/SideProjects/ai_chronicle_opus/src/pages/index.astro"
target_fingerprint: "sha256:3032c05c5905da04ae638982e25f182512dc594b812ac165985f70b585ae6351"
target_path: /Users/wangshuo/SideProjects/ai_chronicle_opus/src/pages/index.astro
timestamp: 2026-11-03T08-17-59Z
slug: src-pages-index-astro
---
Method: dual-agent (A: design review sub-agent · B: detector + browser sub-agent)

# 首页评审 · 第 8 轮 — 29/40 (Good)

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility | 3 | Ring centre names a different event than the note being read (03.16 vs 03.14); no position across ~7.7 screens |
| 2 | Real world | 3 | Lede never says 2022-11-30 is ChatGPT's launch; 第 0 天 / 11月-at-top need decoding |
| 3 | Control | 3 | No way to skip the 7.7-screen growth from the first screen |
| 4 | Consistency | 3 | Only 13px dates are links in covers/notes; titles dead text |
| 5 | Error prevention | 3 | Date clamps and edge cases handled |
| 6 | Recognition | 2 | :focus-within swaps legend for key hint after any mouse interaction; three interleaved metric series |
| 7 | Flexibility | 3 | Strong keys, deep links; no lookup on homepage |
| 8 | Minimalism | 3 | ~405px empty gaps; footer void; day count shown 4 times |
| 9 | Error recovery | 3 | Humane date messages; honest empty volume |
| 10 | Help | 3 | Key hint not aria-describedby on the ring |

Specificity: highly specific. Footer giant CTA and prediction cards remain category defaults.
Detector: index.astro clean; components 7 advisories (DESIGN.md-documented exceptions); overlay cream-palette = paper token (FP). No overflow/errors; outline h1→h2(hidden)→h3×4→h2…; contrast AA (thinnest gold 13px 4.78, umber range 4.84); reduced motion static, phone band non-sticky. Small targets: .gv-core a.num 104×22.8 (32px pitch), cap-labels 15px; others extended via pseudo (mast-cue 43px).

## Priority issues
- [P1] Growth tells two stories: 23px metric notes on the left, 13px milestone in ring centre, cover lists the whole year ahead of the ring (day 420 vs 2024.10.22). Fix: the cover becomes the reading line (milestone rows light as the ring passes), drop centre milestone, demote metrics to marginalia or a stats line in the cover. /impeccable shape
- [P2] ~7.7 screens before threads (6927px); no skip from first screen. Note: 直接看线索 was removed last round on critique advice — avoid oscillating; shortening via P1 is the root fix. /impeccable layout
- [P2] .mast-visual:focus-within swaps the legend for key hints after mouse clicks; key hints not aria-describedby. Fix: gate on .spiral--hero:focus-visible, keep legend, add aria-describedby. /impeccable clarify
- [P2] Only 13px dates are links; titles dead; SR link list = dates. Fix: whole row link or aria-label date+title. /impeccable adapt
- [P3] CJK mid-word breaks in .mast-lede ("每条附原/始来源") and .gv-desc ("相继上/市"). Fix: keep-all + overflow-wrap anywhere. /impeccable typeset

## Persona red flags
- Jordan: 11.30↔ChatGPT link missing; 11月 at 12 o'clock; API/token literacy assumed.
- Sam: Enter on replay moves focus to ring; replay keys not described; date-only link names.
- Casey: sticky band ~40% for 7.7 screens; 22.8px cover links; EN ↓ wraps alone.
- Researcher: no homepage lookup; Anthropic-only valuation series reads as editorial tilt.

## Minor
"Since ChatGPT" capital S; tip note crowds 10月/11月 at 1024; footer/predictions defaults (out of scope last round); 数据下载 links raw JSON; thread chords cut across rings.

## Questions
1. Why does the signature section give its biggest type to metrics rather than events?
2. Must a returning researcher scroll 7.7 screens every visit?
3. Can the Anthropic-only valuation series be defended under 事实先于观点?
