# Work order CH4: when chrome fails

**Plan:** [cybernetics](../cybernetics.md), session CH4. Draws on the plan's §1 (*What it must respect*); §2 (*Energy and
capacity*, *Past zero*, *System Failure*, *EM pulses*, *Integration*); §3 (*Readers*, *On the page*); §5 (*Billing
twice, or never*); and Ken's CHQ18, CHQ19, CHQ21, CHQ26 and CHQ27. It takes up the failing half of W90: the BOD
check past zero, Aux taking over with its cumulative TH, the System Failure check and table, Standby and DeSynced
counted down by Turn Reset, EMS and **Hit by an EM pulse**, a single-use part fried when there's no NCI, the NCI at half
strength while it integrates, the Firewall's opposed check named, and Help rows for the words it adds.

**Status:** **Approved by Ken 2026-12-18**, in the conductor session ("Lets approve this plan and save the caster card update as a wishlist item", recorded on PR #488: issuecomment-7861894199; CHQ74 revised, the rest Default). Drafted 2026-12-18 by Claude (Opus), CH3's reviewer, from `main` with PR #487 merged.
Revised the same day to Ken's answers on PR #488: CHQ68–CHQ73 and CHQ75–CHQ78 Default; CHQ74 revised, so **Chrome
replaces TOL on Main** for a character who runs chrome (§4, §9). The caster card update he set aside is W195.
**Branch:** the builder's own, cut from `main`.
**Runs beside:** **CH2b** (chrome costs Sanity), which isn't drafted yet. Neither waits on the other, and whichever
merges second rebases. *Running beside CH2b* (below) lists what they share.
**Tier:** Rule or shape, with a **character schema bump**. It adds saved play state (`trackers.chrome`'s `aux`, `auxTH`,
`emsSpent` and `timers`; a row's `spent`), three rules (past zero, System Failure, EM pulses) and a data table. Its
table and Help rows move game data.

**Pre-flight:** against `3dbf84b` (`origin/main`, 2026-12-18, CH3 merged), with `private/` mounted. The probe
script is in the PR thread's notes, not committed. Findings:
- **Nothing fails yet.** Past zero is only more Overdraw: TOL 1 with Reflex Booster (3) on bills `{ draw:3, capacity:1,
  over:2 }` and lands on −1, and the next Reset bills `{ draw:3, capacity:0, over:3 }` and lands on −4. Overdraw has no
  floor below 0 TOL. 40 Energy on TOL 5 takes it to −30, then −70 (CH3's review). CHQ19 lets TOL go below zero, so the
  checks are the gate, not a floor (§8).
- **`migrate()` drops every key CH4 adds.** `trackers.chrome = { on:[], billed:[], uses:{}, aux:true, auxTH:3,
  emsSpent:1, timers:[…] }` comes out `{ on:[], billed:[], uses:{} }`. A row's `spent:true` is dropped by `cyRow`. CH3's
  gate (`chromeMigrate`, `engine.js:5482`) is exactly three keys, and its test "the chrome tracker has exactly three
  keys" pins that. **Both are expected breaks** (§13).
- **The NCI is already halved while it integrates.** `Engine.nci` (`engine.js:5500`) gives a Class II at
  `integrating: 2` `{ ems:1, aux:1, firewall:1, nsb:5, half:true }` and at 0 `{ ems:2, aux:2, firewall:2, nsb:10 }`.
  CH2a shows these numbers. CH4 only has to read them through `nci()` wherever play uses them.
- **Turn Reset already asks a check before it applies.** The Dying check is `resolveReset`'s
  `prompts.dyingCheck` (`engine.js:3523`), answered as `choices.dyingCheck: "pass"|"fail"`. The sheet refuses Apply until
  it's marked ("Mark the Dying check as passed or failed first.", `sheet.js:5511`). The engine reads a missing answer as
  no mark. The BOD check follows this pattern exactly. `resolveReset`'s prompts are `atZero`, `dyingCheck` and
  `concentration`.
- **A Breaker target already has one reader.** `sanState(ch).breaker` (`engine.js:3602`) is `{ target, pain, floor }`:
  Current SAN less Pain's Breaker penalty, never below the floor of 10 (Decision 331). Today it's `{ target:50, pain:0,
  floor:10 }` at SAN 50. The SAN Breaker Check panel (`sanBreakPanelHtml`, `sheet.js:1692`) reads "Roll 50% or under",
  and the player picks the result as radio rows. The System Failure panel follows the same pattern.
- **A pulse's shielding is data.** `armorFeatureGlossary` has `"EMP Shielding"` (`shadows-data.js:4706`, "+10%
  resistance to EM pulses", 0460:931). `armorState(ch)` (`engine.js:1733`) lists the worn pieces and their `features`.
- **Conditions CH4 can add:** `desynced` (no location field: "Note which."), `disoriented` (−1 to rolls). Neither
  `incapacitated` nor `fragmented` exists. `addCondition` takes a `note`, and a Condition doesn't stack with itself, so
  a second DeSynced is refused with "Already DeSynced — it doesn't stack with itself." (probed).
- **Raw damage has a precedent.** Main's **Hurt 1** is "a raw correction" (`sheet.js:5156`): `setDamage`, armor ignored,
  no hit panel. Inside a Turn Reset, damage goes through `resolveReset`'s `total` (the ticks) into `final.damage`.
- **`restHours` refuses at full TOL** (Decision 346: Rest is disabled at full TOL). CHQ26 says Rest 1 hour also brings
  back 1 EMS, and **EMS +1** covers an hour without rest.
- **The Chrome card needs a powered part.** `chromeRun(ch).show` is `false` for a Class I NCI with no parts (probed),
  like the sample table's Hollis Reyes.
- **Main draws TOL and Chrome as two cards** (`renderShMain`, `sheet.js:599–607`). `cardsAfterLuck` counts both, and
  the alone-last rule (Decisions 214, W45) reads that count. The TOL popover (`vitalPopover` `"tol"`, `sheet.js:1982`)
  holds `tolControlHtml` (Gain Exhaustion, Rest 1 hour), **Cast a spell** or its why line (`Engine.casting`), **Ask
  your patron** (`askPatronOn`), the waiting lines, and the panel's Trackers link. The strip's TOL pill
  (`sheet.js:370`) opens the same popover, and the strip shows on Main too whenever there's no vitals column
  (`stripShown`, `app.js:120`).
- **Two focus paths name the TOL card:** the cast panel's `castLiveSel` falls back to `[data-vpop="tol"]`
  (`sheet.js:5045`), and **Ask your patron** from a popover returns to `[data-vpop="tol"]` (`sheet.js:5128`).
- **No character casts and runs chrome today.** `Engine.casting` needs a Grimoire, which only the Arcanist has (F56),
  and the Arcanist's `chrome` is `"none"`. Chrome's Cast a spell and Ask your patron are drawn from the same readers
  as TOL's, so a future body that does both gets them with no app change. Their tests use a fixture whose data lets
  the Arcanist take chrome.
- **Tests that open Main's TOL card:** `smoke-sheet-chrome` (TOL beside Chrome), `smoke-sheet-strip`,
  `smoke-sheet-skills-grid`, `smoke-sheet-play-hits`, `smoke-sheet-play-loadout` (CH1's), `smoke-table-sheet` (AE3's
  seat test) and `voice.test.mjs`. Every one but `smoke-sheet-chrome` uses a caster with no NCI, so only
  `smoke-sheet-chrome`'s card-order tests break, plus any test whose fixture is an Enforcer and counts Main's cards.
- **The table check is reusable.** `crbTableAfter(md, heading)` (`rules.test.mjs:1270`) reads a 0470 table. The NCI
  table is pinned from the mirror at `engine.test.mjs:17425`.
- **Versions on `main`:** app 0.102.0, game data 0.69, character schema 0.42. The phone-check frame fixture is an
  Arcanist, who has no NCI, so no frame should move.

**Carried over** (CH3's review, PR #487):
- **The order's misses:**
  1. It said a GM seat's Chrome card "opens a popover whose buttons write nothing". In fact `inertSheet` disables every
     control in `[data-rosheet]`, SFR's card included. This order says the seat's card is **disabled**, and §14 checks
     that.
  2. It predicted the wrong worked examples for a mutation (M5). Every mutation in §11 here names the examples that
     kill it, recomputed from §8's rules, and the builder reports any it can't confirm.
  3. A carried-over line said 0470:226 states no Difficulty, when the sentence does. Every quote this order asks for is
     named by line, and **the line is quoted whole** (§8).
  4. The plan's "End round" wording outlived CHQ55. This order uses Turn Reset throughout, and §14's close-out checks
     the plan's CH4 row.
- **The build's misses:**
  1. `migrate()` turned junk `uses` values into billed uses (fixed in 0cd2442). **Every stored field CH4 adds gets its
     own hostile case**, with junk values listed field by field (§10, example 15).
  2. The walkthrough didn't open a GM seat or an Arcanist. §12 step 9 names both, and the PR body's walkthrough says
     what was seen for each.
- **CH3's review notes** (`CH3-review-notes.md` in the conductor's notes):
  - Overdraw has no floor (above). CH4 gates it with the checks, not a floor (§8, CHQ69).
  - `chromeClear` writes `on:[]` when the NCI is gone at Turn Reset.
  - A removed part's rid stays in `trackers.chrome` until the next load. CH4's `timers` follow the same rule: readers
    ignore a timer naming a part that's gone, and `migrate()` drops it.
- **Standing:**
  - **The sheet doesn't roll** (Decision 11). A check the book calls for is named with its numbers, and the player marks
    the result or picks a row.
  - **Timing is the player's word, and Undo is the correction** (CHQ56).
  - **Turn Reset is the round's end** (CHQ55). There's no other End round.
  - **Each session ships its own Help rows** (CHQ67).
  - **No feature switch**: Ken holds releases until the plan is done (CHQ42).
  - **No glossary rows with `forms`** (Decision 291).
  - Shared UI helpers go in `shared.js`, never `gm.js`. This order adds none (§9 names each helper's file).
  - **Overdraw's Exhaustion still goes through `gainExhaustion`**, and the CH1/CH3 writer guard stands.

**Running beside CH2b.** Neither has to merge first. They share:
- **`src/engine/engine.js`:** CH2b moves SAN on install, removal and buy-back. CH4 touches the chrome-running block
  (`chromeRun`, `chromeBillOf`, `chromeGate`, `chromeGrants`, `chromeClear`, `chromeMigrate`), `resolveReset`,
  `applyReset`, `restHours`, `logSession`, `newCharacter` and `migrate()`, and adds an EM-pulse and System Failure block.
  **Both edit `cyRow`** (CH4 adds `spent`) **and `migrate()`**.
- **`src/ui/sheet.js`:** CH2b's Loadout SAN lines and install dialog. CH4's Main cards (Chrome in TOL's place), Chrome
  popover, the Turn Reset
  panel, a System Failure panel, and Loadout's row (**Fried**, **Offline**) and section (**Hit by an EM pulse** for a body
  with no NCI). **Both edit `cyPartHtml`.** CH4's System Failure target also reads `sanState`, which CH2b's Max SAN
  moves. The target is computed when it's read, so it's right either way, but a test that pins a target number has to
  say its SAN.
- **Shared bookkeeping:** both bump the character schema and the app minor, take decision numbers, and touch the ledger
  and INDEX, `CHANGELOG.md`, STATE, the plan's rows, `docs/log/2026.md`, `shipped.md`, SCHEMA §3 and the sample table.
- **CH4 keeps to:** `engine.js`; `sheet.js`; `src/styles/shadows.css`; in `shadows-data.js`, `cyberwareRules`' new
  keys and the new `gameTerms` rows; and tests. CH2b doesn't touch `gameTerms`. CH4 doesn't touch `wizard.js`, `gm.js`,
  `app.js` (beyond `APP_VERSION`) or `shared.js`.
- **The second to merge:** renumbers its own decisions, takes the next schema version and app minor, regenerates the
  sample, re-runs the snapshot, and resolves `cyRow`, `migrate()` and `cyPartHtml` by keeping both changes.

---

## 1. Goal and Done when

A player whose chrome runs past what their body can carry is told what the book asks, marks the result, and sees it
land. Turn Reset names the BOD check when TOL is at zero or below and something is drawing. A failed check hands the
capacity to Aux. Each round of Exhaustion on Aux is another check with a growing TH, and failing one is a System Failure.
The System Failure check names its target. On a Break the player picks the table's row, and the sheet applies what it
can (a DeSynced limb, Disoriented, a Power Short's damage, parts on Standby) and counts each effect down at Turn Reset.
An EM pulse spends EMS, and once EMS is gone it's a System Failure check. With no NCI, the pulse fries unused
single-use parts. An integrating NCI plays at half strength. The Firewall's check is named. Help explains the new words.

**Done when:**
- A Turn Reset whose bill leaves current TOL at 0 or below, while it billed Overdraw, asks **BOD Essence Check (TN 8,
  TH n)** with **Passed** / **Failed**, and Apply waits for the answer (CHQ69).
- **Failed** puts the character **on Aux**: the Chrome card's capacity is the NCI's Aux (halved while it integrates) and
  says "On Aux". The next Reset that bills Exhaustion asks the check again, its TH the last one plus the new Exhaustion.
  **Failed** on Aux opens the System Failure fields in the same panel, and the whole press is one Undo.
- Rest that brings current TOL up to the Aux value or above takes the character off Aux (CHQ27).
- The **System Failure check** names its target: d% at or under Current SAN plus NSB, plus 10 against a pulse if worn
  armor has EMP Shielding, never above 95, less Pain, never below 10. It offers **Held** / **Broke**, and on a Break the
  table's eight rows, each with its range.
- A Break applies what the sheet can (CHQ73) and lists the rest as timers on the Chrome popover. Turn Reset counts every
  timer down and ends it at 0, taking off the Condition it added.
- A part on Standby or in a DeSynced location can't be switched on or used, is switched off if it was on, and gives no
  bonus while the timer runs.
- **Hit by an EM pulse** takes 1 EMS. At 0 EMS it opens the System Failure check with the pulse's shielding.
  **EMS +1** and **Rest 1 hour** bring EMS back (CHQ26).
- With no working NCI, **Hit by an EM pulse** (on Loadout) marks every unused single-use part **Fried**, and leaves
  mechanical parts alone.
- An integrating NCI's halved numbers are what Aux capacity, EMS, NSB, Power Short and the Firewall line read.
- The Chrome popover names the Firewall's opposed check with its dice.
- **Chrome replaces TOL on Main** for a character who runs chrome (any working NCI, CHQ74). Main shows one card,
  Chrome, reading draw over capacity, with `TOL 5/7` (current over max) as its meta. Its popover holds TOL's Gain
  Exhaustion and Rest 1 hour, and, for a character who also casts, Cast a spell (or its why line) and Ask your patron.
  A caster with no chrome keeps the TOL card as it is. The strip's TOL pill is unchanged.
- A hostile `trackers.chrome` (each new field) or row `spent` comes out of `migrate()` safe.
- Help's Vocab has the new words, quoted from 0470, with no `forms` (CHQ77).

## 2. Tier, versions, numbers

- **Tier:** Rule or shape.
- **Character schema:** **0.42 → N**, the next free schema version on `origin/main` (0.43 unless CH2b took it), with a
  `migrate()` step (§8).
- **App:** **minor** (`npm run bump -- <it>`), 0.103.0 unless CH2b moved it, with `CHANGELOG.md` lines and `npm run
  changelog`. No feature switch (CHQ42).
- **Game data:** **a bump** (0.69 → the next) for `cyberwareRules.systemFailure` and its sibling keys, which change what
  a character's sheet offers, and for the Help rows.
- **Table and pack schemas:** no change.
- **Decisions:** three, **N**, **N+1** and **N+2** (the next free numbers on `origin/main` when built), drafted in §3.
- **Flags:** none opened, none closed. The crb-catch-up items for 0470 (*prior turn*, *Aux*, *when it steps back*) stay
  the book's to fix. The sheet plays the plan's rulings, as CH3 did.

## 3. Decisions, drafted in full

```
N. **Past zero: Turn Reset asks the BOD check when its bill leaves TOL at zero or below, a fail hands capacity to Aux, and each check on Aux builds the TH until a fail is a System Failure.**
     *2026-12-18 · Ken + Claude · Touches: trackers.chrome.aux, auxTH, chromeRun, chromeBill, resolveReset prompts.chromeCheck, applyReset choices.chromeCheck, restHours, Turn Reset panel, Main's Chrome card, Aux, nci, Decision 220, Decision 346, Decision 349, CHQ18, CHQ19, CHQ27, CH4*
     - **Decided:** When a Turn Reset's bill takes Overdraw and leaves current TOL at 0 or below, the Reset names a BOD Essence Check (TN 8), TH that bill's Exhaustion, and the player marks it Passed or Failed before Apply. Failed puts the character on Aux: `trackers.chrome.aux` is true, `auxTH` holds the TH, and capacity is the NCI's Aux (halved while it integrates). On Aux, a Reset that bills Exhaustion asks again, TH `auxTH` plus the new Exhaustion; Failed is a System Failure check in the same press. Rest that brings current TOL to the Aux value or above takes the character off Aux. A Reset that bills no Exhaustion asks nothing. The sheet doesn't roll (11), and a missing answer applies neither outcome, as the Dying check's does (220).
     - **Why:** 0470's *Exhaustion and Auxiliary Power*, as Ken and Deighton read it (CHQ18, CHQ19, CHQ27). The checks are what stop a player at zero, not a floor on TOL.
     - **Rejected:**
       - A floor on TOL: the book has none, and CHQ19 lets it go below zero.
       - Asking the first check one Reset later: the same check a round later, with a TH the sheet would have to remember (CHQ69).
       - Counting Exhaustion from Gain Exhaustion toward the TH: the sheet can't tell a round's Exhaustion from an hour's (CHQ70).
       - Resetting the TH after a System Failure: the book says nothing resets (CHQ71).
     - **Replaces:** nothing. Extends 349 (capacity can be Aux; Turn Reset asks the check), 346 (Rest also ends Aux) and 220 (the prompt pattern).
     - **Revisit if:** the book rewords *prior turn* or *when it steps back* (crb-catch-up › 0470), or W128 lets the sheet know an encounter.
     - **Built:** app (minor), schema N, PR (this one), log entry.

N+1. **System Failure: the check names its target, the player picks Held or the table's row, and the sheet applies what it can and counts it down at Turn Reset.**
     *2026-12-18 · Ken + Claude · Touches: cyberwareRules.systemFailure, systemFailureCheck, systemFailure, trackers.chrome.timers, Standby, DeSynced, Disoriented, Power Short, Sensor Drop, sanState breaker, NSB, EMP Shielding, chromeGate, chromeGrants, resolveReset, applyReset, logSession, Main's Chrome card, the System Failure panel, Decision 11, Decision 115, Decision 268, Decision 331, Decision 350, CHQ72, CHQ73*
     - **Decided:** A System Failure check's target is the SAN Breaker target (331) plus the NCI's NSB, plus EMP Shielding's 10 against a pulse, never above 95. The player marks Held, or Broke and the table's row; the sheet doesn't roll. The table is data (`cyberwareRules.systemFailure`), its effects quoted from 0470. A Break applies DeSynced with a 2-round timer that takes that location's parts offline, Disoriented for Fragmentation's 3 rounds, a Power Short's damage (the NCI's Aux, as raw damage), and Standby on the parts a Sensor Drop names; the rest shows as a timer with the book's words. Turn Reset counts each timer down and ends it at 0 with the Condition it added. A part on Standby or offline can't run and gives no bonus. A logged session clears the timers.
     - **Why:** 0470's *System Failure* and *Standby and Recovery*, and the plan's §2 ("applies what it can and says the rest").
     - **Rejected:**
       - Typing the d100: picking the row is one tap and can't land between rows (CHQ72).
       - The GM resolving the table, as the Cascade is (115): 0470 has the player roll it.
       - Adding the timers' penalties to checks: only a Condition's penalty reaches a check today (CHQ73).
       - Choosing Fragmentation's random part for the player: the sheet doesn't roll (11).
     - **Replaces:** nothing. Extends 331 (the target), 268 (Turn Reset ends a Condition) and 350 (Standby stops a bonus).
     - **Revisit if:** Deighton adds an Incapacitated Condition or changes the table; CH6's catalog marks which parts a Sensor Drop takes.
     - **Built:** app (minor), game data (bump), schema N, PR (this one), log entry.

N+2. **EM pulses and the one card: EMS absorbs a pulse and comes back an hour at a time, an empty EMS makes it a System Failure check, with no NCI the pulse fries unused single-use parts, and Chrome replaces TOL on Main for a character who runs chrome.**
     *2026-12-18 · Ken + Claude · Touches: trackers.chrome.emsSpent, emPulse, emsRestore, restHours, cyberware[].spent, nci half strength, Firewall, Main's Chrome card, Main's TOL card, the Chrome popover, the TOL popover, tolControlHtml, Cast a spell, Ask your patron, cardsAfterLuck, the strip's TOL pill, castLiveSel, Loadout's Cybernetics section, cyPartHtml, gameTerms, Decision 214, Decision 291, Decision 340, Decision 346, Decision 347, Decision 349, CHQ21, CHQ26, CHQ58, CHQ74, CHQ75, CHQ77, W195*
     - **Decided:** `trackers.chrome.emsSpent` counts EMS used; EMS left is the NCI's EMS (halved while it integrates) less that. **Hit by an EM pulse** takes 1 while any is left, and at 0 opens the System Failure check with the pulse's shielding. **EMS +1** and **Rest 1 hour** give it back (CHQ26). With no working NCI, a pulse marks every unfried single-use part `spent`: Loadout shows it **Fried**, and mechanical parts ignore it. For any working NCI, Main shows one card, **Chrome** (draw over capacity, `TOL n/n` as its meta), and no TOL card. Its popover holds TOL's Gain Exhaustion and Rest, Cast a spell and Ask your patron where the character has them, EMS, the pulse, the System Failure check and the Firewall's check, named with its dice. A caster with no chrome keeps the TOL card, and the strip's TOL pill stays (CHQ58). Help's Vocab gains CH4's words, quoted from 0470, with no forms.
     - **Why:** 0470's *EMS*, *Firewall* and *Electromagnetic Pulse*; Ken's CHQ21 and CHQ26; and Ken on CHQ74: one TOL pool reads from one card, and for chrome that card is the draw.
     - **Rejected:**
       - EMS on the TOL card, as the plan's §3 drafted: EMS is the NCI's, and TOL is a caster's too.
       - Two cards for one pool, Chrome beside TOL (349): Ken, on CHQ74.
       - Casting as the caster's card, with TOL second: set aside as W195.
       - Un-frying from the sheet: the book's fried part won't fire again, and Undo and Remove cover a mistake (CHQ75).
       - Restoring EMS at a logged session: the book restores it by the hour (CHQ78).
     - **Replaces:** Decision 340 in part (Main's TOL card is a caster's only when no chrome runs; the Chrome card carries Cast a spell for one who does) and Decision 349 in part (Chrome is the only card for its TOL, not one beside TOL's, and it shows for any working NCI). Extends 346 (Rest gives EMS back), 347 (the halved NCI plays) and 291 (the words).
     - **Revisit if:** W195 builds a caster card; W128 lets the sheet know an encounter's end; CH5's Maintenance restores fried hardware.
     - **Built:** app (minor), game data (bump), schema N, PR (this one), log entry.
```

**Supersession marks** (N+2), per `CLAUDE.md`'s *Mark what it replaces*:
- **Decision 340**: `→ **Superseded in part by Decision N+2**: for a character who runs chrome, Main's card is Chrome, not TOL, and Cast a spell is in Chrome's popover.` Its INDEX line gains `→ **superseded in part by N+2**`.
- **Decision 349**: `→ **Superseded in part by Decision N+2**: Chrome replaces the TOL card rather than sitting beside it, and it shows for any working NCI.` Its INDEX line gains `→ **superseded in part by N+2**`.

N and N+1 extend earlier decisions without overriding them. The builder checks that by grepping §4's Touches lines
for every field and control named above, and says so in the PR.

**Searched** (`CLAUDE.md`, *Search before you propose*): Touches lines for `restHours`, `Rest 1 hour`, `EMS`,
`EM pulse`, `Aux`, `DeSynced`, `Standby`, `Breaker`, `addCondition`, `Hurt`, `chromeRun`, `Turn Reset`, `nci`,
`System Failure`, `Firewall`, `Main's TOL card`, `the TOL popover`, `cardsAfterLuck`, `Cast a spell`. Hits: 151, 214,
225, 236, 266, 268, 331, 335, 336, 340, 346, 347, 349. 340 and 349 are superseded in part by N+2 (§3's marks). 335
(the strip) and 214 (alone-last) stand: the strip is unchanged and the rule only recounts. 115 (the GM runs the Cascade) is
the nearest precedent for a d100 table, and N+1 rejects it on 0470's own text. 282 ("Main is the only home of a
toggle") stands: the pulse and EMS controls live on Main's Chrome popover. The exception is the no-NCI pulse on
Loadout, which is a one-shot write, not a toggle.

## 4. Questions for Ken

Each has a default, and an unanswered question means Default. Where I'd push for an option other than the default, I say so.

| # | Question | Default |
|---|---|---|
| CHQ68 | One order, or split it? CH4 is CH3-sized or larger: two check flows, a table with eight effects, timers, EMS and fried parts | **One order.** The pulse at 0 EMS needs the System Failure panel, so splitting means CH4a (past zero, Aux, System Failure, timers) and then CH4b (EMS, pulses, fried, Firewall), one after the other, with two reviews. One order keeps the panel and both of its triggers designed together. *If Ken wants smaller PRs, the split is clean along that line.* |
| CHQ69 | When is the first BOD check asked? 0470 says "When Exhaustion drops your TOL to 0 and you continue running… TH equal to the Exhaustion suffered in the prior turn" | **At the Turn Reset whose bill leaves current TOL at 0 or below**, TH = that bill's Exhaustion (always ≥ 1 when it's asked). The book's "prior turn" is the round just billed. A Reset that bills no Exhaustion asks nothing, so a body at 0 running inside capacity 0 (nothing on) is never asked. *The alternative, one Reset later with last round's Exhaustion, is the same check a round late, and the sheet would have to store last round's Exhaustion* |
| CHQ70 | Exhaustion from **Gain Exhaustion** (a hazard, an attack) while on Aux: does it count? 0470: "Each time you suffer Exhaustion while Aux is active, roll another BOD check" | **The sheet counts only the bill.** While on Aux, the Chrome popover says "Exhaustion from anything else is a BOD check too: your GM calls it", and **System Failure check** is a tap away for a fail. *Counting it would mean storing the TOL each round started at* |
| CHQ71 | After a System Failure on Aux, what happens to Aux and the TH? | **Aux stays on and the TH keeps building.** 0470 resets nothing, and only rest ends Aux (CHQ27) |
| CHQ72 | How is the System Failure result entered? | **Picked, not typed:** **Held** / **Broke**, then the table's eight rows as radio choices, each with its range and effect (as the SAN Breaker Check picks a severity). A row that needs a die's rounds (Cascade Software Errors, Total System Shutdown: 1d4) asks for 1–4. Limb DeSync asks which limb, from the body's chromed limbs |
| CHQ73 | What does the sheet apply from the table? | **Applied:** Limb DeSync (the DeSynced Condition, noted with the limb, and a 2-round timer that takes that location's parts offline), Power Short (raw damage equal to the NCI's Aux, armor ignored, as **Hurt** is), Sensor Drop (Standby for 2 rounds on parts whose bonus names a Skill in `cyberwareRules.sensorSkills`: Awareness and Combat Sense), I/O Feedback Loop (Disoriented for 3 rounds). **Shown as a timer with the book's words:** Power Instability, Cascade Software Errors, Fragmentation's −2 and its random Standby, Total System Shutdown (Helpless: the book's Incapacitated isn't one of our Conditions). A timer's penalty isn't added to checks (only a Condition's is today). A DeSynced while one is held is refused by the Condition rule, so the panel says so and applies the timer alone |
| CHQ74 | Where does the NCI's play live: EMS, **Hit by an EM pulse**, **EMS +1**, **System Failure check**, the Firewall line? The plan's §3 drafted EMS on the TOL card | **Revised by Ken on PR #488: Chrome replaces TOL on Main.** For any working NCI (the issued Class I included), Main shows one card, Chrome, and no TOL card. It reads draw over capacity, with `TOL 5/7` (current over max) as its meta, and keeps "Exhausted" and the over count readable. Its popover gains TOL's controls (`tolControlHtml`), Cast a spell or its why line and Ask your patron for a character who has them, and the NCI controls. Casters with no chrome keep the TOL card unchanged. The strip's TOL pill stays (CHQ58). The caster card update (casting reached from Main's card, with TOL second) is W195 |
| CHQ75 | With no NCI: where is **Hit by an EM pulse**, and can a fried part be un-fried? | **Loadout's Installed Cybernetics section**, shown when there's no working NCI and at least one single-use part not yet fried. It fries every one in one press. **No un-fry control:** Undo, or Remove the part. The book's fried part "won't fire" |
| CHQ76 | A Sensor Drop with no part that names Awareness or Combat Sense | **The row still lands** (its timer shows "nothing to drop"). The sheet can't see "Audio" (0470), since no Skill carries it. CH6's catalog can mark parts with a data key instead |
| CHQ77 | Help's new words. CHQ67 named Aux and System Failure; Ken's rule is a row for every game word a session puts on the sheet | **Seven rows, each quoted whole from 0470's Lexicon:** Auxiliary Power, System Failure, Standby, Fragmentation, Electromagnetic Sheath (EMS), Firewall and Neurostatic Buffer (NSB). The last three have been on Loadout since CH2a, which shipped before the rule. DeSynced is a Condition and is already in Help. *Fewer means just the plan's two* |
| CHQ78 | Does a logged session clear Aux, EMS and the timers? | **The timers, yes:** they count rounds, and the fight is over. **Aux and EMS, no:** rest restores them (Aux steps back at the Aux value, EMS comes back by the hour), as Exhaustion isn't cleared by a session either |

## 5. The assumption sweep

Found by grepping `chromeRun(`, `chromeBill`, `chromeBillOf`, `chromeGate`, `chromeGrants(`, `chromeParts`,
`chromeClear`, `chromeMigrate`, `nci(`, `nciWorks`, `restHours(`, `gainExhaustion`, `resolveReset(`, `applyReset(`,
`prompts.`, `dyingCheck`, `logSession(`, `sanState(`, `breaker`, `addCondition(`, `armorState(`, `cyRow`, `spent`,
`singleUse`, `trackers.chrome`, `"0.42"`, `exactly three keys`, `sample-table`, `gameTerms` and `data-rosheet` in `src/`
and `tests/`. **The builder greps again at its own `main`** and adds a row for anything new.

| What | Today (where) | After |
|---|---|---|
| `trackers.chrome` | `{ on, billed, uses }` (`newCharacter`, `engine.js:136`; gate `chromeMigrate` `5482`) | `{ on, billed, uses, aux, auxTH, emsSpent, timers }` (§8) |
| `cyberware[i].spent` | Dropped by `cyRow` (`5435`) | Kept as `true` on a single-use custom row, otherwise absent |
| `chromeRun` | `show` needs a powered part; `capacity` is `max(0, tolLeft.left)` (`5771`) | `show` for any working NCI (CHQ74); `capacity` is the NCI's Aux while on Aux. Gains `aux`, `auxTH`, `check` (what the next Reset would ask), `ems`, `firewall`, `half`, `timers` and per part `offline` (§8) |
| `chromeBillOf` | Capacity from `tolLeft` (`5733`) | Capacity from `chromeCapacity(ch)`: Aux's value while on Aux, else `max(0, TOL)`. The draw is unchanged |
| `chromeGate` | Locked, installed, powered, draws, dead, allowed (`5783`) | Also refuses a part that's `offline` ("<name> is offline: Standby, 2 rounds.") |
| `chromeGrants` | Skips missing, dead, single-use, off (`5856`) | Also skips `offline` parts (Standby or a DeSynced location), passive or powered |
| `chromeParts` / `chromeStored` | Runnable powered parts | **Unchanged**: an offline part is still listed (shown disabled), so its rid survives in `on` and `billed` until a writer drops it |
| `chromeClear` | Keeps runnable `on` (`5827`) | Also drops `offline` rids from `on`, so a part forced to Standby stays off into the next round |
| `resolveReset` | `prompts` `{ atZero, dyingCheck, concentration }`; `chrome` is the bill (`3498–3549`) | `prompts.chromeCheck` (§8); `chrome` gains `check`, `timers` (what this press counts down) and `sysFail` (whether a fail would be one). `hasEffect` is also true while a timer runs. A Power Short picked in the panel adds to `total` |
| `applyReset` | Bill, `gainExhaustion`, `chromeClear` (`3553`) | Then the check's outcome (Aux on, `auxTH`), the System Failure pick through `systemFailure`, the timers counted down (each that ends takes its Condition off), all in the same commit |
| The Turn Reset panel and handler | `resetPanelHtml` (`sheet.js:1550`), Dying-check refusal (`5511`), label bits (`5508–5516`) | Gains the BOD check (Passed / Failed) and, when a fail on Aux is marked, the System Failure fields. Apply refuses until each is answered. The label gains `BOD check passed (TH n)` / `failed`, `on Aux`, `System Failure: <row>` / `held`, and `<timer> ended` |
| `chromeHistory` | Parses `chrome drew n of n(, n Exhaustion)` (CH3) | **Unchanged.** The new bits go after it in the label, and the regex reads only its own clause, so a capacity on Aux reads as `of 2` |
| `restHours` | TOL back by the hour; disabled at full TOL (346) | Also gives back `min(hours, emsSpent)` EMS, and takes the character off Aux when current TOL reaches the Aux value. Still refuses at full TOL (346); **EMS +1** covers that case |
| `gainExhaustion` | The one TOL writer | **Unchanged.** It never asks a check (CHQ70) |
| `logSession` | Clears the round, counts Integration down (`4318`) | Also clears `timers` and takes off the Conditions they added. Keeps `aux`, `auxTH` and `emsSpent` (CHQ78) |
| `sanState().breaker` | `{ target, pain, floor }` (`3602`) | **Unchanged.** Read by `systemFailureCheck` |
| `nci` | Halved while integrating (`5500`) | **Unchanged.** Every play reader (Aux capacity, EMS, NSB, Power Short, Firewall) reads it, never `nciClassById` |
| `armorState` | Worn pieces and features (`1733`) | **Unchanged.** Read for EMP Shielding by `cyberwareRules.empShielding.feature` |
| `addCondition` / `removeCondition` | One writer each (`1574`, `1591`) | Called by `systemFailure` and the timer count. Never bypassed |
| Main's TOL card | Every character with `tolLeft`, between Luck and SFR (`sheet.js:603`) | Drawn only when `chromeRun.show` is false: a caster with no chrome sees it exactly as today |
| Main's Chrome card | After TOL, when `chromeRun.show` (`sheet.js:606`) | Takes TOL's place, between Luck and SFR, for any working NCI. Big number `draw/capacity`; meta `TOL 5/7`, then `· Exhausted` at 0 or below, `· 2 over` with Overdraw, or `· On Aux` (§9). `danger` with Overdraw, on Aux, or at TOL below 0 |
| `cardsAfterLuck` and the alone-last rule | `(tolNow?1:0) + (chromeNow.show?1:0) + …` (`sheet.js:601`) | One card for the pool: `((tolNow || chromeNow.show)?1:0) + …`. The alone-last parity flips for every character who had both, so Çredits (or CRANK) takes the whole row where it didn't. Pinned by a test (§10, 24) |
| The Chrome popover | `vitalPopover(ch, "chrome")` (`1970`) | Gains, in §9's order: the TOL line and `tolControlHtml`, Cast a spell or its why line and Ask your patron (read exactly as the TOL popover reads them), the Aux and check lines, timers (with **Cleared early** on a DeSync), the NCI block (EMS, **Hit by an EM pulse**, **EMS +1**, half-strength line, Firewall line), **System Failure check**, and the waiting lines |
| The TOL popover | `vitalPopover(ch, "tol")` (`sheet.js:1982`), from Main's card or the strip's pill | **Unchanged.** For a character who runs chrome it's reached only from the strip's pill, which stays (CHQ58) |
| Focus back to the TOL card | `castLiveSel` (`sheet.js:5045`); Ask your patron's `returnTo` (`5128`) | Both also accept `[data-vpop="chrome"]`, so a cast or an ask opened from Chrome's popover returns there. Ask your patron's `returnTo` names whichever card opened the popover (`popState`), not a fixed `tol` |
| `bindVitalControls` | Binds Gain Exhaustion and Rest in `#vpop` (`5121`) | **Unchanged**: it binds by `data-tolgain`/`data-tolrest` wherever the popover is. The builder confirms a press from Chrome's popover redraws Chrome's popover (not TOL's) |
| `cyPartHtml` | CH3's row (`3279`) | Gains **Fried** (a chip) and **Offline: <why>, n rounds** |
| Loadout's Cybernetics section | `bindCyberware` (`3467`) | Gains **Hit by an EM pulse** when there's no working NCI and an unfried single-use part (CHQ75) |
| `cyNciHtml` | Loadout's NCI card (`3295`) | **Unchanged.** Its numbers are already the halved ones |
| Print's Cybernetics page | Prints `Engine.cyberware` rows (CH2a) | A fried row prints `fried`. Nothing else |
| `gameTerms` | CH3's three rows | Plus CHQ77's rows, no `forms`. E8 3 checks each quote; K2's forms list holds because they carry none |
| Guards on `gameTerms` | E8 3 (`rules.test.mjs:3603`), K2's forms list, Vocab's computed count | **Unchanged** |
| CH3's tests | "exactly three keys" (`engine.test.mjs`); examples 4 and 7 run Overdraw below 0 | The keys test becomes seven keys (**expected break**). Examples 4 and 7 now prompt a check, and with no answer the Reset applies neither outcome, so they pass unchanged |
| The data-key guard (135) | Every data key read | `cyberwareRules.systemFailure` and each row key, `sensorSkills`, `empShielding`, `breakerCap`: each must be read |
| GM mode | A seat's sheet is inert (`inertSheet`, Decision 256) | **Unchanged.** The seat's Chrome card is a **disabled** button, as SFR's is. The sample's Enforcer seat now draws a Chrome card and no TOL card (CHQ74). AE3's seat test (`smoke-table-sheet:543`) uses an Arcanist, so it still finds the TOL card |
| Sample table | Five characters at 0.42 | Regenerated: each `trackers.chrome` gains the four keys, plus the schema stamp and the game data stamp. Hollis Reyes's seat now shows Chrome in TOL's place (**expected**) |
| Frame fixture | Arcanist, no NCI | **No change**: the Arcanist keeps the TOL card |
| Print | Reads no Main card | **No change** (grepped: no `vpop` or `tol` card in print) |

**Which guards read a value this changes?**
- The TOL writer guard (CH1, tightened in CH2a and CH3): `restHours` stays one of its two writers. Ending Aux writes
  `trackers.chrome`, never the TOL panel.
- The data-key guard (135).
- The archetype-id guard: nothing here names an archetype.
- E8 3 and K2's forms list (the Vocab rows).
- `docs.test.mjs`'s SCHEMA §3 pin.
- `hostile.test.mjs`'s junk files: one case per new field.

**Where does each new line render?** Main's Chrome card and popover; the Turn Reset panel; the System Failure panel on
Trackers; Loadout's part rows and section; print's Cybernetics page (`fried`); Help's Vocab. The Conditions CH4 adds
render where Conditions already do (Main's Conditions, Trackers, the strip's Cond pill).
**Where it doesn't:** the strip (no new pill, CHQ58 stands), the TOL popover, the wizard, GM mode's own panels.
**What text points at what this changes?**
- The plan's §3 (*On the page*) put EMS on the TOL card and Chrome beside it. This order's PR already amends it to
  CHQ74's revision.
- Comments naming TOL's card: `renderShMain`'s "AE3 (Decision 340): TOL is a card for every caster" and "Decision 349:
  chrome runs from a card beside TOL's", the "Decision 214" alone-last comment, `vitalPopover`'s `tol` comment,
  `castLiveSel`'s. Each gains N+2.
- Decision 340's and 349's ledger entries and INDEX lines (the supersession marks in §3).
- Help text or `appCopy` that says Cast a spell is on "Main's TOL card": the builder greps `TOL card` in `src/` and
  `docs/` and fixes any that's now only half true.
- These comments each gain CH4's part: `chromeRun`'s and `chromeMigrate`'s, the chrome block's header comment
  ("Running chrome (Decisions 349, 350)"), `restHours`', `logSession`'s and `resolveReset`'s.
- The Lexicon's DeSynced line ("1d4 rounds of automatic reboot") differs from the table's "2 rounds". The sheet uses
  the table's 2 for a System Failure, and the Condition's own recovery text stays as it is.

## 6. Read first

- `CLAUDE.md`: constraints 7, 8 and 10; *Versions* (the character row); *Change tiers*; *Decisions*.
- `docs/SCHEMA.md` §3 (the character shape) and §4: Decisions **11**, **68**, **115**, **135**, **220**, **225**,
  **256**, **266**, **268**, **282**, **291**, **331**, **346**, **347**, **348**, **349**, **350**.
- `private/crb/0470_Cybernetics.md`: the Lexicon (lines 29–59); *The NCI* (89–99); *Exhaustion and Auxiliary Power*
  (157–165); *System Failure* and its table (167–188); *Standby and Recovery* (190–192); *Hijacking and Firewall*
  (194–202); *Electromagnetic Pulse* (204–214). Also `0460_Gear.md:931` (EMP Shielding).
- `src/engine/engine.js`: the chrome-running block (`5705–5900`), `nci`, `tolLeft`, `gainExhaustion`, `restHours`,
  `resolveReset` and `applyReset` (how `dyingCheck` is asked and applied), `sanState`, `addCondition`, `armorState`,
  `logSession`, `chromeMigrate` and `migrate()`'s chrome lines.
- `src/ui/sheet.js`: `renderShMain`'s Chrome card, `vitalPopover`'s `chrome` key, `chromePartHtml`, `resetPanelHtml`
  and its Apply handler, `sanBreakPanelHtml` (the pattern for picking a result), the act-panel switch (`1729`),
  `cyPartHtml`, `bindCyberware`, `bindVitalControls`' chrome bindings.

## 7. Out of scope

- **No Maintenance, Rejection or repair** (CH5). A fried part stays fried. A Standby or DeSync ends only by its timer,
  **Cleared early**, a logged session, or Undo.
- **No Hijacking.** The Firewall is named, never played: no attacker's pool, no hijacked system.
- **No SAN cost** (CH2b) and **no catalog** (CH6). Sensor Drop reads custom parts' `grants`.
- **No "used" mark for single-use parts.** Only a pulse with no NCI marks one, as `spent` (CHQ62 still holds: a
  single-use part gives no bonus).
- **No floor on TOL** (CHQ19). No encounter tracking (W128).
- **No penalty arithmetic for timers** (CHQ73). Only the Conditions they add reach a check.
- **No change to** `wizard.js`, `gm.js`, `app.js` (beyond the version), `shared.js`, the Cyborg (277), print's front
  page, or the blank sheet.

## 8. The shapes

**On the character.**
```
trackers.chrome = {
  on, billed, uses,            // CH3's, unchanged
  aux:      true|false,        // on Aux: a BOD check past zero failed, and rest hasn't brought TOL back to the Aux value
  auxTH:    0..99,             // the TH the next check on Aux adds to; 0 when not on Aux
  emsSpent: 0..9,              // EMS used; EMS left is nci(ch).ems less this, never below 0
  timers:   [ { from, rounds, rid?, rids?, location?, side?, cond? } ]   // up to 12
}
cyberware[i].spent = true      // a single-use custom part a pulse fried; absent otherwise
```
A timer's `from` is a row id of `cyberwareRules.systemFailure.rows`, and `rounds` is 1–10, the rounds left.
- **Limb DeSync** carries `location` and, for a sided location, `side`. `cond: true` says it added the DeSynced
  Condition, which it takes off when it ends.
- **Sensor Drop** carries `rids`, the parts it put on Standby when it landed. They're stored, not recomputed, so a part
  edited later doesn't join.
- **I/O Feedback Loop** carries `cond: true` when it added Disoriented.

**In the data** (`cyberwareRules`, all read by code):
```
"systemFailure": { "die": "1d100", "rows": [
  { "id": "spike-cleared",      "min": 1,  "max": 15,  "name": "Spike Cleared",           "effect": "No penalties. The surge bleeds off harmlessly." },
  { "id": "power-instability",  "min": 16, "max": 30,  "name": "Power Instability",       "effect": "Suffer −1 to all combat checks for 2 rounds.", "rounds": 2 },
  { "id": "limb-desync",        "min": 31, "max": 50,  "name": "Limb DeSync",             "effect": "…", "rounds": 2, "condition": "desynced", "offline": "limb" },
  { "id": "power-short",        "min": 51, "max": 70,  "name": "Power Short",             "effect": "…", "damage": "aux" },
  { "id": "sensor-drop",        "min": 71, "max": 85,  "name": "Sensor Drop",             "effect": "…", "rounds": 2, "offline": "sensors" },
  { "id": "cascade-errors",     "min": 86, "max": 90,  "name": "Cascade Software Errors", "effect": "…", "roundsDie": "1d4" },
  { "id": "io-feedback",        "min": 91, "max": 95,  "name": "I/O Feedback Loop",       "effect": "…", "rounds": 3, "condition": "disoriented" },
  { "id": "total-shutdown",     "min": 96, "max": 100, "name": "Total System Shutdown",   "effect": "…", "roundsDie": "1d4" } ] },
"sensorSkills": ["awareness", "combat-sense"],
"empShielding": { "feature": "EMP Shielding", "plus": 10 },
"breakerCap": 95
```
- **Each `effect` is 0470's table cell, word for word,** with the `**` stripped. The test reads the table with
  `crbTableAfter` and compares names, ranges and effects, so the order's ellipses are never copied.
- **Row ids are new and immutable** (constraint 6).
- `rounds` and `roundsDie` are mutually exclusive.
- `offline: "limb"` takes the picked location's parts offline. `offline: "sensors"` puts on Standby the parts whose
  `checkMod` names a `sensorSkills` id.
- `damage: "aux"` is the NCI's Aux, read from `nci()`.

**Help** (CHQ77). These `gameTerms` rows have **no `forms`**: `id`, `title`, `bookSource` (`"0470 Cybernetics,
Lexicon"`) and `description`. Each description is the Lexicon line, after its bold term, quoted whole:
- `auxiliary-power`, "Auxiliary Power", from 0470:29.
- `system-failure`, "System Failure", from :59.
- `standby`, "Standby", from :57.
- `fragmentation`, "Fragmentation", from :39.
- `electromagnetic-sheath`, "Electromagnetic Sheath (EMS)", from :33.
- `firewall`, "Firewall", from :37.
- `neurostatic-buffer`, "Neurostatic Buffer (NSB)", from :51.

Before adding them, check every id against the existing `gameTerms` ids (`capacity` and `energy-capacity` exist; none
of these does on `main`).

**`migrate()`, the step for schema N** (in `chromeMigrate`, which keeps CH3's rules for `on`, `billed` and `uses`):
- `aux`: `true` only if it is exactly `true`; anything else is `false`.
- `auxTH`: a whole number 0–99, using the same rule as `chromeUseCount` but allowing 0 (junk → 0). It's 0 when `aux`
  is false.
- `emsSpent`: a whole number 0–9 (junk → 0). Readers clamp it to the NCI's EMS.
- `timers`: an array, at most 12 entries, of plain objects. Drop an entry unless its `from` names a
  `systemFailure` row, its `rounds` is a whole number 1–10, and, when `rid` is present, it names one of this
  character's rows. `rids` keeps strings that name this character's rows. `location` must be a `cyberwareRules`
  location id. `side` is `"left"` or `"right"`, kept only with a sided location. `cond` is kept only if it is exactly
  `true`. Any other key in an entry is dropped.
- Any other key on `trackers.chrome` is dropped (the shape is exactly the seven keys).
- `spent` (in `cyRow`): kept only on a custom single-use row, and only if it is exactly `true`.

**Unknown ids** (CH3's *Carried over* (4), kept):
- A timer naming a part that's gone is ignored by every reader and dropped by `migrate()`.
- A `from` that names no row is dropped.
- A `sensorSkills` id the rules don't hold matches nothing.
- An `empShielding.feature` no worn piece carries adds nothing.

**Engine.** Everything below is total: it returns, never throws, on any character `migrate()` can produce, and on `null`.

`chromeCapacity(ch)` → `{ capacity, aux, auxValue }`. When the character is on Aux (`trackers.chrome.aux`, a working
NCI, and current TOL below `nci(ch).aux`), capacity is `nci(ch).aux` and `aux` is true. Otherwise capacity is
`max(0, tolLeft.left)`, or 0 with no TOL tracker. `chromeBillOf` reads it.

`chromeCheck(ch, bill)` → `null | { th, onAux, sysFail }`, what this Reset would ask:
- Not on Aux: when `bill.over > 0` and `tolLeft.left − bill.over ≤ 0`, `{ th: bill.over, onAux:false, sysFail:false }`.
- On Aux: when `bill.over > 0`, `{ th: auxTH + bill.over, onAux:true, sysFail:true }`.
- Otherwise `null`.

`chromeRun(ch)` gains:
- `aux`, `auxValue`, `auxTH`.
- `check`: `chromeCheck` of the bill as it stands.
- `nci`: `{ name, ems, emsLeft, firewall, nsb, half }`, or `null`.
- `timers`: each `{ from, name, effect, rounds, where }`, with `where` a location's name ("Arm (left)") or the parts'
  names.
- On each part, `offline: null | { why, rounds }`.

`show` is now `nciWorks(ch) || parts.length>0`. A part whose rid a live timer names, or whose location a Limb DeSync
timer names (with its side when sided), is `offline`. Bad input → CH3's empty shape plus `aux:false, auxTH:0,
check:null, nci:null, timers:[]`.

`resolveReset(ch, input)`:
- Its `chrome` gains `check` (`chromeCheck` of the bill) and `timers` (each live timer with `rounds − 1`, and
  `ends: true` at 0).
- `prompts` gains `chromeCheck: check ? { th, onAux } : null`.
- `input` gains `sysFail` (the pick, below), read only when the check's answer would make it due, so a Power Short adds
  the NCI's Aux to `total` here and At Zero and Dying read it.
- `hasEffect` is also true when `timers.length`.

`applyReset(ch, input, choices)`. After CH3's bill, `gainExhaustion` and `chromeClear`:
- With a check and `choices.chromeCheck === "fail"`:
  - Not on Aux: `aux = true, auxTH = th`.
  - On Aux: `auxTH = th`, then `systemFailure(ch, input.sysFail)`. The Power Short damage is already in `total`, so
    `systemFailure` doesn't write it again on this path.
- `"pass"` on Aux: `auxTH = th`. `"pass"` not on Aux writes nothing.
- No answer applies neither outcome (Decision 220's pattern, so CH3's tests that run Overdraw below 0 still pass).
- Then each timer counts down by 1. One that reaches 0 is removed, and if it carries `cond`, it removes the first
  Condition of that id (for DeSynced, the first whose note names its location) through `removeCondition`.
- Its result gains `chrome.check: { th, onAux, answer } | null`, `chrome.sysFail` (`systemFailure`'s result or `null`)
  and `chrome.ended: [timer names]`.

`systemFailureCheck(ch, { pulse })` → `{ ok, target, parts:{ san, nsb, shield, pain, cap } }`. The target is
`min(breakerCap, sanState(ch).breaker.target + nci(ch).nsb + shield)`, with `shield` =
`empShielding.plus` when `pulse` and a worn armor piece has `empShielding.feature`, else 0. The SAN target already
nets out Pain and has the floor of 10, so the result is never below 10 and never above 95. No working NCI →
`{ ok:false, why:"There's no NCI to fail." }`.

`systemFailure(ch, pick)` → `{ ok, held, row, applied:{ damage, conditions, timers }, said:[text] } | { ok:false, why }`.
- `pick` is `{ held:true }` or `{ row, rounds?, location?, side? }`.
- **Refusals:**
  - "Chrome runs once the character is locked."
  - "There's no NCI to fail."
  - "Mark Held, or the row it broke on."
  - "Choose which limb." (Limb DeSync without a chromed limb picked.)
  - "Say how many rounds you rolled, 1 to 4." (a `roundsDie` row without `rounds`).
- **What it writes:**
  - The row's Condition, through `addCondition`, with `note` the location's name. A refusal (already held) means
    `cond` stays off and `said` says it.
  - A timer.
  - For `damage:"aux"`, `trackers.damage += nci(ch).aux` (raw, as Hurt is).
  - For a Sensor Drop, the affected rids leave `on`.
- Limb DeSync's choices are the locations of this body's chromed limbs, with their sides. With none, the row lands as
  a timer with `where: "no chromed limb"` and takes nothing offline.

`emPulse(ch)` → one of:
- `{ ok:true, absorbed:true, emsLeft }`
- `{ ok:true, failure:true, check:systemFailureCheck(ch, { pulse:true }) }` (writes nothing; the sheet opens the panel)
- `{ ok:true, fried:[rid] }`
- `{ ok:false, why }`, for "Chrome runs once the character is locked." or "Nothing here answers a pulse." (no working
  NCI and nothing unfried to fry).

With a working NCI and EMS left, it adds 1 to `emsSpent`. With no working NCI, it sets `spent:true` on every custom
single-use row that isn't spent.

`emsRestore(ch, n)` → `{ ok, back, emsLeft }`, or "EMS is full." / "Gain back a whole number of EMS, from 1.". It takes
`min(n, emsSpent)` off `emsSpent`.

`restHours(ch, n)`: after its TOL write, it calls `emsRestore(ch, hours)` when `emsSpent > 0`, and clears `aux` and
`auxTH` when current TOL ≥ `nci(ch).aux`. Its result gains `ems` and `auxOff`. Its refusals are unchanged.

`clearTimer(ch, index)` → for **Cleared early** on a Limb DeSync: it removes the timer and the Condition it added.
Refusals: "That's not running." and "Only a DeSync clears early."

`logSession`: also clears `timers`, taking off each one's Condition (the label names them). It returns `timersEnded`.

`Engine.cyberware(ch)`'s rows gain `spent` and `offline`.

**Undo:** every press above is one `commit`, so one Undo step, and it restores `trackers.chrome`, `trackers.damage`,
`trackers.conditions` and the rows as they were.

## 9. The UI

**Main's one card for TOL** (CHQ74, revised). When `chromeRun.show` is true, Main draws **Chrome** in TOL's place
(between Luck and SFR) and no TOL card. Otherwise it draws TOL's card exactly as today. Either way it's one card, so
`cardsAfterLuck` counts 1 for it.
- **Big number:** `${draw}<small>/${capacity}</small>`. On Aux, capacity is the Aux value.
- **Meta:** TOL first, then the state, each part readable on its own at 375px:
  - `TOL 5/7` in plain running;
  - `TOL 1/7 · 2 over` with Overdraw;
  - `TOL −1/7 · Exhausted` at 0 or below, not on Aux;
  - `TOL −3/7 · On Aux` on Aux (the over count goes to the popover's readout).

  TOL's minus is the sheet's (`tolText`).
- **Tone:** `danger` with Overdraw, on Aux, or with TOL below 0.
- **The bar:** CH3's draw bar, unchanged.
- A body with an NCI and no powered part reads `0/<capacity>`, meta `TOL 5/5`.

**The Chrome popover**, in this order:
1. **Readout.** As CH3's (`Draw 3 / 1`, and its over line), plus:
   - While on Aux, the sub reads `On Aux (2). Back on TOL when rest brings it to 2.`
   - When `check` is due, a second sub reads `At Turn Reset: n Exhaustion and a BOD check, TH n` (on Aux: `…TH n. A fail
     is a System Failure.`).
2. The bar.
3. **TOL**, the block TOL's popover has today, read from the same readers:
   - the line `TOL 5 / 7` (with `Exhausted` at 0 or below);
   - `tolControlHtml(ch)`: Gain Exhaustion and Rest 1 hour;
   - for a character `Engine.casting` names, **Cast a spell** or its why line;
   - **Ask your patron** where `askPatronOn` holds;
   - the panel's link, `<panel> on Trackers`.

   Write it as one helper both popovers call (`tolBlockHtml(ch)`, in `sheet.js`), so the two can't drift.
4. The parts. An offline part's button is disabled with the engine's why as its title, and its sub line reads
   `Standby, 2 rounds` or `Offline: DeSynced (Arm, left), 2 rounds`.
5. **Timers**, when any are running: one line each, `<name>: <effect> · n round(s) left`. A Limb DeSync's line ends
   with **Cleared early** (aria-label `Cleared early: TECH Essence Check passed`).
6. **The NCI.**
   - `EMS 1 / 2`, with **Hit by an EM pulse** and **EMS +1** (disabled at full).
   - While integrating: `Half strength while it integrates`.
   - The Firewall line: `Firewall 2: a Hijack is an Opposed Essence Check (TN 8), your 2 dice against the attacker's
     pool.`
   - **System Failure check**.
7. Reminders, history, the waiting lines (`waitingLinesHtml`, as TOL's has), then **Turn Reset** (also shown while a
   timer runs) and **Cybernetics on Loadout**, as in CH3.
8. While on Aux, the CHQ70 line: `Exhaustion from anything else is a BOD check too: your GM calls it.`

The popover is long for a body with many parts. At 375px it scrolls inside `#vpop` as TOL's and SFR's do. The
builder reports its height for §10's fixture with three parts, and stops and asks if it's past one screen with TOL's
block hidden below the fold. A fold for the parts is the fallback, not a guess to build.

**The strip's TOL pill** opens TOL's popover as today, on every tab (CHQ58). A character who runs chrome reaches the
draw from Main's card and TOL from either place.

**The Turn Reset panel** (`resetPanelHtml`). When `prompts.chromeCheck` is set, it adds a line naming the check
`Past zero: BOD Essence Check, TN 8, TH 2` (on Aux: `On Aux: BOD Essence Check, TN 8, TH 4. A fail is a System
Failure.`), with **Passed** / **Failed** as a radio pair, as the Dying check is asked.
- Marking **Failed** on Aux shows the System Failure fields below it.
- Apply refuses with "Mark the BOD check as passed or failed first." and, when they're due, "Finish the System Failure
  check first."
- Each timer this press ends gets a result line, `Limb DeSync ends: DeSynced comes off.`

**The System Failure fields** (`sysFailFieldsHtml(ch, st)` in `sheet.js`, used by both panels):
- `System Failure: roll d% — 60% or under holds`, with the target's parts below it (`SAN 50 + NSB 10`, `+ EMP Shielding
  10`, `− Pain 10`, `capped at 95`).
- **Held** / **Broke**.
- On Broke, the eight rows as radio choices: `01–15 Spike Cleared: No penalties…`.
- A Limb DeSync asks **Which limb**, from the body's chromed limbs.
- A `roundsDie` row asks **Rounds you rolled** (1–4).
- When the chosen row's Condition is already held: `You're already DeSynced; the timer still runs.`

**The System Failure panel** is an act panel on Trackers (kind `sysfail`, beside `sanbreak` in the switch at
`sheet.js:1729`). It's opened by **System Failure check** on the Chrome popover, and by **Hit by an EM pulse** at 0 EMS
(then with `pulse: true`, and its heading says `EM pulse with no EMS left`). It holds the fields and Apply.

**Loadout.**
- A fried row gets the chip `Fried` (no bonus, no Use).
- An offline row gets `Offline: Standby, 2 rounds`.
- With no working NCI and an unfried single-use part, the section gets **Hit by an EM pulse**, sub `Mechanical chrome
  ignores it. Unused single-use parts are fried.`

**Help's Vocab** lists the new words, A–Z, from the data. No new UI.

**Where things land, and focus.**

| Action | Commit (kind, label) | Focus after |
|---|---|---|
| Gain Exhaustion / Rest 1 hour (Chrome's popover) | As CH1 | The same button, in Chrome's popover |
| Cast a spell / Ask your patron (Chrome's popover) | As AE3 and AE5b | Back to Chrome's card when the dialog closes |
| Hit by an EM pulse (EMS left) | `chrome`, `EM pulse: EMS 2 → 1` | The same button |
| Hit by an EM pulse (no EMS) | none; opens the System Failure panel | The panel's heading |
| Hit by an EM pulse (no NCI) | `cyberware`, `EM pulse: <names> fried` | Loadout's section heading |
| EMS +1 | `chrome`, `EMS +1` | The same button, or Hit by an EM pulse once full |
| System Failure check | none; opens the panel | The panel's heading |
| Apply (System Failure panel) | `chrome`, `System Failure: held` / `System Failure: <row>` | Back to Main's Chrome card, as an act panel's Apply returns |
| Cleared early | `chrome`, `<row> cleared early` | The popover's Turn Reset, or its first part |
| Apply Reset | `damage`, CH3's label plus `, BOD check failed (TH 3), on Aux` / `, System Failure: Power Short` / `, Limb DeSync ended` | As today |
| Rest 1 hour | CH1's label plus `, EMS +1` / `, off Aux` when they apply | As today |
| Log a session | gains `<timers> ended` | As today |

Every press is one Undo. A GM seat's card is disabled (inert, Decision 256).

**The colour.** On Aux the card uses the existing `danger` and the bar's tokens, with no new colour. A Fried chip uses
`chip pain`, as CH2a's dead chip does. Run the `/impeccable` skill's audit on the popover's new blocks at 375px for
spacing only. No colorize pass.

**Copy, all marked for a voice pass:** the card's meta (`TOL 5/7 · 2 over`, `· Exhausted`, `· On Aux`); `On Aux`; the Aux and check subs; the timer lines; **Cleared early** and its
aria-label; `EMS n / n`; **Hit by an EM pulse**; **EMS +1**; `Half strength while it integrates`; the Firewall line;
**System Failure check**; the Reset lines; every field label; every refusal in §8; `Fried`; `Offline: …`; Loadout's
pulse sub; the CHQ70 line; the labels' additions.

## 10. Worked examples, as named tests

The character for 1–12 is a locked Professional (not an Enforcer, so no issued NCI or Hardwired):
- INT 7, BOD 8, COOL 7, so TOL 5. EMP 5, so SAN 50 with no Pain, and the Breaker target is 50.
- A **Class II NCI, `integrating` set to 0**: Aux 2, EMS 2, Firewall 2, NSB 10.
- **Reflex Booster**: Implant, torso, Energy 3, sustained, integrating 0.
- **Optic Suite**: Implant, head, Energy 2, sustained, integrating 0, `checkMod` Awareness +2.
- A **left-arm Frame** with **Laz Cannon**: Mod, Energy 2, per use.

I checked each example against §8's rules field by field. The checks are listed after each.

In `tests/engine.test.mjs`:
1. **"CH4: a bill that leaves TOL at zero or below asks the BOD check, TH its Exhaustion"**. Gain 4 Exhaustion (TOL 1)
   and switch Booster on.
   - `resolveReset(ch, {})` gives `chrome { draw:3, capacity:1, over:2 }` and `prompts.chromeCheck { th:2, onAux:false }`.
   - Apply with `{ chromeCheck:"pass" }`: TOL −1, `aux` false, `auxTH` 0.
   - *Check: over = 3 − 1 = 2; 1 − 2 = −1 ≤ 0; TH = 2.*
2. **"CH4: a failed check puts the character on Aux, and Aux is the capacity"**. From 1's start, apply
   `{ chromeCheck:"fail" }`.
   - `aux` true, `auxTH` 2.
   - `chromeRun`: `capacity 2, aux true, draw 3, over 1`.
   - *Check: Aux 2 (integrated); Booster carried at 3; over = 1.*
3. **"CH4: on Aux each check adds the new Exhaustion to the TH"**. From 2's end (TOL −1):
   - `prompts.chromeCheck { th:3, onAux:true }`. Apply pass: TOL −2, `auxTH` 3.
   - Next Reset: `th 4`.
   - *Check: 2 + 1 = 3, then 3 + 1 = 4.*
4. **"CH4: a failed check on Aux is a System Failure in the same press"**. From 3's second Reset, `input.sysFail
   { row:"power-short" }`, apply `{ chromeCheck:"fail" }`.
   - Damage +2 (the NCI's Aux), TOL −3, `auxTH` 4, one audit entry.
   - Undo restores damage, TOL, `aux` and `auxTH`.
5. **"CH4: inside capacity on Aux, no check"**. On Aux (`aux` true, TOL −1), Booster off, Laz Cannon used once.
   - draw 2, capacity 2, over 0, `chromeCheck` null.
   - Apply: TOL −1, `auxTH` unchanged.
6. **"CH4: a pass off Aux keeps no TH"**. TOL −1, not on Aux, Booster on.
   - th 3; pass.
   - Next Reset: th 3 again (not 6).
   - *Check: over = 3 at capacity 0 both times.*
7. **"CH4: rest that brings TOL back to the Aux value takes the character off Aux"**. On Aux at TOL −2.
   - `restHours(ch, 3)`: TOL 1, still on Aux.
   - `restHours(ch, 1)`: TOL 2, `aux` false, `auxTH` 0, result `auxOff` true.
8. **"CH4: the System Failure target is SAN plus NSB, shielded against a pulse, never above 95"**.
   - `systemFailureCheck(ch, {})` is 60.
   - With a worn armor piece carrying EMP Shielding: `{ pulse:true }` 70, `{}` 60.
   - At SAN 90 (set the loss): `{ pulse:true }` 95.
   - With Pain Level 1 (its Breaker penalty from the data): 60 less that penalty.
9. **"CH4: the table's rows apply what they can, and Turn Reset counts them down"**. On a fresh copy for each:
   - `limb-desync` at arm/left: DeSynced with note "Arm (left)" and a timer of 2. Laz Cannon refuses Use with its
     offline why. After 2 Resets the timer is gone, and so is DeSynced.
   - `sensor-drop` with Optic Suite on: it leaves `on`, Awareness loses its +2, `chromeSwitch(optic, true)` refuses, and
     after 2 Resets it can switch on.
   - `io-feedback`: Disoriented for 3 Resets, then gone.
   - `cascade-errors` with rounds 3: a timer of 3, no Condition.
   - `spike-cleared`: no timer.
   - `{ held:true }`: nothing written.
10. **"CH4: an EM pulse spends EMS, and at none it's a System Failure check"**.
    - Pulse, pulse: `emsLeft` 1, then 0.
    - A third returns `{ failure:true, check:{ target:60 } }` (70 with EMP Shielding) and writes nothing.
    - `emsRestore(ch, 1)`: 1 left.
    - Gain 2 Exhaustion, then `restHours(ch, 2)`: TOL +2, EMS +1 (capped at what was spent).
11. **"CH4: an integrating NCI plays at half strength"**. The NCI at `integrating` 1:
    - Aux capacity 1 on Aux.
    - EMS 1, so the second pulse is a failure.
    - The target is 55.
    - Power Short damages 1.
    - The Firewall line's dice: 1.
12. **"CH4: a logged session ends the timers, and keeps Aux and EMS"**. On Aux, with 1 EMS spent and a Limb DeSync
    running: `logSession` clears the timers and DeSynced, `timersEnded` names Limb DeSync, and `aux`, `auxTH` and
    `emsSpent` are unchanged.
13. **"CH4: with no NCI, a pulse fries unused single-use parts and leaves mechanical ones"**. A plain Professional with
    no NCI, a passive Implant and a single-use **Spring Blade**.
    - The pulse returns `fried:[blade]`, sets `spent` true, and leaves the passive part untouched.
    - A second pulse: "Nothing here answers a pulse."
    - The same on an Arcanist.
14. **"CH4: the Chrome card shows for any working NCI"** (CHQ74). A Class I and no parts: `show` true, `nci.ems` 1.
    An Arcanist with chrome: `show` false.

In `tests/hostile.test.mjs`:
15. **"CH4: every new trackers.chrome field comes out of migrate() safe"**. One loop per field, each value listed:
    - `aux`: `"yes"`, `1`, `null`, `{}` → `false`.
    - `auxTH`: `-1`, `500`, `"x"`, `2.9`, `true` → 0, 99, 0, 2, 0. With `aux` false, any value → 0.
    - `emsSpent`: `-3`, `40`, `"2"`, `null` → 0, 9, 2, 0.
    - `timers`:
      - not an array → `[]`;
      - 13 valid entries → 12;
      - an entry with `from:"nope"`, with `rounds` 0, 11, `"x"` or `null`, with a stranger's `rid`, or with
        `location:"wing"` → dropped;
      - `side:"up"` → dropped key;
      - `cond:"yes"` → no `cond`;
      - an extra key → dropped key;
      - `rids:[stranger, own]` → `[own]`.
    - Then the whole tracker with an extra key `acted` → exactly the seven keys. Migrating twice changes nothing.
16. **"CH4: a hostile spent comes out safe"**.
    - `spent` on a non-single-use row → dropped.
    - `"yes"` or `1` → dropped.
    - On the NCI or a catalog row → dropped.
    - `true` on a single-use custom row → kept.

In `tests/rules.test.mjs`:
17. **"CH4: the System Failure table is 0470's, row for row"**. `crbTableAfter(md, "System Failure Table")` against
    `cyberwareRules.systemFailure.rows`: each range, name and effect, with `**` stripped. The rows cover 1–100 with no
    gap or overlap.
18. **"CH4: the Lexicon's words are in Vocab, with no forms"**. Each CHQ77 id is in `gameTerms` with a `0470` source
    and no `forms`, and `Engine.words(null)` lists each title. (E8 3 checks each quote.)

In a new `tests/smoke-sheet-chrome-fail.test.mjs` (or `smoke-sheet-chrome.test.mjs` if the timings allow):
19. **"CH4: Turn Reset asks the BOD check, and Apply waits for it"**. The panel shows `TH 2`. Apply without an answer
    gives the notice and no commit. Failed → the card reads `On Aux` and `3/2`.
20. **"CH4: a fail on Aux shows the System Failure fields, and one Apply lands it"**. The fields appear under Failed.
    Pick Broke and Limb DeSync, Arm (left). Apply: one Undo step, DeSynced in Main's Conditions, Laz Cannon's Use
    disabled with its why.
21. **"CH4: Hit by an EM pulse spends EMS, then opens the System Failure panel"**. `EMS 2 / 2` → `1 / 2` → `0 / 2`.
    The next press opens the panel, with heading `EM pulse with no EMS left` and `60% or under`.
22. **"CH4: with no NCI, Loadout's pulse fries the single-use part"**. The row reads `Fried`. Undo clears it.
23. **"CH4: a seat's Chrome card is disabled"** (in `smoke-table-sheet.test.mjs`). The sample's Enforcer seat draws
    Chrome and no TOL card, `disabled` is true, and the table JSON is unchanged after a click.
24. **"CH4: Chrome replaces TOL on Main, and the row count follows"** (in `smoke-sheet-chrome.test.mjs`, replacing CH3's
    card-order tests):
    - §10's character: Main's cards after Luck are `chrome, cred, …`, with no `tol`. `#main [data-vpop="tol"]` is null.
    - The Chrome card's meta reads `TOL 5/5` at full; after Gain Exhaustion ×4 with Booster on, `TOL 1/5 · 2 over`.
    - A plain Enforcer (issued Class I, no parts) draws Chrome, `0/<TOL>`, with `TOL n/n` as its meta.
    - An Arcanist draws TOL, exactly as before, and no Chrome.
    - **Alone-last** (`cardsAfterLuck` counts the pool's card, SFR, Çredits, CRANK and the pools). With no SFR or
      pools:
      - CRANK off: on `main` the count was TOL + Chrome + Çredits = 3, odd, so Çredits took `alone`. Now it's
        Chrome + Çredits = 2, even, so Çredits is **not** `alone`.
      - CRANK on: on `main` it was 4, nothing alone. Now it's 3, so CRANK takes `alone`.
      - CH3's order test expected `["tol","chrome","cred","crank"]`; it becomes `["chrome","cred","crank"]`.

      An Arcanist's counts are unchanged.
25. **"CH4: Chrome's popover carries TOL's controls"**. Open Chrome's card:
    - Gain Exhaustion lowers the popover's TOL line, the card's meta and the strip's pill alike, with one Undo.
    - Rest 1 hour gives it back. Rest is disabled at full TOL, as in CH1.
    - Focus stays on the pressed button, inside Chrome's popover.
26. **"CH4: a character who casts and runs chrome casts from Chrome's card"**. A fixture whose data lets the Arcanist
    take chrome (`chrome: "all"` on a cloned `SHADOWS_DATA`), with a Grimoire, a working NCI and a Bound Origin:
    - Main shows Chrome and no TOL card.
    - Chrome's popover has **Cast a spell** and **Ask your patron**. Cast a spell opens the cast panel, and closing it
      returns focus to `#main [data-vpop="chrome"]`.
    - Exhausted: the why line stands in Cast a spell's place, as on TOL's.
27. **"CH4: the strip's TOL pill still opens TOL's popover for chrome"**. On §10's character, `#hdrstrip
    [data-vpop="tol"]` opens TOL's popover, unchanged.

## 11. Tests beyond the examples

- **Totality.** Every new reader and writer (`chromeCapacity`, `chromeCheck`, `systemFailureCheck`, `systemFailure`,
  `emPulse`, `emsRestore`, `clearTimer`) returns its empty shape or a refusal on `null`, `{}`, a character with no
  `trackers`, and each of §10's junk files.
- **Mutations** (each restored by copying the saved file back, never with `git checkout`):
  - M1: `chromeCheck` ignores `tolLeft − over ≤ 0` (asks on any over) → example 1's TOL-5 twin fails. Add that twin:
    TOL 5, draw 6 asks nothing.
  - M2: the TH on Aux isn't cumulative (`th: bill.over`) → example 3 fails (`th 1`, not 3).
  - M3: `chromeCapacity` ignores Aux → example 2 fails (capacity 0, not 2).
  - M4: `restHours` doesn't clear Aux → example 7 fails.
  - M5: the timer count skips a timer's Condition → example 9's DeSynced survives.
  - M6: `chromeGrants` ignores `offline` → example 9's Sensor Drop keeps the +2.
  - M7: `emPulse` spends EMS at 0 instead of failing → example 10 fails.
  - M8: `systemFailureCheck` reads `nciClassById`, not `nci()` → example 11 fails (60, not 55).

  Before trusting a mutation, check whether a second path covers its line. Report any mutation an example doesn't
  kill, as CH3's M5 was reported.
- **The TOL writer guard:** `restHours` is still one of the two writers, ending Aux writes no panel, and `systemFailure`
  never calls `adjustPanelTracker`. Mutation-test it against a direct write in `systemFailure`.
- **"Nothing else moves":** CH3's snapshot script, taken on `main` in a scratch worktree with its own `npm ci`, over
  `tests/character-fixtures.mjs` and the sample. Compare `statTable`, `baseStatTable`, `derived`, `health`, every
  `skillLine`, `tolLeft`, `resolveReset({})` (stripping `chrome` and `prompts.chromeCheck`) and `archPanels`, main
  against the branch: identical for every character. Then the same with an NCI, a passive part and an off powered part
  added: identical except the new readers.
- **Voice:** `voice.test.mjs` passes on every new string.
- **Architecture:** no archetype id in the new code.
- **Phone check:** no frame changes.

## 12. Steps

1. `git submodule update --init private`, then `npm run test:fast`.
2. Take the "nothing else moves" snapshot on `main` (§11).
3. Write §10's examples and show them failing on `main`.
4. Data: `cyberwareRules.systemFailure` (its effects quoted from the table) and its sibling keys, then the game data
   bump. `npm run test:fast` (the data-key guard will fail until step 5 reads them; that's expected mid-step).
5. Engine: `newCharacter`, `chromeMigrate` and `cyRow` (schema N), `chromeCapacity`, `chromeCheck`, `chromeRun`'s new
   fields, `chromeGate`/`chromeGrants`/`chromeClear` for offline parts, `resolveReset`/`applyReset`,
   `systemFailureCheck`, `systemFailure`, `emPulse`, `emsRestore`, `restHours`, `clearTimer`, `logSession`. Update the
   schema literals and regenerate the sample (`node tools/sample-table.mjs`). `npm run test:fast`.
6. Help rows (CHQ77), quoted whole. `npm run test:fast` (E8 3).
7. UI (`sheet.js`):
   - Chrome in TOL's place on Main (the show rule, `cardsAfterLuck`, the meta) and `tolBlockHtml` shared by both popovers;
   - the focus paths that name `[data-vpop="tol"]` (`castLiveSel`, Ask your patron's `returnTo`);
   - the popover's new blocks and bindings;
   - the Turn Reset panel and handler;
   - `sysFailFieldsHtml` and the `sysfail` panel;
   - Loadout's chips and the no-NCI pulse.

   Then `npm run test:fast && npm run test:sheet`.
8. The rest of §10 and §11. `npm run test:sheet && npm run test:table`.
9. **The walkthrough, in the dev preview** (`shadows-dev-preview`, seeded through localStorage, then **Open sheet**).
   See each step happen; don't assume it:
   - §10's character from TOL 1:
     - Booster on, Turn Reset: the BOD check, TH 2, Apply refused until marked.
     - Failed: the card reads `On Aux`, `3/2`.
     - Next Reset: TH 3; Failed → the System Failure fields; Broke, Limb DeSync, Arm (left), Apply. DeSynced is on Main,
       Laz Cannon is offline, the timer is in the popover, and two Resets end it.
     - Undo of the whole press.
   - Rest 1 hour until TOL reaches 2: off Aux.
   - Hit by an EM pulse ×3: EMS 2 → 1 → 0, then the panel at 60% (70 in shielded armor).
   - EMS +1.
   - An integrating NCI's half-strength line and its numbers.
   - Sensor Drop with Optic Suite on: Awareness drops.
   - Help's Vocab for each new word.
   - A plain Professional with no NCI and a single-use part: Loadout's pulse fries it, and Undo.
   - **An Arcanist** with a single-use part: no Chrome card, and Loadout's pulse.
   - **A GM seat** (the sample table, `?gm=on`): the Enforcer's Chrome card is disabled, and a click writes nothing.
   - On Main for §10's character: one card, Chrome, its meta reading TOL; Gain Exhaustion and Rest from its popover; the
     strip's TOL pill still opening TOL's popover. Example 26's fixture: Cast a spell from Chrome's popover.
   - All at desktop and 375px, light and dark.

   Then `npm run phone-check` on `main` and on the branch.
10. Decisions N, N+1 and N+2 with 340's and 349's supersession marks, INDEX, SCHEMA §3, `CHANGELOG.md`, `npm run
    changelog`, the app bump, STATE, the plan's CH4 row (its §3 was amended with this order), the log, and `shipped.md`.
11. `npm run verify` in **one foreground call**. Quote its exit code and `# fail` line in the PR.

## 13. Stop and ask

**Stop and ask the conductor** if:
- Any test outside the expected breaks fails for a reason the order doesn't cover.
- Anything but `gainExhaustion` and `restHours` would write the TOL count.
- A frame differs in `phone-check` on the branch and not on `main`.
- The sample table changes in anything but `trackers.chrome`'s four new keys, the schema stamp and the game data stamp.
- The snapshot moves for a character without chrome.
- A table cell or Lexicon line can't be quoted word for word, or E8 3 or example 17 fails on it. Quote the book; never
  rephrase it.
- The BOD check or a timer seems to need a stored value beyond §8's (a round count, a TOL snapshot): §8 reads
  everything from what's stored.
- CH2b has merged first and `cyRow`, `migrate()` or `cyPartHtml` conflict in a way keeping both changes doesn't settle.

**Expected breaks (not stops; update them in the same change):**
- the `"0.42"` schema literals;
- the regenerated sample table;
- the version literals the app bump moves;
- the game data literals its bump moves;
- `docs.test.mjs`'s pin of SCHEMA §3;
- CH3's "the chrome tracker has exactly three keys" (now seven; keep its no-round-marker grep);
- `smoke-sheet-chrome.test.mjs`'s card tests: `tolCard` and "Chrome sits right after TOL" (line 35), the TOL-card
  click at line 71, and the card order at 109–114. Each is rewritten as example 24, not deleted;
- any smoke test that counts Main's cards, or opens `#main [data-vpop="tol"]`, for a fixture with a working NCI
  (CHQ74), including the table seat of the sample's Enforcer. The tests named in the pre-flight use casters with no
  NCI and should pass unchanged; one that breaks is a stop unless its fixture has an NCI.

## 14. Close-out

Follow the `close-the-session` skill for **Rule or shape**:
- Decisions N, N+1 and N+2 with their INDEX lines under the topic that holds 347–350. No supersession marks, but say
  in the PR which Touches lines were checked.
- `CHANGELOG.md` under `## [Unreleased] — app <the minor>`, in player voice, then `npm run changelog` and `npm run
  bump`. The lines:
  - "- **When chrome fails.** Past zero TOL, Turn Reset names the BOD check. Fail it and your NCI's Aux takes over, until
    a fail on Aux crashes you into a System Failure. Its check names your target, you pick what the table gave you, and
    the sheet puts DeSynced, Standby and the rest on and counts them down."
  - "- **EM pulses.** Your Chrome card shows your EMS. Hit by an EM pulse spends it, and with none left it's a System
    Failure check. Without an NCI, a pulse fries unused single-use parts."
  - "- **One card for chrome.** If you run chrome, Main's Chrome card takes TOL's place: your draw, with TOL beside it, and Gain
    Exhaustion and Rest in its popover."
  - "- **Help knows more chrome.** Aux, System Failure, Standby, Fragmentation, EMS, Firewall and NSB are in Help's
    Vocab, in the book's words."
- Character schema N and SCHEMA §3. Game data bumped by hand (`meta.gamedataVersion`).
- STATE rewritten where it names CH4. The plan's CH4 row marked built (its §3 already says CHQ74's one card).
  A log entry and a `shipped.md` row. W90's Plan line names CH4 as built.
- **PR title:** `CH4: When chrome fails (Decisions N, N+1, N+2)`.
- **PR body:** the template's sections, plus:
  - **The strings, as they render** (every string §9 marks).
  - **The walkthrough, done** (step 9's list, each item with what was seen, the GM seat and the Arcanist included).
  - **Where the order didn't fit** (empty is fine).
  - The phone-check comparison with `main`.

**Review checklist** (each line says where to look):
- **§10 against §8**, field by field: each example's TH, capacity, target and TOL recomputed by hand.
- **In the preview:** step 9's walkthrough, repeated at desktop and 375px, including the GM seat and an Arcanist.
- **In the preview:** Apply refuses until the BOD check is marked, and a fail on Aux plus its System Failure is **one**
  Undo.
- **In the engine:** the free window and the bill are CH3's, untouched. `chromeCheck` asks only when the bill takes TOL
  to 0 or below (off Aux) or bills Exhaustion (on Aux).
- **In the engine:** every play number reads `nci()` (the halved one), never the class table.
- **In the engine:** the TOL writer guard holds, and `systemFailure` writes TOL nowhere.
- **In `migrate()`:** example 15's cases field by field, and one more junk value per field of the reviewer's own.
- **In the data:** the table matches 0470 row for row (example 17). Each Help row's quote is a whole Lexicon line
  (E8 3), with no `forms`.
- **In the UI:** offline parts are disabled with the engine's why, and a fried row has no Use.
- **In GM mode:** the seat's card is disabled.
- **On Main:** one card for TOL, never two. Chrome for any working NCI, TOL for a caster without one; the alone-last
  rule recounted (example 24); the strip's pill unchanged; Cast a spell reachable from Chrome's popover for the
  fixture in example 26. TOL's block in both popovers comes from one helper.
- **In the ledger:** Decisions 340 and 349 and their INDEX lines carry N+2's supersession marks.
- **In the diff:** nothing outside *CH4 keeps to*.
- **Versions:** the app moved a minor, the schema moved, and game data moved once.
- **The sample table's diff** is only `trackers.chrome`'s keys and the two stamps. The "nothing else moves" diff is
  empty.

## 15. Handing it over

The two prompts in `WORK-ORDERS.md` with this order's path, `docs/plans/cybernetics/CH4-when-chrome-fails.md`, and
these traps:
- **The sheet never rolls.** The BOD check is Passed / Failed, the System Failure check is Held / Broke plus a picked row,
  and a 1d4's rounds are typed. Nothing picks at random (Fragmentation's Standby is said).
- **The check rides the Reset**, as the Dying check does: in `resolveReset`'s prompts, answered in `applyReset`'s
  choices. A missing answer applies neither outcome. The sheet refuses Apply.
- **Aux is a capacity, not a pool.** Draw within Aux costs nothing. Every point over it is Exhaustion, through
  `gainExhaustion`, and a check.
- **The TH on Aux is cumulative; off Aux it isn't.**
- **Read the NCI through `nci()`.** It's already halved while it integrates.
- **A timer stores what it took** (`rids`, `location`): it is never recomputed from today's parts.
- **Offline isn't off.** An offline part stays listed, disabled, and gives no bonus, passive or powered.
- **Every new stored field gets its own hostile case** (CH3's `uses` miss).
- **The table is the book's.** Effects are quoted, and the test reads the CRB, never the order's ellipses.
- **New UI goes in `sheet.js`**, CSS in `shadows.css`. Nothing in `gm.js` or `shared.js`.
- **CH2b may land first.** If it does, rebase, take the next schema version and app minor, renumber your own decisions,
  regenerate the sample, and keep both sides in `cyRow`, `migrate()` and `cyPartHtml`.
- **The walkthrough is a step, not an extra**, and it includes a GM seat and an Arcanist.
