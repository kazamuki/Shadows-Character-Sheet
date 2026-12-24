# Work order TM2: Hits you can see

**Plan:** [`../gm-motion.md`](../gm-motion.md) §2, §3, §4 row TM2 and its pre-flight bullets; §6 (TMQ1–TMQ10, all
Default).
**Source:** the GM Motion Lab, private to Ken. Everything the build needs is written here.

**Built on:** Decisions 191, 192, 257 (what a hit does to a row), 269 (the row), 316 (`playBeats`, `calm`, `beatRun`),
318 (`tableBeatsFrom`, `playTableBeats`), 336 (*Hurt* is the word), 368 (the strip).

**Status:** drafted 2026-12-22 by Claude (Opus). **Approved by Ken 2026-12-22** ("Approve and build"), with
TMQ11–TMQ13 (§4) answered at their defaults.
**Branch:** cut from `origin/main`. PR to `main`. Ships on, as GM mode is.
**Cadence:** the three-session loop in [`../../../WORK-ORDERS.md`](../../../WORK-ORDERS.md): **TM2 build** (Sonnet), then a
fresh **TM2 review** (Opus).
**Beside other work:** encounter mode writes the player's sheet; this writes `gm.js`. Both touch `shadows.css`,
`phone-check.mjs` and the docs, so whichever merges second merges `main` and re-runs `npm run verify`.

**Pre-flight:** at `b095b5b` (app 0.108.0), read against the code and prototyped in Chromium on the real page: the Dead
Air clinic fight (7 rows) and the same with 13.

1. **After Apply, the numbers that changed are often under the pinned bar.** Closing the Hit panel shortens the row. On
   `main` the HP line is hidden for 4 of 6 rows at 375×812 and at 390×844, and 2 of 6 at 1024×768. A beat there plays
   unseen. Nudging the row clear fixes all of them. On a phone on its side the row is taller than the space, so the
   nudge has to aim at the HP line; then 6 of 6 show at 844×390 and 667×375 (TMQ11).
2. **The person hit is often off the strip**: rows 1 and 2 of 7 on a phone. The trip there and back works, and §9 lists
   the ending of every way it can be interrupted.
3. **The run ends too soon.** `BEAT_TABLE_MS` is 550ms. A hit needs 950ms, and one with a trip about 1,840ms.
4. **`element.animate` doesn't exist in jsdom.** The first throw ends the frame's callback, and *Down*'s stamp with it.
   Use classes and custom properties, as every other beat does.
5. **Compare the damage, never the HP left.** A typed HP, Quick stats or a newer sheet moves the total with no hit.
6. **Today, typing a PC's HP low enough stamps *Down*,** which 318 rules out. The `change` event isn't `typingNow()`.
   This order fixes it, since it would otherwise flash the chip too.
7. **A Condition's fading tag lands on its neighbour.** The redraw has already closed the gap, so the old tag fades on
   top of the next one's name and its Remove button. It reads as a smudge (TMQ13).
8. **The Reset can hit everyone at once.** 13 rows and 13 chips in one press drew without trouble, and nothing was left
   on the page after.
9. **The colours hold in both themes**, looked at in both. In the light theme `--green` is `--frame`, so a heal's ring
   is a quiet navy; the floating *+2* carries it.

