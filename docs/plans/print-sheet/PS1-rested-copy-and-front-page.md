# Work order PS1: the rested copy, the look and the front page

**Plan:** [print-sheet-scotts-look](../print-sheet-scotts-look.md), session PS1. Its §3 (the look), §4 (what prints) and §5 (the front page).

**Status:** **approved by Ken, 2027-01-01,** both parts, with portrait first (PQ24). Drafted by Claude (Opus) on 2026-12-31 and revised with the team's answers on the mocks. The look is settled: Ken and Deighton said to build from part 2.5 of the team's page, and Ken, Deighton and Scott all picked **both portrait and landscape** (PQ23).
**Two parts, two PRs.** Each has its own builder and review.
- **Part A, the rested copy.** Waits on nothing once this order is on `main`. No answer on the look can change it.
- **Part B, the look and the front page, both ways up.** Waits on Part A and on the DUR rename, its own small order (PQ17). Nothing about the look is still open.

**Branch:** the builder's own, cut from `main`.
**Runs beside:** anything that stays out of `print.css`, the print half of `src/ui/sheet.js` (`pLine` to `pNoteCardsHtml`) and `engine.js`'s `copyCharacter`.
**Tier:** Rule or shape. **Players see both parts.**

**See it:** open [`PS1-screens/front.html`](PS1-screens/front.html). Dex, blank, and Dex with a trait whose Pain never goes away, in portrait and then in landscape. It draws the background and the cards the way Part B will, and prints as six pages, three upright and three sideways.

**Pre-flight:** against `38b5bbc7`, app 0.128.1. Part A's copy and list were prototyped in the real app, and every test file that prints was run on them. The dialog wasn't built. Part B's front page and its drawing methods were tried in Chromium. Findings:
- **The mock cleared too much.** It emptied `trackers.panel`, which is also where a Custom character's pool **size** is kept, so a 14-point SFR pool would have printed with no maximum. Clear each entry's `value` and keep its `max`.
- **"No Pain" isn't quite right.** Terminal Disease, and Phantom Pain when it's permanent, hold a character at Pain Level 1 for good. The rested copy keeps that, and the totals include it, so the page has to say so.
- **A Werewolf printed while shifted would lose Claws and Fangs,** since the rested copy is Human and the forms card isn't until PS2. So Part A adds a small **Forms** table to the archetype page.
- **The mock measured each card in a browser to draw its bevelled outline.** The app can't: the sheet is a string, built in a hidden container, and in jsdom for the blank file. A `border-image` draws the same outline at any size, and its filled center gives the see-through white.
- **Both survive background graphics being off:** a `border-image`, and an image in `::before`'s `content`. The image takes its size from the SVG's own `width` and `height`, so they have to be 1056 and 816 (it says `100%` today).
- **With `@page` margin 0, a page that runs over starts at the very edge of the second sheet,** where printers can't reach. `box-decoration-break: clone` on the page and its cards gives the second sheet its margin and closes the card on both.
- **The front page holds four attacks, not more.** One carried weapon with a power's marks ran 16px over, seven ran 161px. Long names, long looks and the armor with the most features all fit.
- **The Condition tick list can't go before "What Conditions Do" arrives,** or the names are nowhere on paper. The plan had that card in PS3. It's in Part B now.
- **Scott's background is already in `print.css`,** byte for byte the file he exported.
- **LUCK has no icon,** and adding one to `shadows-icons.js` changes nothing on the screen sheet: its stat cells ask for the Stats, TOL, WILL and SAN.
- **What broke with Part A in:** ten tests. Nine encode the old rule (§13). The tenth, `O1`, was the prototype's own fault: it refuses a second writer of `trackers.san.loss`, so the copy takes a new character's whole `san`.
- **Everything on the pencil list has a reader already.** On the sample table it's short: Hollis has 5 of 45 HP and Pain Level 3, Juno has 29% SAN, Kit has nothing. A wrecked character has about 30 lines.
- **Maintenance mends all of chrome's trouble:** it clears Fried and Rejected and counts Integration down. So by Ken's rule those print clean too. Scrapped armor can't be repaired, so it prints.
- **A toggle's first option and no stored option mean the same thing** (`toggleCurrent`), so the copy deletes the stored one. Writing "Human" made two rested copies of one Werewolf differ.
- **The number in a Health Level box is wrong on today's sheet, and was in the mock** (Scott). It printed −1 to −9, a count of the box. It's meant to be your Pain penalty, which is 0 0 −1 −1 −1 −2 −2 −2 −3 −3. **Traits change it,** so it can't be a fixed row: with Pain Tolerance it's 0 0 0 0 0 −1 −1 −1 −2 −2, with Pain Sensitive 0 0 −2 −2 −2 −3 …, and a Vampire feels only Withering. Tried through `painState`, which already knows all of it.
- **Portrait and landscape are one page, laid out twice** (2027-01-01). `front.html` has the same HTML for both, byte for byte: only a class on the page differs, and CSS places the cards. No row moves between blank and filled either way.
- **One print can hold both sizes** through named `@page` rules, as the table and skims pages already do. Chromium made each page its own size.
- **Portrait costs no extra paper.** Today's other pages, put on a portrait page of the new size, print the blank sheet and the sample five on 4, 4, 4, 4, 4 and 5 sheets, against 4, 5, 6, 5, 4 and 5 on `main`.
- **Next free decision on `main`:** 416.

