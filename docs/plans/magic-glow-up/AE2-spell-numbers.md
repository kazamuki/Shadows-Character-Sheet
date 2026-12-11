# Work order AE2: a spell's numbers

**Plan:** [magic-glow-up](../magic-glow-up.md), session AE2. The plan's §2 *A spell's numbers*, its floors (AEQ2,
AEQ3), the modifier as data (AEQ8), and its §4 risks: a modifier that escapes the floors, and two places computing
TN and TH.

**Status:** drafted 2026-12-10 by Claude (Opus), as orchestrator (AE1's reviewer). Ken answered AEQ19–AEQ24 the same day: **all Default**. **Approved by Ken 2026-12-10**, in the conductor session ("Approve, defaults").
**Branch:** the builder's own, cut from `main`.
**Runs beside:** nothing. AE3, AE4 and AE5 all read what this builds.
**Tier:** Rule or shape. A new engine reader, a new grant type and new data keys. No saved-file field moves.

**Carried over** from AE1 (PR #463). These are the order's misses and the build's, as the review and the fix round
found them:
- **`commit()` can give the toast different words from the audit line**, through `opts.toast`, and can let a long
  toast wrap with `opts.wrap`. AE1's order assumed it couldn't. This order has no new press. If the builder adds
  one, the *Where things land* table names its audit line, its toast and whether the toast wraps at 375px.
- **A control the order lists for the seat sheet needs a seeded state in which it's drawn.** AE1's example 10 named a
  tick that only an open row draws. Example 11 here seeds the open card for that reason.
- **Fill only the new entry's `Built` line.** AE1's PR-number commit replaced every "PR #…" in SCHEMA and rewrote
  three old decisions. After the paste, check that `git diff main -- docs/SCHEMA.md` touches nothing above the new
  entry.
- **Re-run the full `npm run verify` after every fix, not only the files you think moved.** AE1's second run left
  out the README and the sample table. This order has no schema bump, but the app version moves README too.
- **Say what `migrate()` does to a stray field.** AE1's order didn't say that `migrate()` drops `casts` on a book
  row (the build did it, and was right). Here nothing is stored, so `migrate()` doesn't change (§5).
- **Ken's voice pass on AE1**, for consistency: the count buttons are **Success +1** and **Rupture −1**, and the
  no-goal line is "Give it a whole-number TH to start the count." Write numbers in that style, the amount after
  the word.

**Pre-flight** on `7acfa3b` (`main` after #463). At that commit:
- **Versions:** app **0.92.0** (unreleased, with its `[Unreleased] — app 0.92.0` heading), game data **0.63**,
  character schema **0.37**.
- **Numbers taken:** the last decision is **338**, the last flag **F57**, and the last plan question **AEQ18**.
- **One place doesn't compute a spell's numbers yet.** Today they come from these places:
  - **`grimoire()`** (`engine.js:4619`) works out a book line's `th`: the form's TH, minus Mastery's `thReduction`,
    floored at 0 (`engine.js:4640`). It copies the spell's printed `tn` raw (`engine.js:4650`).
  - **`spellForm()`** (`engine.js:4526`) gives the form's TH: the spell's own for a live cast, else the
    `enchantmentTimeTable` row for its tier.
  - **`spellRoll()`** (`engine.js:4608`) takes `th` and `tn` as arguments.
  - **`canAddStartingSpell()`** (`engine.js:4780`) reads the printed `s.th` for the creation cap.
  - **`gearDefLine()`** (`engine.js:3011`) copies a Talisman's spell `tn`/`th`.
  - **The UI:** the spell picker (`spellResultsHtml`, `sheet.js:2925`) shows printed `s.tn` with the form's TH. The
    roll line (`spellRollHtml`, `sheet.js:2863`) and the wizard's starting-spell row (`wizard.js:809`) read the
    line's `tn`/`th`.
- **Nothing reads Charging or the Sovereign Soul.** `spellcraftRules.charging` (`shadows-data.js:6235`, with
  `floorTN: 5`) and `spellcraftRules.sovereignSoul` (`shadows-data.js:6242`, its numbers as strings such as
  `"+1 TH"`) are reference text only. `spellcraftWorkings()` (`sheet.js:1011`) renders them. `rules.test.mjs:3836`
  pins the Sovereign Soul strings against 0480's table, so they can't become numbers in place.
- **`wornGrants()`** (`engine.js:1255`) admits only `checkMod` and `weaponBonus` (`wornGrant`, `engine.js:1253`),
  and only with a whole amount of 1 or more. A worn `spellMod` with a negative amount is dropped today.
- **`grantSources(ch, true)`** (`engine.js:300`) lists every trait source: Advantages, Disadvantages, Majors, the
  specialization, powers, baseline traits, the starter power and Aberrations. `traitRows()` filters them by
  `TRAIT_TYPES` (`engine.js:470`), so a new grant type passes through untouched.
- **No discipline id may be written in code.** Decision 135's guard (`engine.test.mjs:542`) fails on a quoted
  `"enchantment"`, `"alchemy"` or `"evocation"` in `src/`. So the per-form TH floors are data.
- **Probes on `main`:**
  - `Engine.spellNumbers` is `undefined`.
  - Dart (TN 7, TH 1) Mastered: the line has `th: 0`, `noRoll: true`, `printedTH: 1`, and its `roll` is
    `{ tn:7, th:0 }`.
  - Aero Scythe (TN 8, TH 2) Mastered: `th: 1`.
  - The card reads "Roll 1d10 · TN 7 · need 1" (`smoke-sheet-skills-grid.test.mjs:994`).
  - The Mastered Dart reads "No roll" (`:1024`).
  - The spells' printed TN/TH pairs are 7/1, 8/2, 8/3, 8/4, and 8 with no TH for the inscribed-only spells.
  - A Glyph is a string or an array (Hearthstone is `["Fire","Air"]`).

---

## 1. Goal and Done when

A spell's TN and TH are worked out in one place, and the card says where they came from. AE3's cast panel, AE4's
custom items and AE5's Origins then add to them without any of them doing arithmetic.

Done when:
- **`Engine.spellNumbers(ch, ref, context)` returns a book spell's, an own row's or typed numbers** as
  `{ tn, th, hits, sources, floors }`. It applies every matching `spellMod`, Charging and the Sovereign Soul from
  the context, then the floors, then Mastery.
- **Nothing takes TN below 5 or above 10, or TH below 1** (an Enchantment form below 2, an Alchemy form below 5),
  however the modifiers stack. Mastery's −1 comes after the floor, so it's the only way to TH 0.
- **A `spellMod` on a held trait or on gear in use reaches the reader;** one on gear only carried doesn't.
- **Every number a character shows today is unchanged,** proven by a diff of the engine's output over every book
  spell, Known and Mastered, in every form.
- **A Mastered spell's open card says where its TH came from**: "TH 1: book 2, Mastered −1".
- **An architecture guard fails on any new read of a spell's `tn` or `th`** outside the reader and a short,
  reasoned allowlist.

## 2. Tier, versions, numbers

- **Tier:** Rule or shape.
- **App** 0.92.0 → **0.93.0**: a minor, since a player sees a new line on a Mastered spell's card. 0.92.0 is
  unreleased, so take the next minor over whatever `[Unreleased]` says when you build. `npm run bump` renames the
  heading. If 0.92.0 has been released by then, it adds a fresh one.
- **Game data: no bump** (Decision 68). The new keys change no number a character shows, and §10's example 9
  proves it. **If that diff is not empty, stop** (§13).
- **Character schema: no bump.** Nothing new is stored. A `spellMod` lives in the data, or on a gear or trait
  entry.
- **Decision N:** the next free number on `origin/main` when built (338 is the last at the pre-flight). **No flag:**
  the book states Charging, the Sovereign Soul and Mastery, and Ken ruled the floors (AEQ2, AEQ3).

## 3. Decisions

Paste into `SCHEMA.md` §4 with N filled, and add its INDEX §3 line under *Sheet & play tracking*, after 338.

```
N. **A spell's TN and TH come from one reader: printed numbers, then every matching `spellMod`, Charging and the Sovereign Soul, then the floors, then Mastery.**
     *2026-12-10 · Ken + Claude · Touches: Engine.spellNumbers, spellMod, grants, wornGrants, wornGrant, grantSources, spellcraftRules.floors, spellcraftRules.charging, spellcraftRules.sovereignSoul, Mastery, thReduction, Charging, Sovereign Soul, floors, TN 5, TN 10, TH 1, grimoire line tn th, spellRoll, the spell card's numbers line, spellcraftWorkings, the read-once guard, AEQ2, AEQ3, AEQ8, AEQ19–AEQ24, AE2*
     - **Decided:** `Engine.spellNumbers(ch, ref, context)` is the only place a spell's TN and TH are worked out. TN: the printed TN, plus each matching `spellMod`'s TN, minus Charging's turns, then held to 5–10. TH: the form's TH, plus each matching `spellMod`'s TH and the Sovereign Soul's, then held at 1 (or the form's own floor, from the data), and only then Mastery's −1. A `spellMod` grant (`to`, `amount`, and optional `domain`, `glyph`, `discipline` and `stage` lists that must all match) is read from held traits and from worn or in-use gear. The Grimoire line, the roll line and every later session read it, and the card lists each source.
     - **Why:** Ken's floors (AEQ2) and Mastery's place (AEQ3). Without them, a −1 on a Cantrip or a Blood Arcanist's improvised spell reaches TH 0, which is free magic (0480's TH 0 callout). AEQ8 asks for modifiers as data. And three readers each doing a piece is how the plan's §4 risk starts.
     - **Rejected:**
       - Each reader keeping its own arithmetic: the cast panel, the builder and prepared magic would be a fourth, fifth and sixth.
       - Mastery before the floor: a Mastered TH 2 spell with a −1 focus would land on 1, not 0 (AEQ3).
       - A per-rank `spellMod` amount: no source the plan names is ranked. A later one can ask.
       - Charging's own TN floor beside the general one: two numbers for one rule (`charging.floorTN` goes).
       - The Sovereign Soul's strings as numbers in place: 0480's table pins the words (`rules.test.mjs`).
       - Context controls on the card (AEQ20): the cast panel (AE3) is where a cast's context is asked.
     - **Replaces:** Decision 108 in part: Mastery's −1 is applied by the reader, after the floors. It extends Decision 136 (a form's TH) and Decision 248 (what worn gear carries).
     - **Revisit if:** the book prints its own floors or foci, or AE7's revision moves TN by tier.
     - **Built:** app 0.93.0, no game-data or schema move, PR #…, log 2026-12-…
```

**Search done** (`CLAUDE.md`, *Decisions*). Touches lines and text, searched for Mastery, Mastered, `thReduction`,
Charging, Sovereign, `spellRoll`, `spellForm`, `wornGrants`, `grants()`, TN and TH:
- **108**: the Grimoire and Mastery's −1. Superseded in part. Mark it.
- **136**: forms and the Enchantment table. Extended, not replaced.
- **248**: worn and in-use gear grants. Extended: a third grant type it reads.
- **224**: held dice in `spellRoll`. Untouched.
- **111**: the creation cap on printed TH. Untouched (AEQ21).
- **135**: no discipline id in code. Respected: the form floors are data.

## 4. Questions for Ken

Ken, 2026-12-10: **all Default.**

| # | Question | Default |
|---|---|---|
| AEQ19 | Where does a spell's list of sources show? | In the **open** card, one line under the roll line: "TH 1: book 2, Mastered −1". The folded summary keeps "Roll 1d10 · TN 7 · need 1" as it is, so Q5's line and its tests don't move. A spell with no sources and no floor shows no line |
| AEQ20 | Charging and the Sovereign Soul on the card? | **No.** They're context for a cast, and AE3's panel asks for them. AE2's reader takes them and tests them, and the card reads with no context |
| AEQ21 | Which TH do the creation cap (TH ≤ Evocation rank), the spell picker and Mastery's IP price read? | **The printed TH**, unchanged. The book says "a spell's TH" in all three, and nothing worn at creation should let a new Arcanist take a higher-tier spell. Each is on the guard's allowlist with that reason |
| AEQ22 | What does a `spellMod`'s Hits do? | It adds bonus Hits (`hits`, never below 0) that AE3's panel counts toward net Hits. It never changes TH. AE5's Aid +3 is the first user |
| AEQ23 | Mastering your own Known spells (AEQ18 carried over) | **Not in AE2.** It needs its own IP path: today's `spendIP` and the IP journal's check key Mastery by `spellId`. The Origins set Mastery's price per TH. So it goes to **AE5**, and its order asks it again with a default |
| AEQ24 | Does an own row go through the reader? | **Yes, in the engine.** `ref: { index }` on an own row reads its typed TN and TH when they're whole numbers (AE1's rule), and matches `stage` only (an own row has no Domain or Glyph data). The own line keeps showing what was typed until AE5 puts the first stage modifier in the data |

## 5. The assumption sweep

Each row was found by grepping its readers at `7acfa3b`.

| What | Today (where) | After |
|---|---|---|
| A book line's `th` | Form TH − Mastery, floor 0 (`engine.js:4640`) | `spellNumbers(ch, { index }).th` |
| A book line's `tn` | Printed `s.tn` (`engine.js:4650`) | `spellNumbers(…).tn`. A new `printedTN` sits beside `printedTH` |
| `noRoll`, `beyondPool`, `roll` | Read the line's `th` (`engine.js:4646–4647`) | The same fields, now fed by the reader. Values are unchanged (example 9) |
| `masteryCost` | 30 × the form's printed TH (`spellMasteryCost`, `engine.js:4536`) | Unchanged (AEQ21) |
| `canAddStartingSpell` | Printed `s.th` against the cap (`engine.js:4787`) | Unchanged (AEQ21). On the allowlist |
| `startingSpells` / `validate` | Read the cap result's `th` (`engine.js:6972`) | Unchanged |
| `gearDefLine` | Copies a Talisman spell's `tn`/`th` (`engine.js:3016`) | Unchanged: a catalog's printed numbers. On the allowlist |
| `spellForm` | The form's TH (`engine.js:4532`) | Unchanged. The reader's input. On the allowlist |
| The spell picker | Printed `s.tn` and the form TH (`sheet.js:2938`) | Unchanged (AEQ21): a catalog, before you hold it. On the allowlist |
| The roll line `spellRollHtml` / `tnth` | Line `tn`/`th` (`sheet.js:2863–2871`) | Unchanged code. The numbers now come from the reader |
| The wizard's starting-spell row | Line `tn`/`th` and `printedTH` (`wizard.js:809–810`) | Unchanged |
| The Magic reference's tier and time tables | `t.tn`, `t.th`, `r.th` (`sheet.js:975–991`) | Unchanged: the book's tables. On the allowlist |
| `wornGrant` | `checkMod` or `weaponBonus`, amount ≥ 1 (`engine.js:1253`) | Also a well-formed `spellMod` (signed amount, ≠ 0). `givesOf` doesn't word it yet: the first gear to carry one (AE4) does |
| `traitRows` | Filters by `TRAIT_TYPES` (`engine.js:470`) | Unchanged: `spellMod` isn't a Skill's check |
| `grants()` | Sums Skill points, HP and so on, by type (`engine.js:218`) | Unchanged: it skips a type it doesn't know. The reader scans `grantSources(ch, true)` itself |
| `spellcraftRules.charging.floorTN` | Read only by the reference line (`sheet.js:1014`) | **Removed.** The line reads `floors.tn.min` and renders the same words ("never below TN 5") |
| `spellcraftRules.sovereignSoul` | Strings, pinned to 0480 (`rules.test.mjs:3836`) | Strings kept. New `th: { willingConscious:0, unconsciousAlly:1, unwilling:5 }`, checked against the strings |
| `spellcraftRules.mastery.thReduction` | `grimoire()` (`engine.js:4640`) | Read by the reader only |
| `migrate()` | Doesn't read any of this | Unchanged. Nothing is stored. A stray `spellMod` key on a character means nothing and is never read, since grants come from the data's entries, not the character |
| The seat sheet | `drawReadOnly` draws the Grimoire | The numbers line shows. There's no control to kill |
| Print | `pArchetypePage` doesn't draw the Grimoire (`sheet.js:3608`) | Nothing |

**What text points at this?** I grepped `src/` and the data for "TN 5", "never below", "floor", "Mastered", "TH 0"
and "+1 TH". The hits:
- The reference's Charging line, which keeps its words (above).
- `mastery.text` ("takes 1 off its TH for good. A Mastered TH 1 spell needs no roll at all"), still true.
- `progression.mastered`, still true.
- The Sovereign Soul strings, kept.

None needs rewording.

## 6. Read first

- **`CLAUDE.md`:** constraints 5, 7 and 8, *Versions* (Decision 68's no-op rule), *Change tiers*.
- **`SCHEMA.md` §4:** Decisions **108**, **136**, **248**, **135**, **224**.
- **`engine.js`:** `grimoire`, `spellForm`, `spellRoll`, `spellMasteryCost`, `canAddStartingSpell`, `grantSources`,
  `wornGrant`/`wornGrants`, `traitRows`.
- **`sheet.js`:** `spellRollHtml`, `grimoireHtml`'s book card, `spellcraftWorkings`.
- **Tests to model:**
  - `smoke-sheet-skills-grid.test.mjs` "Q5" (the roll line, `cardNum`);
  - `engine.test.mjs:542` (the A8 code guard, for the shape of a source-reading test);
  - `rules.test.mjs:3836` (a data value pinned to 0480);
  - Decision 248's worn-gear tests (grep `wornGrants` in `engine.test.mjs`).

## 7. Out of scope

- **The cast panel (AE3):** any Hits, Duds or outcome, and `Engine.spellcraft`.
- **Context controls on the card** (AEQ20).
- **Wording a `spellMod`:** `givesOf` and trait tags (AE4, AE5).
- **Any `spellMod` in the book data.** Tests use fixtures (the plan's AE2 row).
- **The Origins** (AE5), and Mastering own spells (AEQ23).
- **Extended Time and prepared magic** (AE8).
- **TN by tier, and explosions** (AE7).
- **A schema bump**, and anything in `migrate()`.

## 8. The shapes

**Data** (`spellcraftRules`):

```json
"floors": { "tn": { "min": 5, "max": 10 }, "th": { "min": 1, "byForm": { "enchantment": 2, "alchemy": 5 } } },
"charging": { "standardAction": true, "tnReductionPerTurn": 1, "maxTurns": 3, "breakCheck": "…" },
"sovereignSoul": { "note": "…", "willingConscious": "No modifier", "unconsciousAlly": "+1 TH", "unwilling": "+5 TH",
                   "th": { "willingConscious": 0, "unconsciousAlly": 1, "unwilling": 5 } }
```

`charging.floorTN` goes. `floors.th.byForm` is keyed by discipline id **in the data** (Decision 135). The data's
comment block over `spellcraftRules` gains one clause for `floors`.

**The grant** (on a trait's or a catalog entry's `grants`):

```json
{ "type": "spellMod", "to": "th", "amount": -1, "stage": ["improvised"] }
{ "type": "spellMod", "to": "tn", "amount": -1, "domain": ["elements"], "glyph": ["Fire"] }
{ "type": "spellMod", "to": "hits", "amount": 3 }
```

- `to` is `"tn"`, `"th"` or `"hits"`. `amount` is a whole number, not 0, and may be negative.
- `domain` (ids), `glyph` (names), `discipline` (form ids) and `stage` (`"improvised"`, `"known"`, `"mastered"`) are
  optional, non-empty arrays of strings.
- **Every filter it names must match**, and any value within a filter matches. A spell whose Glyph is an array
  matches if any of its Glyphs does.
- A grant with an unknown `to`, an amount that isn't a whole number, an empty or malformed filter, or **any other
  key** is ignored, never half-read.
- A source counts its grant **once**, whatever its rank.

**Engine** (total: bad input returns `null`, never throws):

- **`Engine.spellNumbers(ch, ref, context)`.** `ref` is one of:
  - `{ index }`: a Grimoire row, book or own;
  - `{ spellId }`: a book spell, held or not, read as Known;
  - `{ tn, th, stage }`: typed numbers, for AE3's **Something else**.

  `context` is optional: `{ form, charged, soul }`.
  - `form` is a discipline id among `spellForms(s)`. Default: `spellForm(ch, s)`'s. An unknown form means the
    default.
  - `charged` is a whole number, clamped to `0…maxTurns`.
  - `soul` is `"willingConscious"`, `"unconsciousAlly"` or `"unwilling"`. Anything else means none.

  It returns `{ tn, th, hits, printedTN, printedTH, stage, form, sources, floors }`, or `null` when `ref` names
  nothing.
  - `sources` is `[{ kind: "spellMod"|"charging"|"soul"|"mastery", on: "tn"|"th"|"hits", amount, from }]` in the
    order they apply. `from` is the source's name: a trait's or gear's `name`, "Charging", "Sovereign Soul" or
    "Mastered".
  - `floors` is `[{ on, kind: "min"|"max", at, by }]` for each bound that moved a number, with `by` as how far.
  - `tn`/`th` are `null` where the printed number is (an own row's non-number, an inscribed-only spell's live
    TH). The modifiers are still listed.
- **Order:**
  1. `tn = printedTN + Σ spellMod.tn − charged × tnReductionPerTurn`, then held to `floors.tn.min…max`.
  2. `th = printedTH + Σ spellMod.th + soul`, then held at `max(floors.th.min, floors.th.byForm[form] || 0)`.
  3. Then, for a Mastered book row only, `th = max(0, th − mastery.thReduction)`.
  4. `hits = max(0, Σ spellMod.hits)`.
  5. With no `floors` data, there are no bounds, and the reader still never throws.
- **`grimoire()`'s book line** reads `spellNumbers(ch, { index })` for `tn` and `th`, keeps `printedTH`, gains
  `printedTN` and `numbers` (the whole result), and passes them on to `spellRoll`, `noRoll` and `beyondPool` as
  today.
- **`wornGrant`** admits `{ type:"spellMod" }` by the same well-formedness rule as above, sharing one predicate
  with the reader.
- Export `spellNumbers` beside `spellForm` (`engine.js:11426`).

## 9. The UI

- **The book spell's open card**, under the roll line (AEQ19's default), gets one line when `sources` or `floors`
  isn't empty:
  - Mastered: "TH 1: book 2, Mastered −1".
  - A focus and a floor: "TN 5: book 7, Focus of Embers −1, Charged 2 turns −2, held at 5". The floor is said
    after the sources.
  - Both numbers moved: one line each, TN first.
  - It's text, not a control. It's drawn the same on the seat sheet.
- **The folded summary doesn't change.** "Roll 1d10 · TN 7 · need 1" and "No roll" read the reader's numbers, which
  are the same numbers.
- **The Magic reference's Charging line** reads `floors.tn.min`. Its words don't change.
- **No new press.** No audit line, no toast, no focus move, and no *Where things land* table.
- **Copy for the voice pass** (paste each into the PR as it renders): "TH 1: book 2, Mastered −1"; "book" as the
  word for the printed number; "held at 5" for a floor; "Charged 2 turns −2"; the Sovereign Soul's "Unwilling +5".

## 10. Worked examples, as named tests

Write these first and show each failing on `main`, or say why it already passes.

1. `tests/rules.test.mjs`, **"AE2: Charging's table, Standard TN 8 to 7, 6, 5 and Cantrip TN 7 to 6, 5, 5"**. It
   reads 0480's *Charging a Spell* table from the mirror, as `rules.test.mjs:3836` reads the Sovereign Soul's, and
   checks `spellNumbers(…, { charged: n }).tn` for a TN 8 spell and a Cantrip, n = 1–3. It checks that `charged: 4`
   reads as 3.
2. `tests/rules.test.mjs`, **"AE2: the Sovereign Soul adds +1 TH for an unconscious ally and +5 unwilling"**. Firebolt
   (TH 2) reads 2, 3 and 7. It checks `sovereignSoul.th` against the strings `"No modifier"`, `"+1 TH"` and
   `"+5 TH"`.
3. `tests/rules.test.mjs`, **"AE2: a Mastered TH 1 spell reads TH 0 and needs no roll"** (0480's callout). Dart
   Mastered: `th === 0`, the line's `noRoll === true`, and `sources` names Mastered −1.
4. `tests/engine.test.mjs`, **"AE2: Mastery's −1 comes after the floor (AEQ3)"**. A fixture trait
   `{ to:"th", amount:-1 }`:
   - a Mastered TH 2 spell reads **0** (max(1, 1) − 1);
   - a Mastered TH 3 spell reads **1**;
   - a Known TH 1 spell with the same trait reads **1**, held at 1.
5. `tests/engine.test.mjs`, **"AE2: no modifier takes TN below 5 or above 10, or TH below its floor"**. It
   enumerates fixture `spellMod`s of −3…+3 on TN and TH, in every order of three sources, with `charged` 0–3 and each
   `soul`. It runs every book spell's live form, plus one Enchantment and one Alchemy form, Known and Mastered.
   - TN is always 5–10.
   - A Known spell's TH is ≥ 1, ≥ 2 for Enchantment and ≥ 5 for Alchemy.
   - A Mastered spell's TH is ≥ that floor − 1.
   - The result never depends on the order of the sources.
6. `tests/engine.test.mjs`, **"AE2: a spellMod matches every filter it names"**:
   - `domain` alone, `glyph` alone, `discipline` alone and `stage` alone, each matching and not matching;
   - all four together;
   - a Glyph array (Hearthstone matches `glyph:["Air"]`);
   - a malformed grant: an unknown `to`, `amount: 0`, `1.5`, `"1"`, `glyph: []`, `glyph: "Fire"`, an unknown key.
     Each is ignored.
7. `tests/engine.test.mjs`, **"AE2: a spellMod reaches the reader from a held trait and from gear in use, not from
   gear carried"**. A fixture equipment entry with `{ to:"tn", amount:-1 }`:
   - carried: TN 8;
   - `inUse`: TN 7, with `sources[0].from` as the gear's name;
   - a fixture Advantage with the same grant, held: TN 7, and both together TN 6;
   - `givesOf` on that entry is still `[]` (§7).
8. `tests/engine.test.mjs`, **"AE2: typed numbers and own rows go through the reader"**:
   - `{ tn:8, th:2, stage:"improvised" }` with a fixture `stage:["improvised"]` TH −1 gives TH 1;
   - an own row with TN "8" and TH "2 (3 unwilling)" gives `th: null`, `tn: 8`;
   - an own Improvised row matches `stage` and never `domain` or `glyph`.
9. `tests/engine.test.mjs`, **"AE2: no number a character shows today moves"**:
   - **On `main`, in a scratch worktree** (`WORK-ORDERS.md`, *How exact to be*), script `Engine.grimoire` over every
     book spell × Known and Mastered × each of its forms (via `spellForm`), and over a held Concentration spell with
     its dice. Keep each line's `tn`, `th`, `printedTH`, `noRoll`, `beyondPool`, `roll` and `masteryCost`.
   - Commit that as a fixture (`tests/ae2-numbers.fixture.json`) **before** the engine changes.
   - The test diffs the branch against it, and **it must be empty**.
10. `tests/engine.test.mjs`, **"AE2: a spell's TN and TH are read in one place"**. It strips comments and strings
    from `engine.js` and `src/ui/*.js`, finds every property read `.tn` or `.th` (`/[\w)\]]\.(tn|th)\b(?![-\w])/`,
    so `.tn-bar` in gm.js isn't one), and maps each to its enclosing function. The set of (file, function) pairs
    must **equal** an allowlist written in the test, each with its reason:
    - `engine.js`:
      - `spellNumbers`: the reader;
      - `spellForm`: the form's TH;
      - `grimoire`: the reader's result;
      - `spellRoll`: its argument;
      - `canAddStartingSpell`: the printed cap, AEQ21;
      - `validate`: the cap's result;
      - `gearDefLine`: a catalog copy;
      - `startingSpells`, if it reads one.
    - `sheet.js`:
      - `spellRollHtml`, `tnth` and `grimoireHtml`: the line's fields;
      - `spellResultsHtml`: the picker, AEQ21;
      - the Magic reference's table builders: the book's tables.
    - `wizard.js`: `renderCP`, the line's fields.

    **The builder runs the scan first and writes the allowlist from what it finds.** It explains any pair not named
    here in the PR. A pair here that isn't found is dropped, not kept.
11. `tests/smoke-sheet-skills-grid.test.mjs`, **"AE2: a Mastered spell's open card says where its TH came from"**:
    - Mastered Aero Scythe's open card has the line "TH 1: book 2, Mastered −1";
    - a Known Firebolt has no such line;
    - the folded summary of both reads exactly what Q5's tests pin;
    - with a fixture gear `spellMod` in use, Firebolt's open card reads "TN 7: book 8, <gear name> −1".

    Then `tests/smoke-table-sheet.test.mjs`, **"AE2: the seat sheet shows a Mastered spell's numbers line"**: seed the
    seat's Arcanist with a Mastered spell, **open its card** (the line is only in the open card), and read the line.

## 11. Tests beyond the examples

- **Totality:** `spellNumbers` on `{}`, `null`, a non-Arcanist, `{ index: 99 }`, `{ spellId: "nope" }`, `{ tn: "x" }`,
  and a context of `{ charged: -1 }`, `{ charged: "3" }`, `{ soul: "banana" }` and `{ form: "nope" }`. Each returns
  `null` or a result, and never throws. Add it to `engine.test.mjs:746`'s list of exported readers if that list is
  written by hand.
- **Data:**
  - every `floors` key is read (Decision 135's key guard);
  - `charging.floorTN` is gone;
  - the reference's Charging line still renders "never below TN 5" (`grep` the smoke tests for that text first, and
    list any that pin it).
- **Voice:** the numbers line passes `voice.test.mjs`.
- **Mutation-test each, and name the test that kills it:**
  - the TN floor (drop the `max`), killed by example 5;
  - the TN cap at 10 (drop the `min`), killed by example 5;
  - Mastery after the floor (move it before), killed by example 4;
  - `wornGrant`'s `inUse` check for `spellMod`, killed by example 7;
  - a filter's AND (make it OR), killed by example 6;
  - the guard: add a stray `s.th` read in `heldSpells`, killed by example 10.

## 12. Steps

1. `git submodule update --init private`, then `npm run test:fast` for the baseline.
2. **Before any engine change,** build example 9's fixture in a scratch worktree on `main` with its own `npm ci`, and
   commit the fixture.
3. Write examples 1–8 and 10, and show them failing. Add the data keys, `spellNumbers`, `wornGrant`'s new type and
   `grimoire()`'s line. Run `test:fast`.
4. Write example 11, and show it failing. Build the card's line and the reference line's new read. Run `test:fast`,
   then `test:sheet` and `test:table`.
5. Write the §11 tests and do the mutation runs.
6. Bump the app (`npm run bump`). Add the CHANGELOG line, run `npm run changelog`, and paste the decision, its INDEX
   line and Decision 108's supersession marks.
7. Check it in the dev preview (`shadows-dev-preview`):
   - Seed a locked Arcanist with a Mastered Aero Scythe and a Known Firebolt (memory note: `shadows.active.v1`, then
     Open sheet).
   - Open each card, and check the line at 1280px and 375px (`scrollWidth` against `clientWidth`).
8. Run the full `npm run verify`. Open the PR.

## 13. Stop and ask

- **Stop** if:
  - example 9's diff isn't empty: a number a character shows would move, and the game-data question reopens;
  - a book spell's form TH is below its form's floor in the data today (the floor would move it);
  - the guard's scan finds a `.tn`/`.th` read that does arithmetic outside the reader (it's a second calculator,
    and the order missed it);
  - anything needs a discipline id in code.
- **Not a stop:**
  - the version literals the bump moves;
  - `docs.test.mjs` asking for the decision's INDEX line and the supersession mark on 108;
  - the key guard asking about `floors` before the reader reads it;
  - a test that pins `charging.floorTN` (none found at the pre-flight). Point it at `floors.tn.min`.

## 14. Close-out

- `close-the-session` for **Rule or shape**:
  - **STATE:** the magic row says AE2 is built and AE3 is next (AE4 and AE5 can run beside each other once AE2
    lands).
  - **Logs:** a log entry in `docs/log/2026.md`, and a row in `docs/log/shipped.md`.
  - **The plan:** its AE2 row is marked built, with its PR. Its §6 gains AEQ19–AEQ24 with their answers.
  - **INDEX:** the decision's line, Decision 108's mark, and the plan line's AE2.
- **CHANGELOG** (player voice, for the voice pass): "**A Mastered spell says where its TH came from.** Open its card
  to see the book's number and what changed it."
- **PR title:** `AE2: a spell's numbers come from one reader (Decision N)`. The body follows the template, with
  **Where the order didn't fit**, the guard's allowlist as found, and every new string as it renders.
- **Review checklist:**
  - Is example 9's fixture from `main` (its commit comes before the engine change), and is its diff empty?
  - Does any modifier combination escape the floors? Re-run example 5 with a fourth source of your own.
  - Is the guard's allowlist exact? Add a stray read in a scratch copy, and check that the guard fails.
  - Does gear only carried stay out, and gear in use come in? Toggle In use in the browser on a fixture-free
    character: nothing in the data carries one, so this is a test-only check. Say so.
  - Are the open card's line and the folded summary right at 1280px and 375px, and on the seat sheet?
  - Is the SCHEMA diff only the new entry and 108's mark (AE1's PR-number miss)?
  - Are the decision's Touches complete against what was built?

## 15. Handing it over

Use the two prompts in `WORK-ORDERS.md` with this order's path, `docs/plans/magic-glow-up/AE2-spell-numbers.md`.
The traps:

- **No discipline id in code.** The form floors are `floors.th.byForm[form]`, read by key. A quoted `"enchantment"`
  fails Decision 135's guard.
- **Mastery comes last, and only on a Mastered book row.** Applying it before the floor passes every test but
  AEQ3's.
- **`charged` and `soul` are context, not stored.** Nothing writes them onto the character (constraint 7).
- **The fixture comes first.** Snapshot `main` before touching `grimoire()`, or the diff proves nothing.
- **`.tn-bar` isn't a read.** The guard's regex has to skip it, and the gm.js class strings like it.
- **A Glyph can be an array.** Match any of its Glyphs.
- **`wornGrant` and the reader share one predicate** for a well-formed `spellMod`, so a grant the reader would
  ignore never reaches it from gear either.
