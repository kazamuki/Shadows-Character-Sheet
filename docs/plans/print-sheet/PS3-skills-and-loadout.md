# Work order PS3: Skills and Loadout, with the traits and notes pages

**Plan:** [print-sheet-scotts-look](../print-sheet-scotts-look.md), session PS3. Its §4 (what prints, extension pages), §5 (the pages) and §7.

**Status:** **approved by Ken, 2027-01-01,** both parts, with version B of the Health Levels card (PQ30). Every question is answered (§4). Written by Claude (Opus), 2027-01-01.
**It goes before PS2** (Ken, 2027-01-01: the word list isn't done, and PS3 doesn't need it).
**Two parts, two PRs.** Each has its own builder and review.
- **Part A, Skills, Traits and Milestones, and Notes.** Waits on nothing once this order is on `main`.
- **Part B, Loadout.** Waits on Part A, which moves the traits and notes off it.

**Branch:** the builder's own, cut from `main`.
**Runs beside:** the word list, and anything that stays out of `print.css` and the print half of `src/ui/sheet.js`. Not PS2's build.
**Tier:** Rule or shape. **Players see both parts.** Nothing releases until PS4 is done (Ken).

**See it:** in [`PS3-screens/`](PS3-screens/), printed with background graphics off:

| | Portrait | Landscape |
|---|---|---|
| **Blank**, and the blank Advantages and Disadvantages page | [PDF](PS3-screens/mock-blank-portrait.pdf) | [PDF](PS3-screens/mock-blank-landscape.pdf) |
| **Filled**: Dex, Hollis, the worst starting character we could make, then a Strigoi's weapons, the longest Majors and a Kicker Die | [PDF](PS3-screens/mock-filled-portrait.pdf) | [PDF](PS3-screens/mock-filled-landscape.pdf) |
| **Running on** to second pages, then a character past 50 Milestone Points | [PDF](PS3-screens/mock-running-on-portrait.pdf) | [PDF](PS3-screens/mock-running-on-landscape.pdf) |

**Health Levels:** [the whole front page](PS3-screens/mock-front-B.pdf), portrait then landscape: blank, Dex, the heaviest armor, three kinds of lasting Pain with 10 Health Levels, and a Vampire. As pictures: [portrait](PS3-screens/front-B-portrait.png), [landscape](PS3-screens/front-B-landscape.png). It's version B; A, two boxes, was drawn and not picked.

They're drawn by the real app with [`pages.js`](PS3-screens/pages.js) and [`pages.css`](PS3-screens/pages.css) on top, so every number is the sheet's own. `node docs/plans/print-sheet/PS3-screens/draw.mjs <folder>` prints them again. The prototype can still draw version A (`HEALTH=A`): don't build it.

**Pre-flight:** against `2284a090`, app 0.129.0, game data 0.77. All five pages were prototyped in the real app and printed in Chromium, 15 cases both ways up, and the prototype was run against every test file that prints. Findings:
- **The mock the team agreed adds up wrong.** It prints an untrained Skill's Synergy as if it counted: Dex's Heavy Weapons is 8, and the mock showed 8, +4 and a TOTAL of 8. Synergy counts only once a Skill is trained. Counting it is wrong on 1,851 of the rows checked. The live sheet already dims it for this reason (`skillStatsHtml`).
- **With Synergy counted only when trained, TOTAL = Primary + Synergy + Rank + Mods on every row.** 24,156 rows: the sample five, every archetype, specialization and power level, every trait at two ranks, lasting Pain, and every item of gear in use. Then 864 more with each chrome part that touches a Skill or Stat, installed. None was off.
- **Chrome reaches the sum two ways.** A Stat bonus (Snap Reflexes) moves Primary or Synergy. A flat one (Navigation, +2 Survival) is in Mods. A part that runs on power counts only while it's switched on, which passes, so Threat Assessment's +2 isn't on paper. PS2's Cybernetics page is where it's said.
- **Massive and Withering count different things.** Massive removes whole **Health Levels** (0530), and `massiveLevels` counts them. Withering is **HP**: ordinary damage that won't regenerate, and `witheringDamage` is the part of `damage` that is. So the labels say HL and HP.
- **A level lost to Massive counts toward Pain like an emptied one.** So on paper it has to be marked in the *next* box, or the box you're on shows too small a penalty. The live track crosses out the far end, and can, because it works Pain out for you. A Vampire's Pain is Withering's alone, so there it's the *last* box. Checked against `painState` for 144 mixes of Massive and other damage: none was off.
- **The plan's "the front page is full" was wrong about this card.** Version B fits with every card where it is, and nothing leaves Defense. Widening Health Levels in landscape and taking it from Defense was tried first: the heaviest armor then lost its helmet, its gloves and its last Features behind a "…", with no other page to print them until Part B.
- **A Kicker Die has to show in both TOTAL and Mods,** or the row doesn't explain itself: Medical "+8 +1d4", Mods "−1 +1d4".
- **W119's maneuver line fits,** with all four maneuvers, both ways up.
- **Neither new page needs the word list.** All 88 traits have their short lines (`Engine.effectTagsFor`). A Major prints its `benefit`, and the longest of 76 takes nine lines in the narrower layout.
- **The app doesn't keep what a Minor was spent on,** only which Minor. So paper prints its name and leaves the line to write on.
- **Nothing can be measured where the sheet is built,** so a browser can't say when a list is full. The prototype works it out from the words: each row's lines, wrapped at the column's printed width. No page overflowed in any case, with `D.weapons`, `D.armor` and `D.equipment` whole.
- **The sheet grows from 4 pages to 6,** since traits and notes get pages of their own (PQ31). Loadout no longer runs over for anyone realistic.
- **Ken's sixth sheet for the Draugur is already won back:** as merged, PS1 prints that character on 4 sheets in portrait and 5 in landscape, against a budget of 6. The fifth is the archetype page running over, which is PS2's.
- **`printFront`'s edge check will misfire.** It looks for text within 24px of the paper's edge after Loadout, and the next pages now have a heading strip, whose wordmark shadow sits at 21px. Every page on `main` has that.
- **What broke with the prototype in:** 16 tests. Three were the prototype's own fault. §13 lists the other 13.
- **Next free decision on `main`:** 419.

