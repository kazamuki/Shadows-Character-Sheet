# Work order SM7: Loose ends

**Plan:** [`../smoother-for-players.md`](../smoother-for-players.md), session SM7, the last. It closes W117, W188, W191, PT54 and PT55.
**Status:** drafted 2026-12-26 by Claude (Opus). **Approved by Ken, 2026-12-26** ("Approve"), with SM7Q1 to SM7Q3
answered: every default (§2). Ready to build.
**Tier:** *Fix*. Game data's rules, the save file and the ledger don't move. The three choices in it are §2's, and none needs a numbered decision.
**Branch:** the builder's own, cut from `main`. One builder, one PR: the prototype was about 60 lines. **Beside other work:** nothing that
edits `sheet.js`, `wizard.js`, `shared.js` or `gm.js`.
**Cadence:** [`../../../WORK-ORDERS.md`](../../../WORK-ORDERS.md): **SM7 build** (Sonnet), then a fresh **SM7 review** (Opus).

**In one paragraph.** Talented asks which skill, as the IP buy does. Your own spell's top line shows the numbers you'll cast at. Master says
when it won't lower anything, before you pay. The small numbers in a stat's strip are explained. Typing in a filter shows the first match,
not the end of a long list.

**Pre-flight** on `042eba28` (app 0.126.0, game data 0.77, last decision 404, last flag F64), with a throwaway prototype of all five.

- **Talented on `main`:** Take is ready as soon as Favored Skill is picked, and saves `{ id, rank: 1, notes: "" }` with no skill. Three
  Advantages can reach it with something to ask: Common Sense and Favored Skill (a skill a rank), and Followers/Minion (a name your GM settles,
  which may stay blank). Refined Skill costs 8, so Talented only raises one you hold. Immunity costs 10 and has one rank: never.
- **Own spells on `main`,** for a Book Arcanist: Improvised, typed 8 and 2, reads `TN 8 / TH 2` over `TH 3: yours 2, Book +1`. Typed 3 and 1
  reads `TN 3 / TH 1` over `TN 5: yours 3, held at 5`.
- **Master is wasted today** for a Book Arcanist with Enchantment 1 or more, on four spells: Everlight, Hearthstone, Sure Grip and Watchward.
  Each is 75 IP, sits at TH 2 from Book's free hour, and stays at 2. No other Origin, and no other book spell, has the problem without gear.
- **The strip's prices** were never explained: SM6's order, build and review all missed it. A line in the open strip costs nothing while it's
  closed, so SM6's sizes hold. At 320, 360, 375 and 412 the strip goes from 102px to 128px with a one-line caption, 148px with two lines. It
  still clears Continue's bar by 8px, and the page doesn't widen.
- **The filter,** "st" typed after scrolling to the bottom. The first match, measured from the foot of the pinned bar:

  | Page | `main`, scroll | `main`, first match | Prototype |
  |---|---|---|---|
  | Character Points, 375 | 1314 → 30655 | 30172px above | 8px under |
  | Character Points, 1280 | 1148 → 1148 | 722px above | 8px under |
  | Skills, 375 | 4295 → 493 | 78px above | 8px under |
  | Skills, 1280 | 2307 → 313 | 59px under | the same |
  | GM Reference, 1280 | 27540 → 24359 | on the last panel of 15 | the first, 8px under |
  | GM City, 1280 | 19953 → 14275 | on the 8th panel of 9 | the first, 8px under |
  | Reference and City, 375 | goes to the top | in view | the same |

  **The cause on Character Points at 375** is the browser's scroll anchoring, as the folded lists open: with `overflow-anchor: none` it stays at
  1314. That alone isn't the fix, because 1314 is past the first match, as at 1280. The sheet's **Find a skill** is fine at both widths.
- **Tests on the prototype:** `test:fast` and the sheet, table and wizard areas. Two tests fail, both in §7. `phone-check`'s `sm6Wizard` and
  `stripFloors` pass.

**Carried over from SM6.**
- *The order's misses:* a stat with a trait's cap ran its strip past where + stops; a focus margin leaned on the bar's height, which wasn't
  what set it; a label's worked example was wrong (7 to 6 gives back 2, not 1); nobody asked what the prices would mean to a player.
