---
target: the creation wizard
total_score: 29
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 1
target_identity: "file:C:\\Users\\kazam\\Github\\Shadows-Character-Sheet\\.claude\\worktrees\\adoring-kirch-c74497\\src\\ui\\wizard.js"
target_fingerprint: "sha256:146ae8553bb95b4273da66cb844aadf47e7a67111be992ca562ba2e504295894"
target_path: "C:\\Users\\kazam\\Github\\Shadows-Character-Sheet\\.claude\\worktrees\\adoring-kirch-c74497\\src\\ui\\wizard.js"
timestamp: 2026-12-08T02-53-45Z
slug: src-ui-wizard-js
---
# Critique: creation wizard (src/ui/wizard.js), 2026-12-07
Method: dual-agent (A: design review, B: detector, isolated). Judged against PRODUCT.md's usability yardstick (learner / veteran). App 0.91.0, `main` at 7ac2378. **Compared by hand against `2026-12-04T00-10-20Z__src-ui-wizard-js.md` (25/40, 3 P1s)**: the tool's history keys by absolute path, and this run came from a worktree.

## Heuristics: 29/40 (Good; was 25)
1 Status 3 (an archetype switch overspends Skills silently) · 2 Real world 3 (TN/TH, syn, Focused 5, "1d SP", bare "INT · COOL · EMP" still undefined; ⛔ tooltip-only, wizard.js:825/833) · 3 Control 3 (no undo for an archetype switch; no forward jump) · 4 Consistency 3, was 2 (Select/Choose named; LUCK shows a total where boosts show a change; "Continue (Enter)" does nothing on card steps) · 5 Prevention 3, was 2 (select-on-focus, the Çredits gate, subtype marks; typing 2 into LUCK does nothing silently) · 6 Recognition 3, was 2 (archetype demands on Stats, but closed and below the eight stats) · 7 Efficiency 3, was 2 (chips and Enter; card steps and History still need Continue) · 8 Minimalist 2 (step 7 a wall; the spell list shows 17 rows you can't take; phone CP and Skills show no choice above the fold) · 9 Recovery 3 (the fix-it names the gap; overspent Skills has no fix) · 10 Help 3 (Power Level and Stats have no per-term help)

## Tasks (2026-12-04 → now)
Veteran, Professional/Mercenary: ≈39 clicks + 67 keys → **≈35 clicks + 44 keys**. Mouse only: 150+ → **≈55 clicks** plus the name and the Çredits roll. Skills: ≈50 inputs → **20 clicks** at 1280 (no chips below 640px, Decision 332). Stats: ≈24 → ≈25 (unchanged). Arcanist extra: ≈17 clicks + 4 keys → ≈16 clicks + 7 keys.
Added (playtest) Starting spells: at 1280 the modal is 920×752 (72% of the width), ~6 rows in view; TN/TH is 56px and wraps to three lines; no column headers; search and three selects, **no sort and no "only what I can take"** (17 of 39 greyed at Evocation 1); a named spell is 4 keys + 1 click, and search keeps its text after Choose. At 375 ~3.5 rows show, TN/TH breaks into 5 lines, and **every Choose button is clipped off the right edge** (right=420; `.modal-body` scrolls sideways, 442 vs 373). Choose buttons are named "Choose" only.
Added (playtest) Mend Flesh: the row reads "Restores 1d SP Health Levels", copied from the book (Appendix, Book of Known Spells); no number, which Decision 147 chose for a roll; no flag or playerNote names the question. A learner can't tell what to roll.

## Possibly broken
- Enter on a stepper commits only its own field and redraws, so Tab-left values still waiting on `setTimeout(commitTyped)` are lost (wizard.js:1178–1183). Seen twice with the pane hidden (timers throttled); rare in a foreground tab. Medium confidence.
- Changing archetype clears an Arcanist's Aberration, Focus roll and spells (Decision 111) with no warning or undo, and drops Professional's free Educated ranks (Skills −20, "6 to fix first").
- Review's Boost ledger prints raw ids ("streetwise ×2"; wizard.js:869, `b.targetId`).

## Priority issues
- [P1] The spell picker: Choose clipped at 375; TN/TH wraps 3–5 lines; no headers, sort or "what I can take". adapt, then layout.
- [P2] An archetype switch clears choices without a warning or undo (Decision 111 keeps the clear). harden.
- [P2] Enter's flush, and the LUCK field that ignores a typed 2 (check Decision 314). harden.
- [P2] "1d SP" and book words with no number: a flag and a playerNote, not a guess (Decision 147 stands). clarify.
- [P3] Enter on card steps, and the phone's first screen on CP and Skills. distill.

## The 2026-12-04 snapshot's items
Select-on-focus / silent clamp (P1): **gone** (Tab path; Enter path above). Stats before archetype (P1): **changed**: every archetype's minimums and focus stats on Stats, subtype marks, a working fix-it; the disclosure is closed and below the stats. Blank Çredits locks as Ç0 (P1): **gone** (Decision 334). Lock toast (P2): not re-checked (locking exports a file); no session targeted it. No veteran fast path (P2): **changed**. Minors: Select/Choose, "a Aberration", "No CP left" **gone**; Ambidextrous now says it twice in two ways; Battle Hardened immunity, TN/TH wrap, "0/45", "Focused 5" **still true**.

## Detector
CLI: the same 3 intentional CSS findings. Browser (overlay injected on six steps, 1280 and 375): palette, selected glow, `.v.pulse`, modal top border and shadow, Inter, Vitals em dashes are false positives. Real: skipped heading h1→h3 on Power Level and Archetype (still); tiny text: `.dice-note` and stat `small` now 11.84px, `.cost` 11.52px, `.vsub` still 11.2px, ~140 hits at 11.52–11.84px in the spell picker; all-caps `.sect` labels 34–87 characters on CP (unchanged); violet h2 name on Review (still); **new: the Vitals rail in the light theme is 2.0:1** (`aside.vitals` background rgba(17,30,61,.45), shadows.css:374, no light override); the spell picker's sideways overflow at 375; the Arcanist lore line ~92 characters; `#brandctx` "CHARACTE…" at 375 before a name; Review's h2 before its h1; the theme toggle's label contradicts `aria-pressed`.

## Persona red flags
Learner: allocates before opening a closed disclosure; "INT · COOL · EMP" unlabelled; "1d SP", TN/TH, syn, Focused 5 unexplained; switching archetype to look around erases Arcanist picks. Veteran: Continue on Power Level, Archetype, History; LUCK typing ignored; ten spell picks ~20 clicks + 50 keys because search doesn't clear. Phone: Choose clipped; no skill chips; no choice above the fold on CP and Skills; ⛔ hover-only.

## Minor
Focus Stat bonus Continue enabled with 0 allocated; "-20" with a hyphen on Skills' pool; Enforcer's "Not settled yet" playerNote loud on its card; the Starting spells chip lands short of its section.

## Questions
Should a veteran paste a build line and land on Review? Should the spell picker open filtered to what you can take? Does History earn a whole step?