**Carried over.**

*Misses in PS1's order:*
- Withering damage, Massive damage and timers are on the pencil list with no labeled place on paper. The order gave them lines and never a spot. Massive and Withering go in Health Levels, timers on the Skills page (PQ30).
- `front.html` was drawn only for Dex, so it missed the heaviest armor, long names and where Pain marks sit. These mocks include the worst cases, and §11 makes them tests.

*Misses in PS1's build:*
- Armor Features end in "…" on the front when they don't fit, and **nothing on paper had them in full.** Ken: fix it in PS3. Part B does.
- The blank file's front differed from the app's blank. It's fixed and guarded for the front only; §11 covers these pages.

---

## 1. Goal and Done when

You can see how each Skill's number is made, everything you carry has room, and what you've earned is on paper.

**Part A is done when:**
- On every trained Skill, the printed parts add up to the printed TOTAL. An untrained one has its Primary and Mods, and blank lines to fill in once you train it.
- Every Advantage, Disadvantage and Milestone you have is on one page, with what it does in short.
- Notes print in full, with a box to draw in.
- Every line of the pencil list that says Skills or Front page has a labeled place to write it.

**Part B is done when:**
- Each armor piece's Features and upgrades print in full.
- Armor and gear sit side by side in landscape, and a gun has a place to write rounds left.

**Both:**
- A list that's too long goes on to a second page, labeled, with your name on it. Nothing you have is cut or shrunk.
- Portrait and landscape carry the same things, blank and filled.

## 2. Tier, versions, numbers

- **App:** a minor for each part.
- **Game data, character, table, pack: no bump.** No computed value or choice moves (68), and no saved file changes.
- **Decisions:** Part A one, **N**. Part B one, **N+1**, or the next free when it's built. **Flags:** none.

## 3. Decisions, drafted in full