- *The build's:* the pool note stayed at 10.67px while the PR closed the finding that named it; Vitals' press area was 44px at rest and 38px once
  pinned; nothing guarded the footer's place; a 320px page was 346px wide; the fix for Vitals left an invisible 11px band that took taps.
- *The method:* check the number a finding names before closing it. Measure a press area scrolled as well as at rest. When a fix adds room,
  check what it now covers.

---

## 1. Done when

- Talented can't be taken with a skill still to choose, and the skill is saved with the rank, in one Undo.
- An own spell's top line and its cast panel show the same TN and TH.
- A Master button that would lower nothing says so in words on screen, not in a tooltip.
- With a stat's strip open, a line says what the small numbers are.
- After typing in any of the four filters, the first match is on screen, under the pinned bar, whatever the scroll was.

**Versions:** app 0.126.0 → 0.126.1. Nothing else: the one new line in `shadows-data.js` is app copy, so `gamedataVersion` stays (Decision 68).

## 2. Questions for Ken

| # | Question | Default |
|---|---|---|
| **SM7Q1** | What explains the small numbers? **A:** a line in the open strip: *"− costs Stat Points, + gives them back."* One line at every phone width. **B:** the same line starting *"Small numbers:"*. It names what it's about, and takes two lines at 320 and 360. **C:** no new line; the hint above the stats becomes *"Tap a stat's number to pick its score. Small numbers are Stat Points."* It's always there, wraps to two lines, and pushes the first stat down 21px on every phone, against SM6's work | **A** |
| **SM7Q2** | GM mode is outside this plan. The GM's Reference and City searches have the same trouble on a wide screen, and the fix is one line in each. Include them? | **Yes** |
| **SM7Q3** | When Mastery would lower nothing, should Master still be pressable? | **Yes, with the line.** The player may expect the free hour to go. Greying it out makes the app refuse a purchase the book allows |

**Ken's answers, 2026-12-26,** as he picked them in the conductor's session:

- **SM7Q1:** "Line in the strip", which is A: *"− costs Stat Points, + gives them back."*
  *2026-12-26, Ken's voice pass on [PR 571](https://github.com/kazamuki/Shadows-Character-Sheet/pull/571#issuecomment-8108297041):* the line now reads *"−2 costs 2 Stat Points, +2 gives 2 back."*, since it sits under the − and + buttons, which do the opposite.
- **SM7Q2:** "Yes, include them".
- **SM7Q3:** "Yes, with a warning": Master stays pressable, with §5.3's line.

Drawing the prices differently was weighed and left out. They're already smaller and dimmer than the green modifier, and "pts" doesn't fit a
44px button beside a two-digit price.

## 3. The assumption sweep

| What changes | Today | After, and who else reads it |
|---|---|---|
| `minorChoice`, `advantageRank` options | `engine.js:4513–4528`: no `picks` | Each has `picks: advantageAsks(def, rank, rank+1)`, as `ipCost` does (`:4100`). `rank` is `heldRank`, over both rows |
| `planMinorChoice` | A string id | A string, or `{ id, picks }`. Its picks go through `resolveAsks`, and are written with `setSelection` after the rank. **`refusesAndKeeps` still holds:** every refusal is before any write |
| `takeMinorChoice`'s callers | `sheet.js:1382`, `:1384`, and tests | The same two. A string for a trait that asks for a skill is now refused: one test (§7) |
| `ipPickHtml`, `ipPicksFor`, `ipPicksReady` | `sheet.js:5120–5145`, all read `S.ipBuy.picks` | They take where the picks are kept, defaulting to `S.ipBuy.picks`. The IP buy doesn't change |
| Own spell's top line | `sheet.js:3816`, typed text | `l.numbers`' TN and TH where they're numbers, else what was typed. The **twins** already read `numbers`: the line beneath, the cast panel, the Improvised count, "Beyond your pool". The open form keeps the typed numbers |
| The Master button | `sheet.js:3794`; its tooltip says Mastery "takes 1 off its TH for good" | With the line, that tooltip is untrue, so it goes. Vocab prints the same sentence (`:1216`) as the general rule: leave it. The IP modals don't list Mastery |
| `spellNumbers` | `engine.js:5000`; `mastered` comes from the row | A `mastered: true` context reads a book row as if Mastered, so nothing works a floor out twice |
| `statStrip` | `wizard.js:677` | One line first. `rankStrip` (Skills) has no prices and gets none |
| The filters' `oninput` | `wizard.js:2063`, `gm.js:1408`, `gm.js:2492` | Each calls one new helper in `shared.js`. **Not** `run()`, which also runs on every redraw and would move the page after a stepper press |

