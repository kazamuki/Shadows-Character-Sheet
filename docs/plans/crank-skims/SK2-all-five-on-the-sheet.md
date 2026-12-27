# Work order SK2: all five on the sheet

**Plan:** [crank-skims](../crank-skims.md), session SK2. Its §5 (*Streamlined*) and §9 (the two lists "SK2 should keep").

**Status:** **approved 2026-12-27** by Ken ("Approve it", in the conductor's session), every question in §4 at its default. Not built yet. Drafted and pre-flighted the same day by Claude (Opus).
**Branch:** the builder's own, cut from `main`.
**Runs beside:** anything that stays out of CRANK's popout, `openModal`, `tools/skim-lab/` and `resources.crank`. SK3 waits on it.
**Tier:** Rule or shape (the app rolls a player's dice, a new saved entry, three new scripts). **Switched off,** so no player sees it.

**Pre-flight:** against `8fd6af62`, app 0.127.0, SK1 merged. The whole screen was prototyped in a scratch copy and thrown away.
![Three screens from the prototype](SK2-screens/page.png)
Findings:
- **It fits one builder.** The screen came to 27 KB, mostly ported from the lab, beside 27 KB of drawings and 6 KB of words that only
  move. Motion stays out (SK3), and that's what keeps it to one session. No split recommended.
- **A dialog is the right home.** `openModal` already holds focus, closes on Escape, lives outside `#main` so a redraw leaves it alone, and is
  full screen on a phone. All five games played to the end in it at six sizes (320×640 to 1280×900, both themes): no sideways scroll,
  no console error, focus never fell to the page, and it went back to CRANK's card on closing.
- **At 375 px the setup needs no scrolling,** Start included. Board, Trace and buttons share the screen at 375×812 in four games. **Split-Die
  was up to 27 px over** when a pair of dice has long outcomes: §9 sets the target.
- **What broke with it in, switched off:** `build.test.mjs`'s script-order list, and W7's contrast check, which reads the Trace bar's fill as text's
  background. The rest of `test:fast` passed, with every `smoke-sheet` file, voice, tagbars, harness, skims, hostile, `sample-table` and `codexpack`.
- **Gear reads clean** (§8): the Interface bonus already includes a SMART Deck in use. **Two decks in use add up in it** (I and III give +4), so
  Buffer takes the best deck, not the sum. The Hacking Visor computes nothing on the sheet (F49), so the skim reads the piece itself.
- **The lab restores a run unchecked** (`lab.js:23-28`). The prototype's gate took 146,680 damaged saves and never threw, but it let
  `tip: "constructor"` through and printed a function on the page. §8 asks `Object.hasOwn`.
- **Two of the lab's habits fail the app's guards:** a function called `prompt(` (`build.test.mjs` bans the call), and a line that flows for ever along your
  route (nothing loops: 317).
- **The GM's read-only seat can't reach it.** `inertSheet` turns CRANK's card off there. §11 pins that.
- **Next free decision on `main`:** 411.

**Carried over** (from SK1's review):
- The order's: the sweep missed a comment naming a deleted file. §5 greps comments too.
- The order's: the saved-run table left fields out, and "null or safe" let 21 checks go untested. §8 lists every field and says what each bad value gives.
- The build's: `step` took a one-item list as a square. §8's gate asks for the type first.

---

## 1. Goal and Done when

A player who finds the way in on CRANK plays any of the five skims on their sheet, with the app's dice or their own.

**Done when,** with `?skims=on`:
- CRANK's popout has the way in Ken picked. From there it's **two taps to the first roll:** the way in, then Start.
- It opens on the last tier and game, with Buffer and the Interface bonus filled in from the sheet.
- All five games play to a win, a burn and a jack out, by touch and by keyboard alone.
- Closing it or reloading mid-move loses nothing: an unlaid cable, half-entered dice and the last message come back.
- At 375×812 the board, Trace and buttons share the screen, and nothing scrolls sideways from 320 px up.
- With the switch off, nothing on any screen differs from `main`.
- The lab still builds and plays, on the app's drawings and words.

## 2. Tier, versions, numbers

- **App, game data, character, table, pack:** no bump. It's switched off (173), and no character's numbers or choices move (68).
- **Changelog:** no line. SK4 writes the launch line.
- **Decisions:** two, **N** and **N+1**. **Flags:** none opened, none closed. F49 stays open.

## 3. Decisions, drafted in full

```
N. **The app rolls in a skim, unless the player says they'll roll their own.**
     *<date> · Ken + Claude · Touches: dice, rollD, CRANK skims, the Interface check, Decision 11, Decision 297*
     - **Decided:** Inside a CRANK skim the app rolls every die, the optional Interface check included. A player can switch to their own dice and
       type what they got. The roll is the screen's `rollD`; no engine rolls. Everywhere else a player's rolls stay physical.
     - **Why:** Ken, 2026-12-24: it's a mini-game, played alone between turns. Its result touches no character.
     - **Rejected:** own dice only (a turn is up to four dice, and a run is meant to take two or three minutes); the app's dice only (some
       people want to roll, and it plays the same on paper).
     - **Replaces:** Decision 11 in part: the app now rolls for a player, in a skim only. Decision 297 in part: its generator is no longer
       the one place the app rolls, and "a player's rolls stay physical" gains this exception.
     - **Revisit if:** a skim's result ever reaches the character, or a skim is used to settle hacking in play.
     - **Built:** no version moves (switched off); PR #…, log entry <date>.
N+1. **A skim opens from an unmarked spot in CRANK's popout, fills in the character's gear, and is kept in the browser, never on the character.**
     *<date> · Ken + Claude · Touches: CRANK skims, FEATURES.skims, the CRANK popover, openModal, shadows.skims.v1, readSkimKeep, Engine.skimGear, SMART Deck, Hacking Visor, Interface, src/ui/skims.js, Decision 169, Decision 172, Decision 173, Decision 410, F49*
     - **Decided:** The way in is a dim `>_` prompt in the corner of CRANK's popout, with an honest name for a screen reader and no tip. It opens a dialog that's dark in both themes.
       Buffer comes from the best SMART Deck in use, +1 for a worn Hacking Visor or Interface 6, 3 at most; the check uses the sheet's Interface
       bonus. Both can be changed there. One run is kept in the browser under `shadows.skims.v1`, for the character who started it, and comes back
       only through `readSkimKeep`. In place of ICE there are Ciphers and Daemons; the player is always the prompt mark.
     - **Why:** an easter egg should reward a curious tap and then get out of the way. A run is two minutes long, and costs the character nothing.
     - **Rejected:** a tab or a card of its own (it competes with the table); a new screen in place of the dialog (it would need its own
       way back, focus and Escape); keeping the run on the character (a schema move, for a toy); adding decks together (one deck runs a skim);
       six icons to pick from (the lab's; one more choice before the first roll).
     - **Replaces:** nothing. 410 kept a run off the character and named `readRun` as its gate; both hold.
     - **Revisit if:** skims pay out, a crew board needs scores on the character, or Deighton rules on F49.
     - **Built:** no version moves (switched off); PR #…, log entry <date>.
```

## 4. Questions for Ken

**All five answered 2026-12-27: Default.** Way in **A, the prompt**; **Cipher and Daemon**; **intro 1**; always the Prompt icon; a deck must be in use, and only the best one counts.

| # | Question | Default |
|---|---|---|
| **SKQ11** | How hidden is it? Three ways in, drawn below | **A, the prompt** |
| **SKQ7** | What guards a system, in place of ICE? One name for the number you beat in Packet War, one for what chases you in Split-Die. The lab has **Cipher and Tracer**, **Lock and Daemon**, **Gate and Sentinel** | **Cipher and Daemon,** one from each of the first two. Neither word is in the book. Tracer is a spell there, and sits too close to Trace; Sentinel is a rifle, a helmet and a vehicle. If you'd rather keep a pair whole: Lock and Daemon |
| **SKQ7** | Which intro? The three are below | **1.** It's true of all five games. "The core" and "five nodes wide" aren't true of Packet War. None of the three tells a player what the GM's pages hold back |
| **SKQ13** | Is your icon a choice? The lab has six: Prompt, Cursor, Hash, Branch, Moon, Moth | **No, always Prompt.** One less thing before the first roll, and it matches way in A |
| **SKQ14** | Does a SMART Deck have to be **in use** to give Buffer? | **Yes,** as it does for its Interface bonus, and only the best one counts |

**The three ways in,** at the bottom of the popout that opens from CRANK's card:

![Three ways in: a small prompt, a bare second line, and nothing at all](SK2-screens/ways-in.png)

- **A, the prompt.** A dim `>_` in the corner. It's the mark you play as, so the first board explains it. People who poke at things will find it.
- **B, the second list.** A bare line, "No client", "No pay". The intro's joke, told early. The easiest to find, and nearly a label.
- **C, the number.** Nothing shows; tapping your rep opens it. Most players never will, and a screen reader's name for it would give away more than the screen does.

**The three intros,** as the lab has them:
1. "CRANK’s feed never sleeps. Under the paying jobs there’s a second list: small systems, badly guarded, no client. Nobody pays you for these. People do keep score."
2. "Full contracts pay the rent. Skims are for three in the morning. Orphaned nodes, dead-drop ledgers, caches nobody hired a crew to crack. Reach the core before the Trace fills."
3. "Somebody left a port open. It’s five nodes wide, and it’s already looking for you. Take what you can carry."

## 5. The assumption sweep

| What changes | True today (where) | True after | Readers, renders, text that points at it |
|---|---|---|---|
| `FEATURES` | `gm`, `crank`, `encounter` (`shared.js:129`) | Also `skims:false` | `applyFeatureQuery` loops the keys, so `?skims=on` works by itself. `build.test.mjs`'s launch test has its own list, and fails if a switch it names is missing: add `skims: "A second list."` (SK4 may reword it) |
| The script list | Five UI scripts | Eight: `skims-words.js`, `skims-art.js`, `skims.js`, between `gm.js` and `app.js` | By hand: `build.test.mjs`'s order test and `BROWSER_JS` (which passes without them); `CLAUDE.md` (*Where things live*, "five classic scripts"; constraint 4 holds); `SCHEMA.md` §1; `README.md`'s tree and its "No screen for them yet" (`README.md:55`) |
| Tests that list UI files by hand | `engine.test.mjs:12135, 15303, 15367, 15375, 18818`; `rules.test.mjs:2655`; `tagbars.test.mjs:116` | Add `skims.js` to each | Each says "nothing in the UI does X", and passes without the new file, so nothing will remind you |
| `openModal`'s `size` | `wide`, `death`, both cleared by hand on open **and** on close (`shared.js:938, 962`) | Also `skims` | `smoke-sheet-play-loadout.test.mjs:1590` pins that a width class doesn't outlive its dialog |
| `rollD` | "The one place the app rolls, for the GM's Job Generator" (`shared.js:15`) | Also a skim | The comment; Decision 297; `INDEX.md:283, 316` and 297's line |
| "The app never rolls" | Comments: `engine.js:1880, 5424, 7147, 7212, 13069`; `sheet.js:2036, 3084, 4093`; `shadows-data.js:449, 4826, 4868, 5307, 6805, 6941`. Text a player reads: `wizard.js:845`, `shadows-data.js:4549` | **All still true** where they stand: each is about a check or creation | Change none of them. Only `shared.js:15` is wrong after this |
| `tools/skim-lab/art.js`, `words.js` | The lab's own, on `globalThis` | Moved to `src/ui/skims-art.js` and `skims-words.js` as top-level `const`s | `build.mjs:9-12` (inlines both, runs `check`), `check-sheet.mjs:14` (a message), `lab.js:26-30`. The plan's §9 names both paths |
| `SkimArt.move`, `SkimWords.check` | In those files | Stay in the lab: `tools/skim-lab/motion.js`, `check-words.mjs` | `lab.js`'s `draw()`; `build.mjs:12`. SK3 starts from `motion.js` |
| The lab's Words tab, name pairs, intros and icons | `NAMES`, `INTROS`, `MARKS`, `words()`, `marks()` | Gone. The picks come from `resources.crank.skims` | `check-sheet.mjs` clicks `#nav-words`: it prints once now |
| `resources.crank.skims` | `games`, `tiers`, `rules`, `stacks`, `boards` | Also `names`, `introText`, `gear` | The key guard (135) walks every key; the prototype passed it. The lab's page inlines the section whole |
| `PRODUCT.md:50` | "not in the app yet" | "in the app, switched off until its launch" | |

## 6. Read first

- `CLAUDE.md`: constraints 1–5, 7, 8 and 10; *What to run, and when*. `docs/VOICE-APP.md`. `PRODUCT.md`'s CRANK skims section, `DESIGN.md`.
- Decisions 11, 86, 137, 169, 172, 173, 214, 239, 297, 317, 407, 410.
- `tools/skim-lab/lab.js` to line 160 (`runHTML`), then `draw`, `DO` and the listeners. `art.js`, `words.js`, `lab.css`. The rest of `lab.js` is the lab's own.
- `src/engine/skims.js`: `readRun`, `targets`, `diceFor`, `check`.
- `shared.js`: `FEATURES`, `rollD`, `intakeOf`, `openModal`, `closeModal`. `sheet.js`: `vitalPopover`, `openVitalPopover`, `crankControlsHtml`.

## 7. Out of scope

- **Motion** (SK3). Nothing in the new styles animates or loops. The meter's flash and the flowing line don't come over.
- **Points kept, streaks, the board, paper runs, the printed sheet, Help, the launch** (SK4). A finished run shows its points and forgets them. The rules'
  "your streak ends" stays in the words, since SK4 makes it true before anyone reads it.
- **The rules and the numbers.** If one looks wrong, say so in the PR.
- **From the lab, dropped on purpose:** the "What happened" log (the message line and the readout say it), "How did that feel?", the Menu button (the dialog
  has no tabs to hide), the icon picker, and the Buffer explainer.
- **F49.** The visor's +1 is this game's own. The sheet still computes nothing from it.

## 8. The shapes

### The data, in `resources.crank.skims`

```
"names": { "lock": "Cipher", "hunter": "Daemon" },          // Ken's pick, SKQ7
"introText": "CRANK’s feed never sleeps. Under the paying jobs there’s a second list: small systems, badly guarded, no client. Nobody pays you for these. People do keep score.",   // Ken's pick, SKQ7
"gear": {
  "decks": [{ "id": "smart-deck-i", "buffer": 1 }, { "id": "smart-deck-ii", "buffer": 2 }, { "id": "smart-deck-iii", "buffer": 3 }],
  "extra": { "armor": "hacking-visor", "skill": "interface", "rank": 6, "buffer": 1 }
}
```

### `Engine.skimGear(ch)` → `{ buffer, bonus }`, in `engine.js` beside `crankState`

- `buffer`: the highest of the decks in `ch.gear` with `inUse === true` and a `qty` that isn't 0; plus `extra.buffer` **once** if the armor is worn and not scrapped, **or**
  the skill's rank is `extra.rank` or more; 3 at most.
- `bonus`: `skillLine(ch, extra.skill).checkBonus`, as it is: a deck in use, Pain and Conditions are already in it, and it can be negative.
- A written-in deck gives nothing: it has no id. The player can set Buffer by hand.
- Anything that isn't a character, or data without the section: `{ buffer: 0, bonus: 0 }`. `skillLine` throws on `null`, so check first.

It reads the character, so it's the engine's and not `Skims`' (410).

### The saved entry: one key, `shadows.skims.v1`

`{ who, opts, run, pre, chk }`, read only through **`readSkimKeep(raw, who)`** in `src/ui/skims.js`. It never throws. It always returns
`{ opts, run, pre, chk }`. Check the type before using a value, and use `Object.hasOwn` for every lookup by a stored name.

| Field | Is | A bad value gives |
|---|---|---|
| the entry | an object | all defaults |
| `who` | the character's `intakeOf` id | another character's, or none: `run`, `pre` and `chk` are `null`; `opts` are kept |
| `opts.tier` | 1–5 | 1 |
| `opts.game` | `"any"` or a game's id | `"any"` |
| `opts.board` | `"any"` or 0–4 | `"any"` |
| `opts.own` | `true` | `false` |
| `run.s` | through `Skims.readRun` | `run` is `null` |
| `run.fate` | Packet War: `"beat"` or `"lost"` for each lock behind you, `s.next` long. Else `[]` | Packet War: `run` is `null`. Else `[]` |
| `run.turnBy` | 0–3; 0 in Packet War and with own dice | 0 |
| `run.trail` | 1–60 squares `"x,y"` on the board, ending at `s.at` | `[s.at]` |
| `run.past` | up to 12 of `{ s, trail }`; each `s` through `readRun`, still active, same game, tier, board and `maxTrace` as the run | `[]`, all of it. Always `[]` in Packet War and on a finished run |
| `run.say` | text; drawn through `esc`, cut at 300 | `""` |
| `run.tip` | a code the tips have | `""` |
| `run.placing` | `true`, in Hunter-Killer's `ACT` with a block left | `false` |
| `run.pipe` | `{ at, rot }`: `at` a square `targets(s, true)` answers `PLACE` for, `rot` 0–3 | `null` |
| `run.ask` | `{ kind, got }` with own dice on: a roll `diceFor` allows now, and fewer dice than it needs, each 1–10 | `null` |
| `pre` | dice asked for before a run, with own dice: `{ step, game?, board?, got }`, `step` one of `game`, `board`, `hand`, `check` | `null` |
| `chk` | a check rolled and not yet spent: `{ tier, bonus, dice, pick }`; the result is worked out again by `Skims.check`, never read | `null`. Also when `tier` isn't `opts.tier` |

- A run in `SPIKE` rolls on opening (or asks, with own dice). A run with nothing left to do ends its turn.
- Saving that fails is silent: it plays unsaved. Two tabs: the last write wins.
- Buffer and the bonus as changed by hand **aren't saved**. The sheet fills them in each time it opens.

## 9. The UI

**The way in.** A, the prompt (SKQ11), in `vitalPopover`'s CRANK branch only, when `skimsOn()`: `crankOn() && featureOn("skims")`. A real button, 44 px, reached by Tab after "Ledger on Trackers".
Its name says what it is and not where it goes: "Prompt". No `data-tip`, no title. Not on Trackers, not in print.

**The dialog.** `openModal` with `size:"skims"`, titled **Skims**, `returnTo` CRANK's card. Its body is one box that redraws itself. **Every listener sits on that box,** never on `document`, and
every id starts `sk-`. It's dark in both themes: the class sets the app's colour tokens again inside it, because `skims-art.js`'s colours are fixed.

**The setup,** top to bottom: the intro; Tier (five, with points); Game (Any and the five, each with its drawing); **Start,** which has focus; one closed fold whose summary reads
"Buffer 2, any board, the app rolls". In the fold: Buffer (0–3, the one off the sheet marked "from your gear"), Board, Dice, and the optional Interface check with its bonus.

**The run:** game and tier, Trace, Buffer, keys and caches; the board or the packets; one message; the buttons; Undo and Jack out; "How it works", closed. From 860 px, and on a phone on its side, the board
and the buttons sit side by side. On an upright phone the message and buttons stick to the bottom, except under 700 px of height, where they follow the board.

**Kept from §9's lists,** each checked in review: the goal line before the first roll; every choice says its cost, "Burns" when it would end the run; a turn with nothing left ends itself after a beat;
every tap names what it does; own dice never get a turned board; a burn says why and a win adds itself up; Undo back to the last roll, and none in Packet War; whatever stands on the core shrinks; previews in node names.

**Layout targets,** measured, at T3 in every game and phase:

| Size | Target |
|---|---|
| 375×812 | The board's bottom edge is at or above the button bar's top. The board may shrink to 244 px, no smaller |
| 320×640, 375×667, 768×1024, 1280×900, 844×390 | No sideways scroll. Squares and buttons 44 px or more. The dialog's own × is 28 px everywhere in the app: leave it |

**Where things land:**

| Press | What happens to the run | Focus |
|---|---|---|
| The way in | A saved run for this character comes back; else the setup | The run's next step, or Start |
| Start | A new run, saved | Roll, or the first packet; with own dice, the number pad's 1 |
| Roll | Saved with its dice; Undo is emptied | The board's first square with a move, else the message |
| A square, by touch or Enter | The move, saved | The same square |
| Arrow keys on the board | Nothing | The next square; it stops at the edge |
| A square for cable | The cable sits there, saved, not laid; a second tap turns it | The same square |
| End turn, or a turn ending itself | Trace goes up, saved | Roll |
| Undo | Back one step, "Taken back.", saved | Undo, or the board once there's nothing to undo |
| Jack out | Asks once, in place: "Leave with …" and "Stay in" | "Leave with …" |
| The last move | The run is over and stays on show, saved | The result's heading |
| Run another | A new run, same tier and game; Buffer from the fold | As Start |
| Change the setup | The finished run goes | Start |
| Escape, × or the backdrop | Everything kept | CRANK's card |

**Refused or empty:** a tap that does nothing draws nothing. An Interface bonus left blank reads as 0. Own-dice buttons are 1–10, so a wrong number can't be entered; "Take the last one back" fixes a slip. Choosing
another tier clears a rolled check. A passed check with nothing picked holds Start.

**Copy:** the lab's, as it stands, with Ken's names and intro. The builder pastes every string that isn't the lab's into the PR for the voice pass.

## 10. Worked examples, as named tests

Pure ones go in `tests/skims.test.mjs` and `tests/engine.test.mjs`; the rest in a new `tests/smoke-sheet-skims.test.mjs` (the name puts it in the `sheet` area). None pass on `main`.

1. **`SK2 1: gear fills Buffer and the check`** (engine). A new character at INT 1: nothing → 0 and +1. Deck II carried → 0, +1. Deck II in use → 2, +3. I and III in use → 3, +5.
   Visor worn → 1, +1; scrapped, or not worn → 0. Visor and II → 3. Interface 5 → 0, 6 → 1, 6 and the visor → 1. `null` → 0 and 0. Read each after `migrate()`.
2. **`SK2 2: switched off, CRANK's popout is as it was`**: no `[data-skims]` with `skims` off, nor with `skims` on and `crank` off. One with both.
3. **`SK2 3: two taps to the first roll`**: open the popout, tap the way in, tap Start → a run is on, and its Roll or first packet has focus.
4. **`SK2 4: the app's dice`**: `rollD` stubbed to 4: Ghost Sweep T1, Roll → "2 actions", saved.
5. **`SK2 5: your own dice`**: own dice on, Packet War, a board picked: the pad asks for 6. Enter three, close, reopen: three are still there. `rollD` is never called.
6. **`SK2 6: dropped mid-move`**: Circuit Breach with a cable down and turned once; reload the page and reopen: same square, same turn, same message.
7. **`SK2 7: Undo stops at the roll`**: roll, move, move, Undo twice → back where the roll left you, and no Undo. Packet War never has one.
8. **`SK2 8: the end`**: a win shows its points and how they add up; a burn says what filled the Trace and one tip; the heading has focus.
9. **`SK2 9: Escape`** closes it, focus is on CRANK's card, and `S.ch` is the same JSON as before it opened.
10. **`SK2 10: another character's run`** isn't shown, and their tier and game are.

## 11. Tests beyond the examples

- **`SK2 11: readSkimKeep, a row at a time`**: for **every row of §8's table,** at least one bad value and exactly what it gives. A list of rows in the test, so one left out shows.
- **`SK2 12: a damaged save never throws and never shows junk`**: 2,000 random corruptions, prototype names included; draw what comes back; no `undefined`, `NaN` or `function` on the page.
- **`SK2 13: a real run comes back the same`** through JSON and the gate, at every step of a seeded run of each game.
- **`SK2 14: the words fit every game and tier`**: the lab's word check, on `rules` and `goal`, as a test: no dropped word, no key where a tier has none, no hole.
- **`SK2 15: nothing leaks`**: opening and closing it twice leaves one listener set, no timer that moves a closed run, and no `modal-skims` on the next dialog.
- **`SK2 16: the GM's read-only seat`** has no working way in.
- **`SK2 17: still`**: no `animation`, `transition` or `.animate(` in the skims' styles and scripts. SK3 replaces this one.
- **A `skims` pass in `tools/phone-check.mjs`:** §9's targets, all five games, seeded dice.

Keep `smoke-sheet-skims` under about 15 seconds.

**Mutation-test:** drop `readRun` from the restore (12); swap `Object.hasOwn` for truthiness on `tip` (12); let `who` go unchecked (10); add decks up (1); drop `skimsOn()`'s `crankOn` (2); keep `past`
across a roll (7); leave `modal-skims` out of `closeModal` (15). For each row of §8, take its check out and see 11 fail.

## 12. Steps

1. `git submodule update --init private`; `npm run test:fast`.
2. The tests of §10 and §11, failing.
3. **Move the drawings and the words,** with the lab running on them: only the wrapper, the `sk-` ids, the dropped marks and the two pieces that stay change. Rebuild the lab, play one run of each game, run
   `check-sheet.mjs`. Commit it alone, so the diff reads as a move.
4. The data, `skimGear`, the switch, the script lists. `test:fast`.
5. `readSkimKeep` and its tests.
6. The screen and its styles, a game at a time: Packet War, Ghost Sweep, Hunter-Killer, Split-Die, Circuit Breach.
7. The dev preview with `?skims=on`: play all five on a phone width and a wide one, both themes, one run by keyboard alone, one on own dice. Measure §9's targets.
8. The mutation tests.
9. Before the push: `test:fast`, `sample-table`, `codexpack`, `skims`, `tagbars`, `npm run test:sheet`, `npm run browser-check` (`index.html` changed) and `phone-check`.

## 13. Stop and ask

**Stop if:**
- something on `main` changes with the switch off;
- a rule, a number or an exported shape of `Skims` would have to change;
- a target in §9 can't be met with the board at 244 px or more;
- the screen seems to need anything written on the character.

**Not a stop:** the script-order test; W7 reading `.sk-meter i.on` as a background for text (it holds none: add it to `textless`); a warning that the new test file is untimed; the plan's §9
naming the old paths of `art.js` and `words.js` (update them).

## 14. Close-out

The `close-the-session` skill, *Rule or shape*:
- Decisions N and N+1, with their `INDEX.md` lines. **Mark 11 and 297** superseded in part by N, in `SCHEMA.md` and at all of `INDEX.md`'s lines for them (`:283`, `:316` and 297's own).
- `CLAUDE.md`, `SCHEMA.md` §1, `README.md`, `PRODUCT.md:50` as §5 says. `src/ui/shared.js:15`'s comment.
- The plan: SK2's row **built**, the SKQ answers, §9's two paths. `STATE.md`'s row: SK3's order next. The log entry, and a row in `shipped.md` ("no version moves").
- **PR title:** `SK2: all five skims on the sheet, switched off (Decisions N and N+1)`. The template's sections, with **Where the order didn't fit**.

**Review checklist:**
- [ ] Switch off: Main, Trackers, CRANK's popout, print and a GM's seat give the same HTML as `main`, by script.
- [ ] Two taps, counted by hand, on a phone width.
- [ ] Every line of the plan's two "SK2 should keep" lists, one by one, in the browser. Dropped ones are in §7.
- [ ] `readSkimKeep` on the reviewer's own damaged saves, and one bad value per row of §8.
- [ ] One whole run by keyboard, and one with the page read as an accessibility tree: every square, die and cost is there in words.
- [ ] §9's targets measured again, Split-Die at 375×812 above all.
- [ ] Nothing told by colour alone: magenta has a word or a shape beside it.
- [ ] No second copy: the lab has no `art.js` or `words.js`, and its page still builds, opens from disk and prints on two pages.
- [ ] No word from the book's GM pages in the copy, and no "ICE".
- [ ] Every string new since the lab, side by side for Ken's voice pass.
- [ ] `git grep` for each moved or deleted name finds no comment still pointing at the old place.
- [ ] The mutation tests, re-run.

## 15. Handing it over

The two prompts in `docs/WORK-ORDERS.md`, with this order's path. Its traps:
- **Don't copy the lab's restore.** `lab.js:23-28` trusts what it finds.
- **`Skims` is taken.** It's a top-level `const` in `src/engine/skims.js`; so will `SkimArt` and `SkimWords` be. Name nothing else that.
- **`SkimWords` reads the data as it loads,** so it must come after the data and `skims.js`.
- **The board's `defs` ids are global.** Prefix them too, and their `url(#…)`.
- **A click can redraw the button it came from.** Read `dataset` before you draw, and don't use the element after.
- **The turn that ends itself** is a timer. It must check that the dialog is open and the run is the same object.
- **`openModal` focuses the first input it finds,** which here is inside a closed fold. Put focus on Start yourself.
- **`openVitalPopover` closes first:** `closePopover(false)`, then open, as "Take a hit" does, with `returnTo` for the way back.
- **Words differ from code, on purpose.** A player reads node, firewall, core and Hunter-Killer; the ids stay `walls`, `vault`, `hound`.
- **`build.test.mjs` bans `prompt(`** in `src/ui`, a function of your own included.