```
N. **The printed Skills page shows each total's parts, traits and Milestones have a page, notes have a page, and a long list goes on to a second copy of its page.**
     *<date> · Ken + Scott + Claude · Touches: Engine.skillSum, skillLine breakdown, Mods, Synergy untrained, maneuverChecks, Health Levels card, HP now, painLadder, Engine.milestoneLadder, milestones.rules, effectTagsFor, noteGroups, pencilList, printPageNames, renderPrintView, the Skills page, Traits and Milestones, Notes, Withering damage, Massive damage, timers, page 2, W119, Decision 89, Decision 290, Decision 324, Decision 416, Decision 418*
     - **Decided:** A Skill prints TOTAL, Primary, Synergy, Rank and Mods, all from `Engine.skillSum`; Mods is everything else that lasts. An untrained Skill prints its Primary and Mods, and leaves TOTAL, Synergy and Rank to write in; the front page's Combat Skills keep their totals. Maneuvers and a Timers card are on the same page. Health Levels, on the front, takes an M in each Health Level lost to Massive damage, and has a box for Withering damage in HP. Traits print their short lines beside the Milestone ladder, and notes print after them.
       A list that doesn't fit both ways up goes on to the same page again, named "page 2". What fits is worked out from the words, and blank rows give way first.
     - **Why:** Scott's sum, and room (Ken, Scott, Deighton). Nothing can be measured where the sheet is built, and the blank file is built without a browser.
     - **Rejected:** counting an untrained Synergy (the parts don't add up); printing it in brackets with a total (Ken: leave both blank, a player writes them in on training); Massive and Withering on the Skills page (Ken: you'd mark them away from the damage tracker); a Massive box that counts levels (the count doesn't move the box you're on, so its Pain is easy to forget); a wider Health Levels card (Defense loses text); adding Mods up in print (89); letting the browser split a table anywhere (a second sheet with no name on it, as 418 had).
     - **Replaces:** Decision 324 in part: notes are no longer on the Loadout page.
     - **Revisit if:** Synergy counts for an untrained Skill, or the app keeps what a Minor was spent on.
     - **Built:** app …; PR #…, log entry <date>.
N+1. **The printed Loadout page is weapons, armor and gear: each armor piece has a full line for its Features, and gear sits beside armor in landscape.**
     *<date> · Ken + Scott + Claude · Touches: pLoadoutPage, pWeaponRows, pArmorRows, pGearRows, armor features, upgrades, Shots, rounds left, blank rows, page 2, Decision 290, Decision 418*
     - **Decided:** Weapons go across the page with one column for features and notes, and Shots as a blank over the capacity. An armor piece is two lines: its numbers, then Features. The three lists share the page's rows, and a long one takes the others' blanks.
     - **Why:** the front page cuts a long Features line (418), so paper needs one place with all of it. Ken asked for gear beside armor.
     - **Rejected:** a Features column (a piece can have several Features and four upgrades, too long for a narrow cell); printing rounds left (it passes, 416).
     - **Replaces:** nothing. Extends 418.
     - **Revisit if:** a real character's Loadout runs on without carrying a great deal.
     - **Built:** app …; PR #…, log entry <date>.
```

## 4. Questions for Ken

**Ken, 2027-01-01:** "I agree with the defaults for PQ28 and PQ31. on PQ29, I think we should leave it blank if it is untrained. a player can write in the bonus if they end up training it -- I think we could leave the total unfilled as well. maybe add a reminder that untrained skills take the raw primary stat (which we could leave filled in). on PQ30, it feels odd you'd mark withering damage, massive damage off of the damage trackers. the timers could be here, though. I know you said we did not have the room for it, but I think we could add some boxes to the health area? lets try to mock that up"

| # | Question | Default, or answer |
|---|---|---|
| **PQ28** | May PS3 also build *Traits and Milestones* and *Notes*, which the plan gave to PS2? | **Answered: yes.** Loadout's new layout needs the traits and notes gone from it, and neither page needs the word list. PS2 keeps the archetype pages, Cybernetics, and the Grimoire, Powers and Cybernetics extension pages. |
| **PQ29** | How should an untrained Skill print? | **Answered: blank.** Its Primary prints, and TOTAL, Synergy and Rank are lines to write on, with the badges. Mods still print, since lasting Pain, a trait, chrome or a Kicker Die changes an untrained roll too. The reminder is "Untrained? Roll your Primary, plus any Mods." The book agrees: an untrained modifier is the Primary Stat alone (0420), and Pain and trait modifiers go on top of any check. **The front page's Combat Skills keep their totals,** trained or not: that's the quick reference for what you roll |
| **PQ30** | Where do you write Massive damage, Withering damage and timers? | **Answered: timers on the Skills page, the other two in Health Levels, as version B.** Ken: "Approve with B / Write M on a lost level, plus a Withering box." An M goes in the Health Level that Massive damage takes, a line on the card says so, and "Withering (HP)" is a new box. The book removes the Health Level, and this does too, so your Pain penalty stays right with nothing to add up. Each Health Level box is 2px shorter both ways up, and in landscape HP now is 12px narrower. Nothing else on the front page moves |
| **PQ31** | The sheet goes from 4 pages to 6. Should the two new pages print even when they're empty? | **Answered: yes, until PS4's dialog** lets you leave them off. You write on them in play, and a page that comes and goes makes every sheet different |

**Settled here, so you can object:**
- **A Major prints its name and what it does. A Minor prints its name,** with the rest of its line to write on.
- **A Milestone from a trait or your GM is marked "+",** since it has no number on the ladder. Past 50 Milestone Points, the ladder goes on to a second page.
- **The second Notes page is lines only,** with no second sketch box.
- **A trait prints its picks and your own notes,** after its short line.
- **The Skills table's Notes column goes.** It printed blank, and the sum needs the width.
- **Page names are "Loadout, page 2"** and so on. The blank pages you can choose in PS4 carry their own names from the plan.

## 5. The assumption sweep

**Part A**

