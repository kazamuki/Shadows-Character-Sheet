# Work order AE1: an Improvised spell counts its way to Known

**Plan:** [magic-glow-up](../magic-glow-up.md), session AE1 (Ken: "session 1 of a new plan", 2026-12-10). The book's
*Spell Progression*, Stage 2 (`0480_Magic.md`): an Improvised spell becomes Known after **10 × TH** successful casts,
and a Rupture sets that progress back by one.

**Status:** drafted 2026-12-10 by Claude (Opus), as orchestrator. Ken answered AEQ14–AEQ18 the same day: **all
Default**. **Approved by Ken 2026-12-10**, in the drafting session ("Approve, defaults").
**Branch:** the builder's own, cut from `main`.
**Runs beside:** nothing. AE2 is drafted after this merges (`WORK-ORDERS.md`, step 7).
**Tier:** Rule or shape. A saved-file field moves, so there's a character-schema bump and a decision.

**Carried over:** this is the plan's first order. From the last review (Q12, PR #457), still true:
- **For any focus move, ask what it does on a phone.** A focused text field raises the keyboard. This order moves focus
  only to buttons (§9).
- **Every path the order changes gets its own named test.** Here that means four: the two count buttons, the Improvised
  tick and Formalize (§10).
- **Assert the exact value, read after the action it depends on.** A test guarded by `if (x)` can't fail.
- **Fetch, then fast-forward, before every push.**

**Pre-flight** on `623f0bd` (`main` after #461). At that commit: app **0.91.3** (released, no `[Unreleased]` heading
yet), game data **0.62**, character schema **0.36**, last decision **337**, last flag **F57**, last plan question
**AEQ13**.
- **An own spell is a typed row.** It's the Grimoire panel's seven columns, keyed by column name, plus `custom: true`
  (Decision 108; data `archetypes[arcanist].coreMechanic.panels`, `columns: ["Spell Name","Discipline","TN","TH",
  "Effect","Overflow","Notes"]`). **TH is free text.** A row may hold `"2"`, `"2 (3 unwilling)"` or nothing.
- **`Engine.grimoire(ch)`** (`engine.js:4619`) returns a custom line as `{ index, custom:true, row, match }` and
  nothing else. It has no stage, and own spells can't be Mastered.
- **`migrate()`'s Grimoire step** (`engine.js:6256–6267`) tags every row without a `spellId` as `custom: true` and
  passes it through **untouched**. A custom row's other keys are never checked today.
- **`grimoireHtml`** (`sheet.js:2969`) reads custom rows by column **position**: name, discipline, TN, TH, effect,
  overflow, notes. A folded line shows "Discipline · TN n / TH n" (Decision 286). **+ Add your own**
  (`sheet.js:4829`) pushes `{ custom:true }` and focuses the name field. Edit and Done change view state only
  (`S.loOpen`).
- **The GM's seat sheet** draws the same `grimoireHtml` through `drawReadOnly`, and `inertSheet` (`gm.js:5024`) kills
  every control not in `RO_READERS` (`gm.js:5008`). So new buttons are dead there without a change, but a test must say
  so (`smoke-table-sheet.test.mjs:326` is the model).
- **Print** doesn't draw the Grimoire (`pArchetypePage`, `sheet.js:3593`). Nothing to change.
- **The words already on the sheet.** The Guide line `customSpells` reads "Spells you improvised, or settled with your
  GM." (`shadows-data.js:5229`). The Magic reference draws `spellcraftRules.progression` (`sheet.js:1019`), whose
  `known` text already states the 10 × TH rule (`shadows-data.js:6259`). Both stay true.
- **Probes on `main`:**
  - `Engine.grimoire(ch).lines[i]` for a custom row `{ custom:true, "Spell Name":"Ember Lash", "TH":"2" }` has the keys
    `index, custom, row, match` only.
  - `migrate()` keeps `{ custom:true, stage:"banana", casts:-4 }` as typed, junk included. After this order it can't.

