# Work order Q3 — No lock without the Çredits roll

**Plan:** [playtest-usability](../playtest-usability.md), session Q3. Finding **PT5** of
[the 2026-12-03 audit](../../../audits/2026-12-03_playtest-usability-audit.md): a blank Çredits roll locks as Ç0. Folded in
by Ken (2026-12-04, through the conductor): **Set all to 4 past a trait's cap**, Q2's reviewer's finding, and **the
phone-check frame fixture, re-recorded**.

**Status:** drafted 2026-12-04 by Claude (Opus), Q2's reviewer, at the conductor's request. Ken answered QQ21–QQ25 (§4) the same
day: **all Default**. **Approved by Ken 2026-12-04**, in the conductor's session ("All Default, approved").
**Branch:** the builder's own, cut from `main` once this order has merged.
**Runs beside:** nothing. Ken works the plan in order (QQ3). Q4 follows, on the sheet.
**Impeccable:** none (the plan's row). The two folds are *Fix* work and the re-record is tooling.

**Carried over from Q2** (PR #433):
- *The order's misses.*
  - It didn't weigh WCAG 2.5.3 (label in name) for the toggles it renamed: once a toggle was on, its visible
    "Selected" or "Chosen" wasn't in its name. Ken folded the fix in during review.
  - Its sweep said every "No Character Points left" test used 0 CP. One used 4.
  - It didn't check that Set all to 4 already ignored a trait's cap, so it never saw that the shared loop it asked for
    would change Set all to 4 (below).
- *The build's misses.*
  - It changed P4's Set all to 4 by accident: the loop it shared with Raise to meet the minimums stopped at a trait's
    cap, so a Dwarf's MOB stayed at 3 with the wrong reason ("Not enough Stat Points"). Should-fix 1.
  - A short stat that a trait capped was told to "lower another stat on Stats", which can't help. Should-fix 2.
  - It took the preview pane's empty announcer for a code fault. The pane throttles `requestAnimationFrame`, so the
    text lands about 1.5 s late; a `MutationObserver` showed it set once.
- *The process.*
  - A reboot killed both sessions' background verifies mid-cycle, and the reviewer's nit and the builder's fix were
    committed on the same parent. §12 has the builder pull before every push.
  - `smoke-readout`'s "I4: a pack reads in from Home and from the Threats tab…" failed once in a full run under load
    (both sessions' suites running at once), then passed alone twice and in two later full runs. It is a timing
    flake, not this plan's: if it fails in this build, re-run that file alone and say so in the PR.
- *What this order does about them.* §5 sweeps every caller of the two functions it changes, `raiseStatsToFloor`
  included. Each fold's expected test breaks were taken by prototyping the rule and running the suite (§13). The
  toggles are out of scope here: this order draws no new control.
- *Settled during Q2* (PR #433, comment 7419245716): the toggle names went into Q2; Set all to 4 past a cap was to be a
  separate Fix, and Ken has since folded it here.

**Pre-flight:**
- **The commit is `0ac3c87`.** It is `main` after #433: app 0.87.0 under `[Unreleased]`, last decision 333, last QQ20.
- **The tier stays Rule or shape.** A blank roll holding the lock is a player-facing behaviour someone could have
  chosen otherwise, and it extends Decision 162's list of what holds the lock. One decision. The Set all to 4 fold is
  *Fix* work inside the order (no decision: Decision 235 already rules that a trait's cap binds creation and that the
  steppers stop there). The re-record is tooling.
- **"A one-page order" no longer fits.** The plan's line was written for PT5 alone. PT5 itself is still small (one
  `validate()` line, no UI), but the folds add a second engine change with its own sweep and a re-record with its own
  proof. This order keeps all fifteen sections, each short.
- **Probes on `main`** (the worked examples' "before"):
  - Street Level, Review, the roll blank: `validate("review")` has a `level:"warn"` "Enter your starting Çredits roll
    (3d4 × 100)." (`engine.js:6912`). No error, so `data-lock` is enabled, and `buildExport(ch, {lock:true})` leaves
    `trackers.credits.current` at its default, **0**: the audit's Ç0.
  - The same with the roll typed as `0`, `2` or `13` (a 3d4 makes 3–12): no issue at all. The field strips
    non-digits and floors at 0 (`wizard.js:1253`), so 0 is reachable by typing it. `startingCredits` gives Ç0, Ç200 and
    Ç1,300.
  - **The Stat Point roll already does both** (`engine.js:6712–6714`, from Decision 150): blank is a to-do,
    `` `Enter your ${p.rollDie} Stat Point roll.` ``, and out of range is a wrong-entry error, `` `A ${p.rollDie} roll
    is ${lo} to ${hi}. Enter what you rolled.` ``, read from `diceRange` (`engine.js:1009`). This order mirrors it.
  - Every power level has a `startingCredits.roll` (3d4, 4d4, 5d4, 5d10, each × 100) that `diceRange` reads.
  - `migrate()` coerces `creation.rolls.credits` to a number or null (`_coerceNumbers`, `fixNull`), so a hostile file
    can't put a string there.
  - **Nothing reads Review's issues once a character is locked.** `validate("review")` has one caller,
    `renderReview` (`wizard.js:856`); the rail (`wizard.js:18`) and `refreshNav` only run in the wizard. A character
    locked with a blank roll opens as it did.
  - **Set all to 4 and a Dwarf.** Street Level, every stat at 1, the Dwarf disadvantage (`statMax` MOB 3):
    `raiseStatsToFloor` returns `{ok:true, raised:[all eight], short:[]}` with MOB at **4**. Then
    `validate("stats")` has "MOB is 4, over Dwarf's max of 3. Lower it on the Stats step." (`statOverCaps`,
    `engine.js:6703`), which holds the lock (Decision 235: "a stat past a cap refuses the lock"). So the button
    makes the error the player must then undo. The steppers stop at the cap (`applyStep`, `wizard.js:1426`).
  - **Only the Dwarf's cap is under the floor.** The data's nine `statMax` grants (Age, Dwarf, Giant) cap at 3, 5, 5,
    6, 6, 8, 8, 11; the floor is 4 (`statFloor()`). Dwarf's MOB 3 is the one below it. The test reads the data, not this
    list.
  - **No P4 test holds a trait** (`engine.test.mjs:2907–2960`, `smoke-wizard-steps.test.mjs:886–915`), and Decision
    276 is about the panel and the card, not the floor. What pins today's behaviour is Q2's own review test,
    `engine.test.mjs` "Q2 review: Set all to 4 is unchanged for a stat a trait caps…", whose first half asserts MOB 4.
    It pinned `main` on purpose, so Q2 wouldn't change it; this order changes it (§13: not a stop).
  - **`raiseStatsToFloor`'s return shape doesn't move.** `{ok, raised:[id], short:[id]}` stays. A stat its trait caps
    under the floor goes to the cap and is neither short nor counted against the button. Had the fix needed a new
    field in that return, it would be a stop (Q2's §13); it doesn't.
  - **The frame fixture.** `tools/frame-fixture.json` was last recorded at O1 (`e8eded9`), before Q1. `npm run
    phone-check` on `0ac3c87` exits 1, "Over budget at: 1280px, 375px, all", for two reasons:
    - **"all": the fixture.** "frame fixture (94 frames) … 24 differ". Re-recorded into a scratch copy and diffed
      frame by frame, the 24 are all wizard frames: Stats, Archetype, Skills and Review, plain and Expert, at all
      four widths. In every one the header and the vitals column are unchanged. `main` and the rail differ in
      **height only** (x, y and width equal, 23 times): the page got longer or shorter. Stats moved only `deep` (its
      inner boxes); the others moved `children` and `deep`. That is Q1's chips and typed fields and Q2's panel, card
      marks and fix button. It's drift, not overflow: every overflow and finger-size row on those frames is ok.
    - **1280px and 375px: a stale check, not a layout.** The two "a file reads in" rows (plain and light theme, at
      each width) fail on "a pack, from Home: the toast says 'Test Pack imported: 3 entries.×'". The check
      (`phone-check.mjs:1201`) wants `/is in\.|is in play\.|slotted in/`, but S32 (#428, W175) changed "slot in" to
      "import", so a pack's toast has said "imported" since. The layout numbers on those rows are fine (QQ25).
    - A re-record must show the same shape (§9).

---

## 1. Goal and Done when

A player can't lock a character whose starting Çredits they haven't rolled, and is told on Review what's missing.
**Set all to 4** never pushes a stat past a trait's cap. The phone-check's frame fixture matches the wizard as it is.

**Done when:**
- On Review with the Çredits roll blank, Lock & Export is disabled, the issue list has "Enter your starting Çredits
  roll (3d4 × 100)." in the to-do tone, and the nav reads "1 left to do" when it's the only thing left.
- A roll the power level's dice can't make (0, 2 or 13 on a 3d4) is an error that holds the lock: "A 3d4 roll is 3 to
  12. Enter what you rolled." (QQ21).
- Typing a valid roll enables Lock & Export, with nothing else to do; Wealthy's Ç10,000 is still added at the lock.
- A character locked before this, with a blank roll, opens and plays as it did.
- With a Dwarf, **Set all to 4** leaves MOB at 3, raises every other stat to 4, and is then disabled. The Stats step
  has no over-cap error afterwards.
- `npm run phone-check`'s frame fixture row reads "no difference", and with QQ25's default the run ends "Every width
  fits." (§9).

## 2. Tier, versions, numbers

- **Tier:** Rule or shape.
- **App:** a patch bump, the next after `main`'s: 0.87.0 → **0.87.1** today. It is a visible fix to an existing flow,
  not a new capability. **No** character, table or pack schema move: nothing new is stored. **Game data:** no bump
  (Decision 68): no data edit.
- **Decision:** one, **N**, the next free number on `main` when it's built (§3).
- **CHANGELOG:** under `[Unreleased]`. The release waits for the plan (QQ2).

## 3. Decisions

N. **A starting Çredits roll left blank, or one its dice can't make, holds the lock.**
     *<date> · Ken + Claude · Touches: validate, Review, creation.rolls.credits, startingCredits, diceRange, Lock & Export,
     data-lock, wiznav-why, Decision 162, Decision 274, Decision 150, PT5*
     - **Decided:** On Review, a blank Çredits roll is a to-do (an error with `todo: true`), so Lock & Export waits and
       the nav counts it. A roll outside what the power level's dice can make is a wrong-entry error, worded as the
       Stat Point roll's is ("A 3d4 roll is 3 to 12. Enter what you rolled."). The roll stays the player's, and the app
       never rolls it. A character locked before is untouched.
     - **Why:** the playtest audit locked a character at Ç0 with the warning on screen. The app can tell whether the
       roll is in, so Decision 162's test makes it an error. The Stat Point roll already worked this way (150).
     - **Rejected:**
       - Rolling for the player, or filling the average: every player roll is physical (Decision 11).
       - A confirmation before the lock: 162.
       - Keeping the warning: it is what let the Ç0 lock through.
       - Accepting any number: the app knows a 3d4's range, as it knows a 1d10's.
     - **Replaces:** Decision 162 in part: the lock waits for the Çredits roll as well as the points.
     - **Revisit if:** the CRB gives a power level a flat starting Çredits amount, or no roll.
     - **Built:** app <version>, PR <n>, log entry <date>.

*(About 210 words with **Built** filled in, against the ledger's cap of 350.)*

**Supersession marks** (CLAUDE.md, *Decisions*): Decision 162's entry gets `→ **Superseded in part by Decision N** —
the Çredits roll holds the lock too.`, and its INDEX §3 line `→ **superseded in part by N**`. The new INDEX line goes
under *Rules the app enforces*, beside 162's.

## 4. Questions for Ken

The plan's QQ1–QQ12 are answered. These are new, from the pre-flight. Each has a default; a blank is **Default**.
**Answered by Ken, 2026-12-04: all five Default.**

- **QQ21: A roll the dice can't make.** **Default:** an error that holds the lock, worded as the Stat Point roll's
  ("A 3d4 roll is 3 to 12. Enter what you rolled."). **Alternative:** only a blank roll holds the lock, as the plan's
  line says, and any number goes.
- **QQ22: Set all to 4 and a stat its trait caps below 4.** **Default:** the stat goes to its cap and counts as done.
  The button greys out once every other stat is at 4, and its press says so: "Every stat is at 4, MOB at its cap of 3
  (Dwarf). 6 Stat Points left." (a draft, for the voice pass). **Alternative:** the button leaves that stat where it
  is, and the row's existing "Max 3 (Dwarf)." line is the only word on it.
- **QQ23: The button's label with a Dwarf.** **Default:** it stays "Set all to 4"; the row's cap line and the press's
  note explain the exception. **Alternative:** "Set all to 4 (MOB 3)" while a trait caps a stat under the floor.
- **QQ24: The re-recorded fixture's proof.** **Default:** the builder diffs the old fixture against the new, frame by
  frame (§9's script), and shows that every differing frame is a wizard step Q1–Q3 touched, with the header and
  vitals boxes unchanged and `main` and the rail differing in height only. The pre-flight's own diff is that shape (24
  frames). **Alternative:** re-record in its own PR after Q3, with screenshots of each differing frame.
- **QQ25: phone-check's stale pack-toast check.** Its "a file reads in" rows fail at 1280px and 375px because the
  check still wants the pack toast's old word, "slotted in" (S32 made it "imported"). **Default:** the order fixes that
  one regex in the same step, so `npm run phone-check` ends "Every width fits." for the first time since S32.
  **Alternative:** leave it out of Q3, as a Fix of its own, and Q3's phone-check ends over budget at those two
  widths.

## 5. The assumption sweep

| What changes | True today, where | True after | Readers that care |
|---|---|---|---|
| A blank Çredits roll | `W("Enter your starting Çredits roll (…).")` on Review (`engine.js:6912`) | `T(…)`, the same words: an error with `todo:true` | `renderReview`'s `blocked` (`wizard.js:857`) and `data-lock`'s `disabled`; `refreshNav` (`wizard.js:1414`, `lock.disabled=errors>0`, and `lockRingCls`); `wizWhyHtml` ("N left to do"); the rail's flag (`wizard.js:18`, error or warn, unchanged); `issuesHtml`'s `.todo` tone (Decision 274). The tests listed in §13 |
| An out-of-range roll | nothing | `E("A 3d4 roll is 3 to 12. Enter what you rolled.")`, from `diceRange(pl.startingCredits.roll)` | as above, but "N to fix first" (274). While a two-digit roll is typed, its first digit can be out of range for a keystroke (5d10's "1"): the Stat Point roll does the same (`rerenderKeepFocus`, `wizard.js:1257`) |
| A power level without `startingCredits` | `renderReview` reads `pl.startingCredits.roll` unguarded (`wizard.js:858`); `validate` writes "()" | the to-do and the range error only when the level has a roll; `renderReview` untouched (every level has one) | totality: `validate` must not throw on a power level the data lacks one for (§11) |
| What the lock seeds | `buildExport` seeds `credits.current` only when `startingCredits(ch).total` isn't null (`engine.js:6941`) | unchanged; with the gate, the lock never sees a null total | Wealthy (Decision 235); a locked character's ledger |
| `raiseStatsToFloor` | raises each stat below the floor while the pool pays, with no cap check (`engine.js:1053`, its loop `raiseBases` with `capped` false) | a stat its trait caps below the floor stops at the cap and is neither raised past it nor `short`. "Every stat is already there." when every stat is at the floor or its cap | `renderStats`' button `disabled` (`wizard.js:282`, `base<floor` today, must skip a capped stat or the button never greys); the `[data-stat-floor]` binder's note and announcement (`wizard.js:1234–1248`); P4's tests; Q2's review test (its first half flips); `raiseStatsToRequirements` (shares `raiseBases`, unchanged) |
| The frame fixture | `tools/frame-fixture.json`, recorded at `e8eded9`; 24 wizard frames differ on `0ac3c87` | recorded at Q3's head | `phone-check`'s diff row (`phone-check.mjs:1519`); nothing in `npm test` reads it |
| The pack toast's check | `/is in\.\|is in play\.\|slotted in/` (`phone-check.mjs:1201`), stale since S32 | also takes "imported" (QQ25) | the I4 rows at 1280px and 375px; `smoke-readout.test.mjs`'s I4 tests already pin "imported" |

## 6. Read first

- `CLAUDE.md`: *Hard constraints* (8, the engine is total; 10, a character file is untrusted), *Change tiers*,
  *Decisions* (the 350-word cap, supersession marks).
- **Decisions 162** (spend every point before the lock), **274** (to-do versus wrong), **150** (the Stat Point
  roll), **11** (player rolls are physical), **235** (a trait's cap binds creation; Wealthy's Çredits), **78** (can the
  app tell?).
- `engine.js`: `validate`'s `review` and `stats` blocks, `diceRange`, `startingCredits`, `buildExport`,
  `raiseStatsToFloor`, `raiseBases`, `statAtCap`, `statMax`, `statOverCaps`. `wizard.js`: `renderReview`,
  `renderStats`, the `[data-stat-floor]` and `[data-roll]` binders, `refreshNav`, `lockRingCls`.
- `tools/phone-check.mjs`: `recordFrames`, `frameBoxes`, the fixture's diff (lines 119–220, 1514–1528), and the I4
  file-read floor (lines 1146–1212).

## 7. Out of scope

- Rolling, or offering to roll, for the player (Decision 11).
- Any other Review warning (`gmApproval`, a written-in archetype, starting spells): they stay warnings (162).
- Blocking Continue on any step.
- Raising a stat past a trait's cap anywhere else, or lowering one already past it (235, PQ5).
- Any phone-check floor other than the frame fixture and QQ25's regex. A row over budget for any other reason is
  named in the PR, not fixed.

## 8. The shapes

- **No new engine export.** `validate("review", ch)`'s Çredits issue becomes `{level:"error", todo:true, msg}` when
  blank and `{level:"error", msg}` when out of range, and nothing when the power level has no roll.
- `raiseStatsToFloor(ch)` keeps its return: `{ok:false, why}` or `{ok:true, raised:[id], short:[id]}`. A stat at its
  trait's cap below the floor is in neither list. It writes only `ch.stats[id].base`.
- The Stats button's `disabled` reads the same rule as the engine: a stat below the floor and not at its cap. The
  builder may export one helper for it (e.g. `Engine.belowFloor(ch)` → `[id]`), so the UI and the engine can't drift;
  say which in the PR.
- No saved-file change. No `migrate()` step.

## 9. The UI

**Review.** Nothing new is drawn. The Çredits line in the issue list changes tone from warning to to-do (Decision
274), Lock & Export stays disabled while it's there, and the nav counts it. Typing a valid roll redraws (as today)
and enables the lock if nothing else is left.

| What the player does | Then |
|---|---|
| Arrives on Review with the roll blank | Lock & Export disabled; "Enter your starting Çredits roll (3d4 × 100)." in the list; the nav "N left to do" |
| Types 7 | the to-do goes; the Starting Ç line reads 700 (or 10,700 with Wealthy); focus stays in the field (`rerenderKeepFocus`) |
| Types 13 | "A 3d4 roll is 3 to 12. Enter what you rolled." in the error tone; the nav "N to fix first"; Lock disabled |
| Clears the field | back to the to-do |

**Stats.** With a Dwarf, a press of **Set all to 4** raises every other stat below 4 and MOB to 3, and the note and
the announcement say so (QQ22's draft). The button is then disabled. Without a stat capped under the floor, nothing
changes: P4's words and focus stand.

**The frame fixture** (QQ24). The last step, after every other change and the full verify:
1. `npm run phone-check` on the branch, before recording: copy the frame row's list of differing frames into the PR.
2. Record: `npm run phone-check -- --record-fixture`.
3. A scratch script, outside the repo, diffs the old fixture against the new one, frame by frame. For each it prints
   which of `header`, `rail`, `main`, `vitals`, `children` and `deep` moved, and for a moved box which of x, y, width
   and height. Paste its output into the PR.
4. QQ25: the pack toast's regex also takes "imported".
5. Run `npm run phone-check` twice more: the frame row reads "no difference" both times (the record is stable), and
   the run ends "Every width fits.".

What counts as drift: a wizard frame on a step Q1, Q2 or Q3 changed (Stats, Archetype, Skills, Review, and their
Expert frames), where the header and vitals boxes are the same, `main` and the rail differ in height only, and the rest
is `children` and `deep`. Anything else (a sheet tab's frame, Home, a header or vitals box, a width or an x) is a stop
(§13).

## 10. Worked examples, as named tests

Each fails on `main`, except where it says otherwise.

In `tests/engine.test.mjs`, beside Decision 162's tests:
1. **"Q3: a blank Çredits roll is a to-do that holds the lock"**: a Street Level character with every pool spent and
   the roll blank has exactly one Review error, `todo:true`, "Enter your starting Çredits roll (3d4 × 100).".
2. **"Q3: a Çredits roll its dice can't make is wrong"**: 0, 2 and 13 on Street (3d4), and 4 and 51 on World Coming
   Down (5d10) are each an error without `todo`, worded from `diceRange`; 3, 12, 5 and 50 are none. The ranges are read
   from the data, not written in the test.
3. **"Q3: a power level with no Çredits roll asks for none"**: a level stripped of `startingCredits` (restored in a
   `finally`) gives no Çredits issue and no throw.
4. **"Q3: Set all to 4 stops a stat at its trait's cap"**: the pre-flight's Dwarf: MOB 3, the other seven at 4,
   `short` empty; a second press is `{ok:false}`; `validate("stats")` has no over-cap error. The capped stat is found
   from the data's `statMax` grants under the floor, not named.

In `tests/smoke-wizard-steps.test.mjs`, beside P4's:
5. **"Q3: Set all to 4 with a Dwarf greys out once MOB is at its cap"**: the button is disabled after one press, the
   note names MOB's cap, and focus is on a live element.

In the smoke file that holds Review's lock tests (`smoke-wizard-expert.test.mjs` or `smoke-roster.test.mjs`, the
builder's call):
6. **"Q3: Lock & Export waits for the Çredits roll"**: on Review with the roll blank, `[data-lock]` is disabled and
   the nav reads "1 left to do"; type 7 into `[data-roll="credits"]`: enabled; type 13: disabled, "1 to fix first".
7. **"Q3: a character locked with a blank roll still opens"**: a locked character with `rolls.credits` null opens on
   its sheet with no error (passes on `main`; it guards the "untouched" claim).

## 11. Tests beyond the examples

- **Mutation-test:**
  - example 1: put the warning back (`W` for `T`);
  - example 2: drop the range check;
  - example 4: drop the cap check from `raiseStatsToFloor` (Q2's review test's old half would then pass again,
    which is why it's rewritten);
  - example 5: leave the button's `disabled` on `base<floor` alone.

  Name each mutant and the test that killed it in the PR.
- **Totality:** `validate("review")` with `rolls` missing, `credits` a string (after `migrate`, a number or null),
  and a power level without `startingCredits`: issues, never a throw (`hostile.test.mjs`'s pattern).
- The P4 tests pass **unedited**.
- `voice.test.mjs`, for the new note.

## 12. Steps

1. `git submodule update --init private`; `npm run test:fast` and `npm run test:wizard`, green.
2. Write examples 1–7 and show each failing on `main` (7 passes, and says why).
3. The engine: the Çredits to-do and range error; `raiseStatsToFloor`'s cap. `test:fast`.
4. The Stats button's `disabled`, its note and its announcement. `test:fast` + `test:wizard`.
5. The expected breaks in §13, each edited **by hand**. Never run a bulk edit (`sed`, a script) across `tests/`.
6. Mutation tests (§11). Save a fixed file and copy it back; never `git checkout` a file you just edited.
7. The dev preview, with real clicks: Review with the roll blank, 7, 13, cleared; Stats with a Dwarf (take Dwarf on
   Character Points, go back to Stats with every stat at 1, press Set all to 4).
8. Close-out (§14), then the full `npm run verify`.
9. The frame fixture and the toast's regex (§9), last.
10. **Before every push:** `git pull --rebase` on the branch (the reviewer may have pushed a nit), then the full
    `npm run verify` on what you're pushing.

## 13. Stop and ask

- If, when the fixture is diffed, a sheet tab's or Home's frame differs, the header or vitals box moves, or `main` or
  the rail moves in anything but height.
- If `raiseStatsToFloor`'s return would need a new field or a changed one.
- If any test outside §13's list breaks for the Çredits gate, other than a test that drives a wizard to the lock.
- If a P4 test would need an edit.
- **Not a stop:**
  - the version literals the bump moves;
  - Q2's review test's first half ("Set all to 4 is unchanged…" asserting MOB 4), which this order reverses: rewrite
    that half to the new rule and rename the test, by hand;
  - a test that drives the wizard to Lock & Export with the roll blank: give it a roll (§13's list, below);
  - the frame fixture's diff before re-recording.

**Expected breaks** (from the pre-flight's prototype: `npm test` on `0ac3c87` with the blank roll a `T`, the range
an `E`, and `raiseStatsToFloor` stopping at a trait's cap; 2333 tests, 2331 pass, **2 fail**):
- `engine.test.mjs` "Q2 review: Set all to 4 is unchanged for a stat a trait caps, and the minimums' fix says why a
  capped stat stays short": its first half asserts MOB 4. Rewrite that half to MOB 3 with `short` empty, and rename
  the test; its second half (Raise to meet the minimums with Giant) stands.
- `smoke-sheet-archetypes-kinds.test.mjs` "Decision 162: Review's Lock waits until every point that can buy something
  is spent": the nav reads "6 to fix first", not "left to do". Its character comes from `smokekit.mjs`'s `named()`,
  which seeds `rolls.credits: 1000`, a number no power level's dice make, so the new range check calls it wrong. Give
  that test's character a roll in range (7), in the test. **Don't change `smokekit.mjs`'s seed**: five fixtures share
  it, and the rest only reach Review through tests that already set a roll (Decision 163's sets 5).

Every other test that drives a wizard to Lock & Export already enters a roll. A break beyond these two is a stop.

## 14. Close-out

- The `close-the-session` skill for *Rule or shape*:
  - the decision pasted from §3 with its number, date and *Built*;
  - its INDEX §3 line under *Rules the app enforces*, and the supersession marks on 162 (§3);
  - `PT5` closed in INDEX §2;
  - the plan's Q3 row marked built;
  - STATE's *Playtest usability* row;
  - a row in `docs/log/shipped.md` and a `docs/log/2026.md` entry, naming the folded Fix and the re-record.
- **CHANGELOG** under `[Unreleased]`, then `npm run changelog` (drafts, for the voice pass):
  - "**Lock & Export waits for your starting Çredits roll,** so a character can't lock with Ç0. A roll your dice
    can't make (13 on 3d4) is caught too."
  - "**Set all to 4** stops a stat at the cap a trait gives it (a Dwarf's MOB at 3), instead of pushing it past."
- `npm run bump -- 0.87.1` (or the next patch, if `main` has moved).
- **PR title:** `Q3: no lock without the Çredits roll (PT5; Decision N)`. The template's sections, with **Where the
  order didn't fit**.
- **Review checklist:**
  - Review in the dev preview, with real clicks: blank, 7, 13, cleared, and the lock enabled only at 7.
  - A Dwarf's Set all to 4 in the preview: MOB 3, the button greys out, no over-cap error on Stats.
  - A character locked before with a blank roll opens.
  - The P4 tests are unedited in the diff; Q2's review test's first half is rewritten, not deleted.
  - The fixture's per-frame diff is in the PR, and every differing frame is a wizard step Q1–Q3 touched, moved as §9
    allows. `npm run phone-check` ends "Every width fits.".
  - Decision N is under 350 words as pasted, and 162 carries its mark.

## 15. Handing it over

The two prompts in `WORK-ORDERS.md`, with this order's path. This order's traps:
- **Two places decide whether Lock is on.** `renderReview`'s `blocked` and `refreshNav`'s `lock.disabled`. Both
  count errors, so a `T` reaches both, but test the lock after typing (which runs `rerenderKeepFocus`), not only on
  first render.
- **The button's `disabled` is the UI's own rule** (`wizard.js:282`). Change the engine alone and the button stays
  enabled forever with a Dwarf, pressing to no effect.
- **Statements about a cap read `statValue` under a trait** (`statAtCap`): a Focus point already on the stat counts.
- **Pull before every push.** Q2's reviewer and builder committed on the same parent while a reboot killed both
  verifies.
- **The fixture is last.** Recording it before the other changes are done records a wizard that's about to move.
