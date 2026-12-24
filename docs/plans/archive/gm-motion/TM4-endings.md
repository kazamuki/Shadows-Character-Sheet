# Work order TM4: Endings, and the rest of the table

**Plan:** [`../gm-motion.md`](../gm-motion.md) §3, §4 row TM4 and its pre-flight bullets; §6 (TMQ5 and TMQ7, both Default).
**This is the plan's last session: its PR also closes the plan and archives it (§14).**
**Source:** the GM Motion Lab, private to Ken. Everything the build needs is written here.

**Built on:** Decisions 193 (the wrap-up), 270 (Tonight, a clock's words), 271 (Threads), 318 (the table's beats), 368 and 379 (the
strip), 371 (hits).

**Status:** drafted 2026-12-24 by Claude (Opus). **Approved by Ken 2026-12-24** ("Approve, all defaults"), with TMQ18–TMQ21 at their
defaults (§4).
**Branch:** cut from `origin/main`. PR to `main`. Ships on, as GM mode is.
**Cadence:** the three-session loop in [`../../../WORK-ORDERS.md`](../../../WORK-ORDERS.md): **TM4 build** (Sonnet), then a fresh
**TM4 review** (Opus).
**Runs beside:** nothing is open. Anything else that writes `gm.js`, `shadows.css` or `phone-check.mjs` waits, or merges `main` again.

**When sections disagree,** Ken's answers in §4 win, then *Done when* in §1.

**Pre-flight:** 2026-12-24 at `00a59898` (app 0.119.0), read against the code. The Reset's scroll, the acting row's, the fight's end
and the clock line's boxes were built as a throwaway prototype and run in Chromium on Dead Air's clinic fight at 320×640, 375×812,
844×390, 768×1024, 1024×768 and 1300×900, one at a time and in waves. The clock printing, the slides, the counts, the thread's
stamp and the strip's brightening were **not** prototyped.

1. **The Reset usually opens out of sight.** After the last Next its heading was above the bar's foot in 14 of 20 tries, by up to
   520px. Lines printing in there would go unseen. Bringing the heading to 12px under the bar fixed every one (TMQ19).
2. **On a phone on its side the first damage field can then be under the undo toast** (field 273–317, toast from 284). The
   field has the focus, so it wins (§9).
3. **The acting row under the bar at 844×390** is fixed by the rule `showNums` already uses. *Finish the round* hid 78px one at a
   time and 94px in waves, and **Next** hid 125px in waves. All are 0 now, with no change at the other sizes.
4. **The end fits its page.** With seven people the heading and every line show without scrolling at 375×812 and up. At 320×640 and
   844×390 they don't. Undo went back to the running fight with the strip in place.
5. **A clock's boxes fit on its line** at 320px: twelve 12px boxes wrap to two rows, and nothing scrolls sideways.
6. **Eight tests break, all expected** (§13): seven press End and then look for the list, and one is the contrast guard.
7. **A thread can't stamp "before it moves":** holding it back would break the plan's own rule 2 (TMQ20).