| What changes | True today (where) | True after | Readers, renders, text that points at it |
|---|---|---|---|
| A Skill's row | Skill, its two Stats' icons, Rank, the Check, Notes (`pSkillRowsHtml`) | Skill, TOTAL, Primary, Synergy, Rank, Mods, from `skillSum` | `skillLine`'s `breakdown` has every part. `checkText` writes the Check with its kickers today |
| An untrained Rank | "—" | Blank, to write on | `p-ranked` and its rule in `print.css` |
| Skills cards | Two columns split by row count, three category names typed in (`pSkillsTableHtml`) | A card for each category in the data, in §9's places | `D.skills[].category`. A category with no place still prints, last, and a test fails until it's given one |
| Maneuvers | Not printed | A line under Combat Skills | `Engine.maneuverChecks(ch, id)`: only styles you have. Read `skill.maneuvers`, never "martial-arts" (135) |
| Timers on the pencil list | `page:"front"` | `page:"skills"` | `pencilList`; its dialog's headings come from `printPageNames`, which has `skills` already. The list's order is the pages' order, so those lines move after the front's. Massive and Withering stay under Front page |
| Health Levels, on the front | Cells 41px tall; Health Levels, HP per Level, Total HP and HP now in one row (`pHealthHtml`) | §9's card | `pHealthHtml` has one caller. `printFront` holds the card's edges, the rows, and that "Pain N" stays off its corner box. `PS1 10` reads `.p-hpnow` |
| "Withering damage only", for a Vampire | Pushes the boxes down 9px | Sits in the gap under the heading and moves nothing | `.p-only`. `printFront` had no Vampire in it, so nothing held this |
| Traits | Two tables on Loadout with the full description (`pTraitsTableHtml`) | Their own page: name, rank, the lines `effectTagsFor` gives for the rank and picks you hold, then your notes | Tests that find Ghost Step or Field Medic on Loadout. `sheetGuide` and Main's Help name no printed page: checked |
| Milestones | Not printed | The ladder, from `milestones.rules` | `milestoneState`: `minorTaken` and `majorTaken`, in order. `majorById` finds an archetype's, a general one and a written-in one. `powerNameOf` names a Major's power |
| Notes | On Loadout, the free notes in a small box after the list (`pNotesBox`, `pNoteCardsHtml`) | A page: the list by category, then the free notes, a line of text on each rule | `noteGroups`, `noteName`. Test `324: the printed sheet lists the notes before the free notes` |
| Loadout, until Part B | Weapons, gear, armor, traits, notes | Weapons, gear and armor, as they look now, with more blank rows | `pLoadoutPage`. It may keep its sharing of blanks (290) |
| Page names | front, skills, loadout, chrome, archetype (`printPageNames`) | And `traits` "Traits and Milestones", `notes` "Notes" | Test `PS1 B: every page says which it is` |
| Order of pages | Front, Skills, Loadout, Cybernetics, Archetype | Front, Skills, Loadout, Traits and Milestones, Notes, Cybernetics, Archetype | Tests that count `.p-page` or take one by its place |
| A list too long for its page | The browser splits the table wherever it falls | A second `.p-page` with its own heading strip | `.p-page` heights in `print.css`. PS1's `box-decoration-break` stays: it's the net for a row nobody foresaw |
| Sheet budgets | 4, 4, 4, 5, 4, 5, 4, 6, 6 (`printFloors`) | §11's | Its comment about the Draugur's sixth sheet, which is out of date |

**Part B**

| What changes | True today (where) | True after | Readers, renders, text that points at it |
|---|---|---|---|
| Weapons | Columns from `GEAR_COLS`; Features cut from Notes | Weapon, Check, Damage, Range, RoF, Shots, Features and notes | `GEAR_COLS` has other readers, so print gets its own list. The natural group's heading and its rule stay (290), and so do the marks a power adds (292) |
| Shots | The capacity, "12" | "__ / 12" for a catalog gun with a count, and for a written-in one whose rounds the app counts (Ken, after review); any other written-in capacity as typed | `weaponLine().rounds`. The pencil list's "rounds" line has its place now. The front's Attacks keep the plain number |
| Armor | One row a piece, no Features (`pArmorRows`) | Two lines a piece: Armor, Worn, PROT, RES, DUR now / max; then Features with upgrades and your notes | `armorState().pieces[].features` and `.upgrades`. Scrap's strike through RES stays (`p-res-off`), and so does "scrap" |
| Gear | Under Armor | Beside Armor in landscape, under it in portrait | `pGearRows`. Charges stay "__/5 charges" |
| The front's "the rest on Loadout" | True | Still true | `pAttacks` |
| Blank rows | At least five weapons, the rest shared (290) | §9's numbers, given up as a list grows | `pLoadoutPage`'s comment |

## 6. Read first

