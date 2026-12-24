# Work order TM1: The strip

**Plan:** [`../gm-motion.md`](../gm-motion.md) §2, §4 row TM1 and its pre-flight bullets; §6 (TMQ1–TMQ7, all Default).
**Source:** the [GM Motion Lab](https://claude.ai/artifact/VZqvgAbnRRXVrpijHCm48Y), which Ken tried ("this looks great
and feels nice"). The lab is private to Ken, so everything the build needs is written here.

**Built on:** Decisions 258 (the bar), 269 (the encounter row, labels A and B), 270 (jumps, never actions), 299 (Finish
the round in Next's place), 316 (`calm`, `beatRun`, the frame trap), 318 (`tableBeatsFrom`, `playTableBeats`), 253
(openings, Delay), 189 (who acts next).

**Status:** drafted 2026-12-21 by Claude (Opus). **Approved by Ken 2026-12-21** ("Approve, open PR"),
with TMQ8–TMQ10 (§4) left at their defaults.
**Branch:** cut from `origin/main`. PR to `main`. Ships on, as GM mode is.
**Cadence:** the three-session loop in [`../../../WORK-ORDERS.md`](../../../WORK-ORDERS.md): **TM1 build** (Sonnet), then a
fresh **TM1 review** (Opus).
**Beside other work:** encounter mode's EN3 may be open. It writes the player's sheet; this writes `gm.js`. Both touch
`shadows.css`, `phone-check.mjs` and the docs, so whichever merges second merges `main` and re-runs `npm run verify`.

**Pre-flight:** at `4e19424` (app 0.107.2), read against the code and prototyped in Chromium on the real page: the Dead
Air clinic fight (7 rows) and a 13-row ambush.

1. **The bar holds the budget only with a short Back.** Header plus bar and strip, one line of buttons:

   | Screen | Today | Strip, Next | Strip, Finish the round |
   |---|---|---|---|
   | 375×812 | 207px, 25.5% | 213px, 26.2% | 213px, 26.2% |
   | 390×844 | 207px, 24.5% | 213px, 25.2% | 213px, 25.2% |
   | 1024×768 | 144px, 18.8% | 202px, 26.3% | 202px, 26.3% |
   | 844×390 (header lets go) | bar 61px | bar 119px | bar 119px |

   With "Back to encounters" kept whole, **Finish the round** wraps and the total is 261px, 32%. The phone's budget is
   27%, so there are 6px to spare at 375×812.
2. **`phone-check` has never measured a running fight's bar.** Its encounter screens are all planned ones. The budget
   check has to gain a running fight and a Reset, or this order's main claim is unguarded.
3. **In round 1 the bar also says "Ambush by …".** On a phone that has to leave the line with the name (§9).
4. **`[aria-current=step]` belongs to the acting row.** Five tests and phone-check find the actor by it, some as the
   only match, so a chip must not use `step`.
5. **`focus("[data-enc-end]")` takes the first match.** With a second End button for phones, Cancel in the wrap-up would
   focus a hidden one and lose the keyboard's place.
6. **At the Reset there are no rows** (`encResetHtml` replaces them), so a chip has nothing to jump to there.
7. **A waiting row counts as acted** (`delayTurn` runs `nextTurn`), and a row that acted can act again (`setTurn`). So
   "has gone" is *acted, not waiting, and not acting now*, never `v.acted` alone.
8. **A marker drawn inside the acting chip needs no measuring to be right.** It is in the HTML, so rotation, a resize
   and jsdom all show it correctly. Only its slide reads the layout.

**Carried over** (`motion/I3-across-the-table.md` and its review):
- Look elements up inside the frame callback; a pane that never draws must still show the right thing.
- Module state, never `S`: `openTable` and `renderTable` replace it.
- Measure from where a real click leaves the control, the undo toast showing.
- Restore a mutated file in a `trap` or a `finally`.

---

## 1. Goal and Done when

**Goal.** A GM sees the whole fight without scrolling: who acts, who's next, who has gone, and who is hurt.

**Done when**, in a running one-at-a-time fight:
- The bar holds a **turn strip**: a chip for every row, in the order they act, with its name and either a health bar or
  one word (*Down*, *Waiting*, *No turn*, *Out*).
- A row that has gone is folded to its initials. So is a row marked Out. A new round opens them again.
- On every press that moves the turn, the cyan marker slides to the new chip in .26s, or .42s into a new round, and the
  strip slides to keep that chip in view.
- A tap on a chip brings its row under the bar and focuses it. It changes nothing in the table.
- At the Reset the strip shows everyone folded, and its chips aren't buttons.
- At 640px and below the bar is one line (Back, the round, Next or Finish the round) with the strip under it, and **End
  the encounter** is at the foot of the page.
- Header plus bar stays within 27% at 375×812 and 390×844, on **Next** and on **Finish the round**.
- A planned, wrapping-up or ended fight, and a fight in waves, look exactly as they do today.
- Undo, typing, a tab switch, opening the page and reduced motion slide nothing, and show the right chip marked and in
  view.

## 2. Tier, versions, numbers

- **Tier:** *Rule or shape*.
- **App:** minor, 0.107.2 → **0.108.0**, or the next minor if another lands first.
- **Game data, character, table and pack schemas, ruleset:** none. The strip is computed from `encounterView` on every
  draw and nothing is saved (constraint 7).
- **Decision:** one, **N**. **Flags:** none.

## 3. The decision, drafted

```
N. **A running fight shows everyone on a turn strip in its bar, and people who have gone fold up.**
     *2026-12-NN · Ken + Claude · Touches: turn strip, enc-strip, enc-chip, enc-mark, encStripHtml, encPageHtml, enc-bar, enc-status, data-eactor, data-enc-end, data-enc-back, End the encounter, Back, Finish the round, acted, Out, Waiting, playTableBeats, stripSlide, toActive, scroll-margin-top, phone-check, ENC_BAR_MAX_SHARE, Decision 258, Decision 269, Decision 270, Decision 299, Decision 318, TM1*
     - **Decided:** While a one-at-a-time fight runs, its bar holds a strip with a chip per row in the order they act: the name, and a health bar or a word (Down, Waiting, No turn, Out). A row that has gone, or is Out, folds to its initials, at every size of fight. A cyan marker slides to whoever acts and the strip slides to keep them in view. A chip jumps to its row and never acts. At the Reset the strip stays, everyone folded, nothing to press. On a phone the bar is one line, Back, the round, and Next or Finish the round, and End the encounter is at the foot of the page.
     - **Why:** Three of seven rows fit a tablet, so who is next and who is hurt meant scrolling (Ken, after the GM Motion Lab, 2026-12-21).
     - **Rejected:**
       - The strip added to the phone's two-line bar: a third of the screen pinned.
       - A strip that scrolls away on a phone: it is needed most there.
       - The acting person and the next two only: a hit on anyone else goes unseen (Ken, the lab's first version).
       - A setting for folding: the strip should behave the same in every fight.
       - A chip that takes the turn: a mis-tap changes the fight (270).
       - The browser's own smooth scroll: it started about 900ms late in the lab.
     - **Replaces:** Decisions 258 and 269 in part (on a phone a running fight's bar is one line, and End is at the page's foot), and 318 in part (there, the strip's marker shows the turn, not the bar's name).
     - **Revisit if:** fights run past about 15 rows, or a GM ends a fight often enough to miss the button.
     - **Built:** app 0.108.0, PR (this one), log entry 2026-12-NN.
```

Search §4's Touches again for `enc-bar`, `End the encounter`, `toActive` and `scroll-margin-top` before pasting.

## 4. Questions for Ken

| # | Question | Default |
|---|---|---|
| **TMQ8** | Fights in waves get their strip in TM3. What do they show until then? | **What they show today,** two-line bar included. A strip in a plain row would suggest an order inside a side, and there isn't one |
| **TMQ9** | On a tablet or laptop the strip adds 58px to what's pinned (18.8% to 26.3% of a 1024×768 screen), and on a phone on its side the bar is 119px of 390. Pinned there too? | **Yes, everywhere.** It saves far more scrolling than it costs, and one habit is easier than two |
| **TMQ10** | Someone marked Out: folded, or gone from the strip? | **Folded, with "Out".** They may come back, and a chip that vanishes makes you count |

## 5. The assumption sweep

| What | True today | Where | After |
|---|---|---|---|
| The bar's HTML | Back, status, then Start and End, or Next / Finish the round and End | `encPageHtml`, gm.js:4509 | Running, one at a time, not wrapping: `has-strip`, the strip last in the bar. Otherwise unchanged |
| The status's words | "Round 2 · Reclaim drone", plus " · Ambush by …" in round 1 | gm.js:4515; read whole by `smoke-table-play` 2306 and 2312, `-encplan` 198, `-beats` | The same `textContent`. What follows the round is wrapped in one span, visually hidden (not removed) on a phone with a strip |
| Back's words | "Back to encounters", or "Back to <title>" from a line | gm.js:4518; `smoke-table-frame` 105 | The same `textContent`. On a phone with a strip only "Back" shows; a reader still hears it all |
| `[data-enc-end]` | One button, in the bar | bound by the `act` map; focused by `data-ew-cancel` | Two while a strip shows: the bar's, and `.enc-foot`'s. CSS shows exactly one. Cancel focuses the one that is displayed |
| `[data-eactor]`'s stamp | Stamps on each turn | `playTableBeats`, gm.js:162 | The same. On a phone it is hidden and the marker shows the turn |
| phone-check's "Next, the name" | `.enc-status [data-eactor]` is inside the viewport at 1280 and 375 | phone-check 1292 | At 375 it judges the acting chip in its place |
| phone-check's budget | `ENC_BAR_MAX_SHARE` .27, planned fights only | phone-check 58, 449 | The number stays. New screens: the running fight and its Reset |
| A row's `scroll-margin-top` | `--hdr-off` + 72px; +128px on a phone | shadows.css:1937, 2290; `smoke-table-frame` 194 | +128px wherever a strip shows (the bar is 114–119px). The phone rule stays |
| `toActive` | Scrolls the acting row clear of the toast, `block:"nearest"` | gm.js:4569 | Unchanged; it reads the new margin |
| `[aria-current=step]` | The acting row, alone | `encRowHtml`; `smoke-table-play`, `-keys`, `-beats` | Unchanged. The acting chip has `aria-current="true"` |
| Focus after a redraw | `keepPlace` finds a control by its `data-*` | shared.js:376 | A chip has `data-echip="<row id>"`, unique on the page |
| Clicks | The first match in the `act` map wins | gm.js:4794 | `data-echip` joins the map. The strip isn't inside a `[data-eturn]` |
| `N` | Presses `#main [data-enext]` or the bar's Finish | gm.js:548 | Unchanged |
| The bar is not a scroller | `bindTable` leaves it alone; the test wants no `scroll-row` or `data-row` | gm.js:751; `smoke-table-frame` 180 | The bar still isn't. The strip inside it scrolls, and `bindScrollRows` doesn't get it. Update 751's comment |
| Sticky bars know nothing of the strip | Each `top` is `--hdr-off` alone | `build.test` 660 | The strip is inside `.enc-bar`, so it has no `position:sticky` of its own |
| The Tonight strip | Not drawn when the page has an `.enc-bar` | gm.js:655 | Unchanged |
| Print | `.table-print .enc-bar` is hidden | print.css:251 | Covers the strip. `.enc-foot` holds only a `.btn`, hidden by the same rule |
| Duplicate names | `v.label` is A, B by the order added | engine.js:13572 | Chips use `v.label`; initials keep the letter (GA, GB) |

**Text that points at what moves:** no help line, guide or voice doc names End or the bar's place. Re-grep before the
PR, `src/data/` and `DESIGN.md` included. CHANGELOG's old line about End always being on screen is history and stays.

## 6. Read first

- `CLAUDE.md`: constraints 1–5 and 7. `DESIGN.md`: *Readouts*, *At the table*, and the bars (line 288).
- SCHEMA §4: 258, 269, 270, 299, 316, 318.
- `gm.js`: 98–190, 700–751, 4177–4246, 4509–4580, 4629–4660, 4792–4800. `shared.js`: `calm`, `stopBeats`, `playBeats`,
  `keepPlace`, `hpTone`. `shadows.css`: 583–597, 1934–1945, 2283–2291.
- `tests/smoke-table-beats.test.mjs` for `fight()`, `toReset()` and `calmed()`.

## 7. Out of scope

- Anything a hit does on the strip or the row: the flash, the count, the slide to a hit (TM2).
- Condition marks on a chip (TM2, which gives them their beat).
- Waves (TM3). The Reset's lines, a round's chips brightening, the fight's end (TM4).
- Who acts and when, the rows' buttons, the Hit panel, the engine.

## 8. The shapes

No engine, data or saved change. In `gm.js`:

- **`encStripOn(e)`**: true when `e` is running, `by` isn't `"wave"`, and it isn't wrapping up (`encWrapNow`).
- **`chipGone(v)`**: `v.row.out || (v.acted && !v.active && !v.row.delay)`.
- **`chipWord(v)`**: the first that applies: Out → "Out"; `health.down` → "Down"; `row.delay` → "Waiting";
  `v.opening==="ambushed"` → "No turn"; else "".
- **`chipInitials(rows)`**: a Map of row id to initials, worked out in `encounter.rows` order (the order added), so it
  doesn't change as the turn moves. From `v.label`, punctuation dropped: one word gives its first three letters; more
  give the first letter of the first three words, capitals; "?" when nothing is left. A repeat gets a number: MO, MO2.
  Letters are any script's (`\p{L}\p{N}`). The label is the GM's own text, so it goes through `esc`.
- **`encStripHtml(v)`**: the strip.
- **`let stripWas=null`**, module state: `{ enc, turn, left, mark:{left,width}|null }`, read off the old strip in
  `renderTable`'s draw callback just before `main.innerHTML` is written.
- **`stripHome(strip)`**: the `scrollLeft` that shows the acting chip with one folded chip's width before it, clamped to
  what the strip can scroll. With nobody acting, 0.
- **`stripSlide(strip, to, ms)`**: moves `scrollLeft` with `requestAnimationFrame`, ease-out, never
  `behavior:"smooth"`. A newer slide, or the GM's own `pointerdown` or `wheel` on the strip, cancels it. TM2 uses it.

**Missing numbers never throw.** A row with no HP total has no bar and no word, just its name.

## 9. The UI

**The strip** is the last child of `.enc-bar`, on its own line: a list named **Turn order**, one item per row in
`v.rows` order. It scrolls sideways inside itself, with no scrollbar, and never makes the page scroll.

**A chip**
- Full: the name on one line, cut with an ellipsis, and under it the health bar or the word. At least 92px wide, at most
  240px, sharing out spare room. At least 44px tall.
- Folded: initials over the bar or the word, about 44px wide. **No initials or word may be cut**: "WMW" was, at 13px
  bold in 44px, so use a smaller size or a few more pixels, and measure it.
- The bar is `left / total`, green, or the row's hurt colour by the same `hpTone` the row uses. It is decoration
  (`aria-hidden`). *Down* is in the row's Down colour.
- The acting chip holds the marker, a 3px cyan bar along its foot, and `aria-current="true"`.
- **What a reader hears** is the chip's accessible name: the full label, HP ("HP 5 of 20", nothing if unknown), its word
  if any, and "acted" if it has gone. A folded chip's name is just as full, and it shows the full label as a `title`.

**Tap and focus**

| Press | What happens | Where focus goes |
|---|---|---|
| A chip | Its row comes to the top, just under the bar. Nothing is written, no undo, no beat | The row |
| Next, `N` | As today, and the marker and strip slide | Stays on Next |
| Finish the round | As today; everyone unfolds and the marker sweeps to the first chip | Next, as today |
| Pick, Act now, Delay | As today, and the marker slides | As today |
| End, from the foot | The wrap-up, as today | Its heading, as today |
| Cancel in the wrap-up | Back to the fight | The End button that is showing |

At the Reset the items are text, not buttons.

**What the strip does on a redraw.** It is rebuilt each time.
- Same fight, same turn: `scrollLeft` goes back to where it was.
- The turn moved, and a beat will play: `scrollLeft` goes back to where it was, then the beat slides it home.
- Anything else (opened, undone, reduced motion): it is put home at once.

**The beat** joins `playTableBeats`, on `b.turn`, inside its frame:
- The marker plays `beat-slide`, a transform from the old marker's place to its own, off `stripWas.mark` through two
  custom properties. .26s, or .42s when `b.round` came with it.
- After a Reset there is no old marker: it starts from the strip's right end. On Start it doesn't slide.
- The strip slides home over .28s.
- `run.off` lands both: the class off, `scrollLeft` home. So a second Next, or a pane that never drew, ends right.
- `beat-slide` goes in the reduced-motion block beside 318's.

**The bar at 640px and below, with a strip**
- One line: **Back**, **Round N**, then **Next** or **Finish the round**. The strip under it. Buttons stay 44px tall.
- The rest of Back's words, and everything after the round, are hidden the `.vh` way, so readers keep them.
- The bar's End is `display:none`. The foot's shows.

**The foot:** `<p class="enc-foot">` with the second End, the last thing on the page, drawn only with a strip and shown
only at 640px and below.

**New words, for a voice check:** *Turn order* and *acted* (heard, not seen), *Waiting*, *No turn*, *Down*, *Out*. All
but *No turn* and *acted* are already on the row in some form.

## 10. Worked examples, as named tests

In a new `tests/smoke-table-strip.test.mjs`. Each fails on `main`, where there is no strip.

1. **"TM1: a running fight's strip has a chip for every row, in the order they act"**: Dead Air's clinic fight has 7
   chips whose `data-echip` match the `[data-erow]` order.
2. **"TM1: a row that has gone folds to its initials, and a new round opens them"**: Next folds the actor. At the Reset
   nothing is a button. After Finish the round nobody is folded.
3. **"TM1: waiting isn't gone"**: Delay the actor: their chip is full and says Waiting. Act now: it holds the marker.
4. **"TM1: a row that acted and is picked again is the actor, not folded"**.
5. **"TM1: a chip jumps and changes nothing"**: tap one that isn't acting. The table's JSON, its audit length and the
   acting row are the same, and focus is on that row.
6. **"TM1: Down, Out and an ambushed row say so"**, full and folded, in the text and in the accessible name.
7. **"TM1: initials tell duplicates apart"**: Guard ×3 is GA, GB, GC. "Mara Okonkwo" and "Max Ortiz" are MO and MO2. "Dr.
   Imani Achterberg" is DIA. "Wren" is Wre. "Åsa Öberg" is ÅÖ. They're the same before and after Next.
8. **"TM1: planned, wrapping up, ended and waves have no strip"**: and their bar's HTML is what `main` draws.
9. **"TM1: the bar still reads as one sentence"**: `.enc-status` and Back have the text they have today, in an ambush's
   first round too.
10. **"TM1: Cancel in the wrap-up lands on the End that shows"**, with the bar's End hidden by an inline style.
11. **"TM1: the marker slides when the turn moves, and not on undo, a redraw or under reduced motion"**.

## 11. Tests beyond the examples

- **Totality:** a fight of rows with no HP, no name, a removed cast member, and a seat with no copy draws a strip.
- **Hostile:** a name of markup shows as text, in the chip, the `title` and the accessible name.
- **`phone-check`:**
  - New screens, *a running encounter* and *an encounter's Reset*, at every table width: the 27% budget at 375 and 390;
    the bar's buttons on one line at 390 and below; one End showing; no chip's initials or word cut; the page doesn't
    scroll sideways.
  - The same with 13 rows, and in an ambush's first round.
  - In `tableBeatFloors`, after each Next: the acting chip is inside the strip's view, and the acting row is clear of the
    bar and the toast. At 375 the chip stands in for the bar's name.
  - A chip's tap leaves its row's top below the bar, by at most 24px.
- **Mutation-test,** each to be caught by a named test: `chipGone` as plain `v.acted`; `aria-current="step"` on a chip;
  the chip's tap calling `setTurn`; Back's words kept on a phone; `run.off` not landing the scroll; `beat-slide` left out
  of the reduced-motion block; the 128px margin removed.

## 12. Steps

1. `git submodule update --init private`, then `npm run test:fast` on the fresh branch.
2. Write §10's tests and show them failing.
3. The strip, standing still: the helpers, `encStripHtml`, the CSS, the jump. `test:fast` and `test:table`.
4. The phone's bar and the foot's End. The new `phone-check` screens. `test:table`, `npm run phone-check`.
5. `stripWas`, the redraw rules, the slide and the marker's beat. `test:fast` and `test:table`.
6. §11's rest, and the mutations.
7. **The walk**, in `shadows-dev-preview` with Dead Air seeded as `CLAUDE.md` says, at 1024×768 and 375×812, both themes:
   Next to the Reset and through Finish the round; five quick Nexts; Delay and Act now; a pick; a chip tap near and far;
   an Undo of a turn; End from the foot, Cancel, End; waves on and off mid-fight; reduced motion.
8. Docs and versions (§14), then `npm run verify` and `npm run phone-check`.

## 13. Stop and ask

- The header and bar can't stay within 27% at 375×812 on **Finish the round** with 44px buttons.
- A press moves the turn without going through `tableChange`.
- A test outside §10 changes for a reason other than a version number.
- The strip needs something saved, or a new engine field.

**Not stops:** 27% passed at 360×740 or 320×640 (they pass it today, and aren't in the budget); `docs.test` failing until
N's INDEX line is in; the contrast guard wanting an entry for the marker or the health bar.

## 14. Close-out

`close-the-session`, *Rule or shape*:
- Decision **N**, its INDEX line under *GM mode*, and the supersession marks on 258, 269 and 318 in both files.
- `npm run bump -- 0.108.0`, `CHANGELOG.md`, `npm run changelog`:
  - *A running fight has a turn strip: everyone in order, who's up, who's gone and who's hurt, always on screen. Tap a
    name to jump to them.*
  - *On a phone, the fight's bar is one line, and End the encounter is at the foot of the page.*
- `DESIGN.md`: the strip under *At the table*, and the bar at line 288. The plan's TM1 row, STATE's row, the log, and
  `log/shipped.md`.
- **PR title:** `feat(gm): the turn strip, everyone on screen (Decision N, TM1)`. The body adds: *Where the order didn't
  fit*; the tests failing on `main`; each mutation and what caught it; `phone-check`'s output; the walk; the new words.

**Review checklist**
- Redo §5 by grep: every reader of `.enc-bar`, `.enc-status`, `[data-enc-end]`, `[data-enc-back]` and
  `aria-current`.
- Measure the budget yourself at 375 and 390, on Next, on Finish the round, and in an ambush's first round.
- Press Next five times fast, and Next then Undo at once. The marker, the scroll and the actor agree every time.
- Drag the strip while it slides: it stops for the finger.
- Tab through the page with a keyboard: chips are reachable, focus shows, and the acting chip's name says everything.
- Turn a phone on its side mid-fight, both ways: one End shows, and the marker is right.
- Waves, planned, wrapping up and ended match `main`.
- Nothing new in `S`, and nothing new in the saved table.

## 15. Handing it over

Use the two prompts in `WORK-ORDERS.md` with this path, `docs/plans/archive/gm-motion/TM1-the-strip.md`. This order's traps:

- **"Gone" isn't `v.acted`.** Waiting rows and re-picked rows are acted too (finding 7).
- **Two End buttons.** `querySelector` finds the bar's first, which a phone hides.
- **Hide words, don't remove them.** Tests and readers want the full sentence.
- **Read the old strip before `innerHTML` is written, and the new one in the frame.**
- **Don't use smooth scroll**, and don't call `scrollIntoView` on a chip: it moves the page too.
- **6px is all the room there is** on a 375×812 phone. A border or a gap spends it.