---

## 1. Goal and Done when

A player who improvised a spell can track it toward Known on their own spell's line. When the count reaches 10 × TH,
**Formalize** makes it Known.

Done when:
- An own spell can be marked **Improvised**, from **+ Improvise a spell** or a tick in its Edit form.
- Its folded line reads its progress: "Improvised · 7 of 20 casts to Known".
- **A success** adds one and **A Rupture** takes one off, never below 0. Each press is one undoable commit with an
  audit line.
- At the goal, **Formalize** turns the row Known, as one undoable commit. The row keeps everything typed in it.
- A row whose TH isn't a whole number from 1 up says why it can't count yet, and offers no count buttons.
- A file with a junk stage or count opens clean. An old file's own spells open as Known, as they read today.
- On the GM's seat sheet the progress shows and every new control is dead.

## 2. Tier, versions, numbers

- **Tier:** Rule or shape.
- **App** 0.91.3 → **0.92.0** (minor: a new capability). Run `npm run bump -- 0.92.0`, which adds the
  `[Unreleased] — app 0.92.0` heading. If another PR has opened `[Unreleased]` first, take its version's next minor.
- **Game data** 0.62 → **0.63**. `spellcraftRules.formalizing` is new data the sheet reads, and a character's lines
  gain a computed goal (Decision 68).
- **Character schema** 0.36 → **0.37**, with its `migrate()` step. A custom Grimoire row may now hold `stage` and
  `casts`. If another PR has taken 0.37, take the next.
- **Decision N**: the next free number on `origin/main` when built (337 at the pre-flight). **No flag.** The book states
  the rule.

## 3. Decisions

Paste into `SCHEMA.md` §4 with N filled, and add its INDEX §3 line under *Sheet & play tracking*, after 224.

```
N. **An own spell can be Improvised, and counts its successful casts to Known: 10 × its TH, a Rupture sets it back one, and Formalize makes it Known.**
     *2026-12-10 · Ken + Claude · Touches: Grimoire, Your own spells, custom row, stage, casts, Improvised, Known, Formalize, formalizing, spellcraftRules.formalizing, Engine.grimoire, Engine.formalizing, Engine.countCast, Engine.setOwnStage, Engine.formalizeSpell, grimoireHtml, data-spellown, data-spellimprov, data-spellcast, data-spellrupture, data-spellformal, migrate, schema 0.37, AE1*
     - **Decided:** An own Grimoire row may be `stage: "improvised"` with `casts`, a whole number from 0. No stage means Known, so every row from before reads as it did. The goal is `spellcraftRules.formalizing.castsPerTH` × the row's own typed TH, read only when that TH is a whole number from 1. A success adds one up to the goal; a Rupture takes off `ruptureSetback`, never below 0; **Formalize** at the goal deletes both fields. Each is one commit. Book rows stay Known or Mastered.
     - **Why:** the book's Stage 2 (`0480_Magic.md`, *Spell Progression*): 10 × TH successful casts, and "a Rupture during casting sets the progress back by 1 attempt". Ken made it the glow-up plan's first session (2026-12-10). The count is an input; the goal is derived (constraint 7).
     - **Rejected:** counting inside the cast panel only (AE3 isn't built, and a cast made at the table without it still has to count: the panel will call the same writer); storing the goal (it moves with TH, constraint 7); parsing a number out of "2 (3 unwilling)" (a guess at which number counts: the row says why instead); a stage on book rows (the book's spells come taught or copied, so they start Known); the Origin's ±1 TH in the goal (AEQ12: the spell's own TH).
     - **Replaces:** nothing. It extends Decision 108's own rows and Decision 286's own spell line.
     - **Revisit if:** the book counts formalizing against a TH other than the spell's own, or the cast panel (AE3) needs a count of attempts as well as successes.
     - **Built:** app 0.92.0, data 0.63, schema 0.37, PR #…, log 2026-12-…
```

## 4. Questions for Ken