- `CLAUDE.md`: constraints 1, 5, 7, 8, 9 and 10. `docs/VOICE-APP.md`.
- The plan's §3 to §5. Decisions 89, 100, 135, 153, 290, 292, 324, 416 and 418.
- `engine.js`: `skillLine`, `traitRows`, `maneuverChecks`, `milestoneState`, `majorById`, `effectTagsFor`, `noteGroups`, `pencilList`, `restedCopy`.
- `sheet.js`: from `PRINT_LAYOUTS` to `pNoteCardsHtml`. All of `print.css`. `buildBlankSheetHtml`. `phone-check.mjs`: `printFloors`, `printFront`, `printOf`. `tests/ps1kit.mjs`.
- `PS3-screens/pages.js` whole: its comments say why each thing is as it is.

## 7. Out of scope

- The archetype page, Cybernetics, spells, `short` lines, the silhouettes and their extension pages (PS2). An archetype page that runs over stays as it is.
- The print dialog, leaving pages off, choosing blank extension pages, Noir (PS4).
- **The plan file and `short-lines-draft.json`,** while the word list session has them open. §14 says what to change in the plan, once its work has merged.
- Marks that hold only sometimes ("+3 in the air"). They aren't in any total, and the Skills page doesn't list them today.
- The live sheet: nothing on screen changes, the pencil list's three headings excepted.

## 8. The shapes

**In `engine.js`, exported, total, and never writing `ch`:**

**`skillSum(ch, id)`** → `{ total, kickers, trained, primary:{ id, value }, synergy:{ id, mod, counts }, rank, mods }`. `total` is `skillLine`'s `checkBonus`. `counts` is false on an untrained Skill. `mods` is pain, conditions, form and traits together, and a part added to `skillLine` later has to be in it: test 1 fails if it isn't. For an id the data doesn't have it gives zeros and no Stats, as `skillLine` does, and reads a missing part as 0.

**`milestoneLadder(ch)`** → `{ rungs:[{ kind, at, taken }], extras:[{ kind, taken }] }`. Rungs come from `milestones.rules` alone, to 50 or as far as the character's own points reach. `taken` is `null` or `{ id, name, text, power }`, placed in the order it was taken; `text` is a Major's `benefit` with its details and is "" for a Minor. What's past the rungs the character has reached is in `extras`. With `null`, an empty ladder to 50.

**`pencilList`**: timers say `page:"skills"`, listed after the front's lines. Massive and Withering damage stay on `front`.

**In `sheet.js`:** one helper that fills pages. It takes lists of rows with a cost for each layout and a test of what fits, and gives back pages. `pages.js`'s `pFill`, `pWrap` and `COLW` are the worked version. Three rules it has to keep:
- **A page takes only what fits both ways up,** so the HTML is the same (PS1 test 21).
- **One row always goes on,** or a huge one would never print.
- **Blank rows:** write as many as the roomier layout needs, and a class hides the extra in the other (`p-xport`, `p-xland`).

## 9. The UI

**`pages.js` and `pages.css` are the reference** for sizes, type and places. Where they and this order differ, stop and say so. Keep the app's class names (`p-skills`, `p-loadout`), not the prototype's `p-skills3`: fewer tests move.

### Part A

**Skills.** Measured, in CSS px:

| Card | Portrait: left, width, held to | Landscape: left, width, held to |
|---|---|---|
| Combat Skills | 24, 380, top | 24, 498, top |
| General Skills | 412, 380, top | 534, 498, top |
| Utility Skills | 412, 380, foot | 24, 498, above the wordmark |
| What Conditions Do, Timers | 24, 380, foot | 534, 498, foot |

- Each column holds one card to its top and one to its foot, so a Skill added to the data uses the gap between. A check fails when they meet (§11).
- **TOTAL** is the big number, with any Kicker Die small beside it. **Primary** and **Synergy** each have the Stat's badge at the left and the number beside it. **Mods** is blank at 0, and carries the Kicker Die too.
- **An untrained Skill** prints its Primary and its Mods. TOTAL, Synergy and Rank are blank lines, with Synergy's badge. Under Combat Skills, for everyone and on the blank: "Untrained? Roll your Primary, plus any Mods."
- **The blank page** prints the Skills and their badges, and nothing else.
- **Maneuvers:** "Stun +11 · Choke Hold +11", a bare label and line on a blank or for someone with no style.
- **Timers:** four lines, each with "What" and "Rounds left".

**Health Levels, on the front page** (PQ30). The card keeps its size and place, and every row is where the blank has it, a Vampire's included.
- "Withering (HP)" beside HP now, always blank, and a line at the foot: "**Massive:** write M in the level you're on." When `painLadder` has an `only`, it says "write M in the last level. It's gone." Read `only`, never the archetype.

