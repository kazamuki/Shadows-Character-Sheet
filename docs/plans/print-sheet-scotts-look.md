# Plan — The print sheet in Scott's look

**Status:** rewritten 2026-12-31 for the **whole sheet** (Ken). It was a front-page restyle, proposed 2026-09-26 and never built. Ken settled Conditions, what prints and one page per archetype the same day (§9), and said to merge the plan and draft PS1's order. **The design is settled** (2027-01-01). Ken and Deighton said on part 2.5 of the team's page to build from it, with no notes, and all three picked **both portrait and landscape** (PQ23). Ken approved PS1's order the same day. The one thing open in §9 is what AP 2 and AP 3 do (PQ34), and nothing waits on it. Each session is built only once Ken approves its order. Nothing here is a decision until the session that builds it numbers it in `SCHEMA.md` §4.
**Sessions:** PS1–PS5 (§7). **Questions:** `PQ`_n_ (§9).
**Covers:** Decision 94's open item (portrait or landscape: now both, and drawing from Scott's finished sheet), and the spells the printed sheet leaves out (§2).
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
   **Where you write, the art is faint** (Ken, 2026-12-31). A card with anything to fill in is nearly solid white (88%, against 60%), and the silhouettes print at about half their first strength, evenly, so a figure stays whole. Clearing it card by card was tried, and it cut the figures into strips. Notes is solid white.
3. **It prints with background graphics off.** Art is drawn as an image or inline SVG, never a CSS background, and nothing readable depends on a filled background. The mock was printed that way.
4. **The fonts are ours** (Ken, 2026-12-31). The wordmark and headings are **Chakra Petch** in capitals, big numbers **Oxanium**, the rest **Inter**: all embedded already, so every machine prints the same sheet. `print.css` names Chakra Petch directly, not `--display`: that starts with Cerulean Nights, and a machine that has it installed would print a different sheet.
5. **The wordmark** is violet over a cyan offset: across the top of every page in portrait, and at the bottom left of a landscape page with a narrow left column.
6. **Stat badges.** Each stat's glyph in a hexagon outlined in its group's color: cyan for Physical (BOD, REF, MOB, TOL), magenta for Mental (INT, TECH, SAN), violet for Social (COOL, MAG), gold for Spiritual (EMP, WILL, LUCK) (PQ19). LUCK has no glyph in the app; PS1 draws a d10.
7. **Every page says whose it is.** Loose pages get separated, and Scott's have only the front page's name line. Under the wordmark, or along the foot of a page without one: the character's name, or a line tall enough to write it on (PQ20), the TAG's bars (Decision 320) with its number, and the app and data versions. The bars have to stay scannable at the printed size.

**Portrait and landscape** (all three, 2027-01-01). Both are offered, and they're **one set of pages laid out twice**: the same HTML, with a class that says which way up, so nothing can be on one and missing from the other. Tried on the front page in [`PS1-screens/front.html`](print-sheet/PS1-screens/front.html). Every check on a page runs both ways up. Where the two hold a different number of blank rows, the HTML has the larger number and the style hides the rest. Portrait prints unless you ask for the other (PQ24).

