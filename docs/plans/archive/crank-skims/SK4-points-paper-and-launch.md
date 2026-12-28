# Work order SK4: points, paper and the launch

**Plan:** [crank-skims](../crank-skims.md), session SK4, the last one. Its §3 (*Missing from the paper sheet*) and §4 (points).

**Status:** **approved 2026-12-27** by Ken ("Approve it", in the conductor's session, with the page open). **§4 was answered the same day: the default for all five.** Not built yet. Drafted the same day by Claude (Opus).
**Branch:** the builder's own, cut from `main`.
**Runs beside:** anything that stays out of `src/ui/skims*.js`, the skims' styles, `print.css`, `app.js`'s print functions and `tools/skim-lab/`.
**Tier:** Rule or shape (a new saved entry, and the launch). **Players see this one.**

**See it:** open [`SK4-screens/score-and-paper.html`](SK4-screens/score-and-paper.html) from disk. It's the app's own skims screen with a prototype of this order in it: both places for the
scores, both ways to rank them, how a run ends, a paper run, the two printed pages, and the What's new and Help lines.

**Pre-flight:** against `b7ef2f9a`, app 0.127.0, SK3 merged. The whole order was prototyped in the real app and driven in Chromium. Findings:
- **It fits one builder. No split.** About 130 new lines in `skims.js`, 15 in `app.js`, 30 of CSS, and the lab loses about 30. The launch is its own last commit (§12), so it can be held back alone.
- **Two tabs would have scored one run twice.** Both hold the same unfinished run. A run needs an id, and a score remembers the last few it counted. With that, finishing it in both tabs, reopening and reloading
  each left one run on the score.
- **"The board" was already taken.** The setup's fold says "any board", meaning the map. The score's fold is called **Scores**.
- **The lab's paper sheet left out four rules** the engine follows. A Hunter-Killer block is for the whole run and placing one is free. Cable can go over old cable. Reaching the core in Circuit Breach wins before the static
  hits. With nowhere left to lay cable, you burn. The screen's own "How it works" left them out too. §9 has the lines.
- **With those in, the lab's layout ran to three pages** on Letter. Letting the five games flow over two columns brings it back to two: 825 and 925 px, where Letter holds 980 and A4 holds 1,047.
- **The character's print didn't move.** Four landscape pages before and after printing the skims, on a named page (`@page skims`) that's upright. The skims came out as two, on Letter and on A4.
- **A phone's `print()` returns before the page is captured,** and `beforeprint` would then put the character back in the container. The prototype holds the page until `afterprint`, or the next touch.
- **A copied character starts from nothing,** because `copyCharacter` gives it a new TAG. A rename keeps its score. Everyone has a TAG after `migrate()`, TAGless characters included.
- **The GM's read-only seat has no way in,** switched on or off, and shows the player's Help words but not its tips. `SK2 16` covers the first.
- **`?skims=off` stops working at launch,** as it did for CRANK and encounters: a switch that's `true` in `FEATURES` is on for everyone. That's Decision 173's design.
- **What broke with it in:** `build.test.mjs`'s launch-line test (until the changelog line is there), and `SK2 2`, `SK2 11` and `SK2 13` in `smoke-sheet-skims.test.mjs` (the switch, and a run's new `id`). Nothing else in
  `test:fast` or `test:sheet`. `test:table` and `test:wizard` weren't run to the end: CI's run will say.
- **The new line on the end panel pushes its buttons down by one line.** On a phone that's 375 by 667 or smaller, a burn's buttons can start under the fold. The points and the reason stay in view.
- **Next free decision on `main`:** 414.

