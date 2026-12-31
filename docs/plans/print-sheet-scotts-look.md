# Plan — The print sheet in Scott's look

**Status:** rewritten 2026-12-31 for the **whole sheet** (Ken). It was a front-page restyle, proposed 2026-09-26 and never built. Ken settled Conditions, what prints and one page per archetype the same day (§9), and said to merge the plan and draft PS1's order. **The team is still answering on the mocks**, so the look, the layout and PQ12 can move; an order says which of its parts wait on that. Each session is built only once Ken approves its order. Nothing here is a decision until the session that builds it numbers it in `SCHEMA.md` §4.
**Sessions:** PS1–PS4 (§7). **Questions:** `PQ`_n_ (§9).
**Covers:** Decision 94's open item (portrait or landscape, and drawing from Scott's finished sheet), and the spells the printed sheet leaves out (§2).
**Sources:** Scott's sheets, in the team's `Core Rule Book/Character Sheets` folder, not checked in: the 2022 PDFs (Arcanist, Professional, Cyborg, Custom) and the 2026-09-23 SVGs (`landscape_2…10`, which add Vampire, Werewolf, Human and a Power Armor spread). `src/styles/print.css`; `renderPrintView` and its helpers in `src/ui/sheet.js`. Decisions 89, 94, 96, 135, 137, 153, 283, 290, 313, 320, 324.
**The mocks:** [`mock-filled.pdf`](print-sheet/mock-filled.pdf), six pages from the sample table's Dex (Werewolf), Juno (Arcanist) and Hollis (Professional, an Enforcer given eight parts of chrome for the mock) through the app's own engine, and [`mock-blank.pdf`](print-sheet/mock-blank.pdf), the blank sheet with each archetype's page and the six extension pages. They're pictures to build towards, not code. The silhouettes are left out of the checked-in copies until PQ2 clears.

---

## 1. What Scott's sheet is

A landscape set: a front page (stats, info, combat skills, attacks, Health Levels, defense), a skills page, a page per archetype with a pale silhouette behind it, and a gear, traits and notes page. White cards with bevelled corners sit on a hexagon and circuit-trace background, and the wordmark is at the bottom left.

**Use the PDFs as the reference.** The SVGs' text came out broken glyph by glyph, which is why the first draft of this plan took so little from them. The PDFs are clean, complete and all vector but the silhouettes. Vampire and Werewolf exist only as SVGs, and are good enough to read a layout from. The Human page (`landscape_4`) is a stub, four copies of Character Info, so the Professional's page is ours to design.

**We take the look, not the files.** Every box in them is at a fixed place, and some of their content is out of date (§8). Our pages stay drawn from data, so a new skill, archetype or panel still needs no app change.

## 2. What today's printout gets wrong

Checked 2026-12-31 on app 0.128.1, by printing the blank sheet and the sample table's five characters to real PDFs in Chromium.

1. **Spells don't print.** Juno's six are nowhere on paper, nor is Spell Attack, Spell Power or SFR. The archetype page prints traits, powers and vulnerabilities, and nothing from an archetype's panels.
2. **Milestones don't print.**
3. **The background and card bars vanish by default.** Browsers leave out background graphics unless the player ticks a box. This is Decision 94's "known defect": with the box ticked, the frame and texture print. White bar titles then print grey on white.
4. **With the box ticked, the frame cuts through the text**: the wordmark, the first letters of rows, the last column.
5. **Loadout spills.** Juno's leaves most of a sheet blank behind it.
6. **A total carries whatever hurt you when you pressed Print.** Dex is at Pain Level 1, so every check on paper is 1 low, and stays low after he heals.

## 3. The look

1. **Cards.** White, slightly see-through, a thin outline with bevelled corners, a centred heading over a violet rule. No solid bars, no spine, no frame. Tables have a plain header over a black line, and ruled rows with a gap between columns. **A filled row is the same height as a blank one** (Ken, 2026-12-31): a row's height is fixed, and only text that wraps may grow it. On the front and Skills pages nothing moves between the two, and a check compares them.
2. **The background** is Scott's hexagons and traces to the edge of the paper (`@page` margin 0), with everything you read or write kept at least 0.25in in, since most home printers can't reach the edge.
3. **It prints with background graphics off.** Art is drawn as an image or inline SVG, never a CSS background, and nothing readable depends on a filled background. The mock was printed that way.
4. **The fonts are ours** (Ken, 2026-12-31). The wordmark and headings are **Chakra Petch** in capitals, big numbers **Oxanium**, the rest **Inter**: all embedded already, so every machine prints the same sheet. `print.css` names Chakra Petch directly, not `--display`: that starts with Cerulean Nights, and a machine that has it installed would print a different sheet.
5. **The wordmark** is violet over a cyan offset, at the bottom left of every page with a narrow left column.
6. **Stat badges.** Each stat's glyph in a hexagon outlined in its group's color: cyan (BOD, REF, MOB), magenta (INT, TECH), violet (COOL, MAG, EMP), gold (WILL, TOL, LUCK, SAN). LUCK has no glyph in the app; PS1 draws a d10.
7. **Every page says whose it is.** Loose pages get separated, and Scott's have only the front page's name line. Under the wordmark, or along the foot of a page without one: the character's name, the TAG's bars (Decision 320) with its number, and the app and data versions. The bars have to stay scannable at the printed size.

