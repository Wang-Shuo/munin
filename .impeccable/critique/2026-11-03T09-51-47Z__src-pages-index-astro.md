---
target: 首页
total_score: 29
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:/Users/wangshuo/SideProjects/ai_chronicle_opus/src/pages/index.astro"
target_fingerprint: "sha256:48927b76a452bb906f26433e6146cb916d0bebe86b1617b618bfdf008e551972"
target_path: /Users/wangshuo/SideProjects/ai_chronicle_opus/src/pages/index.astro
timestamp: 2026-11-03T09-51-47Z
slug: src-pages-index-astro
---
Method: dual-agent (A: design review sub-agent · B: detector + browser sub-agent)

# 首页评审 · 第 9 轮 — 29/40 (Good)

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility | 3 | Ring centre interpolated date disagrees with the bright row (03.16 vs 05.08); reading line invisible |
| 2 | Real world | 3 | Nav 第 1434 天 only explained by tooltip; "API 最低标价" jargon |
| 3 | Control | 3 | Masthead ~6,500px of 11,200px; only skip is a 13px link |
| 4 | Consistency | 3 | Thread chords break the two-metaphor rule |
| 5 | Error prevention | 3 | Date max, impossible/partial dates caught |
| 6 | Recognition | 2 | Reader must map the bright row to a bead; ring marks nothing |
| 7 | Flexibility | 3 | Keyboard model, #day= links; no fast verify path |
| 8 | Minimalism | 3 | 300–400px voids in covers, empty left half of first screen, ~600px footer void |
| 9 | Error recovery | 3 | Plain, specific messages |
| 10 | Help | 3 | Intro paragraph does work the visuals should do |

Specificity: highly authored. Generic below the masthead: prediction quote cards, footer CTA slab, headline-size thread rows.
Detector: index.astro clean; components 7 documented advisories; overlay cream-palette FP. No overflow/errors; outline ok; contrast AA (thinnest umber unreached row 4.69); reduced motion static. Small targets at 390: .gv-stats dt a (15–16px tall, 20), .gv-more (28px tall, 4).

## Priority issues
- [P1] Reading a milestone → ring grows to that day is not visible: no bead marked, centre date ≠ row, reached and current rows both opacity 1. Fix: hover halo on current milestone bead while scrubbing; centre/tip shows that milestone's date; reached rows ~0.9. /impeccable animate
- [P1] Short laptops: at 1366×650 ring 340px, tip note and caption gone, h1 dominates; formula reserves 250px; left column empty 200–350px at all desktop sizes. Fix: below ~800px height move 往年今日/你的那一天 into the left column. /impeccable layout
- [P2] Proportional gaps read as emptiness; phone band 40% for ~5,000px. Proportional is the user's decision twice — alternative: faint ticks of non-milestone events in the gap; shrink phone band to ~160px. /impeccable layout
- [P2] Thread polylines are straight chords → star/radar polygon, reads as a star map in dark mode (banned imagery). Fix: route along the spiral track. Out of surface scope. /impeccable shape
- [P2] Phone bead tapping is a lottery (3.3px beads, nearest within 22px). Fix: prev/next in the bottom sheet. /impeccable adapt

## Persona red flags
- Jordan: abstract h1 slogan; growth learned from a 13px paragraph; 7 first-screen choices.
- Sam: ~30 milestone links in one tab run.
- Casey: 40% sticky band; bead taps imprecise; legend cut at fold; small stats/more links.
- Researcher: no homepage search; stats carry no source; 6,500px before threads.

## Minor
Reduced-motion left 42% void (pending user); thread row titles ≈ h2; footer has no ring bookend; EN "grow again"; weak "部分说中" segment.

## Questions
1. End on the ring at today pointing to the next ring instead of a giant subscribe CTA?
2. Show proportional gaps as compressed time (event ticks) rather than empty cloth?
3. At year ten, is scroll growth still the right centrepiece?