## 4. Read first

Decisions 217, 227 and 78 (Talented, its shared offer, a text pick may stay blank); 339, 342 and 344 (a spell's numbers, Mastery's price,
prepared floors); 279 (`applyPickFilter`); 404 (the strip).

**Out of scope:** W118. A pick already missing on a saved character, which Admin fixes. Mastery's price, or what Mastery does to a prepared
form. What the prices are. Filters that don't use `jumpBarHtml`.

## 5. What to build

**5.1 Talented asks (W117).**
- Picking an Advantage that asks shows its field in a full-width row under it, as the IP buy's does. Only the picked one shows it.
- Take stays off, and the foot says *"Choose a skill."*, until every pick that must be made is made. A name your GM settles may stay blank.
- Skills already chosen for that Advantage aren't offered.
- **The picked row stays in the list whatever the search says.** On `main` it disappears and Take still works. Now its field would go with it,
  leaving Take off and nothing on screen to say why.
- Choosing a skill keeps focus on the select. A press on the field never unpicks the row. Typed text doesn't redraw.
- In the same row, the pressed "Picked" button covers the end of "new, rank 1" by 3px, on `main` too. Give it room.

**5.2 An own spell's top line (W188).** `TN 8 / TH 3`, with the line beneath as it is. "7+" or "half" stays as typed, and an empty number stays out.

**5.3 Master says so (W191).** `grimoire()` gives each book line `masteryIdle`: it isn't Mastered, and its TH read as Mastered equals its TH
now. Under the buttons, tied to Master with `aria-describedby`: *"Mastering it won't lower its TH: 2 is as low as Enchantment goes."* The number
is the line's TH and the name is the form's. No line on a spell with no Master button.
*2026-12-26, Ken's voice pass on [PR 571](https://github.com/kazamuki/Shadows-Character-Sheet/pull/571#issuecomment-8108297041):* the line now reads *"Mastering it won't lower its TH right now: 2 is as low as Enchantment goes."*

**5.4 The prices explained (PT54).** The words are SM7Q1's A, in the data's copy beside `statHint`. The line is part of the strip, so it comes
and goes with it.

**5.5 A filter shows its first match (PT55).** After typing, and after clearing with the keyboard or the ✕: if the first thing shown is above the pinned bar's foot,
or less than 44px of it is above Continue's bar (or the window's bottom), scroll so it starts 8px under the bar. Otherwise don't move.
With nothing shown, do nothing. No smooth scroll. Focus and the caret stay in the filter.

**New copy, for the voice pass:** *"Choose a skill."*, §5.3's line, §5.4's line. Paste each into the PR as it renders.

## 6. Worked examples, as named tests, and mutations

1. *SM7: Talented takes Favored Skill with Handguns, in one Undo.* `main` saves no skill.
2. *SM7: Talented refuses a missing skill, a skill already chosen and an unknown one, and changes nothing.*
3. *SM7: raising Favored Skill from 2 fills the third slot, natural row and bought row alike.*
4. *SM7: Talented's Followers/Minion can stay unnamed, and Charismatic asks nothing.*
5. *SM7: a picked Advantage stays in the list when the search doesn't match it.*
6. *SM7: an own spell's top line is what the cast uses.* The Pre-flight's rows, "7+", an empty TH, and a Known row nothing touches.
7. *SM7: Master says when it won't lower anything.* Everlight as Book with Enchantment 1 (yes), with Enchantment 0 (no), as Blood (no),
   already Mastered (no), and Firebolt (no). Compute the list of spells from the data; don't copy the Pre-flight's.
