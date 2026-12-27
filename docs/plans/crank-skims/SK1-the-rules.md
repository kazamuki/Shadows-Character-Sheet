# Work order SK1: the skims' rules

**Plan:** [crank-skims](../crank-skims.md), session SK1. The plan's §2 (what gets ported), §3 (the fixes, all in the lab now), §5
(what it must respect) and §9 (the numbers as tuned).

**Status:** **approved 2026-12-27** by Ken ("I approve SK1!"), every question in §4 at its default. Not built yet. Drafted the same day by Claude (Opus), from `main` at `055e1dfe`.
**Branch:** the builder's own, cut from `main`.
**Runs beside:** anything that doesn't touch `index.html`, `tools/skim-lab/` or `resources.crank`. SK2 waits on it.
**Tier:** Rule or shape (a second engine script, a new data section). **Nothing a player sees changes.**

**Pre-flight:** against `055e1dfe`, app 0.127.0. The whole move was prototyped in a scratch copy and thrown away. Findings:
- **The lab's engine moves as it is.** With its tables lifted into the data, 209,660 random moves over every game, tier and board gave
  the same state and the same events as the lab's own.
- **One guard breaks, and it should:** `build.test.mjs`'s script-order list. `BROWSER_JS` beside it is also typed by hand, and passes
  without the new file, so it has to be remembered. `engine`, `docs`, `voice`, `hostile`, `rules`, `harness`, `sample-table` and
  `codexpack` all passed with the prototype in.
- **The key guard (135) passes** once two keys are left out: a board's `place` and a game's `roll`. No code reads the first, and
  the second is the game's place in the list.
- **The lab writes one game's field into another.** A roll sets `cloaked` and `phased` in both Ghost Sweep and Hunter-Killer
  (`tools/skim-lab/engine.js`, `s.cloaked = s.phased = false`). Harmless there. §8 gives each game its own, or a saved run
  can't be checked field for field.
- **`start()` can throw.** `start(null)` does, and so does `start({ game: "constructor" })`: `RULES[o.game]` finds what every
  object inherits. §8 asks `Object.hasOwn`.
- **`step()` throws on a half-made run:** `{ status: "ACTIVE", game: "ghost" }` with End. A run will be saved in the browser from
  SK2 on, so it needs a gate, as a character has `migrate()` (constraint 10).
- **The gate works.** The prototype's `readRun` returned every reached state unchanged (78,340 moves, no difference), and 210,885
  corrupted runs gave none that threw once past it.
- **The sealed boards are fixed, and the test sees it.** No board is sealed today. With v11's firewalls put back, eight are: Hound BP5
  at T4 and T5, Split-Die BP5 at T3 to T5 and BP2 at T5, Circuit BP5 at T4 and T5.
- **The lab's tools run on the moved engine.** Its bot, simulator and word check all worked on the prototype, and the balance run
  takes no longer than before.
- **Size:** 2.6 KB of data and about 25 KB of script, in every copy, unused until SK2.
- **Next free decision on `main`:** 410.

**Carried over** (from recent reviews):
- Every new reader says what it does with bad input. §8 does, one by one.
- "Nothing else moves" is proved by a diff, not a pin. §12 step 4 is that diff.

---

## 1. Goal and Done when

The app holds the rules of all five skims, and the lab plays by the app's copy, so the two can't drift.

**Done when:**
- `Skims` loads from `src/engine/skims.js`, after `engine.js`, with no DOM, no dice of its own and no text for a player.
- Every number and board comes from `resources.crank.skims`. Changing one there changes the game.
- `tools/skim-lab/engine.js` is gone. The lab's page, bot, simulator and sheet check run on `src/`.
- A run saved as JSON comes back the same through `Skims.readRun`. A bad one comes back `null`.
- Every board can be won, and a test walks them all.
- The app looks and behaves exactly as before.

## 2. Tier, versions, numbers

