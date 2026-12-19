# Work order CH5: Maintenance and Rejection

**Plan:** [cybernetics](../cybernetics.md), session CH5. Draws on the plan's §2 (*Maintenance and Rejection*, *Where the
work is done*, *Integration*), its principle that playtest rules are labelled as playtest rules (§1), §3's `rejected?` on
a row, and Ken's CHQ15 ("Build them, to playtest") and CHQ29 (a chopshop install's −2 on its first Maintenance). It
builds:
- Maintenance as a Downtime Cybernetics check the player marks Passed or Failed;
- the combat trauma that makes Rejection due;
- Rejection's BOD check, offered when a session is logged;
- the Rejected mark on a part;
- Cyber Psion skipping both.

**Status:** **Approved by Ken 2026-12-19**, in the conductor session ("Approve it, all defaults"): CHQ89–CHQ98 all
Default. Drafted 2026-12-19 by Claude (Opus), CH2b's reviewer, from `main` with PR #491 merged.
**Branch:** the builder's own, cut from `main`.
**Runs beside:** nothing. CH6 waits on Ken's catalog.
**Tier:** Rule or shape, with a **character schema bump**:
- stored inputs: a row's `rejected` and `postOp`, and `trackers.chrome.trauma`;
- rules: Maintenance's effects, and Rejection's check at a logged session;
- a computed grant: Cyber Psion's;
- data: the check's numbers, which move game data.

**Pre-flight:** against `acf4588` (`origin/main`, 2026-12-19, CH2b merged), with `private/` mounted. The probe script
is in the PR thread's notes, not committed. Findings:
- **Nothing tracks Maintenance, trauma or Rejection.** `cyRow` (`engine.js:5505`) keeps no such key. `trackers.chrome` is
  `{ on, billed, uses, aux, auxTH, emsSpent, timers }` (`chromeExtras`, `5599`). The plan's §3 lists `rejected?`; nothing
  reads it.
- **A chopshop install is visible on the row**: `shop: { name, chopshop:true, discount }` (`cyShop`, `5497`). Its
  Integration window is one session longer: a chopshop Implant installs at `integrating: 2`, against 1 from a clinic
  (`cyIntegration`, `5766`; `cyberwareRules.chopshop.window: 1`). `shop` is in `CY_EDITABLE` (`5792`), so an edit can
  turn chopshop on or off after the install.
- **Integration already has two Downtime paths.** `logSession` (`4378`) takes 1 off every count through `integrate`
  (`6082`). CH3's `calibrateCyberware` (`6092`), behind **Calibrated in Downtime** on a part, takes 1 off one part. It
  doesn't roll and doesn't show the check (Decision 11). Probe: a chopshop Implant at 2 → calibrate → 1 → log a session
  → 0.
- **The three traumas each have one writer:**
  - Massive Damage: `applyHit` (`2115`) writes `t.massiveLevels = p.massiveLevels`; a level is lost when that rises
    above `hlState(ch).massive`.
  - System Failure: `systemFailure` (`6194`) returns early on `held` and writes the Break otherwise. CH4's EM pulse at
    0 EMS opens the same check, so the same writer.
  - A chopshop install: `installCyberware` (`5777`).

  The other writers of `massiveLevels` aren't trauma: healing (`3449`, `3969`, `4359`), Admin, and the GM's seat
  stand-ins (`12614`, `12670`), which are read-only copies.
- **`logSession` never refuses.** It returns `{ ok:true, trained, stopped, chromeOff, integrated, timersEnded }`, and every
  CH3/CH4 test calls it bare. It ends every System Failure timer (`timersEnded`), so DeSync is gone by Downtime.
- **Log a session is an inline form on Progression** (`logSessionHtml`, `sheet.js:2408`; its handler `5908`), not a
  dialog. **Log session** is disabled until hours or IP are typed, with a why line (`data-seswhy`).
- **Fried parts can't come back.** Decision 353's *Rejected* refused un-frying ("Undo and Remove cover a mistake",
  CHQ75), and its *Revisit if* names "CH5's Maintenance restores fried hardware". 0470: Maintenance "restores damaged or
  offline components".
- **Cyber Psion is a Major with no `grants`** (`shadows-data.js:4175`): `benefit` text only. Majors are grant sources:
  `grantSources` reads `majorTakenIds` (`engine.js:323`), so `traitGrants(ch, type)` sees a Major's grant as
  `chromeSanFree` is seen on Cyber-Prophetical.
- **The Maintenance Kit is gear**: `equipment` › `cybernetics-maintenance-kit` (`shadows-data.js:4845`); a carried one is a
  `ch.gear` row `{ id, qty }`. Its `notes` say "+5 Cybertech, reduces rejection".
- **The Cybernetics Skill** is `skills` › `cybernetics` (`763`). At rank 0, `skillLine` gives `{ rank:0, trained:false, …
  }`.
