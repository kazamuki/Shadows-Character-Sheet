# Work order AE5b: Cosmic Intervention's spend

**Plan:** [magic-glow-up](../magic-glow-up.md), session AE5b. The plan's §1 ("the player rolls; the sheet reads", "the GM
runs the Cascade", "a modifier is data, never code"), its AE5b row and AE5's features table (Bound's last row), and
Ken's AEQ7, AEQ22 and AEQ43.

**Status:** drafted 2026-12-11 by Claude (Opus), as orchestrator (AE5's reviewer). Ken answered
AEQ52–AEQ59 on 2026-12-11, in the conductor session: all Default except **AEQ57, "Apply effects"**. The order was
reworked for that and re-pre-flighted (§4). Ken answered AEQ60–AEQ62, which the rework raised, the same day: "Refused (Default)",
"Skills + Trackers (Default)" and "Only Used (Default)". **Approved by Ken 2026-12-11**, in the conductor session.
**Branch:** the builder's own, cut from `main`.
**Runs beside:** PR #470 (the flaky `tagbars` Z1 4 fix), still open. It touches `docs/log/2026.md` and
`docs/log/shipped.md` only. If it merges first, this order's log row and shipped row need a trivial rebase, with no
decision, flag or version conflict. Nothing else is open on these files. AE6 waits on Ken's potency table.
**Tier:** Rule or shape. A new engine writer and reader, a new context for `spellNumbers`, a changed outcome in
`spellcraft` and `applyCast`, data keys on the interventions, a new saved field for a waiting Nudge (character schema
bump), a new Skill-check source in `traitRows`, a flag, and new controls on Trackers, Main's TOL popover, the Skills
tab and the cast panel.

**Carried over** from AE5 (PR #472), split as the review and the conductor found them:
- **The order's misses:**
  - **It froze the sample generator without reading its test.** §5 said not to change `tools/sample-table.mjs`, but
    `tests/sample-table.test.mjs:122` runs the wizard's `validate()` on every crew member, so the new "Choose an
    Origin." to-do failed Juno Park. Ken gave her Bound
    ([comment](https://github.com/kazamuki/Shadows-Character-Sheet/pull/472#issuecomment-7635481881)). **An order that
    adds a lock to-do says what the sample needs.** AE5b adds no to-do. It does add a stored field (AEQ57), so §5 says the
    sample is regenerated at schema 0.40, and what may change in its diff.
  - **A worked example expected a control the UI didn't draw.** Example 3 asked for "Beyond your pool" on an own row,
    and own rows had never drawn the chip. Ken had it built in #472
    ([comment](https://github.com/kazamuki/Shadows-Character-Sheet/pull/472#issuecomment-7637008958)). **Every example
    here was checked against what the UI draws at `77a79e0`** (§10 says which existing element each one reads).
  - **The sweep of who names a number missed two places.** The Magic reference printed Mastery's price as 30 for every
    character, and Admin grew a typed, Arcanist-only note. Neither was in §5. **Here, every place that names TOL left,
    a Cascade's degree or the cast's Hits is a row** (§5), found by grepping `tolText(`, `tolLeft(`, `cascadePanelHtml(`
    and `sc.bonus`.
- **The build's misses:**
  - **It ended turns on background verifies, twice.** One finished and one was never confirmed. **Run `npm run verify`
    in one foreground Bash call, read its exit code and its `# fail` line, and say both in the PR** (§12).
  - **A count line said "+ Bound 0" and "= 1 spells".** The reviewer fixed it (`f63b20f`). **A line that shows a part
    shows it only when the part adds something, and every count says "1 x" for one** (§9's copy).
- **Left open, and not this order's:**
  - **W188** (an own spell's folded line shows its typed TN and TH). AE5b moves Hits, never an own row's TN or TH, so it
    neither needs W188 nor makes it worse. Not touched.
  - **The spell picker's own pool comparison** (`sheet.js:3025`, a book spell's printed form TH against the pool).
    AE5b doesn't touch the picker. Not touched.
- **Still true from AE1–AE5:**
  - `commit()` takes `opts.toast` and `opts.wrap`. The cast already commits with `{ wrap:true }`.
  - **A control the seat sheet draws needs a seeded state in which it's drawn** (example 10). The seat draws every
    section but Admin (`RO_SECTIONS`, `gm.js:5006`), Trackers and Main included, and `inertSheet` only disables
    buttons. So "never on the seat" means not drawn, which a test pins.
  - **Show the UI examples failing in a clean scratch worktree of `main`**, with its own `npm ci` and the branch's test
    files copied in, never by reverting part of your own tree.
  - Fill only the new entry's `Built` line. After the PR-number commit, `git diff main -- docs/SCHEMA.md` is the new
    entry, the flag row and nothing else (no supersession: §3).
  - **The read-once guard** (`engine.test.mjs`, AE2) fails on any new `.tn` or `.th` read of a spell outside its
    allowlist. AE5b adds none: Aid's Hits reach the cast through `spellNumbers`' context.
  - **Prove "nothing else moves" by a diff**: AE2's, AE4's and AE5's snapshot fixtures pass unchanged.
  - **"Who sees each control"** (AE4's lesson): §9's last table, and a test for a character who mustn't see each one.

**Pre-flight** on `77a79e0` (`main` after #472). At that commit:
- **Versions:** app **0.96.0** (unreleased, under `[Unreleased] — app 0.96.0`), game data **0.64**, character schema
  **0.39**, table schema **0.23**, pack schema **0.3**.
- **Numbers taken:** the last decision is **342**, the last flag **F57**, the last plan question **AEQ51**, the last
  wish **W188** (next free W189).
- **The interventions are data already** (AE5): the Bound option of the Arcanist's `origin` block holds
  `interventions: [{ id, name, tolCost, effect }]`, five rows: Nudge 2, Aid 4, Act 6, Command 8, Save 10
  (`shadows-data.js`, the Arcanist, `origin.options[2]`). Bound's card draws them as a table (`originBodyHtml`,
  `shared.js`). Nothing reads `tolCost`. Bound's feature text says "Spend TOL… This is a voluntary Rupture. Spending
  TOL to zero leaves you Exhausted like any other Arcanist. Spending past zero triggers a Cascade."
- **TOL is a tracker, spent upward.** `tol-spent` (`overMax: "cascade"`, `max: "TOL"`, no `stepsFrom`) stores TOL
  Spent. `Engine.tolLeft(ch)` gives `{ panelId, max, spent, left, atMax }` (`engine.js:4939`). The one writer is
  `Engine.adjustPanelTracker(ch, panelId, delta)` (`engine.js:5208`), which floors at 0 and doesn't cap, so Spent can
  pass the max. **Probe:** Juno Park (the sample's Bound Arcanist, TOL 4) after `adjustPanelTracker(ch, "tol-spent", 7)`
  has `tolLeft` → `{ spent: 7, left: -3 }`, and `casting` → `{ can: false, why: "Exhausted. No Spellcraft until TOL is
  back above zero. …" }`.
- **Trackers draws the generic Cascade panel whenever Spent passes the max** (`sheet.js:2037`,
  `cascadePanelHtml(ch)` with no degree: "add your Rupture's degree"). The cast passes the degree (`cascadePanelHtml(ch,
  degree)`, "add 2 (your Rupture)", `sheet.js:1052`).
- **`spellNumbers(ch, ref, context)`** (`engine.js:4655`) reads `context.charged`, `context.soul` and `context.form`,
  and ignores any other key. **Probe:** Juno, `{ tn: 8, th: 2, stage: "improvised" }` with `{ intervention: "aid" }` →
  `{ th: 2, hits: 0, sources: [] }`.
- **`spellcraft(ch, numbers, roll)`** (`engine.js:4961`) counts `numbers.hits` as bonus Hits (AEQ22, AEQ28) and takes
  `tol.before` from `tolLeft`. **Probes on Juno, Dart (TH 1):** Hits 0, Duds 2 → Rupture 2, TOL 4 → 2. The same roll
  with `numbers.hits: 3` → Manifest, net 1, bonus 3.
- **`applyCast`** (`engine.js:5005`) writes the Rupture's degree through `adjustPanelTracker` and is refused while
  `casting(ch).can` is false.
- **`Engine.cascade`** with degree 4 and a roll of 1 → total 5, "Backlash". The table starts at 3 (Decision 106).
- **Who could ask today:** nobody. The Bound card shows the table, and a player records a spend by hand with TOL
  Spent's **+** on Trackers or in Main's TOL popover (`trkControlHtml`), which logs "TOL Spent +4" (`commit("tracker",
  …)`, `sheet.js:4666`) and shows Trackers' generic Cascade panel past zero.
- **Save is past zero for nearly every Arcanist.** TOL is 1 + the INT, BOD and COOL modifiers (`derived`, `TOL`): every
  stat at 10 gives **6** (probe, World Coming Down). So Save above zero needs TOL 11 or more, which tests reach with
  `withData` on the formula's `base`, and Command (8) is past zero for most.
- **What the book gives each intervention a number for** (0411's table, quoted), re-pre-flighted for AEQ57:
  - **Nudge** (2): "+3 to the next Skill Check · Force a reroll · Recharge a Talisman fully". **"+3 to the next Skill
    Check" is a number the engine can apply.** "Force a reroll" is the table's (the sheet never rolls, Decision 11).
    "Recharge a Talisman fully" has nothing to act on: the sheet tracks no Talisman charges yet (AE8). Both stay text.
  - **Aid** (4): "+ 3 automatic Hits on an Essence Check or Spellcraft roll for you or an ally". The Spellcraft +3 is
    applied (the cast tick). An Essence Check isn't a reader on the sheet, and an ally's roll isn't on this sheet: text.
  - **Act** (6): "Remove an obstacle · create an opening · turn a success into something more." **No number.** GM
    narration only.
  - **Command** (8): "Invoke a major narrative shift in the situation. Something that should not have been possible
    suddenly happens." **No number.** GM narration only.
  - **Save** (10): "You or an ally is pulled back from Death. A Cascade immediately follows, regardless of your current
    TOL." Its Cascade is applied (FN's stub). Being pulled back from Death is the GM's.
- **A Skill's check reads `traitRows`.** `skillLine(ch, id)` sums `traitEffects(ch, id).parts` into `checkBonus` and
  lists them in `breakdown.traitParts`, which the Skills tab draws as "+3 Nudge" chips (`sheet.js:516`). `traitRows`
  (`engine.js:1339`) reads `grantSources(ch, true)` and `wornGrants(ch)`, and a `checkMod` names its Skills by
  `skills`, `skillsFrom: "focused"` or `skillsFromPick`. **There's no "every Skill" form.** **Probe:** Juno's Awareness
  → `checkBonus 13`, `traitParts: []`. **Weapon lines don't read a Skill's check** (`weaponLine`, `engine.js:2456`, reads
  ACC and `attackMods`), so a Skill bonus never reaches an attack.
- **No stored field can hold a waiting effect.** `trackers` has no slot for one (probe: `"interventions" in
  ch.trackers` → false). A Condition can't carry it: Conditions are the book's catalog, picked by anyone, and their
  `rollPenalty` is a penalty.
- **Juno can't Aid her own cast**, by the book's words: TOL 4 − Aid's 4 = 0, which is Exhausted, and an Exhausted
  Arcanist can't Spellcraft. That's AEQ54.

---

## 1. Goal and Done when

A Bound Arcanist asks their patron from the sheet. They pick an intervention, see what it costs and whether a Cascade
follows, and Apply it as one commit with Undo. Aid's +3 Hits can join a cast. Past zero, and for Save always, the
sheet gives the Cascade's instruction with its degree, and says it's the table's stand-in until Deighton rules.

Done when:
- **An "Ask your patron" control** opens the interventions, on Trackers' TOL panel and in Main's TOL popover. It's drawn
  only for a character whose chosen Origin carries `interventions`, on their own sheet.
- **Applying one spends its `tolCost`** through the TOL tracker's one writer, logs "Cosmic Intervention: Aid (TOL −4)",
  and Undo gives it back.
- **To zero is Exhausted, past zero is a Cascade**, and **Save always Cascades**. The Cascade's instruction names its
  degree (the TOL cost, under the flag) and shows the flag's `playerNote`.
- **Aid joins a cast:** a tick in the cast panel adds +3 Hits through `spellNumbers` and pays 4 TOL with the cast, in
  one commit. It's refused, with a reason, when it would leave no TOL to cast with (AEQ54).
- **Nudge's +3 waits for the next Skill Check** (AEQ57): applying Nudge stores it as waiting. Every Skill's check shows
  +3 from "Nudge" until the player presses **Used**, one audited commit with Undo.
- **The data says it:** Aid's +3 is a `spellMod` grant on the intervention, Nudge's is a `checkMod` on every Skill
  that `lasts` until used, Save's always-Cascade is a key, and every intervention carries F**N**'s flag and
  `playerNote`. Act and Command carry no grant: their effects are the GM's.
- **A saved file keeps a waiting Nudge:** `trackers.interventions`, with a schema bump.
- **Nothing else moves:** a character without interventions computes exactly what it did.

## 2. Tier, versions, numbers

- **Tier:** Rule or shape.
- **App** 0.96.0 → **0.97.0**: a minor, a capability. 0.96.0 is unreleased, so take the next minor over whatever
  `[Unreleased]` says when you build (`npm run bump`).
- **Game data** 0.64 → **0.65** (Decision 68): Aid's and Nudge's grants change a Bound Arcanist's cast and Skill checks,
  and the interventions become a choice the sheet acts on.
- **Character schema** 0.39 → **0.40**: `trackers.interventions`, the interventions whose effect waits (Nudge). Its
  `migrate()` step goes in the same commit. If another branch has taken 0.40 by the time this merges, take the next
  one. **This changes the draft's "no schema bump".** AEQ53's answer still holds for the spend itself, which writes TOL
  Spent and nothing else. AEQ57's "Apply effects" adds the one field a waiting Nudge needs. **Table and pack schemas:
  unchanged.**
- **Decision N**: the next free number on `origin/main` when built (342 at the pre-flight).
- **Flag F N**: the next free F-number when built (F57 the last at the pre-flight), opened per `CLAUDE.md`'s *Flags*
  (§3's row, the data's `flagged`, and INDEX §2's line). The order writes **FN**.

## 3. Decisions and the flag

Paste into `SCHEMA.md` §4 with N filled. Add its INDEX §3 line under the topic where 340 and 342 sit, after the last
line there. **Keep the Touches line whole.**

```
N. **A Bound Arcanist asks their patron from the sheet: the TOL cost is spent in one commit, Aid's +3 Hits can join a cast, Nudge's +3 waits on every Skill, and a Cascade's degree past zero is flagged.**
     *2026-12-1? · Ken + Claude · Touches: interventions, tolCost, the intervention's grants, cascade "always", lasts "nextCheck", checkMod skillsFrom "all", trackers.interventions, Engine.interventions, Engine.intervene, Engine.waitingInterventions, Engine.useIntervention, traitRows, skillLine, the Skills tab's waiting line, Used, spellNumbers context intervention, spellcraft spend, applyCast, adjustPanelTracker, tol-spent, cascadePanelHtml, Ask your patron, Trackers' TOL panel, the TOL popover, the cast panel's Aid tick, castLabel, character schema 0.40, game data 0.65, FN, AEQ7, AEQ22, AEQ43, AEQ52–AEQ62, AE5b*
     - **Decided:** `Engine.intervene` adds an intervention's `tolCost` to TOL Spent through the one writer. Past zero, or with `cascade: "always"`, Decision 115's instruction follows with the cost as the degree (FN). Aid's `spellMod` grants join a cast through `spellNumbers`' context and are paid before the roll. An intervention that `lasts: "nextCheck"` (Nudge) waits in `trackers.interventions`, reaching every Skill through `traitRows` until marked used. Act and Command stay the GM's.
     - **Why:** The book calls it a voluntary Rupture with no degree past zero (AEQ7). Aid is a cast modifier (AEQ22). AEQ57: apply what the book gives a number.
     - **Rejected:**
       - TOL Spent's + by hand: no degree, no Aid.
       - A stored log: the audit line is the record.
       - Nudge as a Condition: the book's catalog, and a penalty.
       - The amount past zero as the degree: below 106's 3.
       - Aid paid after the roll: an Exhausted caster would roll.
     - **Replaces:** nothing. Extends 106, 115, 340 and 342.
     - **Revisit if:** Deighton rules FN, or the sheet gains an Essence Check or Talisman reader.
     - **Built:** app 0.97.0, game data 0.65, character schema 0.40, PR #…, log 2026-12-…
```

**The flag**, a new row in `SCHEMA.md` §5's table (owner Deighton, not blocking), with its INDEX §2 line:

> **FN — What does a Cosmic Intervention past zero set off, and when is Aid paid?** 0411: "Spending past zero triggers
> a Cascade", and Save: "A Cascade immediately follows, regardless of your current TOL." The Cascade Table reads 1d10 +
> a Rupture's degree (0480, Decision 106), and a spend isn't a Rupture. Nudge: "+3 to the next Skill Check". Four questions: **(a)** the degree of a Cascade a
> spend sets off; **(b)** whether Save Cascades at any TOL, and at what degree; **(c)** whether Aid's +3 Hits can join
> your own Spellcraft roll when its cost takes you to zero (an Exhausted Arcanist can't Spellcraft); **(d)** what counts
> as Nudge's "Skill Check": an attack roll, an Essence Check, a Spellcraft roll? Stubbed (Decision N): (a) the TOL
> cost, so d10 + 2 for a Nudge; (b) always, at d10 + 10, and one Cascade, not two, past zero; (c) no: the cast panel's
> Aid is refused when it would leave you at zero or below; (d) a Skill's check on the Skills tab only: attack lines read
> ACC, and Essence Checks and Spellcraft aren't Skill rows.

**Search done** (`CLAUDE.md`, *Decisions*): Touches lines and text, searched for Cosmic, intervention, patron,
voluntary, Rupture, Cascade, `cascadePanelHtml`, `tolLeft`, `adjustPanelTracker`, TOL, Exhausted, `spellcraft`,
`applyCast`, bonus Hits and Aid:
- **106:** the Cascade Table is 1d10 + a Rupture's degree, and starts at 3 because a cast needs TOL above 0. Extended:
  a spend's degree is its cost (FN). With the cost as the degree, 106's "can't come in under 3" still holds: the smallest
  cost is 2.
- **115:** the GM runs the Cascade, and the sheet gives the instruction and the Aberration picker. Unchanged; the
  intervention's Cascade reuses it with the degree named.
- **225, 315:** the tracker controls and their spend amount. Unchanged: TOL Spent's **+** still records a spend by hand.
- **340:** the cast panel, its one commit, bonus Hits counting as Hits (AEQ28) and Exhausted disabling Cast. Extended
  by the Aid tick. Exhausted still disables Cast. An intervention isn't a cast, so it isn't disabled.
- **341:** written-in gear's Hits. Unchanged; Aid's Hits are a separate source, so they stack (AEQ40's rule).
- **342:** the Origins and their interventions as data. Extended: the interventions are now read.
- **F56:** a Custom archetype's TOL past zero. Untouched: a Custom has no Origin, so no interventions.

## 4. Questions for Ken

**Ken, 2026-12-11** (in the conductor session): AEQ54 "Refuse, with reason (Default)"; AEQ52 "TOL panel + Aid tick
(Default)"; AEQ53, AEQ55, AEQ56, AEQ58 and AEQ59 "All Default"; **AEQ57 "Apply effects"**, not the default.
AEQ60–AEQ62 came out of AEQ57's rework: AEQ60 "Refused (Default)", AEQ61 "Skills + Trackers (Default)", AEQ62
"Only Used (Default)".

| # | Question | Answer |
|---|---|---|
| AEQ52 | Where does a Bound Arcanist ask? | **"Ask your patron" on Trackers' TOL panel and in Main's TOL popover**, opening one dialog with the interventions. Aid is also a tick in the cast panel (Default) |
| AEQ53 | What's written? | **TOL Spent only**, through its one writer, and the audit line (Default). AEQ57 adds one stored field, for a waiting effect only (§2) |
| AEQ54 | Aid in your own cast, when its 4 TOL takes you to zero or below | **Refused, with a reason** (Default). Folded into FN as (c) for Deighton |
| AEQ55 | Can an Exhausted Arcanist ask? | **Yes** (Default). Every spend from zero Cascades |
| AEQ56 | Is an intervention a Rupture for an Improvised spell's count? | **No** (Default). It isn't a cast |
| AEQ57 | Nudge, Act and Command | **Apply the effects** (Ken). The sheet applies what 0411 gives a number: **Nudge's "+3 to the next Skill Check"**, as a `checkMod` on every Skill that waits until used. Its "Force a reroll" and "Recharge a Talisman fully", and all of **Act** and **Command**, have no number, so they're shown in the book's words for the GM (pre-flight). What counts as a "Skill Check" is FN (d) |
| AEQ58 | Pick, then Apply, or one press? | **Pick, then Apply** (Default) |
| AEQ59 | The seat sheet | **Never draws "Ask your patron" or the Aid tick** (Default). By the same rule it never draws **Used** (§9) |

**Open, from AEQ57's rework:**

| # | Question | Default |
|---|---|---|
| AEQ60 | A second Nudge while one waits | **Refused, with a reason**: "Your Nudge is still waiting. Mark it used first." The book's +3 is for "the next Skill Check", so a second one waiting would be for the same check, and the TOL would buy nothing. **Alternative:** they stack, +6 on the next check |
| AEQ61 | Where does a waiting Nudge show, and where is it marked used? | **On the Skills tab, above the Skills, and under Trackers' TOL panel**: "Nudge: +3 to your next Skill Check", with **Used**. Every Skill's check counts the +3, with a "+3 Nudge" chip in its breakdown. **Alternative:** the Skills tab only |
| AEQ62 | Does anything but Used end it? | **No.** Not a Turn Reset, a rest or a logged session: the book ends it at the next Skill Check, which only the player knows they've rolled. Undo of the intervention removes it too. **Alternative:** logging a session ends it |

## 5. The assumption sweep

Each row was found by grepping its readers at `77a79e0`. AEQ57's rows (Nudge's waiting +3) were found by grepping
`traitRows(`, `skillsFrom`, `traitParts`, `trackers.` and `SCHEMA_VERSION`.

| What | Today (where) | After |
|---|---|---|
| The interventions' data | `{ id, name, tolCost, effect }` × 5 on Bound (`shadows-data.js`, the Arcanist's `origin.options`); read only by `originBodyHtml`'s table (`shared.js`) | Aid gains `grants: [{ type:"spellMod", to:"hits", amount:3 }]`. Nudge gains `grants: [{ type:"checkMod", amount:3, skillsFrom:"all" }]` and `lasts: "nextCheck"`. Save gains `cascade: "always"`. Each gains `flagged: true`, `flagNote` naming FN, and a `playerNote` (§8). The card's table is unchanged |
| **The data-key guard** (Decision 135, `engine.test.mjs`) | Every key read | `grants`, `cascade` and `lasts` on an intervention are read by `interventions()`; Nudge's `checkMod` by `traitRows`. `flagged`, `flagNote` and `playerNote` are read where every flag is (`flagHtml` reads `playerNote`) |
| **The flag guard** (`docs.test.mjs:109`) | Every `flagged: true` object names an open F | The five interventions name FN; §5's table gains FN's row; INDEX §2 its line |
| **`grantSources`** (`engine.js:300`) | Pushes the chosen Origin as `def`, whose `grants` count | **Unchanged.** The interventions' `grants` are nested under `interventions`, never on Bound's own `grants`, so they reach nothing unless `context.intervention` asks. **Trap:** Aid's +3 on Bound's `grants` would add +3 Hits to every cast (§15) |
| **`traitRows(ch)`** (`engine.js:1339`) | Reads `grantSources(ch, true)` and `wornGrants(ch)`. A `checkMod` names Skills by `skills`, `skillsFrom: "focused"` or `skillsFromPick` | Two additions. **A third source:** each entry of `trackers.interventions` whose id is a `lasts` intervention of the chosen Origin (`waitingInterventions`) is a source `{ def: that intervention, rank: 1 }`. **A fourth form:** `skillsFrom: "all"` names every Skill in `D().skills`. The row's name is the intervention's ("Nudge") |
| **`traitRows`' readers** | `traitEffects` (`:1404`, every Skill's check), `attackNotes` (`:1484`), `checkNotes` (`:1495`), `weaponLine`'s kicker step (`:2303`) | Only `traitEffects` acts on a `checkMod`: Nudge's +3 reaches `skillLine`'s `checkBonus` and `breakdown.traitParts`. The other three filter for `visibility` or `kicker` rows, so they skip it |
| `skillLine` and the Skills tab (`skillRowPair`, `sheet.js:516`) | Draws each `traitParts` entry as a chip, "+2 Keen Senses" | Unchanged code. A waiting Nudge draws "+3 Nudge" on every row and the Check column counts it |
| **What reads a Skill's check besides the Skills tab** | The roll helper and the cast? No: `weaponLine` reads ACC and `attackMods` (`:2456`); `spellNumbers` reads no Skill. Combat Sense and Awareness lines read `skillLine` | A waiting Nudge reaches whatever reads `skillLine`'s total, and nothing else. **An attack and a cast never see it** (FN (d)'s stub) |
| **`trackers.interventions`** (new) | No slot (probe) | `[{ id }]`: the waiting effects. Written by `intervene` (a `lasts` intervention) and `useIntervention`. `newCharacter()` gives `[]` |
| **`migrate()`** (`engine.js`, the 0.39 step at `:6679`) | Schema 0.39 | A 0.40 step: `trackers.interventions` kept when an array; each entry kept when a plain object with a non-empty string `id` (trimmed to that one key), duplicates dropped, anything else dropped; not an array → `[]`. An id the data doesn't know is **kept**, and reads nothing (an orphan, as AE5's Origin) |
| **The round-trip guard** (constraint 8, `engine.test.mjs`) | Every `newCharacter()` field survives `migrate()` | `trackers.interventions` survives, empty and with a waiting Nudge |
| **`hostileCharacter`** (`hostile.test.mjs:36`) | Junk in every stored field | Gains `trackers.interventions` junk: a string, `[null, 7, { id: 7 }, { id: "" }, { id: "nudge", extra: "<b>" }, { id: "nudge" }]` → `[{ id: "nudge" }]` |
| **Undo** (`commit`'s structural diff) | Reverses any change inside the character | Covers both writes: an intervention's TOL and its waiting entry come back in one Undo, and Used's removal in another |
| `spellNumbers(ch, ref, context)` (`engine.js:4655`) | Reads `charged`, `soul`, `form` | Plus `context.intervention`: an id of the chosen Origin's intervention that carries `spellMod` grants. Each grant that `spellModOk` and `match` accept is a source `{ kind:"intervention", on, amount, from: name }`. The result gains `spend: { id, name, tol }` (null without one). An id with no grants, an unknown id or no Origin is ignored, with no spend |
| **`spellNumbers`' readers** | `castParts` (the panel), `applyCast`, `grimoire` (no context), `formalizing` (none), tests | Only the cast panel passes the new key. The card's numbers line never shows Aid (no context there) |
| `spellcraft(ch, numbers, roll)` (`engine.js:4961`) | `tol.before` = `tolLeft.left`; `bonus` = `numbers.hits` | With `numbers.spend`, `tol.before` is `left − spend.tol`. **Refused** when that is 0 or less: "{Aid} would leave you no TOL to cast with." (AEQ54). Rupture and Cascade are judged from the new `before`. **Its readers:** `castParts`, `applyCast` |
| `applyCast(ch, ref, context, roll, opts)` (`engine.js:5005`) | Writes the Rupture's degree, the count and a hold | Writes `spend.tol` first, through `adjustPanelTracker`, then the degree, the count and the hold, all in the caller's one commit. `out` gains `spend` (the name and cost, or null). `changed` is true when a spend was written |
| `castParts`, `freshCast`, `castDirty` (`sheet.js:4373`–`4401`) | The draft: pick, charged, soul, hits, duds, tens, hold, tn, th | Plus `intervention: ""`. `castParts` passes it in `ctx`. `castDirty` follows (`freshCast` holds it) |
| `castLabel` (`sheet.js:4403`) | "Dart: Rupture 2 · TOL −2" | With a spend, the spend first: "Dart: Aid (TOL −4) · Manifest". **The Activity Log and the toast** read it |
| `castBodyHtml`'s outcome line | "Net 1 against TH 1: Manifest", "Rupture 2: TOL 4 → 2" | Unchanged words. `sc.bonus` already counts in `net`. The TOL arrow reads `sc.tol`, so it starts after Aid's cost. A line under the tick says "TOL 6 → 2 for Aid, before the roll" |
| `castFootHtml`'s pending reason | Exhausted, no TH, blank counts, `sc.why` | Unchanged code: Aid's refusal is `sc.why`, so the footer says it and Apply stays disabled |
| **Exhausted's gate** (`casting(ch).can`, `openCast`) | Disables Cast and the panel | Unchanged. The Ask dialog doesn't read it (AEQ55) |
| `cascadePanelHtml(ch, degree)` (`sheet.js:1052`) | "add 2 (your Rupture)" from a cast, "add your Rupture's degree" from Trackers | Gains a third argument, what the degree came from: "add 8 (the TOL you spent)". The cast's and Trackers' words are unchanged |
| **Trackers' generic Cascade panel** (`sheet.js:2037`) | Drawn while Spent passes the max | **Unchanged.** After an intervention past zero it shows, as after any spend. After Save above zero it doesn't, so the dialog is where Save's Cascade is said (§9) |
| **TOL's readers** (`tolText(`, `tolLeft(`) | The strip's pill, Main's TOL card and popover, Trackers' "N of M TOL left", the cast panel | All read TOL Spent, so all follow the spend. No change |
| Main's TOL popover (`sheet.js:1908`) | TOL now, the tracker's −/+, Cast a spell (or why), "TOL Spent on Trackers" | Plus "Ask your patron" for a character with interventions, beside Cast a spell. Shown while Exhausted too |
| Trackers' TOL panel (`sheet.js:2015`) | The tracker, its note or `atMax`, "N of M TOL left" | Plus "Ask your patron" under the tracker, for the same characters |
| **The seat sheet** (`gm.js` `inertSheet`, `RO_SECTIONS`) | Draws Main and Trackers, buttons disabled | Draws neither the Ask button nor the cast tick (AEQ59), gated on `S.screen!=="table"` as AE5's picker is |
| Bound's card (`originBodyHtml`) | The table: cost, name, effect | **Unchanged.** It's the book's words, wherever the Origin shows (wizard, Character tab, seat) |
| The Custom archetype's TOL (F56) | Uses magic's TOL Spent, the generic Cascade panel past zero | Untouched: no Origin, so no interventions |
| `samples/dead-air.shadows-table.json` | Juno Park: Bound, TOL 4, six book spells, schema 0.39 | **Regenerated** (`node tools/sample-table.mjs`): every crew member is stamped 0.40 with `trackers.interventions: []`. Nothing else moves: Juno has no waiting Nudge, and `tests/sample-table.test.mjs` adds no to-do (no lock to-do is new). Examples may build on her: her TOL 4 is the AEQ54 case |
| AE2's, AE4's, AE5's fixtures | Pin numbers for characters without interventions | Unchanged. If any fails, that's a stop (§13) |
| **The read-once guard** | No new `.tn` or `.th` read | None added. `interventions()` reads `tolCost` and `grants`, never a spell's TN or TH |
| **The archetype-id guard** | No archetype or Origin id in code | No `"bound"`, `"aid"`, `"save"`, `"nudge"` or other intervention id in `src/engine` or `src/ui`: Aid is found by its grants, Save by `cascade: "always"`, Nudge by `lasts` |

**The thresholds a spend can push TOL across.** AE3's lesson: name each one, and test each one.
- **To exactly zero:** Exhausted, no Cascade (Act from TOL 6). The past-zero test is `after < 0`, never `<= 0`.
- **Past zero:** a Cascade at the cost's degree (Command from TOL 6 → −2, degree 8).
- **From zero:** every spend Cascades (Nudge at TOL 0 → −2, degree 2).
- **Save above zero:** a Cascade anyway, degree 10 (Save from TOL 15 → 5).
- **Save past zero:** one Cascade, degree 10, not two.
- **Aid in a cast to exactly zero:** refused (Juno, TOL 4). From TOL 5: allowed, the roll starts at TOL 1.
- **Aid, then a Rupture past zero:** the cast's own Cascade, at the Rupture's degree (TOL 6, Aid → 2, Rupture 3 → −1).
- **Nudge past zero:** the Cascade as any spend, and the +3 still waits (Nudge from TOL 0 → −2 stores it).

**What text points at this?** I grepped `src/` and the data for "voluntary Rupture", "Cosmic", "patron",
"Spending past zero", "your Rupture", "Rupture's degree", "TOL left" and "Exhausted". The hits:
- Bound's feature text and the intervention table: the book's words, unchanged.
- `cascadePanelHtml`'s "add N (your Rupture)": gains a third case (§9).
- TOL Spent's `note` ("Every Rupture spends TOL equal to its degree") and `atMax`: still true; an intervention is
  called a voluntary Rupture by the book. Unchanged.
- Custom's TOL note (F56's): untouched.

## 6. Read first

- **`CLAUDE.md`:** constraints 7, 8 and 9 (a `flagNote` never renders; the `playerNote` does), *Flags*, *Versions*
  (Decision 68), *Change tiers*.
- **`SCHEMA.md` §4:** Decisions **106**, **115**, **225**, **315**, **340**, **341**, **342**; §5's flag table and F56.
- **`private/crb/0411_Arcanist.md`:** *Bound — Cosmic Intervention*, the table and the two lines under it.
  **`private/crb/0480_Magic.md`:** Rupture, Exhaustion and Cascade.
- **`engine.js`:** `tolLeft`, `casting`, `spellNumbers` (its context), `spellcraft`, `applyCast`, `adjustPanelTracker`,
  `originChosen`, `spellModOk`, `cascade`.
- **`sheet.js`:** the TOL popover (`:1908`), Trackers' tracker panels (`:2015`–`:2040`), `cascadePanelHtml` (`:1052`),
  the cast panel (`freshCast` to `bindSpellCast`, `:4373`–`:4530`), the tracker binder (`:4660`).
- **`shared.js`:** `flagHtml` (reads `playerNote`), `originBodyHtml`.
- **`gm.js`:** `RO_SECTIONS`, `inertSheet`.
- **Tests to model:** AE3's cast-panel tests in `smoke-sheet-play-hits.test.mjs` (grep `data-castopen`, `setCast`,
  `castFixture`), AE5's Origin tests (grep `AE5:`), the seat tests in `smoke-table-sheet.test.mjs`.

## 7. Out of scope

- **Nudge's "force a reroll" and "recharge a Talisman fully"**: text (AEQ57). The sheet never rolls, and tracks no
  Talisman charges yet (AE8). **Nudge's +3 is in scope** (§1).
- **Nudge's +3 on an attack, an Essence Check or a cast**: FN (d)'s stub reads a Skill's check only.
- **Aid on an Essence Check or for an ally**: the spend is recorded from the Ask dialog; the +3 is the table's.
- **Act's and Command's effects, and Save's pull back from Death**: the GM's. They have no number (pre-flight).
- **Any change to the Cascade Table, the Aberration picker or Decision 115's flow.**
- **A stored record of interventions** (AEQ53's default). Only a waiting effect is stored.
- **F56** (Custom's TOL), **W188** (own rows' folded line), the spell picker's pool comparison.
- **Interventions for any Origin but the one whose data carries them**: the code reads whatever Origin has
  `interventions`, and names none.

## 8. The shapes

**Data**, on each of Bound's `interventions` (`shadows-data.js`), beside `id`, `name`, `tolCost`, `effect`:

```js
{ "id": "aid", "name": "Aid", "tolCost": 4, "effect": "…",
  "grants": [ { "type": "spellMod", "to": "hits", "amount": 3 } ],
  "flagged": true, "flagNote": "FN: …", "playerNote": "…" },
{ "id": "save", "name": "Save", "tolCost": 10, "effect": "…", "cascade": "always",
  "flagged": true, "flagNote": "FN: …", "playerNote": "…" },
{ "id": "nudge", "name": "Nudge", "tolCost": 2, "effect": "…", "lasts": "nextCheck",
  "grants": [ { "type": "checkMod", "amount": 3, "skillsFrom": "all" } ],
  "flagged": true, "flagNote": "FN: …", "playerNote": "…" }
```

- `grants` uses the existing `spellMod` shape (`spellModOk`). No filter: Aid is "+3 automatic Hits on … a Spellcraft
  roll", any spell.
- `cascade` is `"always"` or absent (absent: only past zero).
- `lasts` is `"nextCheck"` or absent. With it, applying the intervention stores it as waiting, and its `checkMod`
  grants reach `traitRows` only while it waits. Without it, its grants reach nothing outside a cast's context.
- `skillsFrom: "all"` is a new `checkMod` form: every Skill in `D().skills`. It's general data, not Nudge's: any
  trait could use it.
- **Pin it to the book:** a test reads `0411_Arcanist.md`'s table and checks each `tolCost`, and Aid's `+ 3` and Nudge's
  `+3` against their grants' amounts (*How exact to be*).
- **The `playerNote`s, for the voice pass:** Nudge, Aid, Act, Command: "The book doesn't say yet how big a Cascade a
  patron's price sets off. The sheet adds the TOL you spent; your GM has the last word." Save: "The book says Save
  always sets off a Cascade. How big isn't settled; the sheet adds 10, and your GM has the last word." Aid adds: "Aid
  is paid before you roll, so it needs TOL left over to cast with." Nudge adds: "The +3 counts on every Skill until you mark it
  used. It doesn't reach an attack or a cast."

**Character:** a spend is TOL Spent (`trackers.panel["tol-spent"]` through `panelStore`), as before. **New, schema
0.40:** `trackers.interventions: [{ id }]`, the effects waiting to be used. `newCharacter()` gives `[]`. The `migrate()`
step is §5's row: it keeps `{ id }` with a non-empty string id, once each, and drops the rest; it's idempotent, and an
id the data no longer knows is kept and reads nothing. Only an intervention with `lasts` is ever written there.

**Engine** (total: bad input gives `null`, `[]` or `{ ok:false, why }`, never a throw):
- **`Engine.interventions(ch)`**: `null` when the chosen Origin (`originChosen`, not an orphan) has no usable
  `interventions`, or there is no TOL tracker (`tolLeft`). Otherwise `{ tol: { max, spent, left }, list: [ { id, name,
  tolCost, effect, hits, after, cascade, note } ] }`:
  - an entry is usable when it has a non-empty string `id`, a `name` and a whole-number `tolCost` from 1; others are
    skipped;
  - `hits`: the sum of its `spellMod` grants `to: "hits"` (0 when none), the number the cast tick shows;
  - `after`: `left − tolCost`;
  - `cascade`: `{ degree: tolCost, always: true|false }` when `after < 0` or `cascade === "always"`, else `null`;
  - `note`: its `playerNote` when `flagged`, else `""`;
  - `lasts`: `true` when `lasts === "nextCheck"`, and `waiting`: `true` when it's in `trackers.interventions`.
- **`Engine.intervene(ch, id)`**: spends `tolCost` with `adjustPanelTracker(ch, panelId, tolCost)`. Returns `{ ok:true,
  id, name, cost, tol: { before, after }, cascade: { degree, always } | null }`. Refuses, writing nothing:
  - no interventions: "Only a patron intervenes." (for the voice pass);
  - an id not in the list: "Pick from the list.";
  - a `lasts` intervention that's already waiting: "Your Nudge is still waiting. Mark it used first." (AEQ60's default,
    with the name filled).
  A `lasts` intervention also pushes `{ id }` onto `trackers.interventions` (creating the array when a file lacks it),
  and the result gains `waiting: true`. It doesn't check Exhausted (AEQ55), and doesn't check the lock or the seat: the UI decides who may call it.
- **`Engine.waitingInterventions(ch)`**: `[ { id, name, effect, amount, known } ]`, one per stored entry, in stored order.
  `known` is false for an id the chosen Origin doesn't carry (an orphan, or Bound no longer chosen): it adds nothing to
  a check, but stays listed so it can be cleared. `amount` is the `checkMod` sum (3 for Nudge, 0 when unknown). `[]`
  for anything without the array.
- **`Engine.useIntervention(ch, id)`**: removes the entry with that id. `{ ok:true, name }`, or `{ ok:false, why:
  "Nothing is waiting." }`, writing nothing. It works for anyone holding an entry, Bound or not, so a file that
  carries one can always clear it.
- **`traitRows`** as §5's row: the waiting source reads `waitingInterventions` entries with `known`, never the stored
  array directly.
- **`spellNumbers`** as §5's row; **`spellcraft`** and **`applyCast`** as §5's rows.
- Export `interventions`, `intervene`, `waitingInterventions` and `useIntervention` beside the Origin readers, and add
  `interventions` and `waitingInterventions` to `engine.test.mjs`'s list of total readers.

## 9. The UI

**"Ask your patron"**: a button, on Trackers' TOL panel under the tracker, and in Main's TOL popover beside Cast a
spell. Drawn when `Engine.interventions(ch)` isn't null, the character is locked, and `S.screen!=="table"`. Shown while
Exhausted (AEQ55).

**The Ask dialog** (`openModal`, as the cast panel is), titled "Ask your patron":
- One row per intervention: its name, "4 TOL", and its effect in the book's words. One is picked at a time (a radio
  group, or buttons with `aria-pressed`).
- Under the picked one, one line: "TOL 6 → 2." To zero: "TOL 6 → 0. You'll be Exhausted." Past zero: "TOL 6 → −2. A
  Cascade follows." Save: "TOL 15 → 5. A Cascade follows, whatever your TOL." And its `note` (the flag's `playerNote`),
  drawn with `flagHtml`, when a Cascade follows.
- Footer: Cancel and **Apply**, disabled until one is picked.
- **Apply** is one commit, kind `"tracker"`, "Cosmic Intervention: Command (TOL −8)", with " · Cascade" when one
  follows. Without a Cascade the dialog closes and focus returns to the Ask button. With one, it stays open on the
  Cascade, as the cast does: "Command: TOL is −2 now." then `cascadePanelHtml(ch, 8, "spent")`: "Roll a d10, add 8 (the
  TOL you spent), and tell your GM the total." Its Record button opens Decision 115's picker. The flag's note shows under
  it. Done closes.

**A waiting Nudge** (AEQ61's default). While `waitingInterventions(ch)` isn't empty, one line per entry:
- **On the Skills tab, above the Skills table** (beside the Pain and Condition line, Decision 285), and **under
  Trackers' TOL panel**: "Nudge: +3 to your next Skill Check" and a **Used** button. An unknown entry says "Nudge:
  waiting, but your Origin no longer grants it" with the same Used (the stored id stands in for the name).
- Every Skill row's Check counts the +3, and its breakdown shows a "+3 Nudge" chip (the existing `traitParts`
  chip, `sheet.js:516`).
- **Used** is one commit, kind `"tracker"`, "Nudge used", with Undo. Focus goes to the Skills tab's heading (or
  Trackers' TOL panel), since the line is gone.
- The Ask dialog's Nudge row, while one waits, says "Your Nudge is still waiting. Mark it used first." and Apply is
  disabled (AEQ60).
- Applying Nudge says, under the TOL line: "+3 waits for your next Skill Check."

**The cast panel's Aid tick** (`castBodyHtml`): for each intervention whose `hits` is above 0, a checkbox under Target:
"Ask for Aid (4 TOL): +3 Hits". It's on Something else too. Ticked:
- `spellNumbers` gets `context.intervention`, so the outcome line's net counts the Hits (it already counts `bonus`);
- a line under the tick: "TOL 6 → 2 for Aid, before the roll.";
- when `spellcraft` refuses, the tick stays ticked and the footer says why ("Aid would leave you no TOL to cast with.").
  The tick isn't disabled, so the player sees why rather than a dead control.

**Copy for the voice pass.** Paste each into the PR as it renders:
- "Ask your patron", "4 TOL", "Ask for Aid (4 TOL): +3 Hits", "TOL 6 → 2 for Aid, before the roll.";
- "TOL 6 → 0. You'll be Exhausted.", "TOL 6 → −2. A Cascade follows.", "A Cascade follows, whatever your TOL.";
- "Roll a d10, add 8 (the TOL you spent), and tell your GM the total.";
- "Aid would leave you no TOL to cast with.", "Only a patron intervenes.", "Pick from the list.";
- "Nudge: +3 to your next Skill Check", "Used", "+3 waits for your next Skill Check.", "Your Nudge is still waiting.
  Mark it used first.", "Nothing is waiting.", "Nudge: waiting, but your Origin no longer grants it";
- the five `playerNote`s, and the audit lines.
- **Count words:** "1 TOL" is right ("TOL" has no plural). Any count that can be 1 says the singular (the build's
  miss, *Carried over*).

**Where things land**

| Press | What's written | Audit line (`commit` kind) | Focus after |
|---|---|---|---|
| Ask your patron | Nothing | — | The dialog's first intervention |
| Pick an intervention | Nothing (the draft) | — | Stays on it |
| Apply, no Cascade | TOL Spent + cost; for Nudge, also `trackers.interventions` gains `{ id }` | `"tracker"`, "Cosmic Intervention: Nudge (TOL −2)" | The Ask button that opened it (Trackers' or the popover's), else Main's TOL card |
| Apply, a Cascade | TOL Spent + cost | `"tracker"`, "Cosmic Intervention: Command (TOL −8) · Cascade" | The dialog's Record button |
| Undo | TOL Spent back, and a stored Nudge gone, in one Undo | — | The toast's own |
| Used (Skills tab or Trackers) | `trackers.interventions` loses that entry | `"tracker"`, "Nudge used" | The Skills tab's heading, or Trackers' TOL panel |
| Undo of Used | The entry back | — | The toast's own |
| Cast panel: tick Aid | Nothing (the draft) | — | Stays on the tick |
| Cast panel: Apply with Aid | TOL Spent + 4, then the Rupture's degree, the count, a hold | `"cast"`, "Dart: Aid (TOL −4) · Manifest" | As AE3's cast |
| Cast panel: Apply refused (AEQ54) | Nothing | None; the footer says why | Stays |

**Who sees each control** (AE4's carry-over)

| Control | Drawn for | Never for |
|---|---|---|
| "Ask your patron" (Trackers, TOL popover) | A **locked** character whose chosen Origin has usable `interventions` (Bound today), on their own sheet, Exhausted or not | An Arcanist with no Origin, Book, Blood, an orphan Origin, every other archetype (a Custom with Uses magic included), a draft, the seat sheet |
| The Ask dialog's Cascade line and note | An intervention that would take TOL past zero, or Save | One that leaves TOL at zero or above (but Save) |
| The cast panel's Aid tick | The same characters, for each intervention with Hits | The same "never", and an intervention without Hits (Nudge, Act, Command, Save) |
| The waiting line (Skills tab, Trackers) | Anyone with an entry in `trackers.interventions` (only Bound can make one), on their own sheet **and on the seat sheet** (the GM should see the +3 the Skills total counts) | Anyone without an entry |
| **Used** | The same, on their own sheet | **The seat sheet** (AEQ59: the seat never spends or clears) |
| The "+3 Nudge" chip and the +3 in Check | While a known entry waits, on every Skill row, own sheet and seat | An unknown entry (it adds nothing); attack lines and the cast panel, always |
| Bound's card table | Unchanged (AE5) | Unchanged |

## 10. Worked examples, as named tests

Write these first and show each failing on `main`, or say why it already passes. **Show them failing in a scratch
worktree of `main`** with its own `npm ci` and the branch's test files copied in. Read the costs and the +3 from the
data, never by hand. **Each UI example reads an element `main` already draws or one §9 adds, and says which**
(*Carried over*).

1. `engine.test.mjs`, **"AE5b: the data holds 0411's interventions, Aid's Hits and Save's Cascade, each flagged"**: reads
   `0411_Arcanist.md`'s table. Each `tolCost` equals the book's (2, 4, 6, 8, 10). Aid's and Nudge's grant amounts equal the
   book's "+ 3" and "+3". Save has `cascade: "always"`, and no other does. All five are `flagged` with a `flagNote` naming the flag.
2. `engine.test.mjs`, **"AE5b: only an Origin with interventions offers them"**: a Bound Arcanist's `interventions()` has
   five entries in the data's order, `hits` 3 for Aid and 0 for the rest. Book, Blood, no Origin, an orphan Origin, a
   Vampire, a Werewolf and a Custom with Uses magic → `null`. `intervene` on each of those refuses ("Only a patron
   intervenes.") and writes nothing (a JSON compare).
3. `engine.test.mjs`, **"AE5b: intervene spends the cost, and says when a Cascade follows"**, on a Bound Arcanist whose
   TOL is set by Spent:
   - TOL 6, Nudge → TOL 4, `cascade: null`;
   - TOL 6, Act → TOL 0, `cascade: null` (to zero, Exhausted: `casting(ch).can` false);
   - TOL 6, Command → TOL −2, `cascade: { degree: 8, always: false }`;
   - TOL 0, Nudge → TOL −2, `{ degree: 2 }` (AEQ55: asking while Exhausted works);
   - Save from TOL 15 → 5 with `{ degree: 10, always: true }` (TOL raised with `withData` on the `TOL` formula's `base`:
     no stats reach it), and from TOL 4 → −6 with the same, one Cascade;
   - `"nope"`, `7`, `{}` and `null` are refused with "Pick from the list.", writing nothing.
4. `engine.test.mjs`, **"AE5b: Aid's Hits join a cast, and its TOL is paid before the roll"**, a Bound Arcanist with
   Dart (TH 1):
   - TOL 6, `spellNumbers(ch, { index }, { intervention: "aid" })` → `hits: 3`, a source `{ kind:"intervention",
     on:"hits", amount:3, from:"Aid" }`, `spend: { id:"aid", name:"Aid", tol:4 }`;
   - Hits 0, Duds 2 → Manifest, net 1, `tol.before` 2;
   - Hits 0, Duds 5 → Rupture 2, TOL 2 → 0, no Cascade; Duds 6 → Rupture 3, TOL 2 → −1, Cascade at the Rupture's 3;
   - `applyCast` with Duds 5 → TOL Spent rose by 4 + 2;
   - TOL 4 (Juno's): `spellcraft` refuses "Aid would leave you no TOL to cast with.", and `applyCast` writes nothing;
     TOL 5: allowed, `tol.before` 1;
   - Something else (`{ tn: 8, th: 2, stage: "improvised" }`) with Aid → `hits: 3`;
   - `{ intervention: "nudge" }` (no grants), `{ intervention: "nope" }`, and Aid on a Book Arcanist → numbers equal to
     no context, `spend: null`.
5. `engine.test.mjs`, **"AE5b: nothing without an intervention moves"**: AE2's, AE4's and AE5's fixtures pass unchanged
   (they already run; this names the claim). `spellNumbers` with `{}` and with `{ intervention: "aid" }` agree for every
   archetype but a Bound Arcanist. `grimoire()`'s lines for a Bound Arcanist carry no Aid source (the card never shows
   Aid).
6. `smoke-sheet-*.test.mjs` (where Trackers' tracker tests live), **"AE5b: Trackers asks the patron, one commit with
   Undo"**: a locked Bound Arcanist at TOL 6. Trackers' TOL panel (an element `main` draws) shows "Ask your patron" (§9
   adds it). The dialog lists five rows. Picking Command shows "TOL 6 → −2. A Cascade follows." and the flag's note.
   Apply → the audit says "Cosmic Intervention: Command (TOL −8) · Cascade"; the dialog shows "add 8 (the TOL you
   spent)"; Undo → TOL 6. Picking Nudge then Apply closes it, and focus is on the Ask button.
7. `smoke-sheet-*.test.mjs`, **"AE5b: Main's TOL popover asks too, and Save Cascades whatever the TOL"**: the TOL
   popover (`[data-vpop="tol"]`, which `main` draws) shows "Ask your patron" beside Cast a spell. At TOL 0 Cast a spell
   is replaced by the Exhausted reason (AE3), and Ask your patron is still there. Save's line says "A Cascade follows,
   whatever your TOL."
8. `smoke-sheet-play-hits.test.mjs`, **"AE5b: the cast panel's Aid adds +3 Hits and pays 4 TOL"**: TOL 6, Cast Dart
   (`[data-castopen]`, drawn on `main`), tick Aid (§9 adds it): "TOL 6 → 2 for Aid, before the roll."; Hits 0, Duds 2 →
   "Manifest". Apply → TOL Spent 4, the audit "Dart: Aid (TOL −4) · Manifest". At TOL 4 the footer says "Aid would leave
   you no TOL to cast with." and Apply is disabled. Something else has the tick too.
9. `smoke-sheet-*.test.mjs`, **"AE5b: no one else is offered a patron"**: a locked Book, Blood and no-Origin Arcanist, a
   Vampire and a Custom with Uses magic: no "Ask your patron" on Trackers or in the TOL popover, no Aid tick in a
   cast panel that opens (the Arcanists'), and no waiting line on the Skills tab.
10. `smoke-table-sheet.test.mjs`, **"AE5b: the seat sheet never asks the patron"**: a seat's Bound Arcanist, on its
    Trackers and Main: no "Ask your patron". Seeded so the button would draw on the player's own sheet (locked,
    Bound, TOL tracker present). **With a Nudge waiting:** the seat's Skills tab shows the waiting line and the "+3
    Nudge" chips, and draws no **Used** (seeded so Used would draw on the player's own sheet).
11. `engine.test.mjs`, **"AE5b: Nudge's +3 waits on every Skill until it's used"**, a Bound Arcanist (Juno):
    - before: Awareness `checkBonus` 13, `traitParts` `[]` (the pre-flight's probe);
    - `intervene(ch, "nudge")` → `waiting: true`, `trackers.interventions` `[{ id: "nudge" }]`; every Skill in the
      data has `checkBonus` +3 over before, with a part `{ name: "Nudge", amount: 3 }` (the amount read from the data);
    - every `weaponLine` and every `spellNumbers` result equals before (a JSON compare): an attack and a cast never see it;
    - a second `intervene(ch, "nudge")` refuses "Your Nudge is still waiting. Mark it used first." and writes nothing
      (TOL included);
    - `useIntervention(ch, "nudge")` → `ok`, the array `[]`, every `skillLine` equal to before; a second refuses
      "Nothing is waiting.";
    - Aid, Act, Command and Save store nothing.
12. `engine.test.mjs`, **"AE5b: a waiting Nudge survives a save, and junk doesn't"**: `migrate()` of a 0.39 file adds
    `trackers.interventions: []` and stamps 0.40; a waiting Nudge round-trips (`JSON` out and back through `migrate`)
    and still adds +3; migrating twice changes nothing. An orphan `{ id: "gone" }` is kept, reads `known: false`, adds
    nothing, and `useIntervention` clears it. On a Book Arcanist (Bound no longer chosen) a stored `{ id: "nudge" }`
    adds nothing and can be cleared.
13. `smoke-sheet-*.test.mjs` (where the Skills tab's tests live), **"AE5b: a waiting Nudge shows on the Skills tab, and
    Used clears it with Undo"**: Apply Nudge from Trackers. The Skills tab (drawn on `main`) shows "Nudge: +3 to your
    next Skill Check" (§9 adds it) and every row's Check is 3 higher with a "+3 Nudge" chip (the `traitParts` chip
    `main` draws). Trackers shows the same line under TOL. Used → the line and chips are gone, the audit says "Nudge
    used"; Undo → back. The Ask dialog's Nudge, while it waits, says it's still waiting and Apply is disabled.

## 11. Tests beyond the examples

- **Totality:** `interventions` and `intervene` on `{}`, `null`, a character with no archetype, `archetypeChoices` not
  an object, an orphan Origin, and (with `withData`) an `interventions` of junk: not an array, entries `null`, `7`,
  `{ id: 7 }`, `{ id: "x", tolCost: "4" }`, `tolCost: 0`, `-2`, `1.5`, `grants: "x"`, `cascade: 7`. Each returns `null`,
  skips the entry, or `{ ok:false }`, and never throws. `spellNumbers` and `spellcraft` with `context.intervention` of
  every junk type. `waitingInterventions`, `useIntervention` and `skillLine` with `trackers.interventions` of every junk
  type (not migrated: a string, `{}`, `[null, 7, { id: 7 }]`), and with `lasts: 7` or a `checkMod` with `skillsFrom:
  "every"` in `withData`: no throw, nothing added.
- **Hostile:** `hostileCharacter`'s TOL Spent payload can't make `intervene` write outside the tracker, and its
  `trackers.interventions` junk comes out of `migrate()` as §5's row says.
- **Voice:** every new string passes `voice.test.mjs`; the `flagNote`s never render (constraint 9).
- **No id in code:** extend AE5's guard test with `"aid"`, `"save"`, `"nudge"`, `"act"`, `"command"`.
- **Mutation-test each, and name the test that kills it:**
  - the past-zero test as `after <= 0`: example 3 (Act to zero);
  - Save's `always` ignored: example 3 (Save from TOL 15);
  - Aid's cost not taken from `tol.before`: example 4 (Duds 6's Cascade);
  - the AEQ54 refusal removed: example 4 (TOL 4) and example 8;
  - the seat gate removed: example 10;
  - Aid's grant read from Bound's own `grants`: example 5 (a cast without the tick moves);
  - `skillsFrom: "all"` naming no Skills: example 11 (every Skill +3);
  - the waiting source reading every Origin intervention's grants, not only stored ones: example 11 ("before" moves);
  - `useIntervention` not removing: examples 11 and 13;
  - AEQ60's refusal removed: example 11 (a second Nudge);
  - the waiting source reading entries with `known: false`: example 12 (the Book Arcanist adds +3);
  - the migrate step dropping orphans: example 12;
  - Used's seat gate removed: example 10.

## 12. Steps

1. `git submodule update --init private`, then `npm run test:fast` for the baseline.
2. Write examples 1–5, and show them failing. Build the data (keys, flag fields, `playerNote`s), `interventions`,
   `intervene`, `spellNumbers`' context, `spellcraft`'s spend and `applyCast`. Open FN (its §5 row, INDEX §2 line).
   Bump the game data. Run `test:fast`, and commit.
2b. Write examples 11 and 12, and show them failing. Bump the character schema to 0.40 with `newCharacter()`'s
   `trackers.interventions` and the `migrate()` step in the same commit. Build `waitingInterventions`,
   `useIntervention`, `intervene`'s stored entry and AEQ60's refusal, and `traitRows`' source and `skillsFrom: "all"`.
   Regenerate the sample (`node tools/sample-table.mjs`) and check `git diff samples/` is the schema stamp and the empty
   arrays only. Run `test:fast`, and commit.
3. Write examples 6–10 and 13, and show them failing **in the scratch worktree of `main`**, with the branch's test files copied
   in. Build the Ask button, the dialog, the cast tick, the waiting line and Used, `cascadePanelHtml`'s third case and
   `castLabel`. Run `test:fast`,
   `test:sheet` and `test:table`, and commit.
4. Write the §11 tests and do the mutation runs. Commit.
5. Bump the app (`npm run bump`). Add the CHANGELOG line, run `npm run changelog`, and paste the decision, its INDEX
   line, and the flag's row and line (Touches whole). Commit.
6. Check it in the dev preview (`shadows-dev-preview`), seeding a locked Bound Arcanist (`shadows.active.v1`, or the
   sample's Juno with TOL Spent edited):
   - Trackers at TOL 6: Ask your patron → Command → Apply → the Cascade's "add 8" → Undo.
   - Main's TOL popover at TOL 0: Ask your patron is there, Cast a spell isn't.
   - Cast Dart with Aid at TOL 6 and at TOL 4.
   - Nudge from Trackers: the Skills tab's line and every "+3 Nudge" chip; a weapon's attack unchanged; Used, then Undo.
   - Export the character, load it back: the Nudge still waits.
   - A Book Arcanist and a Vampire: no Ask button anywhere.
   - At 1280px and 375px, compare `scrollWidth` with `clientWidth` on Trackers with the dialog open.
7. **Commit, then run `npm run verify` in one foreground Bash call**, and read its exit code and `# fail` line. Put
   both in the PR. Never end a turn on a background verify (*Carried over*). Open the PR.

## 13. Stop and ask

- **Stop** if:
  - anything needs an archetype, Origin or intervention id in code;
  - Aid's Hits reach a cast without the tick, a Skill, or a book spell's card;
  - Nudge's +3 reaches an attack line, a cast, or a Skill when nothing waits;
  - anything needs a stored field beyond `trackers.interventions`, or a waiting entry for anything but a `lasts`
    intervention;
  - another branch has taken character schema 0.40 and its `migrate()` step conflicts with this one's (take the next
    number, and say so in the PR);
  - the sample's diff after regenerating is more than the schema stamp and the empty arrays;
  - AE2's, AE4's or AE5's fixture moves;
  - the mirror's 0411 table disagrees with the data's costs or Aid's +3;
  - the cast panel would roll Spellcraft at TOL 0 or below.
- **Not a stop:**
  - the version literals the three bumps move, and the sample's schema stamp;
  - `docs.test.mjs` asking for the decision's INDEX line or the flag's row and line;
  - tests that pin the cast panel's markup (`data-cast` fields) shifting by one row for the tick;
  - Trackers' generic Cascade panel also showing after an intervention past zero (§5 keeps it).

## 14. Close-out

- `close-the-session` for **Rule or shape**:
  - **STATE:** the magic row says AE5b is built, and what's next (AE6, waiting on Ken's potency table).
  - **Logs:** a log entry in `docs/log/2026.md`, and a row in `docs/log/shipped.md` (rebased on #470's if it merged).
  - **The plan:** its AE5b row marked built, with its PR. §6 gains AEQ52–AEQ62 with their answers, and AEQ7's row notes
    FN.
  - **INDEX:** the decision's line, the flag's §2 line, and the plan line's AE5b.
- **CHANGELOG** (player voice, for the voice pass):
  - "**Ask your patron.** A Bound Arcanist can spend TOL on Cosmic Intervention from Trackers or the TOL card: pick one,
    see what it costs, and Apply. Aid's +3 Hits can join a cast, and Nudge's +3 waits on your Skills until you mark it used. Past zero, the sheet
    tells you how to roll the Cascade."
- **PR title:** `AE5b: Cosmic Intervention's spend (Decision N)`. The body follows the template, with **Where the order
  didn't fit** and every new string as it renders.
- **Review checklist:**
  - Does an intervention write only TOL Spent, through `adjustPanelTracker`, plus Nudge's waiting entry, in one commit
    that Undo reverses?
  - Does Nudge's +3 reach every Skill's check while it waits, and never an attack line or a cast? Does Used clear it
    with Undo, and does the seat show the +3 without Used?
  - Is the schema bump in the same commit as its `migrate()` step, and does a waiting Nudge survive export and load?
  - Is the past-zero test `< 0`, and does Save Cascade above zero, once?
  - Does Aid's +3 reach only a cast with the tick, never a cast without it, a card, a Skill or another archetype?
  - Is Aid's cost taken before the roll, in the outcome line, the TOL arrow, the footer's refusal and `applyCast`?
  - Does any control draw for a character who can't use it (§9's last table)? Check Book, Blood, no Origin, a Vampire,
    a Custom with Uses magic, a draft and the seat sheet, in the preview, not only the tests.
  - Does the Cascade's instruction name the degree and show the flag's `playerNote`, and never the `flagNote`?
  - Is FN opened in all three places, and does every intervention name it?
  - Is the SCHEMA diff the new entry and the flag row only, with the Touches line whole and the entry under 350 words?
  - Did every `Decision N` and `FN` the build wrote get its number (`git grep -n "Decision N\b\|\bFN\b"` against `main`)?
  - At 375px, does the Ask dialog fit?

## 15. Handing it over

Use the two prompts in `WORK-ORDERS.md` with this order's path, `docs/plans/magic-glow-up/AE5b-cosmic-intervention.md`.
The traps:

- **Aid's +3 lives on the intervention, never on Bound's `grants`.** `grantSources` reads Bound's own `grants`, so +3
  there is +3 Hits on every cast a Bound Arcanist makes.
- **One writer.** The spend goes through `adjustPanelTracker`, never a direct write to `trackers.panel`.
- **Past zero is `< 0`.** To zero is Exhausted, not a Cascade (Act from TOL 6).
- **Save Cascades at any TOL, once.** Past zero it's still one Cascade, degree 10.
- **Aid is paid before the roll.** `spellcraft`'s `tol.before` starts after it, and it's refused at zero or below.
- **An intervention isn't a cast.** It doesn't move an Improvised count and isn't disabled by Exhausted.
- **No id in code.** Aid is found by its `spellMod` grants, Save by `cascade: "always"`, Nudge by `lasts`.
- **Nudge's grant reaches `traitRows` only while it waits.** Never put the interventions in `grantSources`: that would
  give every Bound Arcanist +3 on every Skill, always. The waiting source reads `waitingInterventions` (known entries).
- **The schema bump and its `migrate()` step go in one commit**, with `newCharacter()`'s field and the sample
  regenerated.
- **An orphan entry stays clearable.** It reads nothing, but Used is still drawn for it.
- **The seat never asks**, and a test seeds the state in which it would.
- **The flag's `playerNote` renders and its `flagNote` never does.**
- **Show the UI examples failing in a scratch worktree of `main`**, not by reverting your own files.
- **Verify in one foreground call, and read the exit code.**
- **Write the decision short.** Trim the prose, never the Touches.