**Noir, the black and white version** (Ken's idea and name, 2026-12-31). The same pages in the same places, with no color, background or silhouettes: boxes, lines and text. [`mock-noir.pdf`](print-sheet/mock-noir.pdf) is the filled sheet printed that way.

- **It's styling only:** one class on the print root and a block in `print.css`. No page is built twice, and the mock's row counts match the color version's, so the one-page guard covers both.
- **What it saves,** estimated from the mocks' pixels: all of the color, and 15–27% of the ink in all, depending on the page. Black goes up a little, because lines that were colored are now black. Most of what's left is the words and the write-in lines, which are drawn thinner here.
- **Nothing may depend on color.** Major milestones get a heavy hexagon and Minor ones a thin one. The stat groups lose their colors and keep their order, which is fine while they're presentation only (PQ19).
- **The wordmark is an outline**, with a transparent fill. White text prints gray when background graphics are off, because the browser darkens it.
- **The app can't choose the ink.** Some printers mix black from color unless they're told not to, so the dialog says to pick black and white in the printer's own window too.

**The one data change: stat groups.** Each entry in `D.stats`, and TOL, WILL and SAN in `D.derived`, gets `group`: `physical`, `mental`, `social` or `spiritual` (PQ19). LUCK is in neither list, so PS1's order finds its place. `print.css` gives each a color; an unknown group gets a neutral outline. The names never render. No data version bump: nothing a character can observe moves (Decision 68), and code reads the key (135).

## 4. What prints: the character, not the moment

**Ken's rule (2026-12-31): the printed sheet and the digital one match exactly on the data about the character, and nothing passing is printed.** You print because you're about to play at a table without the app. From there the paper keeps track, so it starts clean.

| | What | On paper |
|---|---|---|
| **The character** | Identity, stats, skills, attacks, Health Levels and HP, TOL, WILL, LUCK, SFR and RoU at their maximums, traits, powers, spells, permanent Aberrations, gear, weapons, armor, chrome | Always printed. What can't be got back prints as it is: scrapped armor, for one |
| **Carries between sessions** | Milestones taken, IP, CRANK, Çredits, notes, history, the session log | The player's choice when printing |
| **The moment** | Whatever the character can get back: damage, Pain (but not what a trait holds for good), Conditions, Death Marks, SFR and LUCK spent, SAN lost, armor damage, charges used, rounds fired, Fried, Rejected or integrating chrome, a broken Code, Exhaustion, temporary Aberrations, a shifted form, running powers, held spells, timers, uses, the encounter | Never printed. Each has a labeled place to write it, and the pencil list below |

**How:** one engine function returns a **rested copy** of the character with the moment cleared, and every print page reads that copy through the readers the sheet uses. So nothing is subtracted in the print path (Decision 89), and a number can't come from two places. Tried in the mock: hurt, all 36 of Dex's checks were 1 low; from the rested copy they're right. The test is the rule itself: a character with every passing state set prints exactly what the same character prints rested, and each printed number equals the sheet's own for the rested one. A field added to `trackers` later has to be named as lasting or passing, or a test fails.

A Werewolf prints in Human form, with the form's changes on the archetype page. What a Maimed limb or a lost Health Level leaves is written in by hand, by the same rule.

**Numbers that change have somewhere to go** (Ken, 2026-12-31). Health Levels has an **HP now** box beside Total HP, always blank. IP Available, IP Spent, CRANK and Çredits print as the number, an arrow and a line: "6100 → ____". On the blank sheet each is one plain line.

**The pencil list** (Ken, 2026-12-31). After a character prints, a dialog called **Pencil these in** lists what the paper leaves blank and what it is right now: "Current HP: 39 of 50", "Heavy Denim Vest: Durability 7 of 10". So nothing is lost by leaving it off, and a character who is fresh gets no list. A browser can't say whether a print went through, so it shows after a cancelled one too. It lands with the rested copy, in PS1's part A.

**The print dialog** (PS4). **Print sheet** opens with three choices (Ken, 2026-12-31): **Blank sheet**, **Character** (everything that lasts, already picked), and **Choose what's on it**. Then:

- **Choose what's on it:** a tick each for *Milestones and IP*, *Çredits and CRANK*, *Notes*, *History* and *Session log*. The first three start on, the last two off, since they add pages. Anything left off still prints its labels, with blank lines, so the layout never moves, and what it is now joins the pencil list.
- **For a blank sheet:** which archetype's page to include.
- **For both: portrait or landscape** (§3), remembered like the rest. It takes over from PS1's two menu entries.
- **For both: Noir** (§3), off to start with. It covers every page printed, extension pages too.
- **For both: extension pages,** blank and labeled, with a count for each (below). All start at none.
- The choices are remembered in the browser, never in the character's file. The browser's own Print uses them without asking (Decision 329). A GM's seat sheet gets the same dialog.

**The blank sheet labels every place.** Each box, line and column says what goes in it, and what the game already knows is printed: skill names with their stat badges, Health Levels with the Pain bands, the milestone ladder with Minor and Major named, what Conditions do, and the archetype's features and vulnerabilities. Nothing depends on an example, a color or having seen the app. A test walks the blank pages and fails on a write-in with no label.

**Extension pages** (Ken, 2026-12-31) are for when a page fills up at the table: the *Grimoire* (spells), *Powers*, *Weapons, armor and gear*, *Advantages and Disadvantages*, *Cybernetics* and *Notes*. Each has the card's own title, with no "More" in front (Ken), and *Weapons, armor and gear* is the Loadout page again, so nothing is in a different place. The rest are one full page of the same columns as the card they extend, with a line for the character's name, and they can be printed alone. **They are also the continuation page:** when a character's own list runs over, the app prints the same page, filled. So there's one template for each list, not two.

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
| **Front** | Stats, Character Info, Combat Skills as one strip, Attacks (four lines), Conditions, Health Levels, Defense | Attacks on the front; color badges; a small box on each Health Level for **the one you're on** (PQ4), and the **Pain penalty at each one** (Scott: that's what his −1, −2 mean); places for Massive and Withering damage in Health Levels (PQ30) |
| **Skills** | Combat, Utility and General as Scott's sum: TOTAL = Primary + Synergy + Rank + Mods, and an untrained Skill prints its Primary and Mods only, with the rest to write in (PQ29); What Conditions Do; timers. Stat badges sit at the **left** of their column, so a number has room beside them (Ken, 2026-12-31) | The sum, and the Condition effects |
| **Loadout** | Weapons across the top, Armor, then Gear right beside it (Ken, 2026-12-31) | A place to write current Durability (DUR, PQ17); room, since the traits have moved out |
| **Traits and Milestones** | One standard page for everyone (PQ12): the Milestones ladder on the left, in the same place whatever you play, an archetype's own milestones on it with the rest. Advantages and Disadvantages on the right (Scott) | Milestones; room for traits |
| **Notes** | A blank box for sketches and maps, and a lined box, both solid white (Ken) | Room to write |
| **Archetype** | One page (§6): only what the archetype gives you | Spells, trackers |
| **Cybernetics** | Its own page for any character with chrome (PQ18). On the left, **how chrome runs**: TOL, Aux and EMS as Max and Now, the NCI with its Firewall and NSB, the steps, and the System Failure table. On the right the parts **down the body**, over Scott's figure: full system, head, each arm and hand, torso, each leg and foot. `cyberwareRules.locations` holds the same parts | By body part; the rules for running it |

