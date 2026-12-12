# Work order AE6: The improvised builder

**Plan:** [magic-glow-up](../magic-glow-up.md), session AE6. The plan's §1 ("rules not in the book are labelled as the
table's", "one place works out a spell's TN and TH", "a modifier is data, never code"), its AE6 row, §5's improvised-TN
and WILL notes, and AEQ9 and AEQ12 in §6.

**Status:** drafted 2026-12-12 by Claude (Opus), as orchestrator (AE8's reviewer). **Approved by Ken 2026-12-12, in the conductor session**: AEQ73 "As drafted", AEQ75 "Most-like floor",
AEQ77 "Plain note", and AEQ74, AEQ76 and AEQ78–AEQ84 "Approve, defaults". Ken picked AE6 as the next order on
2026-12-12, after PR #477 merged.
**Branch:** the builder's own, cut from `main`.
**What it waited on:** the plan's AE6 row waits on "Ken's potency table (AEQ9), for the team to try". **No such table
exists**, so this order proposes one (§3a). It is derived from the Known spells in `shadows-data.js`, with the evidence
for each row, and goes to Ken as AEQ73. Ken approves or edits it, and the team tries it. It ships flagged as the
table's rule, not the book's (**FN**, §3).
**Runs beside:** nothing open. AE7 waits on the book.
**Tier:** Rule or shape. A data block (the potency table), a new engine reader (`Engine.improvisedSuggestion`), and a
builder in two places: the cast panel's **Something else**, and an Improvised own row's Edit form. `spellNumbers` is
**not** changed. Nothing new is stored: no character schema bump (AEQ80's default).

**Settled, not asked again:**
- **AEQ9** (Ken, 2026-12-10, re-read 2026-12-11): the tier comes from potency, plus 1 TH for each Glyph past the
  first, plus the Origin's ±1. Ken re-read 0480:440 ("potency … increases the TN … Glyphs … increases the TH") and kept
  this over the book's line, because the book's own Known spells keep TN by tier.
- **AEQ12:** formalizing counts 10 × the row's **own** TH, before the Origin and modifiers.
- **AEQ48:** the Origin's ±1 reaches Something else (stage `improvised`). **Ken kept that on #477** (a Something else
  Talisman or Artifact counts as Improvised too, [comment](https://github.com/kazamuki/Shadows-Character-Sheet/pull/477#issuecomment-7659891483)).
- **Past WILL, a player can always try** (Ken, 2026-12-12): "you can always try, even beyond what should be possible for your character (you could bank on explosions that give you enough hits, for example). So we should not prevent players from improvising a spell beyond their capability/will". So **nothing refuses, disables or asks to
  confirm** an improvised spell because its TH is past WILL, or for anything else about the character. 0480:228's
  "cannot exceed the ceiling set by their WILL" is marked for Ken's CRB pass (§3b, plan §5). Nothing shipped blocks
  it today (§5's WILL row), so there's nothing to lift. The one question left is whether the builder says anything
  (AEQ77).

**Carried over** from AE8 (PR #477), split as its review found them:
- **The order's misses:**
  - **A value held at a floor was recorded twice.** AE8's order said Mastery "never goes below the form's floor" and
    didn't say how a blocked step is recorded. The build pushed a second identical floor entry, so the numbers line
    read "held at 2, held at 2" (fixed in `f3cd24a`). **Here: every capped or held value says once what held it**
    (§8's `capped`, the WILL note). Example 4 pins the line's text, not only the number.
  - **"Listed, disabled, and its why shows when picked" contradicted itself.** A native `<option>` can't be both
    disabled and picked. **Here: §9 says behaviour that a native control can do**, and names the control only as a
    suggestion.
  - **A refusal was said twice**, in the panel and again in the foot (the review's nit, `00c19ea`). **Here: the WILL note
    (if AEQ77 keeps it) shows in one place** (the builder), never echoed in the foot.
- **The build's misses:**
  - **The builder ran its verifies under a Monitor**, which the brief said not to do. **Run `npm run verify` in one
    foreground Bash call** and read its exit code and `# fail` line.
  - Its preview and its 375px check were real, and the review reproduced both. Keep doing step 7 as written.
- **Ken's answers on #477:** the Mastery case is wishlisted (W191). A Something else Talisman or Artifact counts as
  Improvised. F59's panel line stays as it is. F59 is open, with Deighton. W189, W190 and W191 are filed.
- **New readers AE6 may touch:** `spellcraftRules.prepared.made` (the nouns and verbs) and `castingPool`'s `try`
  (Decision 344). AE6 reads neither, except through the panel as it stands.
- **Still true from AE1–AE8:**
  - `commit()` takes `opts.toast` and `opts.wrap`.
  - A cast that moves nothing writes nothing (AEQ29).
  - **Show the UI examples failing in a clean scratch worktree of `main`**, with its own `npm ci` and the branch's test
    files copied in. Don't link `node_modules`.
  - **"Nothing else moves" is proved by a diff.** AE2's, AE4's, AE5's and AE8's snapshot fixtures pass unchanged. AE6
    doesn't change `spellNumbers`, so they must pass with no new fixture.
  - **The read-once guard** ("AE2: a spell's TN and TH are read in one place", `engine.test.mjs:15935`) lists every
    function in `src/` that reads any `.tn` or `.th`, not only a spell's. `improvisedSuggestion` reads tier rows and
    the time table, and the builder's UI reads its suggestion's `tn`/`th`. **Each goes into the guard's allowlist with
    its reason** ("the potency table's tier numbers, never a spell's (AE6)"). That's expected, not a stop. A read of a
    book spell's own numbers is a stop.
  - **"Who sees each control"** (AE4's lesson): §9's last table, and a test for someone who mustn't see each one.

**Pre-flight** on `6267c2e` (`main` after #477):
- **Versions:** app **0.98.0**, game data **0.66**, character schema **0.40**, table schema **0.23**, pack schema
  **0.3**.
- **Numbers taken:** the last decision is **344**, the last flag **F59**, the last plan question **AEQ72**, the next
  free wish **W192**.
- **The data has every number the builder needs except the table:**
  - `spellTiers` (`shadows-data.js:6282`): Cantrip TN 7 TH 1, Standard 8/2, Advanced 8/3, Superior 8/4.
  - `enchantmentTimeTable` (Decision 136): the Enchantment and Alchemy TH by tier (Cantrip 3/6 … Superior 6/9).
  - `domains[].glyphs`: 25 Glyphs in five Domains.
  - `spellcraftRules.progression.improvised` is 0480's text ("roughly +1 TH per Glyph chained"), read by the Magic
    reference (`spellcraftWorkings`, `sheet.js:1027`). It stays.
  - WILL is `Engine.derived(ch).WILL` (`engine.js:937`, adjustments at `:964`). 0480: "WILL = 1 + INT bonus + BOD
    bonus + EMP bonus". An Arcanist with every stat at 5 has WILL 1. The sample's Juno has WILL 4 at Evocation 1.
- **How an improvised spell's numbers are read today** (probes on `6267c2e`):
  - **Something else** sends `{ tn, th, stage:"improvised" }` (`castParts`, `sheet.js:4481`). `spellNumbers` adds the
    Origin's `spellMod` by stage: TN 8 TH 3 reads **TH 3** with no Origin, **TH 4** for Book ("Book +1") and **TH 2** for
    Blood ("Blood −1"). TN 7 TH 1 for Blood is held at 1: `floors: [{ on:"th", kind:"min", at:1, by:1 }]`.
  - With `{ form:"enchantment" }`, the typed TH **is** the form's TH: typed 3 reads TH 3, held at Enchantment's 2.
    So a builder that fills the Evocation TH (2 for Standard) under Form "A Talisman" would make a Standard Talisman at
    TH 2, not the table's 4. **That's the trap AEQ82 closes.**
  - A typed ref matches **no** Domain- or Glyph-scoped `spellMod` (`spellNumbers`' `match` reads `s.domain` and
    `s.glyph`, and `s` is null for typed numbers). So an AE4 "Fire −1 TH" focus never reaches Something else today
    (AEQ81).
  - **An own Improvised row** keeps TN and TH as free text in the Grimoire's columns ("Spell Name", "Discipline", "TN",
    "TH", …). `formalizing()` reads the TH column only when it's a whole number from 1. A new row (`+ Improvise a
    spell`, `sheet.js:5315`) has no TN or TH, so its goal is null: "Give it a whole-number TH to start the count."
  - `Engine.improvisedSuggestion` and `spellcraftRules.potency` don't exist.
- **0480 on improvising:** Step 1 (`0480:226–228`): the GM sets TN and TH, an Arcanist "cannot improvise effects that
  have no basis in their available Glyphs, and cannot exceed the ceiling set by their WILL score" (the WILL half is
  overruled, Ken 2026-12-12: see Settled). Stage 1 (`:440`):
  potency raises TN, complexity and Glyphs raise TH, "TN will never exceed 10". *Improvised Spell Overflow* (`:338`):
  the GM decides it. *Artifacts* (`:843`): an improvised Artifact takes the improvised TN and TH, "then raises the TH to
  Alchemy requirements", and each extra spell or property raises it further. **The Lightning Line** (`:197`) is the
  book's own worked example of one Glyph across the four tiers: Zap ½ SP one target (Cantrip), Lightning Bolt SP one
  target (Standard), Chain Lightning SP arcing to more targets (Advanced), Focused Lightning SP × 2 down a line
  (Superior).
- **The sheet doesn't record which Glyphs a caster has** (`grep -n "available Glyphs" src` finds only the data's
  `progression.improvised` text). So the builder offers every Glyph (AEQ83).
- **The seat sheet** draws an own row's Edit dead (`smoke-table-sheet.test.mjs:326`) and never opens the cast panel, so
  the builder never draws there. A test pins it.

---

## 1. Goal and Done when

An Arcanist improvising a spell picks the Glyphs and says what the spell does: its damage, whether it protects, who it
reaches, and whether it lingers. The sheet suggests a tier, and from it the TN and TH: the tier's numbers, plus 1 TH
for each Glyph past the first. The Origin and anything else that changes a cast are added the way they are for any
spell. The GM can take the suggestion or type their own. It's labelled as the table's, not the book's.

Done when:
- **Something else has a builder.** "Suggest TN and TH" in the cast panel opens it. Its suggestion fills TN and TH, and
  keeps them filled as picks or the Form change, until someone types over them (AEQ78).
- **An Improvised own row's Edit form has the same builder.** "Use these" writes TN and TH into the row in one undoable
  commit. Formalizing's goal is then 10 × that TH (AEQ12).
- **The suggestion is the table's.** Each axis adds its steps from Cantrip, a "most like" tier covers a spell that
  neither hurts nor protects (AEQ75), and the tier stops at Superior (AEQ76). Every step and its source is said.
- **The Glyphs add TH** from the data (`glyphTH`), past the first.
- **A prepared form reads the form's TH** for the tier (`enchantmentTimeTable`), plus the Glyphs (AEQ82, 0480:843).
- **The Origin is never in what the builder writes.** `spellNumbers` adds it, as today ("TH 4: yours 3, Book +1").
- **WILL never stops a spell.** The builder compares the cast's Evocation TH with WILL and, past it, says once that
  it's a long shot (AEQ77). Nothing is refused, disabled or confirmed, here or anywhere a cast is made.
- **It's flagged:** `spellcraftRules.potency` carries `flagged`, an FN `flagNote` and a `playerNote` that renders
  under the suggestion.
- **Nothing is stored** beyond the TN and TH a row already keeps (AEQ80). No schema bump.
- **The Lightning Line comes out at its book tiers**, pinned in `rules.test.mjs` as the CRB's own example.

## 2. Tier, versions, numbers

- **Rule or shape.**
- **App:** minor, **0.98.0 → 0.99.0** (a new capability).
- **Game data:** **0.66 → 0.67.** A new data block is read and offers new choices.
- **Character schema:** no move (AEQ80's default). If Ken takes AEQ80's alternative, this order goes back for a rework.
- **Table and pack schemas:** no move.
- **Decision:** one, **N**. **Flag:** one, **FN**, on the potency table. Take the next free numbers on `main` when
  built.
- **Wishes:** the build files **W(n)**, Glyph- and Domain-scoped modifiers reaching a built spell (AEQ81's
  alternative), and **W(n+1)**, the builder's picks kept on the row (AEQ80's alternative). Take the next free numbers.
- **CRB pass:** §3b's inconsistent pairs go to the plan's §5 as one line for Ken's CRB pass. AE6 changes none of them.

## 3. Decisions and the flag

Paste this as written, with N, FN and the PR filled. Keep it short: trim the prose, never the Touches line.

```
N. **An improvised spell's TN and TH are suggested from a potency table in the data: steps from Cantrip by damage, protection, reach and what lingers, a "most like" tier, capped at Superior; +1 TH a Glyph past the first; the form's TH for a prepared form; the Origin through spellNumbers; past WILL a note, never a refusal; nothing stored; flagged as the table's.**
     *2026-12-xx · Ken + Claude · Touches: spellcraftRules.potency, potency.axes, potency.glyphTH, potency.combine, Engine.improvisedSuggestion, spellTiers, enchantmentTimeTable, domains.glyphs, Engine.derived WILL, Engine.spellNumbers (unchanged), Something else, the cast panel, Suggest TN and TH, Use these, own Improvised rows, the Grimoire's TN and TH columns, formalizing, stage improvised, Origin spellMod, Talisman, Artifact, the Lightning Line, FN, AEQ9, AEQ12, AEQ48, AEQ73–AEQ84, AE6*
     - **Decided:** `Engine.improvisedSuggestion(ch, picks, form)` adds each picked option's steps from Cantrip (the "most like" tier counts as a floor, not a step), stops at Superior, and gives that tier's TN and its TH for the form (the Evocation TH, or `enchantmentTimeTable` for Enchantment and Alchemy) plus `glyphTH` for each Glyph past the first. The Origin and every other modifier come from `spellNumbers` (stage improvised), never from the builder. Past WILL, by the cast's Evocation TH, it notes a long shot and refuses nothing: a player can always try (Ken, 2026-12-12). Something else fills TN and TH live until typed over; an Improvised row's Edit writes them with Use these, one commit. Nothing new is stored.
     - **Why:** 0480 has no improvised table, and the plan's AEQ9 needed one the team can try. Derived from the Known spells, it puts 36 of the book's 48 damage and protection spells at their own tier, and the Lightning Line exactly.
     - **Rejected:**
       - The book's line, potency to TN and Glyphs to TH (AEQ9): its own Known spells keep TN by tier.
       - Range and duration as steps (AEQ74): the book's Known spells don't price them.
       - Storing the picks (AEQ80): a schema bump for a calculator; the row keeps its TN and TH.
       - Refusing, disabling or confirming a cast past WILL, as 0480:228 reads: a player can always try and bank on exploding 10s (Ken).
     - **Replaces:** nothing. Extends 338 (an Improvised row's TH), 340 (Something else), 342 (the Origin by stage) and 344 (a Something else Talisman or Artifact).
     - **Revisit if:** the book prints an improvised table, Deighton rules FN, the team's playtest moves a step, or Glyph foci are printed (W(n)).
     - **Built:** app 0.99.0, game data 0.67, no schema move, PR #…, log 2026-12-xx.
```

**INDEX §3**, under the magic topic: `- **N** *(The improvised builder — magic glow-up AE6, AEQ73–AEQ84)* — Something
else and an Improvised row's Edit suggest TN and TH from `spellcraftRules.potency`: steps from Cantrip by damage,
protection, reach and what lingers, a "most like" floor, capped at Superior; +1 TH a Glyph past the first; a prepared
form's TH from the time table; the Origin via `spellNumbers`; past WILL a note, never a refusal; nothing stored; FN. Extends 338, 340, 342
and 344.`

**FN** (the §5 table row, the INDEX §2 line, and `flagged`/`flagNote`/`playerNote` on `spellcraftRules.potency`):
- *Question:* is the potency table right? 0480 says only that potency raises TN and Glyphs raise TH, and prints no
  table. The sheet's table is derived from the Known spells (AE6). Ken, Deighton and the team to try it.
- *Stub:* the table as approved in AEQ73.
- *`playerNote`* (voice pass): "This is a suggestion from your table, not the book. Your GM sets the final TN and TH."
- *Who:* Ken and Deighton, after the team's try.

### 3a. The draft potency table (AEQ73)

**How it works.** Every picked option adds its **steps** from Cantrip, and the sum is the tier (0 Cantrip, 1 Standard,
2 Advanced, 3 Superior), stopping at Superior. The **"most like"** choice is a floor: the tier is the higher of the sum
and that floor. Then TN is the tier's TN, and TH is the tier's TH for the form, plus `glyphTH` (1) for each Glyph past
the first.

| Axis | Option | Steps | Set by (the book's Known spells) |
|---|---|---|---|
| **Damage** | None | 0 | — |
| | ½ SP, or a point or two | 0 | Dart, Zap, Sparks (Cantrip) |
| | SP | 1 | Firebolt, Lightning Bolt, Ice Spear, Shock, Aero Scythe, Arc Lash, Crush, Iron Lance, Stone Lash, Stone Spike, Wither, Wrathful Smite (Standard) |
| | SP × 2 | 3 | Focused Lightning, Frost Spire, Inferno, Aether Lance, Boulder Crush (all five Superior) |
| **Protection** | None | 0 | — |
| | Absorbs SP for a round | 0 | Shield, Crystal Shield (Cantrip) |
| | Absorbs SP × 2, or SP and your net Hits | 1 | Kinetic Ward, Spirit Ward, Force Armor (Standard) |
| **Who it reaches** | One target, or yourself and one ally | 0 | Every row above |
| | Several targets, or a line | +1 | Chain Lightning, Arc Beam, Telekinetic Shove (Advanced, from SP); Focused Lightning, Ice Barrage (Superior) |
| | An area up to 5m (a trap's area too) | +1 | Blazing Fury, Static Burst (Standard, from ½ SP); Fireball, Spike Trap (Advanced, from SP); Stasis Trap |
| | An area of 10m or more | +2 | Gravity Crush (Superior, from SP, with its Prone) |
| **What it leaves** | Nothing that lingers | 0 | — |
| | A Condition on the cast, or an effect until it's shaken off | +1 | Frostbite (Standard, from ½ SP); Stasis Trap (Advanced); Gravity Crush (Superior) |
| **Most like** (a floor) | Cantrip · Standard · Advanced · Superior | floor | For a spell that neither hurts nor protects: 77 of the book's 125 spells (20 Cantrip, 30 Standard, 20 Advanced, 7 Superior) are priced by what their words do, which no axis can read |
| **Glyphs** | each one past the first | +1 TH | AEQ9. The book's 23 Known spells with two or three Glyphs all sit at their tier's TH, 13 of them Advanced, so a two-Glyph improvised spell is one TH above the Known spell it matches |

**The fit, checked by script** (§3c): of the 48 Known spells with damage or protection, **36 land on their own tier**.
Of the 12 that don't, **11 are one tier off and one is two**:

| Spell | Book | Table | Why it's off |
|---|---|---|---|
| Inferno Burst | Standard | Advanced | SP in a 5m radius, where Fireball's SP in 3m is Advanced (§3b) |
| Force Burst | Standard | Advanced | SP in 3m, the same as Fireball (§3b) |
| Frost Trap | Standard | Advanced | ½ SP in an area and Restrained: the area and the Condition each count |
| Stone Skin | Standard | Cantrip | Absorbs SP for a round, the same as Shield and Crystal Shield (Cantrip) (§3b) |
| Elemental Battery | Standard | Cantrip | Absorbs SP, held, with three Glyphs: its power is the discharge, which no axis reads |
| Spark Trap | Standard | Cantrip | ½ SP to one, on a trigger: the book prices the trap; the table doesn't |
| Ice Spike | Advanced | Standard | SP to one, like Ice Spear (Standard); its Overflow adds two Conditions (§3b) |
| Boulder Slam | Advanced | Standard | SP to one, like Stone Spike and Crush; its Overflow adds two Conditions (§3b) |
| Aegis | Advanced | Standard | Absorbs SP × 2 like Kinetic Ward, but held (Concentration) |
| Ice Barrage | Superior | Advanced | SP split among chosen targets, with a three-step Overflow |
| Spikefield | Superior | Advanced | SP on a trigger in an area, like Spike Trap (Advanced) (§3b) |
| Telekinetic Barrage | Superior | Standard | SP to one person, across several impacts (§3b) |

**The Lightning Line, the book's own example (0480:197), comes out exactly:** Zap (½ SP, one) → Cantrip; Lightning
Bolt (SP, one) → Standard; Chain Lightning (SP, several) → Advanced; Focused Lightning (SP × 2 and a line, 3 + 1 = 4)
→ Superior, held there.

### 3b. Where the book disagrees with itself (for Ken's CRB pass, not AE6's to change)

- **Fireball** (Advanced: SP, 3m radius) against **Inferno Burst** (Standard: SP, 5m radius) and **Force Burst**
  (Standard: SP, 3m radius). Same damage, a bigger area, a lower tier.
- **Stone Skin** (Standard) against **Shield** and **Crystal Shield** (Cantrip): all three "Absorbs SP damage of any
  type for 1 round", self or one ally.
- **Ice Spear** (Standard) against **Ice Spike** (Advanced), and **Stone Spike** and **Crush** (Standard) against
  **Boulder Slam** (Advanced) and **Telekinetic Barrage** (Superior): SP to one target at Short in each. Only the
  Overflow differs.
- **Spike Trap** (Advanced) against **Spikefield** (Superior): SP on a trigger to whoever enters the area.
- **WILL's ceiling** (0480:228, "cannot exceed the ceiling set by their WILL score"). Ken, 2026-12-12: "you can always try, even beyond what should be possible for your character (you could bank on explosions that give you enough hits, for example). So we should not prevent players from improvising a spell beyond their capability/will".
  The book's line should move: an Arcanist can attempt past WILL, and the dice decide. Handled like AEQ9's note.

### 3c. The evidence script

The fit above is reproducible. The builder keeps this as `tests/ae6-potency-fit.mjs` (a maker, like
`ae8-snapshot.mjs`) and a test that runs it against the shipped table (§11). It classifies each Known spell from its
data: `sp.effect.times` for damage or absorption, the `target` and `range` text for reach, Condition names
(`D.conditions`) in `effect` and "shaken off" in `duration` for what lingers. It then compares the table's tier with the
spell's. The classifier is a reading aid for the evidence and **never runs in the app**: the builder suggests from what
the player picks, not from a spell's words.

## 4. Questions for Ken

Each has a default. A question left blank is answered "Default".

| # | Question | Default | Alternatives |
|---|---|---|---|
| **AEQ73** | **The potency table** (§3a) | **As drafted**: damage ½ SP 0, SP 1, SP × 2 3; protection SP 0, SP × 2 1; reach several or a line +1, area up to 5m +1, 10m or more +2; a Condition or until shaken off +1; "most like" as a floor; stop at Superior. It ships flagged (FN) for the team to try | Edit any step. Or price by naming the Known spell it's most like and taking its tier (no axes), for everything |
| **AEQ74** | **Range and duration** | **Not asked.** The book's Known spells don't price them: Short sits at all four tiers, as do Instant, Concentration and Permanent. Asking would add controls that change nothing | Ask both, and add +1 for Scene or Permanent |
| **AEQ75** | **A spell that neither hurts nor protects** (77 of 125 Known spells) | **"Most like": a tier the player picks**, default Cantrip, as a floor under the steps | Cantrip plus the steps, and the GM raises it; or no builder for those |
| **AEQ76** | **Steps past Superior** (SP × 2 in a 10m area) | **Held at Superior**, and the builder says "The table stops at Superior. Your GM can raise the TH." | Refused, "too much for one improvised spell" |
| **AEQ77** | **Past WILL: does the builder say anything?** Nothing is refused, disabled or confirmed either way (Ken, 2026-12-12, Settled) | **A plain note, once, under the suggestion** (voice pass): "TH 5 is past your WILL of 4. A long shot, but you can try." No block and no confirm step. It compares the cast's Evocation TH after the Glyphs, the Origin and any modifier (`spellNumbers`, no form), whatever form is being made, since an Artifact's TH is the Alchemy table's and past any WILL | Say nothing; or the note without the numbers |
| **AEQ78** | **Something else: live or a button?** | **Live.** The suggestion writes TN and TH as picks or the Form change, until someone types in TN or TH. Then a "Use the suggestion" button puts it back. Live means a Form change recomputes the TH (AEQ82's trap) | A "Use these" button only, as on a row |
| **AEQ79** | **Which own rows get the builder?** | **An Improvised row's Edit form**, as "Suggest TN and TH", with "Use these" writing TN and TH in one commit and one Undo. A Known own row's numbers were formalized with the GM, so it has none | Every own row; or the cast panel only |
| **AEQ80** | **Are the picks stored?** | **No.** The builder is a calculator; the row keeps the TN and TH it writes. Reopening Edit starts the builder blank. No schema bump | Stored on the row (a schema bump and its `migrate()` step), so the builder reopens as left. W(n+1) |
| **AEQ81** | **Glyph- and Domain-scoped modifiers** (an AE4 "Fire −1 TH" focus) | **Not in AE6.** Typed numbers match no Glyph or Domain today, and an own row has no Glyph column, so the panel and the row would disagree. W(n) takes it | The panel passes the picked Glyphs and their Domains to `spellNumbers`, and an own row stays as today |
| **AEQ82** | **Something else as a Talisman or an Artifact** | **The form's TH for the tier** (`enchantmentTimeTable`) **plus the Glyphs**, so a one-Glyph Standard Talisman suggests TH 4 and an Artifact 7. 0480:843: an improvised Artifact takes "the rules for Improvised spells, then raises the TH to Alchemy requirements". Extended Time and the floors then work as AE8 built | The Evocation TH whatever the form, with Extended Time from there |
| **AEQ83** | **Which Glyphs can be picked?** | **Every Glyph in the data**, grouped by Domain. The sheet doesn't record which Glyphs a caster has (0480:228's "available Glyphs"), so the GM holds that line | A note under the picker saying so. Tracking a caster's Glyphs is its own order |
| **AEQ84** | **How Glyphs are picked** | **By name**, one or more, as the book declares intent (0480 Step 1). Only the count changes the numbers | A count (1, 2, 3…) with no names |

## 5. The assumption sweep

Every row was found by grepping its readers at `6267c2e`. "Unchanged" claims name the grep.

| What | Today (where) | After | Readers checked |
|---|---|---|---|
| `spellNumbers` | Typed `{ tn, th, stage }` reads the typed numbers, adds stage-matched `spellMod`s (the Origin), no Glyph or Domain match (`engine.js:4681`, `match`) | **Unchanged.** The builder writes typed numbers, and `spellNumbers` reads them as it does now | `grep -n "spellNumbers(" src`: `castParts` (`sheet.js:4482`), `grimoire` (`engine.js:4905`, `:4915`), `applyCast` (`:5143`). AE2/AE4/AE5/AE8 fixtures: unchanged by construction. **If you find you need to change it, stop** |
| Something else's TN and TH | Typed into `data-cast="tn"`/`"th"`, kept in the draft (`freshCast`, `sheet.js:4442`; fields at `:4548`) | Also written by the builder while it's live (AEQ78). The draft gains `build` (the picks) and `typed` (whether TN or TH was typed since) | `castDirty` compares the draft with `freshCast` (`sheet.js:4444`): the new keys go into `freshCast` so a fresh panel isn't dirty. AE3's and AE8's tests that type TN and TH (`smoke-sheet-play-hits.test.mjs`: "Something else makes an Artifact", and every `setCast(…, "tn"…)`): unchanged, since the builder is closed by default |
| The panel's Form choice on Something else | Recomputes the numbers from the typed TH, read as the form's TH (Decision 344) | While the builder is live, a Form change rewrites TH from the form's table row (AEQ82) | `castFormInfo` and `bindSpellCast`'s `form` branch (`sheet.js:4462`, `:4656`) |
| An own Improvised row's TN and TH | Free text in the Grimoire's columns, typed by hand (`sheet.js:3129`, `data-cell`) | Also written by "Use these", both cells in one commit | `formalizing()` (`engine.js:4979`) reads the TH column, a whole number from 1: the goal follows. `grimoire()`'s own line (`:4908`), `spellNumbersHtml`, the folded line's "TN 8 / TH 3" (`sheet.js:3134`), print's own spell rows: all read the cells, unchanged |
| WILL | `derived(ch).WILL` (`engine.js:937`, `:964`); read by Spellcraft's pool, the Discipline cap and Essence checks | Also read by `improvisedSuggestion`, read-only, for a note | `grep -n "WILL" src/engine/engine.js`: nothing writes it here. **Nothing shipped blocks a cast past WILL** (Ken's ruling): `casting()` (`engine.js:5027`) refuses only at Exhaustion; `spellcraft`'s refusals are more 10s than Hits and the Aid spend; `beyondPool` is a note; `grep -n "WILL" src/ui/*.js` finds no cast check. Nothing to lift |
| `spellTiers` | Read by the Magic reference, the spell picker's tier filter, `spellForm` (`engine.js`) | Also by `improvisedSuggestion` (`tn`, `th`, order) | Unchanged readers |
| `enchantmentTimeTable` | Read by `spellForm`, `preparedForms`' `minTime`, the reference (Decision 344) | Also by `improvisedSuggestion` for a prepared form's TH | Unchanged readers. The key guard's `MAPS` already lists `enchantmentTimeTable[].th` |
| `domains[].glyphs` | Read by the reference and the spell picker's Domain filter | Also by the builder's Glyph picker | Unchanged |
| `spellcraftRules` | No `potency` block | `spellcraftRules.potency` (§8) | `spellcraftWorkings` (`sheet.js:1027`) reads named keys only, so the block doesn't render by accident: **check**. The data key guard (`engine.test.mjs`, Decision 135) must find every new key read: `axes[].options[].steps` and `name`, `combine`, `glyphTH`, the three flag keys |
| `flagged` on a non-trait block | `flagHtml` (`shared.js:1768`) draws a `playerNote`; `docs.test.mjs` checks every `flagged:true` names an open F-number | The builder draws `flagHtml(D.spellcraftRules.potency)` under its suggestion | **Check** `docs.test.mjs`' flag scan reaches `spellcraftRules` (it walks the whole data); `voice.test.mjs` runs over the builder's rendered copy |
| The Origin's ±1 | Added by `spellNumbers` to any `improvised` stage (Decision 342) | Unchanged. The builder never adds it, and says so in its parts ("Your Origin is added when you cast") | The numbers line under TN/TH already says "Book +1" |
| `progression.improvised`'s text | "the GM sets TN and TH from complexity (roughly +1 TH per Glyph chained)" (data `:6343`), drawn by the reference | Unchanged: it's 0480's words. The builder's own line says the table is the table's | `git grep -n "roughly +1 TH\|improvis" src/ui` |
| The read-once guard (AE2) | Lists every function with a `.tn`/`.th` read, by name (`engine.test.mjs:15935`): it matches any property read, so tier rows count too | Gains `engine/engine.js: improvisedSuggestion` and the builder's UI function(s), each with its reason | Prototyped by reading the guard: `spellTiers[].th` and `sug.th` both match its regex. Expected, and listed in §13's "not a stop" |
| The seat sheet | An own row's Edit is dead (`smoke-table-sheet.test.mjs:326`); the panel never opens | No builder on the seat | A test: no "Suggest TN and TH" on the seat |
| Text that names the rule | Plan §5, `progression.improvised`, 0480 | The builder's lines and the `playerNote`, for the voice pass | `git grep -n -i "improvis" src/ui docs/VOICE-APP.md` |

## 6. Read first

- `CLAUDE.md`: constraints 5, 7, 8, 9; *Decisions*; *Flags*; *Change tiers*.
- `docs/SCHEMA.md` §4: Decisions **338** (Improvised rows), **340** (the cast panel, Something else), **342** (Origins,
  the stage `spellMod`), **344** (prepared forms, the Form choice), **136** (the time table).
- `private/crb/0480_Magic.md`: *Spell Tiers* and *The Lightning Line* (`:175–215`), *Step 1 — Declare Intent*
  (`:220–230`), *Improvised Spell Overflow* (`:336`), *Stage 1 — Improvised* (`:436–444`), and the Artifacts paragraph
  (`:843`).
- `src/engine/engine.js`: `spellNumbers`, `formalizing`, `derived`, `spellForm`, `preparedForms`.
- `src/ui/sheet.js`: the cast panel (`freshCast` through `bindSpellCast`), the own rows' Edit form
  (`sheet.js:3120–3160`) and their handlers (`data-cell`, `data-spellimprov-add`).
- `tests/smokekit.mjs`: `castFixture`, `setCast`, `ownSpell`.

## 7. Out of scope

- **Changing `spellNumbers`**, including Glyph or Domain matching for typed numbers (AEQ81; W(n)).
- **Storing the picks** (AEQ80; W(n+1)).
- **The Overflow of an improvised spell.** 0480:338: the GM decides it.
- **Which Glyphs a caster has** (AEQ83).
- **Range and duration as steps** (AEQ74).
- **The book's inconsistent pairs** (§3b): a line in the plan's §5 for the CRB pass, no data change.
- **AE7's data** (TN −1 and the rest). The builder reads `spellTiers` as it stands, so AE7's TN change reaches it.
- **Book spells' own numbers.** A book row never gets the builder.

## 8. The shapes

**Data, `spellcraftRules.potency`** (new; copy for the voice pass):
```json
"potency": {
  "flagged": true,
  "flagNote": "FN: is the improvised potency table right? 0480 prints none; this one is derived from the Known spells (AE6), for the team to try.",
  "playerNote": "This is a suggestion from your table, not the book. Your GM sets the final TN and TH.",
  "glyphTH": 1,
  "axes": [
    { "id": "damage", "name": "Damage", "combine": "add", "options": [
      { "id": "none", "name": "None", "steps": 0 },
      { "id": "half", "name": "½ SP, or a point or two", "steps": 0 },
      { "id": "full", "name": "SP", "steps": 1 },
      { "id": "double", "name": "SP × 2", "steps": 3 } ] },
    { "id": "protection", "name": "Protection", "combine": "add", "options": [
      { "id": "none", "name": "None", "steps": 0 },
      { "id": "absorb", "name": "Absorbs SP for a round", "steps": 0 },
      { "id": "absorb-more", "name": "Absorbs SP × 2, or SP and your net Hits", "steps": 1 } ] },
    { "id": "reach", "name": "Who it reaches", "combine": "add", "options": [
      { "id": "one", "name": "One target, or yourself and one ally", "steps": 0 },
      { "id": "several", "name": "Several targets, or a line", "steps": 1 },
      { "id": "area", "name": "An area up to 5m", "steps": 1 },
      { "id": "wide", "name": "An area of 10m or more", "steps": 2 } ] },
    { "id": "lingers", "name": "What it leaves", "combine": "add", "options": [
      { "id": "none", "name": "Nothing that lingers", "steps": 0 },
      { "id": "condition", "name": "A Condition, or an effect until it's shaken off", "steps": 1 } ] },
    { "id": "like", "name": "Most like", "combine": "floor", "options": [
      { "id": "cantrip", "name": "A Cantrip", "steps": 0 },
      { "id": "standard", "name": "A Standard spell", "steps": 1 },
      { "id": "advanced", "name": "An Advanced spell", "steps": 2 },
      { "id": "superior", "name": "A Superior spell", "steps": 3 } ] }
  ]
}
```
- An axis's first option is its default. `steps` is a whole number from 0, counted in `spellTiers` order. `combine` is
  `"add"` (summed) or `"floor"` (the tier is at least this). Anything else in an axis or option is ignored, and a
  malformed axis is skipped.
- No axis or option id appears in code (Decision 135). The "most like" ids match `spellTiers` ids by coincidence of
  wording only: the builder reads `steps`, never the id.
- Add `spellcraftRules.potency` to the data comment above `spellcraftRules`, and to SCHEMA §2's data block.

**`Engine.improvisedSuggestion(ch, picks, form)`** (new):
- `picks`: `{ glyphs: [names], <axis id>: <option id>, … }`. A missing or unknown option is the axis's first.
  `glyphs` keeps only names in some Domain's `glyphs`, each once.
- `form`: a form id from `spellcraftRules.forms.disciplines`, or none for the live form.
- Returns `{ ok:true, tier:{ id, name }, tn, th, steps:[{ axis, option, steps }], parts:[{ from, amount }], capped,
  glyphs, will:{ value, th, over } }`, or `{ ok:false, why:"Pick at least one Glyph." }` with no Glyph.
  - `steps`: each axis whose option adds or floors, by name. `capped` is true when the sum passed the last tier.
  - `th` = the tier's TH for the form (`spellTiers[].th` live; `enchantmentTimeTable[tier].th[form]` for a prepared
    form) + `glyphTH` × (Glyphs − 1). `tn` = the tier's TN. **No Origin, no modifier.**
  - `parts`: the TH's sources in words: `{ from:"Standard", amount:2 }`, `{ from:"2 Glyphs", amount:1 }` (the second
    only past one Glyph). For a prepared form, the first part names the form: `{ from:"Standard Talisman", amount:4 }`
    (the noun from `prepared.made`).
  - `will`: `value` = `derived(ch).WILL`; `th` = `spellNumbers(ch, { tn, th:<live TH>, stage:"improvised" }).th`, the
    Evocation TH with the Origin and modifiers; `over` = `th > value`. Null when the sheet has no WILL. It's a note's
    input only: nothing reads `over` to refuse or disable anything.
- Total: never throws. `ch` junk gives `will: null`; `picks` junk is a blank pick (so `ok:false`); an unknown `form` is
  the live form.

## 9. The UI

**Something else, in the cast panel** (the TOL popover → Cast a spell → Something else):
- Under TN and TH, a **"Suggest TN and TH"** button opens the builder in the panel. It's closed by default, so the panel
  is what it was until pressed.
- **The builder:**
  - **Glyphs**: pick one or more by name, grouped by Domain (AEQ84); each chosen Glyph listed with a way to remove it.
    Behaviour: picking adds, removing removes, and the count reads in the suggestion. Markup is the builder's call, so
    long as it works at 375px and by keyboard.
  - One choice per axis, in data order, each defaulting to its first option.
  - **The suggestion line**: "Suggested: Standard · TN 8 · TH 3 (Standard 2, 2 Glyphs +1)". A prepared form: "Suggested:
    Standard Talisman · TN 8 · TH 4". At the cap: "The table stops at Superior. Your GM can raise the TH."
  - **Past WILL** (AEQ77), once, under the suggestion: "TH 5 is past your WILL of 4. A long shot, but you can try."
    Never repeated in the foot. Apply, Use the suggestion and Use these stay live, with no confirm step.
  - **The flag's `playerNote`**, via `flagHtml`, under the suggestion.
- **Live** (AEQ78): every pick, and every Form change, writes TN and TH while the builder is open, until someone types
  in TN or TH. Then the suggestion line stays, and a **"Use the suggestion"** button writes it again.
- The numbers line under TN/TH stays the reader's ("TH 4: yours 3, Book +1"), so the Origin shows where it always did.
- Closing the builder keeps TN and TH as they are.

**An Improvised own row, in its Edit form** (AEQ79):
- A **"Suggest TN and TH"** button opens the same builder (no Form: own rows have none, AEQ71).
- **"Use these"** writes the TN and TH cells in one commit: audit "Ember Lash: TN 8, TH 3, suggested", one Undo. Focus
  goes back to "Use these". The count's goal then reads 10 × that TH.
- A Known own row has no builder.

**Where things land**

| Press | What's written | Focus goes to |
|---|---|---|
| Suggest TN and TH | nothing | the first Glyph control |
| A Glyph or an axis picked (panel) | the draft's TN and TH, while live | that control, after the redraw |
| Typing in TN or TH | the draft; the builder stops writing | that field |
| Use the suggestion (panel) | the draft's TN and TH | Use the suggestion |
| Form changed, builder live | the draft's TH, from the form's table row | the Form choice |
| Use these (row) | the row's TN and TH, one commit | Use these |
| Undo | that commit reversed | as Undo does now |

**Who sees each control**

| Control | Drawn for | Never for |
|---|---|---|
| Suggest TN and TH, in the panel | Something else, for anyone who can open the panel | a Grimoire row's Cast (book or own); the seat |
| Suggest TN and TH, on a row | an Improvised own row's Edit form | a Known own row; a book row; the seat (Edit is dead) |
| The WILL note | a suggestion whose cast TH passes WILL | everyone else |
| The `playerNote` | any open builder | — |

## 10. Worked examples, as named tests

Write these first and show each failing on `main`, **in a scratch worktree of `main`** with its own `npm ci` and the
branch's test files copied in, or say why one already passes. **Read every TN, TH, step and table TH from the data**,
never by hand. Characters: castFixture-style.

1. `rules.test.mjs`, **"AE6: the Lightning Line comes out at its book tiers (0480)"**: Zap `{ damage:"half" }`,
   Lightning Bolt `{ damage:"full" }`, Chain Lightning `{ damage:"full", reach:"several" }`, Focused Lightning
   `{ damage:"double", reach:"several" }`, one Glyph each → the tier, TN and TH of the book spell of that name
   (`D.spells`), and Focused Lightning `capped: true`.
2. `engine.test.mjs`, **"AE6: each step and the Glyphs add from the table"**:
   - `{ damage:"full" }` with one Glyph → Standard, TH 2, parts `["Standard 2"]`; two Glyphs → TH 3, parts `["Standard
     2", "2 Glyphs +1"]`; three → TH 4.
   - `{ damage:"half", reach:"area" }` → Standard (Blazing Fury's tier); `{ damage:"full", reach:"wide", lingers:"condition" }`
     → Superior, `capped: true` (Gravity Crush's tier).
   - `{ like:"advanced" }` → Advanced; `{ like:"advanced", damage:"full" }` → Advanced (a floor, not a step);
     `{ like:"standard", damage:"full", reach:"several" }` → Advanced.
   - No Glyph → `{ ok:false, why:"Pick at least one Glyph." }`; an unknown Glyph name is dropped; a Glyph twice counts
     once.
3. `engine.test.mjs`, **"AE6: a prepared form takes its table TH, plus the Glyphs"**: `{ damage:"full" }`, two Glyphs,
   form `"enchantment"` → TH = `enchantmentTimeTable` Standard's Enchantment TH + 1; form `"alchemy"` → Alchemy's + 1;
   TN the tier's. The first part names "Standard Talisman" from `prepared.made`.
4. `engine.test.mjs`, **"AE6: the Origin is never in the suggestion, and WILL reads the cast's TH"**: a Book Arcanist,
   `{ damage:"full" }`, two Glyphs → `th: 3` (no +1); `will.th` 4 ("Book +1" by `spellNumbers`). A Blood Arcanist → `th:
   3`, `will.th` 2. At WILL 3, Book is `over: true` and Blood isn't. For an Artifact, `will.th` is still the
   Evocation TH (AEQ77). The result has no refusal: `ok` stays true past WILL.
5. `smoke-sheet-play-hits.test.mjs`, **"AE6: Something else suggests TN and TH, live until typed over"**: TOL popover →
   Cast a spell → Something else → Suggest TN and TH → Glyphs Fire and Air, Damage SP → TN reads 8 and TH 3, and the
   suggestion line "Suggested: Standard · TN 8 · TH 3 (Standard 2, 2 Glyphs +1)" → Form "A Talisman" (Enchantment 2) →
   TH reads the table's 4 + 1 → type TH 6 → a pick no longer moves TH → Use the suggestion → TH back. With a Book
   Origin, the numbers line reads "TH 4: yours 3, Book +1". The `playerNote` renders; no `flagNote` text and no "FN".
6. `smoke-sheet-play-hits.test.mjs`, **"AE6: Use these writes an Improvised row's TN and TH in one commit"**: `+
   Improvise a spell` → Edit → Suggest TN and TH → one Glyph, Damage SP → Use these → the row's TN "8" and TH "2", the
   audit line, the count reads "0 of 20" → Undo → both cells blank again.
7. `smoke-sheet-play-hits.test.mjs`, **"AE6: who sees the builder"**: a book row's Cast and an own row's Cast have no
   Suggest; a Known own row's Edit has none; the panel opens with the builder closed and AE3's Something else fields as
   they were. `smoke-table-sheet.test.mjs`, **"AE6: the seat sheet never draws the builder"**.
8. `smoke-sheet-play-hits.test.mjs`, **"AE6: past WILL is a note, never a block"**: WILL 2 (set by adjustment), Superior
   picks → the note once in `#modal`, not in the foot; no control disabled and no confirm; Apply works after Hits and
   Duds, and on a row, Use these writes TN and TH.

## 11. Tests beyond the examples

- **The fit** (`engine.test.mjs`, **"AE6: the shipped table puts the Known spells where §3a says"**): run
  `tests/ae6-potency-fit.mjs` against the data, and assert its list of off-tier spells equals the list it printed when
  the table was approved (kept in the test). A data edit that moves the fit fails here and shows what moved.
- **Totality**: `improvisedSuggestion` on `{}`, `null`, a Vampire, a draft, an Arcanist with no disciplines and a
  hostile file, with picks and forms from junk. None throws.
- **A malformed table** (via `withData`): an axis with no options, an option with steps −1, "1" or 1.5, an unknown
  `combine`, no `glyphTH` → that axis or option is skipped, or `glyphTH` reads 0. Nothing throws.
- **Nothing else moves**: AE2's, AE4's, AE5's and AE8's fixtures pass unchanged. No new snapshot is needed, since
  `spellNumbers` isn't touched. If one moves, stop.
- **Ids in code**: the AE8 guard's list gains the potency ids that appear nowhere in `src/` today: `"protection"`,
  `"lingers"`, `"like"`, `"several"`, `"area"`, `"half"`, `"double"`, `"absorb-more"`. The others (`"damage"`,
  `"none"`, `"full"`, `"reach"`, `"wide"`, `"condition"`, `"absorb"`) already appear in unrelated code (counted at
  `6267c2e`), so the guard can't list them, and review checks those by reading the diff.
- **The flag**: `docs.test.mjs` passes with FN open in all three places; the `playerNote` renders in the builder and
  the `flagNote` never does (`voice.test.mjs`, and a smoke assertion).
- **Mutation tests**, each run against the pre-fix line and reported in the PR:
  - "most like" as a floor (make it add: example 2's floor case fails);
  - the cap (remove it: example 1's Focused Lightning fails);
  - the prepared form's table TH (read the live TH: example 3 fails);
  - the Origin kept out of the suggestion (add it: example 4 fails);
  - live until typed (drop the `typed` check: example 5 fails).
  For each, say whether a second path covers the line.

## 12. Steps

1. `git submodule update --init private`, then `npm run test:fast` for the baseline.
2. Write examples 1–4 and show them failing in a scratch worktree of `main`. Build the data block, then
   `improvisedSuggestion`. Write `tests/ae6-potency-fit.mjs` and its test. Bump the game data. Run `test:fast`, and
   commit.
3. Write examples 5–8 and show them failing in the scratch worktree of `main`. Build the panel's builder (live, typed,
   Use the suggestion, the Form recompute), then the row's (Use these, one commit). Run `test:fast` and `test:sheet`
   (and `test:table` for the seat), and commit.
4. Write §11's tests and do the mutation runs. Commit.
5. Bump the app (`npm run bump -- 0.99.0`). Add the CHANGELOG line, run `npm run changelog`. Paste the decision, its
   INDEX line, and FN in its three places. File W(n) and W(n+1). Add §3b's line to the plan's §5. Commit.
6. **Run it in the dev preview** (`shadows-dev-preview`), and say in the PR what each step showed. Seed a locked
   Arcanist (`shadows.active.v1`, or the roster key `shadows.char.v1.<TAG>`; Juno's file from the sample, with
   `archetypeChoices.disciplines` `{ evocation: 2, enchantment: 2 }` and `origin: "book"`):
   - TOL pill → Cast a spell → Something else → Suggest TN and TH → Fire + Air, Damage SP → "TN 8 · TH 3", the numbers
     line "TH 4: yours 3, Book +1", the `playerNote`.
   - Form "A Talisman" → TH follows the table. Type a TH → picks stop moving it → Use the suggestion.
   - Superior picks with WILL lowered by an Adjustment → the note once, and Apply still works.
   - Character → + Improvise a spell → Edit → Suggest → Use these → the row's TN and TH and its count → Undo.
   - A Known own row and a book row: no builder.
   - **At 1280px and 375px**, with the panel's builder open and two Glyphs picked, compare
     `document.documentElement.scrollWidth` with `clientWidth`, and check no element in `#modal` is past the right
     edge. Put the numbers in the PR.
7. **Commit, then run `npm run verify` in one foreground Bash call** (no Monitor), read its exit code and `# fail` line,
   and put both in the PR. Open the PR.

## 13. Stop and ask

- **Stop** if:
  - anything needs an axis, option, Glyph, Domain, tier or form id in code;
  - anything needs `spellNumbers` changed, or a stored field;
  - AE2's, AE4's, AE5's or AE8's fixture moves;
  - a live cast's panel, a book row, or AE3's Something else (builder closed) changes;
  - the Origin's ±1 would be written into a TH;
  - anything would refuse, disable or confirm a cast because of WILL;
  - the fit script's off-tier list differs from §3a's, before any edit of yours to the table (it means the classifier or
    the data differs from the draft's).
- **Not a stop:**
  - the version literals the two bumps move;
  - `docs.test.mjs` asking for the decision's INDEX line or FN's places;
  - the AE2 read-once guard asking for `improvisedSuggestion` and the builder's UI function in its allowlist (tier
    numbers and the suggestion's fields, never a spell's);
  - a smoke test that counts the own row's Edit form's controls, shifting for the Suggest button, where the row's
    fields are unchanged.

## 14. Close-out

- `close-the-session` for **Rule or shape**:
  - **STATE:** the magic row says AE6 is built, and what's next (AE7, waiting on the book; the team's try of the table,
    FN).
  - **Logs:** a log entry in `docs/log/2026.md`, and a row in `docs/log/shipped.md`.
  - **The plan:** its AE6 row marked built, with its PR. §6 gains AEQ73–AEQ84 with their answers. §5's improvised
    paragraph says the table now exists (flagged), and gains §3b's line.
  - **INDEX:** the decision's line, FN's line, the plan line's AE6, W(n) and W(n+1).
- **CHANGELOG** (player voice, for the voice pass):
  - "**Improvise with a suggestion.** Casting Something else, or editing an Improvised spell, can now suggest its TN
    and TH: pick your Glyphs and say what the spell does, and the sheet works out a tier. It's your table's guide, not
    the book's, and your GM has the last word."
- **PR title:** `AE6: The improvised builder (Decision N)`. The body follows the template, with **Where the order
  didn't fit**, every new string as it renders, the preview's results, the 375px numbers and the verify line.
- **Review checklist:**
  - Is `spellNumbers` untouched, and do AE2/AE4/AE5/AE8's fixtures pass unchanged?
  - Does every step, the floor and the cap come from the data, with no axis or option id in code?
  - Does the Lightning Line come out at the book's tiers, and is it pinned in `rules.test.mjs`?
  - Is a prepared form's TH the table's for the tier, plus the Glyphs? Does a Form change recompute it while live?
  - Is the Origin never in what the builder writes, and does the numbers line still show it?
  - Past WILL, is it a note said once and nowhere else, with nothing refused, disabled or confirmed?
  - Does typing over TN or TH stop the live writes, and does Use the suggestion restore them?
  - Is "Use these" one commit with one Undo, and does the count's goal follow?
  - Who sees the builder: never a book row, a Known own row, a Cast on a row, or the seat?
  - Is FN open in all three places, the `playerNote` drawn and the `flagNote` never?
  - Does the fit test pin §3a's list, and does it fail when a step moves?
  - At 375px, does the builder fit with two Glyphs picked? Check it in the preview.
  - Did every `Decision N` and `FN` the build wrote get its number (`git grep -n "Decision N\b\|\bFN\b"` against
    `main`)?

## 15. Handing it over

Use the two prompts in `WORK-ORDERS.md` with this order's path, `docs/plans/magic-glow-up/AE6-improvised-builder.md`.
The traps:

- **The builder writes typed numbers. It never adds the Origin.** `spellNumbers` does, as it does for any improvised
  spell. Writing a Book Arcanist's TH as 4 would count Book twice and set the count's goal to 40 instead of 30.
- **A prepared form's TH is the table's for the tier**, not the Evocation TH. The Form choice reads the typed TH as the
  form's own (Decision 344), so the builder must write the form's.
- **"Most like" is a floor**, never a step added.
- **Steps stop at Superior**, and the cap is said once.
- **WILL never stops a spell** (Ken: a player can always try). Its note reads the cast's Evocation TH, with the
  Origin, whatever form is being made.
- **Live until typed.** A pick after a typed TH must not overwrite it.
- **No id in code.** Axes, options and their order are the data's; the builder reads `steps` and `combine`.
- **`spellNumbers` is untouched.** If a test needs it changed, stop.
- **A note is said once.** The WILL note isn't echoed in the foot (AE8's nit).
- **Run the preview and the 375px check**, and **verify in one foreground call** (no Monitor).
- **Write the decision short.** Trim the prose, never the Touches.
