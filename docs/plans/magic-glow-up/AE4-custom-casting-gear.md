# Work order AE4: a custom item that changes casting

**Plan:** [magic-glow-up](../magic-glow-up.md), session AE4. The plan's §1 ("a modifier is data, never code"), §4 (the sheet
playing a rule the book doesn't print), §5 (there are no casting foci in 0480 or 0460), and Ken's AEQ8 and AEQ11. It takes up
W109's first piece (`WISHLIST.md`): a written-in row that switches on what a book row's data switches on.

**Status:** drafted 2026-12-10 by Claude (Opus), as orchestrator (AE3's reviewer). Ken answered AEQ36–AEQ42 the same day: **all Default**. **Approved by Ken 2026-12-10**, in the conductor session (AEQ40 and AEQ36 put on their own, "They stack" and "Helps only"; the other five as "All Default").
**Branch:** the builder's own, cut from `main`.
**Runs beside:** AE5 can run at the same time. AE4 touches gear rows, Loadout and print, and AE5 touches the wizard and the
Origins, so their only shared files are `engine.js` (different functions), the ledger, the versions and the changelog. If
both are open, whichever merges second takes the next free decision number and the next schema version (*Steps*).
**Tier:** Rule or shape. A saved-file field, a widened writer, a new engine writer and reader, and a Loadout control.

**Carried over** from AE3 (PR #467), split as the review found them:
- **The order's misses:**
  - **It named the wrong reader.** It said every TOL reader reads `casting(ch).tol`, but Custom's Uses magic has a TOL and
    no Grimoire, so the build needed `Engine.tolLeft`. **This order names each reader by what it returns for every kind of
    row it can meet** (§5): catalog, written-in, missing, a part-used magazine.
  - **It wrote a twin out.** The panel was missing the card's Overflow lines, and Trackers was a fifth reader of TOL left
    that disagreed with the other four. **Here the twins are the gear row, the spell card, the cast panel and print.** All
    four are in §5, and all four are in the tests.
  - **It sent focus somewhere that could be gone.** When a cast left the caster Exhausted, Cast was disabled, so focus fell
    to the page body. §9's table names where focus goes after every press, including when the control that opened it is
    no longer drawn.
  - **It didn't follow a number across a threshold.** A TH 0 spell lost its Cast, but the Sovereign Soul can raise TH 0
    back to a roll. **§5 names every threshold a modifier can push a spell's numbers across**, and §10 tests each one.
- **The build's misses:**
  - Its first verify ran before the work was committed.
  - It ended a turn with the work uncommitted.
  - The decision went over the 350-word cap again. **§3's draft is short on purpose.** Trim the prose, never the Touches.
- **Found in the pre-flight, AE2's:** three comments still say `Decision N` where AE2 meant 339: `engine.js:1253`
  (`spellModOk`), `engine.js:4545` (*A spell's numbers*) and `shadows-data.js:6185` (`floors`). AE4 edits the first and
  the last, so it writes 339 in all three. Fourteen other stale `Decision N` comments in `src/` and `tests/` belong to older batches.
  They're out of scope here.
- **Still true from AE1 and AE2:**
  - `commit()` takes `opts.toast` and `opts.wrap`.
  - A control the seat sheet draws needs a seeded state in which it's drawn (§10, example 10).
  - Fill only the new entry's `Built` line. After the PR-number commit, `git diff main -- docs/SCHEMA.md` touches nothing
    above the new entry except its supersession marks and the gear shape comment §14 names.
  - Re-run the full `npm run verify` after every fix, **on committed work**.
  - **The read-once guard** (`engine.test.mjs`, AE2) fails on any new `.tn` or `.th` read of a spell outside its
    allowlist. AE4 adds none (§5). `givesOf` compares a grant's `to` against `"tn"`, which the guard doesn't match.

**Pre-flight** on `e71761d` (`main` after #467). At that commit:
- **Versions:** app **0.94.0** (unreleased, under its `[Unreleased] — app 0.94.0` heading), game data **0.63**, character
  schema **0.37**.
- **Numbers taken:** the last decision is **340**, the last flag **F57**, and the last plan question **AEQ35**.
- **A written-in gear row is `{ custom: true, name, type, notes }`** (Decision 121, SCHEMA §2's gear comment at line
  ~994). It's added as `{ custom: true }` by **+ Your own** (`sheet.js:5125`).
  - It's edited as three typed cells (`GEAR_COLS = ["name","type","notes"]`, `shared.js:1986`), unaudited keystrokes, in
    the open table at `sheet.js:2616`.
  - **Done** folds it into a line with **Edit** (`loOpen`, `sheet.js:2453`).
  - `gearLine` gives it `{ index, custom: true, name, type, notes }` and nothing else (`engine.js:3053`).
- **A written-in row can't be In use today**, in four places:
  - `setInUse` refuses it: "This has nothing to switch on." (`engine.js:3146`).
  - `wornGrants` skips `e.custom` (`engine.js:1275`).
  - `migrate()` deletes `inUse` from a custom row (`engine.js:6454`).
  - `engine.test.mjs`'s "L3 6" and "L3 8" pin all three.
- **`migrate()` keeps whatever else a custom gear row carries, unchecked.** Probe: a 0.37 file whose custom row has
  `spellMod: { to:"tn", amount:-1, glyph:["Fire"] }` and `inUse: true` comes back with the `spellMod` verbatim and
  `inUse` gone. Nothing reads it yet. **Once AE4 reads it, `migrate()` must check it** (constraint 10).
- **`givesOf` never words a `spellMod`** (`engine.js:1281`). It returns `null` for any `to` other than `acc` or `damage`.
  - The probe: a catalog entry patched to carry only `{ type:"spellMod", to:"tn", amount:-1 }`, on a row stored with
    `inUse: true`. Its `gearLine` says `gives: []` and `inUse: false`, so Loadout draws **no In use box**
    (`sheet.js:2604`, `l.gives.length`). Yet `spellNumbers` still reads Firebolt at **TN 7**.
  - **The −1 applies, and the sheet says the row isn't in use.** No book entry carries a `spellMod` yet, so no player can
    reach this today. AE4 fixes it by wording the grant (AE2's carry-over).
  - `engine.test.mjs:15867` pins "gear doesn't word a spellMod yet". That test is rewritten (§13).
- **Two rows of a focus in use stack** (`wornGrants` gives one source a row). AE2's test "both together" pins a trait plus
  gear. Decision 248 says worn modifiers "stack". Whether two casting foci stack is AEQ40.
- **What a filter matches** (`spellNumbers`' `match`, `engine.js:4583`):
  - `domain` is checked against the spell's `domain` id (`elements`, `force`, `matter`, `mind`, `soul`).
  - `glyph` is checked against the spell's `glyph`, a string or a list. **A multi-Glyph spell matches if any of its Glyphs
    does.** The values are the data's Glyph words ("Fire"), as `D.domains[].glyphs` lists them (25 in all).
  - `discipline` is checked against the spell's form (`evocation`, `enchantment`, `alchemy`, from
    `spellcraftRules.forms.disciplines`). The names come from the Arcanist's `coreMechanic.disciplines.list`.
  - **An own row or Something else has no Domain or Glyph**, so only an unfiltered modifier reaches them (AEQ24). A
    Discipline-filtered modifier reaches them only when the context names a form, and no caller passes one yet.
- **The source's name** on the numbers line is `txt(def.name)`, the grant's carrier. A custom row's name can be blank while
  the row is open.
- **The seat sheet draws Loadout** (`RO_SECTIONS` is every section but Admin). `inertSheet` disables checkboxes and
  selects, so an In use box and the new picks are drawn disabled with no new `RO_READERS` entry.
- **Print** (`pGearRows`, `sheet.js:3539`):
  - A catalog row prints "in use" in its Type column.
  - A written-in row prints as stored, so a custom row's modifier and its In use would print nowhere.

---

## 1. Goal and Done when

A GM and a player can write in a casting focus before the book prints any. They name it on Loadout, say what it changes
(TN, TH or Hits) and for which spells, and tick **In use**. While it's in use, every spell it fits reads it, exactly as a book
item's modifier would: the spell card's numbers line, the roll line, Cast's panel, Beyond your pool and No roll.

Done when:
- **A written-in gear row's open form has a Spellcasting line.** It takes:
  - what it changes: nothing, TN, TH or Hits;
  - by how much;
  - for which spells: any spell, or one Domain, one Glyph or one Discipline.

  Each change is one audited commit, with one Undo.
- **A row with a modifier has an In use box**, folded or open. While ticked, `Engine.spellNumbers` reads the modifier, with
  the row's name as its source. Unticked, it reads nothing.
- **The row says what it does**, as a book item's does: "TN −1 on Fire spells" under its name while in use.
- **A catalog entry whose only grant is a `spellMod` shows In use too**, and words it (AE2's carry-over).
- **It's labelled as the table's** (plan §4), where AEQ41 says.
- **A saved file keeps it:** `migrate()` keeps a well-formed modifier and its `inUse` on a written-in row, and drops
  anything else. A character schema bump.
- **Print** writes the row's words and "in use".
- **Nothing else moves:** a character with no modifier on a written-in row computes exactly what it did (§11's diff).

## 2. Tier, versions, numbers

- **Tier:** Rule or shape.
- **App** 0.94.0 → **0.95.0**: a minor, a capability. 0.94.0 is unreleased, so take the next minor over whatever
  `[Unreleased]` says when you build (`npm run bump`).
- **Character schema** 0.37 → **0.38**: a written-in gear row gains `spellMod` and may keep `inUse`. Its `migrate()` step goes
  in the same commit. If another branch has taken 0.38 by the time this merges, take the next one.
- **Game data: no bump** (Decision 68). The new `appCopy` line is text, and no number a character shows can move until a
  player writes a modifier.
- **Decision N**: the next free number on `origin/main` when built (340 is the last at the pre-flight). **No flag.** The
  book prints no foci (plan §5), and that's not a question for the app to answer: the label says the numbers are the
  table's, as a custom weapon's damage is (AEQ11).

## 3. Decisions

Paste into `SCHEMA.md` §4 with N filled. Add its INDEX §3 line under *Sheet & play tracking*, after 340. **Keep the
Touches line whole.**

```
N. **A written-in gear row can carry one spellcasting modifier: TN, TH or Hits, for any spell or one Domain, Glyph or Discipline, read while the row is In use.**
     *2026-12-1? · Ken + Claude · Touches: gear[i].spellMod, gear[i].inUse, written-in gear, custom gear row, setGearSpellMod, spellModChoices, setInUse, wornGrants, givesOf, gearLine, migrate, spellMod, spellModOk, Engine.spellNumbers, the Spellcasting line, Loadout's gear row, In use, pGearRows, print gear rows, appCopy.gearSpellNote, character schema 0.38, W109, AEQ8, AEQ11, AEQ36–AEQ42, AE4*
     - **Decided:** A written-in gear row may store one `spellMod` (`to`, `amount`, and at most one of `domain`, `glyph` or `discipline`, a one-value list), set by `Engine.setGearSpellMod`. While the row is In use, `wornGrants` gives it to `spellNumbers` under the row's name, so the floors, Mastery and the cast panel treat it as a book item's. `givesOf` words a `spellMod`, so a catalog entry carrying one shows In use too. The Spellcasting line says the numbers are the table's.
     - **Why:** AEQ8: a GM's custom item can carry a modifier before the book prints any foci. AEQ11: balance is the table's, as a custom weapon's damage is.
     - **Rejected:**
       - Free-form tags on a custom row (W109): a tag that does nothing would look as if it did.
       - Modifiers on written-in armor, weapons or powers: AEQ11 says gear rows.
       - A `checkMod` or `weaponBonus` on a written-in row: LQ6 still holds for those.
     - **Replaces:** Decision 248 in part: a written-in gear row carrying a `spellMod` can be In use. It extends 121 (the written-in row's shape) and 339 (a source for the reader).
     - **Revisit if:** the book prints casting foci (a data edit), or a table wants a written-in row to carry more than one modifier.
     - **Built:** app 0.95.0, character schema 0.38, no game-data move, PR #…, log 2026-12-…
```

**Mark 248 superseded in part**, in SCHEMA and INDEX (`CLAUDE.md`, *Decisions*). It rejected "typed modifiers on a custom
row (LQ6)", and its `setInUse` refuses a written-in row.

**Search done** (`CLAUDE.md`, *Decisions*). Touches lines and text, searched for `inUse`, `setInUse`, `wornGrants`,
`givesOf`, custom gear, written-in, `spellMod`, `GEAR_COLS`, `pGearRows`, LQ6 and W109:
- **100** and **247:** a custom weapon reads back what was typed, then its four picks compute. The model: a pick is one
  audited action, and typed fields stay unaudited.
- **121:** the custom gear row's shape. Extended.
- **248:** worn and in-use `grants`, and it rejects typed modifiers on a custom row (LQ6). **Superseded in part.**
- **249:** a written-in weapon ticks its fire modes, W109's first behaviour (L2b). The precedent for a custom row opting
  into what the engine reads.
- **339:** `spellMod`, `wornGrants` as a source, and the floors. Extended: a new source, the same reader.
- **340:** the cast panel reads `spellNumbers`, so it needs nothing new.
- **135:** no archetype id. The Domain, Glyph and Discipline lists are read from the data.

## 4. Questions for Ken

Ken, 2026-12-10: **all Default.**

| # | Question | Default |
|---|---|---|
| AEQ36 | Which way can a written-in modifier go? | **Only the plan's three: lower TN, lower TH, or add Hits.** The player types how much, and the sheet stores the sign. **Alternative:** either way, so a cursed charm can raise TN or TH. The reader already takes both |
| AEQ37 | How big can it be? | **Any whole number from 1.** The floors hold TN at 5 and TH at 1 (Mastery to 0), so the most a lowered spell gains is what the floors allow. Hits have no ceiling but the table's (AEQ11: balance is the table's). **Alternative:** 1 to 3 |
| AEQ38 | Which spells can it be for? | **Any spell, or one Domain, one Glyph, or one Discipline**, as one choice from a list grouped by kind. A multi-Glyph spell matches when any of its Glyphs does (the reader's rule). **Alternative:** a Domain and a Glyph together, or several of a kind |
| AEQ39 | How many modifiers can one written-in row carry? | **One.** A charm that does two things is two rows. **Alternative:** a list on each row, with its own add and remove |
| AEQ40 | Two foci in use (AE2's carry-over) | **They stack**, as every worn modifier does (Decision 248), and the floors hold the total. **Alternative:** of each number, only the best one counts. That's a rules call the book hasn't made, so it would be flagged for Deighton |
| AEQ41 | Where does "the book prints no foci" show (plan §4)? | **Once, under the Spellcasting line** on the open row: "The book prints no casting gear yet. What this does is your table's call." The numbers line names the row like any source ("TN 7: book 8, Ember Charm −1"). **Alternative:** "(your table's)" after the row's name on every numbers line, too |
| AEQ42 | Is a new modifier In use? | **Yes.** Setting a modifier on a row that had none ticks In use in the same commit, since you wrote it in to use it. Clearing the modifier clears In use. Later changes leave the box as it is. **Alternative:** off until ticked, as a bought SMART Deck is |

## 5. The assumption sweep

Each row was found by grepping its readers at `e71761d`.

| What | Today (where) | After |
|---|---|---|
| The written-in gear row's shape | `{ custom, name, type, notes }` (Decision 121; SCHEMA §2 ~994) | Plus `spellMod` and `inUse` (§8). The SCHEMA comment is rewritten |
| `migrate()`'s gear step | Keeps a custom row verbatim, except it deletes `inUse` (`engine.js:6454`) | Keeps `spellMod` only when well-formed (§8), and `inUse` only when exactly `true` and a well-formed `spellMod` is kept. A schema 0.38 step |
| `migrate()`'s number pass (`engine.js:6287`) | Coerces numbers on catalog rows only | Unchanged. The 0.38 step checks the `spellMod`'s `amount` itself |
| `wornGrants` | Catalog armor worn, catalog gear in use (`engine.js:1264`) | Plus a written-in gear row with `inUse: true` and a well-formed `spellMod`. Its def is `{ name: the row's name, or "Unnamed gear", grants: [the spellMod with type "spellMod"] }` |
| `wornGrants`' readers | `traitRows` (TRAIT_TYPES only), `applyBonusesFor` (`weaponBonus` only), `spellNumbers` (`spellMod` only) | Unchanged. A written-in row carries only a `spellMod`, so it reaches only `spellNumbers`. **Checked by test**: a written-in row moves no Skill and no weapon (§11) |
| `setInUse` | Refuses a written-in row (`engine.js:3146`) | Allows a written-in row with a well-formed `spellMod`. Refuses one without, with the same words |
| `givesOf` | Words `checkMod` and `weaponBonus`, and `null` for a `spellMod` (`engine.js:1281`) | Words a `spellMod` (§8). **Its readers:** `gearDefLine` (`:3020`, catalog gear), `armorPiece` (`:1643`, worn armor's "When worn:" line, `sheet.js:2825`), and `gearLine` for a written-in row (new) |
| `gearLine`, written-in branch | `{ index, custom, name, type, notes }` | Plus `spellMod` (stored, or null), `gives` (its words, or `[]`) and `inUse`. Missing and part-used-magazine rows are unchanged |
| `gearLine`, catalog branch | `inUse = e.inUse===true && l.gives.length>0` (`:3060`) | Unchanged code, but `gives` now holds a `spellMod`'s words, so a `spellMod`-only entry can be In use (pre-flight probe) |
| Loadout's gear rows (`gearRowsHtml`, `sheet.js:2583`) | Catalog: an In use box when `l.gives.length`, and the words under the name while in use. Written-in: folded line with Edit, or the open cell table | Written-in, folded: the In use box and the words, as a catalog row's. Written-in, open: the cell row plus a **Spellcasting** picks row beneath it, modelled on the custom weapon's `lo-picks` (`weaponOpenRowHtml`, `sheet.js:2722`), with the In use box and AEQ41's note |
| `[data-inuse]`'s binder (`sheet.js:5249`) | `commit("loadout", "Started using …" / "Put away …")`, through `setInUse` | Unchanged. It reaches written-in rows because `setInUse` now allows them |
| The spell card's numbers line, the roll line, Beyond your pool, No roll | All from `spellNumbers` (`grimoire`, `engine.js:4705`) | Unchanged code. They move with a focus in use. **Twins:** the open card, the cast panel's numbers and roll lines, Cast's No roll, and the seat's card |
| The cast panel (AE3) | `castParts` reads `spellNumbers` with the context | Unchanged. The source's name is the row's |
| Print (`pGearRows`, `sheet.js:3539`) | Catalog: "in use" in Type. Written-in: as stored | Written-in: Type is the typed type, then the words while in use, then "in use". Notes unchanged |
| The seat sheet | Loadout drawn, inputs and selects disabled by `inertSheet` (`gm.js:5024`) | Unchanged code. Example 10 seeds a written-in focus so its box and picks are drawn disabled |
| The wizard | Doesn't draw gear rows' In use | Unchanged |
| AEQ21's printed-TH readers (creation cap, the picker, Mastery's price, holding) | The printed TH | Unchanged. A focus doesn't change what you can take or what Mastery costs |
| The read-once guard | Allowlist of (file, function) | No new entry. AE4 reads `g.to`, never a spell's `.tn` or `.th` |
| Decision 135's guards | No archetype id; every data key read | The Spellcasting choices are read from `D.domains`, `spellcraftRules.forms.disciplines` and the Arcanist's discipline names through `Engine.spellModChoices`. The new `appCopy` key is read |
| `engine.test.mjs` "L3 6" / "L3 8" | Pin that a written-in row can't be In use | Still true for a row **without** a modifier: they pass unchanged. "L3 8"'s `"0.37"` is a version literal |
| `engine.test.mjs:15867` | "gear doesn't word a spellMod yet" | Rewritten: gear words it (§13) |
| `hostile.test.mjs:94` | A written-in row with an `inUse` payload | Gains a `spellMod` payload whose every field is junk |
| `samples/dead-air.shadows-table.json` | Characters at schema 0.37 | Regenerated by `node tools/sample-table.mjs` after the bump, as AE1 did |

**The thresholds a focus can push a spell across.** AE3's lesson: name each one, and test each one.
- **TH to 0:** a Mastered TH 2 spell with TH −1 in use reads TH 0 (AEQ3). It needs no roll, survives Exhaustion, and Cast
  says "No roll: it simply works." Switching the row off brings the roll back (example 5).
- **TH under the pool:** Beyond your pool goes when the TH drops to the pool (example 5).
- **The floors:** TN never below 5 and TH never below 1 before Mastery, however many foci stack (example 6).
- **A Rupture:** bonus Hits count as Hits (AEQ28), so +Hits can stop a Rupture. AE3's tests pin that with a trait. Example
  8 adds one with a written-in row through the cast panel.
- **Not crossed:** the creation cap, the picker and Mastery's price (AEQ21), and formalizing's goal (AEQ12) read printed
  numbers.

**What text points at this?** I grepped `src/` and the data for "nothing to switch on", "In use", "written-in", "your own"
and "When worn". The hits:
- `setInUse`'s "This has nothing to switch on." Still true for a row without a modifier.
- The In use label. Unchanged.
- Decision 248's comment over `setInUse` ("a written-in row … refused"). Rewritten.
- `wornGrants`' comment ("a catalog gear row marked `inUse`"). Rewritten.
- `migrate()`'s 0.30 comment ("drops it from a written-in row"). The 0.38 step's comment says what changed.
- SCHEMA §2's gear comment. Rewritten (§14).

## 6. Read first

- **`CLAUDE.md`:** constraints 6, 7, 8 and 10. *Versions*: the character schema, and Decision 68. *Change tiers*.
- **`SCHEMA.md` §4:** Decisions **121**, **247**, **248**, **249**, **339** and **340**, and §2's gear comment.
- **`engine.js`:**
  - `spellModOk`, `wornGrant`, `wornGrants`, `givesOf`;
  - `gearLine`, `gearDefLine`, `setInUse`, `setCustomWeapon` (the pattern);
  - `spellNumbers` (`match`);
  - `migrate()`'s gear step and its 0.37 step (the newest, as the model).
- **`sheet.js`:** `gearRowsHtml` (`:2583`), `weaponOpenRowHtml` (the picks row), `loOpen`, `[data-inuse]`'s and
  `[data-weaponpick]`'s binders, and `pGearRows`.
- **`gm.js`:** `inertSheet`.
- **Tests to model:**
  - `smoke-sheet-play-loadout.test.mjs`, L3's In use tests (`:17`–`:61`);
  - `engine.test.mjs`, "L3 6" (junk) and AE2's "a spellMod reaches the reader" (`:15855`);
  - `smoke-sheet-skills-grid.test.mjs:1058` (AE2's numbers line with gear);
  - `smoke-table-sheet.test.mjs`, AE3's seat tests.

## 7. Out of scope

- **Modifiers on written-in armor, weapons, powers or spells** (AEQ11 says gear rows).
- **A `checkMod` or `weaponBonus` on a written-in row.** LQ6 still holds for those.
- **Book foci in the data.** There are none to transcribe (plan §5). When the book prints them, they're a data edit.
- **A stage filter** (Improvised, Known). AE5's Origins use it. A written-in row offers Domain, Glyph and Discipline only.
- **W109's other kinds:** behaviour tags on written-in spells and ammunition.
- **The fourteen older stale `Decision N` comments** (*Carried over*).

## 8. The shapes

**Character** (schema 0.38), a written-in gear row:

```json
{ "custom": true, "name": "Ember Charm", "type": "focus", "notes": "",
  "spellMod": { "to": "tn", "amount": -1, "glyph": ["Fire"] }, "inUse": true }
```

- `spellMod` holds `to` (`"tn"`, `"th"` or `"hits"`), `amount`, and at most one of `domain`, `glyph` or `discipline`, as a
  list of one string. No `type` is stored: the engine adds `type: "spellMod"` when it reads the row.
- **Well-formed** means `spellModOk({ type: "spellMod", ...spellMod })` holds, there is at most one filter key with exactly one
  value, and the sign is AEQ36's: under the default, a negative `amount` for `tn` and `th` and a positive one for `hits`.
  Whether a filter's value is in the data is **not** checked. An unknown value matches no spell, and the row still words
  it ("TN −1 on Foo spells"). A filter that can't be read must never widen to every spell.
- `inUse` is `true` or absent, and only on a row with a well-formed `spellMod`.
- **`migrate()` 0.38:** a written-in row's `spellMod` is kept only when well-formed (else deleted). `inUse` is kept only
  when exactly `true` and the `spellMod` was kept (else deleted). Nothing else on the row changes. A round trip is
  idempotent.

**Data:** `appCopy.gearSpellNote`: "The book prints no casting gear yet. What this does is your table's call." (for the
voice pass).

**Engine** (total: bad input gives `null`, `[]` or `{ ok:false, why }`, never a throw):

- **`Engine.spellModChoices()`** returns `{ domain: [{ id, name }], glyph: [{ id, name, domain }], discipline: [{ id, name }] }`
  from the data. `glyph`'s `id` and `name` are both the Glyph's word, in `D.domains` order. It's what the picks row lists.
- **`Engine.setGearSpellMod(ch, index, mod)`**: the writer.
  - `mod` is `{ to, amount, on }`. `to` is `"tn"`, `"th"` or `"hits"`. `amount` is a whole number from 1 (AEQ37), typed
    positive: the engine stores the sign. `on` is `""` (any spell), or `"domain:<id>"`, `"glyph:<word>"` or
    `"discipline:<id>"`.
  - `mod` of `null` clears the `spellMod`, and `inUse` with it.
  - It refuses (writing nothing):
    - a row that isn't written-in: "Only gear you wrote in can be changed here.";
    - a missing row: "That isn't on the sheet.";
    - a bad `to`: "Pick TN, TH or Hits.";
    - a bad `amount`: "How much is a whole number, 1 or more.";
    - an `on` whose kind or value isn't in `spellModChoices()`: "Pick from the list."
  - Setting a modifier on a row that had none sets `inUse: true` (AEQ42's default).
  - It returns `{ ok:true, spellMod, inUse }`.
- **`setInUse`** allows a written-in row with a well-formed `spellMod`.
- **`wornGrants`**: as §5's row.
- **`givesOf`** words a `spellMod` (for the voice pass):
  - "TN −1 on every spell"; "TH −1 on Elements spells" (the Domain's name); "TN −2 on Fire spells" (the Glyph);
    "+1 Hit on Evocation spells" and "+2 Hits on …" (the Discipline's name);
  - a book entry's list of several values: "on Fire or Air spells";
  - a `stage` (AE5's, catalog only): "on Improvised spells".
- **`gearLine`**, written-in branch: `spellMod` (the stored one when well-formed, else null), `gives` and `inUse`.
- Export `setGearSpellMod` and `spellModChoices` beside `setInUse`. Add `spellModChoices` to `engine.test.mjs:755`'s list of
  readers.

## 9. The UI

**Loadout, a written-in gear row**
- **Open** (the cell row): a **Spellcasting** row beneath it, as a custom weapon's picks row sits under its cells:
  - **Changes**: a choice of — (nothing), TN, TH, Hits.
  - **By**: a whole number, shown positive, with the sign beside it ("−" for TN and TH, "+" for Hits).
  - **For**: Any spell, then groups Domain, Glyph and Discipline (`spellModChoices`).
  - **In use**, once there's a modifier.
  - AEQ41's note, from `appCopy`.

  By and For are disabled while Changes is —. Choosing TN, TH or Hits with nothing stored writes `amount 1` and `on ""`.
- **Folded:** the name, then the type, then the words while in use (as a catalog row's `data-inuseline`). The In use box goes
  in the row's controls, beside Edit.

**Where things land**

| Press | What's written | Audit line (`commit` kind `"loadout"`) | Focus after |
|---|---|---|---|
| Changes → TN (nothing stored) | `spellMod { to:"tn", amount:-1 }`, `inUse: true` | "Ember Charm: Spellcasting → TN −1 on every spell" | Stays on Changes (the row redraws open) |
| By → 2 | `amount -2` | "Ember Charm: Spellcasting → TN −2 on every spell" | Stays on By |
| For → Fire | `glyph: ["Fire"]` | "Ember Charm: Spellcasting → TN −2 on Fire spells" | Stays on For |
| Changes → — | `spellMod` and `inUse` deleted | "Ember Charm: Spellcasting cleared" | Stays on Changes |
| In use (either row) | `inUse` on or off | "Started using Ember Charm" / "Put away Ember Charm" (unchanged) | Stays on the box |
| A refused value | Nothing; the field shows what's stored once it loses focus | None; the toast says why (`notice`) | Stays |
| Undo | Back to before, the row folding as any undo folds an open row (`loOpen`) | — | The toast's own |

Use the row's name, or "Unnamed gear" when it's blank, in the audit line and as the source on the numbers line.

**The spell card and the cast panel**: no change in code. With the Ember Charm in use, Firebolt's open card reads
"TN 7: book 8, Ember Charm −1", and its Cast panel reads "Roll 3d10 · TN 7 · need 2".

**Print:** a written-in row's Type column is "focus · TN −1 on Fire spells · in use" while in use, and just its typed type
when not.

**The seat sheet:** drawn and disabled by `inertSheet`.

**Copy for the voice pass.** Paste each into the PR as it renders:
- "Spellcasting", "Changes", "By", "For", "Any spell", "Unnamed gear";
- every `givesOf` form in §8;
- the refusals in §8;
- the audit lines;
- `appCopy.gearSpellNote`.

## 10. Worked examples, as named tests

Write these first and show each failing on `main`, or say why it already passes. Fixtures build the character the way
AE3's `castFixture` does: an Arcanist with Firebolt (Elements / Fire, TN 8, TH 2) and Zap (Lightning). **Pick spells by
script from the data** (*How exact to be*), never by hand.

1. `engine.test.mjs`, **"AE4: a written-in focus reaches the reader only while In use"**:
   - Ember Charm `{ to:"tn", amount:-1, glyph:["Fire"] }`, in use: Firebolt TN 7, with the source
     `{ kind:"spellMod", on:"tn", amount:-1, from:"Ember Charm" }`;
   - not in use: TN 8;
   - Zap: unchanged;
   - a spell whose `glyph` list holds Fire among others: TN −1.
2. `engine.test.mjs`, **"AE4: setGearSpellMod stores one modifier and refuses the rest"**:
   - TN 1 → `amount -1`, `inUse true`. Hits 2 → `+2`. `on "domain:elements"` → `domain:["elements"]`.
   - `null` clears both.
   - Each refusal in §8 writes nothing (a JSON compare).
   - A catalog row is refused.
3. `engine.test.mjs`, **"AE4: migrate keeps a well-formed modifier and In use on a written-in row, and drops the rest"**:
   - from a 0.37 file: a well-formed row survives whole;
   - `amount` of `"-1"`, `0`, `1.5` or `+1` on `tn`: the `spellMod` and `inUse` go;
   - two filter keys, a filter list of two, or an unknown key: they go;
   - `inUse: "true"`: it goes, and the `spellMod` stays;
   - idempotent.
4. `engine.test.mjs`, **"AE4: givesOf words a spellMod, so a catalog item carrying only one shows In use"**: each form in
   §8. And with `withData`, a catalog entry whose only grant is a `spellMod`, stored `inUse: true`: `gearLine` gives
   non-empty `gives` and `inUse: true`. Before, it said `inUse: false` while the reader applied it (pre-flight).
5. `engine.test.mjs`, **"AE4: a focus moves a spell across No roll and Beyond your pool, and back"**:
   - a Mastered TH 2 spell (picked by script), with TH −1 in use: `noRoll` true; switched off: false;
   - a spell Beyond your pool by one, with TH −1: not beyond.
6. `engine.test.mjs`, **"AE4: two foci in use stack, and the floors hold"** (AEQ40): two rows of TN −3 on Firebolt →
   TN 5, with a `floors` entry. Two rows of TH −1 on a TH 2 spell → TH 1.
7. `smoke-sheet-play-loadout.test.mjs`, **"AE4: write in a focus, give it Spellcasting, and the spell card says so"**:
   - **+ Your own**, type "Ember Charm" in the name;
   - Changes TN, then For Fire;
   - the row's In use is ticked;
   - folded, it reads "TN −1 on Fire spells";
   - on Character, Firebolt's open card reads "TN 7: book 8, Ember Charm −1";
   - one Undo of the For pick puts back "on every spell";
   - the audit lines are §9's.
8. `smoke-sheet-play-hits.test.mjs`, **"AE4: the cast panel reads a written-in focus"**:
   - Firebolt's Cast with the charm in use: "TN 7";
   - a +2 Hits charm, Hits 0 and Duds 2: Fizzle, not a Rupture (AEQ28).
9. `smoke-sheet-play-loadout.test.mjs`, **"AE4: print names a written-in focus and that it's in use"**: `pGearRows` Type
   reads "focus · TN −1 on Fire spells · in use", and the typed type alone once it's put away.
10. `smoke-table-sheet.test.mjs`, **"AE4: the seat sheet draws a written-in focus's In use disabled"**: seed the seat's
    Arcanist with Ember Charm in use, open Loadout, and check the box is there, checked and disabled. Its Firebolt card
    reads TN 7.

## 11. Tests beyond the examples

- **Totality:** `setGearSpellMod`, `spellModChoices`, `setInUse`, `gearLine` and `wornGrants` on `{}`, `null`, a character
  with `gear` not a list, a row that's `null` or `7`, and §8's junk. Each returns `null`, `[]` or `{ ok:false }`, and never
  throws.
- **Hostile:** `hostile.test.mjs:94`'s written-in row gains `spellMod: P("g.spellmod")` with `inUse: P("g.inuse1")`. No
  payload reaches the reader.
- **A written-in row reaches only the reader:** with a written-in focus in use, every Skill's check and every weapon line
  match a character without one (`traitRows`, `applyBonusesFor`).
- **Nothing else moves, by a diff** (*How exact to be*). On `main`, in a scratch worktree, script `spellNumbers` for every
  book spell × Known and Mastered, plus `gearLine` for every gear row of the hostile and sample characters. Keep it as a
  fixture. On the branch, a character with no modifier gives the same output.
- **Voice:** every new string passes `voice.test.mjs`.
- **Mutation-test each, and name the test that kills it:**
  - `wornGrants` taking a written-in row while not in use: example 1;
  - `migrate()` keeping `inUse` without a `spellMod`: example 3 (and "L3 6");
  - `migrate()` keeping a two-filter `spellMod`: example 3;
  - `setGearSpellMod` not ticking In use: examples 2 and 7;
  - `givesOf` back to `null` for a `spellMod`: example 4;
  - the stored sign flipped for `tn`: examples 1 and 2.

## 12. Steps

1. `git submodule update --init private`, then `npm run test:fast` for the baseline.
2. In a scratch worktree on `main`, take §11's snapshot.
3. Write examples 1–6, and show them failing. Build the engine, the 0.38 `migrate()` step and `appCopy`. Bump the schema.
   Run `test:fast`, and commit.
4. Write examples 7–10, and show them failing. Build the picks row, the folded row's box and words, and print. Run
   `test:fast`, `test:sheet` and `test:table`, and commit.
5. Write the §11 tests, run the diff, and do the mutation runs. Commit.
6. Bump the app (`npm run bump`). Add the CHANGELOG lines, run `npm run changelog`, regenerate the sample table
   (`node tools/sample-table.mjs`), and paste the decision, its INDEX line and 248's marks (Touches whole). Commit.
7. Check it in the dev preview (`shadows-dev-preview`):
   - Seed a locked Arcanist with Firebolt, a Mastered TH 2 spell and an empty written-in gear row. Build Ember Charm on
     Loadout.
   - Look at Firebolt's card and Cast.
   - Make it TH −1 and watch the Mastered spell go to No roll.
   - Undo each change.
   - At 1280px and 375px, compare `scrollWidth` with `clientWidth`, and check the picks row wraps without spilling.
8. **Commit, then** run the full `npm run verify`. Open the PR.

## 13. Stop and ask

- **Stop** if:
  - anything needs an archetype id in code;
  - a written-in row would reach a Skill or a weapon;
  - a reader draws a spell's numbers without `spellNumbers` (a fourth twin the sweep missed);
  - the diff in §11 shows a character without a modifier moving.
- **Not a stop:**
  - the version literals the two bumps move, `"0.37"` among them (about forty in `engine.test.mjs`, `hostile.test.mjs`
    and `smoke-sheet-play-hits.test.mjs`);
  - `engine.test.mjs:15867` ("gear doesn't word a spellMod yet"): rewrite it to assert the words;
  - the sample table's regenerated characters;
  - `docs.test.mjs` asking for the decision's INDEX line or 248's mark.

## 14. Close-out

- `close-the-session` for **Rule or shape**:
  - **STATE:** the magic row says AE4 is built and AE5 is next.
  - **Logs:** a log entry in `docs/log/2026.md`, and a row in `docs/log/shipped.md`.
  - **The plan:** its AE4 row is marked built, with its PR, and §6 gains AEQ36–AEQ42 with their answers.
  - **INDEX:** the decision's line, 248's mark, and the plan line's AE4.
  - **WISHLIST:** W109's Plan line says AE4 built its first piece.
  - **SCHEMA §2:** the gear comment gains the 0.38 lines, and the 0.30 line's "drops it from a written-in row" says
    "unless it carries a `spellMod` (0.38)".
- **CHANGELOG** (player voice, for the voice pass):
  - "**Your own gear can change your casting.** Write in a charm or a focus on Loadout, say what it lowers or adds and for
    which spells, and while it's in use your spells read it. The book has no casting gear yet, so what it does is your
    table's call."
- **PR title:** `AE4: a written-in focus changes casting (Decision N)`. The body follows the template, with **Where the order
  didn't fit** and every new string as it renders.
- **Review checklist:**
  - Does a written-in row reach `spellNumbers` only while in use, and nothing but `spellNumbers`?
  - Does a 0.37 file with junk come out of `migrate()` clean, with nothing widened to every spell?
  - Does a catalog `spellMod`-only entry now show In use and its words?
  - Do the card, the cast panel, Beyond your pool, No roll, print and the seat all move together? Check them in the
    preview, not only the tests.
  - Do the thresholds in §5 each have a test?
  - Is the SCHEMA diff the new entry, 248's mark and the gear comment only, with the Touches line whole and the entry
    under 350 words?
  - Did every `Decision N` the build wrote get its number, and are AE2's three now 339 (`git grep "Decision N"` against
    `main`)?
  - At 375px, does the picks row fit?

## 15. Handing it over

Use the two prompts in `WORK-ORDERS.md` with this order's path, `docs/plans/magic-glow-up/AE4-custom-casting-gear.md`.
The traps:

- **A written-in row carries a `spellMod` and nothing else.** No `checkMod`, no `weaponBonus` (LQ6).
- **A filter that can't be read never becomes "every spell".** `migrate()` drops a malformed `spellMod` whole.
- **The sign is stored and the player types a size.** TN 1 means `amount -1`.
- **`inUse` rides with the modifier.** `migrate()` never keeps one without the other, and clearing the modifier clears it.
- **The reader doesn't change.** If you find yourself editing `spellNumbers`' arithmetic, stop: a new source goes
  through `wornGrants`.
- **Twins:** the gear row, the spell card, the cast panel, print and the seat. Test each one.
- **Commit before you verify, and before a turn ends.**
- **Write the decision short.** Trim the prose, never the Touches.
