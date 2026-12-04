---
target: the creation wizard
total_score: 25
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:C:\\Users\\kazam\\Github\\Shadows-Character-Sheet\\src\\ui\\wizard.js"
target_fingerprint: "sha256:59739f2abb2d9f4caf309424591626de6c7c40cd19f9dbc4641a7507ca65d1aa"
target_path: "C:\\Users\\kazam\\Github\\Shadows-Character-Sheet\\src\\ui\\wizard.js"
timestamp: 2026-12-04T00-10-20Z
slug: src-ui-wizard-js
---
# Critique: creation wizard (src/ui/wizard.js), 2026-12-03
Method: dual-agent. Judged against PRODUCT.md's usability yardstick (learner / veteran).

## Heuristics: 25/40 (Acceptable)
1 Status 3 · 2 Real world 3 (undefined terms: Max CP Boost, Focused, syn, TN/TH; hover-only ⛔) · 3 Control 3 (no forward jumps) · 4 Consistency 2 (LUCK total vs boost delta; Select/Choose; green on costs) · 5 Error prevention 2 (no select-on-focus, 71→10 silent clamp; unqualified subtypes pickable) · 6 Recognition 2 (stats before archetype minimums) · 7 Efficiency 2 (no Enter-to-continue, presets, bulk skills) · 8 Minimalist 2 (Professional tweak wall; CP step 7 purchase kinds) · 9 Recovery 3 (no fix-it) · 10 Help 3 (all-or-nothing; none on Power Level/Stats)
Note: a lock-confirm modal was rejected by Decision 162; not re-proposed.

## Veteran count
Professional/Mercenary ≈ 39 clicks + 67 keys (mouse-only 150+). Skills ≈ 50 inputs, Stats ≈ 24. Arcanist adds ≈ 17 clicks + 4 keys.

## Priority issues
- [P1] Number fields don't select on focus; overflow clamps silently (71→10 spends 13); fast typing loses values in later fields. harden.
- [P1] Stats precede archetype; subtype minimums learned on step 4; unqualified subtypes pickable; no "raise to minimums" fix-it (raiseStatsToFloor exists). Minimums disclosure covers Professional only. clarify + harden.
- [P1] Blank Çredits roll locks as Ç0; should be an error per Decision 162's test. No in-app roller: Decision 11 keeps every player roll physical. harden; needs a decision line.
- [P2] Lock toast (Decision 163) rendered low-contrast near bottom edge, partly occluded, fades; filename lost. polish.
- [P2] No veteran fast path (Enter, quick-set chips, suggested spells); Expert mode all-or-nothing; term tips missing; unlabelled mod/check columns. distill + clarify.

## Detector
CLI: 3 findings (glow on .card.selected, rowSettle stripe, Massive hatching), all DESIGN.md-intentional. Browser: brand palette counts (false positives). Real: skipped heading levels (h1→h3), 11.2px prose (.dice-note, stat small, .cost, .vsub), all-caps 34–87 char .sect labels on CP, violet h2 name on Review.

## Persona red flags
Learner: blind stat allocation; "Tap ? to read one" with nothing to tap (expertHint shown with Expert off); unlabelled "INT · COOL · EMP"; dead-end "4 to fix first"; physical dice needed.
Veteran: Skills 50 inputs; no Enter; 71→10 trap; no forward jump; History a whole step.
Phone: CP step has no choice above the fold; ⛔ hover-only; header name truncated; vitals in a drawer.

## Minor
Subtype buttons all "Select", combat skills all "Choose" (accessible names); "Choose a Aberration"; Ambidextrous text duplicated; "No Character Points left" while 2 remain; Battle Hardened immunity never asked; spell TN/TH wraps; "0/45" ambiguous; "Focused 5" unexplained.
