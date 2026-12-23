# Work order EN3: timers

**Plan:** [encounter-mode](../encounter-mode.md), session EN3: §2 (*Timed effects*), §3 (`trackers.timers`), §5 (*A timer
counted twice*), ENQ27, and the timer rows of [EN0's inventory](EN0-inventory.md) §5. Everything that lasts a number of
rounds counts down in one place, on the Turn Reset the sheet already has.

**Status:** **approved 2026-12-22** by Ken ("Accept and approve"), in the conductor session. ENQ42–ENQ48 are all Default.
**Built** (Decisions 366 and 367, PR #507). Re-pre-flighted 2026-12-22 on `a2e936e`, after CH7 (PR 503) merged. Drafted 2026-12-21 by Claude (Opus), EN2's reviewer.
**Branch:** the builder's own, cut from `main`.
**Runs beside:** EN4, only if it stays out of `trackers.timers`,
`applyReset`, `encounterEnd` and the panel's Conditions section.
**Tier:** Rule or shape, switched off (`FEATURES.encounter`), with a character schema bump.

**After [CH7](../cybernetics/CH7-tol-from-chrome-no-slots.md)** (`03b4144`, Decisions 363–365), re-checked by running it:
1. **TOL on a Reset that ends a DeSync is fixed there** (Ken: "CH7's build"). `applyReset` reads `exhaustion.after` last, and the
   Reset panel's TOL line comes from `Engine.resetTol`, a dry run on a copy. EN3 keeps both, and one word in it needs care:
   `resetTol().ended` is what the line credits ("then 3 as Limb DeSync ends"), so it stays **System Failure rows only**.
   Fed every timer, it would say TOL came back "as Stunned ends".
2. The order inside `applyReset` hasn't moved: the bill, `chromeClear`, the countdown, the check's outcome, `exhaustion.after`,
   the round.
3. `chromeOffline`, `cyberwareLocations` and `chromeGrants` are unchanged, and DeSync still reads an arm and its hand as two
   places (`cySpot`'s one-place rule is for installing). **New: `derived()` now reaches the timer list** (`derivedStats` →
   `chromeLift` → `cyberware` → `chromeOffline`). §5 says what that forbids.
4. The next character schema after 0.48, the next decisions after 365, the next `ENQ` after 48, on the day of the build.

**Pre-flight:** against `a2e936e` (first drafted against `f6d2c91`). Engine probes were run from scratch scripts on `main`, on a
prototype of the list's move (about 20 lines of `engine.js`, two of `sheet.js`), and on a copy of the data with the timer tags in.
All were thrown away.

| Probe | On `main` |
|---|---|
| Limb DeSync on a chromed left arm, two Resets | `trackers.chrome.timers` is `[{ from:"limb-desync", rounds:2, location:"arm", side:"left", cond:true }]`; 1 left after the first Reset; the second empties it and takes DeSynced off |
| **The same, with DeSynced's note edited** | The timer ends and **DeSynced stays on**. `chromeTimerCond` finds the Condition by its note, which the player can type over. A defect today; the new shape fixes it (§8) |
| End encounter with that timer running | The timer and DeSynced both stay |
| Icebound Resilience, rank 2 (the book: 4 rounds) | Still running after 6 Resets |
| Blood of Valhalla stopped, then started again | Starts at once (the book: not until its crash is over) |
| Nanomed Kit, BOD 8, 20 damage | Proposes 8 HP and heals all 8 on the press (20 → 12); a second dose proposes 4 |
| **Prototype:** a file saved by `main` with a timer, moved, then its two newest entries undone | The Conditions go back and **the timer doesn't**: the old entries' patches name `trackers.chrome.timers`, which is gone. §8 rewrites those paths |
| Every stat 8, Class II NCI, a passive +4 BOD Mod in the left arm, a 4-Energy part on, 5 Exhaustion; the arm DeSyncs; two Resets | TOL 5/10, then **2/7** with the arm offline, so a BOD check (TH 2) that wasn't due before. First Reset: 2 Exhaustion, 0/7. Second, which ends the DeSync: 4 more, "0 → −4", and `resetTol`, `exhaustion.after` and the character all say **−1** (−1/10) |
| The same body with 5 Exhaustion on the ending Reset itself | "2 → 0", then 3; lands 3/10 |
| **HP on that Reset isn't fixed:** the same arm, 20 damage, Bleeding, the second Reset | The panel says "HP left: 19 → 18". The character lands on **48**, because the arm's Health Levels come back after the ticks (40 HP → 70). See §13 |
| **Prototype:** the list's reader asking `cyberware(ch)` whether a part is held | `derived()` calls it 1,359 deep and swallows the overflow: right numbers, 430 ms in place of 1 ms. Asking `grantSources` or `runningPowers` didn't loop |

**What reading found:**
- **Hush can't be a countdown.** EN0 called it a timer, but the book has the GM roll its length and keep it from the
  player (`0460`, *Anodyne "Hush"*). ENQ46.
- **EN0 missed two effects with a length:** the NanoFactory (5 HP a round while on, up to 20 rounds) and Battleborn Instinct
  (WILL rounds). ENQ48.
- **The nanomed panel's heading can't take focus** (`<h3>` with no `tabindex`, `sheet.js:1797`), and its Apply returns
  focus nowhere. Neither matters on Trackers today; both do once it opens in the panel.
- **`rules.test.mjs`'s R16 reads Icebound Resilience's `grants[0]`.** The timer tag goes last in its list, never first.
- **GM mode's row Conditions already have `rounds`** (`_rowConditions`, Decision 182): a Condition at 1 ends on Reset and its
  recovery line isn't drawn. The sheet does the same. GM mode's are the row's own; nothing crosses (§7).

**Carried over from EN2.** *The order's misses:*
- The Undo toast sat under the bottom sheet; then, once it showed over it, pressing Undo dropped focus on the page behind.
  A fix opens the next path: §9 says what shows over the panel and where focus goes after.
- Focus on Unpin, and when the window crosses 1280px. Rows this order adds are redrawn by both.
- A second press of a panel's button wiped the open form. `actOpenInPanel` keeps it now; new keys in `S.act` must survive it.
- `initiative` as a bare total dropped Hyper Vigilance's 1d4. A shape carries everything its display needs: §8's rows do.
- The strip's SFR pill was read-only; two guards that list functions by name weren't in the sweep; §1 and §9 disagreed about
  Esc and announcing a close; one test pressed something no card reaches; one example character can't be built (chrome with
  supernatural SFR).
- "Nothing reaches the popover" was false: Undo of End brings an encounter back under an open popover. **Undo is a door.**
  §5 lists the states it can restore.

*From CH7's review:* the panel stated a number worked out before a later step of the same press moved it. Every figure a Reset
line states is checked against the character after Apply. And a fixture built to move a stat must cross a step: the synergy curve
is flat from BOD 11 to 15.

*The build's:*
- End's form opened out of sight under the head, and a focus fallback was removed.
- `loName` was left behind when its binder moved, and no test pressed Reload. A moved function needs a test that calls it.
- `aria-label` and `aria-haspopup` kept saying "Vitals" and "dialog" after the control changed what it opened.
- jsdom sees no scroll, stacking or layout. Those need `phone-check` frames or a look in the preview, and §11 says which.

---

## 1. Goal and Done when

A player is Stunned for 1d4 rounds and rolls a 3. They open the Stunned chip and type 3. Each Turn Reset takes one off,
wherever it's pressed, and the third takes Stunned off and says so. True Faith shows how many of its 12 rounds are left.
Icebound Resilience stops by itself. A Nanomed Kit used in a fight heals a point a round instead of all at once.

**Done when** (switch on):
- `trackers.timers` is the only list. `trackers.chrome.timers` is gone, and an older file's timers move across once, with
  the same rounds left, and its Undo still works.
- A Condition can be given its rounds left, changed or cleared, on Main, in the Pain & Conditions popover and in the panel.
  However the Condition goes (its ✕, a kit, an Aberration, a form, Undo), its timer goes with it.
- Every Turn Reset counts each timer down once, in or out of an encounter. The Reset panel says what will end before Apply.
- True Faith, Hallucinations, Between Forms, the crash after Blood of Valhalla and the Nano Surgical Factory start from the
  panel; Icebound Resilience's timer starts with the power and stops it.
- A Nanomed Kit used in an encounter clears its Conditions now and heals through the Resets.
- End encounter lists what's still counting, beside what's still running. A logged session ends every timer.
- Every press puts focus where §9 says, on screen, with Undo showing over it.

**Switched off, nothing changes for a player.** System Failure's timers are the only ones, and read as they do now.

## 2. Tier, versions, numbers

- **App:** no bump (Decision 173). Player lines go in `changelog-pending.md`.
- **Game data:** no bump. The tags change nothing a character computes with the switch off (Decision 68; EN2's `initiative`
  is the precedent).
- **Character schema:** the next. The samples are rebuilt (`tools/sample-table.mjs`), since they carry the number.
- **Decisions:** N and N+1, the next free on `origin/main`. **Flags:** none.

## 3. Decisions, drafted in full

```
N. **Everything that lasts a number of rounds is one list, and every Turn Reset counts it down once.**
     *<date> · Ken + Claude · Touches: trackers.timers, trackers.chrome.timers (removed), timersOf, Engine.timers, setConditionRounds, countDown, clearTimer, systemFailure, chromeOffline, removeCondition, conditionState, conditionInfoHtml, resolveReset, applyReset, encounterEnd, logSession, _gateTimers, undoLastAction, Conditions with a length, System Failure, Turn Reset, End encounter, Decision 352, ENQ27, ENQ42, ENQ43, EN3*
     - **Decided:** `trackers.timers` holds each count of rounds left: a System Failure row, a Condition the character has,
       or an effect. Every Turn Reset takes one off each, in or out of an encounter; at 0 a timer ends, taking its Condition
       off or stopping its power. A Condition's length is typed on its opened chip, and its timer leaves with it. End
       encounter lists timers beside what's running, each ticked **End it**; a logged session ends them all. Load and Undo
       share one gate.
     - **Why:** one list can't count a System Failure twice or miss it (the plan's §5), and the player already closes a
       round with Turn Reset (359).
     - **Rejected:** an encounter-only list beside chrome's (ENQ27); rounds stored on the Condition's own entry, as GM
       mode's rows do (182): effects and System Failure have no entry to hold them; asking the length when a Condition is
       added (adding is one tap, W14, and most have none).
     - **Replaces:** 352 in part (its timers move; a Condition is matched by what added it, never by its note); 360 in part
       (End lists timers too). Extends 283 (the opened chip) and 359.
     - **Revisit if:** GM mode drives a player's rounds (W204).
     - **Built:** …

N+1. **An effect's length is data the player starts; a timed heal lands at Turn Reset.**
     *<date> · Ken + Claude · Touches: grants timer, cyberware (data) timer, recoveryRules.nanomed, Engine.timerStarts, startTimer, endTimer, startPower, startCheck, stopPower, runningPowers, roundHeals, heal, nanomedKit, witheringDamage, True Faith, Hallucinations, Between Forms, Icebound Resilience, Blood of Valhalla, Nanomed Kit, Nano Surgical Factory, Anodyne Hush, Decision 11, Decision 105, Decision 266, Decision 268, ENQ44–ENQ48, EN3*
     - **Decided:** A `timer` tag gives an effect's rounds: a number, a rank's, a stat's, or a die the player rolls and types.
       Icebound Resilience's starts with the power and stops it. Blood of Valhalla can't restart while its crash counts.
       In an encounter a Nanomed Kit clears its Conditions at once and heals at each Reset; outside one it heals at once, as
       before. A timed heal comes after the supernatural ones and trims Withering as `heal()` does. A timed heal ended at
       End encounter gives what it had left. Hush has no timer: the GM keeps its length.
     - **Why:** the lengths are the book's; the sheet rolls nothing (11); a round's healing already happens at Reset (268).
     - **Rejected:** applying the crash's −4 or a hallucination's failed checks (only a Condition's penalty reaches a check,
       CHQ73); a timer for one-round effects (EN0); a countdown for Hush with the length hidden (the sheet would know
       what the GM is keeping).
     - **Replaces:** 105 in part (in an encounter the kit heals by the round); 266 in part ("counting rounds down" was
       rejected there; its Revisit if happened). Extends 268.
     - **Revisit if:** EN4's **Use** starts these; the book prices the NanoFactory's recovery.
     - **Built:** …
```

Mark 352, 360, 105 and 266 `→ **Superseded in part by**` in SCHEMA §4 and INDEX §3.

## 4. Questions for Ken

All seven answered by Ken, 2026-12-22: **Default**.

| # | Question | Default |
|---|---|---|
| **ENQ42** | Where does a player type how long a Condition lasts? | **On its opened chip**, a "Rounds left" box beside the note. Adding stays one tap; blank means until something ends it. |
| **ENQ43** | What does End encounter do with timers still counting? Today it leaves System Failure's running | **Lists them under Still running, each with End it ticked**, as powers and chrome are. Untick one to carry it into a fight that follows. |
| **ENQ44** | Does a Nanomed Kit heal round by round? Today it gives all its HP on the press | **Yes, in an encounter:** 1 HP at each Turn Reset for BOD rounds, as the book says. Outside one, all at once, as now. The Nano Surgical Factory works the same: 1 Health Level at once, then 5 HP a round for 3 rounds. |
| **ENQ45** | A fight ends with healing still to come. Is it lost? | **No.** Ending the timer gives the rest at once: the nanites keep working after the shooting stops. |
| **ENQ46** | Anodyne "Hush": EN0 listed it as a timer, but the book has the GM roll its length and not tell the player | **No timer.** It stays as text, and the sheet's Pain doesn't move. |
| **ENQ47** | Blood of Valhalla can't restart until its crash (1d4 rounds) is over. Refuse Start, or warn? | **Refuse, and say how many rounds are left**, as Start already refuses what the pool can't pay. The −4 stays text. If the player never starts the crash, nothing is refused. |
| **ENQ48** | EN0 missed the NanoFactory (up to 20 rounds of healing while on, then a recovery time) and Battleborn Instinct (WILL rounds) | **Leave both as text, and make them a wish.** Battleborn Instinct needs a Start that spends its SFR, which players would see with the switch off. The NanoFactory's 20 rounds are a budget that refills by the hour, not a countdown. |

**Not asked:** the panel shows a hallucination's or the aura's words and moves no number (CHQ73 settled that for System
Failure's penalties).

## 5. The assumption sweep

Found with `grep -n "chromeExtrasOf\|\.timers\|timersEnded\|chrome\.ended"`, `grep -n "removeCondition(\|\.conditions *="`,
`grep -n "roundHeals\|runningPowers\|startPower("` and `grep -n "conditionsHtml\|conditionState"` over `src/`.

**The list moves**

| What | Today (where, `engine.js` unless named) | After |
|---|---|---|
| `newCharacter()` | `chrome.timers: []` (`143`) | `trackers.timers: []`; `chrome` has six keys |
| `chromeExtras` | Gates and returns `timers` (`5746`) | Neither. `chromeSet`, `chromeWrite`, `chromeClear`, `encounterEnd` and `logSession` spread it, so they stop carrying timers with no edit of their own |
| `chromeTimer` | The gate for one row (`5722`) | The System Failure branch of `timersOf`'s, unchanged in what it accepts (rounds 1–10) |
| `resolveReset` | `chrome.timers`, and `due` when there are any (`3610`, `3614`) | `timers` at the top level, every kind; `due` reads it, so `encounterState().resetDue` follows |
| `applyReset` | `chrome.ended` (`3653`, `3664`) | `timersEnded` at the top level, every kind. `chrome.ended` stays, System Failure rows only |
| `resetTol` (CH7, `3669`) | Hands the Reset panel `chrome.ended` to credit for TOL | No edit, because `chrome.ended` keeps its meaning. A test pins it (EN3 18) |
| `logSession` | Ends them and names them (`4440`) | `endTimers`, after End's own; the names of both, read before anything ends |
| `encounterEnd` | Keeps them (`7156`) | §8's `keep.timers` |
| `chromeOffline`, `chromeTimerLines`, `chromeDeSynced`, `systemFailure`, `clearTimer`, `chromeCountDown` | Read or write `chrome.timers` (`6346`, `6395`, `6502`, `6721`, `6749`, `6739`) | Read System Failure rows only. **`clearTimer`'s index is the shared list's**, and `chromeTimerLines` hands out that index |
| `migrate()` | `chromeMigrate` (`8355`) | §8's move, before it |
| `undoLastAction` | Gates `encounter` (`8063`) | Gates `timers` too |
| `sheet.js` | `r.chrome.timers` in the Reset panel (`1712`) and its label (`5994`); `run.timers` (`2111`, `2186`); Log session (`6290`) | The first two read `r.timers`; the rest follow |
| `_seatStandIn` (GM mode, `13202`) | A player's copy, with the row's Conditions laid over it | Keeps System Failure rows only, so a claimed row reads as on `main`. Otherwise `resolveEncounterReset` would name a kit as healing the row (`roundHeals`, `12964`) |

**`derived()` reads this list.** Since CH7, TOL and WILL go through `chromeOffline`. So `chromeOffline` and `chromeDeSynced` read
System Failure rows without asking about any other kind, and `timersOf` checks an installed part (the Nano Surgical Factory) in
`cyRows(ch)`, never `cyberware(ch)`: that one calls `chromeOffline`, which is the loop in the pre-flight.

**Conditions**

| What | Today | After |
|---|---|---|
| `removeCondition` (`1639`) | Splices the entry. Every way a sheet's Condition goes calls it: the ✕, `heal`, a form's `ends` (`936`), `applyReset`'s enders, `chromeTimerCond` | Also drops that Condition's timer and clears `cond` on the System Failure row that added it. GM mode calls it on a shim with Conditions only (`12805`): no list, no work |
| `chromeTimerCond` (`6730`) | By id and note | By id, only while `cond` is true. `removeCondition` keeps `cond` honest, so an edited note can't strand it and one arm's timer can't take another limb's |
| `conditionState().active[]` | No length | `rounds`, and `counted: "failure"` when a System Failure row owns it |
| `conditionInfoHtml`, the chip | Effect, recovery, note | Plus "Rounds left"; the chip says "3 rounds" |
| Drawn by | Main, the popover, the panel, a GM's read-only seat | The first three. The seat (`S.screen==="table"`) and the switched-off sheet draw what `main` does |
| Print (`pConditionsHtml`) | A tick list | Unchanged: a printed count is stale by the next round |
| The Reset panel's "What each Condition needs to end" | Every Condition | Not one that ends on this press |
| A Condition ended by an Aberration on the same press (`r.ends`) | One line | Still one: its timer isn't listed too |

**Powers and heals**

| What | Today | After |
|---|---|---|
| `startPower` / `stopPower` (`7008`) | Write `running` | Start also writes the timer **when the caller asks** (`{ count:true }`, which the UI passes only with the switch on). Stop drops it |
| Every other way a power stops (`chargeRunning`, leaving a form, End, Log session) | Writes `running` | No edit: a timer whose power isn't running reads as nothing, and the next write drops it. Start always writes a fresh one, so an old count can't come back |
| `runningPowers` rows | No length | `rounds` or null. `sfrRunsHtml` and a power's card say "running · 2 rounds left" |
| `startCheck` | Five refusals | A sixth: the crash |
| `roundHeals` (`3528`) | Form and powers, `_supernaturalHeal` | Then timed heals, each from the last one's result, by `_healMath`; rows gain `hl:null` |
| `applyReset` never writes `witheringDamage` | True (`3633`'s comment) | It trims it to the damage left, which only a timed heal can need. Fix the comment |
| `heal({ kind:"nanomed" })` | HP at once; refuses with nothing to heal or clear | `byRound:true` heals nothing now and starts the timer; it refuses only what it refuses today |

**What Undo can bring back** (each needs the gate, and a look at focus): a timer whose Condition is back too; a timer for a
kit or part since removed; a panel closed by End, over an open popover; an entry written before the move.

**Guards that name functions or shapes:** the CH4 TOL-writer guard (`engine.test.mjs:18248`: `clearTimer`,
`chromeCountDown`); the CH4 slice guard, which finds its text by the comment `// ── System Failure (Decision 352) ──`; the
six/seven-key pins; CH6's part-key list (`KEYS`, gains `timer`); AE2's list of functions reading `tn`/`th` (nothing here
should join it); the unread-key guard (every key in a `timer` tag is read).

**Text:** the kit panel's "If it's cut short, lower the number." is wrong round by round and isn't drawn then.
`grep -n "12-round\|1d4 rounds" src/data/shadows-data.js`: the traits' words stay. Vocab rows are EN5's.

## 6. Read first

- `CLAUDE.md`: constraints 5, 7, 8, 9, 10; *Decisions*.
- SCHEMA §4: 11, 105, 220, 266, 268, 283, 352, 359–365.
- `engine.js`: the functions §5 names, and `modAt`, `grantSources`, `_healMath`, `_supernaturalHeal`, `_arrayDiff`, `_applyOp`.
- `sheet.js`: `conditionsHtml`, `conditionInfoHtml`, `encounterPanelHtml`, `encendPanelHtml`, `resetPanelHtml`,
  `nanomedPanelHtml`, `sfrRunsHtml`, `newActForm`, `actInput`, `homeOf` to `focusPanelOpener`, `bindVitalControls`,
  `bindActControls`. `shared.js`: `toastLanding`.

## 7. Out of scope

- **Uses** (EN4). True Faith's **Start** doesn't count against "once per encounter" yet. EN4's **Use** calls `startTimer`.
- **End's effects and the wrap-up** (EN5), and Conditions that end "at the end of the scene".
- **A Condition on someone else**, GM mode's rows, and any crossing between them and a player's file (W204).
- **Applying a timed effect's penalty** to a check, Pain or Natural Armor. Icebound's armor works as it does today.
- Regeneration from Between Forms, the factory's four doses, "another kit inside a day" beyond the dose picker.
- One-round effects, spells' durations, charging (W207), Vocab rows, turning the switch on.

## 8. The shapes

**Stored:** `trackers.timers`, a list of at most 24. Each entry is exactly one of:

```
{ from:"limb-desync", rounds, rid?, rids?, location?, side?, cond? }   // System Failure: today's entry, unchanged
{ condition:"stunned", location?, rounds }                              // one for each Condition held (conditionKey)
{ effect:"true-faith", rounds }                                         // one for each effect
{ effect:"nanomed-kit", rounds, of, every }                             // a timed heal; two can run at once
```

`rounds` is a whole number: 1–10 for `from`, 1–99 for the rest. `of` is the rounds it started with (`rounds` ≤ `of` ≤ 99) and
`every` is 1–5. `of` is stored because BOD can change mid-heal, so the schedule can't be computed later.

**`timersOf(ch)`** is the one normalizer: load, Undo (`_gateTimers`) and every reader use it. It drops an entry with none or
more than one of `from`, `condition` and `effect`; rounds out of range; a Condition the character doesn't have, or a second
for the same one; an effect the character has no source for; an effect tied to a power that isn't running (Icebound); a
second of an effect that isn't a heal; and every key not listed. A kit's source is `recoveryRules.nanomed`, not the
inventory: the kit is used up.

**`migrate()`:** when `trackers.chrome.timers` is an array, append it to `trackers.timers`, then let `chromeMigrate` drop the
key. In the same step rewrite each `audit[].patch[].path` that starts `["trackers","chrome","timers"]` to
`["trackers","timers"]`; the entries keep their shape, so an old Undo works. `_fillDefaults` has already made
`trackers.timers` an empty array by then: test for the **old** key, never for the new one missing. Running it twice changes
nothing.

**Data.** `{ "type":"timer", "rounds": R, … }` in `grants`, **last in its list**. `R` is a number; `{ plus, perRank }` read by
`modAt`; `{ stat }` or `{ derived }`; or `{ die:"1d4" }`, typed by the player, 1 to the die's top.

| Row | Tag |
|---|---|
| True Faith | `rounds: 12` |
| Hallucinations | `rounds: { die:"1d4" }` |
| Between Forms | `rounds: { derived:"WILL" }`. It has no `grants` yet |
| Icebound Resilience | `rounds: { plus:3, perRank:1 }`, `run: true` (starts and stops with the power) |
| Blood of Valhalla | `rounds: { die:"1d4" }`, `after: true` (its crash: bars Start while it counts; offered while the power isn't running) |
| Nano Surgical Factory (`cyberware`) | a `timer` key on the part: `{ rounds:3, heal:5, first:{ hl:1 } }`. Not in `grants`, whose types `cyGrantText` words one by one |
| `recoveryRules.nanomed` | `gear:"nanomed-kit"`, `healPerRound:1`, beside `roundsStat` |

Each tag has a `text`, one short line for the row (§9).

**Engine** (each total; a refusal is `{ ok:false, why }`):
- **`timers(ch)`** → `[{ index, key, kind:"failure"|"condition"|"effect", name, text, rounds, conditionIndex, heal, healLeft, run, canEnd }]`.
  `heal` is the HP the next Reset gives (0 when it isn't due), `healLeft` all it has to come. `key` is stable across a
  redraw (kind, id, place); a second kit shares its key.
- **`timerStarts(ch)`** → `[{ id, name, text, rounds, die, can:{ ok, why } }]`: what the character could start now. Never a
  `run` effect or the kit.
- **`startTimer(ch, id, { rounds })`**: `rounds` only for a die. Refuses an unlocked sheet, an effect not held or offline,
  one already counting (a heal may run twice), and a roll that isn't on the die.
- **`endTimer(ch, index)`**: an effect that isn't tied to a power. Gives `healLeft`.
- **`setConditionRounds(ch, index, rounds)`**: 1–99, or null to clear. Refuses one a System Failure row is counting.
- **`startPower(ch, id, { count })`**, **`heal(ch, { kind:"nanomed", dose, byRound })`**: §5.
- **`resolveReset().timers`** → `timers(ch)`'s rows with `rounds` after the Reset and `ends`. **`applyReset().timersEnded`** → names, every kind.
- **`encounterEnd(ch, { keep:{ powers, chrome, timers:[key] } })`** → adds `timersEnded` (names), `timersKept` (keys), `healed`.
  A kept power keeps its count without being named. `logSession().timersEnded` covers End's and its own.

**Inside `applyReset`:** ticks, checks and running powers as now; then every heal, the timed ones last, against the ticked
damage; then Conditions, chrome's bill and `chromeClear`; then the countdown; then the check's outcome, so a failure landed
now starts at its full count. A heal's last round heals and then ends. A timer that ends Bleeding ticks it one last time.

## 9. The UI

All new controls are drawn only with `featureOn("encounter")` on a player's own sheet (`S.screen==="sheet"`).

- **The opened chip** gains a number box, "Rounds left", after the note. It commits on change, like the note. Blank clears
  it. A refused value (0, 100, "x") says why and shows what was stored. A Condition System Failure counts shows its
  rounds as text: "System Failure ends this in 2 rounds."
- **Counting effects** are rows under the Conditions wherever `conditionsHtml` draws them: name, `text`, "9 rounds left",
  **End**. Main and the popover show only what's running, so one kept past End isn't hidden.
- **The panel's section** is headed "Conditions and timers" (`data-encsec="conditions"` stays) and also lists what can start:
  **Start True Faith**, or a "Rolled 1d4" box and **Start** for a die. A disabled Start says why.
- **System Failure's rows stay in Chrome**, and Icebound's count stays on its row in SFR. Neither is repeated below.
- **Nanomed Kit** is a button in the panel's Actions when the character carries one. The same form as Trackers', opened in the
  panel: `tabindex="-1"` on its heading, no HP box in an encounter, and "Heals 1 HP at each Turn Reset, 8 in all."
- **The Reset panel** says each ending in its result lines: "Stunned ends: 3 rounds are up.", "Icebound Resilience stops.",
  "Nanomed Kit heals 1 HP: HP left 12 → 13."
  The TOL line is CH7's, unchanged.
- **End's panel** lists timers after chrome: "Stunned · 2 rounds left", **End it** ticked. A heal's row adds "Gives its last
  4 HP now."
- **Announced:** a Reset in an encounter says "Round 4. Stunned ended." in the one message EN2 sends, never two.

**Where things land.** The panel scrolls, its head is sticky, and a form opens directly under the head. "In view" means
through `showInPanel`, clear of the head. The Undo toast shows over the panel after every commit here; pressing Undo, or its
leaving with focus inside, goes to `toastLanding()` (the round's heading when the sheet is open).

| Press | Record | What shows, and where | Focus |
|---|---|---|---|
| **Rounds left**, changed | "Stunned: 3 rounds left" / "Stunned: no count" | The chip and box, in place; the panel doesn't jump | Where the player moved it; the box if they pressed Enter |
| **Rounds left**, refused | none | A notice; the box shows the stored value | The box |
| A chip's ✕, with a timer | "Cleared: Stunned", as now | The chip and its count go together | As now: the next chip, or Add a Condition |
| **Start** (effect) | "Started True Faith: 12 rounds" | Its row under the Conditions | The new row's **End**, in view |
| **Start**, no roll typed | none | A notice | The roll box |
| **End** (effect) | "Ended True Faith" (a heal adds "+4 HP") | The row goes; its Start comes back if it has one | Its **Start**, else the next **End**, else the section's heading, in view. On Main: the next **End**, else Add a Condition |
| Start / Stop Icebound | As now | Its SFR row, with the count | As now |
| Panel's **Nanomed Kit** | none | The form under the head; a second press keeps it | The form's heading, in view |
| Kit's **Apply** (panel) | "Nanomed Kit: cleared Bleeding, heals 8 HP over 8 rounds, one from your gear" | Its row under the Conditions | The panel's **Nanomed Kit**, or the Actions heading if that was the last one, in view |
| Kit's **Cancel** (panel) | none | Panel | **Nanomed Kit** |
| **Turn Reset** | none | The form under the head, ending lines in its results | Its heading, as now |
| Reset's **Apply** | "Turn Reset: Round 3 ended, …, Stunned ended" | Ended rows and chips are gone; a row that focus was on is gone too | The panel's **Turn Reset**, as now |
| End's **Apply** | EN1's label, and "Stunned ended" | The vitals; kept timers show on Main | **Start encounter**, as now |
| Undo of any of these | The entry goes | The timer, Condition, HP and gear come back together | `toastLanding()` |

**Copy** needs a voice pass: every string above, pasted into the PR as it renders. Tool voice. Drafted `text` lines: True
Faith "Supernatural beings near you suffer; their powers on you mostly fail."; Hallucinations "Awareness and Combat Sense
fail."; Between Forms "One piece of the wolf."; the crash, named "Blood of Valhalla's crash", "−4 to combat actions, less 1
a rank past the first."; the factory "5 HP a round."

## 10. Worked examples, as named tests

`tests/engine.test.mjs`, written first and failing on `main` unless marked:

1. `EN3 1: an older file's timers move once, with their rounds, and count once`: `main`'s saved Limb DeSync character with
   2 left, through `migrate()` twice, then one Reset: 1 left, one entry, no `chrome.timers`.
2. `EN3 2: Undo works across the move`: that file's Reset and failure undone: no timer, no DeSynced, no parts offline.
3. `EN3 3: a Condition counts down and comes off`: Stunned for 3; three Resets with no encounter open; gone on the third,
   named in `timersEnded`.
4. `EN3 4: a Condition's timer goes however the Condition goes`: the ✕'s writer, a Nanomed Kit on Poisoned, Quick Clot on
   Bleeding, a form that ends one; adding it again starts with no count.
5. `EN3 5: an edited note doesn't strand DeSynced`: the pre-flight's probe.
6. `EN3 6: one failure's timer never takes another's Condition`: the arm's DeSynced cleared by hand, the leg DeSyncs, the
   arm's timer ends: DeSynced is still on.
7. `EN3 7: an effect's rounds come from its tag`: every tagged row in the data, the expected number computed from the tag and
   the character; a die takes 1 to its top and refuses 0, its top + 1, 1.5 and "x".
8. `EN3 8: Icebound Resilience stops when its rounds are up`: rank 2, four Resets; without `count`, still running after six
   (that half passes on `main`).
9. `EN3 9: Blood of Valhalla waits out its crash`: refused with the rounds left, allowed the Reset it ends.
10. `EN3 10: a kit used in a fight heals by the round`: BOD 8, 20 damage: 20 on the press, 12 after eight Resets; dose 2
    heals on the second, fourth, sixth and eighth, 4 in all, which is `nanomedKit`'s `proposed` for every dose and every
    BOD 1–12.
11. `EN3 11: ticks, then heals, then the end`: Bleeding for 1 round with a kit running: −1, +1, Bleeding off, in one Reset;
    Withering never exceeds the damage left.
12. `EN3 12: End ends what's ticked and keeps what isn't, by key`: a kit with 4 to come gives 4; a kept one keeps its rounds.
13. `EN3 13: a logged session ends every timer, in or out of an encounter, and names each once`.

`tests/hostile.test.mjs`: `EN3 14: a hostile timers list is safe on load and on Undo`, with entries of two kinds, a stranger's
effect, `__proto__`, 40 entries, rounds of 1e9, `of` under `rounds`, and a list under both keys.

A new `tests/smoke-sheet-encounter-timers.test.mjs`, at 1300px and 390px:

15. `EN3 15: switched off, nothing new draws`: no box, row, Start or kit button on any tab or popover, a System Failure timer
    reading as today (passes on `main`).
16. `EN3 16: rounds typed on a chip, on Main, in the popover and in the panel`: the same entry from each.
17. `EN3 17: Start, End and the kit land as the table says`: each focus row of §9, by a real press.
18. `EN3 18: the Reset panel names what ends, once`: with an Aberration ending the same Condition; and with Stunned and a DeSync
    both ending on an overdrawn Reset, the TOL line credits Limb DeSync alone.
19. `EN3 19: Undo over the panel puts the timer, the Condition and the gear back, and keeps focus on the sheet`.
20. `EN3 20: a second press of Nanomed Kit keeps the dose picked`, and End's form keeps its ticks when a timer ends under it.
21. `EN3 21: a GM's copy of a player's sheet draws no controls, and a claimed row heals as it did`.

## 11. Tests beyond the examples

- **Nothing else moves:** `resolveReset`, `applyReset`, `chromeRun` and `logSession` outputs for the CH4 characters, taken in
  a scratch worktree on `main` first, equal after moving `chrome.timers` to `timers` and adding `timersEnded`.
- **No loop:** `derived()` on a character with an installed Nano Surgical Factory counting and a DeSync reads the list as often as
  it does with the DeSync alone. A time limit would be flaky; count the calls.
- **Totality:** every new export on `null`, `{}`, a new character and a hostile one.
- **Buildable:** no example mixes chrome with a Vampire's or a Werewolf's SFR.
- **Mutation-test:** the countdown run twice; `removeCondition` not dropping the timer (4); the match by note put back (5);
  `cond` left set (6); the audit rewrite skipped (2); the gate left off Undo (14); `every` ignored (10); End by index
  instead of key (12); `chrome.ended` given every kind (18); `timersOf` reading `cyberware()` (no loop); `count` always on (8).
- **`phone-check`**, since jsdom sees no layout. Two new frames at each of `encounterFloors`' sizes: the panel with a chip
  open, two effects counting and a die to roll; End's form with three timers listed. No overflow, 24px or 44px targets, 11px
  text. Everything else is diffed against `main`, which already ends "Over budget at: all."

## 12. Steps

1. If `main` has moved past `a2e936e` in `src/` or `tests/`, re-run the header's probes and tell the conductor what moved.
2. In a scratch worktree on `main`: the fixture of §11 and a saved character for examples 1 and 2.
3. The move, alone: shape, gate, migration, readers, samples. Tests 1, 2, 5, 6, 14. `test:fast`, `test:sheet`.
4. Conditions' lengths, the countdown, `endTimers`. Tests 3, 4, 11 (its Bleeding half), 12, 13. `test:fast`, `test:table`.
5. The data tags and effects, Icebound, the crash, the heals. Tests 7–11. `test:fast`. `CH7 15`–`17` stay green
   with only their fixture's path changed.
6. The UI. Tests 15–21. `test:fast`, `test:sheet`, `test:table`.
7. The dev preview with `?encounter=on` at 1440px, 900px and 390px, from a scrolled panel each time: a Condition counted to
   its end, a kit, True Faith, Icebound, a DeSync, End with one kept, Undo after each. Look for what jsdom can't show: is the
   focused control in view, and can Undo be pressed? Then Unpin, and cross 1280px, with a chip open.
8. `phone-check`, close-out, the full `npm run verify`.

## 13. Stop and ask

**Stop if:** a player sees a difference with the switch off; a timer needs more stored than §8; a rule needs a length the book
doesn't give; a second place wants to count rounds;
the order inside `applyReset` has to change.

**HP on a Reset that ends a DeSync is fixed first, not here.** Ken, 2026-12-22: "Separate fix first" (the pre-flight's HP row). It
lands in its own PR before this is built, and changes only what the panel says: `Engine.resetHp`, beside `resetTol`, gives the HP the
character lands on, and the panel's last HP line ends ", then 49 as Limb DeSync ends". The At Zero check is still asked from the ticks
(Decision 268). This order's heal lines go before that ending, and `resetHp().ended` stays System Failure rows only, as `resetTol`'s does.
Re-check the line numbers here once it has merged.

**Expected breaks, not stops.** The prototype of the move, over the whole suite, broke these, each by naming `chrome.timers` or
its seven keys, or by comparing the sample's shape:
- `engine.test.mjs`: `CH3: Overdraw at Turn Reset is Exhaustion…`, `CH3: switched off after the round's first Use…`,
  `CH3: a logged session switches everything off…`, `CH3: the chrome tracker has exactly seven keys…`, `CH4 9`, `CH4 12`,
  `EN1 7`, `CH7: a DeSync ending on a Reset gives its TOL back…`.
- `hostile.test.mjs`: `CH3: a hostile trackers.chrome…`, `CH4: a hostile timers list…`, `CH4: the whole tracker is exactly
  seven keys…`.
- `sample-table.test.mjs`: `the committed sample is what the builder makes`, `the gate keeps the sample exactly as written`, until
  the sample is rebuilt.
- `smoke-sheet-chrome.test.mjs`: `CH3 16`, `CH3 21`. `smoke-sheet-chrome-fail.test.mjs`: `CH4 20`, and `CH7 15`, `16` and `17`,
  whose fixture sets `chrome.timers[0].rounds`.

Also expected: the schema version literals (`grep -n '"0\.48"' tests/*.mjs`), CH6's `KEYS` list, and the TOL-writer guard if a
function it names is renamed. With the tags in the data and nothing reading them, CH6's guard, the unread-key guard and R16
failed. R16 passes once the tag is last.

## 14. Close-out

- The `close-the-session` skill's items for this tier. `changelog-pending.md`, *EN3: timers*: "Give a Condition its rounds and
  the sheet counts them down. It comes off when they're up." / "Auras, crashes and hallucinations keep their own count, and
  Icebound Resilience stops on time." / "In a fight, a Nanomed Kit heals a round at a time."
- The plan: EN3's row built; ENQ42–ENQ48 into §6 with Ken's answers; §3's `{ source, rounds }` corrected to §8's shape. EN0:
  Hush's row, and the two it missed. A wish for ENQ48's pair. STATE §3's row. The log and the shipped board.
- **PR title:** `EN3: timers, switched off (Decisions N, N+1)`. The body says what each preview width showed, and lists the
  voice pass's strings.

**Review checklist**, beyond the suite passing:
- [ ] One countdown: the only code that lowers a `rounds` in `trackers.timers` is one function, called once by `applyReset`.
- [ ] `grep -n "chrome\.timers"` in `src/` finds only the migration.
- [ ] The sweep redone by grep, `removeCondition`'s callers first.
- [ ] A `main` character with a DeSync, opened on the branch: the same rounds, then Undo back past the failure.
- [ ] Every row of §9's table pressed by hand in a scrolled panel at 1440px and 390px: focus in view, Undo pressable.
- [ ] Switched off: `main` and the branch side by side, with a System Failure running.
- [ ] TOL in the Reset panel is where the character lands when a DeSync ends on that press, and the line credits only the DeSync.
- [ ] No effect id in `src/engine/` or `src/ui/`.

## 15. Handing it over

The two prompts in `docs/WORK-ORDERS.md` with this path. Traps:
- **`derived()` reads the timer list.** Nothing in `timersOf` may ask for a derived number, or for `cyberware(ch)`.
- **`_fillDefaults` makes the new key before your migration runs.** Test for the old one.
- **The engine doesn't know the switch.** `startPower` counts only when asked and `heal` goes by the round only when asked, or
  the live app changes.
- **`clearTimer` takes an index into the shared list.** A System Failure row's place among its own kind isn't its index.
- **End's form can sit open while a timer ends.** Its ticks are by key, never by index.
- **Never check "is it counting" by looking at the Condition's note.**
- **The tag goes last in `grants`.**
- **`resetDue` is still the only "unfinished round" test**, and it follows `resolveReset().due` by itself.