8. *SM7: an open stat strip says what its numbers are; a closed one and a skill's don't.*
9. `phone-check`, a new pass or rows in `sm6Wizard`: the Pre-flight's filter table, by typing in real Chromium. jsdom has no layout, so it can't guard this.

**Mutations,** each run against its guard:
- Drop `setSelection` (1). Drop `resolveAsks` (2). Pass `advantageAsks(def, 0, 1)` when raising (3).
- Show the typed TN (6). Compare with the printed TH in `masteryIdle` (7).
- Take the helper out of each of the four filters, one at a time (9). Put the call in `run()`: a stepper press low on the page must then fail a row.

## 7. Steps, and stop and ask

1. Tests 1 to 8, failing on `main`. 2. The engine. 3. The sheet. 4. The strip's line. 5. The filters and their `phone-check` rows.
6. Both themes at 360, 375 and 1280, then close-out. Commit after each step.

**Stop if** a closed strip or any SM6 size moves, if a filter moves the page when its first match was already in view, or if a test breaks that isn't here:

| Test in `engine.test.mjs` | Why it breaks |
|---|---|
| *Decision 217: Talented counts a trait held on two rows…* | It raises Favored Skill with no skill chosen. Give it one. What it asserts about ranks stays |
| *AE2: a spell's TN and TH are read in one place* | `grimoireHtml` reads `numbers` now. Add it to the list with its reason |

**Traps:**
- **A Skills row has no box of its own at 640px and up, and its name has none below** (`display: contents`). Measuring either one does nothing,
  silently, at half the widths. The prototype did both. Take the first element in the row that has a box.
- City binds its filter as `ev.target.value`, not `q.value`. A search and replace skips it.
- A cast at TH 2 with a free hour isn't the only way to a floor: gear can do it too. Compare two readings; never test for an Origin or a form.

## 8. Close-out

- **`close-the-session`, *Fix*:** `npm run bump -- 0.126.1`, `CHANGELOG.md`, `npm run changelog`, one row in `log/shipped.md`. A log entry only if
  something was learned the hard way.
- W117, W188 and W191 move whole to `log/wishes-granted.md`. W118's *Goes with* and `magic-glow-up-v2.md` §3's rows for W188 and W191 follow.
  PT54 and PT55 close in INDEX §2. The plan's SM7 row.
- **STATE is near its word limit:** replace the SM7 words. The plan's last line, *Then measure*, is what's next: the two critiques again.
- **Changelog:**
  - *The Sheet, Fixed: Taking Talented asks which skill, when the Advantage needs one.*
  - *The Sheet, Fixed: Your own spell's top line shows the TN and TH you'll cast at.*
  - *The Sheet, Improved: Master tells you when it won't lower a spell's TH, before you pay.*
  - *Character Creation, Improved: On a phone, picking a stat's score says what the small numbers mean.*
  - *Character Creation, Fixed: Typing in a filter shows the first match, not the end of the list.*
  - *GM Mode, Fixed: Searching the Reference or the City shows the first match.* (SM7Q2)
- **PR title:** `SM7: Loose ends (W117, W188, W191, PT54, PT55)`. The body has *Where the order didn't fit*. Under *Not checked*: a screen reader, unless
  someone has tried one.

**Review checklist**
- Take Talented with every Advantage that asks, new and raised, by touch, with a mouse and with the keyboard. Undo each.
- Search after picking, pick another, unpick, cancel and reopen. Is a stale skill ever saved?
- For five own spells, compare the top line, the line beneath and the cast panel.
- Set every book spell as Known, then Mastered, for each Origin at Enchantment 0, 1 and 3. Does the line show exactly where TH doesn't move?
- Does the strip's line say something true for a stat at 1, at its cap, and before the roll is entered?
- Type in all four filters from the top, the middle and the bottom, at 320, 375, 640, 899 and 1280. Clear each. Then press a stepper: does the page hold?
- Re-measure SM6's sizes at 360×640 with your own script. Break each guard in §6.
- Print the sheet and open a GM's seat on an Arcanist. Did anything but the top line and Master's line move?