- **Help:** 0470's Lexicon has a **Rejection** line (line 55) and no Maintenance line. `gameTerms` is at `1251`.
- **The GM seat** draws the sheet's own markup inside `inertSheet` (`gm.js:5040`): every control is disabled and nothing
  writes (CH2b's review saw that, Restore included).
- **No released file holds chrome.** CH2a–CH2b sit under `[Unreleased] — app 0.104.0`.
- **Exact-shape tests** pin `trackers.chrome` at seven keys (`engine.test.mjs:17727`, `17748`, `17797`;
  `hostile.test.mjs:2113`, `2133`). This order keeps `trauma` off the stored object while it's empty, so they hold.

**Carried over** (CH2b's review, PR #491):
- **The order's misses:**
  1. §5's sweep missed a writer, the wizard's `installIssued` at the lock (`wizard.js:1341`). It was harmless. **§5 here
     greps `wizard.js`, `gm.js` and `shared.js` writers too**, and lists the GM seat's stand-ins as non-writers.
  2. The O1 guard caught a field write, not a whole-object one (closed in `1bc3699`). **Every guard §11 specifies names
     both forms**: `x.rejected =` and a row replaced whole; `trauma` written and `trackers.chrome` replaced.
  3. `hidden` on a `label.check` needed its own rule (`label.check[hidden]{display:none}`, now in `shadows.css:1686`).
     **This order's hidden parts list reuses that rule**; a new hidden element of another class gets its own.
  4. The order didn't say what the GM seat shows beside disabled controls. **§9 names it.**
- **The build's misses:** a usage limit mid-build. It resumed from a WIP commit and lost nothing. **phone-check fails on
  `main`** (18 stale frames in `tools/frame-fixture.json`, a separate fix), so §12 compares it with `main`. It doesn't ask
  for a pass outright.
- **Ken's answers on CH2b:** all defaults. F5 is closed.
- **Standing:**
  - **The sheet doesn't roll** (Decision 11). Maintenance and Rejection are Passed / Failed and Held / Failed.
  - **Store inputs, compute the rest** (constraint 7). The trauma, the Rejected mark and the first-check mark are
    stored; the Difficulty, the −2, the kit's +5 and the parts' price are computed.
  - **Undo is the correction** (CHQ56). Every write here is one commit.

---

## 1. Goal and Done when

A player whose chrome took combat trauma is asked, when the session is logged, how Downtime went: maintained (Passed
or Failed), or skipped and the BOD check made. A failed BOD check marks the hardware Rejected, and the part says so
until it's maintained. Maintenance can also be marked any time from Loadout. It shows its Difficulty and what moves
it, and it clears what the book says it clears. Both rules are labelled as being tried out. A Cyber Psion is never
asked.

**Done when:**
- Massive Damage taken, a System Failure that broke, or a chopshop install, each with chrome installed, makes Rejection
  **due**. Loadout says so. A Held System Failure doesn't.
- **Log a session** with Rejection due asks *Your chrome in Downtime*. **Log session** waits for an answer:
  - **Maintained** (Passed or Failed): runs Maintenance and asks no BOD check.
  - **Skipped, BOD check held**: clears the trauma.
  - **Skipped, BOD check failed**: marks the parts the player ticks Rejected, with chopshop parts still waiting for
    their first check ticked already.
- Loadout's **Maintenance** shows "Cybernetics check, Difficulty 15", or 20 with the reasons; "−2" while a chopshop part
  waits for its first check; "+5 with a Cybernetics Maintenance Kit", with "you carry one" when it's carried; and the
  Cybernetics rank. **Passed** and **Failed** both:
  - clear the trauma;
  - clear every Rejected mark and first-check mark;
  - un-fry every Fried part (CHQ90);
  - take 1 off every Integration count.

  **Failed** also says what it cost: "Twice as long, or parts for Ç{10% of the price paid}".
- A Rejected part reads **Rejected: −1 to checks using it** on Loadout, in the Chrome popover and in print.
- With Cyber Psion, no Maintenance, no due line, no Downtime question and no Rejected mark shows. Loadout says "Your
  chrome needs no Maintenance: Cyber Psion."
- The playtest note shows on Loadout's Maintenance line and in the Downtime question.
- Help has **Rejection** in the book's words.
- A hostile `rejected`, `postOp` or `trauma` comes out of `migrate()` safe.

## 2. Tier, versions, numbers

- **Tier:** Rule or shape.
- **Character schema:** **0.44 → 0.45** (the next free schema version on `origin/main` when built), with a `migrate()`
  step (§8).
- **App:** **minor**, 0.104.0 → 0.105.0 (`npm run bump -- 0.105.0`), with `CHANGELOG.md` lines and `npm run changelog`.
  No feature switch (CHQ42).
- **Game data:** **a bump** (0.71 → 0.72). It adds `cyberwareRules.maintenance` and `cyberwareRules.rejection`, Cyber
  Psion's grant, `effectTags.chromeUpkeepFree` and a `gameTerms` row.
- **Table and pack schemas:** no change.
- **Decisions:** one, **N** (the next free number on `origin/main` when built; 356 as of `acf4588`), drafted in §3.
- **Flags:** none opened or closed.
- **Wishes:** W90's Plan line names this order (this PR), and the build marks it built.

## 3. Decision, drafted in full

```
N. **Maintenance and Rejection, as playtest rules: combat trauma makes Rejection due, Log a session asks how Downtime went, Maintenance clears what the book says whether it passed or failed, and Cyber Psion skips both.**
     *2026-12-19 · Ken + Claude · Touches: trackers.chrome.trauma, cyberware[].rejected, cyberware[].postOp, chromeExtras, cyRow, applyHit, systemFailure, installCyberware, logSession, maintainCyberware, Engine.chromeUpkeep, integrate, calibrateCyberware, cyberware[].spent, cyberwareRules.maintenance, cyberwareRules.rejection, chromeUpkeepFree, Cyber Psion, effectTags, gameTerms, Log a session, Loadout's Cybernetics section, cyPartHtml, the Chrome popover, print's Cybernetics page, Decision 11, Decision 347, Decision 349, Decision 352, Decision 353, CHQ15, CHQ29, CHQ89–CHQ98*
     - **Decided:** Massive Damage, a System Failure that broke and a chopshop install each add their cause to `trauma` while chrome is installed. Log a session with trauma asks: maintained (Passed or Failed), or skipped and the BOD Essence Check (TN 8, TH 1) held or failed. A fail marks the ticked parts `rejected`. Maintenance, from there or Loadout, shows Difficulty 15 (20 for chopshop, Fried or DeSynced hardware), −2 before a chopshop part's first check, +5 with the kit. Passed or Failed, it clears trauma, `rejected`, `postOp` and Fried, and takes 1 off Integration; Failed says its cost. Rejected is told, not applied. A `chromeUpkeepFree` grant (Cyber Psion) skips both. A playtest note shows.
     - **Why:** 0470's *Routine Maintenance* ("Results scale rather than gate") and *Rejection*; CHQ15, CHQ29.
     - **Rejected:**
       - Gating the effects on Passed: failure costs time or parts (CHQ89).
       - Applying Rejected's −1: only a Condition reaches a check (CHQ91).
       - Rejecting every part: the book says "the affected hardware" (CHQ92).
       - Folding Calibrate in: 0470 gives it its own check (CHQ94).
       - Reading trauma from the Activity Log: labels aren't data.
     - **Replaces:** Decision 353 in part (Maintenance un-fries; its *Revisit if* named this). Extends 347 (a chopshop install's first check), 349 (logSession's Downtime) and 352 (a Break is trauma).
     - **Revisit if:** 0470 leaves TRY THIS OUT; Deighton names which hardware a trauma affects; checks learn to read a part.
     - **Built:** app 0.105.0, game data 0.72, schema 0.45, PR (this one), log entry.
```

**Supersession marks:** **Decision 353 in part**, if CHQ90 is Default. Mark its entry `→ **Superseded in part by Decision
N**: Maintenance restores a Fried part (CH5).` and its INDEX line `→ **superseded in part by N**`. 347, 349 and 352 are
extended, not overridden. If CHQ90 is answered No, drop the mark and the "and Fried" from *Decided*.

The builder counts N with `docs.test.mjs`'s own rule (supersession marks excluded) and keeps it within 350 words,
trimming *Rejected* before *Touches*. It is 339 as drafted, with *Built* still to fill: there is little room, so
the builder counts it after filling *Built*.

**Searched** (`CLAUDE.md`, *Search before you propose*): Touches lines for `logSession`, `integrate`,
`calibrateCyberware`, `trackers.chrome`, `systemFailure`, `applyHit`, `massiveLevels`, `cyberware[].shop`, `chopshop`,
`spent`, `Cyber Psion`, `grantSources`, `effectTags`, `gameTerms` and `Session Log`. Hits: 228 (the Session Log's
hours; untouched), 347, 349, 350 (a part's grants; untouched), 352 and 353. Only 353 is overridden, in part (above).

## 4. Questions for Ken

Each has a default, and an unanswered question means Default. Where I'd push for an option other than the default, I
say so.

| # | Question | Default |
|---|---|---|
| CHQ89 | A **Failed** Maintenance check. 0470: "Results scale rather than gate". Failure means "twice as long or … parts costing 10% of the hardware's list price". | **Failed does what Passed does, and says the cost**: "Twice as long, or parts for Ç{10% of the price paid}" (the rows' stored `price`, since the sheet has no list price until CH6). No Çredits are taken: Loadout doesn't spend Çredits for chrome yet. *The alternative:* a Failed check changes nothing but still counts as Maintenance for the Rejection check |
| CHQ90 | Does Maintenance un-fry a part an EM pulse fried? 0470: success "restores damaged or offline components". Decision 353 refused a manual un-fry, and its *Revisit if* names this | **Yes**: Maintenance clears `spent` on every Fried part. Offline parts need nothing: logging a session already ends every timer |
| CHQ91 | Rejected's "−1 to all checks using the affected hardware" | **Told, not applied.** The part, the Chrome popover and print say "Rejected: −1 to checks using it". Only a Condition's penalty reaches a check today (CHQ73), and the sheet can't tell which checks use a part. *The alternative:* −1 on the Skills a part's own bonus names (Decision 350), which misses every other check that uses it |
| CHQ92 | Which hardware a failed BOD check rejects | **The player ticks it.** The question lists every installed part and the NCI, with chopshop parts still waiting for their first check ticked already. At least one tick is needed. *The alternative:* everything installed, which is harsh after a chopshop install of one part |
| CHQ93 | Where Maintenance is marked | **Both:** Loadout's **Maintenance** (any time: Downtime isn't something the sheet knows, CHQ85), and the Downtime question when a session is logged with Rejection due |
| CHQ94 | CH3's **Calibrated in Downtime**, beside Maintenance, which also takes 1 off Integration | **Keep both.** 0470 gives calibration its own check, under *Integration*. Maintenance takes 1 off every integrating part; Calibrate takes 1 off one. Doing both in one Downtime is the table's call |
| CHQ95 | What counts as combat trauma | **A Massive Damage hit that removes a Health Level, a System Failure Break (any row, Spike Cleared included; Held isn't), and a chopshop install**, each only while chrome is installed. An Admin correction and an edit that turns on chopshop after the install don't count |
| CHQ96 | Difficulty 20's "combat-damaged, DeSynced, or chopshop-installed hardware" | **20 while any installed part is chopshop-installed, Fried, or DeSynced by a live timer**; else 15. The dialog names which. Rejected alone stays 15: 0470 clears it with "a successful Maintenance check (Difficulty 15)" |
| CHQ97 | Log a session with Rejection due | **The form asks, and Log session waits for an answer**, as it waits for hours or IP. *The engine* takes the answer as `downtime`. A call without one keeps the trauma for the next session, so existing callers don't break |
| CHQ98 | Help (CHQ67) | **One row, Rejection**, quoted whole from 0470's Lexicon. 0470 has no Maintenance line |

## 5. The assumption sweep

Found by grepping `trackers.chrome`, `chromeExtras`, `chromeSet`, `cyRow`, `cyNormList`, `CY_EDITABLE`, `shop`,
`chopshop`, `integrating`, `integrate(`, `calibrateCyberware`, `logSession(`, `systemFailure(`, `applyHit(`,
`massiveLevels`, `spent`, `offline`, `chromeOffline`, `grantSources`, `traitGrants`, `effectTagsFor`, `cyber-psion`,
`maintenance-kit`, `ch.gear`, `gameTerms`, `data-seslog`, `inertSheet` and `"0.44"` in `src/` (engine, data, **and
every `src/ui/` file, `wizard.js`, `gm.js` and `shared.js` included**), `tests/` and `tools/`. **The builder greps again
at its own `main`** and adds a row for anything new.

**Every writer of what CH5 reads or adds:**

| Writer | What it changes | After |
|---|---|---|
| `applyHit` (`engine.js:2115`) | `massiveLevels` | Adds `"massive"` to `trauma` when it rises and a non-catalog row is installed (CHQ95). Through `chromeSet` |
| `systemFailure` (`6194`) | Timers, Conditions, Aux damage | Adds `"failure"` on a Break, not on Held. The EM pulse's check is this writer |
| `installCyberware` (`5777`) | Adds a row | With `shop.chopshop`, stores `postOp: true` on the row and adds `"chopshop"` |
| `installIssued` (`5855`), and the wizard's lock call (`wizard.js:1341`) | The Interpreter's NCI | **Unchanged**: issued, never chopshop |
| `editCyberware` (`5793`) | Any `CY_EDITABLE` key, `shop` included | **Unchanged code.** `rejected` and `postOp` aren't editable and survive an edit, through `cyStore`/`cyRow`. Turning chopshop off drops `postOp` (`cyRow` keeps it only on a chopshop row). Turning it on adds neither mark (CHQ95) |
| `removeCyberware` (`5825`) | Removes rows | **Unchanged**: the marks go with the row. `trauma` stays: the event happened |
| `calibrateCyberware` (`6092`) | One part's `integrating` | **Unchanged** (CHQ94) |
| `emPulse` (`6263`) | `spent` | **Unchanged.** Maintenance is the new writer that clears it (CHQ90) |
| `logSession` (`4378`) | Sessions; chrome off, timers ended, `integrate` | Gains `s.downtime` (§8). With trauma, resolves it, or keeps it when there's no valid answer (CHQ97) |
| **New:** `maintainCyberware` | `trauma`, `rejected`, `postOp`, `spent`, `integrating` | §8 |
| `migrate()` → `cyNormList` (`7758`), `chromeExtras` | Normalizes | `cyRow` keeps `rejected: true` on a custom row (a part or the NCI) and `postOp: true` on a chopshop row. `chromeExtras` keeps `trauma` from the data's ids, deduped, in data order, **only when non-empty** |
| `chromeSet` (`5941`), and every `ch.trackers.chrome = { …chromeExtrasOf(ch) … }` (`logSession`, `systemFailure`) | Rebuild `trackers.chrome` | They spread `chromeExtrasOf`, so they carry `trauma` with no change. **The builder greps every `trackers.chrome =`** and confirms each spreads it |
| GM seat stand-ins (`12606`, `12664`) | `massiveLevels` on a copy | **Not writers**: read-only copies, never saved |
| Undo | Any stored path | **Unchanged**: every write above is one commit |

**Every reader of what CH5 changes:**

| What | Today (where) | After |
|---|---|---|
| `Engine.cyberware(ch)` rows (`5671`) | `spent`, `offline`, … | Gain `rejected` and `postOp`, false under `chromeUpkeepFree` |
| `chromeRun(ch).parts` (`6013`) | `offline` | Gain `rejected` |
| `cyPartHtml` (`sheet.js:3377`) | Fried and offline chips | A **Rejected** chip (`data-cyrejected`) |
| The Chrome popover's part line (`sheet.js:1984`) | `offlineText` | Adds "Rejected: −1 to checks using it" |
| `cyberwareHtml` (`3409`) | The section | Gains the Maintenance block (§9) |
| `logSessionHtml` (`2408`) and its handler (`5908`) | The form | Gains *Your chrome in Downtime* while Rejection is due; the label's tail says the answer |
| `pCyberwarePage` (print) | Notes: Fried, Integrating, … | Adds "Rejected" |
| `effectTagsFor` (`engine.js:536`) | `chromeSanFree`'s branch | A `chromeUpkeepFree` branch the same way. **The builder checks whether any Major's grants render as tags** (grep the callers). If none do, the key is still read by this branch (135's guard) |
| `gameTerms` (`shadows-data.js:1251`) | CH3's and CH4's rows | Gains **Rejection** |
| The GM seat (`gm.js:5040`) | The sheet's markup, inert | **Unchanged code.** The note, the due line, the chips and a disabled **Maintenance** show; nothing writes (§9) |
| `versionCheck` | Skips what isn't IP-priced | **Unchanged**: nothing here is IP |

**Which guards read a value this changes?**
- The data-key guard (135): `maintenance`'s and `rejection`'s keys, the kit's `gear` and `bonus`, `effectTags.chromeUpkeepFree`
  and `playerNote` must each be read.
- The archetype-id guard: no id in code. Cyber Psion is read through `chromeUpkeepFree`, the kit through
  `maintenance.kit.gear`, and the Skill through `maintenance.skill`.
- `voice.test.mjs`: the playtest note says the rules are being tried. It names no flag, phase or "TBD" (constraint 9;
  the plan's §1 asks for the label).
- `hostile.test.mjs`: one case per new field (§10, example 12).
- The exact-shape `trackers.chrome` tests (pre-flight): unchanged, because `trauma` is absent while empty. **If the
  builder finds a reason to store it always, that's a stop** (§13).
- `docs.test.mjs`'s SCHEMA §3 pin.

**Where does each new line render?** Loadout's Cybernetics section (the Maintenance block, a part's chip); the
Maintenance dialog; Progression's Log a session; the Chrome popover; print's Cybernetics page; the Activity Log (Undo
labels); Help's Vocab; the GM seat (inert). **Where it doesn't:** Main's card faces, the strip, Trackers, the wizard,
the blank sheet.

**What text points at what this changes?**
- `cyberwareRules` comments naming Maintenance as later work, and the plan's §2 lines. The builder greps `Maintenance`
  and `Rejection` in `src/` and `docs/plans/cybernetics.md`.
- The kit's `notes` ("+5 Cybertech, reduces rejection"): **unchanged** (it's the catalog's text). "Cybertech" is the
  catalog's word; the dialog says "Cybernetics", 0470's Skill.
- Decision 353's Fried copy ("Fried") and its comment in `emPulse`: the comment gains "until Maintenance (Decision N)".
- `CHANGELOG.md`'s CH4 line on EM pulses ("fries unused single-use parts"): still true; §14 checks it.

## 6. Read first

- `CLAUDE.md`: constraints 7, 8, 9 and 10; *Versions* (character and game data rows); *Change tiers*; *Decisions*.
- `docs/SCHEMA.md` §3 (the character shape), §4 Decisions **11**, **135**, **347**, **349**, **350**, **352**, **353**.
- `private/crb/0470_Cybernetics.md`: *Integration* (216–226), *Where the Work Gets Done* (230–236), *Rejection and
  Maintenance* (270–286), the Lexicon's Rejection (55). `0412_Professional.md`'s Cyber Psion (508–516).
- `src/engine/engine.js`: `applyHit` (2115), `logSession` (4378), `cyRow` (5505), `chromeTimer`/`chromeExtras`
  (5576–5604), `cyberware` (5671), `installCyberware` (5777), `chromeSet` (5941), `chromeOffline` (5950), `chromeRun`
  (6013), `integrate`/`calibrateCyberware` (6082–6102), `systemFailure` (6194), `emPulse` (6263), `migrate()`'s
  cyberware line (7758).
- `src/ui/sheet.js`: `cyPartHtml`, `cyberwareHtml`, `cyCalHtml` and its handler (3356, 3586), `logSessionHtml` and its
  handler, the Chrome popover's part line (1984), `pCyberwarePage`.

## 7. Out of scope

- **No list price, no Çredits spent** (CH6 and later). The failure's cost is said from the price paid.
- **No immunosuppressants as gear.** 0470's "standard immunosuppressants" is part of the Maintenance that clears
  Rejection; the sheet doesn't stock them.
- **No Downtime clock.** The sheet doesn't know Downtime (CHQ85); Log a session is where it asks.
- **No regeneration** for Cyber Psion ("regenerate like biological parts") and no Addiction from it. Its existing Major
  text says them.
- **No change to** `calibrateCyberware`, the System Failure table, EMS, Integration windows, `gm.js`, `shared.js`,
  `wizard.js`, the blank sheet.
- **No applied penalty** for Rejected (CHQ91 Default).

## 8. The shapes

**On the character** (schema 0.45):
```
cyberware[i].rejected: true          // kept only when true, on a custom row (a part or the NCI). Absent otherwise.
cyberware[i].postOp: true            // kept only when true, on a row whose shop.chopshop is true. Absent otherwise.
trackers.chrome.trauma: ["massive" | "failure" | "chopshop"]   // kept only when non-empty: data ids, deduped, data order
```

**In the data** (all read by code):
```
cyberwareRules.maintenance: {
  "skill": "cybernetics",
  "difficulty": 15, "hardDifficulty": 20, "chopshopFirst": -2,
  "kit": { "gear": "cybernetics-maintenance-kit", "bonus": 5 },
  "partsShare": 10,
  "playerNote": "Maintenance and Rejection are rules the book is still trying out. Your GM may run them differently."
}
cyberwareRules.rejection: {
  "stat": "BOD", "tn": 8, "th": 1, "penalty": -1,
  "trauma": [ { "id": "massive", "name": "Massive Damage" }, { "id": "failure", "name": "a System Failure" },
              { "id": "chopshop", "name": "a chopshop install" } ]
}
effectTags.chromeUpkeepFree: "Chrome needs no Maintenance and never rejects"
milestones › cyber-psion: "grants": [ { "type": "chromeUpkeepFree" } ]   (its benefit and details unchanged)
gameTerms: { Rejection, quoted whole from 0470's Lexicon }
```
The builder checks every number against 0470 (270–286).

**`migrate()`, the step for schema 0.45:**
- `cyRow`: `rejected` is `true` only when the stored value is `true` and the row is custom. `postOp` is `true` only when
  stored `true` and `shop.chopshop` is true. Anything else drops the key.
- `chromeExtras`: `trauma` keeps strings that are a `rejection.trauma` id, deduped, in data order. It's omitted when
  that leaves none. A non-array is none.

**Engine.** Everything below is total. It returns, never throws, on any character `migrate()` can produce, and on
`null`.

`chromeUpkeepFreeName(ch)` (internal): the `name` of the first `traitGrants(ch, "chromeUpkeepFree")`, or `""`.

`Engine.chromeUpkeep(ch)`:
```
→ { show,       // locked, at least one non-catalog row, and not free
    free,       // the grant's source name, or ""
    note,       // maintenance.playerNote
    due,        // null, or { causes:[id], names:[name] } from trauma (null when free)
    check: { difficulty,          // hardDifficulty when any `hard` reason holds, else difficulty
             hard: [ "a chopshop part" | "Fried hardware" | "DeSynced hardware" ],   // each at most once
             chopFirst,           // chopshopFirst while any row has postOp, else 0
             kit: { bonus, held },// held: a ch.gear row with the kit's id and qty ≥ 1
             skill: { name, rank } },
    rejected: [ { rid, name } ],  // [] when free
    postOp: [ rid ],
    cost }      // round(Σ price × partsShare / 100) over rows with a price, or null when none has one
empty → { show:false, free:"", note:"", due:null, check:null, rejected:[], postOp:[], cost:null }
```
"DeSynced hardware" reads `chromeOffline`: a live limb timer covering an installed row.

`Engine.maintainCyberware(ch, { passed })`:
- Refusals, before any write:
  - not locked: "Chrome runs once the character is locked.";
  - no non-catalog row: "There's no chrome to maintain.";
  - free: "{free}: your chrome needs no Maintenance.";
  - `passed` not a boolean: "Say whether the check passed."
- Then, Passed or Failed (CHQ89):
  - `trauma` cleared, through `chromeSet`;
  - on every row, `rejected`, `postOp` and `spent` dropped;
  - `integrate(ch)` (1 off every count).
- `→ { ok:true, passed, integrated:[rid], restored:[rid], cleared:[rid], cost }`: `restored` were Fried, `cleared`
  were Rejected, and `cost` is `chromeUpkeep`'s, when `passed` is false.

**`logSession(ch, s)`**, after its existing writes:
- `s.downtime` is one of:
  - `{ maintained:"pass" | "fail" }`;
  - `{ rejection:"held" }`;
  - `{ rejection:"fail", rids:[rid] }`.
- With `free`: `trauma` cleared, and `downtime` ignored.
- `maintained` runs `maintainCyberware`'s effects (not its refusals), with or without trauma. A second `integrate`
  happens, which is the book's: the session's 1 and Maintenance's 1.
- `rejection:"held"` with trauma: `trauma` cleared.
- `rejection:"fail"` with trauma: `rids` filtered to installed custom rows. If any are left, each is marked
  `rejected:true` and `trauma` cleared. If none are left, nothing changes.
- With trauma and no valid `downtime`: `trauma` kept.
- The return gains `downtime: { maintained:null|"pass"|"fail", held:bool, rejected:[rid], kept:bool }`. `integrated`
  is the union of both passes.

**Trauma writes** go through one internal `chromeTrauma(ch, cause)`. It adds the cause when a non-catalog row is
installed and the cause isn't already there, through `chromeSet`. It's called by `applyHit`, `systemFailure` (Break)
and `installCyberware` (chopshop).

**Undo:** every write is one `commit`. One Undo restores the rows, `trackers.chrome` and the session together.

## 9. The UI

**Loadout › Installed Cybernetics**, below the parts, while `chromeUpkeep.show`:
- A `lo-sub` line with the playtest note (`data-cynote`).
- While `due`: "Combat trauma: {names joined}. Maintain your chrome in Downtime, or it's a BOD check when you log the
  session." (`data-cydue`).
- A **Maintenance** button (`data-cy-maint`). It opens a dialog:
  - "Cybernetics check, Difficulty {n}". When 20: " ({hard reasons joined})".
  - "−2: {name}'s first check after a chopshop install" for each `postOp` part, while any.
  - "+5 with a Cybernetics Maintenance Kit" (" · you carry one" when `held`).
  - "Your Cybernetics: rank {rank}. Rank 0 still rolls."
  - What it does: "It clears Rejection, brings Fried parts back and takes a session off Integration."
  - **Passed** and **Failed**. Failed's result line names the cost when `cost` is a number.
- Under Cyber Psion with chrome in: one line, "Your chrome needs no Maintenance: {free}." No button.
- A Rejected part: a chip **Rejected: −1 to checks using it** (`data-cyrejected`, the `chip pain` style the offline chip
  uses).

**Undo labels:**
- "Maintenance passed" or "Maintenance failed (twice as long, or parts for Ç{cost})";
- then, joined with "; ": "{names} integrate a session sooner", "{names} no longer Rejected", "{names} no longer Fried".

**Progression › Log a session**, while `due` and not free, a block above the button row (`data-sesdowntime`):
- Head: **Your chrome in Downtime**. Sub: "After {names joined}, going into Downtime without Maintenance is a BOD
  Essence Check, TN 8, TH 1." Then the playtest note.
- Four radios: **Maintained: passed** · **Maintained: failed** · **Skipped: BOD check held** · **Skipped: BOD check
  failed**.
- **Skipped: BOD check failed** shows a list of checkboxes, one per installed part and the NCI, with each `postOp` part
  ticked already. Under it: "Rejected hardware takes −1 to checks using it until it's maintained." The list is hidden
  otherwise, with `hidden` on its wrapper. A `label.check` already has its `[hidden]` rule (Carried over, 3).
- **Log session** stays disabled until a radio is chosen, and with the fail radio until at least one part is ticked. The
  why line reads "Say how Downtime went for your chrome." (or "Tick the hardware that rejected."), in the same
  `data-seswhy` slot as the hours rule. The hours rule's line wins while it applies.
- The commit label gains ". Maintenance passed" / ". Maintenance failed" / ". BOD check held" / ". Rejected: {names}".
- After the log, the block is gone (trauma resolved) and focus follows today's rule (`nudgeToNight`).

**Where things land, and focus:**

| Press | Record | Focus |
|---|---|---|
| Maintenance → Passed / Failed | One commit | The Maintenance button |
| A Downtime radio | Nothing yet (state in the form) | Stays on the radio |
| Log session | One commit | As today |
| Undo | All of it | As today |

**The GM seat:** the same markup, inert: the note, the due line, the Rejected chips and a disabled **Maintenance**.
Progression's Downtime block shows when due, disabled like the rest of the form. Nothing writes. That's the seat's rule
for every control (CH2b's review). No seat-specific copy.

**Print:** a Rejected part's notes gain "Rejected".

**Copy, all marked for a voice pass:**
- the note, the due line and the dialog's lines;
- the Undo tails;
- the Downtime block's head, sub, radios and why lines;
- the chip;
- every refusal in §8;
- `effectTags.chromeUpkeepFree`;
- the Cyber Psion line.

## 10. Worked examples, as named tests

The character is a locked Professional (not an Enforcer), every stat 6, with a Class I NCI installed (integrating 2)
unless an example says otherwise. "Chop" is a chopshop Implant, torso, energy 1 (it installs at `integrating: 2`).
"Clinic" is the same at a clinic (`integrating: 1`). Every move is read through `chromeUpkeep` and `cyberware`.

In `tests/engine.test.mjs`:
1. **"CH5 1: a chopshop install makes Rejection due and waits for its first check"**. Install Chop.
   - Stored: the row has `postOp: true`. `trackers.chrome.trauma` is `["chopshop"]`.
   - `chromeUpkeep`: `due.causes ["chopshop"]`, `check.difficulty 20`, `hard ["a chopshop part"]`, `chopFirst -2`,
     `postOp [Chop's rid]`.
   - Install Clinic. `trauma` is still `["chopshop"]` (deduped), and Clinic has no `postOp`.
2. **"CH5 2: Massive Damage and a System Failure Break are trauma; Held isn't; without chrome nothing is"**.
   - A Massive hit that removes a level, with the NCI in → `["massive"]`.
   - A fresh character: `systemFailure(ch, { held:true })` → no `trauma` key. `systemFailure(ch, { row:"spike-cleared"
     })` → `["failure"]`.
   - A character with no chrome takes the same Massive hit → no `trauma` key.
3. **"CH5 3: Maintenance passed clears trauma, Rejection and Fried, and takes a session off Integration"**. Install Chop
   (2) and a single-use custom part. Remove the NCI, fry the part with `emPulse`, and install a Class I NCI again (its own
   chopshop-free install adds no trauma). Then `logSession(ch, { title:"a", downtime:{ rejection:"fail", rids:[Chop] } })`:
   Chop is `integrating 1`, `rejected` and `postOp`, and there is no `trauma` key.
   - `maintainCyberware(ch, { passed:true })` → `{ ok:true, passed:true }`.
   - Chop: `integrating 0`, no `rejected`, no `postOp`. The single-use part: no `spent`.
   - `restored` names the single-use part, `cleared` names Chop, and `integrated` names Chop and the new NCI (1 → 0).
4. **"CH5 4: Maintenance failed does the same and says the cost (CHQ89)"**. Example 1's state, with Chop `price: 3000`,
   Clinic installed with `price: 1000`, and the NCI with no price.
   - `chromeUpkeep(ch).cost` is 400.
   - `maintainCyberware(ch, { passed:false })` → `{ ok:true, passed:false, cost:400 }`. Chop goes 2 → 1 and loses
     `postOp`, Clinic goes 1 → 0, and the `trauma` key is gone: the same effects Passed has.
5. **"CH5 5: logging a session with trauma resolves it four ways, and keeps it with no answer (CHQ97)"**. Each from
   example 1's state:
   - `logSession(ch, { title:"a" })` → `downtime.kept true`. `trauma` is still `["chopshop"]`. Chop `integrating 1`
     (the session's own 1).
   - `downtime:{ maintained:"pass" }` → no trauma; Chop `integrating 0` (two passes) and no `postOp`.
     `integrated` names Chop once.
   - `downtime:{ rejection:"held" }` → no trauma; Chop keeps `postOp`; `integrating 1`.
   - `downtime:{ rejection:"fail", rids:[Chop] }` → no trauma; Chop `rejected:true`; `downtime.rejected [Chop]`.
   - `downtime:{ rejection:"fail", rids:["CY-NOTHERE"] }` → `downtime.kept true`, trauma kept, nothing marked.
6. **"CH5 6: the Difficulty reads 20 only for chopshop, Fried or DeSynced hardware (CHQ96)"**.
   - Clinic alone (NCI in) → 15, `hard []`.
   - Clinic `rejected` → still 15.
   - A limb Frame DeSynced by `systemFailure(ch, { row:"limb-desync", location:"arm", side:"left" })` → 20, `["DeSynced hardware"]`. After
     `logSession` (the timer ends) → 15.
   - A Fried single-use part → 20, `["Fried hardware"]`.
7. **"CH5 7: the kit adds 5, and says when it's carried"**. `check.kit` is `{ bonus:5, held:false }`. Add `ch.gear.push({
   id:"cybernetics-maintenance-kit", qty:1, notes:"" })` → `held:true`. With `qty:0` → `held:false`.
8. **"CH5 8: Cyber Psion skips both"**. Take two Majors and Cyber Psion by pushing to `progression.milestones.major` (the
   builder uses the existing helper the Major tests use). Install Chop.
   - `chromeUpkeep`: `show false`, `free "Cyber Psion"`, `due null`, `rejected []`.
   - `maintainCyberware` → "Cyber Psion: your chrome needs no Maintenance."
   - `logSession(ch, { title:"b", downtime:{ rejection:"fail", rids:[Chop] } })` → no trauma, Chop not `rejected`.
   - A stored `rejected:true` on Chop reads `rejected false` in `cyberware(ch).rows`.
9. **"CH5 9: refusals write nothing"**. Unlocked; no chrome; `passed:"yes"`. Each returns its §8 refusal, and
   `cyberware` and `trackers` deep-equal before and after.
10. **"CH5 10: an edit keeps the marks; turning chopshop off drops postOp"**. Chop `rejected` and `postOp`.
    `editCyberware(ch, rid, { notes:"x" })` → both kept. `editCyberware(ch, rid, { shop:{ name:"Rip", chopshop:false }
    })` → `postOp` gone, `rejected` kept.
11. **"CH5 11: removing a part takes its marks and leaves the trauma"**. Remove Chop → its row and marks gone; `trauma`
    still `["chopshop"]`.

In `tests/hostile.test.mjs`:
12. **"CH5: migrate keeps rejected, postOp and trauma in range"**.
    - `rejected`: `true` on a part and on the NCI → kept. `"yes"`, `1` and `{}` → dropped. `true` on a catalog row → dropped.
    - `postOp`: `true` on a chopshop row → kept. `true` on a clinic row → dropped. `"true"` → dropped.
    - `trauma`: `["failure", "massive", "failure", "x", 3]` → `["massive", "failure"]` (data order).
      `"massive"` → absent. `[]` → absent.
    - A 0.44 file with chrome and no marks round-trips unchanged except the schema stamp. `trackers.chrome` has no
      `trauma` key.

In `tests/smoke-sheet-chrome-upkeep.test.mjs` (a new file, placed by shard balance as CH2b's was):
13. **"CH5 13: Loadout shows the playtest note, the due line and Maintenance's numbers"**. Example 1's character with the
    kit carried. The section has `[data-cynote]` with the note, and `[data-cydue]` reading "Combat trauma: a chopshop
    install. …". **Maintenance** opens a dialog reading "Cybernetics check, Difficulty 20 (a chopshop part)", "−2: Chop's
    first check after a chopshop install", "+5 with a Cybernetics Maintenance Kit · you carry one", and "Your
    Cybernetics: rank 0. Rank 0 still rolls."
14. **"CH5 14: Maintenance passed is one commit, its label says what moved, and one Undo puts it back"**. Press
    **Passed**.
    - The Activity Log's top entry starts "Maintenance passed".
    - `[data-cydue]` is gone. Focus is on `[data-cy-maint]`.
    - Undo brings back the trauma and `postOp`.
15. **"CH5 15: Log a session asks about Downtime and waits for an answer"**. Example 1's character. Type 3 hours.
    - `[data-sesdowntime]` shows and **Log session** is disabled, the why line reading "Say how Downtime went for your
      chrome."
    - Choose **Skipped: BOD check failed**: the part list shows with Chop ticked. Untick it: disabled, "Tick the hardware
      that rejected." Tick it: enabled.
    - Log: the label ends ". Rejected: Chop". The Loadout row has `[data-cyrejected]`, and `[data-sesdowntime]` is gone.
16. **"CH5 16: a Rejected part says so in the Chrome popover and print"**. From 15's end: the popover's part line has
    "Rejected: −1 to checks using it"; print's Cybernetics page notes have "Rejected".
17. **"CH5 17: Cyber Psion sees no Maintenance"**. Example 8's character: "Your chrome needs no Maintenance: Cyber
    Psion." No `[data-cy-maint]`, no `[data-cydue]`, and no `[data-sesdowntime]` with trauma stored.
18. **"CH5 18: Help has Rejection in the book's words"**. Help's Vocab has a Rejection row whose text is 0470's Lexicon
    line.

## 11. Tests beyond the examples

- **Totality.** `chromeUpkeep`, `maintainCyberware`, `chromeTrauma` and `logSession`'s `downtime` return their empty
  shape or a refusal on `null`, `{}`, a character with no `trackers`, no `cyberware`, no `gear`, and each of example 12's
  junk files.
- **Mutations** (each restored by copying the saved file back, never with `git checkout`). Each names the example that
  kills it:
  - M1: `installCyberware` skips `postOp` → example 1 (`chopFirst` 0, not −2).
  - M2: `systemFailure` records trauma on Held → example 2 (Held adds `"failure"`).
  - M3: `chromeTrauma` ignores "no chrome installed" → example 2's third case.
  - M4: `maintainCyberware` gates its effects on `passed` → example 4 (Failed leaves Chop at 2).
  - M5: Maintenance doesn't clear `spent` → example 3 (the part stays Fried).
  - M6: `logSession` clears trauma with no answer → example 5's first case.
  - M7: `logSession`'s fail marks a rid that isn't installed and clears trauma → example 5's last case.
  - M8: the Difficulty counts `rejected` as hard → example 6's second case (20, not 15).
  - M9: `cyRow` keeps `postOp` off a chopshop row → example 10 (kept after chopshop turned off) and example 12.
  - M10: `chromeUpkeep` ignores `chromeUpkeepFree` → example 8.
  - M11: `chromeExtras` writes `trauma: []` always → the pre-flight's exact-shape tests and example 12's last case.

  Before trusting a mutation, check whether a second path covers its line. Report any mutation an example doesn't
  kill.
- **The one-writer guard, both forms** (Carried over, 2). A source test:
  - every `.rejected =` and `.postOp =` assignment in `engine.js` sits inside `maintainCyberware`, `logSession`'s
    downtime branch or `installCyberware`;
  - every write of `trauma` goes through `chromeTrauma` or `chromeSet`;
  - no `src/ui/` file assigns `rejected`, `postOp`, `trauma` or a whole `trackers.chrome`.

  Mutation-test it with `r.rejected = true` and with `ch.trackers.chrome = {}` in a UI handler.
- **"Nothing else moves":** CH4's snapshot script, taken on `main` in a scratch worktree with its own `npm ci`, over
  `tests/character-fixtures.mjs` and the sample. Compare `statTable`, `derived`, `sanState`, `health`, every `skillLine`,
  `tolLeft`, `chromeRun` (less its new `rejected` key), `cyberware` (less `rejected` and `postOp`), `ipState`,
  `resolveReset({})` and `archPanels`. They must be identical for every character.
- **Voice:** `voice.test.mjs` passes on every new string. No "TBD", no flag id.
- **Architecture:** no Major, gear, Skill or archetype id in code (each is read from data).
- **Phone check:** the Downtime block and the dialog at 375px. Run `npm run phone-check` on `main` and on the branch,
  and compare: the same failures on both is a pass; a frame that differs only on the branch is a stop.

## 12. Steps

1. `git submodule update --init private`, then `npm run test:fast`.
2. Take the "nothing else moves" snapshot on `main` (§11).
3. Write §10's engine examples and show them failing on `main`.
4. Data: `maintenance`, `rejection`, `effectTags.chromeUpkeepFree`, Cyber Psion's grant, the Rejection `gameTerms` row,
   then the game data bump. `npm run test:fast` (the data-key guard fails until step 5 reads them; expected).
5. Engine:
   - `cyRow`'s marks and `chromeExtras`' `trauma`, with `migrate()`'s schema 0.45;
   - `chromeTrauma` in its three writers;
   - `chromeUpkeep`, `maintainCyberware`, and `logSession`'s `downtime`;
   - `cyberware`/`chromeRun`'s `rejected`, and `effectTagsFor`.

   Update the schema literals and regenerate the sample (`node tools/sample-table.mjs`). `npm run test:fast`.
6. UI (`sheet.js`):
   - Loadout's block and dialog, and the chip;
   - the Undo labels;
   - the Downtime block and the log handler;
   - the popover line and print.

   Then `npm run test:fast && npm run test:sheet`.
7. The rest of §10 and §11. `npm run test:sheet && npm run test:table`.
8. **The walkthrough, in the dev preview** (`shadows-dev-preview`, seeded through localStorage, then **Open sheet**).
   See each step happen; don't assume it:
   - Install Chop through the dialog with Chopshop ticked: the due line, then **Maintenance**'s 20, −2 and +5.
   - Log a session: the block, the disabled button, each radio. Fail with Chop ticked: the Rejected chip on Loadout
     and in the Chrome popover.
   - **Maintenance → Failed**: the chip gone, the cost in the label. Undo, and see it back.
   - An EM pulse with no NCI (a single-use part Fried), then Maintenance: it comes back.
   - Cyber Psion (seeded with its prerequisites): no button, the one line, no Downtime block.
   - **A GM seat** (the sample, `?gm=on`): the block and button inert, and storage byte-identical before and after.
   - Print preview of the Cybernetics page.
   - All at desktop and 375px, light and dark.

   Then `npm run phone-check` on `main` and on the branch (§11).
9. Decision N, its INDEX line, 353's supersession marks (CHQ90), SCHEMA §3, `CHANGELOG.md`, `npm run changelog`, the
   app bump, STATE, the plan's CH5 row, W90's Plan line, the log, and `shipped.md`.
10. `npm run verify` in **one foreground call**. Quote its exit code and `# fail` line in the PR.

## 13. Stop and ask

**Stop and ask the conductor** if:
- Any test outside the expected breaks fails for a reason the order doesn't cover.
- `trauma` seems to need storing when empty, or a row mark on a catalog row.
- A trauma writer exists that §5 doesn't list (grep `massiveLevels`, `systemFailure(` and `installCyberware(` callers
  again).
- `logSession` seems to need to refuse.
- The snapshot moves for any character.
- The sample table changes in anything but the two stamps.
- A number in §8's data can't be quoted from 0470 (270–286).
- A frame differs in `phone-check` on the branch and not on `main`.

**Expected breaks (not stops; update them in the same change):**
- the `"0.44"` schema literals;
- the regenerated sample's stamps;
- the version literals the app bump moves, and the game data literals its bump moves;
- `docs.test.mjs`'s pin of SCHEMA §3;
- a test that asserts Cyber Psion has no `grants`, or counts Majors' grant types (grep `cyber-psion` and `grants` in
  `tests/`);
- a test that deep-equals `logSession`'s whole return (the pre-flight found none; it checks `timersEnded` alone). If
  one exists, it gains `downtime`.

## 14. Close-out

Follow the `close-the-session` skill for **Rule or shape**:
- Decision N with its INDEX line under the topic that holds 347–355. 353's supersession marks (CHQ90 Default).
- `CHANGELOG.md` under `## [Unreleased] — app 0.105.0`, in player voice, then `npm run changelog` and `npm run bump --
  0.105.0`. The lines:
  - "- **Look after your chrome.** Loadout's Maintenance shows the Cybernetics check's Difficulty and what changes it.
    Pass or fail, it clears Rejection, brings Fried parts back and takes a session off Integration."
  - "- **Rejection.** After Massive Damage, a System Failure or a chopshop install, logging a session asks how Downtime
    went. Skip Maintenance and fail the BOD check, and the hardware you name takes −1 to checks until it's maintained.
    Both rules are still being tried out."
  - "- **Cyber Psion** skips both: its chrome needs no Maintenance."
  - **Check every CH2a–CH2b line** under the heading against this order: none should say a Fried part can't come back.
    Fix it in the same change if one does.
- Character schema 0.45 and SCHEMA §3. Game data bumped by hand (`meta.gamedataVersion`).
- STATE rewritten where it names CH5. The plan's CH5 row marked built. A log entry and a `shipped.md` row. W90's Plan line
  names CH5 as built.
- **PR title:** `CH5: Maintenance and Rejection (Decision N)`.
- **PR body:** the template's sections, plus:
  - **The strings, as they render** (every string §9 marks).
  - **The walkthrough, done** (step 8's list, each item with what was seen, the GM seat included).
  - **Where the order didn't fit** (empty is fine).
  - The expected breaks, each with what moved.
  - The phone-check comparison with `main`.

**Review checklist** (each line says where to look):
- **§10 against §8**, field by field, and each mutation's killing example recomputed.
- **In the engine:** the three trauma writers call `chromeTrauma` and nothing else writes `trauma`. A Held System
  Failure and a character without chrome record nothing. `logSession` keeps trauma with no valid answer.
- **In the engine:** Maintenance's effects are the same for Passed and Failed (CHQ89), and the Difficulty ignores
  `rejected` (CHQ96).
- **In the engine:** no Major, gear, Skill or archetype id; `chromeUpkeepFree`, `maintenance.kit.gear` and
  `maintenance.skill` are read from data.
- **The one-writer guard** covers both forms, and was mutation-tested with each.
- **In `migrate()`:** example 12's cases, plus one junk value per field of the reviewer's own.
- **In the preview:** step 8's walkthrough, at desktop and 375px, the GM seat and the Fried part coming back included.
- **In the data:** every number is 0470's; the Rejection row is the Lexicon's words whole; Cyber Psion's text is
  unchanged.
- **In the ledger:** N within 350 words with full Touches; 353's marks in the entry and INDEX.
- **In `CHANGELOG.md`:** no earlier line contradicts Maintenance restoring a Fried part.
- **In the diff:** nothing outside §7's limits; nothing in `gm.js`, `shared.js` or `wizard.js`.
- **Versions:** the app moved a minor, the schema moved, and game data moved once.
- **phone-check:** compared with `main`, not required to pass.

## 15. Handing it over

The two prompts in `WORK-ORDERS.md` with this order's path, `docs/plans/cybernetics/CH5-maintenance-and-rejection.md`,
and these traps:
- **The sheet doesn't roll.** Every check is the player's mark: Passed / Failed, Held / Failed.
- **Failed Maintenance still maintains** (CHQ89). It differs only in the cost it says.
- **`trauma` is absent while empty.** Storing `[]` breaks five exact-shape tests for nothing.
- **Trauma needs chrome installed**, and Held isn't trauma.
- **`logSession` never refuses.** Without a valid answer, trauma carries.
- **Two Integration passes when maintained at a log** are the book's, and `integrated` lists each part once.
- **Cyber Psion is a grant** (`chromeUpkeepFree`) on a Major, read through `traitGrants`, never its id.
- **Every new stored field gets its own hostile case**, and the one-writer guard names a field write and a whole-object
  write.
- **New UI goes in `sheet.js`**, CSS in `shadows.css`. Nothing in `gm.js`, `shared.js` or `wizard.js`.
- **The walkthrough is a step, not an extra**, and it includes a GM seat, a Fried part coming back, and Undo of a
  Maintenance.
