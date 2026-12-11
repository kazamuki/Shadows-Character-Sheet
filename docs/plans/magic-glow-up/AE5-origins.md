# Work order AE5: the Arcanist's Origins (Book, Blood, Bound)

**Plan:** [magic-glow-up](../magic-glow-up.md), session AE5. The plan's §1 ("a modifier is data, never code"), its AE5
row and features table (from 0411, pulled 2026-11-04), §4 ("Origins on existing Arcanists"), and Ken's AEQ5, AEQ6,
AEQ12, AEQ22–AEQ24.

**Status:** drafted 2026-12-11 by Claude (Opus), as orchestrator (AE4's reviewer). Ken answered AEQ43–AEQ51 on 2026-12-11: **all Default**. **Approved by Ken 2026-12-11**, in the conductor session (AEQ43 "Its own AE5b (Default)" and AEQ44 "Separate choice (Default)" put on their own; AEQ45–AEQ51 as "All Default").
**Branch:** the builder's own, cut from `main`.
**Runs beside:** nothing. AE6 waits on Ken's potency table, and AE5b (Cosmic Intervention, if AEQ43 splits it) waits on
this order.
**Tier:** Rule or shape. A new archetype data block, a saved-file field, a new engine writer and readers, a changed
reader signature (`spellMasteryCost`), and new controls in the wizard, on the Character tab and on Admin.

**Carried over** from AE4 (PR #469), split as the review found them:
- **The order's misses:**
  - **It drew a magic control for characters it can't affect.** The order put the Spellcasting line on every written-in
    gear row, a Cyborg's rope included. Ken ruled on #469
    ([comment](https://github.com/kazamuki/Shadows-Character-Sheet/pull/469#issuecomment-7632101085)): only for a
    caster, or on a row that already carries a modifier. **This order says, for every control it adds, which characters
    see it** (§9's last table), and §10 tests a character who mustn't see each one.
  - **It defined "written-in" in two places.** `gearLine` and `writtenGear` disagreed on a row with `id: ""`. **Here,
    "has an Origin" is answered by one engine reader** (`originChosen`), and every other place asks it.
- **The build's misses:**
  - **Its background verify died silently.** The session sat idle with no node process, and no wake-up came. **Run the
    full `npm run verify` in the foreground and read its exit code** (§12).
  - **It couldn't show the UI examples failing on `main`.** It half-reverted `sheet.js` and the run hung. A clean
    scratch worktree of `main`, with its own `npm ci` and the branch's test files copied in, showed all four failing in
    about 10 s each. **Show examples failing that way**, never by reverting part of your own tree (§12).
- **Still true from AE1–AE4:**
  - `commit()` takes `opts.toast` and `opts.wrap`.
  - A control the seat sheet draws needs a seeded state in which it's drawn (§10, example 10).
  - Fill only the new entry's `Built` line. After the PR-number commit, `git diff main -- docs/SCHEMA.md` touches nothing
    above the new entry except the supersession marks §3 names and the shape comments §14 names.
  - Re-run the full `npm run verify` after every fix, **on committed work**.
  - **The read-once guard** (`engine.test.mjs`, AE2) fails on any new `.tn` or `.th` read of a spell outside its
    allowlist. AE5 adds none: the Origin's change reaches a spell through a `spellMod` grant, and Mastery's price reads
    the TH `grimoire()` already passes it.
  - **Prove "nothing else moves" by a diff** (*How exact to be*), as AE2's and AE4's snapshot fixtures do.

**Pre-flight** on `ce802b1` (`main` after #469). At that commit:
- **Versions:** app **0.95.0** (unreleased, under `[Unreleased] — app 0.95.0`), game data **0.63**, character schema
  **0.38**.
- **Numbers taken:** the last decision is **341**, the last flag **F57**, and the last plan question **AEQ42**.
- **The data has no Origins.** The comment over `spellcraftRules` (`shadows-data.js:6187`) says they are "deliberately
  NOT here: they're the Arcanist subtype question, still blocked on the archetype four-way comparison". Ken settled
  that (AEQ5, 2026-12-10), so the comment is stale.
- **The Arcanist's specialization is its Unique Aberrations**: `specialization.label` "Aberration", `countBy`
  `campaignPowerScaling.aberrations` (1–4 by power level), stored as `archetypeChoices.specialization` (a list of ids).
  Its options' `grants` reach `grantSources()` (`engine.js:314`), so Arcane Fortitude's `derivedMod` counts.
- **"Origin" is already a label.** The Werewolf's specialization is labelled "Origin" (Decision 196). The pack's threats
  have an origin too (Decisions 182, 309). The Arcanist's Origin is a second, separate choice (AEQ5), so the new data
  key and functions say `origin` and never touch `specialization` (§15's traps).
- **Starting spells** (`startingSpells`, `engine.js:5046`): `count = TOL + roll`. Probe: Street, every stat 5, roll 2 →
  `{ base: 1, roll: 2, count: 3 }`. Its text (`spellcraftRules.startingSpells.text`) says "TOL + the power level's
  roll". The wizard's line (`wizard.js:804`) reads "TOL 1 + roll = 3 spells". `validate()` (`engine.js:7260`) errors on
  too many and warns on too few.
- **Mastery's price** (`spellMasteryCost(s, th)`, `engine.js:4720`) takes no character: `spellcraftRules.mastery.ipPerTH`
  (30) × the form's printed TH. Its only caller is `grimoire()` (`engine.js:4837`), and `ipCost(ch, "spell", id)`
  (`engine.js:3761`) reads the line's `masteryCost`. Probe: Firebolt (TH 2) → **60**. The Master button's title is
  `grimoire().masteryText`, the data's `mastery.text`: "Mastering a Known spell costs 30 IP × its TH…". The data's
  `progression.mastered` says "Costs 30 IP x TH of the spell."
- **A stage filter already works** (AE2): `spellNumbers`' `match` checks `stage` against `improvised`, `known` or
  `mastered`. An own Grimoire row reads its typed TN and TH and its `stage` (AEQ24). Probe: an own Improvised row typed
  TN 8, TH 2 → `{ tn: 8, th: 2, stage: "improvised", sources: [] }`.
- **The cast panel's Something else passes `stage: "improvised"`** (`castParts`, `sheet.js:4358`). So an Origin's
  Improvised modifier reaches every Something else cast (AEQ48).
- **An own row's card has no numbers line.** `grimoire()`'s own lines (`engine.js:4819`) carry `index, custom, row,
  match, stage, formalizing` and no `numbers`, and `spellNumbersHtml` is drawn only for book rows (`sheet.js:3065`).
  Once Book's +1 exists, an own Improvised row's card would say TH 2 while its Cast panel says TH 3. That's a twin
  (§5, AEQ47).
- **`spellNumbersLines` says "book" for the printed number** (`sheet.js:2919`). An own row's printed number is the
  player's, not the book's (AEQ47).
- **The archetype line** joins `specializationLabel(ch)` (the Aberrations' names) in four places: the sheet's header
  line (`sheet.js:568`), the Character tab's archetype card (`sheet.js:783`), print (`sheet.js:3678`) and the wizard's
  summary (`wizard.js:868`).
- **Admin sets a single specialization** (`adminArchChoicesHtml`, `sheet.js:2475`), but not the Arcanist's, whose
  `specializationNeed` is above 1 at most power levels.

---

## 1. Goal and Done when

A player making an Arcanist chooses how magic found them: **Book**, **Blood** or **Bound**. A player with a locked
Arcanist chooses once, on the Character tab. What the Origin changes, the sheet computes:
- the starting-spell count;
- an Improvised spell's TH;
- Mastery's price.

What it says but doesn't compute, it shows in the book's words. Deighton's next Origins are a data edit.

Done when:
- **The data holds the three Origins** under the Arcanist's `origin` block (§8), each with its 0411 text, and Bound's
  Cosmic Intervention table.
- **The wizard's Archetype step offers the Origin** above the Aberrations, one choice, and the lock waits on it.
- **A locked Arcanist with no Origin is asked once** on the Character tab. After that, only Admin changes it.
- **Starting spells** count TOL + roll + the Origin's (+3 Book, −2 Blood, 0 Bound), never below 0. The wizard's line says
  so.
- **Book's +1 and Blood's −1 reach an Improvised spell's TH** through `spellNumbers`, as a `spellMod` with
  `stage: ["improvised"]`: the own row's card, its Cast panel and Something else. The floor holds Blood at TH 1.
- **Mastery costs the Origin's IP × TH** (25 Book, 35 Blood, 30 Bound). With no Origin it costs the data's 30. Every
  place that names the price says the character's.
- **The archetype line names the Origin** before the Aberrations ("Book · Arcane Fortitude").
- **A saved file keeps it:** `archetypeChoices.origin`, schema bump.
- **Nothing else moves:** a character with no Origin computes exactly what it did (§11's diff).

## 2. Tier, versions, numbers

- **Tier:** Rule or shape.
- **App** 0.95.0 → **0.96.0**: a minor, a capability. 0.95.0 is unreleased, so take the next minor over whatever
  `[Unreleased]` says when you build (`npm run bump`).
- **Character schema** 0.38 → **0.39**: `archetypeChoices.origin`. Its `migrate()` step goes in the same commit. If
  another branch has taken 0.39 by the time this merges, take the next one.
- **Game data** 0.63 → **0.64** (Decision 68): content added, a choice a character can make, and Mastery's price and the
  starting count can change.
- **Decision N**: the next free number on `origin/main` when built (341 at the pre-flight). **No flag** unless AEQ43
  keeps Cosmic Intervention in this order (then AEQ7's Save Cascade is flagged here: the next free F-number, F57 the last).

## 3. Decisions

Paste into `SCHEMA.md` §4 with N filled. Add its INDEX §3 line under *Archetypes & specialization*, after the last line there.
**Keep the Touches line whole.**

```
N. **An archetype may offer an Origin, one choice beside its specialization; the Arcanist's Book, Blood and Bound change its starting spells, its Improvised spells' TH and Mastery's price.**
     *2026-12-1? · Ken + Claude · Touches: archetype origin, archetypeChoices.origin, originOptions, originChosen, setOrigin, grantSources, spellMod stage, spellNumbers, spellMasteryCost, masteryCost, ipCost spell, startingSpells, startingSpells.text, mastery.text, progression.mastered, validate, specializationLabel, the archetype line, the wizard's Archetype step, the Character tab's Origin card, Admin's Origin, the own spell's numbers line, Something else, Cosmic Intervention table, character schema 0.39, game data 0.64, AEQ5, AEQ6, AEQ12, AEQ22–AEQ24, AEQ43–AEQ51, AE5*
     - **Decided:** An archetype's data may hold an `origin` block (`label`, `required`, `intro`, `options`). The choice is stored as `archetypeChoices.origin`, one id. A chosen Origin's `grants` join `grantSources`, so Book's TH +1 and Blood's TH −1 are `spellMod`s on the Improvised stage. Its `startingSpells` adds to the count (never below 0), and its `masteryIpPerTH` sets Mastery's price. The wizard asks for it, the lock waits on it, a locked character without one is asked once, and Admin changes it.
     - **Why:** AEQ5: how you came to magic is its own choice, beside what it did to you. Data, so the next Origins need no code.
     - **Rejected:**
       - The Origin as the Arcanist's specialization, with the Aberrations moved to a new choice: every saved Arcanist's specialization would move.
       - Recomputing a locked character's starting spells: AEQ6, they don't change after the fact.
       - Mastering own spells here (AEQ50): an own row has no stable id for the IP journal.
     - **Replaces:** Decision 108 in part: Mastery's 30 IP × TH is the data's default, and an Origin can set its own. It extends 79 (one specialization model; the Origin sits beside it), 111 (the starting count) and 339 (a stage `spellMod`'s first source).
     - **Revisit if:** Deighton writes an Origin that changes something no key here carries, or an archetype other than the Arcanist gets an Origin.
     - **Built:** app 0.96.0, game data 0.64, character schema 0.39, PR #…, log 2026-12-…
```

**Mark 108 superseded in part**, in SCHEMA and INDEX (`CLAUDE.md`, *Decisions*).

**Search done** (`CLAUDE.md`, *Decisions*): Touches lines and text, searched for `origin`, Origin, Book, Blood, Bound,
`specialization`, `startingSpells`, Mastery, `ipPerTH`, `stage`, Improvised, `specializationLabel`, Cosmic and AEQ5:
- **79:** one specialization model. The Origin is a separate choice beside it, so 79 is unchanged and extended.
- **108:** Mastery, 30 IP × TH. **Superseded in part.**
- **111:** starting spells, TOL + roll. Extended: plus the Origin's.
- **196, 199, 215, 240, 264:** the Werewolf's Origins, which are its specialization. Untouched. The word is shared, the
  key isn't.
- **182, 184, 309:** a pack's origins. Untouched.
- **338:** an own spell's Improvised stage, and formalizing's goal from its own TH (AEQ12). Unchanged: the goal reads the
  typed TH, not the Origin's.
- **339:** `spellMod`'s `stage` filter. Its first source.
- **340:** Something else passes `stage: "improvised"`. Unchanged, and the Origin now reaches it (AEQ48).
- **135:** no archetype id in code. The Origin is read from whatever archetype's data carries the block.

## 4. Questions for Ken

Ken, 2026-12-11: **all Default.**

| # | Question | Default |
|---|---|---|
| AEQ43 | Cosmic Intervention: in this order, or its own? | **Its own session, AE5b.** AE5 puts the table in the data and shows it on Bound's card as the book's words. AE5b adds the TOL spend: a voluntary Rupture from Trackers and the cast panel, Aid's +3 Hits joining a cast (AEQ22), and past zero opening the Cascade, with AEQ7's flag for Save. **Why:** AE5 alone touches the wizard, the Character tab, Admin, the Grimoire, Mastery and the save file. Cosmic Intervention touches the cast panel, Trackers and the Cascade, a different set of files and twins. One order would be AE3's size again, and AE3's review found three should-fixes. **Alternative:** all in AE5 |
| AEQ44 | The shape: a separate choice, or the Origin as the specialization? | **A separate `origin` block**, stored as `archetypeChoices.origin`, one id. No saved Arcanist moves, and the Aberrations keep the machinery they have. **Alternative:** make the Origin the Arcanist's specialization (as the Werewolf's is) and move the Aberrations to a new choice. Every saved Arcanist's `specialization` would move to a new field in `migrate()` |
| AEQ45 | Where does the wizard ask, and does the lock wait? | **On the Archetype step, above the Aberrations**, as 0411 orders them ("choose your Origin and your Unique Aberrations"). **The lock waits on it**, as on the specialization (a to-do, "Choose an Origin."). **Alternative:** optional at creation |
| AEQ46 | Where is a locked Arcanist with no Origin asked (AEQ6)? | **On the Character tab, at the top of the Archetype section**: "How did magic find you?", the three Origins as buttons with their mottos, one commit each, with Undo. Once chosen, the card shows the Origin and the picker goes. After that **only Admin changes it**. It isn't a modal and doesn't nag. **Alternative:** a one-time modal on opening the sheet |
| AEQ47 | An own spell's numbers line | **An own row gets the book rows' line in its open card** when a source moved it, saying **"yours"** for the typed number: "TH 3: yours 2, Book +1". Without it the card would say TH 2 and its Cast TH 3. **Alternative:** "typed 2" |
| AEQ48 | Does the Origin's Improvised ±1 reach Something else? | **Yes.** AE3 already casts Something else as Improvised, so a Book Arcanist's typed TH 2 reads TH 3, with the source line saying so. **Alternative:** a tick on Something else, "Improvised", on by default |
| AEQ49 | Changing the Origin at creation after picking spells | **Nothing is removed.** The count moves, and too many is the existing error ("Too many starting spells (8/6)."), which blocks the lock until one is removed. **Alternative:** drop the last picks to fit |
| AEQ50 | Mastering own Known spells (AEQ18, AEQ23, asked again) | **Not in AE5.** An own row has no id, and the IP journal keys Mastery by `spellId`. A Mastery that has to survive reordering and removal needs an id minted on own rows, a shape of its own. It goes to the wishlist as a `W`, tagged for after AE6, whose builder gives own spells structured numbers. **Alternative:** build it here, minting `id`s on own rows in the same schema bump |
| AEQ51 | The archetype line with an Origin | **The Origin comes first**: "Arcanist · Book · Arcane Fortitude, Unshakable Mind", in the header, the card, print and the wizard's summary. **Alternative:** the Origin on its own line on the card only |

## 5. The assumption sweep

Each row was found by grepping its readers at `ce802b1`.

| What | Today (where) | After |
|---|---|---|
| The Arcanist's data | `specialization` (the Aberrations) and `campaignPowerScaling`; no Origins (`shadows-data.js:2427`) | Plus an `origin` block with three options (§8) |
| The stale data comment | "Origins (Book/Blood/Bound) are deliberately NOT here…" (`shadows-data.js:6187`) | Says where they are and which decision |
| `archetypeChoices` | `specialization`, `rolls`, `writeIn`, … No `origin` | Plus `origin`: an id, or absent. `newCharacter()` doesn't add it (absent is none) |
| `migrate()` | No step for it | 0.39: keep `origin` when it's a non-empty string, delete it otherwise. An id the data no longer holds is kept and read as missing, as a specialization's is (`specializationChosen`, `engine.js:7010`) |
| `grantSources(ch, wide)` | Advantages, Disadvantages, Majors, the specialization's options, powers; wide adds baseline traits, starter powers and Aberrations (`engine.js:300`) | Plus the chosen Origin, in **both** lists (rank 1), as the specialization's options are. **Its readers:** `traitGrants` (by `type`: an Origin carrying only `spellMod` gives it nothing; tested), `spellNumbers` (the point), and `naturalArmor`'s scan (`engine.js:331`'s comment names the five sources: check it reads `grantSources`, and update the comment) |
| `spellNumbers` | Matches `stage` (`engine.js:4681`) | Unchanged code. An own Improvised row, Something else and an AE6 row get the Origin's ±1. **Book and Known spells never match**, since the grant is `stage: ["improvised"]` |
| Formalizing's goal | 10 × the own row's typed TH (AEQ12, `formalizing`) | **Unchanged**: the typed TH, not the Origin's |
| `spellMasteryCost(s, th)` | 30 × TH, no character (`engine.js:4720`) | `spellMasteryCost(ch, s, th)`: the chosen Origin's `masteryIpPerTH` when it's a whole number ≥ 1, else the data's `ipPerTH`. **Its one caller:** `grimoire()` (`engine.js:4837`). **Its readers:** `ipCost(ch, "spell")` (`engine.js:3761`) and the Master button (`sheet.js:3075`) both read the line's `masteryCost`, so they follow |
| Mastery's words | `mastery.text` and `progression.mastered` say "30 IP" (`shadows-data.js:6257`, `:6264`). The Master button's title reads `masteryText` | `mastery.text` takes `{n}`, filled by `grimoire()` with the character's price: "Mastering a Known spell costs 25 IP × its TH…". `progression.mastered` (reference text on the Magic reference) says "30 IP × TH, or as your Origin says" |
| `startingSpells(ch)` | `count = base + roll` (`engine.js:5046`) | `count = max(0, base + roll + origin)`, and it returns `origin: { name, adds }` (or null). **Its readers:** the wizard (`wizard.js:798`), the spell picker's status (`sheet.js:2961`), `canAddStartingSpell`, `validate()` (`engine.js:7260`) |
| Starting spells' words | `startingSpells.text`: "TOL + the power level's roll"; the wizard: "TOL 1 + roll = 3 spells" | The text adds "plus or minus your Origin's". The wizard's line: "TOL 1 + roll 2 + Book 3 = 6 spells" |
| `validate()` | A to-do for an unchosen specialization (`engine.js:7131`) | Plus a to-do, at creation only, when the archetype's `origin.required` and none is chosen: "Choose an Origin." (the block's `label`). An orphan id is an error, as a specialization's is |
| `specializationLabel(ch)` | The Aberrations' names, joined (`engine.js:7016`) | **Unchanged.** A new `archetypeLine(ch)` joins the Origin's name and the specialization's. **Its four readers** switch to it: `sheet.js:568`, `:783`, `:3678`, `wizard.js:868` (AEQ51) |
| The wizard's Archetype step | The specialization block (`wizard.js:369`) | The Origin block above it, when the archetype's data has one (§9) |
| The Character tab's archetype card | The specialization's chosen options (`sheet.js:843`) | The Origin's card above them: name, motto, what it changes, its features in the book's words, Bound's table. With none, AEQ46's picker |
| Admin | `adminArchChoicesHtml` sets a single specialization (`sheet.js:2475`) | Plus an Origin select for any archetype with the block, one commit "Admin: Origin → Book" |
| An own spell's card | No numbers line (`sheet.js:3065` draws it for book rows) | `grimoire()`'s own lines gain `numbers` (`spellNumbers(ch, { index })`), and the card draws the line when a source moved it, with "yours" for the typed number (AEQ47). **The read-once guard**: `grimoire()` already calls `spellNumbers` and reads no `.tn` or `.th` of a spell for own rows |
| The cast panel | Reads `spellNumbers` (`castParts`) | Unchanged code. **Twins:** an own row's open card, its Cast, and Something else move together |
| The seat sheet | Draws the Character tab, inert (`gm.js` `inertSheet`) | Draws the Origin card. **Never draws AEQ46's picker**: a seat isn't the player's to choose for (example 10) |
| The GM's Threats, packs | Their `origin` is a threat's (Decisions 182, 309) | Untouched. No function or key AE5 adds may be named so that a grep for the pack's `origin` finds it: say `archetypeOrigin` in prose if it helps, but the data key is the archetype's `origin` |
| The Werewolf | Its specialization is labelled "Origin" (Decision 196) | Untouched. Its data has no `origin` block, so nothing new draws for it (tested) |
| `engine.test.mjs`'s data-key guard (Decision 135) | Every data key is read | Every key under `origin` is read: `label`, `required`, `intro`, `options[].id/name/epithet/motto/description/startingSpells/masteryIpPerTH/grants/features/interventions` |
| `engine.test.mjs`'s archetype-id guard | No archetype id in code | No `"arcanist"`, `"book"`, `"blood"` or `"bound"` in `src/engine` or `src/ui` |
| The hostile file | `hostileCharacter` (`hostile.test.mjs:36`) | Gains `archetypeChoices.origin: P("arch.origin")` |
| `samples/dead-air.shadows-table.json` | Characters at schema 0.38 | Regenerated by `node tools/sample-table.mjs` after the bump. Its Arcanist gets no Origin unless the generator is changed. **Don't** change it here |
| `tests/ae4-snapshot.fixture.json`, `tests/ae2-numbers.fixture.json` | Pin spell numbers and gear lines for characters with no Origin | Unchanged: a character with no Origin moves nothing. If either fails, that's a stop (§13) |

**The thresholds an Origin can push a spell across.** AE3's lesson: name each one, and test each one.
- **TH to the floor:** Blood's −1 on an own Improvised TH 1 spell: held at 1, "held at 1" on its line (example 3).
- **TH past the pool:** Book's +1 can push an Improvised TH 3 spell, with Evocation 3, Beyond your pool (example 3).
- **Mastery's price across Origins:** Firebolt (TH 2) is 50, 70 or 60 IP (example 4). An Origin chosen with too little
  IP left disables Master (the existing `ip < cost` check).
- **The starting count across zero:** Blood on a TOL 1 + roll 0 Street Arcanist: max(0, 1 + 0 − 2) = 0 (example 5).
- **Not crossed:** formalizing's goal (AEQ12), the creation cap on a starting spell's TH, the spell picker (AEQ21).

**What text points at this?** I grepped `src/` and the data for "30 IP", "ipPerTH", "TOL +", "starting spell", "Origin",
"Book", "Blood", "Bound" and "subtype". The hits:
- `mastery.text`, `progression.mastered`: "30 IP". Rewritten (§8).
- `startingSpells.text`: "TOL + the power level's roll". Rewritten (§8).
- The wizard's "TOL N + roll = N spells" line. Rewritten (§9).
- The data comment over `spellcraftRules` (`:6187`). Rewritten.
- `engine.js:331`'s comment naming `grantSources`' five sources. Rewritten: six.
- The Werewolf's specialization label "Origin" and its options. Untouched.

## 6. Read first

- **`CLAUDE.md`:** constraints 6, 7, 8 and 10. *Versions*: the character schema and Decision 68. *Change tiers*.
- **`SCHEMA.md` §4:** Decisions **79**, **108**, **111**, **135**, **196**, **338**, **339** and **340**, and §2's
  `archetypeChoices` comment.
- **`private/crb/0411_Arcanist.md`:** *Archetype Specialization (Origin & Aberrations)*, Book, Blood and Bound, word for
  word.
- **`engine.js`:** `grantSources`, `traitGrants`, `specializationNeed` / `specializationIds` / `specializationChosen` /
  `specializationLabel`, `spellNumbers` (`match`), `spellMasteryCost`, `grimoire`, `ipCost` (its `spell` branch),
  `startingSpells`, `canAddStartingSpell`, `validate()`'s specialization and starting-spell checks, and `migrate()`'s
  newest step (0.38, AE4) as the model.
- **`wizard.js`:** the Archetype step's specialization block (`:369`) and the starting spells (`:798`).
- **`sheet.js`:** the archetype card (`:783`–`:900`), `adminArchChoicesHtml` and its binder (`:5441`), the Grimoire's
  cards (`:3040`–`:3080`), `spellNumbersLines`, `castParts`.
- **`gm.js`:** `inertSheet`.
- **Tests to model:** `smoke-wizard-*.test.mjs`'s specialization tests (grep `data-spec`), AE1's own-row tests in
  `smoke-sheet-*`, AE2's numbers-line tests (`smoke-sheet-skills-grid.test.mjs:1058`), AE4's seat test.

## 7. Out of scope

- **Cosmic Intervention's TOL spend** (AEQ43's default): the table is data and text here, and its spend is AE5b.
- **Ritual work** (Book's free hour of Enchantment, Blood's +1 Talisman charge): text on the card here, read by AE8.
- **Between the Lines** and **Feel the Flow**: text. Neither is a number the sheet computes.
- **Mastering own spells** (AEQ50's default).
- **Recomputing a locked character's starting spells** (AEQ6).
- **The improvised builder** (AE6), and the book's revision (AE7).
- **Origins for any other archetype**, and Major Milestones gated by Origin.

## 8. The shapes

**Data**, on the Arcanist (`shadows-data.js`), beside `specialization`:

```js
"origin": {
  "label": "Origin", "required": true,
  "intro": "<0411's first paragraph under Archetype Specialization, word for word>",
  "options": [
    { "id": "book", "name": "Book", "epithet": "Arcane Education", "motto": "Magic is Knowledge",
      "description": "<0411's prose, word for word>",
      "startingSpells": 3, "masteryIpPerTH": 25,
      "grants": [ { "type": "spellMod", "to": "th", "amount": 1, "stage": ["improvised"] } ],
      "features": [ { "name": "Ritual work", "text": "Enchantment rituals gain 1 free hour of extended time." },
                    { "name": "Between the Lines", "text": "<0411>" } ] },
    { "id": "blood", "name": "Blood", "epithet": "Natural Talent", "motto": "Magic is Instinct", …,
      "startingSpells": -2, "masteryIpPerTH": 35,
      "grants": [ { "type": "spellMod", "to": "th", "amount": -1, "stage": ["improvised"] } ],
      "features": [ { "name": "Ritual work", "text": "+1 charge on Once-Living and Inorganic Durable Talismans." },
                    { "name": "Feel the Flow", "text": "<0411>" } ] },
    { "id": "bound", "name": "Bound", "epithet": "Cosmic Intervention", "motto": "Magic is Debt", …,
      "startingSpells": 0, "masteryIpPerTH": 30, "grants": [],
      "features": [ { "name": "Cosmic Intervention", "text": "Spend TOL to ask your patron to intervene. This is a voluntary Rupture. …past zero triggers a Cascade." } ],
      "interventions": [ { "id": "nudge", "name": "Nudge", "tolCost": 2, "effect": "<0411>" }, … "save" … ] }
  ]
}
```

- **Transcribe 0411 by script or by careful copy, and pin it:** a test reads `private/crb/0411_Arcanist.md` and checks
  each Origin's starting spells, Mastery's IP and the five interventions' costs against the data (*How exact to be*).
  The book's dashes become `--` and `-`, as the data's other text does.
- The numbers the sheet computes are keys. The features the book prints as words are `features[].text`, which the card
  shows. `interventions` is read by the Bound card now, and by AE5b's spend later.
- **`spellcraftRules.mastery.text`:** "Mastering a Known spell costs {n} IP × its TH, and takes 1 off its TH for good. A
  Mastered TH 1 spell needs no roll at all." **`progression.mastered`:** "Costs 30 IP × TH of the spell, or what your
  Origin says." **`startingSpells.text`:** "A new Arcanist starts with TOL + the power level's roll of Known spells from
  the book, plus or minus their Origin's. …" (for the voice pass).

**Character** (schema 0.39): `archetypeChoices.origin`: an option's id, or absent.
- **`migrate()` 0.39:** keep `origin` when it's a non-empty string, delete it otherwise. Nothing else changes. A round
  trip is idempotent. An id the archetype's data doesn't hold is **kept** (constraint 6: the data may rename) and read
  as missing.

**Engine** (total: bad input gives `null`, `[]` or `{ ok:false, why }`, never a throw):
- **`Engine.originOptions(ch)`**: the archetype's `origin` block's options (`[{ id, name, epithet, motto, … }]`), or
  `null` when the archetype has no block.
- **`Engine.originChosen(ch)`**: the chosen option, `{ id, name: id, missing: true }` for an orphan, or `null`. **The
  one reader** every other place asks (carried over from AE4's `writtenGear`).
- **`Engine.setOrigin(ch, id)`**: `id` an option's id, or `null` to clear. Refuses (writing nothing):
  - an archetype with no `origin` block: "This archetype has no Origin.";
  - an id not in the options: "Pick from the list.".
  - It returns `{ ok:true, origin: id | null, name }`. It doesn't check the lock: the UI decides who may call it (§9).
- **`Engine.archetypeLine(ch)`**: the Origin's name and `specializationLabel`, joined with " · ", or `""`.
- **`grantSources`**: the chosen Origin (not an orphan) joins both lists, rank 1.
- **`spellMasteryCost(ch, s, th)`**: as §5's row.
- **`startingSpells(ch)`**: as §5's row, with `origin: { name, adds } | null`.
- **`grimoire(ch)`**: an own line gains `numbers`. `masteryText` is filled with the character's price.
- Export `originOptions`, `originChosen`, `setOrigin`, `archetypeLine` beside the specialization readers. Add
  `originOptions`, `originChosen` and `archetypeLine` to `engine.test.mjs`'s list of readers (the totality list at
  `:751`).

## 9. The UI

**The wizard, Archetype step** (an archetype whose data has `origin`):
- An **Origin** section above the Aberrations, with the block's `intro`. Each option is a pick card, as a specialization
  option's is: its name and epithet, its motto, its description folded as a specialization's is, then **what it
  changes** in one line ("Starting spells +3 · Improvised spells TH +1 · Mastery 25 IP × TH"), then its features. Bound's
  card shows the five interventions as a small table (cost, name, effect).
- One choice. Choosing another replaces it. Choosing the chosen one again clears it.
- The vitals rail's to-do list shows "Choose an Origin." until one is chosen.

**The wizard, starting spells:** "TOL 1 + roll 2 + Book 3 = **6** spells". With no Origin the line is unchanged.

**The Character tab, the archetype card:**
- **With an Origin:** an **Origin** block above the Aberrations: name, epithet and motto, the "what it changes" line, the
  features, and Bound's table.
- **A locked character with none** (AEQ46): "How did magic find you?" and the three Origins as buttons, each with its
  name and motto. Pressing one is one commit, and the block becomes the chosen Origin's.

**Admin:** an **Origin** select beside the specialization's, "— none —" first.

**The Grimoire, an own row's open card:** the numbers line when a source moved a number: "TH 3: yours 2, Book +1"
(AEQ47). A book row's line is unchanged ("book").

**Where things land**

| Press | What's written | Audit line (`commit` kind) | Focus after |
|---|---|---|---|
| Wizard: an Origin | `archetypeChoices.origin` | the wizard's own (no audit before lock) | Stays on the card's button |
| Wizard: the chosen Origin again | `origin` deleted | — | Stays |
| Character: an Origin (locked, none) | `archetypeChoices.origin` | `"archetype"`, "Origin: Book" | The new Origin block's heading (the buttons are gone) |
| Admin: Origin select | `origin` set or deleted | `"admin"`, "Admin: Origin → Book" / "Admin: Origin cleared" | Stays on the select |
| Undo of the Character pick | Back to none: the picker returns | — | The toast's own |
| A refusal (an orphan id) | Nothing | None; `notice(why)` | Stays |

**Who sees each control** (AE4's carry-over: every control against the characters it can affect)

| Control | Drawn for | Never for |
|---|---|---|
| The wizard's Origin section | An archetype whose data has an `origin` block | Every other archetype, the Werewolf (whose "Origin" is its specialization) and Custom included |
| The Character tab's Origin block | The same, once chosen | The same |
| "How did magic find you?" | A **locked** character of such an archetype with no Origin, on their own sheet | The seat sheet, a draft (the wizard asks), any other archetype |
| Admin's Origin select | A character of such an archetype | Any other |
| An own row's numbers line | An own row whose numbers a source moved | An own row nothing moved (no line, as today) |

**The seat sheet:** the Origin block, read-only. No picker.

**Copy for the voice pass.** Paste each into the PR as it renders:
- "Origin", "How did magic find you?", "Choose an Origin.", "This archetype has no Origin.", "Pick from the list.";
- the "what it changes" lines for all three;
- "TOL 1 + roll 2 + Book 3 = 6 spells", "TH 3: yours 2, Book +1";
- the rewritten `mastery.text`, `progression.mastered` and `startingSpells.text`;
- the audit lines.

## 10. Worked examples, as named tests

Write these first and show each failing on `main`, or say why it already passes. **Show them failing in a scratch
worktree of `main`** with its own `npm ci` and the branch's test files copied in (*Carried over*). Build characters as
AE1's and AE2's fixtures do. Read the Origins' numbers from the data, never by hand.

1. `engine.test.mjs`, **"AE5: the data holds 0411's three Origins, and their numbers match the book"**: reads
   `private/crb/0411_Arcanist.md`. Each Origin's starting spells (+3, −2, 0), Mastery IP (25, 35, 30) and Bound's five
   interventions' TOL costs (2, 4, 6, 8, 10) equal the book's.
2. `engine.test.mjs`, **"AE5: setOrigin stores one Origin and refuses the rest"**:
   - Book → `archetypeChoices.origin === "book"`;
   - `null` clears it;
   - `"nope"`, `7` and `{}` are refused, writing nothing (a JSON compare);
   - a Vampire is refused: "This archetype has no Origin.";
   - `originChosen` on an orphan gives `{ missing: true }`, and its grants don't count.
3. `engine.test.mjs`, **"AE5: Book and Blood move an Improvised spell's TH, and nothing else's"**:
   - own Improvised TH 2: Book → TH 3 with the source `{ kind:"spellMod", on:"th", amount:1, from:"Book" }`; Blood → 1;
     Bound → 2;
   - own Improvised TH 1 with Blood: TH 1, with a `floors` entry;
   - own Improvised TH 3 with Book and Evocation 3: Beyond your pool;
   - Firebolt (a book spell), and an own **Known** row, unmoved by either;
   - Something else (`{ tn: 8, th: 2, stage: "improvised" }`) with Book: TH 3;
   - formalizing's goal for the Book row: still 10 × 2 = 20 (AEQ12).
4. `engine.test.mjs`, **"AE5: Mastery costs the Origin's IP × TH"**: Firebolt (TH 2) is 50 with Book, 70 with Blood, 60
   with Bound and 60 with none; `ipCost(ch, "spell", "firebolt").cost` agrees. `grimoire(ch).masteryText` says "25 IP"
   for Book.
5. `engine.test.mjs`, **"AE5: the starting count adds the Origin's, never below 0"**: the pre-flight's Street Arcanist
   (TOL 1, roll 2): 6 with Book, 1 with Blood, 3 with Bound. Roll 0 with Blood: 0. Four spells chosen, then Book → Blood:
   `validate()` errors "Too many starting spells (4/1)." and no spell is removed (AEQ49).
6. `engine.test.mjs`, **"AE5: migrate keeps an Origin and drops junk"**: from a 0.38 file, `"book"` survives; `""`, `7`,
   `{}`, `["book"]` and `null` go; `"retired-origin"` stays and reads as missing; idempotent.
7. `smoke-wizard-*.test.mjs` (the file with the specialization tests), **"AE5: the Archetype step asks for an Origin above
   the Aberrations, and the lock waits on it"**:
   - the Origin section comes before the Aberrations' in the DOM;
   - "Choose an Origin." is on the to-do list until Book is picked;
   - Book shows "Starting spells +3 · Improvised spells TH +1 · Mastery 25 IP × TH";
   - on the starting-spells step the line reads "TOL 1 + roll 2 + Book 3 = 6 spells";
   - a Vampire's Archetype step has no Origin section.
8. `smoke-sheet-*.test.mjs` (where the archetype card's tests live), **"AE5: a locked Arcanist with no Origin is asked
   once, and Undo asks again"**:
   - "How did magic find you?" with three buttons;
   - press Blood: the audit says "Origin: Blood", the block shows Blood's features, the buttons are gone, focus is on the
     block's heading;
   - Undo: the buttons are back;
   - the header's archetype line reads "Arcanist · Blood · …" (AEQ51);
   - a locked Vampire has no such block.
9. `smoke-sheet-*.test.mjs`, **"AE5: an own Improvised spell's card and its Cast agree on a Book TH"**: an own Improvised
   row typed TN 8, TH 2, with Book: its open card reads "TH 3: yours 2, Book +1", and its Cast reads "TN 8 · need 3".
   Something else typed TH 2 reads "need 3" too.
10. `smoke-table-sheet.test.mjs`, **"AE5: the seat sheet shows an Origin and never asks for one"**: the seat's Arcanist
    with Book shows the Origin block; another with none shows **no** "How did magic find you?".
11. `smoke-sheet-*.test.mjs`, **"AE5: Admin sets and clears an Origin"**: the select sets Bound ("Admin: Origin →
    Bound"), then — none — ("Admin: Origin cleared").

## 11. Tests beyond the examples

- **Totality:** `originOptions`, `originChosen`, `setOrigin`, `archetypeLine`, `startingSpells`, `spellMasteryCost` on
  `{}`, `null`, a character with no archetype, `archetypeChoices` not an object, `origin` of every junk type, and an
  archetype's `origin` block with junk options (with `withData`). Each returns `null`, `[]`, `""` or `{ ok:false }`, and
  never throws.
- **Hostile:** `hostileCharacter` gains `archetypeChoices.origin: P("arch.origin")`. No payload reaches a reader or the
  DOM.
- **An Origin reaches only the spell reader:** with Book chosen, every derived stat, Skill line and weapon line matches
  the character without it (`traitGrants`, `derived`, `skillLine`, `weaponLine`).
- **Nothing else moves, by a diff.** In a scratch worktree on `main`, script, for every archetype and power level with no
  Origin: `startingSpells`, every book spell's `spellNumbers` and Mastery cost, Known and Mastered, and `derived`. Keep
  it as a fixture. On the branch, the same characters give the same output. AE2's and AE4's fixtures pass unchanged.
- **Voice:** every new string passes `voice.test.mjs`.
- **Mutation-test each, and name the test that kills it:**
  - the Origin left out of `grantSources`: example 3;
  - the grant's `stage` dropped from the data (Book's +1 on every spell): example 3 (Firebolt unmoved);
  - `spellMasteryCost` ignoring the Origin: example 4;
  - `startingSpells` without the floor at 0: example 5;
  - `migrate()` keeping a non-string `origin`: example 6;
  - the seat drawing the picker: example 10;
  - `originChosen` counting an orphan's grants: example 2.

## 12. Steps

1. `git submodule update --init private`, then `npm run test:fast` for the baseline.
2. In a scratch worktree on `main` (its own `npm ci`, never a link), take §11's snapshot.
3. Write examples 1–6, and show them failing. Build the data, the engine, the 0.39 `migrate()` step and the data's text.
   Bump the schema and the game data. Run `test:fast`, and commit.
4. Write examples 7–11, and show them failing **in the scratch worktree of `main`**, with the branch's test files copied
   in. Build the wizard's section, the Character block and picker, Admin, the own row's numbers line and the archetype
   line. Run `test:fast`, `test:wizard`, `test:sheet` and `test:table`, and commit.
5. Write the §11 tests, run the diff, and do the mutation runs. Commit.
6. Bump the app (`npm run bump`). Add the CHANGELOG lines, run `npm run changelog`, regenerate the sample table
   (`node tools/sample-table.mjs`), and paste the decision, its INDEX line and 108's marks (Touches whole). Commit.
7. Check it in the dev preview (`shadows-dev-preview`):
   - Walk the wizard to an Arcanist's Archetype step: pick Book, watch the to-do go and the starting count move.
   - Seed a locked Arcanist with no Origin, an own Improvised row (TH 2) and Firebolt. Pick Book on the Character tab,
     then Undo, then Blood.
   - Look at the own row's card and its Cast, Something else, and Firebolt's Master price.
   - Admin: change it to Bound.
   - At 1280px and 375px, compare `scrollWidth` with `clientWidth` on the Archetype step and the Character tab.
8. **Commit, then run the full `npm run verify` in the foreground** and read its exit code and its `# fail` line. A
   background run can die without a word (*Carried over*). Open the PR.

## 13. Stop and ask

- **Stop** if:
  - anything needs an archetype or Origin id in code;
  - an Origin's grant reaches a book spell, a Known own spell, a Skill or a derived stat;
  - a reader computes Mastery's price or a starting count without the functions §8 names (a twin the sweep missed);
  - the §11 diff, or AE2's or AE4's fixture, shows a character without an Origin moving;
  - the CRB mirror's 0411 disagrees with the plan's features table (§3 of the plan).
- **Not a stop:**
  - the version literals the two bumps move, `"0.38"` among them;
  - tests that pin `mastery.text`'s or `startingSpells.text`'s old words, or the wizard's "TOL N + roll = N spells"
    line: rewrite them to the new words;
  - the sample table's regenerated characters;
  - `docs.test.mjs` asking for the decision's INDEX line or 108's mark.

## 14. Close-out

- `close-the-session` for **Rule or shape**:
  - **STATE:** the magic row says AE5 is built, and what's next (AE5b if AEQ43 split it).
  - **Logs:** a log entry in `docs/log/2026.md`, and a row in `docs/log/shipped.md`.
  - **The plan:** its AE5 row is marked built, with its PR. A new AE5b row if AEQ43 split it. §6 gains AEQ43–AEQ51 with
    their answers.
  - **INDEX:** the decision's line, 108's mark, and the plan line's AE5.
  - **WISHLIST:** AEQ50's own-spell Mastery as a new `W`, if Ken takes the default.
  - **SCHEMA §2:** the `archetypeChoices` comment gains `origin` (0.39).
- **CHANGELOG** (player voice, for the voice pass):
  - "**How magic found you.** A new Arcanist chooses an Origin, Book, Blood or Bound, and the sheet counts what it
    changes: your starting spells, an Improvised spell's Threshold, and what Mastery costs. An Arcanist made before
    this can choose theirs once, on the Character tab."
- **PR title:** `AE5: the Arcanist's Origins (Decision N)`. The body follows the template, with **Where the order
  didn't fit** and every new string as it renders.
- **Review checklist:**
  - Does an Origin's grant reach only Improvised spells (own rows, Something else), and never a book or Known spell, a
    Skill or a derived stat?
  - Do the own row's card, its Cast and Something else agree, in the preview, not only the tests?
  - Is every place that names Mastery's price, the Master button and its title, saying the character's price?
  - Is every place that names the starting count saying the Origin's part?
  - Does any control draw for a character who can't use it (§9's last table)? Check a Vampire, a Werewolf, a Custom with
    Uses magic, and the seat sheet.
  - Is the data's Origin text 0411's, checked by script against the mirror?
  - Does a 0.38 file with junk in `origin` come out of `migrate()` clean?
  - Is the SCHEMA diff the new entry, 108's mark and the `archetypeChoices` comment only, with the Touches line whole and
    the entry under 350 words?
  - Did every `Decision N` the build wrote get its number (`git grep "Decision N"` against `main`)?
  - At 375px, do the Origin cards and the picker fit?

## 15. Handing it over

Use the two prompts in `WORK-ORDERS.md` with this order's path, `docs/plans/magic-glow-up/AE5-origins.md`. The traps:

- **"Origin" is three things here.** The Arcanist's new choice (`archetypeChoices.origin`), the Werewolf's
  specialization label, and a pack threat's origin. Touch only the first.
- **The Origin isn't a specialization.** Never write to `archetypeChoices.specialization`, and never route the Origin
  through `specializationNeed`.
- **`originChosen` is the one answer** to "has an Origin". Nothing else reads `archetypeChoices.origin` directly.
- **Book's +1 is a `stage: ["improvised"]` grant.** Without the stage it reaches every spell, a book Firebolt included.
- **Mastery's price takes the character now.** `spellMasteryCost(ch, s, th)`, and its one caller passes it.
- **Starting spells never go below 0**, and choosing an Origin never removes a spell.
- **The seat sheet never asks.** The picker is the player's.
- **Twins:** an own row's card, its Cast and Something else; the header, the card, print and the wizard's summary for the
  archetype line; the Master button and its title for the price. Test each one.
- **Show the UI examples failing in a scratch worktree of `main`**, not by reverting your own files.
- **Commit before you verify, verify in the foreground, and read the exit code.**
- **Write the decision short.** Trim the prose, never the Touches.