**Defense loses nothing, now or between the two parts.** Its card doesn't change size, so the heaviest armor prints there as it does on `main`. An armor too long for it still ends in "…", as it does today, and Part B's Loadout is where that prints in full.

**Traits and Milestones.** The ladder on the left in landscape and across the top in portrait, two columns of five. A hexagon with the points, in the Minor or Major color and weight, and a key above. So color isn't the only sign, the key and the thicker outline say which is which. Then Advantages and Disadvantages: Name, Rank, What it does. Long Majors take rows from the traits in portrait, which the prototype counts.
Its second page is Advantages beside Disadvantages in landscape, stacked in portrait, or the next ten rungs for someone past 50.

**Notes. Both boxes are solid white behind** (Ken and Deighton): none of the background shows through, on the second page too. Every other card keeps its 88%. It's the same outline as a `border-image` with no see-through in its fill, so it prints with background graphics off. *Sketches and Maps*, an empty box, then *Notes*, ruled 24px apart with a line of text on each rule. Note lists print first, with their category and tags, then the free notes. A heading is never left alone at the foot of a page. A word longer than a line breaks.

### Part B

**Loadout.** Weapons across the top. In landscape, Armor and Gear side by side; in portrait, one above the other.
- A row is 24px. Text that wraps is 11px a line with 3px of air above it, so two lines make a row of 27px. The same goes for traits, armor Features and the ladder's Majors.
- **Room, in rows:** portrait has 31 for the three cards (9, 8 and 14 on a blank), landscape 25 (9 over 16).
- An armor piece takes two rows. "Features:" is printed on a blank one too.
- The second page is the same page again.

**Joined text.** Where short lines, picks and notes are joined with " · ", each part but the last drops its own full stop: "Minor Contacts: 1 · Achterberg".

**Voice.** Labels are tool voice. No new line is story.

## 10. Worked examples, as named tests

**Part A**, in `tests/engine.test.mjs`:
1. **`PS3 1: a Skill's parts add up to its total`**: for the sample five, each archetype, every trait at rank 1 and its top rank, trained and untrained, Terminal Disease, a SMART Deck in use, and Navigation and Snap Reflexes installed: `primary.value + (counts ? mod : 0) + rank + mods === total`, and `total` is `skillLine`'s, trained or not. **Navigation must show +2 in Mods and Snap Reflexes must move Primary,** or the fixture hasn't installed them.
2. **`PS3 2: an untrained Skill is its Primary and Mods`**: Dex's Heavy Weapons, rested, is Primary 8, a Synergy of +4 with `counts` false, and a total of 8. With Terminal Disease its `mods` is −1 and its total 7.
3. **`PS3 3: the ladder is the rules' own`**: 5 Minor to 50 Major; change `minorEvery` and it moves. Five taken Majors sit at 10, 20, 30, 40 and 50. A Long-Lived extra is in `extras`. At 72 points it goes to 70.
4. **`PS3 4: an archetype's Major, a general one, a written-in one and one with a power all have their words`**.
5. **`PS3 5: both are total and write nothing`**: junk of every kind, and unknown ids.

In `tests/smoke-sheet-print.test.mjs`:
6. **`PS3 6: the printed sum is the engine's`**, on the rested copy. Trained: each cell equals `skillSum`'s, and **the printed cells, read back as numbers, add up to the printed TOTAL.** Medical with Field Medic shows "+1d4" in TOTAL and Mods. Untrained: TOTAL, Synergy and Rank are empty, and **the printed Primary and Mods add up to `skillSum`'s total,** Kicker Die included, so the reminder is true. The front page's Combat Skills show every total.
7. **`PS3 7: maneuvers print for a style you have`**, and the label alone without one.
8. **`PS3 8: every pencil line has a labeled place`**: for a wrecked character, each `front`, `skills` and `loadout` line's page has its label.
9. **`PS3 9: every trait and Milestone you have prints once`**, with its picks and notes, no `description`, and no ". ·" anywhere on the sheet.
10. **`PS3 10: every word of the notes prints, once, in order`**: 40 paragraphs, with note lists in three categories, over several pages.
11. **`PS3 11: a list that runs on keeps its name`**: each extra page has the character's name, the TAG, and "page 2".
12. **`PS3 12: Massive and Withering have a place in Health Levels`**, blank and filled, for a hurt character too. The M goes in the level you're on, or the last when `painLadder` has an `only`; and in the engine file, for no traits, Pain Tolerance, Terminal Disease and a Vampire, with every mix of Massive levels and emptied ones, the box that rule puts you on shows the penalty `painState` gives.

**Part B**, same file:
13. **`PS3 13: an armor piece's Features print in full`**: the longest armor with four upgrades, every one named, worn and carried.
14. **`PS3 14: everything carried prints once`**: every weapon, armor piece and item in the data on one character.
15. **`PS3 15: a gun has a place for rounds left`**, and it's blank after firing.

