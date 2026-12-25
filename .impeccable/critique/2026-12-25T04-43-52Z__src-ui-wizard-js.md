---
target: the creation wizard
total_score: 24
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 2
target_identity: "file:C:\\Users\\kazam\\Github\\Shadows-Character-Sheet\\src\\ui\\wizard.js"
target_fingerprint: "sha256:447927b70f4d9b4a2be92b60283fad0eb7cab263bedca3e806e4be1d75b7d149"
target_path: "C:\\Users\\kazam\\Github\\Shadows-Character-Sheet\\src\\ui\\wizard.js"
timestamp: 2026-12-25T04-43-52Z
slug: src-ui-wizard-js
---
# Critique: creation wizard (src/ui/wizard.js), 2026-12-24
Method: dual-agent (A: design review · B: detector and measurements, isolated). Judged against PRODUCT.md's usability yardstick (learner / veteran). App 0.120.0, `main` at 6923c409, headless Chromium. Compared by hand with `2026-12-08T02-53-45Z__src-ui-wizard-js.md` (29/40, 1 P1).

**Read the score with care.** Every timed job is the same or faster than on 2026-12-07. The drop is a fresh reviewer marking harder on things that were already there then (the silent archetype wipe, unexplained terms), not new damage.

## Heuristics: 24/40 (Acceptable; was 29)
| # | Heuristic | 12-07 | Now | Key issue now |
|---|---|---|---|---|
| 1 | Visibility of status | 3 | 3 | The step list doesn't mark later steps you've just broken |
| 2 | Match to the real world | 3 | 2 | syn, TN/TH, ½ SP, an unlabelled "−3" |
| 3 | Control and freedom | 3 | 2 | An archetype or subtype change wipes choices; no Undo |
| 4 | Consistency | 3 | 3 | "Body" on Stats, BOD everywhere else |
| 5 | Error prevention | 3 | 2 | No guard on a destructive pick |
| 6 | Recognition over recall | 3 | 2 | What archetypes ask of stats is closed, below eight stats |
| 7 | Flexibility | 3 | 3 | Fast number entry; Stats has no chips for a mouse |
| 8 | Minimalist | 2 | 2 | Character Points with both lists open is about 50 phone screens |
| 9 | Error recovery | 3 | 3 | Raise to meet the minimums, and the named next to-do, are excellent |
| 10 | Help | 3 | 2 | No Help, Vocab or term tips; the locked sheet has all three |

**Specificity:** authored: the intake ledger, the TAG, "requires BOD 6 (you have 4)". Generic: stacks of identical cards on Archetype and Character Points.
**Detector:** CLI 0. Overlay, 28 runs: palette, glow, Inter and caps labels intentional. Real: small prose, skipped headings, 87 to 94 character lines, "Characte…" in a phone's header.

## Jobs (2026-12-07 → now)
Veteran Mercenary: ≈35 clicks + 44 keys → **32 clicks + 33 keys**. Mouse only: ≈55 → **54 clicks** + 4 keys. Skills: 20 → **14 clicks**. Stats: ≈25 → 26 keys. Phone: 56 taps + 20 keys. Arcanist adds ≈16 clicks + 7 keys → ≈15 + 2 (last three presses projected). Phone, one skill to 4: 2 taps. One starting spell: 4 taps + 1 key. A blank Çredits roll holds the lock and says why. Unmet minimums: 3 clicks.

## Working
1. The bar names the next thing and goes there. 2. Number entry is fast. 3. What a point bought shows at the press.

## Priority issues
- **[P1] Changing archetype or subtype destroys work silently** (PT25). An Arcanist loses the Origin, Aberration, both rolls and up to 14 spells to one tap. harden.
- **[P1] Nothing in the wizard explains its words** (PT15). `wizard.js` draws no term tip and has no Help. clarify.
- **[P2] The lock doesn't say where the file is or what's next** (PT14). 6 seconds, then nothing. onboard.
- **[P2] On a phone the pinned bars take 29 to 50% of the screen** (PT49), and Skills and Character Points show no choice above the fold. adapt.
- **[P2] The bar gets in the way** (PT50): at 1280, 14 of 72 Tab stops on Skills are hidden behind it; at 375 a tap on Continue can miss as it moves (2 of 2, touch emulation). harden.
- **[P2] The step list and the words miss what's undone** (PT51): later steps you broke stay plain; a CP Boost reopens Skills unannounced; "unspent" doesn't say Review will block. clarify.
- **[P2] Stats are spent before you see what they're for** (PT52). onboard.
- **[P2] Descriptions are too small** (PT53): 11.84px on Stats and Skills, 10.67px in the pool note. typeset.

## The learner's undefined terms
Power Level: Max Character Point Boost, "40+INT+REF". Stats: the "−3 / +0" column, TOL, WILL, SAN, HL. Archetype: "INT · COOL · EMP", Take 5, kicker die, Essence Check, TN/TH, Evocation, Rupture, Cascade. Skills: syn, Focused, "+8". Character Points and spells: Boost, ⛔ with no reason, ½ SP, Glyph, Domain.

## Measurements
No sideways scroll anywhere. Entrance motion never blocks a press. Slowest press: a rank from the phone strip, 336 to 432ms at 4x slowdown, because the step redraws once per rank. Text under 4.5:1: step numbers ahead 1.28 to 1.61 dark; picker rows you can't take 2.3 to 3.05; `.skstat.syn.off` 4.43 / 3.47. Lock toast 12:1, announced, gone at about 6.1s.

## Persona red flags
Learner: 45 points spent blind; can't look up a word; loses choices by exploring. Veteran: 19 clicks for Stats with a mouse; 14 Choose presses for spells. Phone: the missed Continue; ⛔ reasons unreachable by touch.

## Minor
"Apply these from their text." reads like a note to staff; the filter's placeholder is cut off; "4 to fix first" drops focus (PT44); a typed overflow clamps with no word (settled, QQ13); browser Back leaves the app, draft kept.

## Questions
Is step 3 a quiz you haven't studied for? What if each archetype offered one build to accept and edit? Why does the sheet explain every word and the wizard none?