**Carried over** (from SK3's review):
- The order's: row 18c's timings added up to a full second in one case. This order's one hard limit is two pages, and it was measured with every line in, on both paper sizes.
- The build's: where the prototype and the order disagreed, the build copied the prototype. The page and this order were checked against each other. **If they still differ, stop and say so:** don't pick one.
- The build's: SK2's PR claimed tests that didn't exist. This PR has a table: each named test and guard, its file and line, and what breaks it (§14).
- The order's: SK2 missed the rules that restyle every dialog. Print, both themes, Dying and dead are in §5.

---

## 1. Goal and Done when

A player's runs add up to something, they can play with a pencil, and everyone has the skims.

**Done when:**
- A finished run adds its points and moves the streak, **once,** however often it's reopened, reloaded or open in another tab.
- The setup shows this character's points and streak, and a table of every character in this browser who has played.
- A run played on paper goes on the same score, and a slip can be taken back.
- One button prints two upright pages that are enough to play all five games with no app. The character's print is as it was.
- Every locked character has the way in, with no switch. What's new and Help each hint at it, and neither says where.

## 2. Tier, versions, numbers

- **App: 0.128.0,** a minor: new, and a player can see it (`npm run bump -- 0.128.0`, or the next free minor).
- **Game data, character, table, pack: no bump.** No character's numbers or choices move (68). The Help line is words. The score is in the browser's own entry, not on a character.
- **Changelog:** one line, SKQ12's pick, under **The Sheet**, **New**.
- **Decisions:** two, **N** and **N+1**. **Flags:** none. F49 stays open.

## 3. Decisions, drafted in full

```
N. **A skim's score is kept in the browser by TAG, and a run counts once.**
     *<date> · Ken + Claude · Touches: CRANK skims, shadows.skimscores.v1, readSkimScores, skimCount, meta.id, copyCharacter, points, streak, Scores, paper runs, Decision 124, Decision 141, Decision 327, Decision 412*
     - **Decided:** Points, runs, wins, streak and best streak are totals under `shadows.skimscores.v1`, one entry a TAG, read only through `readSkimScores`. A run counts when it ends: a win adds to the streak,
       and a burn or a jack out ends it. Each run has an id, and an entry remembers the last eight it counted. A run that never ended (another character's replaced it) counts for nothing and leaves the streak alone. The scores list the characters this browser
       still keeps, by points. A run played on paper is entered by tier, ending and caches, on trust, and can be taken back.
     - **Why:** it's bragging rights. A character file shouldn't move its shape for that, and one that's been played in two tabs shouldn't brag twice.
     - **Rejected:** the score on the character (a schema move, for a toy); a list of every run (it only grows, and nothing reads it); counting an abandoned run as a burn (opening another
       character would cost you a streak); ranking by best streak (one long streak would sit at the top for good); asking which game a paper run was (no score depends on it).
     - **Replaces:** nothing. 412's one saved run stays, with an id.
     - **Revisit if:** skims pay out, or a crew wants its scores in GM mode.
     - **Built:** app 0.128.0; PR #…, log entry <date>.
N+1. **The skims are on for everyone, hinted at and never pointed to, and print on a page of their own.**
     *<date> · Ken + Claude · Touches: FEATURES.skims, featureOn, ?skims=on, ?skims=off, launch line, CHANGELOG, What's new, sheetGuide, Main's Help tips, print.css, @page skims, #printSheet, beforeprint, printSkims, SkimWords, tools/skim-lab, Decision 173, Decision 329, Decision 375, Decision 412*
     - **Decided:** `FEATURES.skims` is `true`, so `?skims=off` no longer hides them; the switched-off path stays tested through `boot({ features: { skims:false } })`. What's new and Main's Help each hint that CRANK has more on it, and
       neither says where. The two-page sheet prints from the setup, from the same words and boards as the screen, on an upright named page in the container the character's print uses. The browser's own Print still prints the character.
     - **Why:** as 375: 173 makes a launch the one release that turns a switch on. An easter egg nobody hears of is a waste, and one with directions isn't an egg.
     - **Rejected:** directions in Help; saying nothing at all (What's new needs a launch line anyway, and it's read once); a page of its own in `dist/` (a second file to hand out); the lab's own copy of the sheet
       (two to keep in step).
     - **Replaces:** Decision 412 in part: it's no longer behind a switch that's off.
     - **Revisit if:** the skims have to be withdrawn: set it false, as 214 did for CRANK.
     - **Built:** app 0.128.0; PR #…, log entry <date>.
```

## 4. Questions for Ken

**Answered by Ken, 2026-12-27: the default for all five.** What's new gets line 1. The page shows the first four.

| # | Question | Default |
|---|---|---|
| **SKQ5** | What ranks the scores? | **Total points,** with best streak beside them. Points reward playing more; best streak rewards the careful player, and one long streak would sit at the top for good |
| **SKQ19** | Where are the scores and the paper sheet? | **Two closed lines under Start.** The first shows your points and streak without opening it. The other way is two buttons, each to a page of its own with a way back: one more tap, and more to build |
| **SKQ12** | Which What's new line? The three are below | **1.** It names the thing without saying what or where |
| **SKQ20** | How much does Help give away? | **One tip on Main's Help, no directions:** "CRANK has more on it than your rep." What's new is read once, so without this a player who joins later never gets a hint. The other way: nothing in Help |
| **SKQ10** | Is the score kept in the browser, and not in the character's file? | **Yes.** It costs this: a player who moves to a new device, or clears their browser, starts from nothing. The setup says so in one line |

**The three lines for What's new:**
1. "**A second list.** There’s more on CRANK than paying work. Look closely."
2. "**Something else on CRANK.** Five of them. Nobody pays you, and people keep score."
3. "**Slow night?** Poke around on CRANK between your turns."

**Settled here, so you can object:** jacking out ends a streak even when you leave with points, as the rules already say. A run you walk away from by playing another character counts for nothing. The scores show character names,
not TAGs. The four new lines of rules in §9.

## 5. The assumption sweep

| What changes | True today (where) | True after | Readers, renders, text that points at it |
|---|---|---|---|
| `FEATURES.skims` | `false` (`shared.js:129`) | `true` | `build.test.mjs:433`'s launch list has "A second list.": change it if SKQ12 isn't 1. `smoke-sheet-skims.test.mjs:3, 14, 55` (comment, `ON`, the switched-off test: boot with a new `SKIMS_OFF` in `smokekit.mjs`, beside `ENC_OFF`). `phone-check.mjs:4569, 4648` set the switch, harmless: drop it. The comment above `FEATURES` |
| Text that says they're off | `README.md:59`, `PRODUCT.md:50`, `STATE.md`'s row, `INDEX.md:570` ("(off)") | On for everyone | `cut-a-release`'s SKILL.md lists the launched switches: add encounters (0.111.0) and skims |
| "Your streak ends" | In `SkimWords.BURN` and `OUT`; nothing keeps a streak | True | The sheet, the lab, "How it works". `introText`'s "People do keep score" comes true too |
| A finished run | Shown, and forgotten when the next starts (`skims.js`, `skimAct`) | Counted there, on the step from ACTIVE to not | The only place a run ends: `Skims.step` is called for real only in `skimAct`. The others (`skimLaid`, `skimIdle`, `skimBurns`, `skimEndCost`) are asking. `SKIM_DO.again` and `setup` drop a run that's already over |
| `shadows.skims.v1` | `{ who, opts, run, pre, chk }` | `run` gains `id` | `skimReadRun`, `skimSave`, `skimBegin`. `SK2 11` and `SK2 13` compare whole runs. An entry saved before this has no id: it gets one when read |
| Browser storage | Keys under `shadows.` | One more, `shadows.skimscores.v1` | `initWhatsNew` scans for any `shadows.` key, to tell a new browser from a returning one: right as it is. Home lists `shadows.char.v1.` only |
| `#printSheet` | The character's, filled by `fillPrintSheet` | Also the skims', for one print, then emptied | `beforeprint` (`app.js:439`) must do nothing while it's held. `print.css:13`'s `@page` is landscape: it stays. `print.css`'s hiding rule already hides `#modal`. The blank sheet inlines `print.css`, and grows by the new rules only. `prepareTablePrint` is GM mode's, and no skim opens there |
| The lab's Paper tab | `lab.js`: `map`, `paper`, `VIEWS`, `DO.print`; `lab.css`'s `.sheet`, `.maps` and `@media print`; `check-sheet.mjs` | Gone. The app prints it | Messages and comments naming them: `skims-words.js`'s header, `build.mjs:10`, `check-words.mjs`, the plan's §9. The lab keeps its Points tab: its playtest report reads it |
| `SkimWords.RULE` | Leaves out four rules | Says them (§9) | `check-words.mjs`, `SK2 14`, the lab (rebuild its page), "How it works" |
| `sheetGuide.contexts.main.tips` | Two | Three | A sheet's Help, Main only. A seat's Help shows words, not tips (`gm.js:795`) |
| Every dialog's rules | Light theme, Dying, dead (`shadows.css:2912`) | The same | The new parts use the tokens `.modal-skims` sets again, so they're dark in both themes, and gray when dead |

## 6. Read first

- `CLAUDE.md`: constraints 1, 3, 7, 9 and 10; *The changelog, in detail*; *What to run, and when*. `docs/VOICE-APP.md`. `PRODUCT.md`'s CRANK skims section.
- Decisions 123, 124, 141, 173, 325, 327, 329, 375, 377, 410 to 413.
- `src/ui/skims.js` whole. `app.js:414-447` (printing). `gm.js`'s `prepareTablePrint`, for `armTouch`. `shared.js`: `savedChar`, `intakeOf`, `charName`, `featureOn`.
- `private/crb/2625`: its GM text is what no new line may hint at (§9).

## 7. Out of scope

- The plan's §8: paying Çredits, a crew board, anything online, crew skims, rep, IP or gear as a prize.
- **Points on the character file,** and a warning that they aren't there beyond the one line.
- **The rules and the numbers.** Four lines of words change; nothing a skim does changes.
- A history of runs, a reset button, scores by game, a share button. A new beat of motion.
- **The release.** Ken runs it.

## 8. The shapes

**`shadows.skimscores.v1`**, JSON: an object keyed by TAG.

| Field | A good value | Anything else reads as |
|---|---|---|
| the entry | An object | Nothing kept, for everyone |
| a key | `Engine.isIntakeId` | That row is dropped |
| a row | An object with `runs` of 1 or more | Dropped |
| `runs` | A whole number, 1 to 999,999 | 0, and so the row is dropped. Over the top reads as the top |
| `wins` | A whole number, 0 to `runs` | 0. Over `runs` reads as `runs` |
| `best` | A whole number, 0 to `wins` | 0. Over `wins` reads as `wins` |
| `streak` | A whole number, 0 to `best` | 0. Over `best` reads as `best` |
| `pts` | A whole number, 0 to 999,999,999 | 0. Over the top reads as the top |
| `seen` | A list of run ids, `/^[0-9a-z]{6,12}$/` | An empty list. Bad ones are dropped, and the last 8 kept |

In `src/ui/skims.js`, beside `readSkimKeep`:

- **`readSkimScores(raw)`** → a `Map` of TAG to row. Never throws. A `Map`, so no key is ever a property name.
- **`skimCount(status, points, id)`** → `{ was, now }`, or `null` when nothing was counted. It reads the stored entry **fresh,** since another tab may have scored. No TAG, or an id already in `seen`: nothing. `now` goes through the
  same gate as a stored row. A write that throws counts nothing and sets `skim.lost`.
- **`run.id`**: the time in base 36, always later than the last one made. `skimReadRun` keeps a good one and makes one for the rest.

`skimAct` calls `skimCount(run.s.status, run.s.points, run.id)` when a run stops being ACTIVE, **before** `skimSave()`. If the run then can't be saved, it comes back unfinished, and its id stops it scoring again.

**What a paper run scores:** `Skims.pointsFor(tier, held)` for a win; one cache for a jack out holding 2; else 0. Its id is `""`, so it never touches `seen`.

**In `app.js`: `printSkims()`** fills `#printSheet` with `skimSheetHtml()`, sets `printHeld`, calls `window.print()`, and lets go (container emptied, listeners gone) on `afterprint`, or on the next press or key
if that never comes. `beforeprint` returns at once while it's held. A `print()` that throws lets go, then throws.

**`skimSheetHtml()`** is in `skims.js`: `SkimWords.rules(id, 0, names)`, `Skims.TIERS`, `STACKS`, `BOARDS`, `RULES` and `introText`. **No number or rule is typed into it** that the data or `SkimWords` holds.

## 9. The UI

**The setup** gains two closed folds after "Buffer 2, any board, the app rolls" (SKQ19). Start keeps the focus, and is no further down.

- **Scores.** Closed, it reads "Scores: 1,475 points, streak 2", or "Scores: none for you yet". Open: Who, Points, Won ("5 of 9"), Best streak. Most points first, then best streak, then name. Your row is bold, with "(you)" when it isn't alone.
  A TAG this browser has no character for is left out, and comes back if the character does. No rows: "Finish a run, or add one you played on paper." Under it, always: "Kept in this browser, not in your character’s file."
- **Play on paper.** "Two pages: the rules, the boards and a grid. Bring a pencil and a few d10s." **Print the two pages.** Then "Played one? Add it to your score.", with Tier (the setup's, to start), How it ended (Won, Burned,
  Jacked out), Caches held (0 to 2), and **Add the run.**

**The end of a run** gains one line under its sum: "1,725 points in all. Streak 3, best 3." If the browser wouldn't keep it: "Your browser wouldn’t save that score."
**Leaving:** the confirm button adds "Ends your streak of 2" when there is one.

**Where things land:**

| Press | What happens | Focus |
|---|---|---|
| The last move of a run | Counted once, then saved | The result's heading, as now |
| Reopen, reload, or the same run in another tab | Nothing more is counted | As now |
| Jack out, then Leave | Counted. The streak ends, points or not | The result's heading |
| Run another, or Change the setup | The finished run goes. It's already counted | As now |
| Another character starts a run | The first one's unfinished run goes, uncounted. Their streak stays | As now |
| Add the run | "Added: 600 points. Streak 3." and **Take it back** appears. The fields keep what was picked | Add the run |
| Take it back | The score goes back to what it was; "Taken back." If it has changed since: "Your score has changed since, so nothing was taken back." Either way the button goes | Add the run |
| Start | Take it back is gone when you return | As now |
| Print the two pages | The browser's print opens on the two pages | Print the two pages |
| Ctrl+P with the skims open | The character, as now (329) | As now |

**The sheet.** Upright, plain, black on white, as on the page. *One:* the intro, the five steps of setup, win, burn and jack out, an empty grid with Trace, Buffer and Packets, the tiers, a score table and Packet War's stacks. *Two:* the five games in
two columns, then the boards. Difficulty is written out: the book says Difficulty, not "Diff".

**The four rules lines,** in `SkimWords`, for screen and paper both:

| Game | Was | Now |
|---|---|---|
| Hunter-Killer | "Blocks go on any open node and last 2 turns. Not on a key, a hunter-killer or the core." | "Your blocks are for the whole run, and placing one is free. It goes on any open node, but not a key, a hunter-killer or the core, and lasts 2 turns. It stops you too." |
| Circuit Breach | "Pick one for cable, then lay it on any open node, turned how you like." | "Pick one for cable, then lay it on any open node, or over old cable, turned how you like." |
| Circuit Breach | (nothing) | "Reach the core and you win before the static hits. With nowhere left to lay it, you burn." It comes before "The other die is static." |

**Voice.** Labels and errors are tool voice. What's new and Help are the city's. **No new line may say or hint at who is behind CRANK, or that it does more than carry a list:** that's `2625`'s GM text. Don't write what it is in the PR either: this repo is public.

**Floors:** nothing scrolls sideways from 320 px, every control is 44 px or more, and a very long name wraps inside its cell.

## 10. Worked examples, as named tests

In `tests/smoke-sheet-skims.test.mjs`. None pass on `main`.

1. **`SK4 1: a run counts once`**: Packet War at T1, every die a 10, won: 25 points, 1 of 1, streak 1, best 1. Close and reopen, then boot again on the same storage: the entry is the same string.
2. **`SK4 2: the same run in two tabs`**: two apps from one storage, the run finished in each: one run counted, and the second still shows its result.
3. **`SK4 3: streaks`**: win, win, burn, win gives streak 1, best 2, 3 of 4. A jack out holding both caches at T3 adds 50 and ends the streak. The confirm said "Ends your streak of".
4. **`SK4 4: a run nobody finished`**: A is mid-run with a streak of 2; B starts one; back on A there's no run, and the streak is still 2.
5. **`SK4 5: on paper`**: T3 won with 1 cache is 250; T5 won with 2 is 1,500; T4 burned with 2 is 0; T2 out with 2 is 25, with 1 is 0. The fields keep their picks.
6. **`SK4 6: take it back`** restores the row exactly, best streak included. On a first run, the row is gone. After another tab scores, nothing changes and it says so.
7. **`SK4 7: who's listed`**: three characters in points order, you marked; a tie goes to the better streak, then the name; a removed character is unlisted and comes back with their score; a copy has none; a rename shows.
8. **`SK4 8: the sheet says what the rules do`**: read from the data, never typed into the test: every tier's points and Difficulty, all 25 stacks, every firewall count, every wall, key, relay, cache and scanner on all five maps, and every line of `SkimWords.rules(id, 0)`.
9. **`SK4 9: printing gives the container back`**: `print` stubbed to do nothing: the skims' pages are in it, `beforeprint` leaves them there, and after `afterprint` (and, in a second run, after a press) `beforeprint` brings the character.
   A `print` that throws leaves nothing held.
10. **`SK4 10: on for everyone`**: a fresh browser has the way in; `?skims=off` doesn't remove it; `SKIMS_OFF` does.
11. **`SK4 11: Help hints and doesn't tell`**: Main's Help has the line; no Help text and no What's new line has "skim", "prompt" or ">_".

## 11. Tests beyond the examples

- **`SK4 12: readSkimScores, a row at a time`**: at least one bad value for **every row of §8's table,** and exactly what it gives. A list in the test, so one left out shows.
- **`SK4 13: a damaged score never throws and never shows junk`**: 2,000 random corruptions, `__proto__` and `constructor` as keys included, each drawn: no `undefined`, `NaN` or `[object` on the page. A name of `<img onerror>` is text.
- **`SK4 14: storage that refuses`**: `getItem` throws; `setItem` throws for the score only; and for both. The run plays to its end each time, says it wasn't saved when it wasn't, and never says it was.
- **`SK4 15: an old saved run`**, with no `id`, plays on and counts once.
- **`tools/phone-check.mjs`:** `skimsFloors` also opens both folds, with an 80-letter name and every number at its top. A new pass, `skimsPaper`, prints: two upright pages on Letter and A4, and the character's page count and size the same before and after.
  It replaces `check-sheet.mjs`.

**Mutation-test:** drop the `seen` check (2); drop `id` from `skimSave` (2); count in `skimDraw` in place of `skimAct` (1); leave the streak on a jack out (3); read the scores once at open, not at each count (6);
drop `printHeld` from `beforeprint` (9); don't empty the container (9); unsort (7); each cap and check in §8, one at a time (12); `esc` off the name (13).

## 12. Steps

1. `git submodule update --init private`; `npm run test:fast`.
2. The tests of §10 and §11, failing.
3. The gate, the count and the run's id. The end panel's line, the confirm's. **Commit.**
4. The two folds, paper runs and Take it back. **Commit.**
5. The four lines of words, the sheet, its print. Then take the Paper tab out of the lab and rebuild its page. Play one run of each game there. **Commit.**
6. **The launch, a commit of its own:** the switch, the Help line, the bump, the changelog line, `npm run changelog`, every row of §5's first two lines.
7. The dev preview, with no switch set: a phone width and a wide one, both themes. One run of each game to its end, one paper run, and print to PDF from a phone width too. Put it beside `score-and-paper.html`.
8. The mutation tests.
9. Before the push: `test:fast`, `sample-table`, `codexpack`, `skims`, `test:sheet`, `browser-check` (how the app starts changed) and `phone-check`.

## 13. Stop and ask

**Stop if:**
- the page and this order disagree;
- the sheet won't fit on two pages with every line in, at the size it is now;
- the character's own print changes in any way;
- a skim's rule or number would have to move, or anything would have to be written on the character;
- a line you need could give away what `2625` keeps for the GM.

**Not a stop:** `SK2 2`, `SK2 11` and `SK2 13` (§5 says why: move them to the new shape, and don't loosen them); the launch-line test, until step 6; version literals the bump moves; the first streak line for a tester whose last run finished
before this, which shows that run's points and a total without them.

## 14. Close-out

The `close-the-session` skill, *Rule or shape*:
- Decisions N and N+1, with their `INDEX.md` lines. **Mark 412** superseded in part by N+1, in `SCHEMA.md` and `INDEX.md`.
- `README.md`, `PRODUCT.md`, `cut-a-release`'s SKILL.md, as §5 says. `DESIGN.md`'s skims line: the scores and the sheet, in a sentence.
- The plan: SK4's row **built**, the SKQ answers, and it's closed: move it to `plans/archive/` with `crank-skims/`, fix the links to it, and list what it leaves (§9's *Still open, for playtesting*, SKQ9, F49, a crew board). `STATE.md`'s
  row. The log entry, and a row in `shipped.md`.
- **PR title:** `SK4: points, paper and the launch (Decisions N and N+1)`. The template's sections, **Where the order didn't fit**, every new string as it renders, and **a table of which test covers what:** test, file and line, and the mutation that breaks it.

**Review checklist:**
- [ ] One run, finished in two tabs, reopened, reloaded, and with the run's own entry refusing to save: one count each time.
- [ ] `readSkimScores` on the reviewer's own damaged entries, and one bad value per row of §8.
- [ ] **Play a game from the printed page alone,** Hunter-Killer or Circuit Breach, with `Skims.step` checking each turn. Nothing the engine does surprises you.
- [ ] Print to PDF: two pages on Letter and A4, and the character's the same bytes of text as `main`'s. Then Ctrl+P after the skims' print, on the sheet, on Home and on a GM's table.
- [ ] Every row of the PR's test table: the test exists, and its mutation fails it.
- [ ] `git grep` for "switched off", "skims=on" and `check-sheet` finds nothing that's now false.
- [ ] The lab builds, opens from disk, plays, and has no copy of the sheet.
- [ ] Both themes, Dying and dead, with both folds open, at 320 px and 1280 px.
- [ ] A GM's read-only seat has no way in, and its Help no hint.
- [ ] Every new line against `2625`'s GM text and `VOICE-APP.md`, listed side by side for Ken's voice pass.

## 15. Handing it over

The two prompts in `docs/WORK-ORDERS.md`, with this order's path. Its traps:
- **The page has the prototype in it,** in its copy of `skims.js`. It passed everything above, but it has no tests: write yours first. Its scores and print are stand-ins, and "Two buttons" and "By best streak" are the page's own.
- **Setup steps 3 and 4 are typed sentences,** the only rules on the sheet that no data or `SkimWords` line holds (what gear gives in Buffer, what the check earns). Move them into `SkimWords`, and have `SK4 8` hold
  them to what the setup works out for each deck, the visor and Interface 6, and to `Skims.check` at each result.
- **`sk-board` is taken:** it's the setup's map picker. So is the word.
- **`Date.now()` alone isn't an id.** Two runs in one millisecond, as in a test, would be the same run.
- **Focus can't go into a closed fold,** so a test that presses Add must open the fold first, as a player would.
- **`Skims.step` also runs to ask what a move would cost.** Counting anywhere but `skimAct` counts runs nobody played.
- **`skimDraw` keeps open folds open by id.** Both new folds need one.
- **Arrows on the maps:** the embedded Roboto Mono has up and down but not left and right. Those printed from the system's; look at them in the PDF.
- **Building deletes and rewrites `dist/`,** and so does a test. Don't print from it while the suite runs.