## 11. Tests beyond the examples

- **Hostile:** `<img onerror>` as a trait's notes, a written-in Major, a note's title and tag, a custom weapon, an armor note: all print as text.
- **Same both ways:** extend PS1's test 21 with the run-on characters.
- **`phone-check`, `printFloors`:** budgets from the prototype, portrait and landscape: 6 for all, except **7** in landscape for the Draugur with a knife, with two knives and running Blood of Valhalla, and **7** both ways for the Strigoi. Each is two more than that character printed on `main`, or fewer. Give each way up its own number.
- **`phone-check`, a new pass `printPages`:** both ways up, for blank, the sample five and `draw.mjs`'s `worst`, `wolfmajors`, `runson`, `everything` and `wide`: no PS3 page is taller than its paper, no card's words pass its edge, no two cards overlap, and the number of sheets is the number of pages. This is what holds the word-counting honest. Then the blank file's pages against the app's blank, as `printFront` does for the front.
- **`phone-check`, in `printPages`: nothing shows through the Notes boxes.** Take a picture of the inside of each box, take the background art off the page, and take it again: the two are the same, both ways up, on the first page and the second. Tried here: it passes with the solid fill and fails with the other cards' 88%. `build.test.mjs` already fails on a CSS background there, so it holds with background graphics off.
- **`printFront`, more characters:** a Vampire, one with 10 Health Levels, and one with lasting Pain and the longest note. Add the Health card's own boxes and its Massive line to the rows it compares with the blank.
- **`printFront`'s run-on case:** leave out the heading strip, and look only at Loadout's pages.
- **`build.test.mjs`:** nothing to change.

**Mutation-test:** count an untrained Synergy (1, 6); print an untrained TOTAL, or leave out its Mods (6); say "next" for a Vampire (12); put `.p-only` back in the flow (`printFront`); drop `form` or `traits` from `mods` (1); leave a part out of power in the fixture (1); read `description` for a trait (9); give Notes the other cards' fill, or take the 3px of air out of the row's cost only (`printPages`); keep the full stop (9); make a column 40px narrower in `print.css` only (`printPages`); raise a page's room by three rows (`printPages`); drop the "one row always goes on" rule (14); print rounds left (15); add six Skills to a category (`printPages`).

## 12. Steps

**Part A**
1. `git submodule update --init private`; `npm run test:fast`. Print `draw.mjs`'s cases with `MAIN=1` and keep them.
2. Tests 1 to 12, failing.
3. The engine's two readers and the pencil list's pages. **Commit.**
4. Skills. **Commit.** Health Levels on the front page. **Commit.** The page-filling helper, then Traits and Milestones, then Notes, each its own **commit**. Loadout without its traits and notes. **Commit.**
5. The expected breaks (§13).
6. `printPages` and the budgets. Print every case beside the mocks and read them.
7. Mutation tests. Then the pre-push tests, `test:sheet`, `browser-check` and `phone-check`.

**Part B**
1. As A's step 1. Tests 13 to 15, failing.
2. Weapons, Armor, Gear, and running on. **Commit.**
3. `printPages` takes Loadout too. Steps 5 to 7 as in Part A.

## 13. Stop and ask

**Stop if:**
- a total, a Mods or a ladder rung would have to be worked out in the print path;
- a Skill's parts don't add up for any character;
- a renderer would have to know which way up it is;
- a page overflows in `printPages` and only smaller type would fix it;
- a character prints on more sheets than §11's numbers;
- a trait, archetype or Skill id would be named in code;
- the prototype and this order disagree;
- anything on the front page outside Health Levels would have to move, or Defense would lose a word.

**Not a stop.** These encode the old pages. Move them, don't loosen them.

*Part A:*
- `CH2a: print gives chrome a page of its own` and `CH2a: a part's SAN cost is shown, and CH2b takes it off Maximum SAN`: two more pages, and Cybernetics is the sixth.
- `324: the printed sheet lists the notes before the free notes`: on the Notes page.
- `PS1 8: each printed number is the sheet's own, rested`: TOTAL's column. Its weapon rows move in Part B.
- `PS1 18: every Condition is on the Skills page`: only if the card's class moves.
- `PS1 B: every page says which it is, in the words the pencil list uses`: two more names.
- `P19 2 (sheet)` and `P21 1 (sheet)`: the kicker is in TOTAL and Mods.

*Part B:*
- `Print: a Draugur's Ancient Weapon follows the natural group…`, `PS1 10: the current boxes are blank`, `PS1 17: four attacks, what you carry first`, `Q5 5c: print's custom-weapon and archetype-weapon attack cells write the sign` and `W157: print strikes RES for a scrapped body piece…`: Loadout's columns and rows. W157's strike must still be there.