**Carried over** (from SK4's review):
- Rules read on paper can be read two ways. Have someone play from the page alone (§14's checklist).
- The prototype and the order must agree. **If `front.html` and this order differ, stop and say so.**

---

## 1. Goal and Done when

You print because you're about to play without the app. The page is right about the character, starts clean, and looks like Scott's.

**Part A is done when:**
- A hurt character prints exactly what the same character prints rested, whatever is going on when they press Print.
- Every place for something that changes in play is blank and labeled: current HP, WILL, TOL, LUCK and SAN, each Health Level, Conditions, Death Marks, armor's current Integrity, charges left.
- After printing, the app lists what this character has right now that the paper leaves blank. Nothing to write in, no list.
- The number in each Health Level box is the penalty you take there, for this character.
- Printing changes nothing on the character and leaves no Undo.
- A Werewolf's Claws, Fangs and shifted Stats are on paper, whichever form they printed from.

**Part B is done when:**
- It prints in portrait or landscape, with the same things on each page.
- Every page has the new look with background graphics **off**, and nothing you need is in the background.
- The front page is one page either way up, blank or filled, for every character the tests make.
- No row or box moves between a blank front page and a filled one.
- Every sheet of paper says whose it is, a run-over sheet excepted.

## 2. Tier, versions, numbers

- **App:** Part A a patch (a wrong number, fixed). Part B a minor.
- **Game data, character, table, pack: no bump.** No computed value or choice moves (68). `group` on a Stat is presentation, and no saved file changes.
- **Decisions:** Part A one, **N**. Part B one, **N+1**, or the next free when it's built. **Flags:** none.

## 3. Decisions, drafted in full

```
N. **The printed sheet is the character, rested: what passes is never printed, and each has a labeled place to write it.**
     *<date> · Ken + Claude · Touches: restedCopy, TRACKER_KINDS, formsOf, renderPrintView, trackers, panelData toggles, Pain, Conditions, Death Marks, damage, SFR, LUCK, Exhaustion, current SAN, Integrity, charges, Health Level boxes, painLadder, chrome's faults, pencilList, Pencil these in, Forms, the blank sheet, Decision 89, Decision 96, Decision 329*
     - **Decided:** `renderPrintView` reads `Engine.restedCopy(ch)`: a copy with everything the character can get back put back. Damage, Conditions, pools, SAN, armor Integrity, charges, chrome's faults, timers, running powers, a shifted form,
       a broken Code and temporary Aberrations are all cleared. What can't be got back prints: scrapped armor, a permanent Aberration, Pain a trait holds. After a print, `Engine.pencilList(ch)` names what was left blank and what it is now.
       Every key of `trackers` is named as lasting, passing or part of each, and a test fails on one that isn't.
       A Health Level's box shows the Pain penalty there (`Engine.painLadder`), beyond what the totals already include.
     - **Why:** Ken (2026-12-31): the sheet and the app match exactly on the character, and nothing passing prints. A total with Pain in it stays wrong on paper after the Pain is gone.
     - **Rejected:** subtracting Pain and Conditions as it prints (arithmetic in the print path, 89); printing today's state beside the rested one (two numbers for one thing); asking each time (a question whose answer is always the same); printing wear as it stands (this order's first draft: Ken, armor can be repaired).
     - **Replaces:** Decision 96 in part: a filled print no longer ticks the active Conditions.
     - **Revisit if:** players print in the middle of a fight to carry on by hand.
     - **Built:** app …; PR #…, log entry <date>.
N+1. **The printed sheet takes Scott's look, in portrait or landscape: one set of pages, two layouts, drawn so they print with background graphics off.**
     *<date> · Ken + Scott + Deighton + Claude · Touches: print.css, @page, PRINT_LAYOUTS, portrait, landscape, Print sheet, renderPrintView, pHead, p-page, p-card, stats.group, stat badges, LUCK icon, SHADOWS_ICONS, the front page, Attacks, Conditions, What Conditions Do, Health Levels, the TAG's bars, dist/shadows-blank-sheet.html, Decision 89, Decision 94, Decision 96, Decision 320*
     - **Decided:** Every page is a letter sheet, portrait or landscape, with no page margin and 24px of its own. The HTML is the same for both; a class picks the layout. Cards are a `border-image`, the background an image in `content`, the wordmark text. The front page is Stats, Character Info, Combat Skills,
       four attacks, Conditions to write in, Health Levels and Defense. Pain Level and Death Marks are boxes, and HP now, IP, CRANK and Çredits have room for a new number. A Skills-page card says what each Condition does. A Stat's badge is colored by its `group`. The name, or a line to write it on, the TAG and the versions are on every page. Portrait prints unless landscape is asked for.
     - **Why:** browsers drop CSS backgrounds unless the player ticks a box, which lost 94's frame and turned its white titles gray. Portrait suits a binder, landscape is Scott's own, and all three of the team asked for both.
     - **Rejected:** asking players to tick it; a second set of pages for portrait (two sheets to keep the same); reading the way up from the browser's own print window (it can't be relied on once a page names its size); Scott's files as they are (fixed boxes, old rules); an outline measured by script (nothing can be measured where the sheet is built); Cerulean Nights (licensed; PQ1).
     - **Replaces:** Decision 94 in part (the frame, solid bars, spine and one-corner chamfer, and landscape only) and Decision 96 in part (the front page's tick list).
     - **Revisit if:** Scott draws a new set, or a browser stops printing `border-image`.
     - **Built:** app …; PR #…, log entry <date>.
```

## 4. Questions for Ken

| # | Question | Default |
|---|---|---|
| **PQ14** | Damaged armor and used-up charges: do they print as they are? | **Answered. Ken, 2026-12-31: no, armor can be repaired.** Its current Integrity is a blank over the maximum, and the pencil list has the number. The same rule covers charges, SAN and chrome |
| **PQ15** | Which four attacks are on the front? | **What you carry first,** then the archetype's own and chrome weapons, then natural attacks. All of them are on Loadout. Approved with the order, 2027-01-01. The other way is Main's order, where a Strigoi's bite, claws, fangs and fists fill it and the gun is missing |
| **PQ24** | Which way up prints unless you ask for the other? | **Answered. Ken, 2027-01-01: portrait.** All three asked for both, so one has to come first. Portrait fits a binder, and the sample characters take fewer sheets. Until PS4's dialog, the sheet's menu has two entries, **Print sheet** and **Print sheet, landscape**. Everything else (Home's blank, a seat's Print, Ctrl+P and the blank file) prints portrait |
| **PQ16** | May Part A be built now? | **Answered. Ken, 2027-01-01: yes.** It fixes wrong numbers, and nothing about the look touches it |
| **PQ17** | Scott wants INT changed to **DUR** on Defense and Loadout, since INT is Intelligence. Is Durability adopted? | **Answered. Ken, 2026-12-31: yes.** Everywhere, as its own small order before Part B: the app says Integrity in about 120 places and the book in about 40 files, so a sheet that alone says DUR would name something you can't look up. The book is Ken's to change. No id moves (`integrityLoss` stays). If Part A lands first, its words say "Integrity" and the rename moves them with the rest |

**Settled here, so you can object:**
- **SAN's Current is blank** (Ken, on the mocks: it "can go down session to session").
- **Fried, Rejected and still-integrating chrome print as working parts,** and a broken Code as kept. All of them are on the list.
- **What you own prints as you own it:** how many grenades, a part-used magazine in your gear, Çredits, CRANK. Those are belongings, not wear.
- **The list follows a cancelled print too.** A browser doesn't tell a page whether you printed, so the words don't claim it.

## 5. The assumption sweep

**Part A**

| What changes | True today (where) | True after | Readers, renders, text that points at it |
|---|---|---|---|
| The character print reads | `S.ch`, or the seat's copy, as it stands (`renderPrintView`, `sheet.js`) | A rested copy, made in `renderPrintView`'s first line | Its callers all pass through: `fillPrintSheet` (**Print sheet**, the seat's **Print**, `beforeprint`, Home's blank) and `buildBlankSheetHtml` with `null`. The skims' pages and table pages don't use it |
| Skill, attack and maneuver totals | Include Pain, Conditions, the form, held spells and running powers | Include only what lasts | On the sample table, all 36 checks move for Dex (Pain 1) and Hollis (Pain 3), and none for the other three |
| A row's power marks | A running power's mark prints | Gone, unless it's always on | `pFeatures`; `phone-check`'s L5b Draugur case, whose budget is "at most" |
| WILL, TOL, LUCK, SAN "Current" | WILL and TOL print their maximum again, LUCK what's left, SAN the current one | Blank | `pStatsHtml` |
| Armor's Integrity on Loadout | "7 / 10", "Compromised", "scrap" | A blank over the maximum ("__ / 10"), and "scrap" | `pArmorRows`. RES is struck through only for scrap. Defense's Int column prints the maximum (`pDefenseHtml`) |
| Charges | "2/5 charges" | "__/5 charges" | `pGearRows` |
| Chrome's faults | "fried", "Rejected", "Integrating: half strength", halved NCI numbers | None of them; the NCI's full numbers | `pCyberwarePage` |
| A broken Code | The Ancient Weapon is off, with its words | On | `pOwnWeaponRows` |
| The number in a Health Level box | −1, −2 … −9, counting the boxes | The penalty at that box: 0 0 −1 −1 −1 −2 −2 −2 −3 −3 for most | `pHealthHtml`'s `label`. The note about border weight goes: "The number in each box is your Pain penalty there." The live track has no such numbers (`hlTrackHtml`) |
| Current HP, the ladder | What's left; "×" and "—" for lost levels | A blank line; each level is a blank over its HP ("__/5") | `pHealthHtml`, `hlCells`. The `.gone` and `.massive` rules in `print.css` have no reader left: take them out |
| The Pain note | Your Pain Level when you have one | "Totals already include Pain Level 1 (Terminal Disease)." when some lasts, else the note about the bands | `painState().level` and `.painSources`, from the rested copy |
| The Conditions list | Ticks what's active, names the body part, fills Death Marks | Always blank | `pConditionsHtml`; `.p-box.on` in `print.css` goes. The blank list is Part B's to replace |
| Weapons, for a Werewolf | Claws and Fangs only while shifted | On the archetype page, always | `Engine.naturalAttacks` for Loadout is Human form's |
| The engine's exports | `copyCharacter` | And `restedCopy`, `pencilList`, `formsOf`, `painLadder` | Test `327: a copy reads the same as its original` runs every one-argument export: `restedCopy` returns a character with its TAG, so it joins that test's `skip` |
| After a print | The page as it was | **Pencil these in**, for a character with something to write | `printSheet` (the menu, a seat's Print) and `beforeprint`'s character branches (Ctrl+P, 329). **Not** the blank sheet, a table page or the skims. `print.css:19` already hides `#modal` on paper |

**Part B**

| What changes | True today (where) | True after | Readers, renders, text that points at it |
|---|---|---|---|
| `@page` | One rule: letter landscape, 10mm | Two named pages, `sheet-port` and `sheet-land`, both margin 0 | `@page table` and `@page skims` name their own size and margin. `skimsPaper` holds the second. **Check a table page by hand** |
| `renderPrintView(ch)`, `fillPrintSheet(ch)`, `printSheet(ch)` | No layout | A second argument, the layout, portrait unless given | Callers: the sheet's menu (`app.js:44, 58`), a seat's Print (`gm.js:5681`), Home's blank (`wizard.js:1607`), `beforeprint`, `buildBlankSheetHtml`. Only the menu's second entry passes one |
| The sheet's menu | **Print sheet** | And **Print sheet, landscape**, under it | Tests press the first `[data-print]`: keep Print sheet first |
| `.p-page` | 720px at least, frame and texture as CSS backgrounds | 1056 by 816 or 816 by 1056, padding 24, the art in `::before`'s `content` | Tests find Loadout as the third `.p-page`: keep the order. `dist/shadows-blank-sheet.html` shows it on screen: give it a gray ground and a gap between pages |
| `pHead` | Wordmark, versions, name and TAG across the top of every page | Portrait: wordmark and identity strip across the top of every page. Landscape: both at the bottom left of the front and Skills, a strip along the foot of the others | `.p-intake` is read by `smoke-roster` (the TAG, "Ghost TAG", the bars, no button): keep the class. 320's floor is 83.5pt wide for the bars |
| Section bars, the spine, `p-frame` | Solid violet and magenta | Card headings. `p-frame`, `p-tabstrip` and `p-section`'s fill go | `build.test.mjs` looks for "Health Levels" in the blank file |
| Conditions | Ticks under Stats | Six blank lines, Pain Level 1 to 3, Death Marks | `smoke-sheet-play-hits`' print test. The words "Skills page" need the new card there |
| Skills page | Two tables | The same tables in cards, and **What Conditions Do** under the shorter column | `D.conditions[].short`, already in the data. Sums and TOTAL stay PS3's |
| `D.stats[]`, and TOL, WILL, SAN in `D.derived[]` | No `group`. LUCK is in neither list | `physical` BOD, REF, MOB, TOL; `mental` INT, TECH, SAN; `social` COOL, MAG; `spiritual` EMP, WILL, LUCK (PQ19: Deighton's, Ken yes) | Decision 135's guard wants a reader: the badge's class |
| `SHADOWS_ICONS.stats` | No LUCK | A d10, drawn for this | `iconSvg("LUCK")` returns "" today and has one caller, print |
| Text about the look | `print.css`'s header, `PRODUCT.md:108, 132, 134`, `DESIGN.md:169`, STATE's "Known defects" | True again | `git grep -n "frame-texture\|not yet approved"` |

## 6. Read first

- `CLAUDE.md`: constraints 1, 5, 7, 8, 9 and 10. `docs/VOICE-APP.md`.
- The plan's §3 to §5. Decisions 89, 94, 96, 100, 135, 153, 290, 304, 320, 329, 415.
- `engine.js`: `newCharacter`'s `trackers`, `migrate`, `copyCharacter`, `archPanels`, `panelStore`, `storedMax`, `toggleCurrent`, `hasForm`, `formView`, `painState`.
- `sheet.js`: from "Print view" to `pNoteCardsHtml`. All of `print.css`. `buildBlankSheetHtml`. `phone-check.mjs`: `printFloors` and `skimsPaper`.

## 7. Out of scope

- The print dialog, extension pages and Noir (PS4). The choice of way up is only the menu's two entries here. Spells, milestones and the archetype pages, beyond Part A's Forms table (PS2). The Skill sum, Loadout's layout and short trait text (PS3).
- The silhouettes, which come with PS2. **Nothing from the team's folder goes in the repo.**
- The live sheet: no icon color (PQ5), no change to any number on screen.
- The GM's table pages and the skims' pages.

## 8. The shapes

**In `engine.js`, beside `copyCharacter`:**

**`TRACKER_KINDS`**, exported: every key of `newCharacter().trackers`, and what the rested copy does with it.

| Kind | Keys | The copy |
|---|---|---|
| `passing` | `san`, `damage`, `massiveLevels`, `witheringDamage`, `conditions`, `sfr`, `heldSpells`, `interventions`, `chrome`, `timers`, `uses`, `encounter`, `running` | Gets a new character's value |
| `lasting` | `credits`, `crank`, `adjustments` | Kept |
| `part` | `luck` | `spent` is 0, `bonus` kept |
| `part` | `aberrations` | Only the permanent ones |
| `part` | `panel` | Each entry's `value` is 0, everything else in it kept |

**`restedCopy(ch)`** → a new character, through `migrate()` as `copyCharacter` does. Total on anything, and never writes the one passed in. It also:
- deletes each toggle panel's stored option, which is its first one: Human, Kept;
- sets each weapon's `roundsSpent`, each armor piece's `integrityLoss` and each gear row's `chargesUsed` to 0;
- takes `integrating`, `spent`, `rejected` and `postOp` off each `cyberware` row, as Maintenance does;
- keeps everything else, the TAG, `scrapped`, `qty` and `roundsLeft` among it.

**`pencilList(ch)`** → `[{ page, what, now }]`: what the rested copy left out, in the order the pages print. `page` is `front`, `loadout`, `archetype` or `chrome`. Total, and never writes `ch`. Every line comes from a reader the sheet already uses:

| Page | Lines |
|---|---|
| `front` | Current HP and Massive (`hlState`), Withering, Pain Level when it isn't the rested one, each Condition with its body part and Death Marks, LUCK, SAN, timers with rounds left |
| `loadout` | Armor's Integrity, rounds spent, charges left |
| `archetype` | Each tracker panel with a count, SFR and Exhaustion among them; a toggle off its first option; temporary Aberrations; limited uses spent; held spells; running powers; Interventions waiting |
| `chrome` | Each part integrating, Fried, Rejected or due its first check; EMS spent; Aux; parts that are on |

**`formsOf(ch)`** → `[]`, or one `formView` for each toggle option that `hasForm`, computed as if it were on. Never writes `ch`. Each has `name`, `summary`, `weapons` and `endsText`.

**`painLadder(ch)`** → `{ boxes: [n, …], only }`: one Skill penalty for each Health Level, as if that many were lost to ordinary damage, **less the penalty the rested totals already include**. It asks `painState` once a box, so traits and immunity count without being named. For a character immune to ordinary pain, the numbers are Withering's and `only` says so ("Withering damage only"). With no character: the plain row, from `painLevels`.

**No archetype, panel or option is named in code** (135).

**Part B's layouts:** `PRINT_LAYOUTS`, in `sheet.js`: `portrait` and `landscape`, each with the class its pages get. An unknown one is portrait. No other code asks which it is: the renderers write the same HTML, and `print.css` does the rest. That's the rule that keeps two layouts from becoming two sheets, and test 21 holds it.

**Part B's data:** `group` on each `D.stats` entry and on TOL, WILL and SAN in `D.derived`. LUCK is in neither, so the builder puts its `group` where its other data is. An unknown or missing one gets a neutral badge.

## 9. The UI

### Part A, on today's pages

- **`renderPrintView(ch)`** starts by taking the rested copy. Nothing else in the print path clears or subtracts.
- The changes of §5's table. **The filled page and the blank one have the same boxes in the same places.**
- **Forms**, on the archetype page after Baseline Traits, only when `formsOf` has one: a row a form, its name, then its `summary`, each natural weapon with its check and damage ("Claws 1d10+20, 22 (BOD+8)"), and `endsText`. Heading: "Forms. The rest of this sheet is your unshifted self."

- **Pencil these in**, a dialog (`openModal`) once the browser's print window closes, when `pencilList` has anything.
  - Title: "Pencil these in". First line: "These change in play, so they print as blanks. Copy them onto Dex Villanueva's sheet." A character with no name gets "your sheet".
  - Then the lines under a heading for each page, "Front page", "Loadout", the archetype's name and "Cybernetics": "Current HP" and "39 of 50". One button: **Done**.
  - It reads the character that was printed, once, when the print starts. It opens on `afterprint`, or on the next press or key where that never comes, as `printSkims` does, and never twice for one print. If another dialog is open, it waits for that one to close.
  - Focus goes back where it was. It fits a phone and scrolls.

### Part B

**`front.html` is the reference** for sizes, type and color. Measured, in CSS px. Portrait is a page of 816 by 1056, landscape 1056 by 816:

| Card | Portrait: left, top, width, height | Spare | Landscape: left, top, width, height | Spare |
|---|---|---|---|---|
| Stats | 24, 526, 256, 506 | 25 | 24, 24, 312, 630 | 26 |
| Character Info | 24, 80, 768, 150 | 6 | 360, 24, 672, 150 | 6 |
| Combat Skills | 24, 238, 768, 106 | 4 | 360, 184, 672, 106 | 4 |
| Attacks | 24, 352, 768, 166 | 5 | 360, 300, 672, 166 | 5 |
| Conditions | 288, 526, 504, 142 | 5 to 14 | 360, 476, 672, 112 | 4 |
| Health Levels | 288, 676, 504, 146 | 15 | 360, 596, 208, 198 | 13 |
| Defense | 288, 830, 504, 202 | 6 | 576, 596, 456, 198 | 2 |

Conditions has the least to spare in portrait when its note names a lasting Pain ("Totals already include Pain Level 1 (Terminal Disease)"), which takes two lines there.

- **Same cards, same order in the HTML, both ways up.** The portrait and landscape rules in `front.html` sit together at the end of its CSS, under "One set of HTML, two layouts".
- **The name.** Filled: the character's name, the TAG's bars and number, and the versions. Blank: a **Name** line about 0.3in tall, across the left column in landscape, 4in long along the foot of a landscape page without one, and at the top right in portrait.
- **Character Info.** A taller **Name** line with **Player** beside it. Player always prints blank: the app keeps no player's name.
- **Numbers that change.** IP Available, IP Spent, CRANK and Çredits print as the number, an arrow and a line ("6100 → ____"), and as one line each on a blank. **HP now** is a box beside Total HP, always blank.
- **Art behind writing.** Cards are 88% white, so what you write stays clear of the background.
- **Drawing.** The outline and white fill: one 48px SVG as a `border-image` with a 16px slice, `fill`, stretched. The background: `--p-texture` with `width="1056" height="816"`, as `content` on `.p-page::before`, and a turned copy at 816 by 1056 for portrait. To keep `print.css` small, try one copy with a CSS transform first (the mocks did that). No `background` holds anything that matters.
- **Pages.** The front has a fixed height. The others are at least a page tall and may run on. The page and its cards have `box-decoration-break: clone`, with the `-webkit-` form too, and a table's header repeats.
- **Fonts.** Chakra Petch by name, never `--display`. Oxanium for the big numbers, Inter for the rest.
- **Rows.** A row's height is fixed, and only text that wraps may grow it (Ken, 2026-12-31). On the front page nothing wraps in a table.
- **Attacks.** The first four, in PQ15's order, a line each. Special holds the weapon's tags, not a power's marks, and ends in "…" if it doesn't fit. Loadout has every one in full. With more than four, the heading reads "Attacks: 4 of 7, the rest on Loadout".
- **Long text.** A name, archetype or look that doesn't fit its line ends in "…". The identity strip has the whole name, over two lines if it needs them.
- **Conditions.** At the right of the boxes, a small line: "Totals already include Pain Level 1 (Terminal Disease)" when that's so, else "What each Condition does: Skills page".
- **Health Levels.** As many cells as the character has, ten on a blank. The number at the foot is `painLadder`'s, and `only` prints under the heading when it's there. Each has a small corner box, for the level you're on. "Pain 1" to "Pain 3" mark where this character's penalty steps up, so with Pain Tolerance they start later.
- **Skills page.** What Conditions Do lists every Condition with its `short` text, then: "Totals leave out Pain and Conditions. Take them off as you play." For lasting Pain the second line is the front page's.
- **The other pages** keep their tables and their words, in cards under the new headings.

**Voice.** Labels are tool voice. No new line is story.

## 10. Worked examples, as named tests

**Part A**, in `tests/engine.test.mjs`:
1. **`PS1 1: every tracker says whether it lasts`**: `TRACKER_KINDS`' keys equal `newCharacter().trackers`'. Fails on a key added later.
2. **`PS1 2: a hurt character rests to the same character`**: from the sample table and one character per archetype, set **every** passing thing. `restedCopy` of it equals `restedCopy` of the untouched one.
3. **`PS1 3: what lasts is kept`**: a Custom SFR pool of 14 with 5 spent reads 14 and 0 spent. Scrapped armor, a part magazine, quantities, `luck.bonus`, `adjustments`, Çredits and a permanent Aberration are all as they were.
4. **`PS1 4: Pain that never goes away stays`**: Terminal Disease rests at Pain 1, and so does permanent Phantom Pain. Temporary Phantom Pain rests at 0.
5. **`PS1 5: restedCopy and formsOf are total and write nothing`**: junk of every kind, and the input is byte for byte the same.
6. **`PS1 6: formsOf`**: Dex has one, with Claws 20 and 22 and Fangs 20 and 24. A character with no form has none, whichever form they're in now gives the same answer.

In `tests/smoke-sheet-print.test.mjs`, a new file:
7. **`PS1 7: hurt or rested, the same page`**: `renderPrintView` of each pair in test 2 is the same string.
8. **`PS1 8: each printed number is the sheet's own, rested`**: every Skill's check and every attack equals the engine's for the rested copy.
9. **`PS1 9: printing leaves the character alone`**: through the menu, a seat's Print and `beforeprint`: the saved entry, the audit and Undo don't change.
10. **`PS1 10: the current boxes are blank`**, filled and blank alike: SAN, Integrity and charges too. Every Condition at once ticks nothing.
11. **`PS1 11: a Werewolf's form is on paper`** from either form, and nobody else has the table.

**The boxes**, in the engine file:
- **`PS1 11b: a Health Level box is the penalty there`**: for each box, a character with that many Health Levels lost has a Skill check lower than the rested one by exactly the box's number. For no traits, Terminal Disease (…−2 −2 at the end, since one is in the totals), Pain Tolerance, Pain Sensitive and a Vampire, where it's Withering.

**The pencil list**, in the engine file (12, 13) and the new one (14, 15):
12. **`PS1 12: whatever the rested copy clears is on the pencil list`**: set each thing §8 clears, one at a time, and the list gains a line that names it. `encounter` alone is let off, with its reason: it marks that a fight is on. A rested copy's own list is empty.
13. **`PS1 13: the list's numbers are the sheet's`**: Hollis reads "5 of 45" and Pain Level 3, Juno "29%", Kit has none.
14. **`PS1 14: the list opens after a print`**, once, from the menu, a seat and `beforeprint`, and not for a blank sheet, a table page, the skims or a character with nothing to write.
15. **`PS1 15: a hostile name in the list is text`**.

**Part B**, same file:
16. **`PS1 16: the front page is the same shape blank and filled`**: the same cards, rows and boxes.
17. **`PS1 17: four attacks, what you carry first`**, with the heading's count, and all of them on Loadout.
18. **`PS1 18: every Condition is on the Skills page`**, read from the data.
19. **`PS1 19: whose page is it`**: every `.p-page` has the name, the TAG's bars and number and both versions. A blank one has a line for the name.
20. **`PS1 20: a Stat's badge follows its group`**, and an unknown group draws a neutral one.
21. **`PS1 21: portrait and landscape are the same page`**: for blank, the sample five and one character per archetype, the two renders differ only in the page's class. Print sheet gives portrait, its second entry landscape, and an unknown layout portrait.

## 11. Tests beyond the examples

- **Hostile:** a name, a build and a weapon of `<img onerror>` print as text, on the strip too.
- **`build.test.mjs`:** no rule for `#printSheet` puts text on a filled `background` (Part B).
- **`phone-check`, Part B:** `printFloors` prints as a player does (`preferCSSPageSize`, background graphics off), and its budgets are what each case prints on `main`. Every case runs both ways up, with the same budget. A new pass, **`printFront`**: both ways up, for blank, the sample five, seven carried weapons, an 80-letter name and the armor with the longest features: the front is one page,
  no card's content passes its bottom, and every row's top and height match the blank's. It also prints a Loadout that runs over and checks that nothing on the second sheet is within 24px of the edge.

**Mutation-test:** drop each `passing` key in turn (2); empty `panel` whole (3); keep a temporary Aberration (4); skip the copy and clear `ch` itself (5, 9); take out `restedCopy` in `renderPrintView` (7); reverse the attack order (17); drop a line from `pencilList` (12); open the list on both `afterprint` and the press (14); let a Skills cell wrap (`printFront`).

## 12. Steps

**Part A**
1. `git submodule update --init private`; `npm run test:fast`. Run `phone-check`'s `printFloors` on `main` and keep its page counts.
2. Tests 1 to 15, failing.
3. The engine's five. **Commit.** The print path, Forms, and the dead CSS. **Commit.** The dialog. **Commit.**
4. The nine expected breaks (§13), each moved to the new rule.
5. Print the sample table's five, before and after, and read them side by side.
6. Mutation tests. Then the pre-push tests, `test:sheet`, and `phone-check`.

**Part B**
1. As A's step 1. Tests 16 to 21 and `printFront`, failing.
2. The two layouts and their class, page, background, cards, headings and strip on every page. **Commit.** The menu's second entry. **Commit.**
3. `group`, the badges and the d10. The front page. **Commit.**
4. What Conditions Do. The blank file's screen look. **Commit.**
5. Print to PDF with background graphics off, both ways up, on Letter and A4: blank, the sample five, and a Loadout that runs over. Put the front beside `front.html`.
6. A GM's table page and the skims' two pages, printed before and after: the same.
7. Mutation tests, the pre-push tests, `test:sheet`, `browser-check` (the build's output changed) and `phone-check`.

## 13. Stop and ask

**Stop if:**
- a character's own number would have to be worked out in the print path;
- a tracker fits none of the three kinds, or something not in §8 turns out to change a printed number and pass;
- a character prints on more sheets than on `main`, in either part or either way up;
- a renderer would have to know which way up it is;
- the front page won't hold what §9 lists at those sizes, or `front.html` and this order disagree;
- a table page or the skims' pages change;
- Part B is started and the DUR rename hasn't merged.

**Not a stop, in Part A:** these nine encode the old rule. Move them, don't loosen them.
- `Print: a Werewolf in form prints its claws and fangs`: Loadout has Fists, the archetype page has the form.
- `the print sheet carries a Conditions box, blank and filled`: nothing is ticked.
- `Q5 5` and `Q5 5c`: they get below zero through Pain. Give them a character who is below zero at rest, so they still test the minus sign.
- `Print: a Draugur's Ancient Weapon follows…`: a broken Code prints as kept, and is on the list.
- `CH2a: print gives chrome a page of its own`, `CH5 16`: Integrating and Rejected are on the list, not the page.
- `the print sheet fills Defense and an Armor table…`: Integrity is a blank over the maximum.
- `327: a copy reads the same as its original`: `restedCopy` joins its `skip`.

**Not a stop, in Part B:** tests that look for `p-card-head`, `p-section` or the tick list, and the version literals.

## 14. Close-out

The `close-the-session` skill, *Rule or shape*, for each part:
- **A:** decision N, 96 marked superseded in part. Changelog, **The Sheet**, **Fixed**: "**Printing while you're hurt.** The printed sheet no longer counts Pain, Conditions or anything else that passes. It prints you rested, with blank spaces to track the rest by hand. Then it lists what to pencil in: current HP, armor damage, charges and the like."
- **B:** decision N+1, 94 and 96 marked superseded in part. Changelog, **The Sheet**, **Look and feel**: "**A new printed sheet.** Scott's look, on every page. Print it in portrait or landscape. The front page has your attacks and room to write in Conditions and your current HP, and it prints right without turning on background graphics."
- STATE's print lines and row, `PRODUCT.md` and `DESIGN.md` as §5 says, the plan's PS1 row, a log entry and a `shipped.md` row.
- **PR titles:** `PS1 A: print the character, rested (Decision N)` and `PS1 B: Scott's look and the front page (Decision N+1)`. Attach the PDFs' pages as pictures.

**Review checklist:**
- [ ] Build your own wreck: every Condition, all damage kinds, a form, running powers, timers, an encounter, Aux on, held spells. Print it and its rested twin. Any difference is a finding.
- [ ] Grep what each printed number reads. Is anything passing kept outside `trackers`?
- [ ] Damage a character box by box on the live sheet, and read the same boxes on paper.
- [ ] A Custom character with an SFR pool and two named pools, all part spent: sizes right, nothing spent.
- [ ] For that wreck, tick each blank on paper against the pencil list. Is there a place on the page for every line? A line with nowhere to go is a finding to report, not to fix here: some places come with PS2 and PS3.
- [ ] The list on a phone, after Cancel, after Ctrl+P, and with the death prompt waiting.
- [ ] Print a character on `main` and on the PR: nothing that lasts went missing.
- [ ] Undo, the saved entry and the log after printing, from the sheet, a seat and Ctrl+P.
- [ ] **B:** play a turn from the paper alone, blank and filled: take a hit, gain a Condition, reach Pain 2, spend LUCK. Is there a labeled place for each?
- [ ] **B:** every page in portrait beside the same page in landscape: is anything on one and not the other?
- [ ] **B:** background graphics off and on, Letter and A4, in Chromium. Safari and Firefox: say plainly whether anyone looked.
- [ ] **B:** scan the TAG's bars from the rendered page with the decoder `tagbars.test.mjs` uses.
- [ ] **B:** the blank file at phone width can be read and printed.

## 15. Handing it over

The two prompts in `docs/WORK-ORDERS.md`, with this order's path **and the part to build**. Its traps:
- **`trackers.panel` holds sizes as well as counts.** It's the one that caught the mock.
- **`storedMax`, not `panel[id].max`,** is how a pool's size is read.
- **Don't test the rested copy only against a list of what it clears.** Test 2's wreck has to be built from `TRACKER_KINDS`, or a new tracker slips past both.
- **`trackers.san.loss` has one writer** (331's test). Take a new character's `san` whole.
- **`migrate()` mints ids for chrome rows that lack one,** so compare characters that have been through it once.
- **`renderPrintView` can't measure anything.** The container is hidden, and the blank file is built in jsdom.
- **`content: url()` can't be sized from CSS.** Only the SVG's own `width` and `height` do it.
- **`front.html` is the mock's markup and class names, not the app's.** Take sizes, type and the drawing rules from it, not structure. Its CSS also styles pages this part doesn't build, and has older rules that later ones override: read the computed size, not the first rule you find. It shows Dex rested, from the sample table.
- **A PDF made with `printBackground: true` hides the defect this fixes.** Print with it off.
- **Building rewrites `dist/`,** and so does a test. Don't print from it while the suite runs.
