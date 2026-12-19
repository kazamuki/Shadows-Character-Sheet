# Work order CH3: running chrome

**Plan:** [cybernetics](../cybernetics.md), session CH3. The plan's §1 (*What it must respect*), §2 (*Energy and capacity*,
*When the draw is billed*, *Integration*, *Stats from chrome*), §3 (*Readers*, *On the page* › Main › Chrome), §5 (*Billing
twice, or never*; *The demo's model creeping back*), and Ken's CHQ16, CHQ17, CHQ22–CHQ25, CHQ32 and CHQ43. It takes up
W90's running half: switching powered chrome on, the round's bill, Overdraw, Integration counting down, and what a part
gives. Failure (past zero, Aux, System Failure, EMS) is CH4's.

**Status:** **Approved by Ken 2026-12-18**, in the conductor session ("Approve with these", recorded on PR #486: issuecomment-7859326445; CHQ56 and CHQ67 as his answers in §4, the rest Default). Drafted 2026-12-18 by Claude (Opus), CH2a's reviewer, from `main` with PR #485 merged.
Ken answered its questions (§4, CHQ55–CHQ67) on 2026-12-18, in PR #486's thread: CHQ55 and CHQ57–CHQ66 at their
defaults, CHQ56 and CHQ67 changed. The order is revised to match.
**Branch:** the builder's own, cut from `main`.
**Runs beside:** **CH2b** (chrome costs Sanity). Neither waits on the other; whichever merges second rebases. What they share
and where each keeps to is in *Running beside CH2b*, below.
**Tier:** Rule or shape, with a **character schema bump**. It adds saved play state (`trackers.chrome`), a saved row field
(`cyberware[].grants`), a rule for when chrome is billed, and a new source of stat and Skill bonuses. Its three Help
rows move game data (§2).

**Pre-flight:** against `efc58f9` (`origin/main`, 2026-12-18, CH2a merged). Probes run in this worktree with `private/`
mounted (the script is in the PR thread's notes, not committed). Findings:
- **Nothing runs chrome yet.** `Engine.chromeRun` is `undefined`. `trackers` has no `chrome` key
  (`newCharacter`, `engine.js:120–140`: `damage … running, adjustments, panel`).
- **`migrate()` passes an unknown `trackers.chrome` straight through.** Probe: `{ on:["CY-XXXXXXXX", 5], junk:1 }` comes
  out as it went in. From this order on, `migrate()` is its gate (constraint 10).
- **A row's `grants` is dropped today**, by `migrate()` and by `installCyberware` alike: `cyRow` (`engine.js:5384–5402`)
  copies a fixed list of keys. So "parts' grants" needs a new row field, its `migrate()` step and the dialog to type it.
  CH2a's rows have no attack field either: attacks are CH6's (§7).
- **Logging a session leaves Integration alone.** Probe: a Class II NCI and an Implant read `integrating` `[2, 1]` before
  and after `logSession`. `logSession` (`engine.js:4307`) clears `trackers.running` (Decision 266) and nothing of chrome.
- **There is no Downtime in the engine.** `grep -in downtime src/engine/engine.js` finds one comment. The Downtime
  Cybernetics check that takes a session off (0470:226) needs a control of its own (§9, CHQ64).
- **Turn Reset is already the round's one writer** (Decisions 100, 225, 266): `resolveReset` (`engine.js:3493`) says what a
  press would do, `applyReset` (`engine.js:3546`) does it, and `hasEffect` (`engine.js:3542`) gates **Apply Reset**
  (`sheet.js:1576`). For an NCI holder with nothing ticking, `hasEffect` is `false` today. The SFR popover's **Turn Reset**
  (`data-popreset`, `sheet.js:1931`, bound at `5264`) opens Trackers' same panel. The GM's encounter Reset
  (`applyEncounterReset`, `gm.js:4748`) is the table's NPC rows only and doesn't call `applyReset`.
- **How SFR sits on Main** (CHQ43): a `cond()` card in the vitals grid (`sheet.js:576`, the SFR card at `603–608`) whose
  `pop` key opens `vitalPopover(ch, "sfr")` (`sheet.js:1919–1931`): the count, the round line, a `pop-runs` list with
  **Stop** per running power and **Start** per runnable one (disabled with its reason), and **Turn Reset** when the round
  has spent. The SFR card is Main's only (Decision 225): the strip's SFR pill (`sheet.js:369–370`) opens nothing. The cast
  panel is reached from TOL's popover (**Cast a spell**, `data-popcast`, a modal). This order's Chrome card is the SFR
  card's twin, not a new section.
- **Main's card count is hand-summed**: `cardsAfterLuck` (`sheet.js:598`) feeds `aloneLast` (`612`, Decision 214), which
  gives the last odd card the whole row. A new card must join the sum or the row breaks.
- **A form's stat lift is the pattern for chrome's.** `statTable` (`engine.js:768`) adds `formState(ch).stats` on top of
  `baseStatTable`; Skills, Health Levels (`984`), weapon damage (`2148`), checks (`1806`), healing (`3366`) read it; `derived`
  (`930`), prices, caps and requirements read `baseStatTable` (Decision 195). The stat cell shows a lift as "+2 form"
  (`sheet.js:308–309`); print's Stats (`sheet.js:3697`) print `statTable`'s value.
- **A worn piece's Skill bonus is the pattern for chrome's.** `traitRows` (`engine.js:1343`) walks `grantSources(ch, true)`,
  `wornGrants(ch)` and waiting Interventions; `checkMod` is one of `TRAIT_TYPES` (`476`). Its readers are `skillLine`
  (`1412`), `1492`, `1503` and `2311`.
- **Hardwired is text.** The Enforcer's benefit at `shadows-data.js:2888` quotes 0412:154. No key says "remind me on the
  panel" (CHQ32), so one is added (§8).
- **The schema bump moves 41 literals** (`"0.41"` in `engine.test.mjs`, `hostile.test.mjs`, `smoke-sheet-play-hits.test.mjs`)
  and regenerates `samples/dead-air.shadows-table.json` (`sample-table.test.mjs:25`): every character gains
  `trackers.chrome`, the schema stamp and the `gamedataVersion` stamp (5 × `"0.68"`). Hollis Reyes (the Enforcer) carries CH2a's issued Class I and no powered part, so no
  Chrome card shows on that seat.
- **phone-check:** the frame fixture's seed is an Arcanist, who has no NCI and so no Chrome card. **No frame should move.**
  The builder runs `phone-check` on `main` and on the branch, in one table, as CH2a did; a frame that differs on the branch
  and not on `main` is a stop (§13).
- **Probe numbers used below:** a Professional with INT 7, BOD 8, COOL 7 has TOL 5 (1 + 1 + 2 + 1; modifiers 7→+1, 8→+2).
  `nciClasses` reads Class I–V with EMS and Aux 1–5. `cyberwareRules.categories`: Implant and Upgrade window 1, Frame 2
  with `givesSlots`, Mod and Feature 0 with `inFrame`. Versions on `main`: app 0.101.0, game data 0.68, character schema 0.41.

**Carried over** (CH2a's review, PR #485):
- **The order's misses:** (1) §8 and a worked example disagreed on Frame Integration. Every example in §10 here was checked
  against §8's rule it pins, field by field (the check is in §14's list). (2) The hostile test said an Arcanist with an NCI
  had no `tolLeft`; an Arcanist keeps its own TOL panel. This order's hostile cases name what each body keeps. (3) A
  checklist line ("the Interpreter in print") couldn't be checked: print never carried it. Every §14 line here names where
  to look. (4) Unknown-class NCIs weren't gated. **Every new reader here says what it does with an unknown or garbled id**
  (§8, *Unknown ids*).
- **The build's misses:** the preview walkthrough was skipped. §12 step 9 is explicit, and the PR body carries "The
  walkthrough, done" as a checklist line with what was seen. Decision 347 hit the 350-word cap twice: §3's drafts are
  about 230 words each.
- **Ken's answers since CH1, standing:** no feature switch (Ken holds releases); the issued NCI stays re-issuable; the heading
  is "Not in a Frame"; Discount is Chopshop only. None is reopened here.
- **From CH1:** no glossary rows with `forms` (the K2 guard, Decision 291). This order adds three Help rows (Overdraw,
  Integration, chrome capacity), each with **no `forms`**, so no sentence on the sheet changes (§8, CHQ67). No copy
  states a rate another rule moves: Overdraw's 1 Exhaustion a point is 0470's and nothing on the sheet moves it; the
  Downtime check's Difficulty isn't stated (Maintenance, CH5, has its own). Shared UI helpers go in `shared.js`, never
  `gm.js`; this order adds none (§9 names each helper's file). **Overdraw writes through `gainExhaustion`**, the one TOL
  writer; the guard (CH1's, tightened in CH2a) is mutation-tested against a direct write (§11).

**Running beside CH2b.** No must-merge-first. They share:
- `src/engine/engine.js`: CH2b moves SAN on install, removal and buy-back (`sanState`, the cyberware writers, a new IP buy);
  CH3 adds a chrome-running block after `installIssued`, and touches `statTable`, `traitRows`, `resolveReset`, `applyReset`,
  `logSession`, `newCharacter` and `migrate()`. **Both edit `cyRow` and `migrate()`'s chrome lines**: CH3 adds `grants`.
- `src/ui/sheet.js`: CH2b's Loadout SAN lines and install dialog; CH3's Main card, popover, Turn Reset panel, and two Loadout
  touches (the row's **Calibrated in Downtime** and the dialog's *What it gives*). **Both edit `cyPartHtml` and the part
  dialog.**
- Both bump the character schema and the app minor, take decision numbers, and touch the ledger and INDEX, `CHANGELOG.md`,
  STATE, the plan's rows, `docs/log/2026.md`, `shipped.md`, SCHEMA §3 and the sample table.
- **CH3 keeps to:** `engine.js`, `sheet.js`, `src/styles/shadows.css`, in `shadows-data.js` one key and three
  `gameTerms` rows, and tests. CH2b doesn't touch `gameTerms`. It does not
  touch `wizard.js`, `gm.js`, `app.js` or `shared.js`.
- **The second to merge:** renumbers its own decisions, takes the next schema version and app minor, regenerates the sample,
  re-runs the snapshot, and resolves `cyRow`, `migrate()` and `cyPartHtml` by keeping both changes.

---

## 1. Goal and Done when

A player with an NCI runs their chrome from Main, the way a Werewolf runs a power from SFR's card: switch systems on, watch
the round's draw fill their capacity, and let Turn Reset bill the round. Overdraw lands as Exhaustion on the TOL they
already track. Timing is the player's word: the sheet keeps the battery, and Undo fixes a mistaken click. Fresh parts
draw double until a logged session or a Downtime check integrates them. A part's bonus reaches their stats and Skills.
Help's Vocab explains the three new words.

**Done when:**
- Main has a **Chrome** card, after TOL, for anyone with a working NCI and at least one powered part that can run. It reads
  the round's draw over capacity and opens a popover (CHQ43, CHQ55).
- The popover switches each sustained part on and off, has **Use** for each per-use part, the draw bar with the ceiling
  marked and Overdraw hatched, the last three bills, and **Turn Reset**. There is no **I've acted** button (CHQ56).
- Switching a part on never moves current TOL (plan §5).
- Turn Reset bills every part that's on and every Use (CHQ56), and its Overdraw is Exhaustion through `gainExhaustion`, in
  the same one Undo as the rest of the Reset. A part on from last round switches off free until the round's first Use or
  switch-on.
- Each switch, Use and Turn Reset is one Undo step.
- A part integrating draws double. Logging a session takes 1 off every Integration count and switches everything off.
  **Calibrated in Downtime** on Loadout takes 1 more off a part.
- A custom part can give a stat bonus or a Skill check bonus. A powered part's counts only while it's on. Requirements,
  Focus caps and derived stats read the base stat.
- An Enforcer's Chrome popover names Hardwired.
- A hostile `trackers.chrome` or `grants` comes out of `migrate()` safe.
- Help's Vocab has **Overdraw**, **Integration** and **Energy Capacity** (the plan's chrome capacity), quoting 0470, with no `forms` (CHQ67).

## 2. Tier, versions, numbers

- **Tier:** Rule or shape.
- **Character schema:** **0.41 → N**, the next free schema version on `origin/main` (0.42 unless CH2b took it), with a
  `migrate()` step (§8).
- **App:** **minor**, the next after `main`'s (`npm run bump -- <it>`; 0.102.0 unless CH2b moved it), with `CHANGELOG.md`
  lines and `npm run changelog`. No switch (CHQ42 stands).
- **Game data:** **a bump** (0.68 → the next, 0.69 unless something else moved it) for the three `gameTerms` rows. This
  follows K2, which bumped game data for its Vocab rows (Decision 291, 0.56), and the quote fix after it (0.57). The
  `chromeReminder` key (§8) is text a player reads, and no computed value or choice moves (Decision 68). If the build finds
  it needs data that a character's numbers read, stop (§13).
- **Table, pack schema:** no change.
- **Decisions:** two, **N** and **N+1** (the next free numbers on `origin/main` when built), drafted in §3.
- **Flags:** none opened, none closed.

## 3. Decisions, drafted in full

```
N. **Running chrome: Main's Chrome card switches powered parts and Turn Reset bills their draw, with Overdraw landing as Exhaustion through the one TOL writer.**
     *2026-12-18 · Ken + Claude · Touches: trackers.chrome, Engine.chromeRun, chromeSwitch, chromeUse, chromeHistory, calibrateCyberware, chromeReminder, gameTerms, resolveReset, applyReset, logSession, gainExhaustion, Turn Reset, Undo, Main's Chrome card, cardsAfterLuck, Integration, Overdraw, Hardwired, schema N, CH3*
     - **Decided:** `trackers.chrome` stores `{ on, billed, uses }`; `chromeRun` is its one reader. Main's Chrome card switches a powered part on or off, free; a per-use part has **Use**. Turn Reset bills every part on and every use, at its Energy, doubled while integrating. A part on from last round switches off free until the round's first Use or switch-on; then anything on that round is billed. Timing is the player's word: a mistaken click is one Undo, and TOL stays editable by hand. Capacity is current TOL, never below 0; each point over is 1 Exhaustion through `gainExhaustion`. Logging a session switches everything off and takes 1 off each Integration count; **Calibrated in Downtime** takes 1 more. The last three bills are read from the Activity Log. Vocab gains three words, with no forms.
     - **Why:** 0470, CHQ17, CHQ23 as Ken amended it (CHQ56). Ken (CHQ43): reached on Main as SFR is. Turn Reset already ends the round (225, 266).
     - **Rejected:**
       - **I've acted**, or an "I didn't act" tick: a tick lets a carried part go unbilled (CHQ56).
       - A separate End round: two buttons would end one round (CHQ55).
       - TOL counting down as parts switch on: the older model (plan §5).
       - Storing the history: the Activity Log has it (CHQ25).
       - A Chrome section on Main: a new pattern beside SFR's card (CHQ43).
     - **Replaces:** nothing. Extends 225 and 266 (Turn Reset bills chrome), 214 (the card joins the count), 291 (three words) and 347 (Integration counts down).
     - **Revisit if:** CH4's Aux changes what capacity is, or W128 lets the sheet know an encounter.
     - **Built:** app (minor), schema N, PR (this one), log entry.

N+1. **A part's bonus is a grant: a stat bonus lifts the played stat as a form does, a Skill bonus joins the check, and a powered part's counts only while it's on.**
     *2026-12-18 · Ken + Claude · Touches: cyberware[].grants, chromeGrants, statTable, baseStatTable, traitRows, skillLine checkBonus, health, derived, requirements, Focus caps, statMod past 10, Loadout's part dialog, the stat cell, print Stats, Decision 98, Decision 195, Decision 248, CHQ10, CHQ22, CHQ60–CHQ62*
     - **Decided:** A custom part's `grants` holds up to six rows, `{ type: "stat", stat, plus }` or `{ type: "checkMod", skills, amount }`, each from 1 to 10. `chromeGrants` reads a working part's: a passive part's always, a powered part's while it's on, a single-use part's never. A stat bonus lifts `statTable` as a form does, so Skills, Health Levels, weapon damage, movement and healing read it, past 10 on Decision 98's curve. `baseStatTable`, derived stats (WILL, TOL, SAN), prices, requirements and Focus caps read the stored stat. A Skill bonus joins `traitRows` as a worn piece's does.
     - **Why:** The plan's §1: a part is data, one shape for catalog and custom (CHQ10). Ken (CHQ22): take the part out, and a requirement met shouldn't fall.
     - **Rejected:**
       - The bonus on the base stat: requirements and TOL would follow it, and a BOD part would raise its own capacity.
       - Weapon bonuses and kickers on a custom part: CH6's catalog can carry them (CHQ60).
       - A powered part's bonus while it's off.
     - **Replaces:** Decision 248 in part (LQ6 rejected typed modifiers on a custom row: a custom part now carries them, CHQ10; written-in gear still doesn't). Extends 195.
     - **Revisit if:** CH6's catalog needs another grant type.
     - **Built:** schema N with N, PR (this one), log entry.
```

Supersession marks the builder adds (`CLAUDE.md`, *Decisions*): on **248**, `→ **Superseded in part by Decision N+1**`
saying a custom chrome part carries typed grants while written-in gear still doesn't, and the same mark on its INDEX §3
line. Both INDEX lines go under the topic that holds 347 and 348.

**Searched** (`CLAUDE.md`, *Search before you propose*): Touches lines for `Turn Reset`, `applyReset`, `logSession`,
`statTable`, `traitRows`, `wornGrants`, `trackers.running`, `cardsAfterLuck`, `aloneLast`, `TOL`, `Exhaustion`. Hits: 100,
195, 214, 225, 248, 266, 268, 282, 290, 340, 346, 347, 348. 225's Rejected list has "an Active toggle per sustained power"
(costs were text then); 266 built it for powers once costs were numbers, and chrome's Energy is a number. 248's LQ6 is the
one rejection reopened, on CHQ10, which is new since 248. 282 ("Main is the only home of a toggle") is kept: the switches
live on Main.

## 4. Questions for Ken

Each has a default. Unanswered means Default. **Ken answered on 2026-12-18** (PR #486's thread): CHQ55 and CHQ57–CHQ66
Default; CHQ56 and CHQ67 changed, and their rows now carry his answers.

| # | Question | Default |
|---|---|---|
| CHQ55 | The plan's §3 says **End round**. Turn Reset already ends the round (Decisions 225, 266): damage ticks, heals, SFR's round, running powers. Bill chrome there, or add a separate End round? | **Turn Reset.** The Chrome popover's button is **Turn Reset**, opening the same panel, as SFR's popover does, and the panel gains chrome's bill. Two buttons that both mean "the round's over" would let a player end it twice, and a Custom with SFR and chrome would. The plan's "End round" wording is amended when this is built |
| CHQ56 | A round ends with systems still on from last round and nothing marked (no switch on, no Use, no **I've acted**). Bill them? | **Ken's answer** (replacing the drafted "Yes, unless the player ticks *I didn't act this round*"): **Turn Reset bills every part that's on and every Use**, doubled while integrating, with no tick. Parts carried into a new round switch off free until the round's first Use, a switch-on, or the next Turn Reset (CHQ23 without **I've acted**). There's no **I've acted** button: timing is the player's word. A mistaken click is fixed by Undo (each switch, Use and Turn Reset is one step), and TOL stays editable by hand. The plan's CHQ23 is amended to match |
| CHQ57 | Capacity when current TOL is below zero | **0.** Every point of draw is Overdraw. CH4 adds the BOD check and Aux on top |
| CHQ58 | Chrome on the strip and the pinned vitals drawer? | **No: Main only**, as SFR's card is (Decision 225). The strip keeps TOL's pill, which Overdraw moves |
| CHQ59 | A per-use part integrating: double per use? | **Yes.** 0470:220 doubles "every newly installed powered system". Most per-use weapons are Mods, which never integrate (CHQ46) |
| CHQ60 | What a custom part can give | **A stat bonus or a Skill check bonus**, each +1 to +10, typed on its dialog. No weapon bonus, kicker or Pain row: CH6's catalog can carry those as data |
| CHQ61 | Where a chrome stat bonus counts | **Where a Werewolf form's does** (Decision 195): Skills, Health Levels, weapon damage, movement, healing. Not WILL, TOL, SAN, prices, requirements or Focus caps (CHQ22). So a BOD part doesn't raise chrome's own capacity |
| CHQ62 | A single-use part's bonus | **None.** Its use is its effect, and nothing tracks it spent until CH4 fries one |
| CHQ63 | Logging a session | **Switches every system off and clears the round**, as it stops running powers (Decision 266), and takes 1 off every Integration count, the NCI's included |
| CHQ64 | The Downtime Cybernetics check that takes a session off (0470:226) | **A button on each integrating part's row on Loadout, "Calibrated in Downtime"**, the NCI's card included. It takes 1 off that part, one Undo. The sheet doesn't roll (Decision 11), and the button doesn't say the Difficulty |
| CHQ65 | The last three bills (CHQ25) | **Newest first, with no round numbers** ("Drew 7 of 5: 2 Exhaustion"), read from the last three Turn Resets in the Activity Log that billed chrome. The sheet doesn't count rounds, so it can't say "Round 3". An Undo takes its line away |
| CHQ66 | Hardwired (CHQ32) | **A line on the Chrome popover**, from a data key on the Enforcer: "Hardwired: once on each of your turns, add a 1d4 kicker die to a check a system is doing active work in." No roll added |
| CHQ67 | Help for chrome (Overdraw, Integration, capacity) | **Ken's answer** (replacing the drafted "none in CH3, and a wish"): **Help is part of the plan.** Each chrome session ships Vocab rows for the words it adds: `gameTerms` rows with **no `forms`** (the K2 guard refuses forms only) and their text quoted from the CRB (Decision 291). CH3 adds **Overdraw**, **Integration** (with Calibrated in Downtime) and **Chrome capacity**, from 0470 (§8). CH4 adds Aux and System Failure the same way. No wish |

## 5. The assumption sweep

Found by grepping `tolLeft(`, `gainExhaustion`, `statTable(`, `baseStatTable`, `traitRows(`, `wornGrants(`, `logSession(`,
`resolveReset(`, `applyReset(`, `hasEffect`, `cardsAfterLuck`, `aloneLast`, `sheetStripHtml(`, `data-popreset`,
`vitalPopover`, `integrating`, `cyRow`, `trackers.running`, `"0.41"`, `sample-table`, `frame-fixture`, and (for the Help
rows) `gameTerms` in `src/` and `tests/`.

| What | Today (where) | After |
|---|---|---|
| `Engine.tolLeft` | The `tol: true` tracker (`engine.js:5069`) | **Unchanged.** Read once more, by `chromeRun` and the bill, for capacity |
| `gainExhaustion` | Called by a cast and a Cosmic Intervention (`engine.js:5101`, `7691`) | Also by `applyReset`, for Overdraw. Still the only writer with `restHours` |
| Main's TOL card (**twin**) | `tolLeft` (`sheet.js:597–600`) | **Unchanged in code.** Moves when Turn Reset bills Overdraw |
| The strip's TOL pill (**twin**) | `tolLeft` (`sheet.js:367–368`); the pinned drawer draws the same strip (`app.js:153`) | **Unchanged in code.** Moves with Overdraw |
| The TOL popover (**twin**) | `tolLeft` (`sheet.js:1934–1942`) | **Unchanged in code.** Moves with Overdraw |
| Trackers' Tolerance block (**twin**) | `tolLeft` and its panel (`sheet.js:2055`) | **Unchanged in code.** Moves with Overdraw |
| Main's card count | `cardsAfterLuck` = TOL + SFR + Çredits + CRANK + pools (`sheet.js:598`), `aloneLast` (`612`) | **+1 when the Chrome card shows.** The card goes after TOL, before SFR |
| `vitalPopover` | Keys hp, pain, cond, san, luck, sfr, tol, cred, crank, `pool:` (`sheet.js:1902–1960`) | Gains `chrome` (§9). `null` when the card wouldn't show, so the popover closes |
| The strip | HP, Pain, Cond, SAN, LUCK, TOL, SFR (`sheet.js:357–371`) | **Unchanged** (CHQ58) |
| `resolveReset` | Ticks, heals, SFR's round, running powers (`engine.js:3493–3543`) | Also `chrome`: the bill (§8). `hasEffect` is also true when the bill has anything to bill or clear |
| `applyReset` | Writes damage, clears SFR's round, charges running powers, Conditions (`engine.js:3546–3567`) | Then bills chrome: `gainExhaustion(over)` when over > 0, and clears the round. Same commit, one Undo |
| The Turn Reset panel | `resetPanelHtml` (`sheet.js:1544–1577`) | Gains chrome's line (§9). No tick, no new input (CHQ56) |
| The Turn Reset handler and label | `sheet.js:5401–5410`, label `Turn Reset: <bits>` | The label gains the engine's chrome clause, which `chromeHistory` reads back. `actInput` is unchanged |
| `data-popreset` | SFR's popover (`sheet.js:1931`, bound `5264`) | Also the Chrome popover's **Turn Reset**, same binding |
| `logSession` | Clears `trackers.running`, logs, LUCK (`engine.js:4307`) | Also clears `trackers.chrome` and takes 1 off each `integrating` > 0. Returns `integrated` and `chromeOff` |
| Log a session's label | `sheet.js:5622–5623`, names stopped powers | Also names parts switched off and parts now integrated |
| `cyRow` / `cyNormList` | No `grants` (`engine.js:5384–5418`) | Keeps a custom row's `grants` (§8) |
| `installCyberware` / `editCyberware` | No `grants` | Take `grants`, refuse bad ones with words (§8) |
| `Engine.cyberware` | Rows without grants (`engine.js:5446`) | Each row carries `grants` and `grantText` (§8) |
| Loadout's part row | `cyPartHtml` (`sheet.js:3222–3238`): Integrating line | Gains the grant line and **Calibrated in Downtime** (§9) |
| The part dialog | Category, location, Energy, draws, slots, SAN, shop, notes | Gains *What it gives* (§9) |
| `statTable` | Base + form lift (`engine.js:768`) | Base + form lift + chrome lift. Each row gains `chrome` (n) beside `form` |
| `statTable` readers | Health Levels (`984`), Skills (`1455`), `1754`, checks (`1806`), damage (`2148`), `2776`, healing (`3366`, `3393`), `5960`; UI stat cells (`sheet.js:304–309`), vitals (`406`), check stat (`1337`), print Stats (`3697`) | **Unchanged in code.** Each reads the lift while a powered part is on, as it reads a form's. Print prints what's on at print time, as for a form |
| The stat cell | "+2 form" (`sheet.js:308–309`) | Also "+2 chrome", and `shifted` when either lifts |
| `baseStatTable`, `derived` | Stored stats (`engine.js:757`, `930`) | **Unchanged.** A chrome bonus never reaches TOL, WILL, SAN, prices, requirements or caps |
| `traitRows` | `grantSources`, `wornGrants`, waiting (`engine.js:1343–1348`) | Also `chromeGrants`. Its readers (`skillLine` `1412`, `1492`, `1503`, `2311`) are unchanged in code |
| `wornGrants` | Armor and gear in use (`engine.js:1294`) | **Unchanged.** Chrome has its own list. `applyBonusesFor` (`2252`) and spell mods (`4717`) read `wornGrants` and get nothing from chrome (CHQ60) |
| `newCharacter` | No `trackers.chrome` | `trackers.chrome: { on:[], billed:[], uses:{} }` |
| `gameTerms` (`shadows-data.js:1250`) | No chrome words | Three rows, no `forms` (§8). Read by `termRows`, `Engine.word`/`words` and Help's Vocab, **unchanged in code** |
| Guards on `gameTerms` | E8 3 (`rules.test.mjs:3603`): each quoted sentence is the book's, word for word. K2's forms list (`smoke-sheet-help-panel.test.mjs:419`). Vocab's row count (`engine.test.mjs:13866–13872`), computed from the data | **Unchanged.** E8 3 checks the new quotes; the forms list holds because the rows carry none; the count follows the data |
| `migrate()` | Passes it through (probe) | Its gate (§8). Schema N stamped |
| SCHEMA §3 | `cyberware` rows; `trackers` without `chrome` | Gains `trackers.chrome` and `cyberware[].grants` |
| GM mode | A seat draws the sheet's renderers, inert (Decision 256); the encounter Reset is NPC-only | **Unchanged.** A seat's Chrome card opens a popover whose buttons write nothing, as SFR's does |
| Sample table | Five characters at `0.41` | Regenerated: `trackers.chrome`, the schema stamp and the game data stamp, nothing else. **Expected break** |
| The frame fixture | Main frames recorded | **No change** (the seed has no NCI) |

**Which guards read a value this changes?** The TOL writer guard (`engine.test.mjs`, "CH1: a cast and a Cosmic
Intervention gain Exhaustion through the one writer", tightened in CH2a): `applyReset` must call `gainExhaustion`, never
`adjustPanelTracker` on the TOL panel. The data-key guard (Decision 135): `chromeReminder` must be read, and it is, by
`chromeRun`. The architecture guard on archetype ids in code: Hardwired is found by the data key, never `enforcer`. E8 3
and K2's forms list read the new `gameTerms` rows (above).
`hostile.test.mjs`'s junk files gain two cases. `docs.test.mjs` pins SCHEMA §3's shape.
**Where does each new line render?** Main's Chrome card and popover; the Turn Reset panel; Loadout's part row and dialog;
the stat cell; Help's Vocab (the three words); and, through the twins, every TOL reading after a bill.
**Where it doesn't:** the strip, print (beyond the stat values print already reads), the wizard, GM mode's own panels.
**What text points at what this changes?** The plan's §3 and §5 say "End round" (amended per CHQ55 at close-out). `resolveReset`'s
comment, `logSession`'s comment, `statTable`'s comment ("plus whatever the form adds") and `traitRows`' comment (its sources)
each gain chrome. The chrome block's header comment (`engine.js:5340–5345`, "Running chrome … isn't here: this is the install
half") is rewritten.

## 6. Read first

- `CLAUDE.md`: constraints 7, 8, 10, *Versions* (character row), *Change tiers*, *Decisions*.
- `docs/SCHEMA.md` §3 (the character shape) and §4: Decisions **11**, **68**, **98**, **100**, **135**, **195**, **214**,
  **225**, **248**, **256**, **266**, **282**, **346**, **347**, **348**.
- `private/crb/0470_Cybernetics.md`: *Running chrome* (the five steps, about line 136), *Overdraw*, *Integration* (216–226).
  `private/crb/0412_Professional.md:154` (Hardwired).
- `src/engine/engine.js`: the chrome block (`5340–5630`), `tolLeft`, `gainExhaustion`, `resolveReset`, `applyReset`,
  `runningPowers` and `startPower` (the pattern), `logSession`, `statTable`, `formState`, `traitRows`, `wornGrants`,
  `recordAction`, `migrate()`'s chrome step (`7093`).
- `src/ui/sheet.js`: `renderShMain`'s card grid (`562–615`), `vitalPopover`'s `sfr` and `tol` keys, the popover binder
  (`5250–5272`), `resetPanelHtml` and its apply handler, `cyPartHtml` and the part dialog, the stat cell (`304–309`).

## 7. Out of scope

- **No failure.** No BOD check past zero, no Aux, no System Failure, no EMS, no **Hit by an EM pulse**, no Standby or DeSynced
  timers: CH4. Capacity floors at 0 and that's all (CHQ57). `trackers.chrome` gets none of the plan's `aux`, `auxTH`,
  `emsSpent` or `timers`: CH4 adds them with its own step.
- **No NCI at half strength in play.** CH2a shows it halved; CH4 uses the halved numbers.
- **No SAN.** CH2b's.
- **No attacks.** CH2a's rows have none; a cyber weapon's attack line joins Main's attacks with CH6's catalog (CHQ24's
  attack half). CH3's per-use part has **Use**, which bills it, and nothing else.
- **No Maintenance or Rejection** (CH5). **Calibrated in Downtime** is Integration's check only.
- **No catalog** (CH6). A catalog row (`id`, no `custom`) reads as missing and gives nothing.
- **No Help words beyond CH3's three** (CHQ67): Aux and System Failure are CH4's rows. No `forms` on any row, and no
  sentence on the sheet changes. No strip pill (CHQ58).
- **No I've acted, no "I didn't act" tick** (CHQ56).
- **No change to** `wizard.js`, `gm.js`, `app.js`, `shared.js`, the Cyborg (Decision 277), print's pages, or the blank sheet.

## 8. The shapes

**On the character.**
```
trackers.chrome = {
  on:     [rid],        // sustained parts switched on, in the order switched
  billed: [rid],        // parts billed this round however they end it: on at some point since the round's first Use or switch-on
  uses:   { rid: n }    // per-use parts' uses this round, n 1..99
}
cyberware[i].grants = [  // a custom part's, up to 6; absent or [] for none
  { type: "stat",     stat: "<a D.stats id>", plus: 1..10 },
  { type: "checkMod", skills: ["<a D.skills id>", ...up to 3], amount: 1..10 }
]
```
**The free window, derived, never stored.** The round's free window (carried parts switch off at no cost, CHQ56) is
**open** while `billed` and `uses` are both empty, and closes at the round's first switch-on or Use, each of which puts
every `on` rid into `billed`. Turn Reset opens it again. So there is no `acted` flag: the window is read from what's
stored, and an Undo of the switch-on that closed it opens it again by restoring the stored lists. Invariant the writers
keep: **when `billed` or `uses` is non-empty, every `on` rid is in `billed`.**

**In the data.** One key, on the Enforcer specialization option (`shadows-data.js`, the `enforcer` option):
`"chromeReminder": { "name": "Hardwired", "text": "Once on each of your turns, add a 1d4 kicker die to a check a system is doing active work in." }`.
Read by `chromeRun` from the chosen specialization options and the archetype, never by an id. *(Voice pass: the text
shortens 0412:154; Ken may want the book's sentence whole.)*

Three `gameTerms` rows (CHQ67), in the shape of `kicker-die`'s but with **no `forms`**: `id`, `title`, `bookSource`,
`description`. Each `description` is whole sentences quoted from `private/crb/0470_Cybernetics.md`, word for word
(E8 3 checks each sentence against the file, `*` stripped):
- `{ "id": "overdraw", "title": "Overdraw", "bookSource": "0470 Cybernetics, Overdraw", … }`: from *Overdraw* (0470:155),
  the paragraph from "You may deliberately activate systems…" to "…stops further Exhaustion immediately."
- `{ "id": "integration", "title": "Integration", "bookSource": "0470 Cybernetics, Integration", … }`: the glossary line
  (0470:43, "The break-in period…") and the Downtime sentence (0470:226, "Spending Downtime calibrating…"), which is what
  **Calibrated in Downtime** records.
- `{ "id": "energy-capacity", "title": "Energy Capacity", "bookSource": "0470 Cybernetics, Energy", … }`: *Energy*'s
  "Active systems draw their listed Energy cost, and your safe Energy capacity is TOL." (0470:83) and *Tolerance (TOL)*'s
  "When you operate inside your Energy ceiling, TOL does not deplete." (0470:73). The title is the book's word for what
  the plan calls chrome capacity, the number under the Chrome card's draw.

No row names a context, and none is read by code beyond `termRows`, so nothing on the sheet but Vocab changes. The data-key
guard (Decision 135) passes on the shape `kicker-die` already uses.

**`migrate()`, the step for schema N.**
- `trackers.chrome` not a plain object → the empty shape.
- `on` and `billed`: arrays; keep strings that match `CY-[A-Za-z0-9]{8}` **and** name a row in the migrated `cyberware`
  that is a custom part with `energy > 0`, not single-use, and `draws: "sustained"`; drop duplicates. (A per-use part is
  billed through `uses`, never `on` or `billed`.) Anything else is dropped.
- `uses`: a plain object; keep keys naming a row with `draws: "use"`, values whole numbers 1–99 (clamped); drop the rest.
  A key of `__proto__` is dropped.
- Any other key (an older draft's `acted`, junk) is dropped: the shape is exactly `{ on, billed, uses }`.
- Then the invariant: if `billed` or `uses` is non-empty, `billed` gains every `on` rid not in it.
- `cyberware[i].grants` (in `cyRow`, so the writers and readers share it): not an array → absent. Keep at most 6 rows
  that are plain objects with a known `type`; a `stat` row needs a `D.stats` id and a whole `plus` 1–10 (clamped); a
  `checkMod` row keeps up to 3 `D.skills` ids and needs at least one, with a whole `amount` 1–10 (clamped). A row that
  fails is dropped, never the part. Catalog rows keep no `grants`.

**Unknown ids** (Carried over (4)). A rid in `trackers.chrome` that names no row, or a row that can't run, is dropped by
`migrate()` and ignored by every reader. A `grants` stat or Skill id the rules don't hold is dropped by `cyRow`. A
`chromeReminder` that isn't `{ name, text }` with two non-empty strings is ignored. An audit label `chromeHistory` can't
parse is skipped.

**Engine.** All total: they return, never throw, on any character `migrate()` can produce, and on `null`.

`chromeRun(ch)` → the one reader.
```
{ show,        // a working NCI (nci(ch) not off) and at least one powered part that isn't `dead` or missing
  capacity,    // max(0, tolLeft(ch).left); 0 when there's no tolLeft
  draw,        // what the round would bill now (below)
  over,        // max(0, draw − capacity)
  freeOff,     // the free window is open: billed and uses both empty
  locked,      // ch.creation.locked === true
  parts: [{ rid, name, draws: "sustained"|"use", energy, cost, integrating, on, billed, uses, carried }],
  history,     // chromeHistory(ch)
  reminders: [{ name, text }] }
```
`cost` is `energy × 2` while `integrating > 0`, else `energy`: a round's for a sustained part, a use's for a per-use part.
`draw` = Σ `cost` over `billed ∪ on` + Σ `cost × uses` over per-use parts: one formula, no idle case. While the window
is open `billed` is empty, so it's what's on; once closed, `billed` holds everything on. `carried` is `on && freeOff`.
`parts` lists only powered parts that can run, in `cyberware` order. Bad input → `{ show:false, capacity:0, draw:0,
over:0, freeOff:true, locked:false, parts:[], history:[], reminders:[] }`.

`chromeSwitch(ch, rid, on)` → `{ ok:true, name, draw, capacity }` | `{ ok:false, why }`. Refusals, in order:
"Chrome runs once the character is locked."; "That part isn't installed."; "That part is used, not switched on." (a per-use
part); the row's own `dead` reason ("Needs an NCI to run.") or the body's `chromeAllowed` why; "<name> is already on." /
"<name> is already off.". **On:** appends to `on` and adds every `on` rid to `billed` (closing the window). **Off:**
removes it from `on`; `billed` keeps it, so a part switched off after the window closed is still billed, and one switched
off while it was open costs nothing. Never touches TOL.

`chromeUse(ch, rid)` → `{ ok:true, name, cost, uses }` | `{ ok:false, why }`: locked, installed, runnable as above,
"That part switches on; it isn't used." for a sustained part, and "That's 99 uses this round." at the cap. Adds 1 to
`uses[rid]` and adds every `on` rid to `billed` (closing the window).

There is no `chromeActed` (CHQ56): nothing marks the round but a switch-on or a Use.

`chromeBill(ch)` → the bill, read by `resolveReset` (not exported separately unless the build needs it):
`{ draw, capacity, over, parts:[{ rid, name, cost, uses }], clears }`, with `draw` as `chromeRun`'s. `clears` is true
when there's anything in `billed` or `uses` to reset (`on` alone carries into the next round and isn't cleared).

`resolveReset(ch, input)`: its result gains `chrome: chromeBill(ch)`; `input` gains nothing. `hasEffect` also when
`chrome.draw > 0 || chrome.clears`.

`applyReset(ch, input, choices)`: after everything it does now, `if (bill.over > 0) gainExhaustion(ch, bill.over)`, then
`trackers.chrome = { on: <the runnable on rids>, billed: [], uses: {} }`. Parts stay on into the next round, carried,
with the window open. Its result gains `chrome: { draw, capacity, over, exhaustion: { before, after } | null }`.

**Undo** (CHQ56). Each of `chromeSwitch`, `chromeUse` and Apply Reset is one `commit`, so one Undo step, restoring
`trackers.chrome` (and, for a Reset, TOL) as it was. A mistaken switch-on that closed the window is undone with it, and the
carried parts switch off free again. TOL stays hand-editable on Trackers as today; nothing here locks it.

`chromeBillText(bill)` → the label clause, exactly: `chrome drew ${draw} of ${capacity}` plus `, ${over} Exhaustion` when
over > 0. `""` when draw is 0. The Turn Reset handler appends it to the label's bits.

`chromeHistory(ch)` → up to three `{ draw, capacity, exhaustion }`, newest first: the last `ch.audit` entries whose `kind`
is `"damage"` and whose `label` matches `/chrome drew (\d+) of (\d+)(?:, (\d+) Exhaustion)?/`. Numbers only; the label's
other text is never shown.

`calibrateCyberware(ch, rid)` → `{ ok:true, name, integrating }` | `{ ok:false, why }`: "That part isn't installed.";
"<name> is already integrated." (including every Mod and Feature, which are 0). Takes 1 off `integrating`. The NCI row
counts.

`logSession(ch, s)`: also takes 1 off each `integrating > 0` and resets `trackers.chrome` to the empty shape. Returns, beside
`trained` and `stopped`: `chromeOff: [rid]` (what was on) and `integrated: [rid]` (rows that reached 0). It bills nothing:
Turn Reset is the only thing that bills.

`chromeGrants(ch)` → `[{ def:{ name, grants }, rank:1, from:"cyberware", rid }]` for each custom row with grants that is
not missing, not `dead`, allowed by `chromeAllowed`, not single-use, and either not powered or in `on`. Read by `traitRows`
(its `checkMod` rows) and by `statTable` (its `stat` rows: summed per stat, added after the form's lift, the row gaining
`chrome: n`).

`Engine.cyberware(ch)`'s rows gain `grants` and `grantText`: "+2 BOD", "+2 to Awareness checks", with " while on" for a
powered part. A Skill's name comes from the data; a missing id was dropped already.

## 9. The UI

**Main's Chrome card** (`sheet.js`, `renderShMain`). A `cond()` card, key `chrome`, after TOL's and before SFR's, when
`chromeRun(ch).show`. Name **Chrome**; big `${draw}<small>/${capacity}</small>`; meta `Draw`, or `${over} over` (with
`danger`) when over; the segment row is the bar (below). `cardsAfterLuck` gains 1 for it. The card's icon reuses an
existing one; the colorize pass may ask for a new one in the icons file.

**The bar.** One pip per point of capacity, filled by the round's draw; past capacity, hatched pips for each point over,
after a ceiling marker. Over 30 pips it draws as a continuous fill with the same marker. Colours from the colorize pass
(below); the hatch is a pattern, not colour alone. The card's bar is small; the popover's is full width.

**The popover** (`vitalPopover(ch, "chrome")`), in this order:
1. The readout: **Draw 7 / 5**, `bad` when over, sub `2 Exhaustion at Turn Reset` when over. Never "TOL n".
2. The bar.
3. The parts, in SFR's `pop-runs` list. A sustained part: `Reflex Booster · 3 a round` (with `· 6 while integrating` in its
   place when integrating), and **Switch on** or **Switch off**; when `carried`, a sub line `On from last round. Switching
   it off now costs nothing.` A per-use part: `Laz Cannon · 2 a use`, `· used twice` when it has been, and **Use**. On an
   unlocked sheet the buttons are disabled with "Chrome runs once the character is locked." as their title. Nothing asks
   whether the player has acted, and no line says they have (CHQ56): the carried sub line just goes once the window closes.
4. Each reminder: `<b>Hardwired</b> · <text>`.
5. **Last rounds**, when there's history: one line each, `Drew 7 of 5: 2 Exhaustion` or `Drew 3 of 5`.
6. **Turn Reset** (`data-popreset`) when `chromeBill(…).draw > 0 || clears`, and **Cybernetics on Loadout**
   (`data-popgo="loadout"`).

**The Turn Reset panel** (`resetPanelHtml`). When the bill has anything: one result line, `Chrome drew 7 of 5: 2 Exhaustion.
TOL 5 → 3.` (or `Chrome drew 3 of 5.`), the TOL numbers from `tolLeft` before and after. No tick and no new input
(CHQ56).

**Loadout** (`cyPartHtml`, the part dialog). A part's row shows its `grantText` lines. An integrating row (the NCI's card
too) gains **Calibrated in Downtime** (`data-cy-cal`), aria-label `Calibrated <name> in Downtime: one session less`. The
part dialog gains **What it gives**: **Add a bonus** adds a line of [a stat | a Skill's checks] [which] [+n] [Remove]; up
to six; the engine's refusal shows in the dialog's error line as for the dialog's other fields.

**The stat cell** shows `+2 chrome` under the value as it shows `+2 form`, and both when both lift.

**Where things land, and focus.**

| Action | Commit (kind, label) | Focus after |
|---|---|---|
| Open the Chrome card | none | Into the popover, as every vital's |
| Switch on / off | `chrome`, `<name> on` / `<name> off` | The same part's button (now the other word) |
| Use | `chrome`, `<name> used` | The same **Use** |
| Turn Reset (popover) | none; opens Trackers' panel | The panel's heading, as SFR's does |
| Apply Reset | `damage`, `Turn Reset: …, chrome drew 7 of 5, 2 Exhaustion` | As today |
| Calibrated in Downtime | `cyberware`, `<name> calibrated` | The same button, or the row's **Edit** when the count reaches 0 |
| Log a session | `session`, gains `<names> switched off` and `<names> integrated` | As today |

Every one is one Undo, which is how a mistaken click is put right (CHQ56). A GM seat's popover draws, and binds no writer
(Decision 256).

**Help's Vocab** lists the three new words with the rest, A–Z, from the data (Decision 291). No new UI.

**The colorize pass** (CHQ16). Once the card and popover work, run the `/impeccable` skill's colorize on the bar: the
filled pips, the empty ones, the ceiling marker, the hatch, and the card's `danger`. Tokens go in `src/styles/shadows.css`
beside the vitals' tokens, for both themes. Contrast: each pip state at least 3:1 against the card, checked in both themes.
Print is untouched.

**Copy, all marked for a voice pass:** the card's `Draw` and `n over`; the popover's readout sub, the carried line,
`Last rounds`, `Drew n of n: n Exhaustion`; the part lines (`3 a round`, `6 while integrating`, `2 a use`,
`used twice`); every refusal in §8; the Turn Reset line; the title **Energy Capacity**; **Calibrated in Downtime** and its aria-label; **What it
gives** and **Add a bonus**; the grant words; `+2 chrome`; the Hardwired text; the Log a session label's additions.

## 10. Worked examples, as named tests

The character for 1–8: a locked Professional, INT 7, BOD 8, COOL 7 (TOL 5), with a Class II NCI and three custom parts:
**Reflex Booster** (Implant, torso, Energy 3, sustained, `integrating` set to 0 after install), **Optic Suite** (Implant, head,
Energy 2, sustained, left at `integrating` 1, so it costs 4), and **Laz Cannon** (Mod in an arm Frame, Energy 2, per use; a
Mod never integrates, so it costs 2). Checked against §8 field by field: costs 3, 4 and 2; capacity 5.

In `tests/engine.test.mjs`:
1. **"CH3: switching a system on leaves current TOL unchanged"**: switch on Reflex Booster. `tolLeft.left` is 5;
   `chromeRun`: draw 3, capacity 5, over 0, `freeOff` false, Booster `billed`.
2. **"CH3: Overdraw at Turn Reset is Exhaustion, through gainExhaustion"**: switch on Booster and Optic Suite. Draw 7, over 2.
   `applyReset` → `tolLeft.left` 3; `trackers.chrome` is `{ on:[booster, optic], billed:[], uses:{} }`, `freeOff` true.
3. **"CH3: on from last round and switched off before anything else costs nothing"**: from 2's end (TOL 3, both carried,
   window open), switch Optic Suite off. Booster stays on. Draw 3 (Booster), capacity 3, over 0. `applyReset` → TOL stays 3.
4. **"CH3: switched off after the round's first Use costs its draw"**: from 2's end, use Laz Cannon once (the window closes:
   `billed` is `[booster, optic]`), then switch Optic Suite off. Draw 3 + 4 + 2 = 9, capacity 3, over 6. `applyReset` →
   `tolLeft.left` −3.
5. **"CH3: a per-use part used twice costs twice"**: fresh, Booster off, Laz Cannon used twice. Draw 4 (2 × 2), `freeOff`
   false. With Booster switched on as well: draw 7, over 2.
6. **"CH3: a round with nothing pressed bills what's on, and Undo takes back a mistaken switch-on"**: from 2's end (Booster
   and Optic carried), `resolveReset(ch, {})`: draw 7, capacity 3, over 4, `hasEffect` true; there's no input that makes it
   less. Then, through `commit`'s `recordAction` as the sheet does: switch Optic Suite off (draw 3, `freeOff` true), switch
   it on again by mistake (draw 7, `freeOff` false, `billed` `[booster, optic]`), Undo → Optic Suite off, `billed` `[]`,
   `freeOff` true, draw 3.
7. **"CH3: capacity is never below zero"**: TOL at −1, Booster switched on: capacity 0, over 3; `applyReset` → −4.
8. **"CH3: a logged session switches everything off and counts Integration down"**: Booster on, `logSession` → `trackers.chrome`
   empty; Optic Suite `integrating` 0 and the NCI's 1 (from 2); `integrated` holds Optic Suite's rid; `chromeOff` holds
   Booster's.
9. **"CH3: Calibrated in Downtime takes a session off, and never off a Mod"**: an NCI at 2 → 1 → 0, then "Class II NCI is
   already integrated." (or the class's name); the Laz Cannon refuses at once.
10. **"CH3: a powered part's bonus counts only while it's on; a passive part's always"**: Optic Suite with `checkMod`
    Awareness +2, **Muscle Lace** (Implant, Energy 0) with `stat` BOD +2. Awareness's check is +2 higher only while Optic
    Suite is on. `statTable.BOD.value` is base + 2 always, `chrome` 2; `baseStatTable.BOD` and `derived(ch).TOL` don't move.
11. **"CH3: a chrome stat bonus goes past 10 on the curve, and a requirement reads the base"**: REF 9 with a +3 REF part:
    `statTable.REF` is 12, mod 5 (Decision 98). A requirement of REF 10 is not met.
12. **"CH3: the last three bills come from the Activity Log, and Undo takes one away"**: four bills through `commit`'s
    `recordAction` with the handler's label; `chromeHistory` returns the last three, newest first; undo the last → its
    line is gone and the fourth-newest returns.
13. **"CH3: Hardwired is named for a character whose specialization carries it"**: an Enforcer's `chromeRun.reminders` is
    `[{ name:"Hardwired", … }]`; a plain Professional's is `[]`.

In `tests/hostile.test.mjs`:
14. **"CH3: a hostile trackers.chrome comes out safe"**: `{ on:["CY-XXXXXXXX", 5, booster, booster, laz], billed:"x",
    uses:{ __proto__:1, laz:500, booster:2 }, acted:"yes" }` → exactly `{ on:[booster], billed:[booster], uses:{ laz:99 } }`:
    a per-use rid and a stranger dropped from `on`, `billed`'s junk dropped and then filled by the invariant (`uses` isn't
    empty), and `acted` gone. A character with no NCI and the same junk reads `chromeRun.show` false and throws nothing.
15. **"CH3: hostile grants come out safe"**: grants `[{type:"stat",stat:"XYZ",plus:2}, {type:"stat",stat:"BOD",plus:40},
    {type:"checkMod",skills:["nope"],amount:2}, "x", {type:"kicker"}]` followed by seven valid `checkMod` rows (Awareness
    +1 … +7) → `[{ type:"stat", stat:"BOD", plus:10 }]` and the first five valid rows: six in all, the part itself kept.
    The same rows on an Arcanist's mechanical part are kept too; the Arcanist keeps its own TOL panel and gets no Chrome
    card (it has no NCI).

In `tests/smoke-sheet-play-loadout.test.mjs` (or a new `smoke-sheet-chrome.test.mjs` if timings want it):
16. **"CH3: Main's Chrome card opens the popover, and Switch on moves the draw, not TOL"**: the card is after TOL;
    **Switch on** → the readout reads `Draw 3 / 5`, the TOL card still `5/5`, and no **I've acted** anywhere; Undo restores
    (the part off, the draw 0).
17. **"CH3: the popover's Turn Reset opens the same panel, which bills chrome"**: with draw 7, Apply Reset → the TOL card
    reads 3, the strip's pill 3, Trackers' Tolerance 3: all four twins.
18. **"CH3: the card counts toward Main's row"**: a character with TOL, Chrome and Çredits only: Çredits is `alone`
    (three after Luck), and without Chrome it isn't.
19. **"CH3: Calibrated in Downtime and What it gives on Loadout"**: the button takes the line from `1 session left` to
    gone; a bonus typed in the dialog shows as `+2 to Awareness checks while on`.

In `tests/rules.test.mjs`:
20. **"CH3: Overdraw, Integration and Energy Capacity are Vocab words, with no forms"**: `D.gameTerms` has `overdraw`,
    `integration` and `energy-capacity`, each with a `bookSource` in 0470 and no `forms`; `Engine.words(null)` lists all
    three by title. (E8 3 already checks each quoted sentence against the CRB, and K2's forms list fails if a row gains forms.)

## 11. Tests beyond the examples

- **Totality:** every new reader and writer on `null`, `{}`, a character with no `trackers`, and each of `migrate()`'s junk
  files, returns its empty shape or a refusal.
- **The TOL writer guard,** mutation-tested: make `applyReset` write Overdraw with `adjustPanelTracker(ch, t.panelId, over)`
  → the guard fails. Restore by copying the saved file back.
- **The billing walk,** mutation-tested (each restored by copying the saved file back): drop the "add every `on` rid to
  `billed`" from `chromeUse` → example 4 fails (draw 5, not 9); make Switch off also drop from `billed` → example 4 fails;
  bill only `on`, ignoring `billed` → example 4 fails; bill only `billed`, ignoring `on` → examples 2 and 6 fail (draw 0).
- **No round marker survives:** `trackers.chrome` after any writer has exactly the keys `on`, `billed`, `uses`; a grep of
  the diff finds no `acted`, `chromeActed`, `chromeIdle` or `idleOffered`.
- **No TOL on a switch:** a test switches every part on and off in turn and asserts `tolLeft` is the same object each time.
- **"Nothing else moves":** the snapshot over `tests/character-fixtures.mjs` and the sample table, taken on `main` in a
  scratch worktree with its own `npm ci`: `statTable`, `baseStatTable`, `derived`, `health`, every `skillLine`, `tolLeft`,
  `resolveReset({})` and `archPanels`, `main` against the branch: identical for every character (none has grants or
  anything on). Then the same with a Class II NCI and a passive part with no grants added: identical except the new readers.
- **Voice:** `voice.test.mjs` passes on every new string (no build state, no flag ids).
- **Architecture:** no `enforcer` or other archetype id in the new code (`engine.test.mjs`'s guard).
- **Phone check:** no frame changes (header).

## 12. Steps

1. `git submodule update --init private`, then `npm run test:fast`.
2. Take the "nothing else moves" snapshot on `main` (§11), in a scratch worktree with its own `npm ci`.
3. Write §10's examples; show them failing on `main`.
4. Engine: `newCharacter`, `migrate()` (schema N), `cyRow`'s `grants`, `chromeRun` and its writers, `chromeBill`,
   `resolveReset`/`applyReset`, `chromeBillText`, `chromeHistory`, `calibrateCyberware`, `logSession`, `chromeGrants` into
   `statTable` and `traitRows`. Update the schema literals and regenerate the sample (`node tools/sample-table.mjs`).
   `npm run test:fast`.
5. Data: the `chromeReminder` key and the three `gameTerms` rows (§8), quoted word for word, then the game data bump.
   `npm run test:fast` (the data-key guard, E8 3).
6. UI (`sheet.js`): the card and `cardsAfterLuck`, the popover and its bindings, the Turn Reset panel and handler, the Log a
   session label, Loadout's row and dialog, the stat cell. `npm run test:fast && npm run test:sheet`.
7. The rest of §10 and §11; `npm run test:sheet && npm run test:table` (a seat draws Main).
8. The colorize pass (§9), with the `/impeccable` skill. `npm run test:sheet`.
9. **The walkthrough, in the dev preview** (`shadows-dev-preview`, seeded through `shadows.active.v1` in localStorage, then **Open sheet**), each step seen,
   not assumed: the example character's card and popover; switch Booster and Optic on, Turn Reset from the popover,
   Apply, and see TOL drop on the card, the strip, the popover and Trackers; a carried part switched off first, free;
   Laz Cannon used, then a carried part switched off and still billed; a mistaken switch-on put right with Undo; Laz Cannon
   used twice; the history lines, then Undo; Overdraw, Integration and Energy Capacity in Help's Vocab; **Calibrated in Downtime**; a bonus typed in the dialog and the
   Awareness line moving with Switch on; an Enforcer's Hardwired line; an Arcanist and a plain Professional with no card;
   a GM seat's card, inert; all at desktop and 375px, light and dark. `npm run phone-check` on `main` and on the branch.
10. Decisions N and N+1, the mark on 248, INDEX, SCHEMA §3, `CHANGELOG.md`, `npm run changelog`, the app bump, STATE, the
    plan's CH3 row and its §3/§5 wording per CHQ55, the log, `shipped.md`.
11. `npm run verify`, in **one foreground call**; quote its exit code and `# fail` line in the PR.

## 13. Stop and ask

**Stop and ask the conductor** if:
- Any test outside the expected breaks fails for a reason the order doesn't cover.
- Anything but `gainExhaustion` and `restHours` would write the TOL count.
- A frame differs in `phone-check` on the branch and not on `main`.
- The sample table changes in anything but `trackers.chrome`, the schema stamp and the game data stamp.
- The snapshot moves for a character without chrome.
- The bill needs a number the data would have to hold or an archetype id in code. (The game data bump for the Help rows
  is expected, not a stop.)
- A Help row's text can't be quoted from 0470 word for word, or E8 3 fails on it: quote the book, never rephrase it.
- The free window seems to need a stored flag: it reads from `billed` and `uses` (§8).
- `chromeHistory` would need anything stored beyond the Activity Log.
- CH2b has merged first and `cyRow`, `migrate()` or `cyPartHtml` conflict in a way keeping both changes doesn't settle.

**Expected breaks (not stops; update them in the same change):** the 41 `"0.41"` schema literals; the regenerated sample
table; the app version literals the bump moves; the game data version literals its bump moves; `docs.test.mjs`'s pin of
SCHEMA §3's character shape; a smoke test that
counts Main's cards for a fixture with an NCI and a powered part (none on `main` has one, so expect none).

## 14. Close-out

Follow the `close-the-session` skill for **Rule or shape**:
- Decisions N and N+1 with their INDEX lines; the mark on 248.
- `CHANGELOG.md` under `## [Unreleased] — app <the minor>`, in player voice, then `npm run changelog` and `npm run bump`:
  "- **Run your chrome.** With an NCI, Main has a Chrome card: switch systems on and off, use a weapon, and watch the round's
  draw against your TOL. Turn Reset bills the round, and every point past your TOL is Exhaustion. New parts draw double until
  a logged session or a Downtime calibration integrates them. A part you add can give a stat or Skill bonus, while it's on."
  and "- **Help knows chrome.** Overdraw, Integration and Energy Capacity are in Help's Vocab, in the book's words."
- Character schema N; SCHEMA §3. Game data bumped (`npm run bump` doesn't move it: `meta.gamedataVersion` by hand).
- STATE rewritten where it names CH3; the plan's CH3 row marked built, and its §3/§5 "End round" lines amended per CHQ55;
  a log entry; a `shipped.md` row. No wish (CHQ67: Help is part of the plan).
- **PR title:** `CH3: Running chrome (Decisions N, N+1)`.
- **PR body:** the template's sections, plus **The strings, as they render** (every string §9 marks, as the sheet shows it),
  **The walkthrough, done** (step 9's list, each with what was seen), **Where the order didn't fit** (empty is fine), and
  the phone-check comparison with `main`.

**Review checklist** (each line says where to look):
- **§10 against §8**, field by field: each example's costs, draws and TOL numbers recomputed from §8's rules by hand (the
  CH2a miss).
- **In the preview:** step 9's walkthrough, repeated by the reviewer at desktop and 375px. The four TOL twins (Main's card,
  the strip's pill, the popover, Trackers' Tolerance) all read the same after a bill.
- **In the preview:** switching a part on never moves the TOL card.
- **In the preview:** the Turn Reset panel's chrome line, and no tick, no **I've acted**, no "You've acted" line anywhere
  (CHQ56). A carried part switches off free until the first Use or switch-on, and a mistaken switch-on is one Undo.
- **In Help:** Vocab has Overdraw, Integration and Energy Capacity; each quote is 0470's (E8 3), and no row has `forms`.
- **In the engine:** `applyReset` calls `gainExhaustion`; the writer guard fails on the direct-write mutation.
- **In the engine:** `chromeGrants` skips a powered part that's off, a single-use part, a `dead` part and a missing row; the
  stat lift is in `statTable` and not in `baseStatTable` or `derived`.
- **In `migrate()`:** §10's hostile cases, and a rid naming another character's part is dropped.
- **In the UI:** Chrome is after TOL and before SFR, and `aloneLast` is right with and without it (example 18).
- **In the data:** `chromeReminder` is on the Enforcer option only, and the code finds it by its key.
- **In GM mode:** a seat's Chrome card opens and its buttons write nothing.
- **In the diff:** no file outside *CH3 keeps to*; nothing in `gm.js`, `shared.js`, `app.js` or `wizard.js`.
- **Versions:** the app moved a minor, the schema moved, and game data moved once, for the Help rows.
- **The sample table's diff** is only `trackers.chrome` and the two stamps; the "nothing else moves" diff is empty.
- **The colorize pass:** contrast checked in both themes, the hatch readable without colour, print unchanged.

## 15. Handing it over

The two prompts in `WORK-ORDERS.md` with this order's path, `docs/plans/cybernetics/CH3-running-chrome.md`, and these traps:
- **Turn Reset is the round's end** (CHQ55). Don't add an End round writer; chrome's bill goes inside `resolveReset` and
  `applyReset`, and Overdraw lands through `gainExhaustion` in the same commit.
- **Switching on never touches TOL.** Only Turn Reset bills. A test pins it.
- **There is no `acted`.** The free window is open while `billed` and `uses` are empty; the round's first switch-on or Use
  puts every `on` rid into `billed`, and Switch off never removes from `billed`. Don't store a flag for it.
- **Turn Reset bills everything on and every Use** (CHQ56). No tick, no **I've acted**: timing is the player's word, and
  Undo is how a mistake is put right.
- **Help rows quote the book.** Three `gameTerms` rows, no `forms`, each sentence word for word from 0470 (E8 3).
- **Capacity floors at 0** (CHQ57). CH4 owns what happens past zero; don't start it here.
- **The chrome lift goes in `statTable`, never `baseStatTable`** (Decision 195, CHQ22). A BOD part must not raise TOL.
- **`cardsAfterLuck` is hand-summed.** Add the Chrome card to it or the last card's row breaks.
- **`grants` lives in `cyRow`**, so the writers, `migrate()` and readers share one gate. Drop a bad grant row, never the part.
- **History is read, not stored.** `chromeHistory` parses the numbers out of Turn Reset labels the engine wrote; it never
  shows the label's text.
- **CH2b may land first.** Rebase, take the next schema version and app minor, renumber your own decisions, regenerate the
  sample, and keep both sides in `cyRow`, `migrate()` and `cyPartHtml`.
- **New UI goes in `sheet.js`** and its CSS in `shadows.css`. Nothing in `gm.js` or `shared.js`.
- **The walkthrough is a step, not an extra.** It goes in the PR body, each line with what you saw.