**Carried over** (TM1's build and review):
- Check each formula against *Done when*, every row state included.
- The bar's height isn't fixed (165px on a portrait tablet in an ambush). Every jump to a row goes through `scrollRow`.
- In the light theme `--green` and `--cyan` are both `--frame`, and the contrast guard skips shapes with no text.
- A field that was typed in is saved at once and drawn later (`typed`, `afterPress`).

---

## 1. Goal and Done when

**Goal.** Nobody in a fight is hurt, healed or changed without the GM seeing it happen.

**Done when**, in a fight that isn't over:
- After a **Hit**, **Hurt** or **Heal**, the row's HP counts to its new number, the amount floats off it, and the
  segments that changed fill (or clear) one by one.
- A higher Pain Level flashes. A Condition that lands prints in. Armor that becomes Compromised or Scrap stamps the
  word. A Death Mark stamps its count. *Down* stamps, as today.
- On the strip, the person's chip flashes magenta for harm and green for healing, and its bar moves to the new level.
  If they were off the strip's edge, the strip slides to them, shows it, and goes back.
- Someone with a Condition has a mark on their chip.
- Damage from **Finish the round** plays on every row and chip it touched, together, in under a second.
- After the GM's own Hit, Hurt or Heal, the row's HP line is on screen, clear of the bar and the undo toast.
- Undo, typing, a tab switch, opening the page and reduced motion play nothing, and every number, word and mark is
  right without the beat.
- A second press during a beat ends the first at once, with the right numbers.

## 2. Tier, versions, numbers

- **Tier:** *Rule or shape*.
- **App:** minor, 0.108.0 → **0.109.0**, or the next minor if another lands first.
- **Game data, character, table and pack schemas, ruleset:** none. Nothing is saved (constraint 7).
- **Decision:** one, **N**. **Flags:** none.

## 3. The decision, drafted

```
N. **A hit, a heal or a new Condition plays once on the row and on the person's chip, and the strip goes to them and comes back.**
     *2026-12-NN · Ken + Claude · Touches: tableBeatsFrom, playTableBeats, rowHits, stripTrip, stripRead, placeStrip, stripSlide, encHealthHtml, encSegsHtml, encCondHtml, encArmorHtml, seatArmorText, enc-hp, enc-segs, enc-cond, enc-chip, enc-chip-cond, Hit, Hurt, Heal, Death Marks, Finish the round, scrollRow, typed fields, Down, BEAT_TABLE_MS, Decisions 269, 316, 318, 368, TM2*
     - **Decided:** When a press changes a row's damage, its HP counts, the amount floats off it and its segments move; a higher Pain Level, a new Condition, broken armor and a Death Mark each get a beat. The chip flashes, magenta for harm and green for healing. If one person was hit off the strip's edge, the strip slides to them, holds, and returns. A chip keeps a mark while its person has a Condition. The Reset's damage plays on everyone at once and the strip doesn't travel. After the GM's own Hit, Hurt or Heal the page moves only as far as the row's HP line needs. A typed field plays nothing, Down included.
     - **Why:** A hit changed four things on a row and moved none of them, and the row was often under the bar (Ken, GM Motion Lab, 2026-12-21).
     - **Rejected:**
       - The page left where it was: on a phone most hits played under the bar.
       - A tag that fades when a Condition goes: the next tag has already taken its place.
       - A trip to each person the Reset hurts: seconds of sliding while the round is starting.
       - The beat keyed on HP left: typing a new total would look like a hit.
     - **Replaces:** 368 in part (the strip may leave the actor for a hit, and a chip carries a Condition mark). Extends 318.
     - **Revisit if:** the strip's trip hides who is acting when a GM needs it, or groups are often hit at once.
     - **Built:** app 0.109.0, PR (this one), log entry 2026-12-NN.
```

TMQ11–TMQ13 were answered as drafted, so the text stands. Search §4's Touches again before pasting.

## 4. Questions for Ken

**Answered 2026-12-22, each at its default:** TMQ11 "Yes, just enough", TMQ12 "Stay while they have one", TMQ13 "Leave it
out".

| # | Question | Default |
|---|---|---|
| **TMQ11** | The plan said the page doesn't scroll for a hit. On a phone, 4 of 6 rows then have their HP hidden under the bar after Apply. May the page move after the GM's own Hit, Hurt or Heal? | **Yes, only as far as that row's HP needs,** and not at all when it's already in view. Never for the Reset |
| **TMQ12** | The plan has a mark pop on the chip when a Condition lands. Does it stay? | **Yes, while they have any Condition.** One small mark, no count; the row has the names |
| **TMQ13** | The plan has a Condition's tag fade when it goes. Tried on the page, it fades on top of the next tag and its Remove button. Keep it? | **Leave it out.** The tag goes at once, as today; the GM has just pressed Remove, so they know |

## 5. The assumption sweep

| What | True today | Where | After |
|---|---|---|---|
| What counts as a beat | Turn, round, clocks, out, down; `null` when none | `tableBeatsFrom`, gm.js:109 | Also `hits`, and it counts toward "not null" |
| The table "before" | `tableBase.copy`, without seats' copies | gm.js:109–143 | `rowHits` lends it `t.copies`, as `downRows` does. A newer sheet arriving is then no hit |
| Which fights | Turn, round and *Down* in a running one | the same | `hits` in any fight that isn't ended: planned, one at a time, or waves |
| A typed field | `typingNow()` is false on `change`, so `tableBeatsFrom` runs and *Down* stamps | `tableChange`, gm.js:197; `data-ehp`, `data-elevels` | With `typed`, `tableBeat` is set to `null`, and the undo record is unchanged |
| The run's length | 550ms, always | `BEAT_TABLE_MS` | 550 with no hits, 950 with hits, 1,840 with a trip |
| The HP words | `HP 5 / 12` in one text run | `encHealthHtml`; `smoke-table-play` 2271–2297, `-rolls` 93, `-seat-fight` 73–86 | The same `textContent`; the number that counts gets a span |
| A row with no total | "6 taken", no HP, no bar | `encHealthHtml` | The same words; there the taken number gets the span and counts |
| The float | A child of what it floats off, so it's in its `textContent` | `playBeats`, shared.js | The same, `aria-hidden`, gone by the run's end. Tests read numbers before or after |
| Armor's words | "Scrap" and "Compromised: RES is gone" inside a text run | `encArmorHtml`; `seatArmorText`, shared with the Hit panel (gm.js:4163); `-play` 328–421, `-seat-fight` 139–146 | The same text; the word gets a span to stamp. The panel's copy never stamps |
| Conditions | A list with no ids, new ones last | `participantAddCondition`, `applyEncounterHit` | Matched as `id` + `location`, counting repeats |
| Chip's accessible name | Label, HP, word, "acted" | `encStripHtml` | Adds "1 Condition" or "2 Conditions" after the word |
| A redraw's scroll | Kept if same turn, unless the actor was in view and now isn't | `placeStrip`, `stripRead` | A trip's return place wins (§9) |
| A turned phone | Brings the actor back if they were in view | `stripResized` | Uses the trip's own memory of that, and ends the trip |
| `scrollRow` | `toActive` and a chip's tap | gm.js:4694 | Also the nudge, from the Hit and Hurt/Heal handlers |
| Contrast guard | Fails a token fill it doesn't know | `build.test` 231 | `.enc-chip-cond` is named textless, with its own check (§11) |
| Reduced motion | Every animation is listed | `build.test` W43; shadows.css, ~604 | Every new class joins the list |
| Print | The bar is hidden | print.css:251 | Unchanged; no beat adds anything to the saved HTML |

**Text that points at what moves:** none found in help, guides or voice. Re-grep `src/data/` and `DESIGN.md` before the
PR.

## 6. Read first

- `CLAUDE.md` constraints 1–5 and 7. `DESIGN.md`, *Readouts* and line 365.
- SCHEMA §4: 191, 192, 257, 269, 316, 318, 368.
- `gm.js`: 86–225, 3982–4025, 4155–4170, 4538–4746, 4861–4900, 5004–5015. `shared.js`: 437–455, 539–670. `sheet.js`:
  389. `shadows.css`: 482–530, 575–620.
- `tests/smoke-table-beats.test.mjs` and `smoke-table-strip.test.mjs` for their helpers.

## 7. Out of scope

- Waves' side cards and a hit on a closed side (TM3). A wave fight's **rows** do get their beats here.
- The Reset's lines, a new round's chips brightening, the fight's end (TM4).
- What a hit does, the Hit panel, the Condition panel, the rows' buttons, the engine.
- A Condition's change of rounds or note.

## 8. The shapes

No engine, data or saved change. Module state, never `S`. In `gm.js`:

- **`rowHits(before, t)`** → one entry per row that changed: `{ enc, row, kind, n, count, bar, cells, pain, added,
  marked, armor }`. It never throws: a row it can't compare is left out.
  - `kind`: from `health.taken` and `health.gone`. Either up is `"hurt"`; otherwise taken down is `"heal"`; else `null`.
  - `n`: the change in HP left, counting past zero; with no total, the change in taken. The float shows it, signed as
    HP: *−7*, *+3*.
  - `count`: `{ from, to }`, of HP left (0 when it was Down), or of taken with no total. `null` when the row is now
    Down: the word stamps instead.
  - `bar`: `{ from, to }`, 0 to 1. `null` with no total or when the chip shows a word.
  - `cells`: the segments whose fill changed, `{ i, from, to }`, from `hlCellsOf`. Last first for a heal. `null` if the
    number of levels changed.
  - `pain`: the level went up. `added`: the indexes of new Conditions. `marked`: those whose marks went up. `armor`:
    `compromised` or `scrapped` became true.
- **`playHit(hit, …)`**, called in `playTableBeats`' frame, once per entry.
- **`let stripTrip=null`**: `{ enc, turn, row, back, shown, there }`. `back` is the `scrollLeft` to return to. `shown`
  is whether the actor was in view before the trip.
- **`showNums(id)`**: `scrollRow(row, "nearest")`, clear of the toast as `toActive` does. Then, if the top of
  `.enc-health` is still above the bar's foot, `scrollRow(health, "start")`.

## 9. The UI

**On the row**

| When | What plays | Length |
|---|---|---|
| Damage changed | The number counts; *−7* or *+3* floats off its right | .3s; the kit's float, gone by .95s |
| Segments changed | Each fills (harm) or clears (healing) from its old level | .18s each, 60ms apart, all done by .95s |
| Pain went up | The Pain tag flashes | .8s |
| A Condition landed | Its tag prints in | .28s |
| A Death Mark was added | "2/3" stamps | .32s |
| Armor broke | *Scrap* or *Compromised* stamps | .32s |
| Went Down | *Down* stamps, as today; the amount still floats | as today |

- This app's segments **fill** as damage is taken; the plan's "empty" means the same thing. With more segments than fit
  at 60ms apart, shorten the gap.
- The float must not cover a word. At `left:calc(100% + 4px)` of `.enc-hp` it sits on the "·"; raise it a little.
- The right value is in the HTML first. The count writes the old number inside the frame, and the run's end writes the
  new one.

**On the strip**
- The chip flashes .7s magenta or .35s green, and its bar moves in .3s. The flash is an **inset** ring: the strip clips
  anything outside a chip. Use `--magenta-text` and `--green`.
- **The Condition mark:** a 6px diamond in `--text`, about 2px from the chip's top right corner, `aria-hidden`, on full
  and folded chips and at the Reset. It pops in .3s when a Condition lands. It must not touch the initials: at 4px it
  touched *RCA* in a 44px chip.

**The trip.** Only when **one** row in this fight was hurt or healed, the turn didn't move, and their chip isn't wholly
in view. The strip slides there (.28s), the chip's beats start when it arrives, and at 1.5s it slides back to `back`.

| What happens during it | How it ends |
|---|---|
| Nothing | Back where it was, the actor in view if they were |
| Another hit, anywhere | The first ends with its numbers right. The strip goes from where it is to the new person if they're off it, and returns to the **first** `back` |
| Next, Pick, Act now | The marker and strip slide to the new actor, as TM1 does. No return |
| A plain redraw, Undo, a typed field's late draw | At `back`, at once. No beat |
| A finger or the wheel on the strip | It stays where the GM leaves it |
| The phone is turned | The actor's place if they were in view before, else `back` |
| The hit came during a turn's slide | `back` is the actor's place |
| The GM had scrolled the strip away first | `back` is where they left it |

**Typed fields.** A typed field never plays. Drawn before the hit: nothing special. Drawn during a beat: the beat stops
and the numbers are right. When the press on Apply is what left the field, the press's own draw covers both, and the
hit plays.

**Finish the round.** Every hurt or healed row and chip plays at once, with no trip and no nudge, beside the marker's
sweep. Conditions that run out just go.

**Where focus and the page go**

| Press | Focus | The page |
|---|---|---|
| Apply a hit | The row's Hit, as today | `showNums`, after focus |
| Hurt or Heal, by button or Enter | Its button, as today | `showNums`, after focus |
| Add or remove a Condition, a Death Mark | As today | Doesn't move |
| Finish the round | Next, as today | As today |

**New words, for a voice check:** "1 Condition", "2 Conditions" (heard, not seen).

## 10. Worked examples, as named tests

In a new `tests/smoke-table-hits.test.mjs`. Each fails on `main`.

1. **"TM2: a hit plays on the row and the chip"**: Reclaim drone, 12 HP, takes 7. The float says −7, the changed
   segments and the chip have their classes, and after the run the row reads HP 5 / 12 with no float and no beat class.
2. **"TM2: a heal plays in green, and never on the turn"**.
3. **"TM2: a row with no total counts what it has taken"**, with no bar and no HP.
4. **"TM2: going Down stamps the word and doesn't count"**, and healing from Down counts from 0.
5. **"TM2: Pain, a Condition, a Death Mark and broken armor each play once"**, the armor on an NPC and on a claimed
   seat. A second copy of a Condition on another limb is new; one that was there isn't.
6. **"TM2: changing a total isn't a hit"**: Quick stats, a typed HP, a newer sheet in the seat.
7. **"TM2: a typed HP that puts someone Down stamps nothing"**.
8. **"TM2: a second hit ends the first with the right numbers"**, with no frame drawn between, and after one.
9. **"TM2: the strip goes to who was hit and comes back"**, and one test for each other line of §9's trip table, on
   faked sizes as `smoke-table-strip` does.
10. **"TM2: Finish the round plays on everyone it hurt and doesn't travel"**.
11. **"TM2: a chip carries a mark while its person has a Condition, and says how many"**, folded and at the Reset too.
12. **"TM2: undo, a redraw, opening the page and reduced motion play nothing"**.
13. **"TM2: the row's sentences are the same text"**: `.enc-health`, `.enc-armor` and `.enc-conds`, before and after a
    run.
14. **"TM2: a wave's row and a planned fight's row play, with no strip"**.

## 11. Tests beyond the examples

- **Totality:** a row whose cast member is gone, a seat with no copy, a row with junk numbers, more than 30 levels.
- **Contrast**, in both themes, as TM1's bar guard does: the diamond, both rings and both segment fills against the
  ground they sit on, at least 3:1. A chip's ground differs when it's the actor or folded; check each.
- **`phone-check`**, at 375×812, 390×844, 844×390, 768×1024 and 1024×768, on the clinic fight and 13 rows, with the
  undo toast up:
  - After a real Hit on each row, and a Heal by Enter: `.enc-health` is below the bar and above the toast.
  - A hit off the strip: the chip is in view during the hold, and the actor is in view at the end.
  - The mark doesn't overlap a name or initials (WMW, RCA), measured on the letters.
  - Nothing scrolls sideways during a float.
- **Mutation-test,** each caught by a named test: `kind` from HP left; the seats' copies not lent; the run left at 550ms;
  a second hit taking its own `back`; an old run's end clearing the new trip; `typed` still making beats; `showNums`
  without its second step; a trip on the Reset; a new class missing from the reduced-motion list.

## 12. Steps

1. `git submodule update --init private`, then `npm run test:fast` on the fresh branch.
2. Write §10's tests and show them failing.
3. `rowHits`, the spans, `typed`. Then the row's beats. `test:fast` and `test:table` after each.
4. The chip: flash, bar, the mark, its words. The contrast checks.
5. The trip, one line of §9's table at a time.
6. `showNums`, and `phone-check`'s new checks.
7. §11's rest, and the mutations.
8. **The walk**, in `shadows-dev-preview` with Dead Air seeded, at 1024×768 and 375×812, both themes: a hit near and
   far; two quick hits; a hit then Next; a hit then Undo; a heal by Enter; a hit to Down and back; a Condition on and
   off; a typed HP then Apply; Finish the round with something burning; a planned fight and waves; reduced motion.
9. Docs and versions (§14), then `npm run verify` and `npm run phone-check`.

## 13. Stop and ask

- A row's numbers change on a press that doesn't go through `tableChange`.
- The HP line can't clear both the bar and the toast at a size §11 names.
- A test outside §10 changes for a reason other than a version number.
- It needs a saved field, or a new engine field.

**Not stops:** `docs.test` failing until N's INDEX line is in; the contrast and reduced-motion guards wanting their
entries; a beat's timing moved a little so it reads better, if §9's totals hold and the PR says so.

## 14. Close-out

`close-the-session`, *Rule or shape*:
- Decision **N**, its INDEX line under *GM mode*, and the supersession mark on 368 in both files.
- `npm run bump -- 0.109.0`, `CHANGELOG.md`, `npm run changelog`:
  - *A hit in a fight shows: HP counts down, the amount floats off, and their name flashes on the turn strip. If they're
    off the edge, the strip goes to them and comes back.*
  - *A name on the turn strip has a mark while that person has a Condition.*
  - *After a hit or a heal, the page keeps that row's HP in view.*
- `DESIGN.md` line 365 and the strip's part. The plan's TM2 row, STATE's row, INDEX's `TMQ` line, the log, and
  `log/shipped.md`.
- **PR title:** `feat(gm): hits you can see (Decision N, TM2)`. The body adds: *Where the order didn't fit*; the tests
  failing on `main`; each mutation and what caught it; `phone-check`'s output; the walk; the new words.

**Review checklist**
- Redo §5 by grep: every reader of `.enc-hp`, `.enc-health`, `.enc-armor`, `.enc-cond`, the chip's name,
  `BEAT_TABLE_MS`, `stripWas` and `tableBeat`.
- Try each line of the trip table with real presses, on a phone's width.
- Hit, then hit again at once, five times. The numbers, the strip and the actor agree.
- Hit someone, then check the page didn't move if their HP was already in view.
- Read each colour in the light theme, on the actor's chip and a folded one.
- Look for anything left behind: a float, a class, an inline style, a number caught mid-count.
- Hit a claimed seat, an unclaimed PC, a cast member and a stand-in.

## 15. Handing it over

Use the two prompts in `WORK-ORDERS.md` with this path, `docs/plans/archive/gm-motion/TM2-hits-you-can-see.md`. This order's
traps:

- **The old run ends after the new trip exists.** `placeStrip` makes the trip in the redraw; `stopBeats()` runs later
  and calls the old run's `off`. Each run ends only the trip it started.
- **Where the strip is isn't where it goes back to.** During the hold it isn't sliding, so TM1's redraw rule would leave
  it there. Keep `back` apart.
- **The trip's own scroll events overwrite `stripSeen.shown`.** Use the trip's `shown` when the phone is turned.
- **No `element.animate`, and no outer shadow on a chip** (finding 4; the strip clips it).
- **`beatRun` is shared and holds the old page's elements.** Look everything up inside the frame.
- **The float adds to its parent's text.** Don't compare text during a run.
- **`showNums` runs after focus,** since focus can scroll the page itself.
