# Work order CH2b: chrome costs Sanity

**Plan:** [cybernetics](../cybernetics.md), session CH2b. Draws on the plan's §2 (*Sanity*, its table of four loss
moves); §3 (*On the character*: `progression`'s bought-back points; *Readers*: `derived(ch).SAN` learning the chrome
cut); §5 (*Max SAN and current SAN drifting*); and Ken's CHQ4, CHQ14, CHQ28, CHQ30 and CHQ51. It takes up W127
(Cyber-Prophetical) and the Sanity half of W90:
- the SAN cost on install, a rolled one typed in;
- restorative halving;
- Cyber-Prophetical;
- §2's loss moves;
- buying the ceiling back for 5 IP a point, as a journaled IP buy;
- removal giving the ceiling back.

**Status:** **Approved by Ken 2026-12-19**, in the conductor session ("Approve it, all defaults"): CHQ79–CHQ88 all
Default, so F5 closes (CHQ80). Drafted 2026-12-19 by Claude (Opus), CH4's reviewer, from `main` with PR #489 merged.
**Branch:** the builder's own, cut from `main`.
**Runs beside:** nothing. CH4 has merged, so this order is pre-flighted against its `cyRow`, `migrate()`, `cyPartHtml`
and `sanState` as they stand. CH5 isn't drafted.
**Tier:** Rule or shape, with a **character schema bump**. It adds a stored input (`progression.sanBought`). It adds a
rule: Max SAN reads installed chrome, and every chrome writer holds current SAN. It adds a computed grant
(Cyber-Prophetical's), and an IP buy. Its data moves game data.

**Pre-flight:** against `95e6233` (`origin/main`, 2026-12-19, CH4 merged), with `private/` mounted. The probe
script is in the PR thread's notes, not committed. Findings:
- **Nothing reads a SAN cost yet** (CHQ51). Installing a 3-point Implant at 50/60 leaves `sanState` at `50/60, loss 10`.
  A Class I NCI leaves 60/60. A part's cost is `cyberware[i].sanCost` (`null` or 0–20, `cyRow`, `engine.js:5485`). The
  NCI's is on its class (`nciClasses[].sanCost`: 2, 2, 3, 3, 4), and `nci()` passes it through (`engine.js:5584`).
- **`restorative` is stored on any category.** An Implant installed with `restorative:true` keeps it (`cyCheck`,
  `engine.js:5680`; `cyRow`, `5485`). The dialog offers the tick for every category (`sheet.js:3500`). 0470 halves only
  *Replacements* (Frames).
- **Cyber-Prophetical is flagged and text-only.** `ipCost(ch, "advantage", "cyber-prophetical")` is refused with its
  `playerNote` ("How this works with SAN and TOL is still being written…"), because the IP buy refuses any `flagged`
  entry (Decision 227). Its one grant is `{ type:"rule" }`. `effectTagsFor` shows its `ruleText`, "No Sanity loss when
  you get cybernetics.", as a plain chip. The flag is F5's last open item, "SAN vs TOL", waiting on F6.
- **The IP restore sells current SAN only.** `ip.restore` is `{ sanPerPoint:5, healthLevel:25 }`. `ipCost`'s restore
  (`engine.js:3858`) knows `"san"` and `"massiveLevel"`, and refuses anything else ("That can't be restored."). With
  nothing lost it refuses "No SAN is lost."
- **The loss has one writer**, and a guard pins it. `sanSetLost` (`engine.js:3636`) is the only line that writes
  `trackers.san.loss`, and "O1: every write of trackers.san.loss goes through the one writer" (`engine.test.mjs:15228`)
  counts it. Every chrome move below goes through `setSanLost`.
- **`derivedParts` already names a cut on Trackers.** Trackers' SAN panel says "Max is …, computed." with the breakdown
  only when `derivedParts(ch, "SAN")` is non-empty (`sheet.js:2169`). `derivedBreakdownStr` (`sheet.js:266`) prints each
  part by name and puts anything left over as "bonus". A chrome cut that isn't a part would read as "− 3 bonus".
- **The IP Journal reads any non-maiming restore as "Restored SAN".** `sheet.js:2317` prints `Restored n SAN` only when
  `from > to`, so a buy-back line (from < to) would read "Restored SAN". **Restore** is offered only when SAN is lost or
  a Health Level is maimed (`sheet.js:2308`).
- **The floor.** EMP 1 reads 10/10 and EMP 3 reads 30/30. Max SAN's `modFloor` (10) applies after a trait's cut, and
  the row's `floor` (10) again after the Admin adjustment (Decision 331).
- **No released file holds chrome.** CH2a–CH4 sit under `[Unreleased] — app 0.103.0`, and the last release is v0.99.0.
  Only dev saves and the sample table carry a row. The sample's Hollis Reyes (an Enforcer, EMP 4, issued Class I) reads
  40/40, and will read 38/38.
- **A version-gated step exists**, if Ken wants one (CHQ84): `_schemaBefore(meta, v)` (`engine.js:7442`).

**Carried over** (CH4's review, PR #489):
- **The order's misses:**
  1. Aux, `auxTH` and `emsSpent` outlived the NCI, because the order's sweep didn't list `removeCyberware` or
     `editCyberware` as writers (S1). **Every writer of a row's SAN cost is in §5:** install, the Interpreter's install,
     edit (cost, restorative, class), removal, a Frame's Mods with it. So is every writer of `sanBought`.
  2. The example the order named for M6 didn't kill the mutation. **Every mutation in §11 names the example that kills
     it, recomputed from §8**. Where a write at full SAN can't tell a mutation apart (most of them: at 60/60 holding
     current and not holding it both give 57/57), the killing example starts below full.
  3. Decisions 351 and 353 were drafted over `docs.test.mjs`'s 350-word cap, and the trim lost Touches names. **Both
     decisions in §3 are counted** with `docs.test.mjs`'s own rule (supersession marks excluded): N is 345 words and
     N+1 is 260, with full Touches.
  4. The 375px popover premise was wrong: `#vpop` flows in the page; it doesn't scroll inside itself. This order adds
     no popover.
- **The build's misses:** 353's trim (restored in `fe307ee`); an old changelog line contradicting the new behaviour;
  example 26 missing its Exhausted check. **§14 checks `CHANGELOG.md`'s CH2a–CH4 lines** against this order, and each
  worked example lists every field it asserts.
- **Ken's answer on CH4's S1:** "Reset them (Recommended)" (PR #489, issuecomment-7872172525). Clearing on NCI removal
  also clears `on`, `billed` and `uses`, which the reviewer accepted. CH2b keeps that: an NCI's removal still runs
  CH4's `chromeSet`, and now also gives its SAN cost back.
- **Standing:**
  - **The sheet doesn't roll** (Decision 11). A Frame's 1d4 or 1d6 is rolled at the table and typed.
  - **Store inputs, compute the rest** (constraint 7). Max SAN is computed from the rows and `sanBought`; only the
    loss moves, through its writer.
  - **Undo is the correction** (CHQ56). Every write here is one commit.

---

## 1. Goal and Done when

A player who installs chrome sees Maximum SAN fall by what the book charges, and current SAN stays where the book puts
it. Removing a part gives the ceiling back, and current SAN stays. A restorative Frame costs half. Cyber-Prophetical
means chrome costs nothing. IP buys the ceiling back at 5 a point, never past what chrome took, and it shows in the IP
Journal. Every number reads from what's stored, and the loss moves only through its writer.

**Done when:**
- Max SAN is the EMP formula, less what a held trait cuts, less what installed chrome takes, plus what's bought back
  (up to what chrome takes). It is never below 10.
- §2's four cases hold: a 3-point part at 50/60 gives 50/57, at 60/60 gives 57/57; removing a 5-point part at 60/60
  gives 60/65; buying back 2 at 55/55 gives 55/57.
- A Frame ticked **Restorative** costs half its SAN cost, rounded down, minimum 1. A Mod or Feature in it costs its
  full cost. Only a Frame can be ticked (CHQ81).
- With Cyber-Prophetical held, chrome takes no Maximum SAN. The trait's chip says so, computed (CHQ79). IP buys it in
  play (CHQ80).
- The Enforcer's issued NCI costs its class's 2 (CHQ14). Removing a Frame gives back its own cost and each Mod's
  (CHQ30).
- **Restore** on Progression offers **Maximum SAN** while chrome has taken some that isn't bought back. 5 IP a point,
  one commit, one IP Journal line ("Bought back 2 Maximum SAN"). Points bought back stay, counted only up to what
  chrome takes (CHQ28).
- Loadout says what each part takes and what chrome takes in all. Trackers' "Max is …" line names **Chrome** and
  **Bought back**. Each write's Undo label says how Maximum SAN moved.
- A hostile `progression.sanBought`, or a `restorative` on a part that isn't a Frame, comes out of `migrate()` safe.

## 2. Tier, versions, numbers

- **Tier:** Rule or shape.
- **Character schema:** **0.43 → 0.44** (the next free schema version on `origin/main`), with a `migrate()` step (§8).
- **App:** **minor**, 0.103.0 → 0.104.0 (`npm run bump -- 0.104.0`), with `CHANGELOG.md` lines and `npm run changelog`.
  No feature switch (CHQ42).
- **Game data:** **a bump** (0.70 → 0.71). Cyber-Prophetical's grant becomes computed and its flag closes (CHQ80).
  `ip.restore` gains a price, and `cyberwareRules` gains the restorative and hint keys. Each changes what a character's
  sheet computes or offers.
- **Table and pack schemas:** no change.
- **Decisions:** two, **N** and **N+1** (the next free numbers on `origin/main` when built; 354 and 355 as of
  `95e6233`), drafted in §3.
- **Flags:** **F5 closes** if Ken answers CHQ80 Default (three edits: its §5 row, `flagged` on Cyber-Prophetical, its
  INDEX §2 line). None opened. F6 (the Cyborg rewrite) is untouched.
- **Wishes:** W127's Plan line already names CH2b. This order's PR rewrites it to name this order, and the build marks
  it built.

## 3. Decisions, drafted in full

```
N. **Installed chrome lowers Maximum SAN by what each piece takes, half for a restorative Frame and nothing with Cyber-Prophetical, and every chrome write holds current SAN.**
     *2026-12-19 · Ken + Claude · Touches: derived SAN, derivedParts, Engine.chromeSan, cyberware[].sanCost, cyberware[].restorative, cyberwareRules.categories restorative, sanHint, nciClasses sanCost, nci, installCyberware, editCyberware, removeCyberware, installIssued, cyRow, setSanLost, sanSetLost, trackers.san.loss, sanState, modFloor, Cyber-Prophetical, chromeSanFree, effectTags, effectTagsFor, Loadout's Cybernetics section, cyPartHtml, cyNciHtml, the part dialog, print's Cybernetics page, Trackers' Max line, derivedBreakdownStr, F5, W127, Decision 227, Decision 235, Decision 331, Decision 347, CHQ14, CHQ30, CHQ51, CHQ79–CHQ84*
     - **Decided:** Each installed piece takes its SAN cost from Maximum SAN: a part's typed `sanCost` (blank is 0), the NCI's class cost, a catalog row nothing until CH6. A restorative Frame takes half, rounded down, minimum 1; its Mods take full. Cyber-Prophetical's `chromeSanFree` grant makes it all 0. The total comes after a trait's cut, stops at the floor of 10, and is named Chrome on Trackers. Install, edit, the Interpreter's install and removal keep current SAN where it was, unless it's now above the maximum, through `setSanLost`. Every piece on file counts. F5 closes.
     - **Why:** 0470's *SAN on Install*, *Restorative vs. Elective* and *Removal*; the plan's §2 table; CHQ14, CHQ28, CHQ30. The loss stays the only stored SAN.
     - **Rejected:**
       - Storing Maximum SAN or a part's charge: derived values (constraint 7).
       - Stamping the charge at install: a stored value every writer must keep true, for a trait bought at creation (CHQ79).
       - Moving current SAN with the maximum, as a trait does: the book's 60/65.
       - Halving any ticked part: 0470 halves Replacements (CHQ81).
       - A `migrate()` step: no released file holds chrome (CHQ84).
     - **Replaces:** nothing. Extends 331 (its *Revisit if* has come; its floor holds), 235 (a cut from parts), 347 (CHQ51's cost counts) and 227 (Cyber-Prophetical is sold).
     - **Revisit if:** CH6's catalog lists a cost as dice; Deighton reads *when you acquire* as later chrome only; a GM needs chrome below the floor.
     - **Built:** app 0.104.0, game data 0.71, schema 0.44, PR (this one), log entry.

N+1. **IP buys back Maximum SAN that chrome took, at 5 a point, never past what installed chrome takes, kept as points in `progression.sanBought`.**
     *2026-12-19 · Ken + Claude · Touches: progression.sanBought, ipCost restore sanCeiling, spendIP, ip.restore.sanCeilingPerPoint, Engine.chromeSan, derived SAN, derivedParts, setSanLost, the Restore dialog, ipRestoreHtml, the IP Journal, versionCheck, migrate, newCharacter, Decision 227, Decision 331, CHQ28, CHQ85, CHQ86*
     - **Decided:** `ipCost(ch, "restore", "sanCeiling", n)` sells up to what chrome takes and isn't bought back, at `ip.restore.sanCeilingPerPoint` a point. `spendIP` adds n to `progression.sanBought` and journals it, one commit. Maximum SAN reads `min(sanBought, what chrome takes)`, so removal keeps the points and a later install uses them. Current SAN stays where it was. The sheet doesn't check for Downtime; the dialog says it. `migrate()` keeps a whole number from 0 to 95.
     - **Why:** 0470's *Buying Back Your Ceiling*; Ken's CHQ28. The IP restore is where the Journal and the price already live (227).
     - **Rejected:**
       - Deriving the points from the Journal: Admin and the session log write it, and a skill's `ipe` is stored beside its log line the same way.
       - Refunding IP when a part comes out: the book refunds nothing (CHQ28).
       - Filling current SAN: the book says it doesn't.
       - Gating it to Downtime: the sheet doesn't know Downtime (CHQ85).
     - **Replaces:** nothing. Extends 227 (a third restore) and 331 (the loss writer holds current SAN).
     - **Revisit if:** the sheet learns Downtime; Ken prices points differently from current SAN.
     - **Built:** app 0.104.0, game data 0.71, schema 0.44, PR (this one), log entry.
```

**Supersession marks:** none. Both extend earlier decisions without overriding them:
- 331's *Revisit if* names cyberware lowering Maximum SAN. N answers it by keeping 331's floor.
- 235's *Rejected* refuses cutting SAN before the cap of 95. Chrome's cut comes after the cap, as a trait's does.
- 347's CHQ51 stored the cost unread. N reads it.
- 227's flagged-entry gate stands. Cyber-Prophetical passes it only because F5 closes.

The builder confirms by grepping §4's Touches lines for every field and control named above, and says so in the PR.

**Searched** (`CLAUDE.md`, *Search before you propose*): Touches lines for `sanState`, `derivedParts`, `modFloor`,
`setSanLost`, `sanLoss`, `ipCost restore`, `ip.restore`, `spendIP`, `sanCost`, `restorative`, `Cyber-Prophetical`,
`derivedMod`, `F5` and `progression`. Hits: 227, 235, 331, 347. None is superseded (above). 194 (`powerIpe`, a
count stored in `progression` beside its Journal line) is the precedent for `sanBought`.

## 4. Questions for Ken

Each has a default, and an unanswered question means Default. Where I'd push for an option other than the default, I say so.

| # | Question | Default |
|---|---|---|
| CHQ79 | Cyber-Prophetical: "Suffer no Sanity loss when you acquire cybernetics." Computed (holding it means installed chrome takes nothing, whenever it was taken), or stamped at install (chrome installed before you took it keeps its cost)? | **Computed**, as W127 and the plan's §2 say. It is a 10-point Advantage, almost always taken at creation, before any chrome. Stamping would store each part's charge, and every writer (edit, class change, restorative, removal) would have to keep it true: CH4's S1 was that kind of miss. *The cost of computed:* a character who takes it in play with chrome in gets that chrome's Maximum SAN back at once, and current SAN rises with it, since a trait doesn't hold current SAN (CHQ83) |
| CHQ80 | Close F5? Its last open item is "Cyber-Prophetical, SAN vs TOL", waiting on F6. 0430's text names Sanity only, and 0470 makes chrome's TOL its Energy, with no mention of the trait | **Close it**, with this answer: Cyber-Prophetical is about Sanity, and it does nothing for TOL or Energy. The flag, its `flagNote` and its `playerNote` come off, so IP buys it in play (227's gate). *Keep it open if you want Deighton to rule first.* Then the computed effect still ships, IP still refuses the trait, and its player note is reworded to drop "still being written" |
| CHQ81 | Which parts can be restorative? 0470: "Restorative replacements … halve their SAN cost" | **Frames only** (0470's Replacements). The tick shows in the dialog only for a Frame, and `cyRow` keeps `restorative` only on one (data: `restorative: true` on the Frame category, so no id in code). Mods and Features in a restorative Frame take their full cost, as the book says. An Implant restoring an organ isn't covered by the book, so it's the GM's call, typed as a lower SAN cost |
| CHQ82 | Is a SAN cost required at install? | **No: a blank costs nothing**, and the part's line says "No SAN cost" so it's visible. The field shows the book's guide for the category as its hint: "1, 2 or 3" (Implant, Upgrade), "Roll 1d4 or 1d6" (Frame), and nothing for a Mod or Feature (0470 prints no cost for them). *Required* would refuse every install with a blank, and would break every CH2a–CH4 test that installs a part without one |
| CHQ83 | Editing a part's SAN cost, its restorative tick or the NCI's class, after install | **Holds current SAN, as an install and a removal do.** Lowering a 3 to 1 at 57/57 reads 57/59. One rule for every chrome write, and a typo is put right with Undo. *The alternative* re-fits as though it had been typed right (59/59), which is a different rule for the same move |
| CHQ84 | A `migrate()` step for files saved with chrome before 0.44, holding their current SAN (loss less what chrome now takes)? | **None.** No released file holds chrome (CH2a–CH4 are unreleased), so the only files are dev saves and the regenerated sample. Without a step, such a file's current SAN drops with its maximum. `_schemaBefore` is there if Ken wants it anyway |
| CHQ85 | 0470 buys the ceiling back "During Downtime". Does the sheet check? | **No.** The sheet doesn't know Downtime, and the IP restore isn't gated either. The row's sub says "In Downtime" |
| CHQ86 | Where is buying back? | **IP's Restore dialog on Progression**, a third row, **Maximum SAN**, beside SAN and Health Levels. **Restore** shows while there's any to buy back. Loadout's chrome line names it: "Buy it back with IP on Progression." |
| CHQ87 | Help's rule (CHQ67) is a row for every game word a session puts on the sheet. Does CH2b add one? | **None.** "Restorative", "SAN cost" and "buy back" have no Lexicon line in 0470, and E8 3 quotes a Lexicon line whole. Maximum SAN and Sanity are already in Help |
| CHQ88 | Chrome past Maximum SAN's floor (10). EMP 3 with 23 points of chrome: 30 − 23 = 7 | **The floor holds** (331): the cut stops at 10, and only the part that cuts counts as taken. Buy-back sells only that part, so each point bought raises Maximum SAN by 1. *Without that clamp*, the first points bought back would raise nothing, and IP would be spent for no change |

## 5. The assumption sweep

Found by grepping `sanCost`, `restorative`, `installCyberware`, `editCyberware`, `removeCyberware`, `installIssued`,
`cyRow`, `cyCheck`, `cyStore`, `cyberware(`, `nci(`, `nciClassById`, `derived(`, `derivedParts`, `sanState(`,
`sanSetLost`, `setSanLost`, `san.loss`, `ipCost(`, `spendIP(`, `"restore"`, `sanPerPoint`, `progression`, `powerIpe`,
`cyber-prophetical`, `flagged`, `effectTagsFor`, `traitGrants`, `"0.43"`, `sample-table` and `gameTerms` in `src/`,
`tests/` and `tools/`. **The builder greps again at its own `main`** and adds a row for anything new.

**Every writer of what CH2b reads** (the S1 lesson):

| Writer | What it changes | After |
|---|---|---|
| `installCyberware` (`engine.js:5695`) | Adds a row: its `sanCost`, `restorative`, an NCI's class | Holds current SAN after the push |
| `installIssued` (`5770`) | Adds the Interpreter's NCI (class I, cost 2) | Holds current SAN (CHQ14) |
| `editCyberware` (`5710`) | `sanCost`, `restorative` (both in `CY_EDITABLE`), an NCI's `class` | Holds current SAN (CHQ83). Keeps CH4's `chromeSet` on a class change |
| `removeCyberware` (`5741`) | Removes a row, a Frame with its Mods (CHQ30), the NCI | Holds current SAN after the filter. Keeps CH4's `chromeSet` on the NCI |
| `calibrateCyberware`, `emPulse`, `systemFailure` (`6008`, `6186`) | `integrating`, `spent`, timers | **Unchanged**: none moves a cost. `spent` doesn't refund (a fried part is still in the body) |
| `migrate()` → `cyNormList` (`7669`) | Normalizes rows | Drops `restorative` on a category without `restorative: true` (CHQ81). Never writes the loss (CHQ84) |
| `spendIP` restore (`3929`) | `trackers.san.loss` for `"san"` | Gains `"sanCeiling"`: `progression.sanBought += n`, then holds current SAN |
| Trait writers (IP's Advantage buy, Admin, the wizard) | Can add or remove Cyber-Prophetical | **Unchanged**: a trait moves Maximum SAN as `derivedMod` does, and doesn't hold current SAN (CHQ79) |
| `sanSetLost` (`3636`) | The one loss writer | **Unchanged.** Every hold calls `setSanLost`, so the O1 guard still counts one write |
| Undo (the audit's structural diff) | Restores any stored path | **Unchanged**: rows, loss and `sanBought` are all stored, so one Undo restores all three |

**Every reader of what CH2b changes:**

| What | Today (where) | After |
|---|---|---|
| `derived(ch).SAN` | Formula, floor, cap, trait parts with `modFloor`, Admin adjustment, floor again (`engine.js:946–977`) | Chrome's cut joins the trait parts, clamped so it never takes SAN under `modFloor` (CHQ88). The rest is unchanged |
| `derivedParts(ch, "SAN")` | A held trait's `derivedMod` rows (`358`) | Then `{ name:"Chrome", amount:−charged }` while chrome takes any, and `{ name:"Bought back", amount:+back }` while any counts. Names from `cyberwareRules.sanParts`. Other stats are unchanged |
| `sanState` | `max` from `derived` (`3624`) | **Unchanged code.** Its `max`, `current`, `band` and `breaker` follow |
| `systemFailureCheck` | `sanState(ch).breaker.target + nsb` (`6067`) | **Unchanged code.** The target falls with Maximum SAN when current SAN is at it. Pinned by example 14 |
| Main's SAN card, the strip's SAN pill, Trackers' SAN panel, the SAN Breaker panel, GM mode's player cards (`engine.js:10992`), `shared.js`'s beats (`492`, `527`) | `sanState` | **Unchanged code.** Their numbers follow |
| Trackers' "Max is …" line | `derivedBreakdownStr` when `derivedParts` is non-empty (`sheet.js:2169`, `266`) | **Unchanged code.** Shows `EMP 6 × 10 = 60% − 7 Chrome + 2 Bought back → 55%` |
| `Engine.cyberware(ch)` rows | `sanCost`, `restorative` (`5603`) | Each row gains `charge` (what it takes) and `chargeWhy` (`"restorative"`, `"free"` or `""`) |
| `Engine.nci(ch)` | `sanCost` from the class (`5584`) | Gains `charge` (0 under Cyber-Prophetical) |
| `cyPartHtml` (`sheet.js:3367`) | "SAN cost 3", "restorative" | "SAN cost 5 · takes 2 (restorative)" / "SAN cost 3 · takes 0 (Cyber-Prophetical)" when the charge differs. "No SAN cost" for blank (CHQ82). The separate "restorative" bit folds into it |
| `cyNciHtml` (`3385`) | "· SAN cost 2" | Adds "· takes 0 (Cyber-Prophetical)" only when it differs |
| `cyberwareHtml` (`3399`) | The section | Gains a first line while chrome takes any: "Chrome takes 7 Maximum SAN · 2 bought back. Buy it back with IP on Progression." (the last sentence while there's any left to buy) |
| The part dialog (`3480–3556`) | SAN cost field; Restorative on every category | SAN cost shows the category's `sanHint` (CHQ82). Restorative shows only for a restorative category, toggled with the category as Mod Slots is |
| Install, edit, remove handlers (`3473–3595`) | Undo labels: "Installed X (where)", "Removed X", "Edited X" | Each adds `, Maximum SAN 60 → 57` when Maximum SAN moved. The Interpreter's install too |
| Print's Cybernetics page (`pCyberwarePage`, `sheet.js:4159`) | SAN column "SAN cost n"; the NCI line | "SAN cost 5 (takes 2)" when they differ. Print's front page reads `derived`, so its SAN follows |
| `ipCost` restore (`3858`) | `"san"`, `"massiveLevel"` | Gains `"sanCeiling"` (§8) |
| `ipRestoreHtml` and **Restore** (`sheet.js:4559`, `2308`) | SAN, Health Levels; shown when either is lost | A **Maximum SAN** row (CHQ86); **Restore** also shows while `chromeSan.room > 0`. "Nothing is lost." only when all three are empty |
| The IP Journal line (`sheet.js:2317`) | Restore → "Restored a Health Level" or "Restored n SAN" | `"sanCeiling"` reads "Bought back n Maximum SAN" |
| The IP buy handler (`sheet.js:4629`) | `count` for `"san"` | Also passes `count` for `"sanCeiling"`, with its own input; label "IP: bought back 2 Maximum SAN (−10)" |
| `versionCheck` | Skips the restore kinds (227) | **Unchanged**: it skips `"sanCeiling"` too, being a restore. The builder confirms |
| `effectTagsFor` (`engine.js:536`) | A `rule` grant is a plain chip | `chromeSanFree` is a computed chip from `effectTags.chromeSanFree` |
| Cyber-Prophetical's IP buy (`3764`) | Refused, `flagged` | Sold at 10 × 10 IP once F5 closes (CHQ80) |
| The data comment at `shadows-data.js:1337` | "Only Cyber-Prophetical (SAN/TOL) still carries flagged" | Rewritten: F5 closed, and why |
| The sample table | Hollis Reyes 40/40, issued Class I | Regenerated: 38/38, `progression.sanBought: 0` on every character, schema and game data stamps |
| `gameTerms` | CH3's and CH4's rows | **Unchanged** (CHQ87) |
| The wizard (`wizard.js:106`, `890`) | `der.SAN` | **Unchanged code.** No chrome before lock; an unlocked file with rows would show the cut, which is right |

**Which guards read a value this changes?**
- The O1 guard (one write of `san.loss`). Holding is `setSanLost`, never a direct write. Mutation-test it (§11).
- The data-key guard (135): `restorative` on a category, `sanHint`, `sanParts`, `ip.restore.sanCeilingPerPoint`,
  `effectTags.chromeSanFree` must each be read.
- The archetype-id guard: nothing here names an archetype or a trait id. Cyber-Prophetical is read through its grant.
- The flag guard (`docs.test.mjs`): F5's three edits together, or none.
- `hostile.test.mjs`'s junk files: one case per new field.
- `docs.test.mjs`'s SCHEMA §3 pin.
- `rules.test.mjs`'s derivedMod tests (`2550–2554`, `3979`, `4009`): fixtures with no chrome, so unchanged.

**Where does each new line render?** Loadout's section and rows; the part dialog; Undo labels (Activity Log);
Trackers' Max line; Progression's Restore dialog and IP Journal; print's Cybernetics page; Cyber-Prophetical's chip
wherever trait chips show (the wizard's Advantages step, the sheet's traits, the IP buy list).
**Where it doesn't:** Main (only its numbers move), the strip, GM mode's panels, the blank sheet.
**What text points at what this changes?**
- CH2a's "No line says Maximum SAN moved for a part's SAN cost" (CHQ51) and its smoke test "CH2a: a part's SAN cost is
  shown, and is only its cost" (`smoke-sheet-play-loadout`). That test's `derived(ch).SAN` assertion is an **expected
  break**, rewritten as example 13.
- `CHANGELOG.md`'s CH2a line on the SAN cost, if it says the cost doesn't count yet. §14 checks it.
- Comments: `cyRow`'s, `cyCheck`'s, `derived()`'s Decision 235 comment, `sanState`'s O1 comment, `ipCost`'s restore
  comment ("Both are clamped to what was lost: nothing here adds past the maximum" is now three, and buy-back raises the
  maximum), `spendIP`'s `extra` comment. Each gains N or N+1.
- The plan's §3 shape lists `sanRolled?` on a row. This order stores no `sanRolled`: the typed cost is the roll
  (CHQ4: "Rolled once at install, in points"). This PR amends the plan's line.
- 0300's SAN text in data, if it says only traits cut Maximum SAN: the builder greps `Maximum SAN` in `src/data/`.

## 6. Read first

- `CLAUDE.md`: constraints 7, 8, 9 and 10; *Versions* (character and game data rows); *Change tiers*; *Decisions*;
  *Flags*.
- `docs/SCHEMA.md` §3 (the character shape), §4 Decisions **11**, **68**, **135**, **194**, **227**, **235**, **331**,
  **347**, and §5's F5 and F6 rows.
- `private/crb/0470_Cybernetics.md`: *The Cost of Chrome* (lines 248–270: *SAN on Install*, *Buying Back Your Ceiling*,
  *Restorative vs. Elective Chrome*) and *Removal* (288–292). `0430_Advantages.md`'s Cyber-Prophetical. `0300`'s SAN.
- `src/engine/engine.js`: `derived` (946), `derivedParts` (358), `sanState`/`sanSetLost`/`setSanLost` (3624–3651),
  `ipCost`'s restore (3858), `spendIP` (3896–3939), `effectTagsFor` (536), the cyberware block (`cyRow` 5467 to
  `installIssued` 5770), `migrate()`'s progression lines (7611–7630).
- `src/ui/sheet.js`: `cyPartHtml`, `cyNciHtml`, `cyberwareHtml`, the part dialog (3480), the install/edit/remove
  handlers (3440–3595), `pCyberwarePage` (4159), `ipRestoreHtml` and its handler (4549–4640), the IP Journal (2310),
  Trackers' SAN panel (2165), `derivedBreakdownStr` (266).

## 7. Out of scope

- **No catalog** (CH6). A catalog row takes nothing until CH6 gives it a cost, and CH6 decides whether a listed die is
  stored as `sanRolled`.
- **No removal price.** 0470's 25% is Çredits, and Loadout doesn't spend Çredits for chrome yet.
- **No Maimed link.** The sheet doesn't check that a restorative Frame replaced a Maimed part: the tick is the
  player's word (Decision 11's spirit), as the shop and price are.
- **No change to current SAN's restore** (`"san"`) or to Recover's days.
- **No Maintenance or Rejection** (CH5). A fried or Rejected part keeps its cost.
- **No hold for trait changes** (CHQ79). Taking or losing Cyber-Prophetical moves Maximum SAN as any trait does.
- **No change to** `gm.js`, `shared.js`, `wizard.js`, `app.js` (beyond the version), the Cyborg (277), or the blank
  sheet.

## 8. The shapes

**On the character.**
```
progression.sanBought: 0            // schema 0.44: Maximum SAN bought back from chrome, in points (N+1)
cyberware[i].restorative            // now kept only on a category with `restorative: true` (CHQ81)
```
Nothing else is stored. `sanCost` keeps CH2a's shape (`null` or 0–20).

**In the data** (all read by code):
```
cyberwareRules.categories:
  { "id": "implant", …, "sanHint": "1, 2 or 3" }
  { "id": "upgrade", …, "sanHint": "1, 2 or 3" }
  { "id": "frame",   …, "sanHint": "Roll 1d4 or 1d6", "restorative": true }
  (mod, feature: no sanHint, no restorative)
cyberwareRules.sanParts: { "chrome": "Chrome", "back": "Bought back" }
ip.restore: { "sanPerPoint": 5, "sanCeilingPerPoint": 5, "healthLevel": 25 }
effectTags.chromeSanFree: "No Maximum SAN lost to chrome"
advantages › cyber-prophetical:
  "grants": [ { "type": "chromeSanFree" } ]
  (CHQ80 Default: no `flagged`, `flagNote` or `playerNote`. Its description stays the book's.)
```
Each hint is quoted from 0470's *SAN on Install*. The builder checks them against the book.

**`migrate()`, the step for schema 0.44:**
- `progression.sanBought`: a whole number from 0 to 95 (a number floored, or a string of digits). Anything else
  (negative, `NaN`, `true`, text, an object) is 0. Above 95 is 95.
- `cyRow`: `restorative` is `true` only on a row whose category has `restorative: true`. On any other row it is
  `false`.
- The loss is never written (CHQ84).

**Engine.** Everything below is total. It returns, never throws, on any character `migrate()` can produce, and on
`null`.

`chargeOf(row)` (internal), what one stored row takes:
- a catalog row (`id`, no `custom`): 0;
- the NCI: its class's `sanCost`, or 0 for a class the rules don't list;
- a part: `sanCost ?? 0`, and with `restorative: true`, `cost > 0 ? max(1, floor(cost / 2)) : 0`. `cyRow` has already
  made `restorative` false on any category without `restorative: true` in the data, so `chargeOf` doesn't check the
  category again;
- with Cyber-Prophetical held (any `chromeSanFree` grant through `traitGrants`): 0 for every row.

`Engine.chromeSan(ch)`:
```
→ { take,      // Σ chargeOf over every stored row, an NCI that plays as absent included
    charged,   // min(take, max(0, pre − modFloor)): what actually cuts. `pre` is Max SAN after a trait's cut, before chrome
    bought,    // progression.sanBought, read tolerantly (as migrate() would)
    back,      // min(bought, charged)
    cut,       // charged − back
    room,      // max(0, charged − bought): what IP can still buy back
    free,      // the name of the trait giving chromeSanFree, or ""
    rows: [ { rid, name, cost, charge, why } ] }   // why: "restorative" | "free" | ""
empty → { take:0, charged:0, bought:0, back:0, cut:0, room:0, free:"", rows:[] }
```
`derived()` takes `cut` off SAN after the trait parts and their `modFloor`, before the Admin adjustment. `pre` and
`derived` share one helper, so they can't disagree. `derivedParts(ch, "SAN")` appends `{ name: sanParts.chrome,
amount: −charged }` when `charged > 0` and `{ name: sanParts.back, amount: back }` when `back > 0`. Their sum is `−cut`,
so `derived`'s own sum of parts gives the same value either way. The builder makes `derived` read the cut once.

**Holding current SAN** (internal, `chromeHold(ch, before)`), run after a successful write by `installCyberware`,
`installIssued`, `editCyberware`, `removeCyberware` and `spendIP`'s `"sanCeiling"`:
```
before = sanState(ch).current, taken before the write
after the write:  setSanLost(ch, max − min(max, before))   where max = sanState(ch).max
```
This is the book's rule as one line: current SAN stays, unless it's now above the maximum. It goes through the one
writer, which stops at the floor. A refused write runs no hold.

**`ipCost(ch, "restore", "sanCeiling", n)`:**
- the price is `ip.restore.sanCeilingPerPoint`. If it isn't a positive number: refused, "Maximum SAN has no buy-back
  price."
- `room = chromeSan(ch).room`. If it's 0: refused, "Chrome hasn't lowered your Maximum SAN." when `charged` is 0, else
  "Everything chrome took is bought back."
- `n` must be a whole number from 1 to `room`, else "Choose a whole number of points." or "Only {room} can be bought
  back."
- `→ { ok:true, cost:n × price, from:bought, to:bought + n, count:n }`.

**`spendIP(…, "restore", "sanCeiling", note, { count:n })`:** the usual IP check, then `progression.sanBought = to`,
then the hold, then the Journal line `{ kind:"spend", amount, targetType:"restore", targetId:"sanCeiling", from, to }`.
One commit.

**`Engine.cyberware(ch)` rows** gain `charge` and `chargeWhy`; **`Engine.nci(ch)`** gains `charge`. Both read
`chargeOf`.

**`effectTagsFor`**: a `chromeSanFree` grant is `{ computed:true, text: effectTags.chromeSanFree }`.

**Undo:** every write above is one `commit`, so one Undo step, and it restores `cyberware`, `trackers.san.loss` and
`progression.sanBought` together.

## 9. The UI

**Loadout › Installed Cybernetics.**
- The section's first line, while `take > 0`: **"Chrome takes 7 Maximum SAN"**, then " · 2 bought back" while `back >
  0`, then ". Buy it back with IP on Progression." while `room > 0`. Under Cyber-Prophetical with chrome in: "Chrome
  takes no Maximum SAN: Cyber-Prophetical." (`data-cysan`).
- A part's line: `SAN cost 5 · takes 2 (restorative)` when restorative halves it; `SAN cost 3 · takes 0
  (Cyber-Prophetical)` when the trait zeroes it; `SAN cost 3` when they agree; `No SAN cost` for a blank (CHQ82).
- The NCI card: `SAN cost 2`, plus ` · takes 0 (Cyber-Prophetical)` under the trait.
- **The part dialog:** the SAN cost field's placeholder is the category's `sanHint`, if it has one, and it updates
  with the category. **Restorative** shows only when the chosen category has `restorative: true`. Switching away hides
  it, and the write sends `restorative:false`.
- **Undo labels:** install, the Interpreter's install, edit and remove add `, Maximum SAN 60 → 57` when Maximum SAN
  moved. Edit with no move keeps today's label.

**Trackers › Sanity:** the "Max is …" line names Chrome and Bought back through `derivedParts`. No new code.

**Progression › Restore:**
- **Restore** shows while SAN is lost, a Health Level is maimed, or `chromeSan.room > 0`.
- The dialog's head adds " · Maximum SAN {sanCeilingPerPoint} IP a point" to its prices line.
- A row: **Maximum SAN**. Its sub reads "Chrome took 7 · 2 bought back · In Downtime". It has a number input (1 to
  `room`, `data-sanmaxn`) and **Buy back n · 5n IP** (`data-ipbuy="restore|sanCeiling"`). The why line reads as SAN's
  does ("Needs 10 IP; you have 4.").
- After a buy, focus returns to the row if it's still there, else to the next row, else to the dialog's close, as SAN's
  does.
- **The IP Journal:** "Bought back 2 Maximum SAN".

**Print:** the Cybernetics page's SAN column reads `SAN cost 5 (takes 2)` when they differ.

**Cyber-Prophetical's chip:** computed, "No Maximum SAN lost to chrome", wherever trait chips show.

**Where things land, and focus.** Install, edit and remove keep CH2a's focus rules. The dialog's Restorative tick sits
where it is today, hidden rather than removed, so tab order doesn't jump.

**The colour.** No new colour. The section line is `lo-sub`.

**Copy, all marked for a voice pass:** the section line and its two tails; "takes n (restorative)", "takes 0
(Cyber-Prophetical)", "No SAN cost"; the hints; the Undo tail; the Restore row's sub and button; the Journal line;
every refusal in §8; the chip.

## 10. Worked examples, as named tests

The character is a locked Professional (not an Enforcer, so no issued NCI), **EMP 6, so Maximum SAN 60**, every other
stat 6, no Pain, no traits that touch SAN, unless an example says otherwise. "50/60" means current 50, maximum 60.
Every part is installed through `installCyberware` and every move read through `sanState`.

I checked each example against §8's rules field by field. The checks are listed after each.

In `tests/engine.test.mjs`:
1. **"CH2b: installing below full keeps current SAN (50/60 → 50/57)"**. `setSanLost(ch, 10)`; install an Implant, torso,
   `sanCost:3`.
   - `sanState`: `current 50, max 57, loss 7`. `chromeSan`: `take 3, charged 3, cut 3, room 3`.
   - *Check: before = 50; max = 60 − 3 = 57; loss = 57 − min(57, 50) = 7.*
2. **"CH2b: installing at full lowers both (60/60 → 57/57)"**. Same Implant at loss 0.
   - `current 57, max 57, loss 0`.
   - *Check: before 60; loss = 57 − min(57, 60) = 0.*
3. **"CH2b: removal gives the ceiling back, not current SAN (60/60 → 60/65)"**. EMP 7 (70). Install two Implants,
   `sanCost:5` each (60/60, loss 0). Remove one.
   - `current 60, max 65, loss 5`. `take 5`.
   - *Check: 70 − 10 = 60 at full; removing one, max 65, before 60, loss 65 − 60 = 5.*
4. **"CH2b: buying back raises the ceiling, not current SAN (55/55 → 55/57)"**. Install an Implant, `sanCost:5`
   (55/55). Grant 20 IP. `spendIP(ch, "restore", "sanCeiling", "", { count:2 })`.
   - `{ ok:true, cost:10 }`. `progression.sanBought 2`. `current 55, max 57, loss 2`. `chromeSan`: `back 2, cut 3, room
     3`. IP available 10.
   - The Journal's last line: `{ kind:"spend", amount:10, targetType:"restore", targetId:"sanCeiling", from:0, to:2 }`.
   - *Check: max = 60 − (5 − 2) = 57; before 55; loss 2.*
5. **"CH2b: points bought back outlive the part and serve the next (CHQ28)"**. From 4's end, remove the Implant.
   - `current 55, max 60, loss 5`. `sanBought 2`, `back 0`, `room 0`.
   - Install another Implant, `sanCost:3`: `current 55, max 59, loss 4`. `back 2, cut 1, room 1`.
   - *Check: take 0 → back min(2, 0) = 0, max 60, loss 60 − 55 = 5. Then take 3, back 2, max 59, loss 4.*
6. **"CH2b: a restorative Frame takes half, rounded down, at least 1; its Mods take full; an Implant can't be
   restorative"**. Each case on a fresh character, at 60/60:
   - Frame, arm, left, `modSlots:2`, `sanCost:5`, `restorative:true` → `charge 2`, `why "restorative"`, max 58.
   - Frame `sanCost:1`, restorative → `charge 1`, max 59.
   - Frame `sanCost:0`, restorative → `charge 0`, max 60.
   - Frame `sanCost:5`, restorative, plus a Mod in it, `sanCost:2`, `modSlots:1` → take 4, max 56.
   - Implant `sanCost:3`, `restorative:true` → stored `restorative:false`, `charge 3`, max 57.
   - *Check: floor(5/2) = 2; max(1, floor(1/2) = 0) = 1; 0 stays 0; 2 + 2 = 4; the Implant's category isn't restorative.*
7. **"CH2b: Cyber-Prophetical takes chrome's cost away (W127)"**. Hold `cyber-prophetical` (rank 1). Install an
   Implant, `sanCost:3`, and a restorative Frame, `sanCost:5`, at 60/60.
   - `current 60, max 60`. `take 0`, `free "Cyber-Prophetical"`. Rows' `charge 0`, `why "free"`. `derivedParts(ch,
     "SAN")` is `[]`.
   - `effectTagsFor("advantage", "cyber-prophetical")` is `[{ computed:true, text:"No Maximum SAN lost to chrome" }]`.
   - `ipCost(plain, "advantage", "cyber-prophetical")` is `{ ok:true, cost:100 }` (CHQ80 Default).
   - *Check: every charge 0, so take 0, no part.*
8. **"CH2b: the NCI costs its class, issued or bought, and a class change holds current SAN (CHQ14)"**.
   - At 60/60, install a Class I NCI → `58/58`, `charge 2`.
   - An **Enforcer** (EMP 6) at `setSanLost(ch, 10)` (50/60): `installIssued` → `current 50, max 58, loss 8`.
   - From there, `editCyberware(nciRid, { class:"class-iii" })` → `current 50, max 57, loss 7`.
   - *Check: Class I costs 2, Class III 3. Issued: before 50, max 58, loss 8. Class change: max 57, loss 7.*
9. **"CH2b: removing a Frame gives back its Mods' cost too (CHQ30)"**. Frame `sanCost:4`, `modSlots:3`; a Mod
   `sanCost:2`; a Feature `sanCost:1`. At full: 53/53. Remove the Frame.
   - `current 53, max 60, loss 7`. `take 0`. `cyberware` is `[]`.
   - *Check: 4 + 2 + 1 = 7; before 53; loss 60 − 53 = 7.*
10. **"CH2b: editing a SAN cost holds current SAN (CHQ83)"**. Implant `sanCost:3` at 57/57. `editCyberware(rid, {
    sanCost:1 })`.
    - `current 57, max 59, loss 2`.
    - Edit `restorative:true` on a Frame `sanCost:4` at 56/56 → `56/58, loss 2`.
    - *Check: max 59, before 57, loss 2. Frame 4 → 2, max 58, loss 2.*
11. **"CH2b: chrome stops at the floor, and buy-back sells only what cut (CHQ88)"**. EMP 3 (30). A Frame `sanCost:20`
    and an Implant `sanCost:3`.
    - `chromeSan`: `take 23, charged 20, cut 20, room 20`. `max 10`.
    - Buy back 1 (5 IP): `max 11`. `room 19`.
    - With Minor Insanity rank 3 (−15) at EMP 6 and 40 points of chrome: `pre 45, charged 35, max 10`.
    - *Check: 30 − 10 = 20 room under the floor; min(23, 20) = 20. Back 1 → cut 19 → 11. 60 − 15 = 45; min(40, 35).*
12. **"CH2b: buy-back refusals"**.
    - No chrome: "Chrome hasn't lowered your Maximum SAN."
    - All bought back (4's character with `sanBought 5`): "Everything chrome took is bought back."
    - `count:4` with `room 3`: "Only 3 can be bought back."
    - 4 IP: "Not enough IP (need 10)."
    - `count:0`, `1.5`, `"2"`: "Choose a whole number of points."
    - Every refusal writes nothing: `progression`, `trackers` and `cyberware` deep-equal before and after.
13. **"CH2b: migrate keeps sanBought in range and restorative on a Frame only"** (in `hostile.test.mjs`).
    - `sanBought`: `3` → 3, `"4"` → 4, `2.7` → 2, `-1` → 0, `NaN` → 0, `true` → 0, `"x"` → 0, `{}` → 0, `1000` → 95,
      missing → 0.
    - `restorative:true` on an Implant, Upgrade, Mod, Feature → `false`. On a Frame → `true`. `"yes"` on a Frame →
      `false`.
    - A 0.43 file with chrome and a loss keeps its loss as stored (CHQ84).
14. **"CH2b: the System Failure target follows Maximum SAN at full"**. At 60/60, install a Class II NCI and set its
    `integrating` to 0 (NSB 10).
    - `sanState` 58/58, and `systemFailureCheck(ch).target` is 68.
    - Install an Implant `sanCost:3`: 55/55, target 65.
    - *Check: Class II takes 2, so 58 + 10 = 68. The Implant takes 3 more: 55 + 10 = 65.*

In `tests/smoke-sheet-play-loadout.test.mjs` (or a new `smoke-sheet-chrome-san.test.mjs`, the builder's call by
shard balance):

15. **"CH2b: Loadout says what chrome takes"** (rewrites CH2a's "a part's SAN cost is shown, and is only its cost").
    Example 6's restorative Frame with its Mod, plus an Implant `sanCost:3`, one point bought back.
    - `[data-cysan]` reads "Chrome takes 7 Maximum SAN · 1 bought back. Buy it back with IP on Progression."
    - The Frame's row has "SAN cost 5 · takes 2 (restorative)", the Mod's "SAN cost 2", the Implant's "SAN cost 3".
    - A part with a blank cost reads "No SAN cost".
    - Print's Cybernetics page has "SAN cost 5 (takes 2)".
16. **"CH2b: the dialog shows the book's guide and offers Restorative only for a Frame"**. Open **Add your own part**.
    - With Implant chosen: the SAN cost placeholder is "1, 2 or 3", and the Restorative tick is hidden.
    - Choose Frame: "Roll 1d4 or 1d6", and the tick is shown.
    - Choose Mod: no placeholder, and the tick is hidden.
17. **"CH2b: an install's Undo label names the move, and one Undo puts it back"**. Install the Implant `sanCost:3` at
    50/60 through the dialog.
    - The Activity Log's top entry ends ", Maximum SAN 60 → 57".
    - Trackers reads `50 / 57%`, and the Max line reads "EMP 6 × 10 = 60% − 3 Chrome → 57%".
    - Undo: no row, `50 / 60%`, loss 10.
18. **"CH2b: Restore buys back Maximum SAN, and the Journal says so"**. Example 4's character before the buy.
    - Progression shows **Restore**. Its dialog has a **Maximum SAN** row: sub "Chrome took 5 · In Downtime", max 5.
    - Set 2 and press **Buy back 2 · 10 IP**.
    - Trackers reads `55 / 57%`. The IP Journal's top line is "Bought back 2 Maximum SAN".
    - Focus is on the row's input.
    - With everything bought back and nothing lost, **Restore** is gone.
19. **"CH2b: Cyber-Prophetical's chip is computed"**. The trait list shows "No Maximum SAN lost to chrome" with the
    computed style, and no player note.

## 11. Tests beyond the examples

- **Totality.** `chromeSan`, `chargeOf`, `chromeHold`, `ipCost`'s `"sanCeiling"` and `spendIP`'s branch return their
  empty shape or a refusal on `null`, `{}`, a character with no `progression`, no `trackers`, no `cyberware`, and each
  of example 13's junk files. `derived` and `sanState` stay total.
- **Mutations** (each restored by copying the saved file back, never with `git checkout`). Each names the examples
  that kill it, recomputed from §8. At full SAN, holding and not holding give the same numbers, so the killing case
  starts below full:
  - M1: `installCyberware` skips the hold → **example 1** (current 47, not 50). Example 2 does **not** kill it.
  - M2: `removeCyberware` skips the hold → **examples 3 and 9** (65/65 and 60/60, not 60/65 and 53/60).
  - M3: `installIssued` skips the hold → **example 8's Enforcer case** (48/58, not 50/58). Its 60/60 Class I case
    doesn't kill it.
  - M4: `editCyberware` skips the hold → **example 8's class change** (49/57, not 50/57) and **example 10** (59/59,
    not 57/59).
  - M5: `spendIP`'s `"sanCeiling"` skips the hold → **example 4** (57/57, not 55/57).
  - M6: restorative rounds up (`ceil`) → **example 6's `sanCost:5` case** (3, not 2). The `sanCost:1` case doesn't
    kill it.
  - M7: restorative drops the minimum of 1 → **example 6's `sanCost:1` case** (0, not 1).
  - M8: `cyRow` keeps `restorative` on any category → **example 6's Implant case** (stored `true`, charge 1, not 3)
    and **example 13**'s restorative cases. `cyRow` is the only place that ties the tick to the category: `chargeOf`
    halves any stored `restorative: true`, because every reader's rows have been through `cyRow`.
  - M9: `back` is `bought`, not `min(bought, charged)` → **example 5** (62 after removal, not 60).
  - M10: `charged` ignores the floor (`take`, leaving it to `modFloor`) → **example 11's buy-back** (still 10 after
    buying 1, not 11).
  - M11: `chargeOf` ignores `chromeSanFree` → **example 7** (55/55, not 60/60).
  - M12: `chargeOf` skips the NCI → **examples 8 and 14** (60, not 58).

  Before trusting a mutation, check whether a second path covers its line. Report any mutation an example doesn't
  kill.
- **The O1 guard:** a direct `ch.trackers.san.loss =` in `chromeHold` fails it. Mutation-test that once.
- **"Nothing else moves":** CH4's snapshot script, taken on `main` in a scratch worktree with its own `npm ci`, over
  `tests/character-fixtures.mjs` and the sample. Compare `statTable`, `baseStatTable`, `derived`, `health`, every
  `skillLine`, `tolLeft`, `chromeRun`, `sanState`, `ipState`, `resolveReset({})` and `archPanels`. They must be
  identical for every character without chrome. For a character with chrome, only `derived.SAN`, `sanState` and the
  System Failure target may move, and by exactly the charges.
- **Voice:** `voice.test.mjs` passes on every new string. No "TBD", no flag id.
- **Architecture:** no archetype or trait id in the new code. Cyber-Prophetical is read through `chromeSanFree`, and the
  restorative category through its data key.
- **Phone check:** the dialog and Restore rows at 375px, on `main` and on the branch.

## 12. Steps

1. `git submodule update --init private`, then `npm run test:fast`.
2. Take the "nothing else moves" snapshot on `main` (§11).
3. Write §10's engine examples and show them failing on `main`.
4. Data: the category keys, `sanParts`, `ip.restore.sanCeilingPerPoint`, `effectTags.chromeSanFree`,
   Cyber-Prophetical's grant (and, on CHQ80 Default, its flag off and the comment at 1337), then the game data bump.
   `npm run test:fast` (the data-key guard will fail until step 5 reads them; that's expected mid-step).
5. Engine:
   - `newCharacter`'s `sanBought` and `migrate()`'s step (schema 0.44), and `cyRow`'s restorative rule;
   - `chargeOf`, `chromeSan`, `derived` and `derivedParts`, `chromeHold` in the five writers;
   - `ipCost` and `spendIP`'s `"sanCeiling"`;
   - `cyberware`/`nci`'s `charge`, and `effectTagsFor`.

   Update the schema literals and regenerate the sample (`node tools/sample-table.mjs`). `npm run test:fast`.
6. UI (`sheet.js`):
   - Loadout's line and rows, and the dialog's hint and tick;
   - the Undo labels;
   - print;
   - the Restore row, its opener and handler, and the Journal line.

   Then `npm run test:fast && npm run test:sheet`.
7. The rest of §10 and §11. `npm run test:sheet && npm run test:table`.
8. **The walkthrough, in the dev preview** (`shadows-dev-preview`, seeded through localStorage, then **Open sheet**).
   See each step happen; don't assume it:
   - §10's character at 50/60:
     - install an Implant at 3: Trackers 50/57, the Max line naming Chrome, the Undo label;
     - Undo;
     - at full, a restorative Frame at 5 with a Mod at 2: 56/56, and each row's "takes";
     - remove the Frame: 56/60, and both parts gone.
   - Buy back 2 on Progression: the row, the IP, the Journal line, 55/57. Then remove the part, and see the row
     disappear and the points stay (CHQ28).
   - The dialog: the hint per category, the tick on a Frame only.
   - An Enforcer's **Install your Interpreter's NCI**: 2 off the maximum.
   - Cyber-Prophetical (taken in the wizard): chrome takes nothing, and the chip and section line say so.
   - EMP 3 with 23 points of chrome: Maximum SAN 10, and buying 1 raises it to 11.
   - **A GM seat** (the sample, `?gm=on`): Hollis Reyes reads 38/38, and nothing on the seat writes.
   - Print preview of the Cybernetics page.
   - All at desktop and 375px, light and dark.

   Then `npm run phone-check` on `main` and on the branch.
9. Decisions N and N+1, INDEX, F5's three edits (CHQ80), SCHEMA §3, `CHANGELOG.md`, `npm run changelog`, the app
   bump, STATE, the plan's CH2b row and its §3 `sanRolled?` line, W127 marked built, the log, and `shipped.md`.
10. `npm run verify` in **one foreground call**. Quote its exit code and `# fail` line in the PR.

## 13. Stop and ask

**Stop and ask the conductor** if:
- Any test outside the expected breaks fails for a reason the order doesn't cover.
- Anything but `sanSetLost` would write `trackers.san.loss`.
- A chrome writer seems to need its hold before the write can be refused, or a hold seems to need anything but the
  current SAN taken before the write.
- `derived` and `chromeSan` can't share one helper for `pre` without changing a character with no chrome.
- The snapshot moves for a character without chrome, or by anything but the charges for one with it.
- The sample table changes in anything but Hollis Reyes's SAN, `sanBought` on each character, and the two stamps.
- A hint can't be quoted from 0470's *SAN on Install*.
- A frame differs in `phone-check` on the branch and not on `main`.

**Expected breaks (not stops; update them in the same change):**
- the `"0.43"` schema literals;
- the regenerated sample table;
- the version literals the app bump moves;
- the game data literals its bump moves;
- `docs.test.mjs`'s pin of SCHEMA §3;
- CH2a's "a part's SAN cost is shown, and is only its cost", rewritten as example 15, not deleted;
- any test asserting Cyber-Prophetical's refusal, its `flagged`, or its `rule` chip (227's tests name it; grep
  `cyber-prophetical` in `tests/`);
- any CH2a–CH4 test asserting `derived(ch).SAN` or a SAN number on a character with chrome that has a SAN cost or an NCI.
  The builder lists each in the PR with its old and new number, recomputed.

## 14. Close-out

Follow the `close-the-session` skill for **Rule or shape**:
- Decisions N and N+1 with their INDEX lines under the topic that holds 347–353. No supersession marks; say in the PR
  which Touches lines were checked (§3).
- F5 closed in its §5 row and INDEX §2 line, and `flagged` off on Cyber-Prophetical (CHQ80 Default).
- `CHANGELOG.md` under `## [Unreleased] — app 0.104.0`, in player voice, then `npm run changelog` and `npm run bump --
  0.104.0`. The lines:
  - "- **Chrome costs Sanity.** Each part you install lowers your Maximum SAN by its SAN cost, and your NCI by its
    class's. Your current SAN stays put unless it's now over the top. A restorative Frame costs half. Take a part out
    and the ceiling comes back."
  - "- **Buy your ceiling back.** Restore on Progression buys back Maximum SAN that chrome took, 5 IP a point."
  - "- **Cyber-Prophetical works.** Chrome takes no Maximum SAN, and IP buys it in play."
  - **Check every CH2a–CH4 line** under the heading against this order: a line saying the SAN cost is shown but doesn't
    count yet is now wrong. Fix it in the same change (CH4's build miss).
- Character schema 0.44 and SCHEMA §3. Game data bumped by hand (`meta.gamedataVersion`).
- STATE rewritten where it names CH2b. The plan's CH2b row marked built, and its §3 `sanRolled?` amended. A log entry
  and a `shipped.md` row. W127 marked built, and W90's Plan line names CH2b as built.
- **PR title:** `CH2b: Chrome costs Sanity (Decisions N, N+1)`.
- **PR body:** the template's sections, plus:
  - **The strings, as they render** (every string §9 marks).
  - **The walkthrough, done** (step 8's list, each item with what was seen, the GM seat included).
  - **Where the order didn't fit** (empty is fine).
  - The expected breaks, each with its old and new number.
  - The phone-check comparison with `main`.

**Review checklist** (each line says where to look):
- **§10 against §8**, field by field: each example's max, current and loss recomputed by hand, and each mutation's
  killing example recomputed.
- **In the engine:** every writer in §5's first table holds current SAN after a successful write and not after a
  refusal, and none writes the loss but through `setSanLost`. `grep -n "chromeHold"` lists exactly five callers.
- **In the engine:** `derived` and `chromeSan` read one `pre`, and a character with no chrome is unchanged (the
  snapshot).
- **In the engine:** no trait or archetype id; `chromeSanFree` and the category's `restorative` are read from data.
- **In `migrate()`:** example 13's cases, plus one junk value per field of the reviewer's own.
- **In the preview:** step 8's walkthrough, at desktop and 375px, including the GM seat and the buy-back after removal.
- **In the data:** each hint is 0470's words. Cyber-Prophetical's description is the book's, unchanged.
- **In the ledger:** F5's three edits agree, and N and N+1 are within 350 words with full Touches.
- **In `CHANGELOG.md`:** no CH2a–CH4 line contradicts chrome now costing Maximum SAN.
- **In the diff:** nothing outside §7's limits.
- **Versions:** the app moved a minor, the schema moved, and game data moved once.
- **The sample table's diff** is only Hollis Reyes's SAN, `sanBought`, and the two stamps. The "nothing else moves"
  diff is empty for characters without chrome.

## 15. Handing it over

The two prompts in `WORK-ORDERS.md` with this order's path, `docs/plans/cybernetics/CH2b-chrome-costs-sanity.md`, and
these traps:
- **Maximum SAN is computed; only the loss is stored.** Never write a charge, a maximum or a "SAN taken" into the
  character. `sanBought` is an input: points paid for.
- **Hold current SAN in one line, after the write:** `setSanLost(ch, max − min(max, before))`. Never a direct write
  (the O1 guard), and never before a refusal.
- **At full SAN, holding and not holding look the same.** Test every writer below full (§11's mutations).
- **Five writers hold:** install, the Interpreter's install, edit, removal (a Frame with its Mods), and the buy-back.
  A trait change doesn't (CHQ79).
- **Restorative is a Frame's**, read from the category's data key, never `"frame"` in code.
- **The floor is 331's.** Chrome's cut stops at 10, and only what cut can be bought back (CHQ88).
- **Cyber-Prophetical is a grant** (`chromeSanFree`), read through `traitGrants`, never its id.
- **Every new stored field gets its own hostile case** (CH3's `uses` miss).
- **New UI goes in `sheet.js`**, CSS in `shadows.css`. Nothing in `gm.js` or `shared.js`.
- **The walkthrough is a step, not an extra**, and it includes a GM seat and a buy-back after a removal.