Ken, 2026-12-10: **all Default.**

| # | Question | Answer (Default) |
|---|---|---|
| AEQ14 | How does a row become Improvised? | Both ways: **+ Improvise a spell** beside **+ Add your own** adds an Improvised row at 0, and an **Improvised** tick in a row's Edit form turns an existing row Improvised (at 0) or back to Known (its count goes; Undo brings it back) |
| AEQ15 | The two count buttons' words | **A success** and **A Rupture**, with `aria-label`s that name the spell ("Ember Lash: a success, +1"). Marked for the voice pass |
| AEQ16 | After **Formalize** | The row stays folded and reads as Known. Focus goes to its **Edit** button, and the toast says "Ember Lash is Known. Settle its Overflow with your GM." (a commit's own undo toast) |
| AEQ17 | A count already past the goal (the TH was edited down) | Kept as stored. The line reads "Ready: 24 of 20" and offers Formalize; A success is disabled |
| AEQ18 | Mastering an own spell once it's Known | Out of this order. Own spells can't be Mastered today; that's AE2's or later's, since Mastery's −1 moves into AE2's reader |

## 5. The assumption sweep

Each row was found by grepping its readers at `623f0bd`.

| What | Today (where) | After |
|---|---|---|
| A custom row's keys | Typed columns + `custom` (`engine.js:6262`) | Plus `stage: "improvised"` and `casts`, only together |
| `migrate()`'s Grimoire step | Custom rows pass untouched (`engine.js:6262`) | A custom row keeps `stage` only if it's `"improvised"`, with `casts` a whole number ≥ 0 (non-numbers and negatives → 0, fractions floored). Any other `stage`, or `casts` without the stage, is deleted |
| `Engine.grimoire` custom line | `{ index, custom, row, match }` (`engine.js:4634`) | Plus `stage` (`"improvised"` or `"known"`) and `formalizing` (`Engine.formalizing`'s result, or null when Known) |
| `linkSpell` | Swaps a typed row for a book row, keeping Notes (`engine.js:4665`) | Unchanged. A linked row becomes a book row, so it's Known and its count goes with it. Link is already one undoable commit |
| `removeGrimoireRow` | Splices the row (`engine.js:4673`) | Unchanged |
| `grimoireHtml` own line | Name, "Discipline · TN / TH", effect, overflow, notes (`sheet.js:3013`) | Plus a progress line and its buttons under the sub-line, when Improvised |
| The own row's Edit form | Seven fields (`sheet.js:3026`) | Plus the **Improvised** tick |
| **+ Add your own** | Pushes `{ custom:true }` (`sheet.js:4829`) | Unchanged; **+ Improvise a spell** beside it pushes `{ custom:true, stage:"improvised", casts:0 }` and focuses its name field, the same way |
| The seat sheet | `inertSheet` kills non-reader controls (`gm.js:5024`) | The same: the new buttons and the tick are dead, the progress line reads |
| Starting spells, held spells, the spell picker | Read book lines only (`engine.js` `startingSpells`, `heldSpells`; `wizard.js:800`) | Unchanged: they filter `!l.custom` |
| The Guide line `customSpells` | "Spells you improvised, or settled with your GM." | Still true. No change |
| `spellcraftRules.progression.known` | States the rule in words (`shadows-data.js:6259`) | Unchanged. The new `formalizing` block holds the numbers; a test checks the words and the numbers agree (10, 1) |
| The data's own description of `spellcraftRules` | The comment block (`shadows-data.js:6183`) | Gains one clause for `formalizing` |

**What text points at this?** I grepped for "Improvised", "improvised", "formaliz" and "Known" in `src/` and the
data. Only the Guide line and the progression text above say it, and both stay true.

## 6. Read first

- `CLAUDE.md`: constraints 6, 7, 8 and 10, *Versions*, *Change tiers*.
- `SCHEMA.md` §4: Decisions **108** (Grimoire rows), **286** (the own spell line), **68** (game-data bumps), **124**
  (files are untrusted).
- `engine.js`: `grimoire`, `grimoireRows`, `linkSpell`, `migrate`'s Grimoire step. `sheet.js`: `grimoireHtml` and its
  binders from `data-spellown` on. `gm.js`: `RO_READERS`, `inertSheet`.
- Tests to model: `smoke-sheet-skills-effects.test.mjs` "Decision 286" (the own spell line);
  `smoke-table-sheet.test.mjs:326` (the seat sheet); `hostile.test.mjs`'s Grimoire cases.

## 7. Out of scope

- **The cast panel** (AE3) and any Hits, Duds or TOL. AE3 will call `Engine.countCast`.
- **Mastering own spells** (AEQ18). **The Origins' TH ±1** (AE5). **Any TN/TH floor** (AE2).
- Making a typed TN or TH a number field, or validating them. They stay free text.
- Print, the wizard, GM mode's own pages.

## 8. The shapes

**Data** (`spellcraftRules`, next to `progression`):

```json
"formalizing": { "castsPerTH": 10, "ruptureSetback": 1 }
```

**The saved row** (only when Improvised):

```json
{ "custom": true, "Spell Name": "Ember Lash", "Discipline": "Evocation", "TN": "8", "TH": "2", "stage": "improvised", "casts": 7 }
```

**Engine** (all total: bad input returns `{ ok:false, why }` or null, never throws):

- `Engine.formalizing(ch, index)` → `null` for a book row, a missing row, or a Known own row. Otherwise:
  `{ casts, th, goal, ready, why }`.
  - `th` is the row's TH column as a whole number when it is one from 1 up (`/^\s*\d+\s*$/`, ≥ 1), else `null`.
  - `goal = castsPerTH × th`, or `null` with `th`.
  - `ready = goal != null && casts >= goal`.
  - `why` is set when `goal` is null: "Give it a TH (a whole number) to count toward Known." With no `formalizing` data,
    `why` is "Formalizing isn't in this data."
- `Engine.countCast(ch, index, "success" | "rupture")` → `{ ok, casts, goal, changed }`. Success: refused (`ok:false`)
  without a goal or at the goal. Rupture: `casts − ruptureSetback`, floored at 0; at 0 it's `{ ok:true, changed:false }`.
  Refused on a Known or book row.
- `Engine.setOwnStage(ch, index, "improvised" | "known")` → to Improvised sets `casts: 0`; to Known deletes both. A row
  already at the asked stage is `{ ok:true, changed:false }`.
- `Engine.formalizeSpell(ch, index)` → refused unless `ready`. Deletes `stage` and `casts`. Returns the name.
- Export the four from the engine's public list (`engine.js:11351` area).

## 9. The UI

- **The folded own line**, when Improvised, gets a line under its sub-line: "Improvised · *7 of 20* casts to Known",
  then **A success** and **A Rupture** (`data-spellcast`, `data-spellrupture`).
  - At the goal it reads "Ready: 20 of 20", with **Formalize** (`data-spellformal`, primary) and A success disabled.
  - With no goal it reads "Improvised · " + the engine's `why`, and draws no count buttons.
  - A Rupture is disabled at 0.
- **The Edit form** gets an **Improvised** checkbox (`data-spellimprov`), after TH. Ticking or unticking is one commit.
- **+ Improvise a spell** (`data-spellimprov-add`) sits beside **+ Add your own**, as a plain button. It adds the row
  open, as + Add your own does, with focus in its name field. That's a text field on purpose: the player is about to
  type a name, as today.
- **Where things land:**

| Press | Saved | Audit line (draft, voice pass) | Focus after |
|---|---|---|---|
| A success | `casts + 1` | "Ember Lash: a success (8 of 20)" | The same row's A success, or Formalize when it just became ready |
| A Rupture | `casts − 1`, floor 0 | "Ember Lash: a Rupture (6 of 20)" | The same row's A Rupture, or A success when it reached 0 |
| Formalize | stage and casts deleted | "Ember Lash is Known" | The row's Edit button |
| Improvised tick | stage + `casts: 0`, or both deleted | "Ember Lash: Improvised" / "Ember Lash: Known" | The tick |
| + Improvise a spell | a new Improvised row | "Grimoire: an improvised spell" | Its name field |

- Every press re-renders through `commit()`, so Undo is the existing toast.
- **Copy for the voice pass** (paste each into the PR as it renders): "Improvised · 7 of 20 casts to Known", "Ready: 20 of
  20", "A success", "A Rupture", "Formalize", "+ Improvise a spell", the tick's label "Improvised", the toast "Ember
  Lash is Known. Settle its Overflow with your GM.", and the `why` line.

## 10. Worked examples, as named tests

Write these first and show each failing on `main`.

1. `tests/rules.test.mjs`, **"AE1: the book's formalizing example, TH 2 takes 20 successful casts"**. An own row with
   TH "2": `goal === 20`. This is the book's own example (*Stage 2 — Known*: "TN 8 TH 2 would require 20").
2. `tests/engine.test.mjs`, **"AE1: a success counts to the goal and stops there"**. TH "1" (goal 10): nine successes →
   `casts === 9`; the tenth → `ready === true`; an eleventh → `ok:false`, still 10.
3. `tests/engine.test.mjs`, **"AE1: a Rupture sets progress back one, never below 0"**. At 3 → 2. At 0 →
   `{ ok:true, changed:false }`, `casts === 0`.
4. `tests/engine.test.mjs`, **"AE1: a TH that isn't a whole number gives no goal and says why"**. TH "", "2 (3
   unwilling)", "0" and "-1" → `goal === null`, `why` set, and a success is refused.
5. `tests/engine.test.mjs`, **"AE1: Formalize makes the row Known and keeps every typed field"**. Refused below the
   goal. At the goal: no `stage`, no `casts`, and all seven columns are identical to before.
6. `tests/engine.test.mjs`, **"AE1: an own row's stage round-trips through migrate"**. Improvised at 7 survives
   `migrate()` as is; a row with no stage gains none.
7. `tests/hostile.test.mjs`, **"AE1: a junk stage or count on an own spell opens clean"**. `stage:"banana"` → no
   stage; `casts:-4` → 0; `casts:"7"` → 0; `casts:2.9` → 2; `casts` without the stage → deleted. A `stage` on a
   **book** row is still Known or Mastered only (Decision 108).
8. `tests/smoke-sheet-skills-effects.test.mjs`, **"AE1: an Improvised own spell counts, sets back and formalizes from
   its line"**. Read the exact line text after each press: 0 of 20 → A success → "1 of 20"; A Rupture → "0 of 20"
   with A Rupture disabled; seed 19, A success → "Ready: 20 of 20" with focus on Formalize; Formalize → no progress
   line, focus on Edit; Undo → "Ready: 20 of 20" again.
9. `tests/smoke-sheet-skills-effects.test.mjs`, **"AE1: + Improvise a spell and the Edit tick set the stage"**. The
   button adds an open Improvised row with focus in its name field. On a Known row, the tick makes it "0 of …"; unticking
   removes the count, and Undo restores it.
10. `tests/smoke-table-sheet.test.mjs`, **"AE1: the seat sheet shows an Improvised spell's progress and its controls are
    dead"**. The progress text is there; pressing A success, A Rupture, Formalize and the tick changes nothing.

## 11. Tests beyond the examples

- **Totality:** the four engine functions on `{}`, `null`, a non-Arcanist, an index out of range, and a book row's
  index. Each returns null or `{ ok:false }`, never throws.
- **Voice:** the new strings pass `voice.test.mjs` (no flag ids, no "TBD").
- **Data:** a test reads `spellcraftRules.formalizing` and checks `castsPerTH === 10` and `ruptureSetback === 1`
  against `progression.known`'s words ("10 x TH", "back by 1"), so the two can't drift apart.
- **Mutation-test** each and name the test that kills it:
  - the floor at 0 (drop `Math.max`);
  - the goal's cap on a success (drop the check);
  - `migrate`'s junk-stage delete;
  - `formalizeSpell`'s ready check.

## 12. Steps

1. Run `git submodule update --init private` and `npm run test:fast` for the baseline.
2. Write examples 1–7 and show them failing. Add the data block, the four engine functions, the `grimoire()` line
   fields and the `migrate()` step with the schema bump. Run `test:fast`.
3. Write examples 8–10 and show them failing. Build the UI (§9). Run `test:fast` + `test:sheet` + `test:table`.
4. Write the §11 tests and do the mutation runs.
5. Bump app, data and schema. Add the CHANGELOG line, run `npm run changelog`, and paste the decision and its INDEX
   line.
6. Check it in the dev preview (`shadows-dev-preview`): seed a locked Arcanist (memory note: `shadows.active.v1`, then
   Open sheet), improvise a spell with TH 2, and count it to Formalize. Check at 375px that the line and its buttons
   don't spill sideways: `scrollWidth` against `clientWidth`, as `WORK-ORDERS.md` says.
7. Run the full `npm run verify`. Open the PR.

## 13. Stop and ask

- **Stop** if the Grimoire's columns aren't the seven above in any archetype the data has, if a test outside this list
  pins the own line's exact text, or if anything needs a book row to carry a stage.
- **Not a stop:** the version literals the bumps move; `docs.test.mjs` asking for the decision's INDEX line; the
  Decision 286 smoke test's line text if it reads the whole line and now finds the progress line. Update that test to
  the new text and list it in the PR.

## 14. Close-out

- `close-the-session` for **Rule or shape**:
  - STATE: the magic row says AE1 is built and AE2 is next.
  - A log entry in `docs/log/2026.md`, and a row in `docs/log/shipped.md`.
  - The plan's AE1 row marked built, with its PR.
  - INDEX: the decision's line, and the plan line's AE1.
  - The plan's §6 gains AEQ14–AEQ18 with their answers.
- **CHANGELOG** (player voice, for the voice pass): "**An improvised spell counts its way into your Grimoire.** Mark
  one of your own spells Improvised and its line keeps count of your successful casts, ten for every point of its TH.
  A Rupture sets it back one. When the count is full, Formalize makes it Known."
- **PR title:** `AE1: an Improvised spell counts its way to Known (Decision N)`. The body follows the template, with
  **Where the order didn't fit** and every new string as it renders.
- **Review checklist:**
  - Does `migrate()` turn a hostile row clean, and leave an old row exactly as it was (diff the object)?
  - Is the goal computed and never stored? (`grep -n "goal" src/engine/engine.js` shows no write into a row.)
  - Do Undo and the next character fold the row as Decision 286 requires, with the new fields restored?
  - In the browser, at 1280px and 375px: the line, both buttons, Formalize and focus after each press.
  - On the seat sheet, are the controls dead and the progress visible?
  - Are the decision's Touches complete against what was built?

## 15. Handing it over

Use the two prompts in `WORK-ORDERS.md` with this order's path, `docs/plans/magic-glow-up/AE1-formalizing.md`. The
traps:

- **TH is text.** Never `Number(row.TH)`: `Number("")` is 0 and `Number(" 2 ")` is 2. Use the regex in §8, so `"2 (3
  unwilling)"` gives no goal instead of a guess.
- **Read columns by position, as `grimoireHtml` does,** not by the literal `"TH"`. The engine reads the panel's
  `columns[3]`, so a renamed column still works.
- **`casts` without `stage` is junk** and goes in `migrate()`. Otherwise a Known row would carry a dead count.
- **Book rows aren't touched.** Their `stage` is Decision 108's `known`/`mastered`, and the new functions refuse
  them.
- **Formalize moves focus to Edit**, a button, so no keyboard rises on a phone.
