# Work order AE5b: Cosmic Intervention's spend

**Plan:** [magic-glow-up](../magic-glow-up.md), session AE5b. The plan's §1 ("the player rolls; the sheet reads", "the GM
runs the Cascade", "a modifier is data, never code"), its AE5b row and AE5's features table (Bound's last row), and
Ken's AEQ7, AEQ22 and AEQ43.

**Status:** drafted 2026-12-11 by Claude (Opus), as orchestrator (AE5's reviewer). **Not yet approved.** AEQ52–AEQ59
are open.
**Branch:** the builder's own, cut from `main`.
**Runs beside:** PR #470 (the flaky `tagbars` Z1 4 fix), still open. It touches `docs/log/2026.md` and
`docs/log/shipped.md` only. If it merges first, this order's log row and shipped row need a trivial rebase, with no
decision, flag or version conflict. Nothing else is open on these files. AE6 waits on Ken's potency table.
**Tier:** Rule or shape. A new engine writer and reader, a new context for `spellNumbers`, a changed outcome in
`spellcraft` and `applyCast`, data keys on the interventions, a flag, and new controls on Trackers, Main's TOL popover
and the cast panel.

**Carried over** from AE5 (PR #472), split as the review and the conductor found them:
- **The order's misses:**
  - **It froze the sample generator without reading its test.** §5 said not to change `tools/sample-table.mjs`, but
    `tests/sample-table.test.mjs:122` runs the wizard's `validate()` on every crew member, so the new "Choose an
    Origin." to-do failed Juno Park. Ken gave her Bound
    ([comment](https://github.com/kazamuki/Shadows-Character-Sheet/pull/472#issuecomment-7635481881)). **An order that
    adds a lock to-do says what the sample needs.** AE5b adds no to-do and nothing stored. §5 says what the sample does
    instead: it gives the examples a Bound Arcanist at TOL 4.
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
- **The data says it:** Aid's +3 is a `spellMod` grant on the intervention, Save's always-Cascade is a key, and every
  intervention carries F**N**'s flag and `playerNote`.
- **Nothing else moves:** a character without interventions computes exactly what it did, and no saved-file shape
  changes.

## 2. Tier, versions, numbers

- **Tier:** Rule or shape.
- **App** 0.96.0 → **0.97.0**: a minor, a capability. 0.96.0 is unreleased, so take the next minor over whatever
  `[Unreleased]` says when you build (`npm run bump`).
- **Game data** 0.64 → **0.65** (Decision 68): Aid's grant changes a Bound Arcanist's cast, and the interventions become
  a choice the sheet acts on.
- **Character schema: unchanged (0.39).** Nothing new is stored: the spend is TOL Spent, the existing tracker count.
  **Table and pack schemas: unchanged.**
- **Decision N**: the next free number on `origin/main` when built (342 at the pre-flight).
- **Flag F N**: the next free F-number when built (F57 the last at the pre-flight), opened per `CLAUDE.md`'s *Flags*
  (§3's row, the data's `flagged`, and INDEX §2's line). The order writes **FN**.

## 3. Decisions and the flag

Paste into `SCHEMA.md` §4 with N filled. Add its INDEX §3 line under the topic where 340 and 342 sit, after the last
line there. **Keep the Touches line whole.**

```
N. **A Bound Arcanist asks their patron from the sheet: an intervention spends its TOL cost in one commit, Aid's +3 Hits can join a cast, and past zero (Save always) the Cascade's instruction names a degree the flag stubs.**
     *2026-12-1? · Ken + Claude · Touches: interventions, tolCost, the intervention's grants, cascade "always", Engine.interventions, Engine.intervene, spellNumbers context intervention, spellcraft spend, applyCast, adjustPanelTracker, tol-spent, cascadePanelHtml, Ask your patron, Trackers' TOL panel, the TOL popover, the cast panel's Aid tick, castLabel, FN, AEQ7, AEQ22, AEQ43, AEQ52–AEQ59, AE5b*
     - **Decided:** An Origin's `interventions` are read by `Engine.interventions(ch)` and spent by `Engine.intervene(ch, id)`, which adds the `tolCost` to TOL Spent through the tracker's one writer. To zero leaves the caster Exhausted. Past zero, or for an intervention with `cascade: "always"`, a Cascade follows, and the sheet gives Decision 115's instruction with the TOL cost as its degree (FN). An intervention's `spellMod` grants join a cast through `spellNumbers`' `context.intervention`, and its cost is paid before the roll, so the cast is refused when the cost would leave no TOL to cast with. Nothing new is stored.
     - **Why:** AEQ43: the spend is its own session. The book calls it a voluntary Rupture and prints no degree past zero (AEQ7), so the sheet uses the cost and says it's unsettled. Aid is a cast modifier, so it rides the reader (AEQ22).
     - **Rejected:**
       - Recording only by hand on TOL Spent: no Cascade degree, and Aid never reaches the cast.
       - A stored log of interventions: nothing would read it; the audit line is the record.
       - The amount past zero as the degree: a Nudge from TOL 1 would be d10 + 1, below the table's 3 (106).
       - Aid paid after the roll, with the Rupture: an Exhausted Arcanist would be rolling Spellcraft.
     - **Replaces:** nothing. Extends 106 (a degree from a spend, not a Rupture), 115 (the instruction names it), 340 (a cast's context and its one commit) and 342 (the interventions it put in the data).
     - **Revisit if:** Deighton rules FN, or the book gives Nudge's +3 or Aid's Essence Check a number the sheet reads.
     - **Built:** app 0.97.0, game data 0.65, no schema move, PR #…, log 2026-12-…
```

**The flag**, a new row in `SCHEMA.md` §5's table (owner Deighton, not blocking), with its INDEX §2 line:

> **FN — What does a Cosmic Intervention past zero set off, and when is Aid paid?** 0411: "Spending past zero triggers
> a Cascade", and Save: "A Cascade immediately follows, regardless of your current TOL." The Cascade Table reads 1d10 +
> a Rupture's degree (0480, Decision 106), and a spend isn't a Rupture. Three questions: **(a)** the degree of a Cascade a
> spend sets off; **(b)** whether Save Cascades at any TOL, and at what degree; **(c)** whether Aid's +3 Hits can join
> your own Spellcraft roll when its cost takes you to zero (an Exhausted Arcanist can't Spellcraft). Stubbed (Decision
> N): (a) the TOL cost, so d10 + 2 for a Nudge; (b) always, at d10 + 10, and one Cascade, not two, past zero; (c) no:
> the cast panel's Aid is refused when it would leave you at zero or below.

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

| # | Question | Default |
|---|---|---|
| AEQ52 | Where does a Bound Arcanist ask? | **"Ask your patron" on Trackers' TOL panel and in Main's TOL popover**, opening one dialog with the interventions. Aid is also a tick in the cast panel. **Alternative:** Trackers only |
| AEQ53 | What's written? | **TOL Spent only**, through its one writer, and the audit line ("Cosmic Intervention: Command (TOL −8) · Cascade"). No schema bump. **Alternative:** a stored list of interventions asked, for a GM to read back |
| AEQ54 | Aid in your own cast, when its 4 TOL takes you to zero or below | **Refused, with a reason**: by the book's words Aid is paid before the roll, and at zero you're Exhausted and can't Spellcraft. Juno (TOL 4) can't Aid her own cast; she can still ask for Aid for an ally from Trackers. **Folded into FN as (c)** for Deighton. **Alternative:** Aid's cost is paid with the Rupture after the roll, so any Arcanist with TOL left can take it |
| AEQ55 | Can an Exhausted Arcanist ask? | **Yes.** The book stops Spellcraft at zero, not the patron, and every spend from zero is past it, so it Cascades. Save at TOL 0 is the case the book describes. **Alternative:** refuse every intervention at zero but Save |
| AEQ56 | Is an intervention a Rupture for an Improvised spell's count (AE1's Rupture −1)? | **No.** It isn't a cast, so no count moves. A cast with Aid moves the count by its own outcome, as any cast does |
| AEQ57 | Nudge, Act and Command | **The sheet records the spend and shows the effect as the book prints it.** Nudge's +3 to the next Skill Check isn't applied to any Skill line: the book says "next", which the sheet doesn't track. **Alternative:** Nudge's +3 as a one-shot Skill bonus, a shape of its own (a W) |
| AEQ58 | Pick, then Apply, or one press? | **Pick, then Apply**, as the cast panel does: the dialog shows "TOL 4 → −4. A Cascade follows." before anything is written, since crossing zero can't be taken back at the table. **Alternative:** one press per intervention, with Undo |
| AEQ59 | The seat sheet | **Never draws "Ask your patron" or the Aid tick.** A seat isn't the player's to spend for (AE5's rule for the Origin picker). **Alternative:** drawn, disabled, as other seat controls are |

## 5. The assumption sweep

Each row was found by grepping its readers at `77a79e0`.

| What | Today (where) | After |
|---|---|---|
| The interventions' data | `{ id, name, tolCost, effect }` × 5 on Bound (`shadows-data.js`, the Arcanist's `origin.options`); read only by `originBodyHtml`'s table (`shared.js`) | Aid gains `grants: [{ type:"spellMod", to:"hits", amount:3 }]`. Save gains `cascade: "always"`. Each gains `flagged: true`, `flagNote` naming FN, and a `playerNote` (§8). The card's table is unchanged |
| **The data-key guard** (Decision 135, `engine.test.mjs`) | Every key read | `grants` and `cascade` on an intervention are read by `interventions()`. `flagged`, `flagNote` and `playerNote` are read where every flag is (`flagHtml` reads `playerNote`) |
| **The flag guard** (`docs.test.mjs:109`) | Every `flagged: true` object names an open F | The five interventions name FN; §5's table gains FN's row; INDEX §2 its line |
| **`grantSources`** (`engine.js:300`) | Pushes the chosen Origin as `def`, whose `grants` count | **Unchanged.** The interventions' `grants` are nested under `interventions`, never on Bound's own `grants`, so they reach nothing unless `context.intervention` asks. **Trap:** Aid's +3 on Bound's `grants` would add +3 Hits to every cast (§15) |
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
| `samples/dead-air.shadows-table.json` | Juno Park: Bound, TOL 4, six book spells | **Unchanged** (no stored shape moves, nothing new to validate). Examples may build on her: her TOL 4 is the AEQ54 case |
| AE2's, AE4's, AE5's fixtures | Pin numbers for characters without interventions | Unchanged. If any fails, that's a stop (§13) |
| **The read-once guard** | No new `.tn` or `.th` read | None added. `interventions()` reads `tolCost` and `grants`, never a spell's TN or TH |
| **The archetype-id guard** | No archetype or Origin id in code | No `"bound"`, `"aid"`, `"save"` or other intervention id in `src/engine` or `src/ui`: Aid is found by its grants, Save by `cascade: "always"` |

**The thresholds a spend can push TOL across.** AE3's lesson: name each one, and test each one.
- **To exactly zero:** Exhausted, no Cascade (Act from TOL 6). The past-zero test is `after < 0`, never `<= 0`.
- **Past zero:** a Cascade at the cost's degree (Command from TOL 6 → −2, degree 8).
- **From zero:** every spend Cascades (Nudge at TOL 0 → −2, degree 2).
- **Save above zero:** a Cascade anyway, degree 10 (Save from TOL 15 → 5).
- **Save past zero:** one Cascade, degree 10, not two.
- **Aid in a cast to exactly zero:** refused (Juno, TOL 4). From TOL 5: allowed, the roll starts at TOL 1.
- **Aid, then a Rupture past zero:** the cast's own Cascade, at the Rupture's degree (TOL 6, Aid → 2, Rupture 3 → −1).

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

- **Nudge's +3 on the next Skill Check**, "force a reroll", "recharge a Talisman": text (AEQ57).
- **Aid on an Essence Check or for an ally**: the spend is recorded from the Ask dialog; the +3 is the table's.
- **Act, Command and Save's effects**: the GM's.
- **Any change to the Cascade Table, the Aberration picker or Decision 115's flow.**
- **A stored record of interventions** (AEQ53's default).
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
  "flagged": true, "flagNote": "FN: …", "playerNote": "…" }
```

- `grants` uses the existing `spellMod` shape (`spellModOk`). No filter: Aid is "+3 automatic Hits on … a Spellcraft
  roll", any spell.
- `cascade` is `"always"` or absent (absent: only past zero).
- **Pin it to the book:** a test reads `0411_Arcanist.md`'s table and checks each `tolCost`, and Aid's `+ 3` against its
  grant's amount (*How exact to be*).
- **The `playerNote`s, for the voice pass:** Nudge, Aid, Act, Command: "The book doesn't say yet how big a Cascade a
  patron's price sets off. The sheet adds the TOL you spent; your GM has the last word." Save: "The book says Save
  always sets off a Cascade. How big isn't settled; the sheet adds 10, and your GM has the last word." Aid adds: "Aid
  is paid before you roll, so it needs TOL left over to cast with."

**Character:** no change. A spend is TOL Spent (`trackers.panel["tol-spent"]` through `panelStore`). No `migrate()`
step.

**Engine** (total: bad input gives `null`, `[]` or `{ ok:false, why }`, never a throw):
- **`Engine.interventions(ch)`**: `null` when the chosen Origin (`originChosen`, not an orphan) has no usable
  `interventions`, or there is no TOL tracker (`tolLeft`). Otherwise `{ tol: { max, spent, left }, list: [ { id, name,
  tolCost, effect, hits, after, cascade, note } ] }`:
  - an entry is usable when it has a non-empty string `id`, a `name` and a whole-number `tolCost` from 1; others are
    skipped;
  - `hits`: the sum of its `spellMod` grants `to: "hits"` (0 when none), the number the cast tick shows;
  - `after`: `left − tolCost`;
  - `cascade`: `{ degree: tolCost, always: true|false }` when `after < 0` or `cascade === "always"`, else `null`;
  - `note`: its `playerNote` when `flagged`, else `""`.
- **`Engine.intervene(ch, id)`**: spends `tolCost` with `adjustPanelTracker(ch, panelId, tolCost)`. Returns `{ ok:true,
  id, name, cost, tol: { before, after }, cascade: { degree, always } | null }`. Refuses, writing nothing:
  - no interventions: "Only a patron intervenes." (for the voice pass);
  - an id not in the list: "Pick from the list.".
  It doesn't check Exhausted (AEQ55), and doesn't check the lock or the seat: the UI decides who may call it.
- **`spellNumbers`** as §5's row; **`spellcraft`** and **`applyCast`** as §5's rows.
- Export `interventions` and `intervene` beside the Origin readers, and add `interventions` to `engine.test.mjs`'s list
  of total readers.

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
- the five `playerNote`s, and the audit lines.
- **Count words:** "1 TOL" is right ("TOL" has no plural). Any count that can be 1 says the singular (the build's
  miss, *Carried over*).

**Where things land**

| Press | What's written | Audit line (`commit` kind) | Focus after |
|---|---|---|---|
| Ask your patron | Nothing | — | The dialog's first intervention |
| Pick an intervention | Nothing (the draft) | — | Stays on it |
| Apply, no Cascade | TOL Spent + cost | `"tracker"`, "Cosmic Intervention: Nudge (TOL −2)" | The Ask button that opened it (Trackers' or the popover's), else Main's TOL card |
| Apply, a Cascade | TOL Spent + cost | `"tracker"`, "Cosmic Intervention: Command (TOL −8) · Cascade" | The dialog's Record button |
| Undo | TOL Spent back | — | The toast's own |
| Cast panel: tick Aid | Nothing (the draft) | — | Stays on the tick |
| Cast panel: Apply with Aid | TOL Spent + 4, then the Rupture's degree, the count, a hold | `"cast"`, "Dart: Aid (TOL −4) · Manifest" | As AE3's cast |
| Cast panel: Apply refused (AEQ54) | Nothing | None; the footer says why | Stays |

**Who sees each control** (AE4's carry-over)

| Control | Drawn for | Never for |
|---|---|---|
| "Ask your patron" (Trackers, TOL popover) | A **locked** character whose chosen Origin has usable `interventions` (Bound today), on their own sheet, Exhausted or not | An Arcanist with no Origin, Book, Blood, an orphan Origin, every other archetype (a Custom with Uses magic included), a draft, the seat sheet |
| The Ask dialog's Cascade line and note | An intervention that would take TOL past zero, or Save | One that leaves TOL at zero or above (but Save) |
| The cast panel's Aid tick | The same characters, for each intervention with Hits | The same "never", and an intervention without Hits (Nudge, Act, Command, Save) |
| Bound's card table | Unchanged (AE5) | Unchanged |

## 10. Worked examples, as named tests

Write these first and show each failing on `main`, or say why it already passes. **Show them failing in a scratch
worktree of `main`** with its own `npm ci` and the branch's test files copied in. Read the costs and the +3 from the
data, never by hand. **Each UI example reads an element `main` already draws or one §9 adds, and says which**
(*Carried over*).

1. `engine.test.mjs`, **"AE5b: the data holds 0411's interventions, Aid's Hits and Save's Cascade, each flagged"**: reads
   `0411_Arcanist.md`'s table. Each `tolCost` equals the book's (2, 4, 6, 8, 10). Aid's grant amount equals the book's
   "+ 3". Save has `cascade: "always"`, and no other does. All five are `flagged` with a `flagNote` naming the flag.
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
   Vampire and a Custom with Uses magic: no "Ask your patron" on Trackers or in the TOL popover, and no Aid tick in a
   cast panel that opens (the Arcanists').
10. `smoke-table-sheet.test.mjs`, **"AE5b: the seat sheet never asks the patron"**: a seat's Bound Arcanist, on its
    Trackers and Main: no "Ask your patron". Seeded so the button would draw on the player's own sheet (locked,
    Bound, TOL tracker present).

## 11. Tests beyond the examples

- **Totality:** `interventions` and `intervene` on `{}`, `null`, a character with no archetype, `archetypeChoices` not
  an object, an orphan Origin, and (with `withData`) an `interventions` of junk: not an array, entries `null`, `7`,
  `{ id: 7 }`, `{ id: "x", tolCost: "4" }`, `tolCost: 0`, `-2`, `1.5`, `grants: "x"`, `cascade: 7`. Each returns `null`,
  skips the entry, or `{ ok:false }`, and never throws. `spellNumbers` and `spellcraft` with `context.intervention` of
  every junk type.
- **Hostile:** `hostileCharacter`'s TOL Spent payload can't make `intervene` write outside the tracker.
- **Voice:** every new string passes `voice.test.mjs`; the `flagNote`s never render (constraint 9).
- **No id in code:** extend AE5's guard test with `"aid"`, `"save"`, `"nudge"`, `"act"`, `"command"`.
- **Mutation-test each, and name the test that kills it:**
  - the past-zero test as `after <= 0`: example 3 (Act to zero);
  - Save's `always` ignored: example 3 (Save from TOL 15);
  - Aid's cost not taken from `tol.before`: example 4 (Duds 6's Cascade);
  - the AEQ54 refusal removed: example 4 (TOL 4) and example 8;
  - the seat gate removed: example 10;
  - Aid's grant read from Bound's own `grants`: example 5 (a cast without the tick moves).

## 12. Steps

1. `git submodule update --init private`, then `npm run test:fast` for the baseline.
2. Write examples 1–5, and show them failing. Build the data (keys, flag fields, `playerNote`s), `interventions`,
   `intervene`, `spellNumbers`' context, `spellcraft`'s spend and `applyCast`. Open FN (its §5 row, INDEX §2 line).
   Bump the game data. Run `test:fast`, and commit.
3. Write examples 6–10, and show them failing **in the scratch worktree of `main`**, with the branch's test files copied
   in. Build the Ask button, the dialog, the cast tick, `cascadePanelHtml`'s third case and `castLabel`. Run `test:fast`,
   `test:sheet` and `test:table`, and commit.
4. Write the §11 tests and do the mutation runs. Commit.
5. Bump the app (`npm run bump`). Add the CHANGELOG line, run `npm run changelog`, and paste the decision, its INDEX
   line, and the flag's row and line (Touches whole). Commit.
6. Check it in the dev preview (`shadows-dev-preview`), seeding a locked Bound Arcanist (`shadows.active.v1`, or the
   sample's Juno with TOL Spent edited):
   - Trackers at TOL 6: Ask your patron → Command → Apply → the Cascade's "add 8" → Undo.
   - Main's TOL popover at TOL 0: Ask your patron is there, Cast a spell isn't.
   - Cast Dart with Aid at TOL 6 and at TOL 4.
   - A Book Arcanist and a Vampire: no Ask button anywhere.
   - At 1280px and 375px, compare `scrollWidth` with `clientWidth` on Trackers with the dialog open.
7. **Commit, then run `npm run verify` in one foreground Bash call**, and read its exit code and `# fail` line. Put
   both in the PR. Never end a turn on a background verify (*Carried over*). Open the PR.

## 13. Stop and ask

- **Stop** if:
  - anything needs an archetype, Origin or intervention id in code;
  - Aid's Hits reach a cast without the tick, a Skill, or a book spell's card;
  - an intervention needs a new stored field (AEQ53's default says none);
  - AE2's, AE4's or AE5's fixture moves;
  - the mirror's 0411 table disagrees with the data's costs or Aid's +3;
  - the cast panel would roll Spellcraft at TOL 0 or below.
- **Not a stop:**
  - the version literals the two bumps move;
  - `docs.test.mjs` asking for the decision's INDEX line or the flag's row and line;
  - tests that pin the cast panel's markup (`data-cast` fields) shifting by one row for the tick;
  - Trackers' generic Cascade panel also showing after an intervention past zero (§5 keeps it).

## 14. Close-out

- `close-the-session` for **Rule or shape**:
  - **STATE:** the magic row says AE5b is built, and what's next (AE6, waiting on Ken's potency table).
  - **Logs:** a log entry in `docs/log/2026.md`, and a row in `docs/log/shipped.md` (rebased on #470's if it merged).
  - **The plan:** its AE5b row marked built, with its PR. §6 gains AEQ52–AEQ59 with their answers, and AEQ7's row notes
    FN.
  - **INDEX:** the decision's line, the flag's §2 line, and the plan line's AE5b.
- **CHANGELOG** (player voice, for the voice pass):
  - "**Ask your patron.** A Bound Arcanist can spend TOL on Cosmic Intervention from Trackers or the TOL card: pick one,
    see what it costs, and Apply. Aid's +3 Hits can join a cast. Past zero, the sheet tells you how to roll the
    Cascade."
- **PR title:** `AE5b: Cosmic Intervention's spend (Decision N)`. The body follows the template, with **Where the order
  didn't fit** and every new string as it renders.
- **Review checklist:**
  - Does an intervention write only TOL Spent, through `adjustPanelTracker`, in one commit that Undo reverses?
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
- **No id in code.** Aid is found by its `spellMod` grants, Save by `cascade: "always"`.
- **The seat never asks**, and a test seeds the state in which it would.
- **The flag's `playerNote` renders and its `flagNote` never does.**
- **Show the UI examples failing in a scratch worktree of `main`**, not by reverting your own files.
- **Verify in one foreground call, and read the exit code.**
- **Write the decision short.** Trim the prose, never the Touches.