**Carried over** (TM1–TM3's builds and reviews):
- A "nothing plays" test waits for the draw and then two animation frames (`frames`, `drawn`), never a fixed 60ms.
- Measure the bar the way `scrollRow` does, and follow the bar itself, not only the rows.
- In the light theme `--green` and `--cyan` are both `--frame`. Color can't carry a difference alone.
- Two animations on one element: the second wins.
- The PR lists which test covers each line of §9's tables.

---

## 1. Goal and Done when

**Goal.** A round and a fight each end where the GM can see it, and a change elsewhere on the table shows where it happened.

**Done when:**
- When the last person in a round has gone, the Reset comes up under the bar, whatever the screen, and its lines print in, in order.
- *Finish the round* stamps the round and, one at a time, brightens the strip's chips in order. The acting row is never left under
  the bar.
- Ending a running fight stays on that fight's page. **Encounter over** stamps at its top, then a line for each person prints in.
  Undo goes back to the running fight. Back goes to the list, and the heading and lines are gone the next time the page is opened.
- A clock's line draws its segments, as its block does, and the new one prints in.
- The Tonight strip's clock flashes when that clock moves up.
- An exposure count ticks, and a step's text prints in when the count rises into it.
- A faction's pressed mark slides to the new choice.
- A thread that's closed stamps its new status where it lands.
- A player's newer file counts their numbers from old to new.
- Undo, typing, a plain redraw, opening a page and reduced motion play nothing, and every word and number is right without the beat.
- The plan is closed and in `docs/plans/archive/`.

## 2. Tier, versions, numbers

- **Tier:** *Rule or shape*.
- **App:** the next minor on `origin/main` when it's built (0.120.0 if nothing else has taken it).
- **Game data, character, table and pack schemas, ruleset:** none. Nothing is saved (constraint 7).
- **Decisions:** one, **N**, the lowest free number on `origin/main` when it's built. **Flags:** none.

## 3. The decision, drafted

```
N. **A round's end comes into view and prints in, a fight ends on its own page with Encounter over, and the rest of the table's small changes play once.**
     *2026-12-NN · Ken + Claude · Touches: Reset, encResetHtml, enc-reset-h, scrollRow, toActive, Next, Delay, Finish the round, End the encounter, data-ew-end, S.encOver, encOverHtml, Encounter over, armor wear, turn strip, enc-item, clockLineHtml, clock-pips, data-cline, Tonight strip, paintTonight, exposure, exposureRowHtml, faction type, stance, attention, form-toggle, threads, data-thstatus, seatImport, seat card, tableBeatsFrom, playTableBeats, phone-check, Decisions 193, 270, 271, 318, 319, 368, 371, 379, TM4*
     - **Decided:** Next or a Delay that ends a round brings the Reset's heading under the bar, and its sections print in. A new round brightens the chips in turn, one at a time only. Ending a running fight stays on its page, read-only now, under **Encounter over** and a line for each person, with the wear die's line if one was set, until the GM leaves the page. A clock's line has segment boxes. A clock rising, an exposure count, a faction's toggles, a closed thread and a newer copy of a character each play once, where they changed.
     - **Why:** the last Next jumped the page and left the Reset's heading out of sight, and the end of a fight dropped the GM on a list (the GM motion plan, §1).
     - **Rejected:**
       - The end's lines as a panel over the list: nothing to go back to, and Undo would land somewhere else (TMQ5).
       - Holding a closed thread in place for its stamp: the GM would wait for it, and rows would shift under a finger.
       - A read-in for a seat's file: 319 turned it down, and this only counts the card's own numbers.
     - **Replaces:** 193 in part (where End lands), 270 in part (a clock's line was words alone). Extends 318.
     - **Revisit if:** GMs want the end's lines kept, or a table's clocks make the lists too busy.
     - **Built:** app 0.NNN.0, PR (this one), log entry 2026-12-NN.
```

If an answer in §4 isn't the default, change the text to match before pasting. Search §4's Touches again first.

## 4. Questions for Ken

**Answered 2026-12-24, each at its default:** "Approve, all defaults". Nothing here is open.

| # | Question | Default |
|---|---|---|
| **TMQ18** | What does the end of a fight say under **Encounter over**, and for how long? | **A line for each person, players included:** "Down" or "18 of 25 HP", then their Conditions, or "No damage recorded". Then the armor wear line, if you picked a difficulty, because today it disappears when you press End. It all stays until you leave the page |
| **TMQ19** | When a round ends, may the page move so the Reset's heading is just under the bar? | **Yes.** Today it's usually out of sight. The first damage field still has the focus and stays in view |
| **TMQ20** | A thread you mark Resolved moves to Closed at once. Where does its stamp play? | **On its status, where the thread lands under Closed.** Holding the thread back for the stamp would make you wait. In the close-out, where it leaves the list, nothing plays |
| **TMQ21** | The plan says a faction's stance and attention slide. Its **Type** is the same control on the same page. Does it slide too? | **Yes,** so the three behave alike |

**Already settled:** ending lands on the fight's own page (TMQ5); all six smaller beats are in (TMQ7).

## 5. The assumption sweep

By grep of `src/`, `tests/`, `tools/` and `DESIGN.md` for `encOpen`, `atReset`, `toActive`, `data-cline`, `clocksNearFull`,
`data-erow`, `data-thstatus`, `importSeat`, and the End presses.

| What | True today | Where | After |
|---|---|---|---|
| The presses that open the Reset | Two: Next, and a Delay by the last person | `next`, gm.js:4962; the delay form, gm.js:5272 | Both use one helper: focus without scrolling, then the heading under the bar |
| Where the Reset opens | Wherever the page was | the same | §9. The Reset drawn for any other reason (a redraw, opening the fight) doesn't scroll |
| A turn's beat | Only when `turn` is a string | `tableBeatsFrom`, gm.js:~150 | A new `reset`: running before and after, `turn` was a string and is now `null` |
| The acting row after a jump | "nearest", never corrected under the bar | `toActive`, gm.js:4945 | If its top is still under the bar, up to it, as `showNums` does |
| What End does to the page | `S.encOpen=null`, focus on the new encounter's button | `data-ew-end`, gm.js:5039 | The page stays. A **planned** fight's End still goes to the list |
| An ended page's bar | "Ended · 3 rounds", no strip | `encPageHtml` | The same |
| How they ended | Read by `encounterWrapUp`, running fights only, without the players | engine.js:13843 | The end's lines read `encounterView`, which works on an ended fight and has everyone |
| The wear die's line | Only in the wrap-up | `encWearHtml`, gm.js:~4535 | Its text is taken before End is written (TMQ18) |
| Undo after End | Restores the table, then redraws | `undoTableEntry` | The fight is running again, so the end's state is dropped by the draw (§8) |
| A round's chips | They open and the marker sweeps, .42s | `playTableBeats` | They brighten too. In waves the first side opens, as today, and nothing brightens |
| Start | Stamps the round, nothing on the strip | the same | The same. `stripWas` is empty, which is the test |
| A clock's line | "4 of 6" or "Full" | `clockLineHtml`, gm.js:2499; `paint` in `bindClockLines` | Boxes too, kept right by `paint`. Every use gets them: cards, a faction's read page, Close to full, a member's page, ended encounters |
| A clock going down | No beat | `tableBeatsFrom` | None |
| The same clock drawn twice | Every copy is found by id | `querySelectorAll` | The same |
| Tonight's clock | The first of `clocksNearFull`, no id on it, rebuilt just before the beats | `tonightItems`, gm.js:~822 | Carries its clock's id, so a beat finds it only when it's the clock that moved. A full clock has left the strip: nothing plays |
| An exposure row's key | `data-erow`, by index, **the same attribute as a fight's row** | gm.js:2110 | Looked up inside `[data-erows]`, on that place's page only |
| An exposure step | Repainted after `tableChange` | `paintRow`, gm.js:~2175 | The beat runs in the first frame, after it. The step comes from `Engine.placeSite`, `null` with no pack |
| A faction's toggles | Repainted in place, no draw; a second press clears | `toggles`, gm.js:~2727 | The slide is started there, from the old button's place to the new one's |
| A closed thread | Redrawn under Closed, still in Edit, focus on its title | gm.js:~3204 | The same, and its status field stamps |
| A seat's numbers | In one joined, escaped string | `seatRestHtml`, gm.js:~5345 | Each number in a span. The text is unchanged |
| A seat's old copy | Not in the table's "before" | `tableCopy` | Read by `Engine.seatView` before `importSeat` |
| The importer's redraw | `renderTable()`, which plays nothing | `seatImport`, gm.js:5499 | Its counts are started after that, by its own call |
| Reduced motion, contrast | Every animation and textless fill is listed | `build.test` W43 and :231 | The new ones join |
| Print | Rows print | print.css:251 | The end's heading and lines, and the line's boxes, don't |

**Text that points at what moves:** `DESIGN.md` line 380 (the table's beats), and whatever it says of a clock's line. The planned
fight's "It's kept, read-only, under Past encounters." is still true. Grep the guides and Help for *Past encounters* and *End the
encounter*.

## 6. Read first

- `CLAUDE.md`: *Hard constraints* 1–5 and 7, *What to run, and when*. `DESIGN.md` around lines 302 and 380.
- SCHEMA §4: 193, 270, 271, 318, 319, 368, 371, 379.
- `gm.js`: 84–345 (the beats), 795–847 (Tonight), 2100–2215 (exposure), 2499–2535 (clock lines), 2720–2735 (toggles), 3523–3553
  (the close-out's end, the model for this one), 4446–4545 (Reset, wrap-up), 4872–5060 (the page, its jumps, End), 5310–5400 and
  5495–5530 (seats).
- `shared.js`: `playBeats`, `stopBeats`, `calm`, `announce`. `shadows.css`: 530–715, 2465–2490.
- `tests/smoke-table-hits.test.mjs` and `-waves` for `frames`, `drawn`, `laidOut`. `tools/phone-check.mjs`: `tableBeatFloors`, `stripTurns`.

## 7. Out of scope

- The engine: the Reset's sums, what End writes, clocks, seats.
- What the wrap-up asks. The close-out's end page.
- Site levels, a seat's status, and every other toggle.
- Cast, Threats, Reference, Notes, Find, tab changes. Sound. A setting (the plan, §5).
- An older copy chosen on purpose, a first seating, and a read-in for a seat's file (319).

## 8. The shapes

No engine, data or saved change. In `gm.js`:

- **`S.encOver`**: `{ enc, wear }`, or `null`. View state, never saved. `wear` is the armor wear line's text or `""`. Set by
  `data-ew-end` once End is written. **`renderTable` drops it, in one place,** when the page about to be drawn isn't that fight's
  or the fight isn't ended. That covers Back, a tab, Undo and Delete without a line in each.
- **`encOverHtml(v, over)`**: a section between the title row and the turns: an `h2` with `tabindex="-1"`, and a list. It
  reads only the view, and never throws on a row with no health.
- **`tableBeatsFrom`** gains `reset` (the fight), `end` (the fight, running before and ended after), and `exposure` (the place, row,
  old and new count, and whether it rose into a new step that has text). Exposure compares only when both lists have the same names
  in the same order, so typing a name or adding a row is never a beat. Each reader sits in its own `try`, as the others do.
- **`toReset()`** in `bindEncounters`, for both presses in §5.
- **`clockPipsHtml(c)`** for the line's boxes, `aria-hidden`, since the words already say it.

## 9. The UI

**What plays**

| When | What | Length |
|---|---|---|
| Next or a Delay ends the round | The Reset's heading stamps. Its sections, then *Nothing on*, then its button, print in, in page order | .3s; 90ms apart, or less so that all are done by .85s |
| A round starts, one at a time | The round stamps and the marker sweeps, as today. Each chip goes from .35 to full, in strip order | .22s; 45ms apart, or less so that all are done by .5s |
| A round starts, in waves | As TM3 has it | — |
| A running fight ends | **Encounter over** prints and stamps, then its lines print in | .38s; from .42s, 70ms apart, eight at most and the rest with the eighth |
| A clock goes up | On its line, each new box prints in and the count stamps. Full stamps, as today | .25s, 60ms apart; .3s |
| That clock is on the Tonight strip | Its item is ringed in gold, and its number stamps | .7s; .3s |
| An exposure count changes | The number ticks, from below on + and from above on − | .18s |
| It rises into a step that has text | The text prints in, and flashes magenta once | .35s; .7s |
| A faction's Type, Stance or Attention changes from one choice to another | The pressed mark slides from the old button to the new, across lines too | .3s |
| A thread is marked Resolved or Dropped, in Threads | Its status field stamps where it lands | .3s |
| A newer file replaces a player's copy | HP, SAN, Luck, Çredits and IP to spend count from old to new, on the card, or on the seat's own page | .3s |

The run is as long as its longest beat, and `run.off` leaves no class, style or old number behind. A second press ends the first
cleanly, with the right values.

**What plays nothing:** a clock going down; an exposure row added, removed or renamed; a step reached by going down; a first choice or
a cleared one (there's nothing to slide from); a thread reopened, or closed in the close-out; a number missing on either side, or
HP past zero on either side; the same file again; an older copy; a first seating; a planned fight's End; and rule 3's list.

**Where things land**

| Press | Focus | The page |
|---|---|---|
| The last Next, or a Delay that ends the round | The first damage field, else *Finish the round* | The Reset's heading 12px under the bar. If the field is then hidden by the toast or the screen's edge, on until it clears |
| Finish the round, or a Next | Next, as today | The acting row clear of the toast. If its top is under the bar, up to it |
| End the encounter, in the wrap-up | **Encounter over** | The page's top. If the lines don't all fit on the screen, the heading goes to just under the bar |
| Undo after it | As a page undo does today | The running fight, no beat, the strip on its actor |
| Back from the ended fight | That fight in the list, or where the bar says it goes | As today |
| Many files at once | As today | Every card counts together, once, after the last file |

**The end's lines.** Name, then one of these, then the Conditions, joined by " · ":

| The row | It says |
|---|---|
| Down | Down |
| Has a Health total | 18 of 25 HP |
| No total, some damage | 7 HP taken |
| None of these, and no Condition | No damage recorded |

For someone who is out of the fight, "Out" comes first. With a wear line, it comes last, worded as the wrap-up had it. A
fight with nobody in it has the heading alone.

**A clock's boxes:** 12px, 3px apart, under the words, wrapping. On is a filled box and off an empty frame, so shape carries it.

**New words, for a voice check:** "Encounter over", "7 HP taken", "No damage recorded", and "Out" on an end line.

## 10. Worked examples, as named tests

In a new `tests/smoke-table-endings.test.mjs`. Each fails on `main` but 13, which holds what mustn't change.

1. **"TM4: the last Next opens the Reset under the bar and prints it in"**, and the same for a Delay by the last person. On faked sizes.
2. **"TM4: a damage field the toast would hide is brought clear of it"**.
3. **"TM4: a new round brightens the chips in order"**, one at a time; in waves and at Start, none do. Then with 20 people, all done by .5s.
4. **"TM4: the acting row is never left under the bar"**: Finish the round, and Next, with a row that starts under it.
5. **"TM4: ending a fight stays on its page"**: the heading, one line per person for each row of the words table, the wear line, focus,
   the read-only rows below. The same words are there under reduced motion.
6. **"TM4: Encounter over goes when the GM leaves"**: by Back, a tab, and Find; opened again it's a plain ended page. A redraw on the page keeps it and plays nothing.
7. **"TM4: Undo after End"**: the fight runs, no heading, no beat, the cast as it was. Then End again plays.
8. **"TM4: a planned fight's End still goes to the list"**.
9. **"TM4: a clock's line draws its boxes"**: the right number on after +, − and a full clock; the beat on + only; both copies of a clock drawn twice; none can be pressed on an ended encounter.
10. **"TM4: Tonight's clock flashes only for its own clock"**: that one, another one, and one that fills and leaves.
11. **"TM4: exposure ticks, and a step prints when it's reached going up"**: up, down, into a step with no text, no pack slotted, a rename, a new row. A fight's row with the same index is untouched.
12. **"TM4: a faction's mark slides"** for Type, Stance and Attention; first choice and cleared, nothing. **"TM4: a closed thread stamps where it lands"**, and the close-out plays nothing. **"TM4: a newer file counts"** on the card and on the seat's page: two files at once, an older one, the same one, a missing number, past zero.
13. **"TM4: undo, typing, a redraw, opening and reduced motion play nothing"**, for each row of *What plays*; and the seat card's text is what it was.

## 11. Tests beyond the examples

- **Totality:** the end's lines with a removed cast member, a claimed seat with no copy, a name of markup; a clock of 2 and of 12.
- **Contrast,** both themes: the line's boxes at 3:1, the gold ring on the strip. `.clock-pips i.on` joins `build.test`'s textless list.
- **Focus:** each row of *Where things land*, by name.
- **`phone-check`: a new pass, `endings`**, at 375×812, 844×390, 768×1024 and 1300×900, one at a time and in waves, with and without a
  damage field:
  - After the last Next the Reset's heading, or the focused field, is between the bar and the toast.
  - After *Finish the round*, and after every Next in a round, the acting row's top is at or under the bar's foot. **0px hidden.**
  - The bar's own top and height are the same as before the round ended.
  - After End, the heading is on screen. At 375×812 every line is, with the clinic's seven.
  - A clock line at 320px with 12 segments and a long name: no sideways scroll, − and + at 44px.
- **Mutation-test,** each caught by a named test: `toReset` left out of the Delay; the field rule removed; `toActive`'s correction
  removed; `S.encOver` never dropped; chips brightening in waves; exposure looked up without `[data-erows]`; Tonight's item flashing for any clock; the old copy read after the import; a new class missing from the reduced-motion list.

## 12. Steps

1. `git submodule update --init private`. `npm run test:fast` on the fresh branch.
2. §10's tests, failing.
3. `toReset` and `toActive`, still, with their floors in `phone-check`. Then the Reset's printing and the chips.
4. The end: the page, its words, focus, Undo, then its beat. Update the seven tests in §13.
5. The clock's boxes, their beat, then Tonight.
6. Exposure, the toggles, the thread, the seat's numbers, one at a time.
7. §11's rest, and the mutations.
8. **The walk**, in `shadows-dev-preview` with Dead Air seeded, at 1024×768, 375×812 and 844×390, both themes: a round to its end with
   something burning, one at a time and in waves; Finish, then Next fast; End with a difficulty picked, Undo, End again, Back; a clock's + on a card and in Close to full with a session open; an exposure count up through a step and down; each faction toggle; a thread resolved; a newer file for a seat; reduced motion.
9. Docs and versions (§14), the plan's close included. Then what `CLAUDE.md`, *What to run, and when* asks for before a push: the
   table area run, the files this PR changes, `phone-check` once. CI runs the full suite.

## 13. Stop and ask

- It needs an engine change or a saved field.
- The bar's height moves when a round ends.
- A test outside this list changes for a reason other than a version number.

**Not stops:** `docs.test` failing until N's INDEX line is in, or on links while the plan moves. The contrast and reduced-motion guards wanting
their entries. A beat's timing moved a little so it reads better, if the PR says so. And these seven, which press End and then look for the list. Take out their step back into the fight, or
press Back first, and keep what they check:
- `smoke-table-play`: "Decisions 188–189: plan an encounter…", "Decision 193: Keep one, rename it…", "241: renaming the fight…"
- `smoke-table-encplan`: "252: an encounter's clocks…", "U1: the plan's long labels…", "Q12 (PT31): Delete is in the title row…"
- `smoke-table-strip`: "TM1: planned, wrapping up and ended have no strip"

## 14. Close-out

`close-the-session`, *Rule or shape*:
- Decision **N**, its INDEX line under *GM mode*, and the supersession marks on 193 and 270 in both files.
- `npm run bump`, `CHANGELOG.md`, `npm run changelog`. Under **GM Mode**:
  - **New:** *Ending a fight stays on its page and shows how everyone came out of it, with the armor wear roll to call for.*
  - **Improved:** *A clock shows its segments everywhere it's listed.*
  - **Look and feel:** *The end of a round, a clock, an exposure count, a faction's stance, a closed thread and a player's newer file each show what just changed.*
  - **Fixed:** *The end-of-round list opens in view, and on a phone on its side the person acting no longer hides under the bar.*
- `DESIGN.md` line 380, and a clock's line.
- **Close the plan.** `git mv` `plans/archive/gm-motion.md` and `plans/archive/gm-motion/` into `plans/archive/`. Its status becomes **closed**, with the
  four sessions and their decisions. Fix each link that moves, in the plan and in all four orders, and every mention found by
  `grep -rn "gm-motion"` across the repo. STATE's row, INDEX §1's plans row and the `TMQ` line follow the wizard motion plan's, closed 2026-12-23. The log says so.
- The log, and a row in `log/shipped.md`.
- **PR title:** `feat(gm): a round and a fight end where you can see it (Decision N, TM4)`. The body adds: *Where the order didn't
  fit*; the tests failing on `main`; **which test covers each line of §9's tables**; each mutation and what caught it; `endings`' output; the walk; the new words.

**Review checklist**
- Redo §5 by grep: every way a Reset opens, every press that leaves an encounter's page, every reader of `data-erow` and `data-cline`.
- End, Undo, End, Back, open again, on a phone and a desktop, with real presses.
- A round's end at 844×390, both modes, with and without a damage field: the heading or the field, the bar, then the acting row.
- Finish the round, then Next before its beat ends. End, then Undo before its beat ends. Look for anything left behind.
- The same clock on two cards and on the Tonight strip at once.
- Replace a seat's file from the card and from its page, and compare each number with the file.
- Read the end's lines and a clock's boxes in the light theme and in grayscale.
- Every link to and from the archived plan.

## 15. Handing it over

Use the two prompts in `WORK-ORDERS.md` with this path, `docs/plans/archive/gm-motion/TM4-endings.md`. The file is in `archive/` once the
builder has closed the plan, so the reviewer's prompt needs the new path. This order's traps:

- **`data-erow` means two things:** a fight's row and an exposure row. Only the second sits in `[data-erows]`.
- **The brightening goes on the `<li>`.** A hit's flash is on the chip inside it, and *Finish the round* plays both.
- **`scrollRow` measures the bar only when it `has-strip`.** An ended fight's bar doesn't, so the end's heading needs the bar measured.
- **Focus scrolls.** Focus with `preventScroll` first, then place the heading.
- **Tonight is rebuilt just before the beats run,** so look its item up in the first frame.
- **The toggles repaint in place.** Read the old button's position before the repaint. The group wraps on a phone, so the slide has two directions, and it clips what's outside it. The label has to stay readable through the slide.
- **Several files can be waiting on a question.** Read each copy before its own import, and keep the first one read for a TAG.
- **The toast is there after nearly every press here.** Measure with it showing.
