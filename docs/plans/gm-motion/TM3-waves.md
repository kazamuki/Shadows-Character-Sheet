# Work order TM3: Waves

**Plan:** [`../gm-motion.md`](../gm-motion.md) §2 *In waves*, §3, §4 row TM3 and its pre-flight bullets; §6 (TMQ1–TMQ7, all
Default, TMQ4 above all).
**Source:** the GM Motion Lab, private to Ken. Everything the build needs is written here.

**Built on:** Decisions 210 and 261 (sides and their order), 253 (Ambush, Delay), 270 (a jump never acts), 318 (the table's
beats), 368 (the turn strip, TM1), 371 (hits you can see, TM2).

**Status:** drafted 2026-12-23 by Claude (Opus). **Approved by Ken 2026-12-23** ("Approve, all defaults"), with
TMQ14–TMQ17 at their defaults (§4).
**Branch:** cut from `origin/main`. PR to `main`. Ships on, as GM mode is.
**Cadence:** the three-session loop in [`../../WORK-ORDERS.md`](../../WORK-ORDERS.md): **TM3 build** (Sonnet), then a fresh
**TM3 review** (Opus).
**WN1 has merged** ([`../archive/whats-new.md`](../archive/whats-new.md), PR #529, `f5e42aa3`, after the pre-flight), so nothing holds
the build. WN1 sorts What's new by area and type, and §14's changelog lines are written for that shape. The two also meet in `shadows.css` and `build.test.mjs`, in
different places. Nothing else in them overlaps. It moved lines there, so §5 on may cite `shadows.css` and
`build.test.mjs` a few lines off; `gm.js` and `engine.js` didn't change.

**When sections disagree,** Ken's answers in §4 win, then *Done when* in §1. TM2's order contradicted an answer of his in a
later section, and the builder followed the later section.

**Pre-flight:** 2026-12-23 at `eaebe479` (app 0.111.0), read against the code. §8 and §9 were built as a throwaway prototype
and run in Chromium on the Dead Air table: the clinic fight set to waves, the four sides of *Pier 9: three-way*, and six sides
with 13 people. Then it was removed.

1. **It fits a phone with 2px to spare.** With a 60px strip, the header and bar are 217px at 375×812, 26.8% of the 27%
   allowed (219px), and 26.4% at 390×844. Two lines of closed card, or a taller chip, would break it.
2. **The bar's height changed at the Reset**, 129px to 120px, when every card closed. Cards need the same least height open or
   closed.
3. **A GM who had scrolled the strip away and then changed mode was left at a place that means nothing** in the other layout,
   with the actor out of view. `placeStrip` keeps the old scroll for the same turn, and pressing *Wave Initiative* doesn't
   move the turn.
4. **The cyan ring has to be drawn over the card.** An outline or an inset shadow on the card is painted under its chips. A ring
   in `::after` needs the card to be positioned, and then a chip's `offsetLeft` counts from the card, not the strip.
5. **"1 of 4 acted · 1 waiting" needs 175px.** At 150px it ran over the next card.
6. **The marker can't slide from one side to another.** The card it left has closed, so its old place is somewhere else now.
7. **A row in a side has no stylesheet margin for the strip.** The rule is `.enc-bar.has-strip ~ .enc-rows .enc-row`, and in
   waves the rows sit in `.enc-side`. At 700px wide the margin clears 72px of a 129px bar.
8. **Two tests break as expected** in the strip and hits files, and two guards in `build.test` want entries (§13). `-play`,
   `-frame` and the rest of `build.test` pass on the prototype.

**Carried over** (TM2's build and review, and the orders' own misses):
- A "nothing plays" test waits for the draw and then two animation frames (`frames` and `drawn` in
  `smoke-table-hits.test.mjs`), never a fixed 60ms.
- Measure the bar's height the way `scrollRow` does, and **follow the bar itself** through a round's end. Ken found a 26px drop
  that every check had missed, because they all watched the rows.
- In the light theme `--green` and `--cyan` are both `--frame`. Color can't carry a difference alone, least of all there.
- The PR lists which test covers each line of §9's tables.
- A row never honors `keepDamagePastZero` (Decision 220, by design).
- **Settled by Ken in TM2, not to be asked again:** a heal floats the amount healed; a partly filled segment's contrast stays
  as it is (W213).

---

## 1. Goal and Done when

**Goal.** In a fight run by Wave Initiative, the GM sees every side at a glance: who's acting, how much of each side has gone,
and who is hurt.

**Done when**, in a running waves fight:
- The bar ends in the strip, with one card per side in the order the sides act. The side acting is open, with its name over a
  chip for each person. Every other side is one card: its name, a small health bar per person, and "2 of 5 acted".
- When the turn passes to another side, that side's card opens with a cyan flash and its people slide out. The one before it
  closes.
- Within a side, the marker slides and people who have gone fold, as one at a time. The strip never re-sorts a side as the GM
  taps.
- A hit on someone in a closed side flashes that side's card and moves that person's bar. If the card is off the edge, the
  strip goes to it and comes back.
- Tapping a card or a chip only moves the page. It never changes the turn.
- Changing mode in the middle of a fight, either way, shows the right strip at once with the actor in view, and plays nothing.
- On a phone the header and bar stay within 27%, and the bar is one line with End the encounter at the page's foot, as one at
  a time.
- The bar's top and height don't change from turn to turn, at the Reset, or into the next round.
- Undo, typing, a redraw, opening the page and reduced motion play nothing, and every name, count and bar is right without
  the beat.

## 2. Tier, versions, numbers

- **Tier:** *Rule or shape*.
- **App:** the next minor on `origin/main` when it's built (0.113.0 if nothing else has taken it: WN1 took 0.112.0).
- **Game data, character, table and pack schemas, ruleset:** none. Nothing is saved (constraint 7).
- **Decision:** one, **N**, the lowest free number on `origin/main` when it's built. **Flags:** none.

## 3. The decision, drafted

```
N. **In Wave Initiative the turn strip has a card for each side: the one acting is open, and the rest show their health and how many have acted.**
     *2026-12-NN · Ken + Claude · Touches: turn strip, Wave Initiative, encounter sides, enc-strip, enc-card, enc-mini, encStripOn, encStripHtml, encSideStripHtml, stripRead, stripTrip, placeStrip, stripX, playTableBeats, rowHit, data-ecard, enc-bar, enc-foot, scroll-margin-top, phone-check, Decisions 210, 253, 261, 270, 368, 371, TM3*
     - **Decided:** A running waves fight has the strip and the phone's one-line bar. Cards go in the sides' order. The acting side's card is open: its name over TM1's chips, in the order its rows were added. A closed card has the side's name, a health bar per person, how many have acted, and one mark if anyone there has a Condition. People who are out aren't shown or counted on it. A side that starts flashes and its people slide out; the marker slides only within a side. A hit on a closed side flashes its card, and the strip goes to it and back. A card jumps to its side and never acts. A change of mode plays nothing.
     - **Why:** In waves the question is which side is up and how much of it is left, and a chip for everyone hid that (Ken, GM Motion Lab, 2026-12-21).
     - **Rejected:**
       - A chip for everyone, as one at a time: with four sides it's three phone-widths long, and suggests an order inside a side.
       - "2 of 5 gone": it can read as two dead (TMQ4).
       - The marker sliding from side to side: the card it leaves closes as it goes.
       - A card that gives its side the turn: a mis-tap changes the fight (270).
     - **Replaces:** 368 in part (the strip was for one at a time only). Extends 371 to a closed side.
     - **Revisit if:** fights often have more than four sides, or a side more than about 12 people.
     - **Built:** app 0.NNN.0, PR (this one), log entry 2026-12-NN.
```

If an answer in §4 isn't the default, change the text to match before pasting. Search §4's Touches again first.

## 4. Questions for Ken

**Answered 2026-12-23, each at its default:** "Approve, all defaults". Nothing here is open.

| # | Question | Default |
|---|---|---|
| **TMQ14** | An open chip keeps a small mark while its person has a Condition. What does a closed side show? | **One mark on the card** if anyone there has one. A mark on each small bar would be too small to read |
| **TMQ15** | Someone on a closed side has delayed. Does the card say so? | **Yes: "1 of 4 acted · 1 waiting".** Otherwise a delay is easy to forget once its side closes |
| **TMQ16** | Do people who are out keep a bar on their side's card and count in its total? | **No.** "2 of 4 acted" counts the four who can still act. If everyone's out, it says "All out" |
| **TMQ17** | What does a tap on a closed side's card do? | **Jumps to that side's heading,** and never changes the turn, as a chip jumps to its row |

**Already settled:** "2 of 5 acted" (TMQ4); a tap never acts (TMQ2); everyone who has gone folds (TMQ6); End at the foot on a
phone (TMQ1); the strip shows at the Reset and not while planned, wrapping up or ended (TMQ3).

## 5. The assumption sweep

By grep of `src/`, `tests/`, `tools/` and `DESIGN.md` for the strip's functions and classes, `by==="wave"`, `sides` and `offsetLeft`.

| What | True today | Where | After |
|---|---|---|---|
| Which fights have the strip | Running, not wrapping up, not waves | `encStripOn`, gm.js:4702 | Running and not wrapping up. `has-strip`, the foot's End and the status's hidden words follow it |
| The sides' order | `v.sides`: highest roll first, then list order | `_encOrder`, engine.js | The same, read and never re-sorted. A roll typed at the Reset re-orders the cards with no beat |
| Order inside a side | Rows as added, *Goes last* at the end | `_encOrder` | The same. It doesn't change as the GM taps |
| Which side is acting | Nothing asks | — | The side holding the row with the turn, whatever has gone before it. Picking someone on another side, or Act now, opens that side |
| "Gone" | Out, or acted and neither acting nor waiting | `chipGone`, gm.js:4703 | The same rule makes the count, with Out left out of both numbers |
| Someone waiting | The engine lists them in `acted` | `delayTurn` | Never counted as acted on a card |
| Ambushed | "No turn" on the chip, in round 1 and at its Reset | `chipWord` | The card says "No turn" in place of the count |
| The bar of a hit | `null` when the chip shows a word | `rowHit`, gm.js:125 | Not `null` for Down, Waiting or No turn: a closed card still draws that person's bar. A chip with no bar ignores it already |
| The chip a hit plays on | Found by `data-echip` | gm.js:275, 4808 | One helper for both: the chip, else the closed card that holds the person |
| Where a chip is | `offsetLeft`, from the strip | `stripAt`, `stripHolds`, `stripRead`; gm.js:4752–4788, and the marker at gm.js:~245 | Summed up to the strip (`stripX`), since an open card is positioned |
| The scroll kept over a redraw | Kept if the turn is the same | `placeStrip`, gm.js:4794 | Only if the mode is the same too |
| A turn's slide | The marker comes from the old chip | `playTableBeats` | Only if the acting side is the one that was open. Otherwise the card opens (§9) |
| After a Reset | The marker sweeps in from the right | the same | One at a time only. In waves the first side opens |
| One flash per element | One row, one chip | `playHit` | Several rows can share a card. No press hurts one person and heals another: the Reset only adds damage, and its heals are the player's own sheet's. So a card never needs both flashes |
| A run's length | 550, 950 or 1,840ms | `BEAT_TABLE_MS` and its neighbors | Unchanged, so a side's opening is done by 500 |
| A jump to a row | `scrollRow` measures the bar when it `has-strip` | gm.js:~4880 | Waves now qualify. A side's heading jumps the same way |
| The stylesheet's margin | `.enc-bar.has-strip ~ .enc-rows .enc-row`, 128px | shadows.css:2019 | Also rows and headings in `.enc-side`, at 140px |
| A side's heading | An `h2` that can't take focus | `encSideHtml` | `tabindex="-1"` |
| A waves fight's bar on a phone | Two lines, 113px, End in it | shadows.css:2410 | One line and the strip, 129px, End at the foot |
| Reduced motion | Every animation is listed | `build.test` W43; shadows.css:615 | The new ones join |
| Contrast guard | Knows the strip's textless fills | `build.test`:231 | The Down line joins them, with its own check (§11) |
| Print | The bar is hidden | print.css:251 | Unchanged |

**Text that points at what moves:** `DESIGN.md` lines 302 and 378 describe the strip and its beats (§14). Nothing in Help, the
guides, the Wave Initiative tip or `VOICE-APP.md` mentions the strip. The changelog says "a running fight", which this makes true.

## 6. Read first

- `CLAUDE.md`: *Hard constraints* 1–5 and 7, *What to run, and when*. `DESIGN.md`, *Readouts* and lines 290 and 365.
- SCHEMA §4: 210, 253, 261, 270, 318, 368, 371.
- `gm.js`: 84–345 (the beats), 4598–4616 (sides), 4695–4840 (the strip and the bar), 4880–4915 and 4983 (jumps).
  `shadows.css`: 590–620, 1993–2064, 2405–2420.
- `encounterView`, `_encOrder`, `_pick`, `delayTurn` and `setTurn` in `engine.js`. Read, not changed.
- `tests/smoke-table-hits.test.mjs` for `frames`, `drawn`, `laidOut`. `tools/phone-check.mjs`: `stripFloors`, `stripTurns`,
  `hitFloors`, `barRests`.

## 7. Out of scope

- The engine: who acts, a side's roll, Next, Pick, Delay, Reset.
- The rows, a side's heading apart from its focus, and the page's own order.
- One at a time's strip: it must come out as it does today.
- Scrolling the page when the mode changes. The strip shows the actor.
- The Reset's lines, a new round's stamp and chips, the fight's end (TM4). So is the acting row left under the bar after *Finish
  the round* on a phone on its side (844×390). **In waves the bar is 16px taller, so it hides that much more.** Report the
  number in the PR for TM4; don't fix it here.
- Any new swing or sound on a waves row. Its beats are TM2's.

## 8. The shapes

No engine, data or saved change. Module state, never `S`. In `gm.js`:

- **`encStripHtml(v)`** keeps the `<ul>`, and gains `data-by` (`person` or `wave`). One at a time's items are unchanged. The code
  that draws one row's `<li>` becomes a function both modes use.
- **`encSideStripHtml(v, item)`**: a `<li class="enc-card">` for each of `v.sides`, with `data-side`. The acting side's has
  `open`, its name, and a `<ul>` of `item(row)`. A closed one holds a single `.enc-chip` with `data-ecard`: a button, or a
  `<span>` at the Reset. It reads only the view, and never throws on a side with nobody or a row it can't place.
- **`stripX(strip, el)`**: `el`'s left edge inside the strip, summing `offsetLeft` through each `offsetParent`.
- **`stripTarget(strip, rowId)`**: that person's chip, else the closed card's `.enc-chip` for the side they're on, else `null`. The
  card has to list everyone on its side, because someone who is out has no bar (`data-emini`) and can still be hit.
- **`stripRead`** also returns `by` and `side` (the open side, or `""`).

## 9. The UI

**A closed card**, 104 to 184px wide and as tall as an open one (60px):

| Line | What | Notes |
|---|---|---|
| Name | The side's title | Cut with "…" when long |
| Bars | One per person not out, in row order | Share the width, 4 to 28px each, one line however many. Tone as on a chip. **Down** is a flat magenta line, not an empty bar. **No Health total:** an empty frame |
| Words | See below | Mono, dim, never cut or wrapped |

The words, first match wins:

| The side | It says |
|---|---|
| Has nobody | Nobody |
| Everyone is out | All out |
| Is ambushed this round | No turn |
| Anything else | *n* of *m* acted, then " · *k* waiting" if anyone is |

One Condition mark in the card's top right corner if anyone on the side who isn't out has one. When all *m* have
acted, the name dims, as a folded chip's does. A screen reader hears one phrase: "Eclipse, 1 of 3 acted, 1 waiting, 1 Down, 2 with
Conditions", leaving out what's zero. The bars are `aria-hidden`.

**The open card.** The side's name on a 14px line, dim, over 44px chips. It stays at the strip's left edge while its people scroll
under it. The inner list is labeled with the side's name. The strip stays "Turn order".

**What plays**

| When | What | Length |
|---|---|---|
| The turn moves within a side | As one at a time: the marker slides, the one who's gone folds | .26s |
| The turn moves to another side, by Next, Pick, Act now, a Delay or a removal | The card is ringed in cyan, its people slide out from the left in order, and the strip slides home | .5s; 50ms apart, or less so that all are done by .5s; .28s |
| A new round | The same for the first side, with the round's stamp as today. No sweep of the marker | the same |
| Start | Nothing on the strip, as today | — |
| A hit or heal in the open side | TM2's, unchanged | — |
| A hit or heal in a closed side | The card flashes as a chip does, and that person's bar moves | .7s or .35s; .3s |
| A new Condition in a closed side | The card's mark pops, whether or not it was there before | .3s |
| Finish the round hurts several people | Every card and chip at once. A card with several hurt flashes once, and each person's bar moves | as TM2 |

**The strip's trip** is TM2's, line for line, with the closed card as the place it goes to. It returns to the acting chip. A hit
on someone in the open side goes to their chip.

**What changes the strip's layout**

| Press | The strip | Beat | Focus and the page |
|---|---|---|---|
| Wave Initiative or One at a time, mid-fight | The other layout, with the actor in view. Wherever it was scrolled before is forgotten | None | The pressed button; the page stays |
| A row's Side, someone else's | The cards' bars and counts follow. The strip stays where it was | None | As today |
| A row's Side, the actor's | Their new side opens. In view if they were before | None | As today |
| Add, rename or remove a side | A card comes, changes or goes | None | As today |
| A side's roll, before anyone has acted | Cards re-order, and the side now first opens | None: it's typed | As today |
| Undo of any of these | As the table now stands, actor in view | None | As today |

**A tap on a card** scrolls the page so that side's heading is just under the bar, at the bar's real height, and focuses the
heading. A chip's tap is unchanged. At the Reset nothing on the strip can be pressed.

**New words, for a voice check:** "0 of 5 acted", "1 waiting", "All out", "Nobody"; heard only: "1 Down", "2 with Conditions".

## 10. Worked examples, as named tests

In a new `tests/smoke-table-waves.test.mjs`. Each fails on `main` but 14, which holds what mustn't change. The fight, unless a test says otherwise: The crew (A, B, C) on
18, Saints (D, E) on 12, and a third side with nobody.

1. **"TM3: a waves fight has a card per side, the acting one open"**: three cards in roll order; A, B and C as chips; Saints "0 of 2
   acted"; the third "Nobody"; the marker on A.
2. **"TM3: a closed card counts who has acted"**: after three Nexts The crew says "3 of 3 acted" and Saints is open.
3. **"TM3: out, waiting, ambushed and Down on a closed card"**: every line of §9's words table; a Down person's line; one with no
   Health total; what a screen reader hears.
4. **"TM3: picking inside a side never re-sorts it"**: Pick C first, then A. The chips stay A, B, C.
5. **"TM3: a side that starts opens, and the marker doesn't slide to it"**, and one test for each other row of *What plays*, Act now
   and Pick across sides included.
6. **"TM3: a hit on a closed side plays on its card"**: E takes 5. The card flashes, E's bar goes from full to 0.750, D's doesn't
   move, and the row plays as in TM2. The same for a heal, someone waiting, and someone ambushed.
7. **"TM3: the strip goes to a closed card and comes back"**, and one test for each other line of TM2's trip table, on faked sizes.
8. **"TM3: two people hurt on one card"**: Finish the round hurts both D and E while The crew goes first. The card flashes and both bars move.
9. **"TM3: changing mode mid-fight brings the actor into view and plays nothing"**, both ways, **with the strip scrolled away
   first**. Without that, it passes on the unfixed code.
10. **"TM3: each layout press"**: one test per remaining row of §9's layout table.
11. **"TM3: a card jumps to its side and changes nothing"**: the table's JSON and its audit are the same, and focus is on the heading.
12. **"TM3: the Reset has every card closed and nothing to press"**, then a new round opens the side with the higher roll.
13. **"TM3: undo, typing, a redraw, opening the page and reduced motion play nothing"**.
14. **"TM3: one at a time's strip is the same"**: its HTML in a fight with every chip state, against a copy taken on `main` before
    the first edit. Only `data-by` is new.

## 11. Tests beyond the examples

- **Totality:** six sides; a side with 13 people; a side name of 60 letters and one of markup; a row whose side is junk; a removed
  cast member.
- **Contrast**, both themes, at 3:1 or better: a small bar's frame and fills, the Down line, the mark and both rings, on the card's
  ground. And **without color**: full, empty, Down and hurt can be told apart by shape or length in the light theme.
- **`phone-check`: a new pass, `stripWaves`**, one part per size in `STRIP_WIDTHS`, on the clinic fight in waves, *Pier 9*'s four
  sides, and six sides with 13 people:
  - Header and bar within 27% at 375 and 390; the buttons on one line there; one End showing; nothing scrolls sideways.
  - No words cut on a card, "1 of 4 acted · 1 waiting" among them; the mark clear of the letters; cards and chips 44px or taller.
  - **The bar's own top and height** on every turn through two rounds, the Reset and *Finish the round*: the same number each time.
  - A tap on a near and a far card, and on a chip: the heading or row is 0 to 24px below the bar, unless the page has ended.
  - A real Hit on someone in the last side: the card is in view during the hold, the actor is at the end.
  - A mode change with the strip scrolled away: the actor is in view.
  - A phone turned in the middle of a side: the actor is in view.
- **`barRests`** already checks "by side", with one look at one place. Leave it. `stripWaves` is what covers waves.
- **Mutation-test,** each caught by a named test: the mode left out of `placeStrip`; `offsetLeft` in place of `stripX` in each of its
  four places; the bar of someone waiting left `null`; Out counted; waiting counted as acted; the marker sliding across sides; the
  cards' least height removed; a new class missing from the reduced-motion list.

## 12. Steps

1. `git submodule update --init private`. `npm run test:fast` on the fresh branch. Save the one-at-a-time
   strip's HTML for example 14.
2. §10's tests, failing.
3. `stripX` in its four places and the shared row function, with the strip and hits files still green.
4. The cards, still: words, bars, mark, the phone's bar. The contrast checks. Then `stripWaves`' floors.
5. The mode change and the other layout presses. Then the side's opening.
6. A hit on a closed side, then its trip, a line at a time.
7. §11's rest, and the mutations.
8. **The walk**, in `shadows-dev-preview` with Dead Air seeded, at 1024×768 and 375×812, both themes: a whole round and into the next;
   Pick across sides; a delay, then Act now after its side has closed; a hit on a closed side near and far, then twice quickly; a hit
   then Next; Finish the round with something burning; a mode change each way; a side added and a person moved to it; an Ambush;
   reduced motion. **Watch the bar as well as the rows.**
9. Docs and versions (§14). Then what `CLAUDE.md`, *What to run, and when* asks for before a push: the table area run, the files this
   PR changes, and `phone-check` once. CI runs the full suite.

## 13. Stop and ask

- The header and bar can't stay within 27% at 375×812, or the bar's height can't be held still.
- It needs an engine change or a saved field.
- One at a time's strip changes.
- A test outside this list changes for a reason other than a version number.

**Not stops:** `docs.test` failing until N's INDEX line is in; TM1's "planned, wrapping up, ended and waves have no strip" and TM2's
"a wave's row and a planned fight's row play, with no strip", which both encode the old rule (keep their planned, wrapping-up and
ended halves, and rename them); the contrast and reduced-motion guards wanting their entries; a beat's timing moved a little so it
reads better, if it ends within its run and the PR says so.

## 14. Close-out

`close-the-session`, *Rule or shape*:
- Decision **N**, its INDEX line under *GM mode*, and the supersession mark on 368 in both files.
- `npm run bump`, `CHANGELOG.md`, `npm run changelog`. Under **GM Mode**, **New**:
  - *A fight in waves has the turn strip too, with a card for each side: whose turn it is, how many have acted and who's hurt. Tap a
    card to jump to that side.*
- `DESIGN.md` lines 302 and 378. The plan's TM3 row, STATE's row, INDEX's `TMQ` line, the log, and `log/shipped.md`.
- **PR title:** `feat(gm): the turn strip in waves, a card for each side (Decision N, TM3)`. The body adds: *Where the order didn't
  fit*; the tests failing on `main`; **which test covers each line of §9's tables and TM2's trip table**; each mutation and what
  caught it; `stripWaves`' output; the walk; the new words; the 844×390 number for TM4.

**Review checklist**
- Redo §5 by grep: every reader of `encStripOn`, `has-strip`, `offsetLeft`, `data-echip`, `stripWas`, `hit.bar` and `v.by`.
- Follow the bar's top and height through two rounds with real presses, on a phone, a tablet and a desktop.
- Try each row of §9's tables, and TM2's trip table on a closed card, with real presses at a phone's width.
- Change mode with the strip scrolled away, during a trip, and in the middle of a side's opening.
- Hit two people on one closed side, one straight after the other. The card, both bars and the actor agree at the end.
- Read a closed card in the light theme and in grayscale: full, hurt, Down and unknown.
- Compare each count with the rows: out, waiting, ambushed, and picked again after acting.
- Look for anything left behind: a class, an inline style, a strip not at home.

## 15. Handing it over

Use the two prompts in `WORK-ORDERS.md` with this path, `docs/plans/gm-motion/TM3-waves.md`. This order's traps:

- **Positioning the open card moves every chip's `offsetLeft`.** That's what `stripX` is for, and jsdom won't show it: the tests' faked
  sizes put `offsetLeft` on the chips and have no `offsetParent`. Only `stripWaves` can.
- **A small bar sits inside a positioned chip.** Slide to the card's `.enc-chip`, never to the bar.
- **Two animations on one element: the second wins.** The slide-out goes on the `<li>`, since a hit's flash is on the chip inside it.
  *Finish the round* plays both at once.
- **Someone who is out can still be hit or healed.** Their card flashes with no bar to move.
- **Someone waiting is in the engine's `acted` list.** Use `chipGone`, not `x.acted`.
- **A run that ends early cuts a big side's slide-out.** Seven people at 50ms apart is .55s, and the run is .55s. Shorten the gap.
- **The ring goes over the card,** in `::after` with `pointer-events:none`, and the side's name sits 4px in so the ring doesn't cross it.
- **The bar grows by any pixel a card grows.** 2px is all there is at 375×812.