**When Loadout, Cybernetics or notes run over,** blank rows give way first (Decision 290's idea, for every table), then the list runs on to its extension page (§4), filled in, with the same background and identity strip. Nothing the player has is ever cut or shrunk to fit.

**The digital sheet's tabs were a guide, not a rule** (Ken, 2026-12-31). They helped with what sits together, like traits with Milestones; where Scott's layout reads better on paper, his wins. So Trackers has no page of its own: what you mark in play is on the front.

**The whole sheet, with Ken and Scott's feedback in, is drawn** in [`mock-pages-2-filled.pdf`](print-sheet/mock-pages-2-filled.pdf) and [`mock-pages-2-blank.pdf`](print-sheet/mock-pages-2-blank.pdf). They replace the older mocks. Portrait is in [`mock-portrait-filled.pdf`](print-sheet/mock-portrait-filled.pdf) and [`mock-portrait-blank.pdf`](print-sheet/mock-portrait-blank.pdf). The same pages are on the team's page, part 2.5. **Not drawn in portrait yet:** the Grimoire, Powers and Cybernetics extension pages, which PS2's order draws first.

**What the mock measured** (CSS px; a page is 1056 × 816, content inside 24): the front page's right column is 150 info, 106 combat, 166 attacks, 112 Conditions and 198 for Health and Defense, with 10 between. The tightest cards have 2–6px spare. **Treat the front page as full, as Decision 96 did.**

## 6. One page for each archetype

**Ken, 2026-12-31: one page per archetype, every time.** It keeps the set consistent, and it's a test of the design: an archetype that won't fit on a page has too many parts.

**The shape is the same for all of them.** On the left, the archetype's features, then its vulnerabilities if it has any. On the right, its trackers across the top, then its origin and its own list (powers or spells, which takes the space left).

**Milestones aren't on it** (PQ12). They're on the standard *Traits and Milestones* page, in the same place whatever you play, with an archetype's own beside the rest. So this page holds only what the archetype gives you, and the Vampire fits.

**Three kinds of page, one format** (Ken, 2026-12-31): **human with cybernetics** (Professional), **human with magic** (Arcanist, which trades chrome for spells) and **supernatural** (Vampire and Werewolf, which should look alike). Which one a character gets comes from its panels, never its id. Cybernetics is a page of its own, the way magic is (PQ18), and both say **how they run**: the Arcanist's page has the steps of a cast and what each result means, as the Cybernetics page has the steps of a round over TOL.

**Spells show their Overflow** (Scott's X1, X2, X3). It's in the data for 124 of 125 spells: 122 have `1x` and `2x+`, two have `1x`, `2x`, `3x`. Half run past 100 characters, so each spell takes two or three lines, and a page holds nine or ten. A blank row has labeled 1x, 2x and 3x spaces.

**The words are the sheet's own** (Ken and Scott, 2026-12-31): the app stays full, the paper is a reminder, and you go back to the book for the rest. Scott's model is about five words: "Pain Immunity: No Pain except the Sun and Heart". So `short` lines are written for **every** feature, power and vulnerability, not only the ten that ran long. His examples come from an older sheet, so each is checked against today's book: today's entry, for one, is about ordinary damage and Withering.

**What the new mocks measured:** every bloodline and pack fits at every power level, with its own powers and the longest others a new character can take. The tightest is a Draugur at the top level, with no blank row left. Powers bought in play run on (§5). That's with short lines for every Vampire and Werewolf power. **Claude drafted them and Ken edited them** (PQ10).

**The words are settled in two steps** (Ken, 2026-12-31). First the length and style, which the team's second page asks everyone. Then a **word list**: every short line beside its full text, by archetype, each marked good or needing a change, with room for a better version. **The words are final** (Ken, 2027-01-01): he went through all 211 on [the review page](https://claude.ai/artifact/Y1bmFpHPo7rqAE6ZBuY1iL) and didn't wait for Scott or Deighton. They're in [`short-lines-draft.json`](print-sheet/short-lines-draft.json), by row id, and PS2 reads them from there:

- **`print: "full"`** prints the full text: every Tweak and Chi ability, Built to Last, Odin's Aegis, Refuel and what a Cascade does.
- **`<trigger>` and `<element>`** stand for what this character has (Bioluminescence, Elemental Blood). Not picked yet, they print a blank to write in.
- **The Professional's page** gets a small Advancement note with the normal IP rate, beside Focused Skills' own.
- **Milestones stay off the list:** their page has room for their own text.
- **Thirteen lines touch a flag Deighton still owes,** and print meanwhile. So do AP 2 and AP 3, which Ken left open.

The team's first page keeps the older layouts and everyone's notes; the second has these.

**It's drawn from `Engine.archPanels`**, one small print renderer for each panel *type*, never from an archetype's id (Decision 135). A type with no renderer prints its title and blank lines, so a new one is never silently missing. That covers a write-in archetype for free. The ladder comes from `milestones.rules`: Scott's hexagons, 5 to 50, are exactly our Minor and Major cadence.

| Archetype | On the right |
|---|---|
| **Professional** | **Profession** with its Tweak in full · **Focused Skills** with rank and total · **Natural Advantages** · **Contacts and relationships** to write in (PQ22). Chrome is on the Cybernetics page |
| **Arcanist** | Spellcraft (Discipline ranks, Spell Attack, Spell Power) · Tolerance and Exhaustion · Origin and Aberrations · **Spells**, with Overflow |
| **Vampire** | Spiritual Force · The Thirst · Bloodline · **Powers** |
| **Werewolf** | Spiritual Force · Call of the Wild · Forms, both bodies side by side by Stat, as Scott has it · Origin · **Powers** |
| **Custom** | The trackers its ticked mechanics switch on · **Powers** |

**The Professional is the human one** (Ken): what you do for a living, what you're good at, and what you've had done to yourself. The profession leads the page, because the eight of them play differently, and chrome has the page after it. This is the page's focus only; no rule or name moves.

**Does it fit?** Measured in the mock at 9.6–9.8px, for each profession, origin and bloodline, with the Innate and Base Powers of every power level and the longest powers to pick. Powers bought with Character Points weren't counted, so PS2 measures those too. Both columns use the short text:

| Archetype | With the ladder on the page | Without it |
|---|---|---|
| Professional | ✅ 15–18 rows left for chrome | Not re-measured; it only gains room |
| Arcanist | ✅ About 21 one-line spells | Not re-measured; it only gains room |
| Werewolf | 🔶 Over by up to 55px, above Street Level | ✅ Every origin and power level, 4–8 rows left |
| Vampire | ❌ Nearly always over, by up to 236px | ✅ All but one: a Draugur at World Coming Down with the longest powers, over by 31px |

**Short text alone doesn't save the Vampire.** With every power also cut to one line it was still over by up to 163px, so the page needs the room, not only fewer words. With no ladder, the last case fits too once a power's text is 190 characters or less; 8 of its 22 powers are longer today.

**`short`** is an optional line on a feature, vulnerability or power, as Conditions already have, and print uses it when it's there. The sheet keeps the full text. The mocks carry early drafts; the final words are in the list (§6). They're rules text, so they were checked against the CRB, and Ken edited them. Code never trims a sentence.

**The guard:** a phone-check pass prints every archetype, origin and power level and fails if one runs over. Adding a part that breaks the page breaks the build.

**A character who has grown** can hold more powers or spells than any page takes. The rule covers a starting character; past that, only the powers or spells list runs on to its extension page (PQ11).

## 7. The sessions

Each is *Rule or shape*, with its own work order and the loop in [`../WORK-ORDERS.md`](../WORK-ORDERS.md). Orders go in `print-sheet/`.

| # | Session | What lands | Waits on |
|---|---|---|---|
| **PS1** | The rested copy (part A), then the look and the front page (part B). [Order approved](print-sheet/PS1-rested-copy-and-front-page.md) | A: the rested copy and the pencil list (§4), and a Werewolf's form on the archetype page. B: §3 on **every** page (cards, background, headings, identity strip, no bars or frame), the new front page, written-in Conditions with What Conditions Do on the Skills page, `group` on stats | **Built:** part A (Decision 416, app 0.128.2) and part B (Decision 418, app 0.129.0) |
| **PS3** | Skills and Loadout, with the traits and notes pages. [Order approved](print-sheet/PS3-skills-and-loadout.md) | A: the sum on Skills, W119's maneuver line and timers, *Traits and Milestones* and *Notes* (PQ28), Massive and Withering in Health Levels (PQ30). B: Loadout's cards with gear by the armor. A long list goes on to a second copy of its page | **Built:** part A (Decision 419, app 0.130.0, #598) and part B (Decision 420, app 0.131.0, #599) |
| **PS5** | What the word list found in the app (below). Built before PS2, whose pages read it | The Arcanist's missing trait and vulnerabilities, the picks for two Aberrations, the chrome an Arcanist can use, EM Pulse, and a 10 that adds no +1x. [Order drafted](print-sheet/PS5-what-the-word-list-found.md), awaiting Ken | Ken's approval |
| **PS2** | The archetype pages | The three kinds of page in one format (PQ12), Cybernetics down the body with how it runs (PQ18), a print renderer per panel type, spells with Overflow, `short` lines, silhouettes, the Grimoire, Powers and Cybernetics extension pages, the one-page guard | PS5; the `short` lines, settled (§6) |
| **PS4** | The print dialog | The three choices, what to include, the blank sheet's archetype, blank extension pages, and Noir | PS2 and PS3 |

**PS5, in full** (Ken, 2027-01-01: part of this plan, as its own order). It comes before PS2 so the archetype pages print what the app holds:

1. **The Arcanist's Resonance trait and four vulnerabilities** (Exhaustion, Rupture and Cascade, Resonance and Exposure, Mortal Flesh and Chrome) go in the data, as the Werewolf's and Vampire's are. They're in `0411` and the app has none. Mortal Flesh follows Ken's 2026-12-18 ruling: no NCI, and mechanical and single-use chrome is fine.
2. **The mechanical and single-use chrome an Arcanist can use,** as a clear list, with everything that needs Energy, and so an NCI, locked out. The order checks what the chrome picker already does.
3. **Bioluminescence's trigger and Elemental Blood's element** are picked once and kept with the Aberration, and the sheet and the printout name them. That moves the save file's shape.
4. **Elemental Blood's element** comes from the Elements domain: Fire, Lightning, Water, Air or Earth, on a d10 with two numbers each. Water covers cold. Today it's a 1d3 of Fire, Cold and Lightning. Bioluminescence keeps the book's 1d4.
5. **The Werewolf's EMP vulnerability is named EM Pulse.** Its id stays. The app's other EMPs wait for the next CRB sync, as W220 (PQ37).
6. **A 10 on a Spellcraft roll** is a Hit and another roll, and adds no +1x of its own. Today the app adds it (`overflowX.perTen`), and the book says so. This goes further than AE7's "explosions only past TH" ([`magic-glow-up-v2.md`](magic-glow-up-v2.md) §1), so AE7 changes with it (PQ32).

**Left for Deighton, not in PS5 unless he answers first:** being knocked out ends a Werewolf's form (F51). Ken would go with the book.

- **Every session builds its pages both ways up** (§3), from one set of HTML.
- **PS1 restyles every page**, not only the front, so the sheet is one set after each session and can ship at any point with no switch.
- **The rested copy goes first**, as PS1's part A and its own PR, because every page reads it, and it fixes a wrong number on today's sheet.
- **Until PS4**, a character prints with everything that carries over except history and the session log, and the blank sheet keeps one general archetype page.
- **The silhouettes hold nothing up.** They sit behind the cards and land with PS2 (PQ2 is answered).

**What each order settles:**
- **PS1:** superseding Decision 94 (the frame, bars, chamfer and spine, and landscape only) and 96's print paragraph (the tick list), both in part. Every `trackers` and `panelData` field sorted into §4's table, chrome's and the Vampire's Code among them. Whether `print.css`'s `@page` change leaves the GM's table pages and the skims' sheet alone (Decisions 304 and 415 have named pages). Safari and Firefox, at least by eye.
- **PS2:** what a limited effect prints ("Vanish, 2 a session" with boxes to tick). How a power list continues, with PS3's page-filling helper.
- **PS3:** the engine reader for the sum. `skillLine().breakdown` already has the parts, but print may not add them up itself (Decision 89), so the engine returns Mods.
- **PS4:** superseding Decision 153's one general blank page (XQ4), in part. The dialog's words.

**How it's checked.** jsdom has no layout, so page counts and overflow are measured in Chromium: `phone-check` already prints characters to PDF against a page budget, and each session extends it with *no card taller than its box* in color and in Noir, and with background graphics **off**. Python with PyMuPDF turns a PDF into a picture on Ken's machine, so a reviewer looks at pages, not a print preview. Before release, one real print on a home printer.

## 8. What Scott's sheet says that the data doesn't

For Deighton and Scott, and nothing here waits on them:

- **The skill list.** His has Advanced Tech, E-Security, Electronics, First Aid, Med Tech, Street Deal, Art, Authority, Charismatic Leader, Cycle, Drive, Education, Etiquette, Human Perception, Legend Lore and Tutor, which the data doesn't. We print the data's.
- **Old archetype rules.** The Werewolf's form bonuses and the Vampire's Innate Powers are from before the 2026-10-22 book. We print the data's.
- **Defense.** The newer SVGs have single PROT, RES, INT, NAT, Parry and Dodge values; the 2022 PDFs have the per-location table, which is how the data works (Decision 100). We keep the table.
- **Old cyberware rules** (his Cyborg page; the file is from March 2023). *Slots* and *Class* columns: a Frame takes any Mods that fit now (Decision 364). *Frag*: we print each part's SAN and the current rules for running chrome.
- **Preferred Manufacturer and Dealer.** The app doesn't keep them, and makers were turned down for the cybernetics plan.
- **Fields the app doesn't store:** Personality, Reputation, Affiliations, Enemies, Allies, Sire, Packmates. Not added here; a wish if anyone misses them.

## 9. Questions

**Open:** none.

**The team's page, part 2.5** (answered 2027-01-01). Ken and Deighton marked every page good, the short lines right, and the whole thing ready to build from. Scott answered portrait or landscape there, and the rest on part 2. No one left a note.

**Answered:**
- **PQ23:** portrait or landscape? **Ken, Deighton and Scott, 2027-01-01: offer both.** One set of pages, two layouts (§3). Deighton asked for portrait; landscape is Scott's own.
- **PQ20:** the name. **Ken and Deighton, 2027-01-01: as drawn.** Deighton meant the blank **Name** line on every page, which had almost no room (Ken). It's now about 0.3in tall on all of them. Character Info has a taller Name line beside a new **Player** line, which prints blank because the app keeps no player's name.
- **PQ21:** which extension pages? **Ken and Deighton, 2027-01-01: all six.**
- **PQ22:** the Professional's page. **Ken and Deighton, 2027-01-01: as drawn,** from Ken's and Scott's notes: a bigger Tweak, Focused Skills with rank and total, three lines of Natural Advantages, no Notes, and *Contacts and relationships* to write in (Scott).
- **The Notes page** is one blank box and one lined box, solid white behind (Ken and Deighton).
- **PQ5:** should the live sheet's stat icons take the group colors? Not in this plan: the default, which nobody objected to.
- **PQ28:** may PS3 also build *Traits and Milestones* and *Notes*? **Ken, 2027-01-01: yes.** PS2 keeps the archetype pages, Cybernetics, and the Grimoire, Powers and Cybernetics extension pages.
- **PQ29:** how does an untrained Skill print? **Ken, 2027-01-01: blank,** but for its Primary and any Mods. TOTAL, Synergy and Rank are lines to write on, with a reminder: "Untrained? Roll your Primary, plus any Mods." The front page's Combat Skills keep their totals.
- **PQ30:** where do you write Massive damage, Withering damage and timers? **Ken, 2027-01-01:** timers on the Skills page, the other two in Health Levels. Massive: write M in the level you're on. Withering (HP) has its own box.
- **PQ31:** do the two new pages print when they're empty? **Ken, 2027-01-01: yes,** until PS4's dialog lets you leave them off. The sheet goes from 4 pages to 6.
- **PQ32:** does a 10 on a Spellcraft roll still add +1x? **Ken, 2027-01-01: no,** it's a Hit and another roll. The book and the app change; Deighton should hear it, since his review of the magic revision has explosions past TH.
- **PQ33:** which elements can Elemental Blood be? **Ken, 2027-01-01: the Elements domain's five.** The book changes.
- **PQ35:** who decides Bioluminescence's trigger and Elemental Blood's element? **Ken, 2027-01-01: a roll or a choice.** The player presses the one they rolled or the GM named, now or later.
- **PQ36:** does the cast panel's 10s box stay? **Ken, 2027-01-01: no.**
- **PQ37:** do the app's other EMPs become EM pulse now? **Ken, 2027-01-01: not yet.** He has changed most of them in the CRB, and the mirror hasn't been synced since 2026-12-18. It's W220.
- **PQ38:** can an Arcanist have electronics that cost no Energy? **Ken, 2027-01-01: yes.**
- **PQ34:** what do AP 2 and AP 3 do? **Left open** (Ken, 2027-01-01). Plain AP already ignores all RES, and Bestial Blessings gives claws plain AP, so "pierces 2" would add nothing to them.
- **PQ19:** which Stats share a color? **Ken, 2026-12-31: Deighton's four groups**, in place of PQ3's three: Physical BOD, REF, MOB, TOL; Mental INT, TECH, SAN; Social COOL, MAG; Spiritual EMP, WILL, LUCK. The order on the page doesn't move.
- **Extension page names:** the spells extension page is the **Grimoire** (Deighton; Ken, 2026-12-31), no extension page says "More" (Ken), and the gear one matches the Loadout page (Ken).
- **PQ12:** where do milestones go? **Ken and Scott, 2026-12-31: a standard page,** with Advantages and Disadvantages moved onto it (Scott).
- **PQ17:** is Integrity now Durability (DUR)? **Ken, 2026-12-31: yes.** It's its own small order, [approved 2027-01-01](print-sheet/DUR-integrity-becomes-durability.md), built between PS1's two parts. It covers vehicles, powered armor and barriers too. The app goes first, and the book's edits go on the catch-up list (PQ25–PQ27). **Built** 2027-01-01 (Decision 417, app 0.128.3).
- **PQ18:** does chrome get its own page by body part? **Ken and Scott, 2026-12-31: yes,** with the mechanic on it, as SFR and spellcasting have theirs.
- **PQ2:** which silhouettes are Scott's? **Scott, 2026-12-31: all but the Power Armor and the d4.** We use neither; the Custom page goes without until he draws one.
- **PQ3:** does the physical, mental and spiritual split work? **Ken and Scott, 2026-12-31: yes.** → Replaced by PQ19 the same day. It was: BOD, REF, MOB; INT, TECH; COOL, MAG, EMP.
- **PQ1:** can Cerulean Nights be embedded? Scott said yes (2026-11-03), but it is Chequered Ink's font, free for personal use only, and its paid licence asks that end users can't get at the font file. **Ken, 2026-12-31: use the similar font the app already has**, so nothing is licensed and Decision 137 stands.
- **PQ4:** what does the "Active" corner on a Health Level mark? **Scott, 2026-11-03: the Health Level you're on right now.** And the number at its foot is the Pain penalty there (Scott, 2026-12-31), not a count.
- **PQ6:** where do Conditions go? **Ken, 2026-12-31: blank lines the player writes on, not a list of boxes.** What each one does stays on the skills page.
- **PQ7:** do printed totals include Pain and Conditions? **Ken, 2026-12-31: no. Print the data about the character and nothing passing; paper tracks the rest** (§4).
- **PQ8:** what does the blank sheet's archetype page show? **Ken, 2026-12-31: every place on the blank sheet is labeled, and each archetype has one page.** So the blank prints the page of the archetype you pick in the dialog.
- **PQ9:** the dialog's choices. **Ken, 2026-12-31: yes**, Milestones and IP; Çredits and CRANK; Notes; History; Session log, with the first three on. Plus blank extension pages. Later that day he took SAN out and set the three choices that lead the dialog (§4).
- **PQ10:** who writes the shorter lines? **Ken, 2026-12-31: Claude drafts them, Ken edits, Deighton reads them.** On 2027-01-01 Ken went ahead without Deighton's read (§6).
- **PQ11:** may a grown character's powers or spells run on to a second page? **Ken, 2026-12-31: yes, that list only.**
- **PQ14:** do armor damage and used charges print? **Ken, 2026-12-31: no, armor can be repaired.** They're blanks, and the pencil list has the numbers (§4). His note on the mocks adds SAN.
- **PQ15, PQ16, PQ24:** the four attacks on the front start with what you carry, PS1's part A is built first, and portrait prints by default. **Ken, 2027-01-01,** approving [PS1's order](print-sheet/PS1-rested-copy-and-front-page.md) (§4).
- **PQ13:** what is the black and white version called? **Ken, 2026-12-31: Noir**, with "Black and white, no background" under it.
- **Scope. Ken, 2026-12-31: the whole sheet**, with a choice of how much to include when you print.

## 10. Left out

- **Power Armor's spread** (W69, W91: waiting on Deighton) and a **Cyborg page** (retired, Decision 277; the Professional's page and the Cybernetics page cover chrome).
- **Vector copies of Scott's glyphs** for the stats we already have icons for.
- **The GM's table pages and the skims' sheet** keep their own look.
