---
target: CRANK skims lab, all five games
total_score: 27
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:C:\\Users\\kazam\\Github\\Shadows-Character-Sheet\\tools\\skim-lab\\crank-skims-lab.html"
target_fingerprint: "sha256:d367cfbb76338f90a8afb8090e8a56528f34052c226a20fd490319082a09bd26"
target_path: "C:\\Users\\kazam\\Github\\Shadows-Character-Sheet\\tools\\skim-lab\\crank-skims-lab.html"
timestamp: 2026-12-25T03-55-37Z
slug: tools-skim-lab-crank-skims-lab-html
---
Method: dual-agent (A: design review · B: detector and measurements)

# CRANK skims lab: second critique, 2026-12-24, after the first one's fixes

Fresh reviewers, not shown the first report or its fixes. Design health **27/40** (first run: 23/40).

| # | Heuristic | First | Now | Key issue now |
|---|---|---|---|---|
| 1 | Visibility of status | 2 | 3 | Core hidden under the enemy at the start of Hunter-Killer and Split-Die |
| 2 | Match to the real world | 3 | 3 | "Clock +1" and "laser grid" |
| 3 | Control and freedom | 2 | 3 | No undo for a mis-tapped node |
| 4 | Consistency | 2 | 2 | Same cyan bracket for move, scramble and erase; Trace also called clock |
| 5 | Error prevention | 3 | 2 | Scramble spends 2 actions unlabelled; lethal Packet cards say "+1 Trace" |
| 6 | Recognition over recall | 2 | 3 | Scramble and the 5's bonus live only in the rules |
| 7 | Flexibility | 2 | 2 | End turn then Roll is about half of all taps |
| 8 | Aesthetic, minimal | 3 | 3 | T4 corners crowded with badges |
| 9 | Error recovery | 2 | 3 | Doesn't say what would have avoided a burn |
| 10 | Help | 2 | 3 | Says "Take every key" beside "Keys: 0" |

**Specificity:** authored, not interchangeable; "laser grid" and the setup form slip toward generic.
**Detector:** 19 findings in the built file (was 23): 1 warning, a false positive (header gradient over white); the rest off-ramp sizes and six colours outside DESIGN.md. Overlay: header gradient, Inter (false: the project's body font), one tight line height in Split-Die.

## Working
1. Costs shown before commitment, computed from the rules.
2. Interruption: every in-run half-made move came back after a reload.
3. One visual grammar: cyan you, magenta harm, gold spent or held, green goal; holds in greyscale.

## Priority issues
- **[P1] The goal names a key that isn't there** (Ghost Sweep T1, Hunter-Killer T1 and T2). Introduced by the first round's fixes. `/impeccable clarify`
- **[P1] The hunter-killer hides the core on turn 1,** and its path is drawn under the pieces. `/impeccable clarify`
- **[P1] Tapping a scanner spends 2 actions with no price or label,** in the same brackets as a move; Split-Die's erase has the same fault. `/impeccable clarify`
- **[P2] Lethal and helpful outcomes mislabelled:** Packet cards and +1 grids that burn you say "+1 Trace"; "You're clear. Clock +1. You burn"; a 5 doesn't say it clears Trace. `/impeccable clarify`
- **[P2] "Clock +1" hides the main pressure:** Trace rises 1 every turn. `/impeccable clarify`
- **[P2] Phone setup drops the game descriptions;** own dice with Any doesn't say which number is which game. `/impeccable onboard`
- **[P2] The dock covers the board** at 320x568, in landscape and at 200% zoom; by up to 39px in Split-Die at 320x640. `/impeccable adapt`
- **[P2] Circuit Breach and Split-Die previews can't be followed by ear:** cable names omit direction, previews aren't in node names; jack-out confirm, own-dice pad and burn reason aren't announced; focus lost after Change the setup. `/impeccable harden`
- **[P3] Own dice entered before a run starts are lost on reload.** `/impeccable harden`

## Icons
Weak: hunter-killer (house or price tag; nose can disagree with its path), Ghost Sweep's game icon (a lamp), ciphers (firewall's brick). Tracer reads as a mine: hostile, optional tail. Everything else good or strong. Hide +1 on your own node.

## Measurements
At 375x740 the whole board and all main actions fit in every game and phase. Nodes 58.5 to 63.7px at 375, 43.5px at 320. All enabled text passes AA (lowest 4.63). Rails 3.41:1 (was 2.04). Smallest board text: Split-Die preview dice 9.2px at 375, 6.9px at 320. Jack-out confirm cut off by 20px at 375x740 in Circuit. No motion under reduced motion.

## Run length (estimate)
Packet War 33 to 42s; Ghost Sweep 60s; Hunter-Killer 60 to 65s; Split-Die 77s; Circuit 80s at T1, 147s at T4, 297s for the slowest tenth.

## Questions
- If a turn has nothing left to decide, why must the player end it?
- Should T1 be a teaching board, with the core in plain sight?
- Could the brackets carry the verb: move, blind, erase?
