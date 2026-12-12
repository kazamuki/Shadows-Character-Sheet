# Work order AE8: Prepared magic's numbers

**Plan:** [magic-glow-up](../magic-glow-up.md), session AE8. The plan's §1 ("the player rolls; the sheet reads", "one place
works out a spell's TN and TH", "a modifier is data, never code"), its AE8 row and AE5's features table (Book's
"One free hour of Enchantment ritual time" and Blood's "+1 charge on Once-Living and Inorganic Durable Talismans", both
"read by AE8").

**Status:** drafted 2026-12-11 by Claude (Opus), as orchestrator (AE5b's reviewer). Ken answered AEQ63–AEQ72 on
2026-12-11, in the conductor session: "Defaults, AEQ65 flagged". Every question takes its default, and **AEQ65 is
"Ask Deighton"**: Book's free hour counts inside the cap as a stub, and **FN opens** on it (§3's FN block, built as
written). **Approved by Ken 2026-12-11**, in the conductor session.
**Branch:** the builder's own, cut from `main`.
**Runs ahead of the plan's order.** The plan says "AE8 last". AE6 waits on Ken's potency table and AE7 on the book, so
Ken picked AE8 now ("AE8 now (Recommended)", 2026-12-11). Its code prerequisites, AE2 and AE5, are built.
**Runs beside:** nothing open. AE6 and AE7 aren't drafted.
**Tier:** Rule or shape. A new context and a changed floor in `spellNumbers`, a form-aware casting pool, two new grant
types on the Origins, a new engine reader for what a ritual makes, a data block, and a Form choice in the cast panel. No
stored field: no character schema bump.

**What AE8 leaves for AE7, and why.** The plan's AE8 row says "AE7 for Alchemy's prose fix". The mirror's 0480
disagrees with itself about Alchemy's TH. Its *The Time* prose says "the same spell cast as Evocation with a TH of 1
becomes an Enchantment with TH 3, and Alchemy with TH 5". Its tier table, three lines below, gives a Cantrip Alchemy TH
**6**, and every Alchemy row is Evocation + 5. The minimum Alchemy TH of 5 under *Extended Time* sits between the two.
- The sheet's data follows the table (`enchantmentTimeTable`, Decision 136), and AE8 reads it as it stands.
- Which number the book means is the checklist's call, and Ken's 0480 edits land through AE7, not here.
- AE8 is built so AE7 changes only data: the TH and the time come from `enchantmentTimeTable`, the floor from
  `floors.th.byForm`, and the cap from `enchantmentExtendedTime`. No number in this order is typed into code.
- If the conductor's "prose fix" means something else in 0480's Alchemy text, it's still AE7's for the same reason: AE8
  reads only those three data keys.

