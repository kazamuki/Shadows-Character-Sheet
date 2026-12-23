# Work order EN1: the encounter as state

**Plan:** [encounter-mode](../encounter-mode.md), session EN1. The plan's §1 (*What it must respect*), §2 (*Starting*, *A
round*, *Ending* step 1, *Ending the session mid-encounter*), §3 (*Stored*: `trackers.encounter`), §5 (*A second Turn
Reset*, *A round counted outside an encounter*, *Log session's order*), and Ken's ENQ8, ENQ14, ENQ15, ENQ17, ENQ19 and
ENQ20. It takes up W128's first half: the sheet knows an encounter is open, counts its rounds and ends it. Timers (EN3),
uses (EN4), End's effects and the wrap-up (EN5) and the panel (EN2) are later sessions'.

**Status:** **approved 2026-12-20** by Ken ("Approve EN1", recorded on PR #497), every question at its default: ENQ31–ENQ34
below are **Default**. **Built** the same day, behind `FEATURES.encounter`: character schema 0.47, Decisions 359 and 360, PR
(this one). Drafted by Claude (Opus), the plan's author, from `main` at `44a15d8`.
**Branch:** the builder's own, cut from `main`.
**Runs beside:** nothing. EN2 waits on it.
**Tier:** Rule or shape, with a **character schema bump** (`trackers.encounter`), switched off (`FEATURES.encounter`).

**Pre-flight:** against `44a15d8` (`origin/main`, 2026-12-20, CH6 merged). Probes run with the engine in a bare VM, as
`engine.test.mjs` loads it (the script isn't committed). Findings:
- **Nothing knows an encounter.** `Engine.encounterState` is `undefined`; `newCharacter()`'s `trackers`
  (`engine.js:125–145`) has no `encounter` key.
- **`migrate()` passes an unknown `trackers.encounter` straight through.** Probe: `{ round:"x", from:-3, junk:1 }` comes
  out as it went in. `_fillDefaults` (`engine.js:7929`) fills a missing key with the shape's value and leaves a present
  one alone. From this order on, `migrate()` is its gate (constraint 10).
- **The table's encounter functions own the obvious names.** `startEncounter`, `endEncounter`, `encounterWrapUp`,
  `encounterView` and nine more are GM mode's (`engine.js:12667–13418`, exported at the file's end), taking a table. The
  sheet's are named `encounterState`, `encounterStart` and `encounterEnd` (§8); none is taken. **The plan's §3 named
  `encounterWrapUp` for EN5; it's taken**, so the plan now says `encounterSummary` (fixed with this draft).
- **Turn Reset is already one writer with two doors.** `resolveReset` (`engine.js:~3538`) says what a press would do,
  `applyReset` (`3604`) does it. Trackers' **Turn Reset** (`data-actopen="reset"`, `sheet.js:2141`) and the SFR and
  Chrome popovers' (`data-popreset`, `sheet.js:2055`, `2073`, bound at `5698`) open the same act panel
  (`resetPanelHtml`, `1586`), whose **Apply Reset** commits at `5854`. The GM's encounter Reset (`applyEncounterReset`)
  is the table's rows only and doesn't call `applyReset`.
- **Apply Reset is gated by `hasEffect`** (`sheet.js:1631`). Probe: a plain locked character's `resolveReset(ch, {})`
  is `ok:true, hasEffect:false`, so with nothing ticking, Apply is disabled. An open encounter must make a Reset
  appliable, or a quiet round can't be counted (§8).
- **Log session is one commit, so one Activity Log entry.** `commit` (`shared.js:426`) records one entry per call
  (`recordAction`, `engine.js:7897`). The plan's §2 said Log session mid-encounter writes "its wrap-up written as its own
  entry" inside one Undo; one commit can't write two. This order makes it one entry whose label says both (§3, ENQ32),
  and fixes the plan's sentence (§14).
- **`logSession` already stops every running power and switches chrome off** (`engine.js:4394–4417`: `running = []`,
  `chrome = { on:[], billed:[], uses:{}, …, timers:[] }`). So ending an encounter inside it keeps nothing, and End's
  keep list (ENQ14) is only End encounter's.
- **The last round's chrome is billed only by a Turn Reset** (Decision 349). A part switched off after acting stays in
  `billed`; `chromeClear` (`engine.js:6393`) is what empties it. If End cleared the round without a Reset, the round's
  draw would go unbilled; if it didn't, the next Reset (maybe in another fight) would bill it. End clears the round, as
  Log session does, and its panel says so when a Reset is due (§9, ENQ31).
- **A kept power's scene cost has a writer already.** `chargeRunning(ch, stop)` (`engine.js:7020`) charges each kept
  power that pays each round through `adjustPanelTracker`, stops an unpaid one, and is what `applyReset` calls after
  clearing the round's SFR (`applyReset`, the `t[p.resource].turn = 0` line, then `chargeRunning`). End does the same two
  steps in the same order (§8). A power whose `run.each` is `"start"` pays only at Start and isn't charged.
- **Where EN1's control goes.** The bar (`sheetVitalsBar`, `sheet.js:378`) isn't drawn on Main, and its pills go when
  the vitals column pins (Decisions 160, 335). EN2 gives Start its real place. EN1's bare control sits on Trackers,
  above Damage, beside the Turn Reset it rides on (§9).
- **Switched-off sessions don't bump the app.** GM mode's (S3a, S8a, S8b, S9a: `docs/log/shipped.md` rows 85–93) shipped
  with "no app, data or character bump" and their lines held in a `changelog-pending.md` until the launch (Decision 173).
  This one bumps the character schema, because the saved file's shape moves whether or not the switch is on.
- **The schema bump moves 41 literals** (`"0.46"` in `engine.test.mjs`, `hostile.test.mjs`,
  `smoke-sheet-play-hits.test.mjs`) and regenerates `samples/dead-air.shadows-table.json` (every seat's character gains
  `trackers.encounter: null` and the stamp; `sample-table.test.mjs`).
- **phone-check:** switched off, nothing renders. **No frame should move.**
- **Versions on `main`:** app 0.106.0, game data 0.73, character schema 0.46. Next free decision: 359.

**Carried over** (from the cybernetics orders' reviews, the latest whose lessons apply):
- **Every new reader says what it does with garbled input** (CH2a's review). §8 does, per field.
- **Every §10 example was checked against the §8 rule it pins**, field by field (CH2a's miss: an example and a rule
  disagreed).
- **The walkthrough isn't optional** (CH2a's build skipped it). §12 step 8 runs it with the switch on, and the PR body
  carries "The walkthrough, done" with what was seen.
- **Decisions stay near 230 words** (347 hit the cap twice). §3's drafts are under it.
- **No glossary rows with `forms`** (Decision 291). This order adds no Vocab rows: the words show only with the switch
  on, and EN2 adds them with the panel (§7).

---

## 1. Goal and Done when

With the switch on, a player can start an encounter, see its round, have every Turn Reset close a round, and end it,
choosing what keeps running. A logged session ends an open one first. Everything is one Undo a step, survives a
reload, and a hostile file can't break it. With the switch off, nothing a player sees changes.

**Done when:**
- `trackers.encounter` is `null` on a new character and on every file from before; `migrate()` gives `null` or
  `{ round, from }` with both in range, and nothing else.
- With `?encounter=on`, Trackers shows an **Encounter** block above Damage: **Start encounter** on a locked sheet; once
  started, "Round 1" and **End encounter**.
- **Start encounter** is one commit, "Started an encounter", that sets Round 1.
- Every Turn Reset applied while an encounter is open, from Trackers or either popover, closes the round: the round goes
  up by 1 (to its cap) in the same commit, and the Reset's log line says which round ended. **Apply Reset** is enabled
  with an encounter open even when nothing else is due.
- With no encounter open, Turn Reset does exactly what it does on `main` (a test compares the characters).
- **End encounter** opens a panel listing each running power and each switched-on part, every one ticked **Switch off**,
  and says when the round hasn't been reset. **End** is one commit: what's ticked stops, a kept power that pays each round
  pays once for the new scene through `chargeRunning`, kept chrome stays on with the round cleared, and the encounter
  closes. Its log line reads "Ended the encounter · 3 rounds" and names what stopped and what was kept.
- **Log session** with an encounter open ends it first, in the same commit; its log line starts "Ended the encounter ·
  3 rounds." and its form says beforehand that it will.
- Undo after each of those puts the character back as it was.
- With the switch off, no Encounter block, nothing in Turn Reset's panel or Log session's form changes, and
  `phone-check` moves no frame.

## 2. Tier, versions, numbers

- **Tier:** Rule or shape.
- **Character schema:** **0.46 → N**, the next free on `origin/main` (0.47 unless something took it), with a `migrate()`
  step (§8).
- **App:** **no bump** (switched off, Decision 173; GM mode's switched-off sessions). Player-voice lines go in
  `docs/plans/encounter-mode/changelog-pending.md`, which EN5's launch moves into `CHANGELOG.md`.
- **Game data:** no change. No data key is added or read.
- **Table, pack schema:** no change. A seat's character copy is a character, so it takes the character bump.
- **Decisions:** two, **N** and **N+1** (the next free numbers on `origin/main` when built; 359 and 360 today), drafted in
  §3.
- **Flags:** none.

## 3. Decisions, drafted in full

```
N. **The sheet knows an encounter: Start, a round on every Turn Reset, End, and Log session ending it first.**
     *2026-12-20 · Ken + Claude · Touches: trackers.encounter, encounterState, encounterStart, encounterEnd, resolveReset, applyReset, hasEffect, logSession, Turn Reset, Log session, round, Encounter block, FEATURES.encounter, character schema N, W128*
     - **Decided:** `trackers.encounter` is `null`, or `{ round, from }` while one is open: the round (1 to 999) and the
       Activity Log `seq` of the Start entry. **Start encounter** opens Round 1 on a locked sheet. While one is open, every
       Turn Reset, wherever it is pressed, also closes the round (+1, held at 999) in the same commit, and an open encounter
       makes a Reset appliable on its own. **End encounter** closes it (Decision N+1). **Log session** ends an open one
       first, keeping nothing, in the same commit, and its one log entry names both. Undo is the generic diff. Built behind
       `FEATURES.encounter`, off until the plan's EN5.
     - **Why:** the book's encounter is turns closed by a Reset (0500), so the round rides on the one Turn Reset rather than
       beside it; the Start entry's `seq` lets a later wrap-up read the fight from the log without storing a copy of it.
     - **Rejected:** a round counter with its own **Next round** button (a second Reset, numbers drift); Round 1 at the first
       Reset (the book puts engagement and turns before it, ENQ19); Log session writing two entries (one commit writes one,
       and two Undos for one press surprise); storing the encounter's kind (no kind but combat yet, W206).
     - **Replaces:** nothing. Extends 225 and 266 (Turn Reset), 317 (Log session's order) and 173 (a third switch).
     - **Revisit if:** GM mode drives a player's encounter (W204), or social and environmental encounters join (W206).
     - **Built:** character schema N, behind `FEATURES.encounter`; PR #…, `docs/log/2026.md` (encounter-mode EN1).

N+1. **End encounter switches off what's running unless the player keeps it, and a kept power pays for the new scene.**
     *2026-12-20 · Ken + Claude · Touches: encounterEnd, End encounter panel, running powers, chargeRunning, stopPower, trackers.chrome, chromeClear, billed, scene, ENQ14, ENQ15, ENQ20, ENQ31*
     - **Decided:** End lists every running power and switched-on part, each ticked **Switch off**; unticking keeps it. On
       End, the round's SFR count clears and kept powers that pay each round pay once through `chargeRunning` (the end of an
       encounter is the end of its scene, and a sustained power outside an encounter pays once a scene); one the pool can't
       pay stops. Chrome's round clears as at Log session: kept parts stay on, nothing is billed, and the next Turn Reset
       bills them. When a Turn Reset is due, the panel says so and offers it; End isn't refused.
     - **Why:** off by default is the common case and one press (Ken, ENQ14); a fight that follows at once keeps what's
       running without a click per part. Reusing `chargeRunning` and the round's clearing keeps one writer.
     - **Rejected:** switching everything off with no choice (a fight that follows loses its setup); End running a Turn
       Reset itself (a Reset asks for ticks and checks a dialog can't guess); billing chrome at End (Turn Reset is the only
       biller, Decision 349).
     - **Replaces:** nothing. Extends 266 (what stops a running power) and 349 (what clears the round).
     - **Revisit if:** the book says when a scene's cost is paid, or a table finds unbilled last rounds a problem.
     - **Built:** with Decision N.
```

## 4. Questions for Ken

| # | Question | Default |
|---|---|---|
| ENQ31 | End encounter when the round hasn't been reset (chrome on, SFR spent this round, something ticking)? | The panel says "This round hasn't had its Turn Reset" with a **Turn Reset first** button that opens the Reset panel; End stays available and clears the round unbilled. Rejected: refusing End until a Reset. |
| ENQ32 | Log session mid-encounter: one Activity Log entry or two? | One entry, one Undo: "Ended the encounter · 3 rounds. Log session: …". The plan's "its own entry" is corrected to this. |
| ENQ33 | Where does EN1's bare control sit until EN2's panel? | An **Encounter** block on Trackers, above Damage, beside Turn Reset. Switched off, so no player sees it. |
| ENQ34 | Does Start need a locked sheet? | Yes, as running a power does (`startCheck`): "Encounters start once the character is locked." |

## 5. The assumption sweep

| What changes | True today (where) | True after | Readers, renders, text that points at it |
|---|---|---|---|
| `trackers.encounter` | Absent; `migrate()` passes junk through (probe) | `null` or `{ round, from }`, gated | Readers: `encounterState`, `resolveReset`, `applyReset`, `logSession`, the Encounter block, Turn Reset's panel, Log session's form. Undo's `_coerceNumbers` (`engine.js`, after `undoLastAction`) holds the numbers. A seat copy on a table carries it (no table reader shows it, §7) |
| `resolveReset(ch, input)` | No round; `hasEffect` ignores encounters (`engine.js:~3598`) | Returns `round: { closes, next }` or `null`; `hasEffect` true while open | `resetPanelHtml` (`sheet.js:1586`, the summary lines and `actButtons` at 1631); the Apply path (`5835–5854`, its log `bits`); the chrome smoke tests that assert the panel's lines (`smoke-sheet-chrome*.test.mjs`): with no encounter their text is unchanged |
| `applyReset(ch, input, choices)` | Clears the round, charges running, bills chrome, counts timers (`3604–3640`) | The same, then `round + 1` if open; returns `round` | The Apply path's label; every caller of `applyReset` (only `sheet.js:5854`; `grep -n "applyReset" src/`) |
| `logSession(ch, s)` | Stops powers, chrome off, timers end, a session row (`4394`) | Ends an open encounter first via `encounterEnd(ch, {})`; returns `encounter: { rounds }` or `null` | The Log session click (`sheet.js:6089–6095`, its dry run and label); Log session's form (`logSessionHtml`, `2425`) gains the line; the night's motion (Decision 317) reads the commit, not the label |
| The round's SFR clear | Inline in `applyReset` (`archPanels(…).forEach(… turn = 0)`) | One helper both `applyReset` and `encounterEnd` call | Only those two; `grep -n "\.turn = 0" src/engine/engine.js` |
| Chrome's round clear at End | `chromeClear` (Reset: keeps `on`) and `logSession`'s literal (keeps nothing) | `encounterEnd` keeps the kept rids, minus offline parts, as `chromeClear` does; `billed: []`, `uses: {}`, extras kept | `chromeStored`, `chromeBill` read it; the Chrome popover's draw line (`sheet.js:~2060`) |
| A new act kind `encend` | Kinds: reset, rest, focused, nanomed, wear, sanbreak, sanrest, sysfail | Adds `encend` | `newActForm`, `actInput`, `actPanelHtml`'s switch, the `[data-actapply]` handler's chain, `[data-actopen]` binding; the `S.act.kind!=="wear" && !isSanAct` test at `2145` places it under Damage like Reset. Check each `switch`/`if` chain's default branch |
| `FEATURES` | `{ gm:true, crank:true }` (`shared.js:128`) | Adds `encounter:false` | `featureOn`, `applyFeatureQuery` (`?encounter=on`), the test harness's storage option (`shadows.feature.encounter`) |

**Text that points at what moves.** `grep -rn "Turn Reset" src/data/shadows-data.js src/ui/` finds the Help and Guide
lines that describe Turn Reset (`sheetGuide`, `appCopy`): none mentions a round count, and none changes while the switch
is off. Log session's form copy changes only with the switch on.

## 6. Read first

- `CLAUDE.md`: constraints 7, 8, 10; *Decisions*; *Change tiers*; *Versions*.
- `docs/SCHEMA.md` §4: Decisions 173 (feature switches), 225 (Turn Reset and SFR's round), 266 (running powers), 317
  (Log session's motion), 349 (chrome's round and the free window), 352 (timers, untouched here).
- `src/engine/engine.js`: `newCharacter` (`~100`), `migrate` (`8069`), `_fillDefaults` (`7929`), `resolveReset` and
  `applyReset` (`3538–3640`), `logSession` (`4394`), `chargeRunning` and `resetRunning` (`7009–7031`), `stopPower` (`6945`),
  `chromeParts`, `chromeStored`, `chromeClear`, `chromeExtrasOf` (`6183–6400`), `recordAction` and `undoLastAction`
  (`7897`).
- `src/ui/sheet.js`: the act-panel family (`newActForm` `1524`, `resetPanelHtml` `1586`, the Trackers Damage block
  `2125–2145`, the `[data-actapply]` handler `5835`), Log session (`logSessionHtml` `2425`, the click at `6076–6096`).
- `src/ui/shared.js`: `FEATURES` and `featureOn` (`128`), `commit` (`426`).
- `tests/smokekit.mjs`: `boot` and its storage seeding (how `GM_ON` passes a feature key).

## 7. Out of scope

- **The panel** (EN2): no column, no bottom sheet, nothing in the bar or strip, Main's cards unchanged.
- **Vocab rows** for Encounter, Round or Scene (EN2, with the panel that shows the words).
- **Timers, uses, End's effects, the wrap-up** (EN3–EN5). End's log line is a label, not a wrap-up.
- **GM mode.** A seat copy carries `trackers.encounter`; no table screen reads or shows it, and the table's encounter
  functions aren't touched.
- **Turning the switch on**, a changelog line in `CHANGELOG.md`, or an app bump.

## 8. The shapes

**Stored.** `trackers.encounter`: `null`, or exactly `{ round, from }`.
- `round`: a whole number, 1 to `ENCOUNTER_ROUND_MAX` (999).
- `from`: a whole number, 1 or more: the `seq` of the Start entry.

**`newCharacter()`:** `encounter: null` in `trackers`, with a schema comment.

**`migrate()`** (after the chrome line, constraint 10):
- not a plain object, or the character isn't locked → `null`;
- `round` not a finite number → 1; else floored and held to 1–999;
- `from` not a finite number, or below 1 → the last audit entry's `seq` (0 if there's none); else floored, and held to at
  most that last `seq` (a `from` past the log reads nothing, never the whole history);
- any other key dropped.

**Engine** (each total, constraint 8; each exported):
- `encounterState(ch)` → `{ open, round, from, canStart: { ok, why }, running: [{ id, name, sfr, each }], chrome: [{ rid,
  name }], resetDue }`. `open` is false and the lists empty for a closed encounter or garbage. `resetDue` is
  `resolveReset(ch, {})`'s `hasEffect` without the encounter's own part, or `true` when `resolveReset` asks for input
  (`ok:false`). Never throws: a garbled character reads `{ open:false, round:0, … canStart:{ ok:false, why } }`.
- `encounterStart(ch)` → `{ ok:true, round:1 }`, or `{ ok:false, why }`: not locked (ENQ34's words), or already open
  ("An encounter is already running."). Sets `from` to the last audit `seq` + 1: the entry this commit is about to write.
- `encounterEnd(ch, choices)`, `choices = { keep: { powers:[ids], chrome:[rids] } }` (missing or garbled is keep
  nothing) → `{ ok:true, rounds, stopped:[{ id, name }], kept:[{ id, name, sfr }], unpaid:[{ id, name }], chromeOff:[rids],
  chromeKept:[rids] }`, or `{ ok:false, why:"No encounter is running." }`. In order: clear the round's SFR (the helper
  §5 names); `chargeRunning(ch, stopIds)` where `stopIds` is every running power not in `keep.powers`; write
  `trackers.chrome` as `{ on: kept rids still on and not offline, billed:[], uses:{}, ...chromeExtrasOf(ch) }`; set
  `encounter` to `null`. A kept id that isn't running, or a rid that isn't on, is ignored.
- `resolveReset`: adds `round: { closes, next }` while open (`next` held at 999), else `null`; `hasEffect` gains
  `|| !!round`.
- `applyReset`: after everything it does now, `round = min(999, round + 1)` while open; the result gains `round` (the
  new one, or `null`).
- `logSession`: first, `const enc = encounterState(ch).open ? encounterEnd(ch, {}) : null`; then as now. The result
  gains `encounter: enc ? { rounds: enc.rounds } : null`.

**Unknown ids.** A kept power id that names no running power, and a kept rid that names no part that's on, are ignored,
never errors. A running power whose definition is gone already drops out of `runningPowers`.

## 9. The UI

Everything here shows only when `featureOn("encounter")`.

**The Encounter block** (Trackers, first in the left column, above Damage): a `trk` titled **Encounter**.
- Closed, locked: "No encounter running." and **Start encounter**. Unlocked: the block doesn't show.
- Open: "Round 3" (`big`), and **End encounter**, which opens the `encend` act panel under the block (as Reset's opens
  under Damage). While any act panel is open, both buttons are disabled, as the others are.
- Focus: after Start, on **End encounter**; after End or its Cancel, on **Start encounter**.

**The `encend` act panel** (the hitpanel family):
- "End the encounter after Round 3?" as its heading.
- When `resetDue`: "This round hasn't had its Turn Reset. Ending now clears it unbilled." and **Turn Reset first**, which
  closes this panel and opens Reset's (ENQ31).
- "Still running:" then one row per running power ("Blood of Valhalla · 3 SFR a round") and per switched-on part, each
  with a checkbox labelled **Switch off**, ticked. A kept power that pays each round says "Pays 3 SFR for the next
  scene." under it while unticked. Nothing running: "Nothing is running."
- **End encounter** (primary) and **Cancel**, through `actButtons`.

**Turn Reset's panel**, while open: a first line "Ends Round 3. Round 4 starts." Its log label gains "Round 3 ended".

**End's log line:** `Ended the encounter · 3 rounds` + `. ${stopped} stopped` + `. Kept ${kept}` + `, paid 3 SFR` when a
kept power paid + `. ${unpaid} stopped: not enough SFR` when one couldn't. Kind `encounter`. Start's: `Started an
encounter`, kind `encounter`.

**Log session's form**, while open: a line above **Log session**, "Ends the encounter (Round 3) first, switching
everything off." Its label starts `Ended the encounter · 3 rounds.`

**Copy** (all drafted; **voice pass**: the builder pastes each as it renders into the PR): the block's two states, the
panel's heading, the reset-due line, the row and pay lines, Turn Reset's round line, Log session's line, and the refusal
"Encounters start once the character is locked." Tool voice throughout: the player is mid-fight.

## 10. Worked examples, as named tests

Engine (`tests/engine.test.mjs`), each written first and shown failing on `main`:
1. `EN1 1: a new character and a file from before have no encounter` — `newCharacter().trackers.encounter === null`;
   `migrate({})` too.
2. `EN1 2: Start opens Round 1 on a locked sheet and refuses an unlocked one` — locked: `{ ok:true, round:1 }`,
   `from` = last `seq` + 1; unlocked: `ok:false` with ENQ34's words; a second Start: "An encounter is already running."
3. `EN1 3: every Turn Reset closes a round while one is open` — Start, `applyReset` twice: round 3; result `round` 2 then
   3. `resolveReset` before the first: `round: { closes:1, next:2 }`, `hasEffect:true` with nothing ticking.
4. `EN1 4: with no encounter, Turn Reset is unchanged` — a chrome character with a running power, SFR spent and a part
   on, through `applyReset` with `encounter: null`: the character after deep-equals the same press on `main` (captured as
   a fixture from `main` before the engine changes), the result's `round` is `null`, and `hasEffect` is false for a
   plain locked character with nothing ticking.
5. `EN1 5: End switches off what isn't kept and charges a kept power for the new scene` — a Werewolf in Werewolf Form with
   two running powers paying each round (3 and 2 SFR) and SFR spent 4 this round: keep the 3; after End, `running` holds
   only it, `sfr.turn` is 3 (cleared, then charged), `sfr.spent` up by 3, `stopped` names the other, `encounter` null.
6. `EN1 6: a kept power the pool can't pay stops` — the same with 2 SFR left: `kept` empty, `unpaid` names it.
7. `EN1 7: End clears chrome's round and keeps a kept part on` — an NCI holder with two parts on, one used: keep one;
   `chrome.on` is the kept rid, `billed` and `uses` empty, `aux`, `emsSpent` and `timers` unchanged; the next
   `resolveReset` bills only the kept part.
8. `EN1 8: Log session ends an open encounter first and keeps nothing` — Start, one Reset, a power running: `logSession`
   returns `encounter: { rounds: 2 }`, `trackers.encounter` null, `running` empty, a session row added.
9. `EN1 9: End with no encounter is refused` — `{ ok:false, why:"No encounter is running." }`, character unchanged.

Hostile (`tests/hostile.test.mjs`):
10. `hostile trackers.encounter comes out null or in range` — `"x"`, `[]`, `{ round:-5 }`, `{ round:1e9, from:"7" }`,
    `{ round:2.7, from:999999, junk:1 }` on a locked character with 4 audit entries, and any of them on an unlocked one:
    `null`, `null`, `{ round:1, from:4 }`, `{ round:999, from:4 }`, `{ round:2, from:4 }`, and `null` unlocked.

Smoke (a new `tests/smoke-sheet-encounter.test.mjs`, booted with `shadows.feature.encounter: "on"`):
11. `EN1 11: switched off, Trackers has no Encounter block` — booted without the key: no `[data-encounter]`.
12. `EN1 12: Start, two Resets from two doors, End, each one Undo` — Start; Trackers' Turn Reset Apply; the SFR
    popover's Turn Reset Apply; the block reads "Round 3"; End with nothing running: the log's last line is "Ended the
    encounter · 3 rounds"; four Undos return the character to the one booted (deep-equal, `meta` aside).
13. `EN1 13: End's panel lists what runs, ticked, and says when a Reset is due` — a running power and SFR spent this
    round: the panel has one ticked **Switch off**, the reset-due line, and **Turn Reset first** opens Reset's panel.
14. `EN1 14: Log session mid-encounter says so first and logs one entry` — the form's line names Round 2; one new audit
    entry whose label starts "Ended the encounter · 2 rounds."; one Undo restores the encounter.
15. `EN1 15: the encounter survives a reload` — Start, Reset, reload from storage: "Round 2".

## 11. Tests beyond the examples

- **Totality:** add `encounterState`, `encounterStart` and `encounterEnd` to the engine's totality sweep (the test that
  feeds every exported reader garbage); each returns, never throws.
- **migrate round trip:** a character with an open encounter survives `migrate(JSON.parse(JSON.stringify(ch)))` unchanged.
- **Voice:** `voice.test.mjs` passes with the new strings (no maintainer words, no flag ids).
- **Mutation-test** (§12 step 9): drop `hasEffect`'s `|| !!round` (example 3 must fail); make `applyReset` count a round
  with no encounter (example 4 must fail); skip `encounterEnd` in `logSession` (example 8 must fail); let `migrate()`
  keep a `from` past the last `seq` (example 10 must fail). Each mutation is checked for a second path that already
  covers the line.

## 12. Steps

1. `git submodule update --init private`; `npm run test:fast` on the fresh branch.
2. Write §10's examples 1–10; run them; show they fail on `main` (paste the output).
3. Engine: `newCharacter`, the `migrate()` step, the SFR-clear helper (and `applyReset` calling it), `encounterState`,
   `encounterStart`, `encounterEnd`, `resolveReset` and `applyReset`'s round, `logSession`'s first step; export the three.
   `npm run test:fast`.
4. Bump the character schema (`SCHEMA_VERSION`), move the 41 literals, regenerate the sample (`node tools/sample-table.mjs`).
   `npm run test:fast`.
5. `FEATURES.encounter = false`; the Encounter block; the `encend` act kind through every chain §5 lists; Turn Reset's
   round line and label; Log session's line and label. `npm run test:fast && npm run test:sheet`.
6. Examples 11–15. `npm run test:sheet`.
7. §11's totality, round-trip and voice checks.
8. **The walkthrough**, in the dev preview (`shadows-dev-preview`) with `?encounter=on` and a locked character seeded
   (`shadows.active.v1`, then Open sheet): Start, a Reset from Trackers, one from the SFR or Chrome popover, End with a
   power kept, Undo each, then Log session mid-encounter. Then `?encounter=off`: no block. Screenshots or page text of
   each state go in the PR.
9. The mutation tests (§11), each against the built code, pasted.
10. `npm run phone-check` on `main` and on the branch, one table; `npm run verify`.

## 13. Stop and ask

**Stop and ask the conductor if:**
- a Reset with no encounter open differs from `main`'s in any way (example 4);
- `chargeRunning` can't be reused as is for End (a second charging path would be a second writer);
- a test outside §5's list breaks for a reason other than the schema literals or the sample;
- `phone-check` moves a frame on the branch and not on `main`;
- a player-visible string shows with the switch off.

**Not a stop:** the 41 `"0.46"` literals and the regenerated sample (the bump moves them); a chrome smoke test that
counts audit entries and now sees the same count (nothing changes switched off).

## 14. Close-out

`close-the-session` skill, *Rule or shape*:
- Decisions N and N+1 pasted into `SCHEMA.md` §4, *Built* filled; their INDEX §3 lines under a new topic **Encounters
  on the sheet**; supersession: none, extensions as written.
- SCHEMA §3 (the character file): `trackers.encounter`.
- `docs/plans/encounter-mode/changelog-pending.md`: created, with draft player lines for EN5's launch ("Start an
  encounter and the sheet counts its rounds." / "End it and choose what keeps running."). No `CHANGELOG.md` line, no app
  bump.
- The plan: EN1's row **built**, with the version and PR; §2's *Ending the session mid-encounter* sentence corrected to
  one entry (ENQ32); ENQ31–ENQ34 into §6 with Ken's answers. (§3's names were fixed with this order's draft.)
- STATE §3's row: EN1 built, EN2 next. `docs/log/2026.md` entry; `docs/log/shipped.md` row "(switched off; character
  schema N, no app or data bump)".
- **PR title:** `EN1: the encounter as state, switched off (Decisions N, N+1)`. Body: the template's sections, **Where
  the order didn't fit** (empty is fine), "The walkthrough, done" with what was seen, the voice pass's strings.

**Review checklist** (beyond the suite passing):
- [ ] A Reset with no encounter is byte-for-byte `main`'s: example 4, and the reviewer's own probe on a chrome character.
- [ ] Both popover doors and Trackers' count the round (example 12, and the reviewer clicks each in the preview).
- [ ] End reuses `chargeRunning` and the one SFR-clear helper: `grep -n "\.turn = 0" src/engine/engine.js` finds the
      helper only.
- [ ] Chrome after End: `billed` and `uses` empty, extras kept (example 7), and the Chrome popover's draw reads the kept
      parts only.
- [ ] `migrate()`'s `from` never exceeds the last `seq` (example 10), and an unlocked file's encounter is `null`.
- [ ] Switched off, nothing renders: example 11, and the reviewer's own look with `?encounter=off`.
- [ ] Log session mid-encounter is one entry and one Undo (example 14).
- [ ] Every §9 string is in the PR's voice-pass list.
- [ ] The plan's §2 sentence on Log session's entry matches ENQ32's answer (§14).

## 15. Handing it over

The two prompts in `docs/WORK-ORDERS.md` with this order's path, `docs/plans/encounter-mode/EN1-the-encounter-as-state.md`.
This order's traps:
- **The names.** `startEncounter`, `endEncounter` and `encounterWrapUp` are GM mode's table functions. Use
  `encounterStart`, `encounterEnd` and `encounterState`, and grep before adding any other.
- **`hasEffect`.** Without the round in it, a quiet round can't be applied and the encounter never advances. Example 3
  pins it.
- **Order inside End.** Clear the round's SFR before `chargeRunning`, as `applyReset` does, or a kept power's scene cost
  lands on top of the old round's count.
- **`from` is the Start entry's `seq`,** computed before `commit` records it: last `seq` + 1. Read `recordAction` before
  writing it.
- **`logSession` keeps nothing.** Call `encounterEnd(ch, {})`; Log session's own steps then switch everything off as
  they do now.
- **The act-panel chains.** `encend` must reach every `if`/`switch` on `st.kind`; a default branch that treats an unknown
  kind as Reset would apply a Reset on End. Grep `st.kind` and `S.act.kind`.
- **The test harness's feature key.** Boot with `shadows.feature.encounter: "on"` in storage, as `GM_ON` did for GM mode.
