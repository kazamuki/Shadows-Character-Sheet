---
target: CRANK skims lab, all five games
total_score: 23
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 5
target_identity: "file:C:\\Users\\kazam\\Github\\Shadows-Character-Sheet\\tools\\skim-lab\\crank-skims-lab.html"
target_fingerprint: "sha256:b52cef4720bdc1e0348fc8a5284d2a6d7e10f19616711a7eae810d940834bc5b"
target_path: "C:\\Users\\kazam\\Github\\Shadows-Character-Sheet\\tools\\skim-lab\\crank-skims-lab.html"
timestamp: 2026-12-25T03-29-50Z
slug: tools-skim-lab-crank-skims-lab-html
---
Method: dual-agent (A: design review · B: detector and measurements)

# CRANK skims lab: critique, 2026-12-24

Judged against PRODUCT.md's CRANK skims yardstick. Design health **23/40, Acceptable**.

| # | Heuristic | Score | Key issue |
|---|---|---|---|
| 1 | Visibility of status | 2 | On a phone, Trace, board and buttons never share the screen |
| 2 | Match to the real world | 3 | Good network words; brick and a door key leak a building |
| 3 | Control and freedom | 2 | Own-dice pad has no cancel; "How it works" won't stay closed |
| 4 | Consistency | 2 | "+1 Trace" is a reward in setup, harm in play |
| 5 | Error prevention | 3 | End turn prices itself; Split-Die and Circuit hazards are vague |
| 6 | Recognition over recall | 2 | Three games never state the goal |
| 7 | Flexibility | 2 | Start is 1,540px down; keyboard focus drops on redraw |
| 8 | Aesthetic, minimal | 3 | Boards strong; setup and the 260px above the board are not |
| 9 | Error recovery | 2 | "Burned, 0 points" never says why |
| 10 | Help | 2 | Dense rules, all five tiers' numbers at once |

**Specificity:** the boards are authored for this; the shell (setup, end card) is generic.
**Detector:** 23 findings in the built file, 1 warning (false positive: header gradient read as over white). Real: 12px radius on `.end` (limit 8), 8+ off-ramp font sizes, five colours outside DESIGN.md. Overlay: header violet gradient; Inter (false: it's the project's body font).

## Working
1. Ghost Sweep's now versus next, priced by End turn.
2. Split-Die's paired choice cards.
3. Committed moves survive a reload in every game.

## Priority issues
- **[P1] Own dice land on the wrong node.** The board is turned at random (`lab.js` begin), surge dice and the rules' directions use the unturned one (`engine.js` surge). Fix: don't turn the board with own dice; drop start-position bullets on screen. `/impeccable harden`
- **[P1] Three games never say how to win** (Ghost Sweep, Hunter-Killer, Split-Die); none says on its first screen that a full Trace burns you. Fix: a goal line above the first Roll. `/impeccable onboard`
- **[P1] Phone: board, Trace and buttons don't fit together.** Board 260-603, End turn to 939 of 740. Fix: run mode without tabs, one-row status, sticky action bar, legend folds away. `/impeccable layout`
- **[P1] Vague costs in Split-Die and Circuit.** Fix: draw where the firewall lands and where tracers go, dashed; say what a surge does. `/impeccable clarify`
- **[P1] Nothing is announced to a screen reader, and focus drops to the page body** after most buttons; a focused firewall shows no focus frame. Fix: role=status on the message line, ids on every button, frame drawn last. `/impeccable harden`
- **[P2] Interruption loses the pending part of a move**: Circuit's drafted cable and pending static, half-entered dice, the last message line. `/impeccable harden`
- **[P2] "+1 Trace" means opposite things** in setup and play. `/impeccable clarify`
- **[P2] Setup is 1,642px on a phone** with Start last; gear asked before Buffer means anything. `/impeccable distill`
- **[P2] A burn doesn't say why; a win doesn't break down.** `/impeccable clarify`
- **[P2] "How it works" reopens after every action on a first run.** `/impeccable harden`
- **[P2] Circuit T4 runs about 3.3 minutes, up to 5** (estimate; 15 turns, 64 taps). A balance change, not a look.

## Icons
Strong: scanner, laser grid and dashed outline, core, relay, live cable, dice, Prompt. Fix: Hunter-Killer reads as a starfighter; tracer's bar reads as "no entry"; core's padlock hides under a piece; dead cable hides under a cache; entry port reads as a cell border; cache reads as a server, not loot; Split-Die's and Circuit's game icons (blank gems; off-centre elbow); Packet War's icon doesn't match its gates; two hunter-killer lines overlap in one colour. Player marks Packet and Ghost collide with game names; Signal reads as a heart monitor. Least network-like: brick firewall, door key.

## Measurements
All enabled text passes AA. Rails 2.04:1 on the floor (3:1 needed). Badges 11.5px at 375, 9.7px at 320. Nodes 64px at 375, 54px at 320. Three 32px-high panel rows. No sideways scroll at 320 or 200% zoom. No motion under reduced motion.

## Personas
- **Casey:** pays Trace off screen; Circuit forgets the held cable after a reload; the own-dice pad has no way back.
- **Jordan:** told "Roll" with no goal; meets SMART Deck, Visor and Interface before the first move.
- **Sam:** no live region; focus lost after Roll; cloaked and phased shown by opacity alone.

## Minor
Repeated "Rolled 5 and 4. You rolled 5 and 4."; one hazard with four names (scan, laser grid, grid, scanned); Jack out doesn't say the streak ends; standing on a hunter-killer hides it; +2 clips in corners.

## Questions
- What would you have to draw to delete "How it works"?
- Should CRANK's feed offer three jobs to tap instead of a setup screen?