**Carried over** from AE5b (PR #474) and its follow-on (#475), split as the review and the conductor found them:
- **The order's misses:**
  - **A "never reaches X" claim wasn't checked against X's readers.** AE5b's pre-flight said `weaponLine` reads only ACC
    and `attackMods`, so a Skill bonus would never reach an attack. It reads `sk.checkBonus`. Ken ruled that attacks get
    Nudge's +3 ([comment](https://github.com/kazamuki/Shadows-Character-Sheet/pull/474#issuecomment-7640273215)).
    **Every "never reaches" or "unchanged" claim in this order was checked by grepping the readers** (§5 says which).
  - **An every-Skill effect unfolded Main's untrained Combat rows** (`skillRowCarries`). #475 fixed it by tagging a
    waiting every-Skill part `everyWaiting`. AE8 adds no Skill-check source.
  - **The pre-flight said "the sheet tracks no Talisman charges yet (AE8)".** That was wrong: a catalog Talisman row
    already has charges (`gearLine`'s `charges`, `useCharge`, `rechargeGear`, Decision 121, `engine.js:3059`). Recharge
    records the row full and spends no TOL ("the sheet records that it's full, the player the price"). §5 has the row.
- **The build's misses:**
  - **It didn't run the browser preview or the 375px check.** The reviewer ran both. **§12 step 7 is the preview, written
    out step by step, and it isn't optional.** The PR says what each step showed.
  - **The reviewer's nit commit (`06270ea`):** waiting effects are read like any other trait (a filter, not a separate
    loop), and an orphan's label is the name, never the id. **Here: a prepared form, a material or an Origin the data
    no longer holds shows its name or nothing, never an id** (§8, §11).
- **Ken's answers on #474** ([comment](https://github.com/kazamuki/Shadows-Character-Sheet/pull/474#issuecomment-7645367196)):
  attack lines show no source chip, and Trackers' generic Cascade text stays as it is. Neither is AE8's to change.
- **Still true from AE1–AE5b:**
  - `commit()` takes `opts.toast` and `opts.wrap`. The cast commits with `{ wrap:true }`.
  - **A cast that moves nothing writes nothing** (AEQ29). A Talisman that Manifests spends no TOL, so its Apply reads
    Done and writes nothing (§9 says what the panel shows first).
  - **Show the UI examples failing in a clean scratch worktree of `main`**, with its own `npm ci` and the branch's test
    files copied in, never by reverting part of your own tree.
  - **Prove "nothing else moves" by a diff**: AE2's, AE4's and AE5's snapshot fixtures pass unchanged. They call
    `spellNumbers(ch, { index: 0 })` with no context and no Origin, so every key AE8 adds is a key only when there's
    something to say (as AE5b's `spend`).
  - **The read-once guard** (`engine.test.mjs`, AE2) fails on any new `.tn` or `.th` read of a spell outside its
    allowlist. AE8 adds none: the ritual's yield reads the spell's `tier`, never its TH.
  - **"Who sees each control"** (AE4's lesson): §9's last table, and a test for a character who mustn't see each one.
  - Fill only the new entry's `Built` line. After the PR-number commit, `git diff main -- docs/SCHEMA.md` is the new
    entry, its supersession marks on 339 and 340, and the §2 data comment, nothing else.
  - **Run `npm run verify` in one foreground Bash call**, and read its exit code and `# fail` line.

**Pre-flight** on `b8ed11c` (`main` after #475). At that commit:
- **Versions:** app **0.97.1** (unreleased, under `[Unreleased] — app 0.97.1`), game data **0.65**, character schema
  **0.40**, table schema **0.23**, pack schema **0.3**.
- **Numbers taken:** the last decision is **343**, the last flag **F58**, the last plan question **AEQ62**, the next free
  wish **W189**.
- **The data has every number AE8 needs**, read today only by the Magic reference (`sheet.js:988`):
  - `enchantmentTimeTable` (`shadows-data.js:6443`): per tier, `th: { evocation, enchantment, alchemy }` and
    `minTime: { enchantment: "3 hours", alchemy: "6 days" }` (text). Cantrip 1/3/6, Standard 2/4/7, Advanced 3/5/8,
    Superior 4/6/9.
  - `enchantmentExtendedTime` (`:6449`): a `note` and `reductionCapByRank: { "1": 1, … "5": 5 }`. **Nothing in the
    engine reads it** (`grep -n enchantmentExtendedTime src/engine/engine.js`: no hit).
  - `enchantmentMaterialCategories` (`:6431`): Degradable 1 charge, Once-Living 3, Inorganic Durable 5, each with
    `onRupture` and `recharging` text.
  - `spellcraftRules.floors.th.byForm` (`:6305`): `{ enchantment: 2, alchemy: 5 }`, read by `spellNumbers` (Decision
    339).
- **Book's free hour and Blood's +1 charge are text only.** Book's `features` has `{ "name": "Ritual work", "text":
  "Enchantment rituals gain 1 free hour of extended time." }`, and Blood's has "+1 charge on Once-Living and Inorganic
  Durable Talismans." (`shadows-data.js:2516`, `:2530`). Each Origin's `grants` holds only its Improvised `spellMod`.
  `originChanges` (`engine.js:7102`) skips any grant that isn't a `spellMod`.
- **`spellNumbers` already takes a form** (`engine.js:4655`). `context.form` picks a book spell's form when the spell has
  it, and names the form for typed numbers. The form's own TH floor applies.
  - **Probes**, on a Book Arcanist with Evocation 3, Enchantment 2 (Juno's file with its disciplines and Origin edited):
    - Firebolt (Standard) `{ form: "enchantment" }` → `th: 4`. `{ form: "alchemy" }` → `th: 7`.
    - Dart (Cantrip) `{ form: "enchantment", extended: 2 }` → `th: 3`: an unknown key is ignored.
    - Everlight (Enchantment only), no context → `form: "enchantment"`, `th: 3`, `sources: []`. Book's free hour isn't
      there.
    - Typed `{ tn: 7, th: 1, stage: "known" }` with `{ form: "enchantment" }` → `th: 2`, `floors: [{ on: "th", kind:
      "min", at: 2, by: 1 }]`.
  - **Mastery comes after every floor** (AEQ3), in every form. So a Mastered Enchantment form can go below 2: an AE4
    focus at TH −1 on a Mastered Everlight gives max(2, 3 − 1) − 1 = **1** today. Without a focus, every tier's
    Enchantment TH − 1 is still ≥ 2, and every Alchemy TH − 1 still ≥ 5.
  - Charging and the Sovereign Soul are applied whatever the form.
- **The cast panel already casts an Enchantment-only spell, and gets its pool wrong.** Everlight's Cast opens the panel.
  `castParts` calls `spellNumbers(ch, { index })` with no form, so Everlight reads its only form, Enchantment (TH 3).
  But:
  - the card's roll line (`spellRoll`, `engine.js:4824`) says **"Roll 5d10"** (Evocation 3 + Enchantment 2);
  - the panel's roll line (`castBodyHtml`, `sheet.js:4496`) reads `Engine.castingPool(ch)`, Evocation only: **"Roll
    3d10"**;
  - `spellcraft`'s note (`engine.js:5008`) reads the same pool. **Probe:** Hits 3, Duds 2 on Everlight → "That's more
    dice than your pool of 3 and its 10s." Five dice is the right pool.
  - The panel offers Charged and Target, and a Hold tick for a Concentration spell, as for a live cast.
  - A live spell (Dart, Firebolt) can't be prepared from the panel at all: nothing passes a form.
- **An Arcanist with no rank in the form can still Cast it.** Everlight with Enchantment 0: the card says "No
  Enchantment · TN 7 · need 3" (`spellRoll`'s `needs`), and the panel casts it on the Evocation pool.
- **Who can prepare.** `disciplineRanks` (`engine.js:5472`) gives each Discipline's `rank`. Enchantment needs
  Evocation 3 and Alchemy needs Enchantment 3 (Decision 265, the data's `prerequisite`), at creation and with IP, so a
  rank of 1 or more in a form means its prerequisite was met. The sample's Juno (Evocation 1) can't prepare anything.
- **Talismans the sheet already tracks** are catalog gear: 14 rows with `charges` (7 "charged", Once-Living, 3 charges;
  7 "durable", Inorganic, 5), `material` null on all of them. Use and Recharge work on them. **Nothing records who made
  a row**, so Blood's +1 can't tell a bought Talisman from one the player made.
- **`castLabel`** (`sheet.js:4473`) writes "Firebolt: Rupture 2 · TOL −2". It names no form.

---

## 1. Goal and Done when

An Arcanist with Enchantment or Alchemy makes a Talisman or an Artifact from the cast panel. They pick the form, say how
much extra time they spent, type the roll, and see what it came to: the TH the extra time bought, what a Rupture does to
the object, and how many charges the Talisman holds. Book's free hour and Blood's +1 charge count, from the data.

Done when:
- **The cast panel has a Form choice** for a spell with more than one form the caster can work, and says the form for a
  spell with one. Something else gets it too. Evocation is the default, so a live cast is what it was.
- **A prepared form reads its own numbers:** the form's TH from the table, less the extra time (capped by the form's
  Discipline rank, before the floor), held at 2 for Enchantment and 5 for Alchemy. The numbers line says each source:
  "TH 2: book 4, 2 extra hours −2".
- **The pool is the form's:** Evocation + Enchantment (or Alchemy) ranks, less held dice, in the roll line and in
  `spellcraft`'s note.
- **Book's free hour is one hour of extended time on every Enchantment form**, counted within the cap (AEQ65), in the
  panel and on the card's numbers line (AEQ66).
- **The outcome says what was made:** a Talisman's charges by material (Blood +1 on Once-Living and Inorganic Durable), a
  Degradable Cantrip's batch, an Overflow's stored X, what a Rupture does to the object, and when to try again after a
  Fizzle.
- **Charging, Target and Hold don't appear for a prepared form**, and the reader ignores Charging and the Soul there
  (AEQ68).
- **A form you have no rank in is refused, with why** (AEQ70). Everlight with Enchantment 0 no longer casts on the
  Evocation pool.
- **Apply writes what a cast writes:** TOL Spent by a Rupture's degree and Aid's cost, in one commit. A Talisman that
  Manifests writes nothing and reads Done (AEQ29, AEQ64).
- **The data says it:** Book's free hour is a `preparedTime` grant and Blood's charge a `talismanCharges` grant, read
  through `grantSources`, so the next Origin or a future focus needs no code.

## 2. Tier, versions, numbers

- **Rule or shape.**
- **App:** minor, **0.97.1 → 0.98.0** (a new capability).
- **Game data:** **0.65 → 0.66.** Book's grant changes a computed value (an Enchantment form's TH), and the new data
  block is read.
- **Character schema:** no move. Nothing new is stored (AEQ64's default). If Ken takes AEQ64's alternative, this order
  goes back for a rework: it would need a schema bump and its own `migrate()` step.
- **Table and pack schemas:** no move.
- **Decision:** one, **N**. **Flag FN** opens on Book's free hour: Ken answered AEQ65 "Ask Deighton" (§3 has its row).
  Take the next free F-number on `main` when built.
- **Wishes:** the build files **W189**, Talismans you make go into Gear (AEQ64's alternative, with recharging by TOL
  and Nudge's "Recharge a Talisman fully"), and **W190**, the Tremor Aberration's −1 die on a prepared pool (§7). Take
  the next free numbers on `main` if these are gone.

## 3. Decisions and the flag

Paste this as written, with N and the PR filled. Keep it short: trim the prose, never the Touches line.

```
N. **Enchantment and Alchemy are made from the cast panel: a Form choice reads the form's TH, less extra time capped by the form's rank, held at its floor, on the form's pool, and Book's free hour and Blood's +1 charge are grants.**
     *2026-12-xx · Ken + Claude · Touches: Engine.spellNumbers, context.form, context.extraTime, preparedTime, talismanCharges, Engine.castingPool, Engine.spellcraft note, Engine.applyCast hold, Engine.preparedForms, Engine.talismanYield, enchantmentTimeTable, enchantmentExtendedTime, enchantmentExtendedTime.unit, reductionCapByRank, enchantmentMaterialCategories, spellcraftRules.prepared, floors.th.byForm, Mastery, thReduction, Book Ritual work, Blood Ritual work, Origin grants, originChanges, the cast panel, Form, Extra time, Material, Charged, Target, Hold, castLabel, the spell card's numbers line, Something else, Everlight, Talisman, Artifact, Degradable batch, Extended Time, AEQ63–AEQ72, AE8*
     - **Decided:** The cast panel's Form choice (Evocation by default) passes `form` and `extraTime` to `spellNumbers`. A prepared form's TH is the table's, less the extra time and any `preparedTime` grant (Book's free hour) together, capped by the form's Discipline rank, then held at the form's floor; Mastery's −1 never takes it below that floor. Charging and the Soul don't apply to it. Its pool is Evocation + the form's rank. The outcome says what was made: charges by material, plus any `talismanCharges` grant (Blood), a Degradable Cantrip's batch, a stored X. Apply writes only what a cast writes; a form the caster has no rank in is refused.
     - **Why:** 0480's *Extended Time* and *The Roll* are numbers the sheet can read, and the plan's one reader is where they belong. Grants keep the Origins data (plan §1).
     - **Rejected:**
       - A separate Inscribe dialog: a second path to the same roll, its Rupture and its Aid (AEQ63).
       - Adding the made Talisman to Gear: a schema bump, and recharging by TOL with it (AEQ64; W189).
       - Book's free hour on top of the cap (AEQ65).
       - Mastery below a prepared floor (AEQ67): the book's "will always have a minimum TH of 2".
     - **Replaces:** Decision 339 in part (Mastery's −1 stops at a prepared form's floor; Charging and the Soul apply to a live cast only) and Decision 340 in part (the panel's pool and Hold read the form). It extends 136 (the table is read for a roll) and 342 (two new grant types on an Origin).
     - **Revisit if:** AE7 moves Alchemy's TH or floor, the book prints foci that add time or charges, or Talismans you make are tracked in Gear (W189).
     - **Built:** app 0.98.0, game data 0.66, no schema move, PR #…, log 2026-12-xx.
```

**Supersession marks, in the same commit:**
- Decision 339: `→ **Superseded in part by Decision N**: Mastery's −1 stops at a prepared form's floor, and Charging and
  the Sovereign Soul apply to a live cast only.` Its INDEX line: `→ **superseded in part by N**`.
- Decision 340: `→ **Superseded in part by Decision N**: the panel's pool, its Charged and Target controls and its Hold
  follow the Form.` Its INDEX line: `→ **superseded in part by N**`.
- INDEX §3, under the magic topic: `- **N** *(Prepared magic's numbers — magic glow-up AE8, AEQ63–AEQ72)* — the cast
  panel's Form choice makes a Talisman or an Artifact: the form's TH less extra time and Book's free hour (a
  `preparedTime` grant), capped by the form's rank, held at 2 or 5, Mastery never below it; the form's pool; what was made
  (charges by material, Blood's `talismanCharges` +1, a Degradable batch, a stored X). Nothing stored. → supersedes 339
  and 340 in part; extends 136 and 342.`

**FN, only if AEQ65 is answered "Ask Deighton"** (§5 table row, INDEX §2 line, and a `flagged`/`flagNote`/`playerNote`
on Book's `preparedTime` grant's Origin feature):
- *Question:* does Book's "1 free hour of extended time" count toward the Enchantment rank's cap, or come on top of it?
- *Stub:* within the cap (AEQ65's default). *`playerNote`:* "Whether the free hour counts toward your rank's limit is
  still being settled. The sheet counts it inside the limit."

## 4. Questions for Ken

Each has a default. A question left blank is answered "Default".

| # | Question | Default | Alternatives |
|---|---|---|---|
| **AEQ63** | **Where does a player make a Talisman or an Artifact?** | **A Form choice in the cast panel**, under Spell. It reuses the panel's roll, Aid tick, Rupture, Cascade and Undo. The title follows it: "Cast Firebolt", "Inscribe Firebolt", "Make Firebolt" (voice pass) | A separate **Inscribe** button and dialog on each card: clearer words, but a second copy of the roll, the Rupture, the Cascade and Aid |
| **AEQ64** | **Does Apply add what was made to Gear?** | **No.** The panel says what was made (charges, X, batch) and nothing is stored. A Talisman that Manifests writes nothing and reads Done (AEQ29). The player writes it into Gear by hand. W189 takes the rest: made Talismans in Gear, recharging with TOL, Blood's +1 on them, and Nudge's recharge | **Yes**: a written-in Gear row with charges. A character schema bump and `migrate()` step, and Use and Recharge on written rows. It's its own order's size, so AE8 would be reworked |
| **AEQ65** | **Book's free hour against the rank's cap** | **Inside the cap.** It's an hour of extended time you didn't have to spend, so it fills the cap first. Enchantment 1: TH −1 with no extra hours, and an extra hour adds nothing | **On top of the cap**: Enchantment 1 reaches −2. **Ask Deighton**: the default stands as a stub with a flag (FN, §3) |
| **AEQ66** | **Where does Book's free hour show?** | **Everywhere an Enchantment form's TH shows**: the card's numbers line ("TH 2: book 3, Book −1") and the panel. It's always free, so a Book Arcanist's Talisman TH is always one lower | Only in the panel, while preparing |
| **AEQ67** | **Mastery's −1 on a prepared form** | **Never below the form's floor.** 0480: "Enchantment will always have a minimum TH of 2, and Alchemy a minimum TH of 5." A live cast keeps AEQ3 (Mastery the only way to TH 0). Today this moves only a Mastered Enchantment form with a TH −1 focus (1 → 2) | AEQ3's order everywhere: a Mastered Talisman can reach TH 1 |
| **AEQ68** | **Charging and the Target in a prepared roll** | **Not asked, and ignored by the reader.** Charging is a Standard Action in a fight. A Talisman's target is whoever it's released at, later | Keep both as for a live cast |
| **AEQ69** | **The Talisman's material** | **A Material choice for Enchantment, blank until picked.** It changes only the words: charges and what a Rupture does to the object. Nothing waits on it. Alchemy has no choice: any Rupture destroys an Artifact | Default to Once-Living; or no choice, and list all three |
| **AEQ70** | **A form you have no rank in** (Everlight with Enchantment 0) | **Refused, with why**: "Everlight is made with Enchantment, and you have no rank in it." The card's Cast stays, and the panel says it. Today it casts on the Evocation pool | Cast as today; or disable the card's Cast |
| **AEQ71** | **Your own spells (Grimoire rows you wrote)** | **No Form choice.** An own row casts as today. Its typed TH is an Evocation TH, and a prepared one would need the improvised rules (AE6). Something else covers an Artifact the GM sets numbers for | A Form choice on own rows, reading the typed TH as the form's |
| **AEQ72** | **Extra time past the cap** | **The choice stops at the cap** (after Book's free hour), and the panel says "Your Enchantment rank caps it at −2." | Let it go higher, with a note that more time adds nothing |

## 5. The assumption sweep

Every row was found by grepping its readers at `b8ed11c`. "Unchanged" claims name the grep.

| What | Today (where) | After | Readers checked |
|---|---|---|---|
| `spellNumbers` context | `charged`, `soul`, `form`, `intervention` (`engine.js:4655`). Unknown keys ignored | Adds `extraTime`. A prepared form applies it and `preparedTime` grants, before the floor. Charging and the Soul are skipped for a prepared form. A `time` key only when a time source applies | `grep -n "spellNumbers(" src`: `castParts` (`sheet.js:4464`), `grimoire` (`engine.js:4851`, `:4861`), `applyCast` (`:5035`). AE2/AE4/AE5 snapshots call it with no context and no Origin: unchanged |
| Mastery's −1 | After every floor, any form (`engine.js:4734`) | A prepared form: after the floor, but never below it (AEQ67). Live: unchanged | The card's numbers line (`spellNumbersLines`, `sheet.js:2949`, says "held at" before Mastery) and the panel. Snapshots: no Mastered row moves without a focus (every table TH − 1 ≥ its floor). **Check by script**, not this claim |
| The grimoire card's TH | `spellNumbers(ch, { index })` | A Book Arcanist's Enchantment form shows the free hour (AEQ66). Nothing else moves | `grimoire()` lines (`engine.js:4861`), `spellRollHtml` (`sheet.js:2936`), `spellNumbersHtml`. `masteryCost` reads `form.th` (printed): unchanged. `startingSpells` reads `printedTH`: unchanged |
| `castingPool(ch)` | Evocation only, less held (`engine.js:4759`) | `castingPool(ch, form)`: a prepared form adds its Discipline's rank and names `needs` at rank 0. No argument, or the live form: the same object as today | Three callers: `grimoire` (`:4838`), `spellcraft`'s note (`:5008`), `castBodyHtml` (`sheet.js:4496`). `grimoire().pool` is read by the Casting pool line (`sheet.js:3088`), Beyond your pool (`:3099`, `:3136`, `:3149`), the book picker (`:3018`) and the Grimoire's status (`:2985`). Only `spellcraft` and `castBodyHtml` pass a form |
| `spellcraft`'s pool note | Evocation's pool | The numbers' form's pool | `castBodyHtml`'s `data-castnote`. AE3's test "more dice than the pool is a note" uses a live spell: unchanged |
| `applyCast` Hold | Holds a worked Concentration book spell when `opts.hold` | Never for a prepared form (the object holds it, 0480's *Concentration in an inscribed spell*) | `castBodyHtml`'s Hold tick, `bindSpellCast`. `holdSpell`'s other callers (the card's Hold): untouched |
| Charged and Target controls | Drawn on every cast (`sheet.js:4510`) | Hidden for a prepared form | `castParts`' `ctx` |
| Book's and Blood's "Ritual work" | Text in `features` (`shadows-data.js:2516`, `:2530`) | Text stays. Each Origin's `grants` gains the grant that does it | `optionFeatures` and `originBodyHtml` (`shared.js:1695`) draw the text, unchanged. `originChanges` (`engine.js:7102`) skips non-`spellMod` grants: unchanged, so "What it changes" doesn't say it twice. `traitGrants`' comment ("An Origin … carries only `spellMod`s today", `engine.js:335`) is a reader: update it |
| New grant types | — | `preparedTime` and `talismanCharges`, read through `grantSources(ch, false)` by `spellNumbers` and `talismanYield` | `wornGrant` (`engine.js:1288`) lists what gear may carry: unchanged, so a gear row can't carry either. `givesOf`: unchanged. `traitGrants`' callers read `derivedMod`, `statMax`, `startingCredits` by type: a new type reaches none |
| `enchantmentExtendedTime` | Read by the Magic reference only (`sheet.js:989`) | Also by `spellNumbers` (`reductionCapByRank`, new `unit`) | The reference reads `note` and `reductionCapByRank`: unchanged |
| `enchantmentMaterialCategories` | Magic reference only (`sheet.js:988`) | Also by `talismanYield` (`charges`, `name`, `onRupture`) | The reference: unchanged |
| `spellcraftRules` | No `prepared` block | `spellcraftRules.prepared` (§8) | The Magic reference's `spellcraftWorkings` (`sheet.js`) lists named keys, so a new block doesn't render by accident. **Check** it doesn't, and the data key guard (`engine.test.mjs:372`) reads every new key |
| `castLabel` | "Firebolt: Rupture 2 · TOL −2" | A prepared form names it: "Firebolt Talisman: Rupture 2 · TOL −2", "Dart Artifact: Cascade (Rupture 3) · TOL −3" | The audit line and the toast. AE3's smoke tests pin live labels: unchanged |
| The panel's title | "Cast Firebolt" / "Cast a spell" (`openCast`, `sheet.js:4566`) | Follows the form (AEQ63): "Inscribe Firebolt", "Make Firebolt". The TOL popover's "Cast a spell" stays | `#modal-title`. AE3's tests read "Cast Firebolt" on live casts: unchanged |
| Catalog Talismans | Charges, Use, Recharge (`engine.js:3059–3166`) | **Untouched.** Blood's +1 doesn't reach a bought Talisman: nothing says who made it | `gearLine`, `useCharge`, `rechargeGear`, Loadout's charge controls |
| AE5b's Nudge "Recharge a Talisman fully" | Text on the intervention | Unchanged (W189) | `interventions()` |
| The Tremor Aberration, "−1 die on Enchantment and Alchemy rolls" | Description text, no grant | Unchanged. The prepared pool doesn't take it (W190) | `aberrationState` |
| Text that names the rule | `enchantmentExtendedTime.note`, the data comment above `spellcraftRules` (`shadows-data.js:6265`), Decision 136's entry | The comment gains `prepared` and the grant types. The note stays (it's 0480's). `git grep -n "extended time\|Extended Time" src docs/VOICE-APP.md` has no other player text | — |
| The seat sheet | Cast drawn disabled (`smoke-table-sheet.test.mjs:538`) | Unchanged: the panel never opens on a seat | — |

## 6. Read first

- `CLAUDE.md`: constraints 5, 7, 8; *Decisions*; *Flags*; *Change tiers*.
- `docs/SCHEMA.md` §4: Decisions **136**, **339**, **340**, **342**, **343** (Aid in a cast), and **265** (the
  prerequisites).
- `private/crb/0480_Magic.md`: *Advanced Practice*, from "Enchantment and Alchemy are not cast" through *The Roll*
  (materials, *The Time*, *Extended Time*, the five outcomes), and *Degradable Talismans* (the batch). `0411_Arcanist.md`:
  Book's and Blood's features.
- `src/engine/engine.js`: `spellForms`, `spellForm`, `spellNumbers`, `castingPool`, `spellRoll`, `grimoire`,
  `spellcraft`, `applyCast`, `disciplineRanks`, `grantSources`, `traitGrants`, `originChosen`.
- `src/ui/sheet.js`: the cast panel (`freshCast` through `bindSpellCast`, `sheet.js:4436–4625`), `spellNumbersLines`,
  `spellRollHtml`, the Magic reference's `enchantmentMaterialCategories` renderer.
- `tests/smokekit.mjs`: `castFixture`, `setCast`, `ownSpell`.

## 7. Out of scope

- **Talismans in Gear, recharging with TOL, and Blood's +1 on a stored Talisman** (AEQ64; W189).
- **Artifacts' uses and rest.** 0480: "decided during design". The panel says so.
- **An Improvised prepared spell's numbers** (AE6). Something else takes the GM's typed TN and TH.
- **Own rows in a prepared form** (AEQ71).
- **The time a ritual takes, as a clock.** The panel shows the minimum (the table's text) and the extra; nothing counts
  hours or days.
- **The Tremor Aberration's −1 die** (W190). It's description text today, and a grant would be its own change.
- **AE7's data:** TN −1, Alchemy's TH, X1/X2/X+, explosions past TH. AE8 reads the data as it stands.
- **The catalog's Talismans** and the Loadout's charge controls.
- **Between the Lines and Feel the Flow.** Text, as AE5 left them.

## 8. The shapes

**Data, `spellcraftRules.prepared`** (new):
```json
"prepared": {
  "forms": ["enchantment", "alchemy"],
  "unit": { "enchantment": { "one": "hour", "many": "hours" }, "alchemy": { "one": "day", "many": "days" } },
  "batch": { "material": "degradable", "tier": "cantrip", "countFrom": "enchantment", "perX": 1 },
  "fizzleText": "Nothing is corrupted. Try again after 1 {unit}.",
  "destroyedText": { "alchemy": "An Alchemical Rupture destroys the object outright, whatever it was made of." },
  "artifactText": "The Artifact holds. Its uses, and how long it rests between them, are set when it's designed, with your GM."
}
```
- `forms` lists the prepared Disciplines (never "every form but the live one" in code).
- `destroyedText` is a map of text by form. Add its path to the key guard's `MAPS` (`engine.test.mjs`), as
  `refusalText` is.
- Copy is for the voice pass.

**Data, the Origins:**
- Book's `grants` gains `{ "type": "preparedTime", "discipline": ["enchantment"], "amount": 1 }`.
- Blood's gains `{ "type": "talismanCharges", "material": ["once-living", "inorganic-durable"], "amount": 1 }`.
- Well-formed: `discipline` or `material` a non-empty list of strings, `amount` a whole number from 1, no other key. A
  malformed one is ignored.

**`Engine.spellNumbers(ch, ref, context)`** (changed):
- `context.extraTime`: a whole number from 0. Anything else reads as 0.
- When `form` is in `prepared.forms`:
  - `free` = the sum of `preparedTime` grants matching the form (`grantSources(ch, false)`, once each);
  - `cap` = `reductionCapByRank` at the form's Discipline rank, or the highest row at or below it (a rank past 5 takes
    5's), 0 at rank 0;
  - the free time fills the cap first: `freeCounted = min(free, cap)`, `paidCounted = min(extraTime, cap − freeCounted)`;
  - sources, after the `spellMod`s on TH: `{ kind:"freeTime", on:"th", amount:−freeCounted, from:<the grant's source
    name, "Book"> }` and `{ kind:"extraTime", on:"th", amount:−paidCounted, from:"2 extra hours" }`, each only when not
    0;
  - Charging and the Soul are skipped (AEQ68);
  - then the floor, then Mastery, which never goes below the form's floor (AEQ67);
  - the result gains `time: { form, unit, free, freeCounted, extra, paidCounted, cap }` **only** when `free` or `extra`
    is more than 0.
- A live form: unchanged, `extraTime` ignored.
- Total: never throws; returns what it returns today on any input it took before.

**`Engine.castingPool(ch, form)`** (changed): no `form`, or the live one → today's object, unchanged. A prepared form →
`{ rank, discipline: "Evocation + Enchantment", parts: [{ discipline, rank }], held, rolls, needs, form, text }`, where
`needs` names the form's Discipline at rank 0. An unknown form → null.

**`Engine.spellcraft(ch, numbers, roll)`** (changed): the pool note reads `castingPool(ch, numbers.form)`.

**`Engine.applyCast`** (changed):
- `opts.hold` is ignored for a prepared form.
- A form whose Discipline is at rank 0 is refused with `preparedForms`' `why`, writing nothing.

**`Engine.preparedForms(ch, ref)`** (new): the forms the panel offers for a Grimoire book row (`{ index }`), a book spell
(`{ spellId }`) or Something else (`{}`).
- Returns `[{ id, name, live, rank, can, why, unit, minTime, cap }]`, in `forms.disciplines` order.
- A book spell offers its `spellForms`. Something else offers every form.
- `can` is false at rank 0 (never for the live form), with `why`: "Everlight is made with Enchantment, and you have no
  rank in it." Something else: "You have no rank in Alchemy."
- `minTime` is the table's text ("4 hours"), or null for Something else and the live form.
- An own row or a missing spell → `null` (AEQ71). No Grimoire → `null`.

**`Engine.talismanYield(ch, { material, tier, x })`** (new): what a Talisman made of `material` holds.
- `material` is an `enchantmentMaterialCategories` id. Unknown → `null`.
- Returns `{ material: { id, name }, charges, parts: [{ from, amount }], batch, keepsX, onRupture }`.
  - `charges` = the material's `charges` plus every matching `talismanCharges` grant. `parts` lists the material and
    each grant ("Once-Living 3", "Blood +1").
  - `batch`: when `material` and `tier` match `prepared.batch` → `{ count, parts }`, `count` = the `countFrom`
    Discipline's rank plus `perX` × `x`. Else null.
  - `keepsX` = `x` when there's no batch and `x` > 0, else 0.
- Total: junk `x` reads as 0.

## 9. The UI

**The cast panel**, opened as today from a card's Cast or the TOL popover's Cast a spell:
- **Form**, under Spell (or first, from a card). Drawn as a choice when `preparedForms` has two or more entries, as a
  line ("Enchantment only · 3 hours") when it has one, and not at all when the caster has no prepared rank and the spell
  is live. Options read "Cast it now (Evocation)", "A Talisman (Enchantment)", "An Artifact (Alchemy)"; one that can't be
  worked is listed, disabled, and its `why` shows when picked. The default is the live form, or the spell's only form.
- **Title** follows the form: "Cast Firebolt", "Inscribe Firebolt", "Make Firebolt" (AEQ63, voice pass). The menu panel
  keeps "Cast a spell".
- **A prepared form shows:**
  - **Extra time**: "None", "1 extra hour", … up to the cap less the free hour. A line under it: "Minimum 4 hours.
    Book's free hour counts toward your Enchantment rank's −2." (only the parts that apply; AEQ72's line at the cap).
  - **Material** (Enchantment only, AEQ69): blank, Degradable, Once-Living, Inorganic Durable.
  - The roll line from the form's pool: "Roll 5d10 · TN 8 · need 2".
  - The numbers line: "TH 2: book 4, 2 extra hours −2".
  - The Aid tick (it's a Spellcraft roll, AE5b).
  - **Not** Charged, Target or Hold.
- **The outcome, prepared**, under the existing outcome line:
  - Manifest or Overflow, Enchantment, with a material: "The Talisman holds 4 charges: Once-Living 3, Blood +1." An
    Overflow adds "It releases at 2x every time." A Degradable Cantrip: "3 Talismans, 1 charge each: Enchantment 2, +1
    for the Overflow." With no material: "Pick the material to see its charges."
  - Alchemy: `artifactText`.
  - Fizzle: `fizzleText` with the form's unit.
  - Rupture or Cascade: the material's `onRupture` (Enchantment), or `destroyedText.alchemy`.
- **Apply** is the cast's commit. A Rupture writes TOL Spent, and Aid its cost. A Manifest that moves nothing reads Done
  and writes nothing (AEQ29). The audit line names the form (§5).

**Where things land**

| Press | What's written | Focus goes to |
|---|---|---|
| Form changed | nothing (draft) | the Form choice, after the redraw |
| Extra time or Material changed | nothing (draft) | that control |
| Apply, Rupture (prepared) | TOL Spent + degree (and Aid's cost), one commit | as a cast: the Cast that opened it, else `castLiveSel` |
| Apply, Cascade (prepared) | the same, then the Cascade view in the dialog | Record (as a cast) |
| Done (a Manifest that moves nothing) | nothing | as a cast |
| Undo | the commit reversed | as a cast |

**Who sees each control**

| Control | Drawn for | Never for |
|---|---|---|
| Form, as a choice | a caster with a prepared rank ≥ 1, on a spell with that form, or Something else | Juno (Evocation 1), own rows, the seat (the panel never opens there) |
| Form, as a line | an Enchantment-only or Alchemy-only spell | live-only spells with no prepared rank |
| Extra time, Material | a prepared form | a live cast |
| Charged, Target, Hold | a live cast | a prepared form |

## 10. Worked examples, as named tests

Write these first and show each failing on `main`, **in a scratch worktree of `main`** with its own `npm ci` and the
branch's test files copied in, or say why one already passes. **Read THs, caps and charges from the data**, never by
hand. Characters: castFixture-style, Evocation 3 (`disciplines: { evocation: 2, … }` on base 1), TOL set by
`adjustments`.

1. `engine.test.mjs`, **"AE8: extra time lowers a prepared form's TH, capped by its rank and held at its floor"**:
   Enchantment 2, Firebolt (Standard, Enchantment TH 4):
   - `{ form: "enchantment" }` → `th: 4`, no `time` key; `extraTime: 1` → 3; `extraTime: 2` → 2, a source `{ kind:
     "extraTime", on:"th", amount:−2, from:"2 extra hours" }`; `extraTime: 3` → 2, `time.paidCounted` 2;
   - Everlight (Cantrip, TH 3), `extraTime: 2` → 2 with `floors: [{ on:"th", kind:"min", at:2, by:1 }]`;
   - Enchantment 3, Alchemy 2, Firebolt `{ form: "alchemy", extraTime: 2 }` → 5; Dart (Cantrip, TH 6) the same → 5,
     held at 5;
   - `{ form: "evocation", extraTime: 2 }` and `{ extraTime: 2 }` on Firebolt → `th: 2`, no source: a live cast ignores it;
   - `extraTime` of −1, 1.5, "2", null, {} → as 0.
2. `engine.test.mjs`, **"AE8: Book's free hour fills the cap first"**: a Book Arcanist.
   - Enchantment 1, Firebolt Enchantment: no extra → `th: 3`, a source `{ kind:"freeTime", amount:−1, from:"Book" }`;
     `extraTime: 1` → still 3 (AEQ65).
   - Enchantment 2: no extra → 3; `extraTime: 1` → 2.
   - Enchantment 0: no reduction (cap 0).
   - Alchemy: no free hour (the grant names Enchantment).
   - Blood and Bound: no free hour.
   - The card: a Book Arcanist's Everlight line has `th: 2` and the free-hour source (AEQ66).
3. `engine.test.mjs`, **"AE8: Mastery never takes a prepared form below its floor"**:
   - a Mastered Everlight with a TH −1 focus (AE4's written-in row, In use): `th: 2` (it's 1 on `main`);
   - a Mastered Dart, live, with the same focus: `th: 0` (AEQ3, unchanged);
   - Book, Enchantment 2, Mastered Firebolt, `extraTime: 1`: 4 − 2 = 2, then Mastery holds at 2.
4. `engine.test.mjs`, **"AE8: a prepared roll reads the form's pool, and ignores Charging and the Soul"**: Enchantment 2.
   - `castingPool(ch, "enchantment")` → `rolls: 5`, parts Evocation 3 and Enchantment 2. `castingPool(ch)` → today's
     object (`deepEqual` against a copy taken before any change).
   - `spellcraft` on Everlight's numbers with Hits 3, Duds 2 → no note; Hits 4, Duds 2 → "…your pool of 5…". On `main`
     the first gives the pool-of-3 note.
   - Firebolt `{ form: "enchantment", charged: 3, soul: "unwilling" }` → TN 8, TH 4: neither applies.
5. `engine.test.mjs`, **"AE8: what a Talisman holds"**: `talismanYield`.
   - Once-Living, no Origin → 3, parts `["Once-Living 3"]`. Blood → 4, `["Once-Living 3", "Blood +1"]`. Inorganic
     Durable, Blood → 6.
   - Degradable, Blood → 1, no grant part.
   - Degradable Cantrip, Enchantment 2 → `batch.count` 2; with `x: 1` → 3. Degradable Standard → no batch.
   - Once-Living with `x: 2` → `keepsX: 2`.
   - `"nope"`, null, `{}` → null.
6. `engine.test.mjs`, **"AE8: the forms a spell offers"**: `preparedForms`.
   - Firebolt, Enchantment 2, Alchemy 0 → three entries; Alchemy `can: false`, why "Firebolt is made with Alchemy, and you
     have no rank in it." (match the copy in §8).
   - Everlight → one entry, Enchantment.
   - Juno (Evocation 1) on Dart → Enchantment and Alchemy `can: false`.
   - An own row → null. Something else → three entries, `minTime` null.
   - `applyCast` on Everlight with Enchantment 0, Hits 0, Duds 2 → refused, nothing written (on `main` it writes a
     Rupture 2).
7. `smoke-sheet-play-hits.test.mjs`, **"AE8: Inscribe a Talisman: the form, extra time, the pool and a Rupture with one
   Undo"**: castFixture with Firebolt, Enchantment 2, a Blood Origin, TOL 3. Cast → Form "A Talisman (Enchantment)" →
   the title reads "Inscribe Firebolt", Charged and Target are gone, the roll line reads "Roll 5d10 · TN 8 · need 4" →
   Extra time "2 extra hours" → "need 2", numbers line "TH 2: book 4, 2 extra hours −2" → Material Once-Living → Hits 2,
   Duds 0 → Manifest, "The Talisman holds 4 charges: Once-Living 3, Blood +1.", the button reads Done → Done writes
   nothing (audit length unchanged). Again with Hits 1, Duds 3 → "Rupture 2", the material's `onRupture` → Apply → TOL
   Spent 2, audit "Firebolt Talisman: Rupture 2 · TOL −2" → Undo → 0. **Reads** the existing `data-castroll`,
   `data-castnums`, `data-castout`, and §9's new Form, Extra time and Material controls.
8. `smoke-sheet-play-hits.test.mjs`, **"AE8: an Enchantment-only spell is made, never cast live"**: castFixture with
   Everlight, Enchantment 2. Cast → the Form line "Enchantment only · 3 hours", no choice, no Charged, Target or Hold,
   "Roll 5d10". Enchantment 0: the panel shows the refusal, and Apply is disabled. **Reads** `data-castroll` (which
   reads "Roll 3d10" on `main`).
9. `smoke-sheet-play-hits.test.mjs`, **"AE8: a live cast is what it was"**: castFixture with Firebolt and no prepared
   rank: no Form control, Charged and Target drawn, title "Cast Firebolt". With Enchantment 2, Form defaults to "Cast it
   now (Evocation)" and the panel matches AE3's (its existing tests pass unchanged).
10. `smoke-sheet-play-hits.test.mjs`, **"AE8: Something else makes an Artifact"**: Enchantment 3, Alchemy 1, the TOL
    popover → Cast a spell → Something else, TN 8, TH 7, Form "An Artifact (Alchemy)" → Extra time stops at "1 extra
    day" (AEQ72), "need 6", "Roll 4d10" → Hits 6, Duds 0, 10s 2 → "Manifest, 2x" and the `artifactText` line → Done.

## 11. Tests beyond the examples

- **Totality** (`engine.test.mjs`): `preparedForms`, `talismanYield`, `castingPool(ch, form)` and `spellNumbers` with
  `extraTime` on `{}`, `null`, a Vampire, a draft, an Arcanist with no disciplines, and a hostile file
  (beside AE3's "casting, spellcraft and applyCast are total"). None throws.
- **Malformed grants** are ignored: `preparedTime` with `amount` 0, −1, "1", 1.5, no `discipline`, an extra key;
  `talismanCharges` the same with `material` (via `withData` on Book and Blood).
- **An orphan Origin** (an id the data no longer has) gives no free hour and no charge, and shows no id.
- **Nothing else moves** (by diff, *How exact to be*): AE2's, AE4's and AE5's fixtures pass unchanged. Then a script over
  every book spell × Known/Mastered × each form × Evocation 1 and 3 × Enchantment and Alchemy 0–3, no Origin, no
  context: `spellNumbers` equals a fixture taken on `main` **before** the engine changes, in a scratch worktree, except
  the rows AEQ67 names (Mastered prepared forms with a TH focus; there are none without one, so the diff should be
  empty). Keep it as `tests/ae8-snapshot.fixture.json` with its maker `tests/ae8-snapshot.mjs`.
- **Voice** (`voice.test.mjs` runs over rendered copy): no "TBD", flag id or data key in the new lines.
- **Mutation tests**, each run against the pre-fix line and reported in the PR:
  - the free time filling the cap first (swap the order: example 2's Enchantment 1 case fails);
  - Mastery's prepared floor (remove it: example 3 fails);
  - the live form ignoring `extraTime` (drop the form check: example 1's live case fails);
  - `castingPool`'s no-argument object (example 4's `deepEqual`);
  - Charging skipped for a prepared form.
  For each, say whether a second path covers the line.

## 12. Steps

1. `git submodule update --init private`, then `npm run test:fast` for the baseline.
2. **Take the snapshot first**, in a scratch worktree of `main` with its own `npm ci` (never by checking `main`'s
   `src/` out into your own tree): write `tests/ae8-snapshot.mjs`, run it there, and copy the fixture back.
3. Write examples 1–6, and show them failing. Build the data (`spellcraftRules.prepared`, the two grants), then
   `spellNumbers`' context and floor, `castingPool(ch, form)`, `spellcraft`'s note, `preparedForms`, `talismanYield` and
   `applyCast`'s two changes. Update `traitGrants`' comment. Bump the game data. Run `test:fast`, and commit.
4. Write examples 7–10, and show them failing **in the scratch worktree of `main`**. Build the panel's Form, Extra time
   and Material, the hidden controls, the outcome lines, the title and `castLabel`. Run `test:fast` and `test:sheet`,
   and commit.
5. Write §11's tests and do the mutation runs. Commit.
6. Bump the app (`npm run bump -- 0.98.0`). Add the CHANGELOG line, run `npm run changelog`. Paste the decision, its INDEX
   line and both supersession marks (Touches whole). File W189 and W190. Commit.
7. **Run it in the dev preview** (`shadows-dev-preview`), and say in the PR what each step showed. Seed a locked
   Arcanist (`shadows.active.v1`; Juno's file with `archetypeChoices.disciplines` set to `{ evocation: 2, enchantment: 2
   }`, `origin: "blood"`, and Firebolt and Everlight in the Grimoire):
   - Firebolt's Cast → Form "A Talisman" → the title, the roll line, Charged and Target gone → Extra time 2 → Material
     Once-Living → Hits 2, Duds 0 → "4 charges" → Done. Then Hits 1, Duds 3 → Apply → TOL −2 → Undo.
   - Firebolt's Cast with Form left on Evocation: the panel is AE3's.
   - Everlight's Cast: the form line, "Roll 5d10". Its open card's numbers line.
   - Switch the Origin to Book (Admin): Everlight's card reads TH 2 with "Book −1".
   - Set Enchantment to 0: Everlight's panel refuses, and Apply is disabled.
   - The TOL popover → Cast a spell → Something else → Form "An Artifact" (with Enchantment 3, Alchemy 1).
   - Juno as she is (Evocation 1): no Form control on any spell.
   - **At 1280px and 375px**, with the panel open on a prepared form, compare `document.documentElement.scrollWidth`
     with `clientWidth`, and check no element in `#modal` is past the viewport's right edge. Put the numbers in the PR.
8. **Commit, then run `npm run verify` in one foreground Bash call**, read its exit code and `# fail` line, and put both
   in the PR. Open the PR.

## 13. Stop and ask

- **Stop** if:
  - anything needs an Origin, archetype, material or form id in code (Book is found by its `preparedTime` grant, Blood by
    `talismanCharges`, the batch by `prepared.batch`, the prepared forms by `prepared.forms`);
  - anything needs a stored field;
  - AE2's, AE4's or AE5's fixture moves, or AE8's snapshot diff has a row AEQ67 doesn't name;
  - a live cast's panel, numbers or label changes;
  - the mirror's 0480 materials, time table or Extended Time cap disagree with the data;
  - the free hour, Blood's charge or the extra time reaches a live cast;
  - the panel would roll Spellcraft at TOL 0 or below.
- **Not a stop:**
  - the version literals the two bumps move;
  - `docs.test.mjs` asking for the decision's INDEX line or the supersession marks;
  - AE3 tests that pin the panel's markup shifting for the Form row, where the live cast's text is unchanged;
  - the Magic reference's text staying as it is (it's 0480's words).

## 14. Close-out

- `close-the-session` for **Rule or shape**:
  - **STATE:** the magic row says AE8 is built, and what's next (AE6, waiting on Ken's potency table; AE7, on the book).
  - **Logs:** a log entry in `docs/log/2026.md`, and a row in `docs/log/shipped.md`.
  - **The plan:** its AE8 row marked built, with its PR. §6 gains AEQ63–AEQ72 with their answers. The *Order* paragraph
    notes AE8 ran before AE6 and AE7.
  - **INDEX:** the decision's line, the supersession marks on 339 and 340, the plan line's AE8, and W189 and W190.
- **CHANGELOG** (player voice, for the voice pass):
  - "**Make a Talisman or an Artifact.** With Enchantment or Alchemy, the cast panel asks which form you're making. Say
    how much extra time you spent and the sheet lowers the Threshold, up to what your rank allows. It reads your full
    pool, and tells you what you made: how many charges the Talisman holds, or what a Rupture did to it. A Book
    Arcanist's free hour and a Blood Arcanist's extra charge count."
  - "**Fixed:** an Enchantment-only spell's cast counted only your Evocation dice."
- **PR title:** `AE8: Prepared magic's numbers (Decision N)`. The body follows the template, with **Where the order
  didn't fit**, every new string as it renders, the preview's results, the 375px numbers and the verify line.
- **Review checklist:**
  - Is a live cast unchanged: its panel, numbers, pool, label and the AE3 tests?
  - Does extra time reach only a prepared form, capped by that form's own rank, before the floor? Does the free hour
    fill the cap first, and only for Enchantment?
  - Does Mastery stop at a prepared form's floor and keep AEQ3 on a live cast?
  - Is the pool the form's in the roll line and in `spellcraft`'s note? Is `castingPool(ch)` with no form the same object?
  - Are Charging, the Soul and Hold out of a prepared roll, in the panel and in the engine?
  - Does Blood's +1 reach only Once-Living and Inorganic Durable, and never a catalog Talisman?
  - Is a form at rank 0 refused, in the panel and by `applyCast`, writing nothing?
  - Is nothing stored? Does a prepared Manifest read Done and write nothing?
  - Do the snapshot fixtures pass unchanged, and was AE8's snapshot taken on `main` before the change?
  - Is no id in code (`git grep -n '"book"\|"blood"\|"degradable"\|"once-living"' src/engine src/ui`)?
  - Does an orphan Origin give nothing, and show no id?
  - Is the SCHEMA diff the entry, the two supersession marks and the §2 comment, with the Touches whole and the entry
    under 350 words?
  - Did every `Decision N` the build wrote get its number (`git grep -n "Decision N\b"` against `main`)?
  - At 375px, does the panel fit with the Form, Extra time and Material rows? Check it in the preview.

## 15. Handing it over

Use the two prompts in `WORK-ORDERS.md` with this order's path, `docs/plans/magic-glow-up/AE8-prepared-magic.md`. The
traps:

- **The cap is the form's own Discipline rank**: Enchantment's for a Talisman, Alchemy's for an Artifact, never
  Evocation's.
- **The free hour fills the cap first.** `min(free, cap)`, then the paid hours in what's left.
- **Extended Time comes before the floor; Mastery after it, and never below it for a prepared form.** A live cast keeps
  AEQ3.
- **Every new key is a key only when there's something to say.** The snapshots compare whole results.
- **`castingPool(ch)` with no form returns today's object exactly.** `grimoire().pool` carries it to five places on the sheet.
- **No form in code.** The prepared forms are `prepared.forms`; the live one is `castingPool.discipline`.
- **Blood's +1 never reaches the catalog's Talismans.** It's on what you make, and nothing says who made a bought one.
- **A prepared Manifest writes nothing**, so it reads Done (AEQ29). Don't add a write to make an audit line.
- **Take the snapshot on `main` before the engine changes**, in a scratch worktree with its own `npm ci`.
- **Run the preview and the 375px check.** The last build skipped both; they're step 7, and the PR says what each showed.
- **Verify in one foreground call, and read the exit code.**
- **Write the decision short.** Trim the prose, never the Touches.
