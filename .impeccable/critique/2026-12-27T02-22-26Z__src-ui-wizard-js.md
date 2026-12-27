---
target: the creation wizard
total_score: 32
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 0
target_identity: "file:C:\\Users\\kazam\\Github\\Shadows-Character-Sheet\\.claude\\worktrees\\critique-rerun-smoother\\src\\ui\\wizard.js"
target_fingerprint: "sha256:ca0e7577c0c4b2495f576839690f6b51ef8d1d8ca59eebb2b7dcc0b743dde3e7"
target_path: "C:\\Users\\kazam\\Github\\Shadows-Character-Sheet\\.claude\\worktrees\\critique-rerun-smoother\\src\\ui\\wizard.js"
timestamp: 2026-12-27T02-22-26Z
slug: src-ui-wizard-js
---
# Critique: creation wizard (src/ui/wizard.js), 2026-12-26
Method: dual-agent (A: design review · B: detector and measurements, isolated), plus a blind paired reviewer (below). Judged against PRODUCT.md's usability yardstick (learner / veteran). App 0.126.1, `main` at 236593f3, headless Chromium. Reviewers saw no earlier score and no list of fixes. Compared by hand with `2026-12-25T04-43-52Z__src-ui-wizard-js.md` (24/40, 2 P1s). Not tested: a screen reader, a real phone's keyboard.

## Heuristics: 32/40 (Good; was 24)
| # | Heuristic | 12-24 | Now | Key issue now |
|---|---|---|---|---|
| 1 | Visibility of status | 3 | 4 | Step marks, pools and the named next task are excellent |
| 2 | Match to the real world | 2 | 3 | Tweak, Subtype and Natural Advantage aren't in Vocab |
| 3 | Control and freedom | 2 | 3 | Browser Back leaves the app (draft kept) |
| 4 | Consistency | 3 | 3 | "Continue (Enter)" works only from a field |
| 5 | Error prevention | 2 | 3 | Lock is one press; its warning sits below it |
| 6 | Recognition over recall | 2 | 3 | The step list scrolls away on a laptop |
| 7 | Flexibility | 3 | 3 | Archetype has few shortcuts |
| 8 | Minimalist | 2 | 3 | Archetype is a wall of prose |
| 9 | Error recovery | 3 | 4 | Names the problem, the number and the fix |
| 10 | Help | 2 | 3 | Help on every step; no tappable words on Archetype |

**The blind pair.** A third reviewer scored 0.120.0 and 0.126.1 side by side, unlabelled, with the versions and What's new masked: **24 and 30**. It gave the old wizard the same 24 as the 12-24 reviewer. So about six of the eight points are the app; the other two are a kinder reviewer.

**Specificity:** authored: the ledger, the TAG, minimums checked against your own stats. Generic: Concept and History. **Detector:** CLI 0; overlay's palette, glow and Inter hits are intentional.

## Jobs (0.120.0 → 0.126.1, the same script on both)
Veteran Mercenary, mouse and keys: 35 clicks + 30 keys → **35 + 37**. Mouse only: 54 + 4 → **54 + 4**. Skills: 14 → **14 clicks**. Stats by keyboard: 26 → **33 keys** (PT65). Phone: 56 taps + 14 keys → **64 taps + 4 keys**; stats now need no keyboard. The 12-24 snapshot's 32 + 33 was a different spend.

## Working
1. The bar names the next task and goes there. 2. Changing your mind is safe: Undo restores everything. 3. Ranks and scores go in fast, with prices.

## Priority issues
- **[P2; the reviewer said P1] Archetype explains the least** (PT60). *Checked.* No word on the step can be tapped (Stats has 9), and Tweak, Subtype and Natural Advantage aren't in Vocab. About 5,000 to 6,800px on a phone, with all five cards still open after a pick. Links inside the book's text were turned down (Decision 393); missing Vocab words and folded cards weren't weighed. Marked P2 because Help defines the step's other words. clarify, distill.
- **[P2] The Focus Stat roll takes any number** (PT63). *Checked.* 60 on a 1d4 gives 60 points. harden.
- **[P2] Tabbing backwards goes behind the top bars** (PT61). *Checked on the sheet; measured here:* 11 of 50 stops on Skills, 16 of 60 on Character Points at 1280. Forwards, none. harden.
- **[P3] Stats costs the keyboard one more Tab a stat** (PT65). *Checked.* 26 keys → 33: the new word tips are Tab stops. polish.
- **[P3] The step list scrolls away on a laptop** (PT66). *Checked.* layout.

## Measurements
No sideways scroll at 320, 360, 375, 768 or 1280. Pinned bars at 375x740: 21 to 29% (was 29 to 50%), a choice in view on every step. A skill set to 4 on a phone: 120ms at 4x slowdown (was 336 to 432). Slowest now: a desktop skill chip, 312 to 400ms (one reviewer). Forward Tab: nothing hidden. Continue after typing: saves and moves. Lock toast 6s, then a line on Main that stays.

## Persona red flags
Learner: "1d6 Kicker die" and "TH −1" on Archetype before any meaning. Veteran: Archetype is long even in Expert mode. Phone: 11 of a build's 26 scrolls are on Archetype. Keyboard: 81 Tabs to pass Skills.

## Minor (one reviewer's word unless marked)
Continue's tooltip promises Enter, which does nothing from the step's title (checked); after an archetype change on a laptop the toast sits on the line that says the same thing (checked); "OFF THE BOOKS" touches Custom's ? in Expert mode; Review shows "Boost ledger —" after a LUCK spend.

## Questions
Should Review say that Admin mode can fix a mistake after the lock? Should Concept and History prompt, or stay blank? Should the unchosen Archetype cards fold?