- **App, game data, character, table, pack:** no bump. Nothing shows (173's switched-off sessions), and no character can observe the new
  data (68).
- **No `FEATURES.skims` yet.** There's nothing to switch off. SK2 adds it with the first thing that shows.
- **Changelog:** no line.
- **Decisions:** one, **N**. **Flags:** none.

## 3. Decision, drafted in full

```
N. **The skims are a second engine script, `src/engine/skims.js`: their numbers are data, dice come in with the move, and a saved run passes a gate.**
     *<date> · Ken + Claude · Touches: Skims, src/engine/skims.js, resources.crank.skims, readRun, script order, index.html, BROWSER_JS, tools/skim-lab, CRANK skims, Decision 11, Decision 172, W115*
     - **Decided:** The five CRANK skims' rules are `Skims`, a pure classic script after `engine.js`. Tiers, points, boards and
       stacks are data under `resources.crank.skims`. `Skims.step(run, action)` returns a new run and what happened, and changes
       nothing it was given. An action that needs dice carries them, so the engine never rolls. A run is never on the character;
       `Skims.readRun` is the only way a saved one comes back, clean or `null`. The lab in `tools/skim-lab/` runs on this script.
     - **Why:** one set of rules for the app, the lab and the balance run. Tuning after playtests is a data edit. Dice as input lets
       a player use their own and a test replay a run.
     - **Rejected:** putting it in `engine.js` (it shares no helper with it and reads no character, and that file is already the
       largest here); keeping the lab's own copy (two sets drift); repairing a damaged run (it's a two-minute game: start another).
     - **Replaces:** nothing. Decision 172 turned down a second engine file for GM mode because it needed `engine.js`'s private
       helpers; this needs none.
     - **Revisit if:** a skim ever pays Çredits, moves rep, or reads the character inside the rules.
     - **Built:** no version moves; PR #…, log entry <date>.
```

## 4. Questions for Ken

**All four answered 2026-12-27: Default.** They're the plan's, asked here because they shape the rules.

| # | Question | Default |
|---|---|---|
| **SKQ3** | Drop the random boards, so screen and paper play the same five? | **Yes.** Random ones couldn't be won up to 22% of the time |
| **SKQ4** | Are the win rates right? A good player with 1 Buffer: about 95% at T1 down to 25–48% at T5 | **Yes, for now.** They're data, so playtests can move them without a session |
| **SKQ6** | Is **Jack out** in: leave any turn, and keep one cache if you hold both? | **Yes** |
| **SKQ9** | With 3 Buffer, Ghost Sweep and Hunter-Killer are close to automatic. Cap a run at 2? | **No.** Good gear should show |

## 5. The assumption sweep

| What changes | True today (where) | True after | Readers, renders, text that points at it |
|---|---|---|---|
| The script list | Ten scripts (`index.html:7`, `40–48`) | Eleven, `skims.js` between `engine.js` and `shared.js` | `build.mjs` and `CODE_FILES` read `index.html`. By hand: `build.test.mjs`'s script-order test and `BROWSER_JS`; `CLAUDE.md`'s *Where things live* and constraint 5; `SCHEMA.md` §1's table; `README.md:54` |
| `resources.crank` | `jobDone`, `jobs`, `outcomes`… | Also `skims` | Nothing walks `crank`'s keys. The key guard walks all data: each new key is named in `skims.js` |
| `Skims`, a new global | Free: no hit in `src/` or `tests/` | A top-level `const` | `build.test.mjs`'s same-name test covers `src/ui` only. SK2's `src/ui/skims.js` mustn't declare it again |
| `tools/skim-lab/engine.js` | The rules, tables inside | Deleted | `build.mjs` (inlines and imports it), `sim.mjs` (imports it), `bot.js`, `words.js`, `art.js`, `lab.js` (all read `globalThis.Skims`), `check-sheet.mjs` (opens the built page) |
| `Skims.VERSION` | `'v12'`, shown in the lab's report (`lab.js:181`) | Not in the app's engine | `lab.js` keeps its own `'v12'` |
| `Skims.GAMES[].roll`, `BOARDS[].place` | In the lab's tables | Left out | No reader: `grep -n "\.roll\b\|\.place\b" tools/skim-lab/*.js` |
| Test files | No `skims.test.mjs` | One | `docs.test.mjs` fails on a test file in no area: add `skims` to `WHOLE_ONLY` in `tools/test-run.mjs`. An untimed file only warns |

## 6. Read first

- `CLAUDE.md`: constraints 1–5, 8 and 10; *What to run, and when*. `SCHEMA.md` §1.
- Decisions 11, 68, 134, 135, 172, 173.
- `tools/skim-lab/engine.js`, whole. Then `bot.js`, `sim.mjs`, `build.mjs`.
- `tests/harness.mjs`, `loadEngine` and its realm warning: compare engine objects as JSON.

## 7. Out of scope

- Anything a player sees: no screen, no way in, no switch, no words. `words.js` and `art.js` stay in the lab for SK2.
- **Any change to the rules or the numbers.** If one looks wrong, say so in the PR.
- **The bot and the simulator in the app** (Ken, 2026-12-27). They stay in `tools/skim-lab/`, which never ships, to check win rates when the numbers move.
- Points kept, the board, paper, motion.
- The character file. Reading a SMART Deck or an Interface bonus off the sheet is SK2's.

## 8. The shapes

### The data: `resources.crank.skims`, before `jobs`

The lab's five tables, value for value:

| Key | From the lab | Shape |
|---|---|---|
| `games` | `GAMES`, without `roll` | `[{ id, name }]`, in the d10's order: 1–2 is the first |
| `tiers` | `TIERS` | `{ name, win, cache, diff }`, each a list of five, T1 to T5 |
| `rules` | `RULES` | By game id: lists of five |
| `stacks` | `STACKS` | `[tier][board]` → the numbers in Packet War's stack |
| `boards` | `BOARDS`, without `place` | Five of `{ id, name, walls, caches, keys, relays, scanners }` |

One line per game, stack row and board, so a designer can read it. A comment above says what the coordinates mean: `[column, row]`, both 0 to 4,
from the top left; a scanner's third number is its facing (0 north, then clockwise).

### The script: `const Skims = (() => { … })();`

It reads the data when called, never at load. The compass, the squares' arithmetic and the piece shapes stay in code: they're geometry.

| Export | Returns | On bad input |
|---|---|---|
| `GAMES`, `TIERS`, `RULES`, `STACKS`, `BOARDS` | Getters over the data, under the lab's names, so its other files don't change | — |
| `start(opts)` | A new run | Anything that isn't an object is `{}`. An unknown game is `packet`, tier 1, board 0, Buffer 0. Ask `Object.hasOwn`, never truthiness |
| `step(run, action)` | `{ state, events }`, a new run | Refused: the same `state` object and no events. Refuses a `null` run or action, a run that's over, a game the data doesn't have, wrong dice |
| `readRun(raw)` | A clean run, or `null` | `null`. Never throws |
| `targets`, `diceFor`, `beams`, `danger`, `houndPath`, `huntPath`, `power`, `check` and the small helpers | As the lab's | They take a run from `start`, `step` or `readRun`. `check` reads a bad tier as 1, a bad bonus as 0, and drops anything that isn't a die |

**One change from the lab:** a Ghost Sweep run has `cloaked` and never `phased`; a Hunter-Killer run, the reverse.

### `readRun(raw)`

It builds the run `start` would give for that game, tier and board, checks each field against it, and copies over **only the fields it
knows**. Any failure is `null`.

| Field | Must be |
|---|---|
| `game`, `tier`, `board`, `status` | A game in the data; 1–5; 0–4; `ACTIVE`, `WIN`, `BURNOUT` or `OUT` |
| `maxTrace`, `trace` | The tier's, or 1 more. 0 up to `maxTrace` + 4 (two hits can pass the top); below `maxTrace` while `ACTIVE` |
| `turn`, `buffer`, `held` | 1–9999; 0–3; 0–2 |
| `points` | **Never read.** Worked out from the status, tier and caches |
| `caches`, `keys` | Squares, no repeats, all from that board's own. Caches on the board plus `held` is what it started with |
| `got`, `powered` | **Never read.** Worked out |
| `walls`, `at` | Squares; no wall on the way in or the vault. `at` isn't on a wall, but in Split-Die (a 10 goes through them) |
| `phase` | One that game has |
| Packet War | `stack`: the same numbers in any order (Swap moves them). `hand`: 6 less `next`, all dice. `next` inside the stack while `ACTIVE`. `held` 0 |
| Ghost Sweep | Scanners: as many as it started with, squares from the board, only `dir` (0–3) and `blind` (0–2) read. `ap` 0–6 |
| Hunter-Killer | Hounds: as many as it started with, `x`, `y`, `dir` read, `turn` from `start`. `blocks`: squares, each 1 or 2. `blocksLeft` 0–4, `ap` 0–3 |
| Split-Die | Two dice when the phase isn't `ROLL`, else none. Hunters: squares, as many as it started with. `moves` 0–2 |
| Circuit Breach | Dice as Split-Die's. Pipes: `{ k, type, rot }`, no two on a square. `PLACE` needs a piece and a static die. `at` is always the way in |

### The lab on the app's rules

- A small `tools/skim-lab/load.mjs` runs `shadows-data.js` and `skims.js` in this process (`vm.runInThisContext`, with a `window` to write to) and
  puts `Skims` on `globalThis`. `sim.mjs` and `build.mjs` use it. The prototype did this and lost no speed.
- `build.mjs` inlines `skims.js`, and of the data **only** `resources.crank.skims`, not the whole file. The page still opens from disk with
  no network.
- `crank-skims-lab.html` is rebuilt and committed. `lab.js` changes by its version string alone.

## 9. The UI

None.

## 10. Worked examples, as named tests

In `tests/skims.test.mjs`, with a `loadSkims()` in `harness.mjs` beside `loadEngine()`. All values were read off the lab's engine at the
pre-flight. On `main` every one fails: there's no `Skims`.

1. **`SK1 1: a run starts from the data`**: Ghost Sweep, T3, BP1, 1 Buffer → `maxTrace` 4, three scanners, one key at `2,2`, walls `1,2 3,2 2,0 2,4`,
   at `0,4`, phase `ROLL`.
2. **`SK1 2: Packet War, a clean win`**: T1, BP1, hand `9 8 7 6 5 4`, playing the first card five times → `WIN`, 25 points, Trace 0.
3. **`SK1 3: Packet War, a 1 cracks an 8 or more and a lost lock goes`**: T5, BP1, hand `1 2 2 2 3 3` → a 2 loses to 7 (Trace 1), the 1 beats 8, a 2
   loses to 9: `BURNOUT`, 0 points.
4. **`SK1 4: Packet War, Buffer and the 5`**: T1, BP4, 1 Buffer, hand `1 1 2 4 5 5` → a 1 loses to 3; Boost, and the 2 beats 5; a 5 beats 3 and clears the
   Trace. Trace 0, Buffer 0.
5. **`SK1 5: Ghost Sweep, dice come with the roll`**: T1, BP1 → a roll with no die, or an 11, is refused and returns the same object. A 4 gives 2 actions.
   Moving to `0,3` takes the cache. A tap on `2,2` is refused. Cloak, then End: unseen, Trace 1 for the turn, turn 2.
6. **`SK1 6: Hunter-Killer, a block turns it`**: T1, BP1 → roll 8; a block on the vault is refused; one on `3,0` holds; End leaves the hound at `4,2` facing
   south, the block with 1 turn left, Trace 1.
7. **`SK1 7: Split-Die, each die does its half`**: T1, BP1 → 10 and 3, moving on the 10: 2 moves, through firewalls, Trace 1. 9 and 7, moving on the
   9: a firewall at `3,3`.
8. **`SK1 8: Circuit Breach, a surge on live cable`**: T4, BP1 → 9 and 6, a cross at `1,4`, then a surge of 5 and 5 lands on the relay: Trace 1, no new
   firewall.
9. **`SK1 9: jack out`**: one cache or none scores 0. Both score one cache at that tier.
10. **`SK1 10: the Interface check`**: at T1 with +8, a 4 passes (12 against 12) and a 3 fails. At T3 with +8, 10 then 2 is a critical. At T1, a 9 is a
    critical (17 is 5 over).
11. **`SK1 11: every board can be won`**: for each grid game, tier and board, a path runs from the way in to every key and the vault, round walls and
    scanners. The four corners need no test of their own: the board turns on the screen, not in the rules.

## 11. Tests beyond the examples

With a small seeded random player (any legal action; the seed fixed, so a failure repeats), over every game, tier and board:

- **`SK1 12: step never changes what it's given`**: each run and action is deep-frozen first.
- **`SK1 13: every run ends`** within 400 moves, or by jacking out there.
- **`SK1 14: a saved run comes back the same`**: `readRun(JSON.parse(JSON.stringify(run)))` equals the run, at every step.
- **`SK1 15: a damaged run is null or safe`**: change one or two fields of a real run to junk (`null`, −1, 99, 1.5, `"__proto__"`, `[]`, `{}`…). What
  passes the gate plays 30 moves without throwing. `points`, `got` and `powered` never come from the file.
- **`SK1 16: start, step, readRun and check are total`**: `null`, a number, a string, `[]`, `{ game: "constructor" }`, no arguments.
- **`SK1 17: no dice and no page in the rules`**: `skims.js` has no `Math.random`, `document` or `localStorage`, and the built app has no `SkimBot`.
- **`SK1 18: the numbers are the data's`**: change a tier's Trace and a cache's points in a loaded copy, and `start` and a win follow.

Keep the file under about 10 seconds. The balance run stays a tool: a win rate is a sample, and a test on one would fail by luck.

**Mutation-test:** put v11's firewall back on BP5, `[2,4]` (11 fails); make `step` skip its copy (12); drop `blind` from `readRun` (14); let it
read `points` (15); go back to truthiness in `start` (16); roll inside `step` (17).

## 12. Steps

1. `git submodule update --init private`; `npm run test:fast`.
2. `loadSkims()`, the test file with §10 and §11, `skims` in `WHOLE_ONLY`. Show them failing.
3. The data, then `skims.js`, `index.html`, the two lists in `build.test.mjs`. `npm run test:fast` and `tests/skims.test.mjs`.
4. **The diff, before the lab's engine goes.** A throwaway script plays the same random moves through both for about 20 seconds and compares state
   and events as JSON, leaving out the stray `cloaked` or `phased`. Nothing else may differ. Its output goes in the PR.
5. The lab onto the app's rules; delete its `engine.js`; rebuild the page. Run `sim.mjs` (1,000 runs a cell; the games already run side by side) and
   `check-sheet.mjs`. Each cell should land within a few points of the plan's §9 table.
6. Play one run of each game in the rebuilt lab, in a browser. Open the app too: no console errors, nothing new.
7. The mutation tests.
8. Before the push: `test:fast`, `skims`, `harness`, `sample-table`, `codexpack`, and `npm run browser-check` (`index.html` changed). No
   `phone-check`: nothing in `src/ui/` or `src/styles/` moves, and one new script tag draws nothing.

## 13. Stop and ask

**Stop if:**
- step 4 shows any other difference;
- a guard breaks that §5 doesn't list;
- a win rate lands more than 8 points from the plan's §9 table on 1,000 runs;
- a rule or number looks wrong. Don't fix it here.

**Not a stop:** the script-order test (its list is this order's to change); a warning that `skims.test.mjs` is untimed; `packet` T1, `ghost` T1 or
`circuit` T2 reading a point or two over its band, as they do today.

## 14. Close-out

The `close-the-session` skill, *Rule or shape*:
- Decision N in `SCHEMA.md` §4, and its line in `INDEX.md` §3 beside CRANK's.
- `SCHEMA.md` §1's table, `README.md`'s tree, `CLAUDE.md`'s *Where things live* and constraint 5: `skims.js` joins `engine.js`.
- The plan: SK1's row **built**; the SKQ answers; §9's note that the lab has its own engine.
- `STATE.md`'s row: SK1 built, SK2's order next. The log entry, and a row in `shipped.md` ("no version moves").
- **PR title:** `SK1: the skims' rules, nothing on screen yet (Decision N)`. The template's sections, with **Where the order didn't fit**.

**Review checklist:**
- [ ] The reviewer's own comparison of the lab's engine at `055e1dfe` against `skims.js`: no difference but the stray field.
- [ ] The data matches the lab's tables value for value, by script, not by eye.
- [ ] `readRun` on the reviewer's own damaged runs, prototype names included.
- [ ] Changing a number in the data changes the lab and the app's engine both.
- [ ] No second copy of the rules: `git ls-files tools/skim-lab` has no `engine.js`.
- [ ] The built app (`dist/shadows-character-sheet.html`) holds no bot and no simulator: no `SkimBot`.
- [ ] The lab opens from disk with no network, and all five games play.
- [ ] The app shows nothing new, and `skims.js` holds no sentence a player could read.
- [ ] The mutation tests, re-run.

## 15. Handing it over

The two prompts in `docs/WORK-ORDERS.md`, with this order's path. Its traps:
- **`BROWSER_JS` won't remind you.** It passes without the new file.
- **`const Skims` isn't on `globalThis`.** The lab's files read `globalThis.Skims`, so the loader and the built page each set it after the script.
- **Two realms.** Objects from `loadSkims()` fail `deepEqual` against literals. Compare as JSON.
- **Inherited names.** `rules["constructor"]` is truthy. Use `Object.hasOwn` wherever a run or an option names a key.
- **The words differ from the code, on purpose.** Players read node, firewall and core; the ids stay `hound`, `walls`, `vault`. Don't rename them.
- **Don't inline the whole data file in the lab page.** Only `resources.crank.skims`.