**Noir, the black and white version** (Ken's idea and name, 2026-12-31). The same pages in the same places, with no color, background or silhouettes: boxes, lines and text. [`mock-noir.pdf`](print-sheet/mock-noir.pdf) is the filled sheet printed that way.

- **It's styling only:** one class on the print root and a block in `print.css`. No page is built twice, and the mock's row counts match the color version's, so the one-page guard covers both.
- **What it saves,** estimated from the mocks' pixels: all of the color, and 15–27% of the ink in all, depending on the page. Black goes up a little, because lines that were colored are now black. Most of what's left is the words and the write-in lines, which are drawn thinner here.
- **Nothing may depend on color.** Major milestones get a heavy hexagon and Minor ones a thin one. The stat groups lose their colors and keep their order, which is fine while they're presentation only (PQ3).
- **The wordmark is an outline**, with a transparent fill. White text prints gray when background graphics are off, because the browser darkens it.
- **The app can't choose the ink.** Some printers mix black from color unless they're told not to, so the dialog says to pick black and white in the printer's own window too.

**The one data change: stat groups.** Each entry in `D.stats` gets `group`: `physical`, `mental` or `spiritual` (PQ3). `print.css` gives each a color; an unknown group gets a neutral outline. WILL, TOL, LUCK and SAN are gold by where they sit. The names never render. No data version bump: nothing a character can observe moves (Decision 68), and code reads the key (135).

## 4. What prints: the character, not the moment

**Ken's rule (2026-12-31): the printed sheet and the digital one match exactly on the data about the character, and nothing passing is printed.** You print because you're about to play at a table without the app. From there the paper keeps track, so it starts clean.

| | What | On paper |
|---|---|---|
| **The character** | Identity, stats, skills, attacks, Health Levels and HP, TOL, WILL, LUCK, SFR and RoU at their maximums, traits, powers, spells, permanent Aberrations, gear, weapons, armor, chrome | Always printed |
| **Carries between sessions** | Milestones taken, IP, CRANK, Çredits, current SAN, notes, history, the session log | The player's choice when printing |
| **The moment** | Damage, Pain, Conditions, Death Marks, SFR and LUCK spent, Exhaustion, temporary Aberrations, a shifted form, running powers, held spells, timers, uses, the encounter | Never printed. Each has a labeled place to write it |

**How:** one engine function returns a **rested copy** of the character with the moment cleared, and every print page reads that copy through the readers the sheet uses. So nothing is subtracted in the print path (Decision 89), and a number can't come from two places. Tried in the mock: hurt, all 36 of Dex's checks were 1 low; from the rested copy they're right. The test is the rule itself: a character with every passing state set prints exactly what the same character prints rested, and each printed number equals the sheet's own for the rested one. A field added to `trackers` later has to be named as lasting or passing, or a test fails.

A Werewolf prints in Human form, with the form's changes on the archetype page. What a Maimed limb or a lost Health Level leaves is written in by hand, by the same rule.

**The print dialog.** **Print sheet** and the blank sheet open a small dialog:

- **For a character:** a tick each for *Milestones and IP*, *Çredits, CRANK and current SAN*, *Notes*, *History* and *Session log*. The first three start on, the last two off, since they add pages. Anything left off still prints its labels, with blank lines, so the layout never moves.
- **For a blank sheet:** which archetype's page to include.
- **For both: Noir** (§3), off to start with. It covers every page printed, extension pages too.
- **For both: extension pages,** blank and labeled, with a count for each (below). All start at none.
- The choices are remembered in the browser, never in the character's file. The browser's own Print uses them without asking (Decision 329). A GM's seat sheet gets the same dialog.

**The blank sheet labels every place.** Each box, line and column says what goes in it, and what the game already knows is printed: skill names with their stat badges, Health Levels with the Pain bands, the milestone ladder with Minor and Major named, what Conditions do, and the archetype's features and vulnerabilities. Nothing depends on an example, a color or having seen the app. A test walks the blank pages and fails on a write-in with no label.

**Extension pages** (Ken, 2026-12-31) are for when a page fills up at the table: *Spells*, *Powers*, *Weapons, armor and gear*, *Advantages and Disadvantages*, *Cybernetics* and *Notes*. Each is one full page of the same columns as the card it extends, with a line for the character's name, and they can be printed alone. **They are also the continuation page:** when a character's own list runs over, the app prints the same page, filled. So there's one template for each list, not two.

**Descriptions are the short version** (Ken, 2026-12-31): what it does, with no flavor text.

- **Advantages, Disadvantages and Natural Advantages** print the lines Expert mode leaves showing, from `Engine.effectTagsFor` with the held rank and picks. All 88 have them today, about 77 characters each for an Advantage against 233 in full, and 108 against 432 for a Disadvantage. Danger Sense at rank 1 prints "Sense threats within 5 feet."
- **Archetype features and origins** have no such lines. Print uses the `benefit` text and drops the `description`, which is the flavor. Where an entry has no `benefit`, or its rule sits in the `description` (Supernatural; Feral Instincts and Pack Mentality, which "never switch off"), it gets a `short` line (§6).
- **A profession** prints its Tweak's benefits, not its introduction.

**Conditions are written in** (Ken, 2026-12-31), not ticked off a list:

- **Front page:** a card with six blank lines, then **Pain Level** (1, 2, 3) and **Death Marks** as boxes, since those are counted. A Condition's body part goes on its line.
- **Skills page:** a card lists every Condition with its `short` text ("half move · −3 attack/defense"), read from `D.conditions`. That's how you know what to write and what it does. It ends with a line saying totals leave out Pain and Conditions.

## 5. The pages

| Page | What's on it | New on paper |
|---|---|---|
| **Front** | Stats, Character Info, Combat Skills as one strip, Attacks (four lines), Conditions, Health Levels, Defense | Attacks on the front; color badges; a small box on each Health Level for **the one you're on** (PQ4), and where each Pain Level starts |
| **Skills** | Combat, Utility and General as Scott's sum: TOTAL = Primary + Synergy + Rank + Mods; What Conditions Do. Stat badges sit at the **left** of their column, so a number has room beside them (Ken, 2026-12-31) | The sum, and the Condition effects |
| **Loadout** | Weapons, Armor, Advantages, Disadvantages, Gear, Notes | A place to write current Integrity |
| **Archetype** | One page (§6) | Spells, trackers, milestones |
| **Cybernetics** | Its own page, for a character with chrome that isn't a Professional, or a Professional with more than their page holds | Nothing; the new look |

**When Loadout, Cybernetics or notes run over,** blank rows give way first (Decision 290's idea, for every table), then the list runs on to its extension page (§4), filled in, with the same background and identity strip. Nothing the player has is ever cut or shrunk to fit.

**What the mock measured** (CSS px; a page is 1056 × 816, content inside 24): the front page's right column is 150 info, 106 combat, 166 attacks, 112 Conditions and 198 for Health and Defense, with 10 between. The tightest cards have 2–6px spare. **Treat the front page as full, as Decision 96 did.**

## 6. One page for each archetype

**Ken, 2026-12-31: one page per archetype, every time.** It keeps the set consistent, and it's a test of the design: an archetype that won't fit on a page has too many parts.

**The shape is the same for all of them.** On the left, the archetype's features, then its vulnerabilities if it has any. On the right, its trackers across the top, then its origin and its own list (powers or spells, which takes the space left).

**The milestone ladder moves to Loadout, beside Notes** (proposed, PQ12). Every archetype has the same ladder, so it isn't part of the archetype, and it takes a third of a page the Vampire can't spare. `mock-filled.pdf` and `mock-blank.pdf` still show it on the archetype page; [`mock-vampire.pdf`](print-sheet/mock-vampire.pdf) shows the page without it. Loadout's side of the move isn't drawn yet.

**It's drawn from `Engine.archPanels`**, one small print renderer for each panel *type*, never from an archetype's id (Decision 135). A type with no renderer prints its title and blank lines, so a new one is never silently missing. That covers a write-in archetype for free. The ladder, wherever it lands, comes from `milestones.rules`: Scott's hexagons, 5 to 50, are exactly our Minor and Major cadence.

| Archetype | On the right |
|---|---|
| **Professional** | **Profession** with its Tweak in full · **Focused Skills** · **Natural Advantages** · **Cybernetics**: the NCI's line and a table of parts, each Frame's Mods and Features under it |
| **Arcanist** | Spellcraft (Discipline ranks, Spell Attack, Spell Power) · Tolerance and Exhaustion · Origin and Aberrations · **Spells** |
| **Vampire** | Spiritual Force · The Thirst · Bloodline · **Powers** |
| **Werewolf** | Spiritual Force · Call of the Wild · Forms · Origin · **Powers** |
| **Custom** | The trackers its ticked mechanics switch on · **Powers** |

**The Professional is the human one** (Ken): what you do for a living, what you're good at, and what you've had done to yourself. The profession leads the page, because the eight of them play differently, and chrome has a place of its own there. This is the page's focus only; no rule or name moves.

**Does it fit?** Measured in the mock at 9.6–9.8px, for each profession, origin and bloodline, with the Innate and Base Powers of every power level and the longest powers to pick. Powers bought with Character Points weren't counted, so PS2 measures those too. Both columns use the short text:

| Archetype | Ladder on the page | Ladder moved (PQ12) |
|---|---|---|
| Professional | ✅ 15–18 rows left for chrome | Not re-measured; it only gains room |
| Arcanist | ✅ About 21 one-line spells | Not re-measured; it only gains room |
| Werewolf | 🔶 Over by up to 55px, above Street Level | ✅ Every origin and power level, 4–8 rows left |
| Vampire | ❌ Nearly always over, by up to 236px | ✅ All but one: a Draugur at World Coming Down with the longest powers, over by 31px |

**Short text alone doesn't save the Vampire.** With every power also cut to one line it was still over by up to 163px, so the page needs the room, not only fewer words. With the ladder moved, the last case fits too once a power's text is 190 characters or less; 8 of its 22 powers are longer today.

**`short`** is an optional line on a feature, vulnerability or power, as Conditions already have, and print uses it when it's there. The sheet keeps the full text. The mocks carry **drafts** for ten Vampire and Werewolf entries: Supernatural, Fangs of the Fallen, Feral Instincts, Pack Mentality and the Vampire's five vulnerabilities (Supernatural is on both). They're rules text, so they're checked against the CRB, Ken edits them and Deighton reads them before they're data (PQ10). Code never trims a sentence.

**The guard:** a phone-check pass prints every archetype, origin and power level and fails if one runs over. Adding a part that breaks the page breaks the build.

**A character who has grown** can hold more powers or spells than any page takes. The rule covers a starting character; past that, only the powers or spells list runs on to its extension page (PQ11).

## 7. The sessions

Each is *Rule or shape*, with its own work order and the loop in [`../WORK-ORDERS.md`](../WORK-ORDERS.md). Orders go in `print-sheet/`.

| # | Session | What lands | Waits on |
|---|---|---|---|
| **PS1** | The look, the front page and the rested copy | §3 on **every** page (cards, background, headings, identity strip, no bars or frame), the new front page, written-in Conditions, the rested copy (§4), `group` on stats | Ken's approval of its order; the look and front page also wait on the team's answers, the rested copy doesn't |
| **PS2** | The archetype pages | A print renderer per panel type, spells, the Professional's page, short text (§4), `short` lines, the one-page guard | PS1; PQ12; the `short` lines (PQ10) |
| **PS3** | Skills and Loadout | The sum, What Conditions Do, Loadout's cards, the milestone ladder (PQ12), the extension pages used as continuations, Cybernetics; W119's maneuver line if it fits | PS1 |
| **PS4** | The print dialog | What to include, the blank sheet's archetype, blank extension pages, and Noir | PS2 and PS3 |

- **PS1 restyles every page**, not only the front, so the sheet is one set after each session and can ship at any point with no switch.
- **The rested copy goes first**, as PS1's first step or its own small PR, because every page reads it, and it fixes a wrong number on today's sheet.
- **PS2 comes before Skills and Loadout** because a missing spell list is a hole, and those two only look dated.
- **Until PS4**, a character prints with everything that carries over except history and the session log, and the blank sheet keeps one general archetype page.
- **The silhouettes hold nothing up.** They sit behind the cards and can land in any session once PQ2 clears.

**What each order settles:**
- **PS1:** superseding Decision 94 (the frame, bars, chamfer and spine; landscape is settled) and 96's print paragraph (the tick list), both in part. Every `trackers` and `panelData` field sorted into §4's table, chrome's and the Vampire's Code among them. Whether `print.css`'s `@page` change leaves the GM's table pages and the skims' sheet alone (Decisions 304 and 415 have named pages). Safari and Firefox, at least by eye.
- **PS2:** what a limited effect prints ("Vanish, 2 a session" with boxes to tick). How a power list continues before PS3 builds the rest of the extension pages.
- **PS3:** the engine reader for the sum. `skillLine().breakdown` already has the parts, but print may not add them up itself (Decision 89), so the engine returns Mods.
- **PS4:** superseding Decision 153's one general blank page (XQ4), in part. The dialog's words.

**How it's checked.** jsdom has no layout, so page counts and overflow are measured in Chromium: `phone-check` already prints characters to PDF against a page budget, and each session extends it with *no card taller than its box* in color and in Noir, and with background graphics **off**. Python with PyMuPDF turns a PDF into a picture on Ken's machine, so a reviewer looks at pages, not a print preview. Before release, one real print on a home printer.

## 8. What Scott's sheet says that the data doesn't

For Deighton and Scott, and nothing here waits on them:

- **The skill list.** His has Advanced Tech, E-Security, Electronics, First Aid, Med Tech, Street Deal, Art, Authority, Charismatic Leader, Cycle, Drive, Education, Etiquette, Human Perception, Legend Lore and Tutor, which the data doesn't. We print the data's.
- **Old archetype rules.** The Werewolf's form bonuses and the Vampire's Innate Powers are from before the 2026-10-22 book. We print the data's.
- **Defense.** The newer SVGs have single PROT, RES, INT, NAT, Parry and Dodge values; the 2022 PDFs have the per-location table, which is how the data works (Decision 100). We keep the table.
- **Fields the app doesn't store:** Personality, Reputation, Affiliations, Enemies, Allies, Sire, Packmates. Not added here; a wish if anyone misses them.

## 9. Questions

**Open:**
- **PQ12 (the team, then Ken):** may the milestone ladder move from the archetype page to Loadout, beside Notes? *Default: yes*, since it's what lets the Vampire fit (§6). The alternative is to keep it, and let a Vampire's powers run on to a second page from the start.
- **PQ2 (Scott; Ken is asking):** which silhouettes did he draw, and were any downloaded? Two objects in the files carry download-site names: `kindpng_3003803` on the Power Armor spread, which we don't use, and `d4-die-g899f21f4d_1280` on the Custom page. The repo is public, so one goes in only once we know where it's from. *Default: no silhouettes until then.* The background art is his and already in the app.
- **PQ3 (the team):** does the physical, mental and spiritual split work? **Ken, 2026-12-31: the split is on purpose:** physical is BOD, REF and MOB; mental is INT and TECH; spiritual is COOL, MAG and EMP. *Default: keep it.* It's presentation only, and holds nothing up.
- **PQ5 (Ken):** should the live sheet's stat icons take the group colors? *Default: not in this plan.*

**Answered:**
- **PQ1:** can Cerulean Nights be embedded? Scott said yes (2026-11-03), but it is Chequered Ink's font, free for personal use only, and its paid licence asks that end users can't get at the font file. **Ken, 2026-12-31: use the similar font the app already has**, so nothing is licensed and Decision 137 stands.
- **PQ4:** what does the "Active" corner on a Health Level mark? **Scott, 2026-11-03: the Health Level you're on right now.**
- **PQ6:** where do Conditions go? **Ken, 2026-12-31: blank lines the player writes on, not a list of boxes.** What each one does stays on the skills page.
- **PQ7:** do printed totals include Pain and Conditions? **Ken, 2026-12-31: no. Print the data about the character and nothing passing; paper tracks the rest** (§4).
- **PQ8:** what does the blank sheet's archetype page show? **Ken, 2026-12-31: every place on the blank sheet is labeled, and each archetype has one page.** So the blank prints the page of the archetype you pick in the dialog.
- **PQ9:** the dialog's choices. **Ken, 2026-12-31: yes**, Milestones and IP; Çredits, CRANK and current SAN; Notes; History; Session log, with the first three on. Plus blank extension pages.
- **PQ10:** who writes the shorter lines? **Ken, 2026-12-31: Claude drafts them, Ken edits, Deighton reads them.**
- **PQ11:** may a grown character's powers or spells run on to a second page? **Ken, 2026-12-31: yes, that list only.**
- **PQ13:** what is the black and white version called? **Ken, 2026-12-31: Noir**, with "Black and white, no background" under it.
- **Scope. Ken, 2026-12-31: the whole sheet**, with a choice of how much to include when you print.

## 10. Left out

- **Power Armor's spread** (W69, W91: waiting on Deighton) and a **Cyborg page** (retired, Decision 277; the Professional's page and the Cybernetics page cover chrome).
- **Vector copies of Scott's glyphs** for the stats we already have icons for.
- **The GM's table pages and the skims' sheet** keep their own look.