`PS1 21`, `P20b 9` and `CRANK: the print view has the field` broke only because the prototype re-reads the front page through the browser. **If one breaks in the build, it's a defect.**

## 14. Close-out

The `close-the-session` skill, *Rule or shape*, for each part:
- **A:** decision N, 324 marked superseded in part. Changelog, **The Sheet**, **New**: "**Your traits, Milestones and notes have pages of their own on the printed sheet.** Each Advantage and Disadvantage says what it does in short, Milestones are on a ladder to 50, and Notes has a box to draw in." **Improved**: "**The printed Skills page shows how each total adds up,** with your Combat Maneuvers and a place for timers. Skills you haven't trained have room to write in the numbers when you do." and "**Massive and Withering damage have places to mark on the printed Health Levels.**"
- **B:** decision N+1. Changelog, **The Sheet**, **Improved**: "**The printed Loadout has room.** Every armor Feature prints in full, guns have a place to write rounds left, and a long list goes on to a second page with your name on it."
- **W119** closed, Part A. Its **Plan** line says PS3 already.
- **The plan,** once the word list session's work has merged: §7's rows swap, with PS3 before PS2 and the two pages in PS3's row; the line "PS2 comes before Skills and Loadout because…" goes; PS2's "How a power list continues before PS3 builds the rest" becomes "with PS3's page-filling helper"; §5's Skills row says an untrained Skill prints its Primary and Mods only, and its Front row that Health Levels has Massive and Withering; §9 gets PQ28 to PQ31.
- STATE's print lines: six pages, and only spells missing. A log entry and a `shipped.md` row for each part.
- **PR titles:** `PS3 A: Skills that add up, and pages for traits and notes (Decision N)` and `PS3 B: the printed Loadout (Decision N+1)`. Attach the pages as pictures.

**Review checklist:**
- [ ] Pick ten Skills across three characters and add them up by hand from the printed page. One has a Kicker Die, one is untrained with lasting Pain, one has Navigation. For the untrained one, does the reminder give the number the app rolls?
- [ ] Take Massive damage and then ordinary damage on paper, for a mortal and for a Vampire, and do the same in the app. Same Pain penalty?
- [ ] Does `PS3 1`'s fixture really install its chrome? This order's first try didn't: its character was an Arcanist, who can't have powered parts, and every row passed.
- [ ] Look for a part of a check that isn't in Primary, Synergy, Rank or Mods. Switch each kind on and compare.
- [ ] Break the word-counting: the widest letters, a trait with 2,000 letters of notes, a written-in Major of 2,000, an emoji, Japanese. Is anything cut, or a page over?
- [ ] Every page in portrait beside the same one in landscape, blank and filled. Is anything on one and not the other?
- [ ] A wrecked character's pencil list against the paper, line by line. Is there a labeled place for each?
- [ ] Milestones: Long-Lived, a GM's extra, an archetype's Major, a written-in one, one that names a power, one from an archetype you've left.
- [ ] Notes: every word, once, in order, with lists and without. Then compare with the Notes tab.
- [ ] The blank file, opened on its own and printed, beside the app's blank.
- [ ] Play from the paper: fire four rounds, take a hit on the vest, train a new Skill. Is there a place for each, and does the page tell you what to do?
- [ ] Background graphics off and on, Letter and A4. Safari, Firefox and a real printer: say plainly whether anyone looked.
- [ ] Print a character on `main` and on the PR. Nothing went missing.

## 15. Handing it over

The two prompts in `docs/WORK-ORDERS.md`, with this order's path **and the part to build**. Its traps:
- **The widths in `COLW` are measured from `pages.css`.** Change a column, a font size or a padding and they're wrong, and nothing says so but `printPages`. `CW=1` on `draw.mjs` prints them again.
- **A test subject from `ps1kit` is an Arcanist.** Give it another archetype before installing chrome, and zero each part's `integrating`.
- **The page rooms are in 24px rows, and rows can be fractions.** Rounding each row up wastes a third of a page.
- **Long traits wrap differently on the first page and the second,** where the columns are narrower. The prototype fills the first, then works out the rest again.
- **A table's `tbody` for each armor piece** is what keeps its two lines together.
- **`pages.js` redraws the front page through the browser** and puts its own pages around it. Don't copy that, or its class names.
- **`.p-page` has a fixed height on the front only.** The prototype gives Skills one too, since its cards are held to the foot.
- **Nothing in the print path can measure.** The container is hidden, and the blank file is built in jsdom.
- **`draw.mjs` opens `index.html` from the worktree,** so it shows what the worktree has now, prototype on top. After the build, compare with `MAIN=1`.
