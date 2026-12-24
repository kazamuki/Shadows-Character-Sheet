# Work order WZ3: Picks and points

**Plan:** [`../wizard-motion.md`](../wizard-motion.md) §2 (ideas 3 and 4; the bar's part of 3 is built), §3's rows for a Power
Level, an Archetype, a point, Set all to 4, and an Advantage or Disadvantage; §5 row WZ3 and its pre-flight bullets.
**Built on:** Decisions 380 (the wizard's beats), 316 (the sheet's count and float), 378 (the rank strip), 332 (chips, typed
numbers), 333 (Raise to meet the minimums), 276, 279 and 280 (the folds), 161 (the phone's line of points), 164 (focus).

**Status:** drafted 2026-12-23 by Claude (Opus). **Approved by Ken 2026-12-23** ("Approve, all
defaults"), so WZQ10 to WZQ12 are their defaults (§4).
**Branch:** cut from `origin/main`. PR to `main`. Ships on.
**Cadence:** the three-session loop in [`../../WORK-ORDERS.md`](../../../WORK-ORDERS.md): **WZ3 build** (Sonnet), then a fresh
**WZ3 review** (Opus).
**Beside other work:** GM motion shares `shadows.css`, `shared.js`, `phone-check.mjs`, the changelog, the next minor version and the
next decision number. Whichever merges second takes the next of each.

**When sections disagree,** Ken's answers in §4 win, then *Done when* in §1.

**Pre-flight:** 2026-12-23 at `c180b8f7` (app 0.115.0). Every beat here was built in a throwaway copy outside the repo and run in
Chromium, with touch at 375×812 and a mouse at 1300×900. `main` was measured the same way first.

1. **One hook is enough.** WZ2's `wizBegin` and `wizPlay` already run on every redraw, and every spend redraws. The count and the
   float are `playBeats`, unchanged but for two small additions. Nothing new has to be called by a spend.
2. **Several presses play once.** Holding what was on the page before the first one, and playing after the last, gave one count from
   54 to 49 for a five-rank tap. The same wrapper covers chips and the rank strip.
3. **"+5 HP" needs no list.** Comparing Vitals' numbers before and after gave the right words for every stat, trait and boost tried.
   The longest is three things: BOD to 7 is **+1 TOL · +1 WILL · +5 HP**.
4. **An Archetype's choices are never on the screen when you pick it.** They start 415 to 840px under the bar on a phone and 138 to
   185px on a desktop (Custom's part excepted). As the plan has it, the print and the rise would play unseen (WZQ10).
5. **On `main`, finishing a specialization throws the card you tapped off the screen.** The list folds and the page doesn't follow:
   up to 1,881px on a phone and 1,181px on a desktop. A flash there would never be seen. Holding the card still fixed it for all
   four Archetypes at both sizes (WZQ11).
6. **A stat's + also shifts on `main`, at 6 and at 10,** by up to 18px on a phone and 9px on a desktop: the "next point costs 2" line
   comes and goes above it. Holding what was tapped fixes that too. No other + moved its row. A pool's number was on the screen for
   every press: the jump bar on Skills and Character Points, the line of points on a phone's other steps, Vitals on a desktop.
7. **Vitals already marks a change on `main`:** a faint glow (`.pulse`) that stays until the next redraw, on typing too.
8. **Nothing grows.** Every step's height, and Vitals', was the same with and without the change at 360, 375 and 1300px, and the page
   never widened. The longest print ran off the edge at 375px, so it wraps to two lines. In Expert mode at 360px, where rows are short,
   those two lines cover the stat's name for the 1.3s.
9. **It's quick enough.** On a CPU slowed four times, a press took 16, 45 and 100ms on Stats, Skills and Character Points, against
   20, 72 and 123ms without it. The difference is noise: read it as no slower.

**Carried over from WZ2**

- **Any extra `update()` inside one action ends that action's beats.** WZ2 lost a glide that way.
- A folded list looks the same as a filtered one, and a filter hides a list's rows, never the list.
- Half the typing rule (a typed number committed by leaving its field) had no test. It has to have one here.
- A + pressed while a typed number is waiting in a field keeps the keyboard in the field, so that press counts as typing.
- Compare what's visible at that width: something hidden on a phone replayed the same words.
- A beat's class stays on the page after it ends, until the next redraw.
- WZ2's prototype ran without touch and missed the page widening by 26px. Check widths with touch on.

## 1. Goal

A pick takes hold, and a point says what it bought.

**Done when:**

- Picking a Power Level, an Archetype, an option, an Advantage or a Disadvantage flashes its card once, and the card stays where you
  tapped it.
- A pool counts to its new number wherever it's drawn, and the amount floats off one of them, the one you can see (not on Skills).
- The row says what else changed (**+5 HP**), and the same numbers light in Vitals.
- A chip or a rank from the strip plays once, with the whole cost.
- On Skills, only the numbers move.
- Typing, a plain redraw, opening a character and reduced motion play nothing. Every number and state is still right.

**Tier:** Rule or shape: player-facing behaviour. No rule, saved file or game-data move.

## 2. Versions

- **App:** the next minor.
- Game data, character, table, pack and ruleset: none.
- **Decisions N and N+1,** the next free numbers when it's built.

## 3. The decisions, drafted in full

```
N. **In the wizard a pick takes hold and a point says what it bought, through the one hook step changes use.**
     *2026-12-23 · Ken + Claude · Touches: wizBegin, wizPlay, wizWas, wizAction, vitalReads, applyStep, stepTo, playBeats, beatsNow, data-count, data-float, vrow, wizardRailHtml, wizardStripHtml, Set all to 4, Raise to meet the minimums, rank strip, quick-set chips, renderPowerLevel, renderArchetype, renderStats, renderSkills, renderCP, prefers-reduced-motion, WZ3*
     - **Decided:** each redraw compares the character's picks, pools and Vitals with the last one's. A new pick flashes; a pool
       counts everywhere it's drawn and the amount floats off the one in view (not on Skills); the row prints what else changed, and Vitals lights
       the same numbers. Several presses in one action play once, with the total. On Skills only the numbers move. An Archetype's
       choices print and rise when you reach them. Nothing plays on typing, a plain redraw or reduced motion.
     - **Why:** a pick could look like nothing happened, and a point's effect was in Vitals, which a phone keeps behind a button.
     - **Rejected:**
       - A second hook in each spend: the next control added would miss it.
       - A list of what each stat feeds: Vitals already knows, and a new trait would need an app change.
       - Playing every press of a chip: each redraw ends the last one's beat.
       - An Archetype's choices rising as it's picked: they're below the screen every time.
     - **Replaces:** Decision 380 in part: its hook now carries picks and points too. Decision 316 in part: `playBeats` serves the
       wizard as well.
     - **Revisit if:** a press starts to change more than Vitals can name in two lines on a phone.
     - **Built:** app X.Y.Z, PR, log entry.

N+1. **What you tap in the wizard stays where you tapped it, even when its list folds.**
     *2026-12-23 · Ken + Claude · Touches: renderArchetype, data-spec, data-spec-all, data-nat-all, S.specAll, S.natAll, keepPlace, pageScrollBy, WZ3, Decision 276, Decision 280*
     - **Decided:** after a press redraws a step, the page scrolls by however far the pressed control moved, at once. If the control
       is gone, the page is left alone.
     - **Why:** completing a specialization folds the options above it, and the card just tapped went up to 1,881px off a phone's
       screen, leaving the player somewhere else on the page. A stat's + slid from under the finger at 6 and at 10.
     - **Rejected:** not folding (276 is what keeps the page short); a smooth scroll (it would look like the page was moving by
       itself); scrolling on to the next choice (it pulls a player away; the bar names it).
     - **Replaces:** nothing. 276 and 280 keep their folds; 378 already does this for a skill's number.
     - **Revisit if:** a press ever needs to take the player somewhere else on the step.
     - **Built:** app X.Y.Z, PR, log entry.
```

Mark 380 and 316 `→ **Superseded in part by Decision …**` with those clauses, and their INDEX lines to match.

## 4. Questions for Ken, answered 2026-12-23

All three **Default**.

| # | Question | Default |
|---|---|---|
| **WZQ10** | An Archetype's choices are always below the screen when you pick it. When should they print and rise? | **When you reach them,** by scrolling or by tapping the bar. The first time only |
| **WZQ11** | Finishing a specialization folds its list, and today the card you tapped jumps off the screen. Hold it where it is? | **Yes.** The page adjusts at once, so it looks like nothing moved. It's why the flash can be seen at all |
| **WZQ12** | You type a number in a stat's box and press Enter. Does that play? | **No.** Nothing plays on typing, as with WZ2. The buttons, chips and strip do |

The same hold keeps a stat's + under your finger at 6 and 10, where it shifts today. If WZQ11 is **No**, drop N+1 and step 2; an
option's flash then shows only when its card happens to stay on the screen.

## 5. The assumption sweep

By grep over `src`, `tests` and `tools`, for `applyStep`, `stepTo`, `update()`, `vrow`, `lastVitals`, `statPool`, `skillPool`,
`Engine.cp(`, `beatsNow` and `playBeats`.

**How each spend reaches the page**

| Spend | Path | After |
|---|---|---|
| − and + | `applyStep`, one `update()` | Plays |
| A chip; a rank from the strip | `stepTo`, one `update()` a press | Plays once, after the last |
| A typed number, by Enter or leaving the field | `typedCommit`, `stepTo` | Plays nothing (WZQ12) |
| The arrow keys in a field | `pressOne` | Plays nothing: the keyboard is in a text field |
| Set all to 4; Raise to meet the minimums | An engine call, one `update()` | Plays. Never through `applyStep`, so no one row says what it bought |
| Power Level, Archetype, Origin, options, Custom's classification, rolled stats, custom powers, spells | Their own handlers, one `update()` | Any pool or Vitals number that moved counts and lights |
| A dice roll | `rerenderKeepFocus`, `update()` on each key | Typing: nothing |

**Where each number is drawn**

| What | Where | Today | After |
|---|---|---|---|
| Stat Points left | The Stats step's line; the phone's line of points; Vitals | Three texts | One `data-count` key on all three |
| Skill Points left | The Skills step's line and its jump bar; the line of points; Vitals | Four | The same, one key |
| Character Points left | The Character Points step's line and its jump bar; the line of points; Vitals | Four | The same, one key |
| A pool's size | The line of points; Vitals (INT, REF and some Advantages feed Skill Points; a Disadvantage feeds CP) | Drawn beside each | Its own key: it counts, and never floats |
| An overspent pool | The steps' own lines and both jump bars print a hyphen (`-3`); Vitals and the line of points a true minus | They disagree | A true minus everywhere (`numText`), or a count would change the sign as it ran |
| Free ranks on the Archetype step (Natural Advantages, Base Powers, bonus stats) | Their own lines | Text | Unchanged. The row's number still ticks |

**What else reads these**

| What | Where | After |
|---|---|---|
| `vrow`, `lastVitals`, `.pulse` | `shared.js`; Vitals here, and the sheet's vitals panel | The wizard's rail stops using `.pulse`. The sheet's panel is unchanged |
| The Vitals flyout on a phone | `renderDrawer`, `wizardRailHtml` | Same numbers. It opens after a press, so it plays nothing |
| `beatsNow` | Set by `renderMain` from `S.beats`, for the sheet only | Also set by the wizard's play, after that line has cleared it |
| `playBeats` | Last in `update()`, after Vitals is drawn | Unchanged order, which is why Vitals' own numbers count too |
| Tests reading a pool's `textContent` | `smoke-wizard-steps`, `smoke-wizard-expert`, `voice` | The right number is in the page first, so they read the same. A float inside `.pool` adds its text there for .75s |

## 6. In scope

The flash, the counts and floats, the tick, the row's print, Vitals' light, an Archetype's choices, holding what was tapped, the true
minus, tests, `phone-check`, docs.

## 7. Out of scope

- What folds and when (276, 279, 280), and which presses are allowed.
- The rank strip on Stats (WZQ4), hold + to repeat, and scrolling to the next choice.
- The sheet's beats and its vitals panel. `gm.js`.

## 8. The shapes

No saved change. All of it is module state.

**In `wizard.js`:**

- **`vitalReads(ch)`** → `null` before a Power Level, else `{ pools, nums }`.
  - `pools`: `stats`, `skills` and `cp`, each `{ left, total }`. `stats` is `null` while its roll is missing.
  - `nums`: Vitals' rows in their order, each `{ key, name, v, pct }`: the eight stats, TOL, WILL, SAN (`pct`), Health (its HP, named
    `HP`), LUCK and SFR when there is one.
  - **Vitals draws from it,** so a number can't be compared that isn't the one shown. Total: a hostile draft never throws.
- **`wizWas`** gains `vit` (that reading), `taken` (the keys of what's selected), `arch`, and the stats' bases. Written on every draw,
  typing included, so the next press compares with what's on the page.
- **`wizKey`,** the row `applyStep` last changed, and **`wizTap`,** the control a click landed on and where it was. Both are taken by
  the next draw. `wizTap` is also dropped when its click ends, so a press that redraws nothing can't move the page later.
- **`wizAction(fn)`** holds `wizWas` as it was before `fn`, keeps the draws inside quiet, and plays once after the last. A call inside
  another joins it. `stepTo` runs in one.

**In `shared.js`:** an entry in `beatsNow.counts` may carry `quiet` (count, no float), and `beatsNow` may carry `host(key)`, which
answers the readout to float from. Without either, `playBeats` does exactly what it does now. Keys for the wizard start `wz:` and are
written with `numText`.

## 9. The UI

| When | What plays | How |
|---|---|---|
| A card or row becomes selected | It flashes gold, .65s | Any `.card` or `.pick` that wasn't selected at the last draw. Letting one go doesn't flash |
| A pool changes | It counts, .3s, everywhere it's drawn | The sheet's count. The first Power Level counts up from 0 |
| | The amount floats, .75s | Off one readout, the first of these you can see: the step's line, its jump bar, the phone's line of points, Vitals. None on the Skills step, for a change of size alone, or on the first Power Level |
| − or +, a chip, a strip's rank | The row's number ticks, .15s | The field, or the number button on a phone |
| | The row prints what else changed, 1.3s | §13. Not on Skills, not when nothing else changed |
| Any number in Vitals changes, by a press | It lights, .65s | The row's value, and it settles back to how it was. Color isn't the only sign: the number has changed |
| Set all to 4 | Each raised stat ticks, 35ms apart | The pool counts and floats once. No row prints |
| Raise to meet the minimums | The pool counts and floats once; Vitals lights | Its stats aren't on that step |
| An Archetype is picked | Its headings print, .36s, and its cards rise, .26s, 60ms apart | Each as it first comes above the bar at the bottom. A redraw ends any still waiting |

**Where the row's print goes.** On a stat's row, beside the stepper, over the end of its description; it wraps inside that cell and
never covers the stepper. On a card, just under the stepper. It takes no taps and no room.

**The float on the phone's line of points** drops below the line, under its own pill. Above it is the pill's label, and the line clips
what leaves it.

**What stays put.** After a press, the control you pressed is where it was. If a fold took it away, focus goes where Decision 279 puts
it and the page doesn't move.

**Pressing again** ends the last beat at its final numbers and starts the next from there. Nothing waits.

**A screen reader** hears what it does today (**Body 7**). The print and the float are hidden from it, as the sheet's floats are.

## 10. Steps

1. `vitalReads`, Vitals drawn from it, the pools' keys and the true minus. Nothing plays yet, and Vitals reads the same.
2. Holding what was tapped.
3. `wizWas`'s new parts, the flash, the counts, the float's place, the tick, the print and the light.
4. `wizAction`, with chips and the strip.
5. An Archetype's choices.
6. `phone-check`, docs (§14), then the checks `CLAUDE.md` asks for before a push. `test:wizard` is the area run. Run
   `smoke-sheet-beats` and `smoke-sheet-night` too: `playBeats` is shared.

## 11. Tests

**In `smoke-wizard-steps.test.mjs`:**

- **What a point buys:** from every stat at 4 on a Heroic character, BOD to 5 prints `+5 HP`; to 7 prints `+1 TOL · +1 WILL · +5 HP`;
  back to 6 prints `−1 TOL · −1 WILL · −5 HP`; INT to 5 prints `+1 Skill Point`; TECH to 5 prints nothing. Hard to Kill on 7 Health
  Levels prints `+7 HP`; Berserker prints `−15% SAN`.
- **No list in code:** give a trait in the test's data an HP effect it doesn't have, and its row prints it.
- Every one of §5's spends that should play does, once, with the whole amount: a five-rank tap counts once, from the first number.
- A typed number plays nothing by Enter, by Tab and by clicking another button, and that button's own press then plays only its part.
  A roll and an arrow key play nothing.
- Each pool's number is right in the HTML before any frame runs, in every place §5 lists.
- A pool lowered below zero, and a point returned while it's still below, read with a true minus throughout.
- A new pick flashes; a second rank, a redraw, letting go, Resume and a step change don't.
- On Skills nothing floats, flashes or prints.
- Under reduced motion no beat's class, float or print is set, and the tapped card still holds its place.
- None of the new state is in the saved character.
- `vitalReads` never throws on the hostile files' drafts.

**`phone-check`,** with touch, at each phone width: every + stays where it was, a stat's all the way from 4 to 10; the last pick of each Archetype's
specialization, and the last free Natural Advantage rank, leave the tapped control where it was; the longest print stays in its cell
and off the stepper; the page doesn't widen or grow while one shows. At rest `frames` should be unchanged. If it isn't, say why.

**Mutation-test** the typing rule (both halves), the one play for several presses, the row's own stat left out of its print, `quiet`
on Skills, the click's note being dropped, and the held card.

## 12. Stop and ask

- A press would print more than two lines at 360px.
- A sheet beat changes, or a sheet test fails.
- Any row or step grows that doesn't on `main`, or the page scrolls when nothing was pressed.
- A press is clearly slower than on `main`, measured on a slowed CPU.
- An existing test fails that isn't one of the two below.

**Not a stop:** the version literals, and a test that reads the `-3` form of an overspent pool.

## 13. Player-facing copy

| Where | Text |
|---|---|
| A row, what a point changed | +5 HP · +1 TOL · +10% SAN · +1 LUCK, in Vitals' order, joined by " · " |
| More Skill Points to spend | +1 Skill Point; +10 Skill Points |
| A point taken back | −5 HP, with a true minus |
| The float | −2, +7 |

The row leaves out its own stat and the pool it spends, which are both already in front of the player. Paste every print that
renders into the PR.

## 14. Docs, the PR and the review

- Decisions N and N+1, the marks on 380 and 316, INDEX §3; STATE's *Wizard motion* row; the plan's §5 row; a log entry; `shipped.md`.
  WZ3 is the plan's last session: close the plan as INDEX §1 describes.
- `CHANGELOG.md`, under *Character Creation*:
  - *Improved:* **Spend a point and its row tells you what else went up,** such as +5 HP.
  - *Look and feel:* **Your picks flash and your points count down as you spend them.**
  - *Fixed:* **Choosing your last specialization option no longer jumps the page away from it.** An overspent pool shows the same
    minus sign everywhere.
- The PR says what every order's PR says, with **Where the order didn't fit**.

**Review checklist**

- [ ] §5's spends and §9's table, press by press, with touch at 375px, with a mouse at 1300px, and with a keyboard.
- [ ] Every Archetype to a finished step, last option first and first option first: the tapped card never moves.
- [ ] + as fast as you can on Stats and Skills: the last number is right and nothing is left hanging.
- [ ] Nothing plays while typing a number, a roll or a name, or on Resume.
- [ ] Expert mode, a filter left on, Held only, and light mode.
- [ ] Reduced motion: the same numbers and states, and nothing moves.
- [ ] The sheet's hits, heals and night beats are as they were.

## 15. Handing it over

The prompts are in [`../../WORK-ORDERS.md`](../../../WORK-ORDERS.md), with this file's path. This order's own traps:

- `.alloc-row` is `display:contents`: it has no box, so a flash or a print needs one of its cells.
- `.stepper` clips what leaves it, and so does the phone's line of points.
- On Skills and Character Points the phone's line of points scrolls away. Ask which readout can be seen on each press.
- `bindMain` runs the filter and the folds after the page is swapped. Measure where the tapped control went after that.
- `renderMain` clears `beatsNow` early. Set it from the wizard's play, not before the draw.
- The rank strip already holds its number still. Two corrections must not add up.
- jsdom has no layout and no `IntersectionObserver`. Both have to be optional, and the held card needs `phone-check`.
- Every new animation needs its line in a reduced-motion block, or W43's guard fails.
- The row's own height changes at 6 and at 10 (the "next point costs 2" line), as it does today. That isn't the print growing it.
