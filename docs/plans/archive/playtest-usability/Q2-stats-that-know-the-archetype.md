# Work order Q2 — Stats that know the archetype, and the wizard's minors

**Plan:** [playtest-usability](../playtest-usability.md), session Q2. Findings **PT2** and **PT4** of
[the 2026-12-03 audit](../../../audits/2026-12-03_playtest-usability-audit.md): the subtype minimums that bite a step after
the points are spent, and five small wizard faults.

**Status:** drafted 2026-12-04 by Claude (Opus), Q1's reviewer, at the conductor's request. Ken answered QQ17–QQ20 (§4)
the same day: **all Default**. **Approved by Ken 2026-12-04**, in the conductor's session ("All Default, approved").
**Branch:** the builder's own, cut from `main` once this order has merged.
**Runs beside:** nothing. Ken works the plan in order (QQ3). Q3 follows.
**Impeccable:** `/impeccable clarify the Stats step for a learner choosing stats before an archetype`, then
`/impeccable harden the Archetype step's fix for a subtype's minimums`. The pre-flight below is both passes' analysis.
The builder doesn't run them again.

**Carried over from Q1** (PR #431):
- *The order's misses.*
  - It never decided whether the chips take Tab stops. QQ15 covered − and +. Ken ruled the chips out in review.
  - It didn't say what Enter does on an invalid typed value.
  - It asked for the count "in the dev preview" with no fallback, and a jsdom replay is what got done.
  - It didn't warn that a redraw refocuses the field (`keepPlace` inside `renderMain`, `app.js:198`) *before*
    `bindMain` binds focus handlers.
  - It didn't warn about the ledger's 350-word cap on an entry (`docs.test.mjs`), which failed CI.
- *The build's misses.*
  - Two must-fixes only showed with real clicks in the preview: the deferred commit's redraw landing between a
    mousedown and its mouseup, and a chip skipping J3's `dirtyField` guard.
  - A `sed` rewrote unrelated tests (P19 10, P20a 5).
  - The count was left unmeasured until it had been asked for twice.
  - The full verify wasn't re-run before every push.
- *What this order does about them.* Every control it adds is bound so a redraw can't drop it (§9, the trap in
  §15). Its checks with real clicks are review-checklist items, not "if time". It lists what jsdom can't show. Its
  decision is drafted under the cap (§3, 251 words). §12 runs the full verify before **every** push and forbids bulk
  edits across tests.
- *Code Q2 shares with Q1.* The Stats step's steppers, `typedCommit`/`commitTyped`, `freshKey`, the select in
  `bindMain`, `dirtyField` and `refreshNav`. A new button that sits beside a stepper follows J3's pattern (§9).

**Pre-flight:**
- **The commit is `97f5f62`.** It is `main` after #431: app 0.86.0 under `[Unreleased]`, last decision 332, last
  QQ16.
- **The tier stays Rule or shape (light).** Decisions 274–277 (E1b) don't decide a fix-it. 276 decided the panel
  and the card's demand line, 274 the issue list's tone. A button that changes a character from the issue list is a
  behaviour someone could have chosen otherwise, and so is a new shape on `validate()`'s output (§8). So this order
  numbers one decision. PT4's five minors are *Fix* work inside it.
- **Decision 276 already built half of PT2.** It is worth saying, because the audit reads as if none of it exists:
  - The Stats step has a closed panel, "Which archetype choices need minimum stats" (`demandsHtml`,
    `wizard.js:303`). It lists each subtype's demands, marked met or short. With an archetype chosen, it shows only
    that one's subtypes, open.
  - Each subtype's card says what's short before it's picked: "requires BOD 8 (you have 7), COOL 7 (you have 6)"
    (`specReqHtml`, `wizard.js:317`).
  - 276 *rejected* disabling a subtype the stats don't meet, which is QQ6's default, so QQ6 changes nothing.
  - What's missing is (a) the other archetypes and (b) a way out once a subtype is picked.
- **Only Professional has minimums, in the data and in the book.** Eight subtypes carry `requires.stats`. Arcanist,
  Vampire and Werewolf have **Focus Stats** (`campaignPowerScaling.focusStats`: INT·COOL·EMP, BOD·REF·MOB, BOD·REF·MOB),
  which is where their Focus Stat bonus goes on the Archetype step, past 10. The CRB has no other minimums (`0411`,
  `0413`, `0414`: "The Focus Stats for the … are …"). So "every archetype's minimums" means Professional's
  minimums plus everyone's focus stats. No rules question arises, and no flag is needed.
- **The CRB on the minimums** (`0412`, *Required Stats*): a subtype is chosen "as your intended path; you'll confirm
  it after assigning stats". So the gate is real, and so is raising stats after the pick. The fix-it raises the
  *base* stats, which is the Stats step's own spend.
- **Probes on `main`** (the worked examples' "before"):
  - Street Level, Professional · Enforcer, stats BOD 7 · REF 7 · MOB 6 · INT 6 · TECH 5 · COOL 6 · MAG 3 · EMP 5.
    That spends 39 of 45 points, leaving 6. `validate("archetype")` returns four errors: "Enforcer requires BOD 8 (you
    have 7)." and "Enforcer requires COOL 7 (you have 6)." (both wrong-entry errors), plus two to-dos for the
    Focused Skill pick and the Natural Advantage ranks. The nav reads **"4 to fix first"**, which is the audit's
    trap. BOD 7→8 costs 2 and COOL 6→7 costs 2, so the pool can pay both: one press can fix it.
  - The same build with 2 points left (TECH 6, MAG 5, EMP 6): the pool pays for BOD and not COOL.
  - `checkPrereqs` (`engine.js:3815`) reads `statValue`, which is base + archetype bonus + CP Boosts + IPE +
    adjustments. A Professional has no Stat Bonus roll, so the base or a CP Boost on step 7 are its only ways up.
  - `raiseStatsToFloor` (`engine.js:1053`, Stats' **Set all to 4**) raises base stats in stat order, one point at a
    time while `nextStatCost` fits the pool, and returns `{ok, raised, short}`. Its binder (`wizard.js`, `[data-stat-floor]`)
    writes `S.statNote`, redraws, puts focus on the pool line if the button greys out, and announces.
  - The issue list is `wizIssuesHtml` → `issuesHtml` (`shared.js:1628`), plain `<li>` text. **`refreshNav`
    (`wizard.js:1371`) replaces `#wiz-issues` in place after every `oninput`, and binds nothing.** A button bound in
    `bindMain` loses its handler the first time a roll field or a picks field is typed into.
  - PT4, one by one:
    - `validate` writes `` `Choose a ${label}.` `` (`engine.js:6694`, `3747`), so an Arcanist reads "Choose a
      Aberration."
    - Ambidextrous's `description` and its rule grant's `ruleText` are the same sentence, and Decision 231 draws a
      rule row's text as a tag under the description. It's the only entry where the two are identical (Stunt Rider's
      description *contains* its tag, which is fine).
    - Toggles named only by their text: the subtype's "Select"/"Choose"/"Selected"/"Chosen" (`wizard.js:362`, `365`,
      without `aria-pressed` either), the Focused Skill picker's "Choose"/"Chosen"/"Remove" (`shared.js:1669`, which
      the sheet's dialog shares, Decision 273), the option picks' "Choose"/"Chosen" (`wizard.js:476`) and the starting
      spells' "Remove" (`wizard.js:789`).
    - `expertHintHtml` (`shared.js:1189`) shows its hint while Expert mode is *off*, by design (Decision 234: until
      the toggle is first pressed). Its words, "Folds each entry to its name and cost. Tap ? to read one.", read
      as if folding were already on, and the ? buttons it names exist only in Expert mode.
    - A custom power costs `powerRankCost()`, 5 CP. With 2 CP left, the wizard's line says "No Character Points
      left." (`wizard.js:770`, the gate at `1349`), and so does the engine's `why` in three places (`engine.js:5038`,
      `5258`, `5622`). Each test pinning those words uses 0 CP left.

---

## 1. Goal and Done when

A learner who spends their stats before choosing an archetype sees, on Stats, what every archetype will ask of them.
Once a subtype they're short for is picked, one press raises the stats to meet it. The wizard's small words are
right, and its toggles say what they pick.

**Done when:**
- Stats' panel lists every archetype's Focus Stats beside the Professional subtypes' minimums, and with an archetype
  chosen it lists that archetype's, Vampire's included (today Vampire gets no panel).
- A subtype's card marks a short stat as a problem, not as a price.
- The Archetype step's issue list has **Raise to meet the minimums** while a chosen subtype's stat demand is unmet. One
  press raises the base stats as the Stats steppers would and says what it did. If the pool is short, it says what's
  still short (QQ17).
- The plan's case: Enforcer with BOD 7 and COOL 6 and 6 points left goes from "4 to fix first" to "2 left to do" in
  one press.
- PT4's five minors are fixed, each by a named test.
- Every new control works in the dev preview with real clicks, after a redraw and after `refreshNav`.

## 2. Tier, versions, numbers

- **Tier:** Rule or shape (light).
- **App:** a minor bump, the next after `main`'s: 0.86.0 → **0.87.0** today, a new capability. **No** character,
  table or pack schema move. **Game data:** no bump (Decision 68). The one data edit is a rule tag's wording (QQ20),
  and no computed value or choice moves.
- **Decision:** one, **N**, the next free number on `main` when it's built (§3).
- **CHANGELOG:** under `[Unreleased]`. The release waits for the plan (QQ2).

## 3. Decisions

N. **The Stats step names every archetype's focus stats; a chosen subtype's unmet minimums have a one-press fix.**
     *<date> · Ken + Claude · Touches: demandsHtml, appCopy.demandsTitle, campaignPowerScaling.focusStats, specReqHtml,
     validate, an issue's `fix`, wizIssuesHtml, refreshNav, raiseStatsToRequirements, raiseStatsToFloor, Decision 274,
     Decision 276, PT2*
     - **Decided:** Stats' panel lists each archetype's Focus Stats beside the subtypes' minimums, or only the
       chosen archetype's. A subtype card marks a short stat as a problem. An unmet stat demand's error carries
       `fix: "stats"`, and wherever the issue list shows one (Archetype, Review), **Raise to meet the minimums**
       raises the base stats in stat order as the steppers would, while the pool pays. It never lowers a stat, and
       it names whatever is still short.
     - **Why:** the critique's learner spent their points, chose Enforcer and met "4 to fix first" with no way out but
       back. 276 brought the demands forward; this brings the fix forward too.
     - **Rejected:**
       - Moving Archetype before Stats: the book's order (276).
       - Disabling a subtype the stats don't meet: the player may mean to raise them (276, QQ6).
       - Taking points back from stats the subtype doesn't need: the app would be choosing the build (QQ17).
       - Raising with CP Boosts: they're step 7's spend.
     - **Replaces:** nothing. Extends 276 (the panel and the card) and 274 (an issue may carry a fix).
     - **Revisit if:** a demand comes to depend on something other than stats, or players press the fix and then
       re-spend on Stats anyway.
     - **Built:** app <version>, PR <n>, log entry <date>.

*(About 260 words with **Built** filled in, against the ledger's cap of 350: the build adds its date and **Built**, and nothing more.)*

## 4. Questions for Ken

The plan's QQ6 (a subtype you don't qualify for) is answered: Default, still pickable and marked. Decision 276 built
that, and this order only changes how the mark looks. These four are new, from the pre-flight.
**Answered by Ken, 2026-12-04: all four Default.**

- **QQ17: When the pool can't pay for the minimums.** **Default:** the fix raises what the pool pays for, in stat
  order, and says what's still short ("COOL is 1 short of 7: lower another stat on Stats to make room"). It never
  lowers a stat. **Alternative:** it takes points back from the stats the subtype doesn't ask for, highest first, so
  one press always meets the minimums. The app would then be choosing part of the build.
- **QQ18: Where the fix shows.** **Default:** wherever the unmet demand shows as an issue, which is the Archetype
  step's list and Review's (the same function draws both). **Alternative:** Archetype only.
- **QQ19: The panel on Stats before an archetype is chosen.** **Default:** it stays closed, as 276 has it. The
  critique found the panel; what it faulted was the panel listing Professional only. **Alternative:** it opens by
  default. That would take about 12 lines above the nav on every visit to Stats.
- **QQ20: Ambidextrous's line, printed twice.** **Default:** its rule tag becomes "Called Shot with either hand."
  The rule doesn't change, only its tag wording, and a guard makes sure no rule tag repeats its description. (231's rule
  lines were signed off by Ken, Deighton and Scott, so the new wording is asked here.) **Alternative:** the app leaves
  off a tag identical to its description. In Expert mode, which folds the description, Ambidextrous would then show
  nothing at all.

## 5. The assumption sweep

| What changes | True today, where | True after | Readers that care |
|---|---|---|---|
| Stats' panel | Professional's subtypes only, closed before an archetype (`demandsHtml`, `wizard.js:303`). No panel for an archetype without `requires.stats` | adds a line per archetype with `campaignPowerScaling.focusStats`: "Arcanist · Focus Stats INT, COOL, EMP". With one chosen, its lines only. A Vampire gets a panel | `S.demandsOpen` (keeps it open through a redraw); the 276 tests (`smoke-wizard-expert.test.mjs:680–710`); Expert mode doesn't fold the panel; `appCopy.demandsTitle`, which now names more than minimums (§9) |
| The subtype card's demand | an unmet stat is plain `.cost` (gold, the price colour); met is `.cost.grant` (`specReqHtml`, `wizard.js:317`; CSS `275–276`) | an unmet stat takes the problem style (`.cost.over`'s, `shadows.css:839`), and the words stay "requires BOD 8 (you have 7)" | the 276 test pins `(you have N)`; `rules.test.mjs:1047` pins the validate line, which is unchanged |
| A stat demand's error | `{level:"error", msg}` (`validate`, `engine.js:6727–6730`) | the same, plus `fix: "stats"` on an error from a `requires.stats` entry, and only there | `navErrors`, `wizWhyHtml`, `refreshNav`, the rail's flag (`wizard.js:18`) all read `level`/`todo` and ignore an extra key; `issuesHtml` is shared with the sheet and GM mode, which never get a `fix` |
| The issue list | text only, redrawn in place by `refreshNav` with nothing rebound | `wizIssuesHtml` draws one **Raise to meet the minimums** button after the first `fix:"stats"` issue | **`refreshNav`**: the button must work after it (delegated on `#main`, or `refreshNav` binds it); Review's list is the same function; `wizWhyHtml`'s link to `#wiz-issues` |
| Raising stats | `raiseStatsToFloor(ch)` only | the loop is factored into one helper both call. `raiseStatsToRequirements(ch)` raises each short stat's **base** by (need − `statValue`), capped by `statAtCap`, while `nextStatCost` fits | the P4 tests (`engine.test.mjs:2907–2960`, `smoke-wizard-steps.test.mjs:885–915`) pin Set all to 4 and must pass untouched; `statPool`/`statSpent`; `checkPrereqs` (reads `statValue`, so a raise of the base meets it) |
| "Choose a {label}." | `engine.js:6694`, `3747` | "an" before a vowel sound: "Choose an Aberration." | every `validate` test reading these lines (grep `Choose a `); the voice test |
| Ambidextrous's tag | `ruleText` = `description` (data, the advantage's `grants`) | "Called Shot with either hand." (QQ20) | `effectTagsFor` (Decision 231) draws it on the CP step, the Natural Advantages panel and the Character tab; Expert mode shows tags without the prose; the 231 sign-off page's line |
| Toggle names | text only (`wizard.js:362`, `365`, `476`, `789`; `shared.js:1669`) | `aria-label` "Select Enforcer", "Choose Rifles", "Remove <spell>"; the subtype's toggle gets `aria-pressed` | **`keepPlace` keys a twin by `data-*` only**, so `aria-label` doesn't move focus; the sheet's Focused Skill dialog (Decision 273) shares `focusedPickHtml`; tests that click by text |
| The Expert hint | "Folds each entry to its name and cost. Tap ? to read one." (`appCopy.expertHint`) | says what the mode does, not that it's on (§9) | `expertHintHtml` and Decision 234 (when it shows); the voice test |
| A custom power short of CP | "No Character Points left." while 1–4 CP remain (`wizard.js:770`, gate `1349`; `engine.js:5038`, `5258`, `5622`) | 0 left: unchanged. 1–4 left: "A power costs 5 CP; 2 left." | `engine.test.mjs:5882`, `8038`; `smoke-sheet-progression-spend.test.mjs:297` (all use 0 left, so all unchanged) |

## 6. Read first

- `CLAUDE.md`: *Hard constraints* (store inputs; the engine never touches the DOM; ids immutable), *Change tiers*,
  *Decisions* (the 350-word cap).
- **Decisions 276** (the panel and the card), **274** (an issue's tone and the nav's count), **162** (steps warn,
  Review blocks), **231** (rule tags), **234** (the Expert hint), **273** (the sheet's Focused Skill dialog), **164**
  (`keepPlace`), **314** and **332** (the typed stepper, select on focus).
- `wizard.js`: `renderStats`, `demandsHtml`, `specReqHtml`, `renderArchetype`'s subtype block, `wizIssuesHtml`,
  `wizWhyHtml`, `refreshNav`, the `[data-stat-floor]` binder. `engine.js`: `raiseStatsToFloor`, `checkPrereqs`,
  `validate`'s archetype block, `effectTagsFor`. `shared.js`: `issuesHtml`, `focusedPickHtml`, `expertHintHtml`.
- `private/crb/0412_Professional.md`, *Required Stats*; `0411`, `0413`, `0414` for the focus stats.

## 7. Out of scope

- Moving Archetype before Stats, or disabling an unmet subtype (276).
- Raising stats with CP Boosts, or by lowering other stats (QQ17's alternative, unless Ken picks it).
- The Çredits roll (Q3). Anything on the sheet beyond the shared Focused Skill toggle's name.
- Rewording any other rule tag, or any other `validate` line than the two "Choose a" sites.

## 8. The shapes

- `Engine.raiseStatsToRequirements(ch)` → `{ok:false, why}` when there's no stat pool yet ("Enter your Stat Point
  roll first.", as `raiseStatsToFloor`), or when no chosen option has an unmet stat demand. Otherwise
  `{ok:true, raised:[{id, from, to}], short:[{id, need, have}]}`.
  - The targets merge every chosen option's `requires.stats` through `normStat`, taking the highest need per stat.
  - It is total: an unknown stat id in the data is skipped, never thrown on.
  - It writes only `ch.stats[id].base`.
- `raiseStatsToFloor(ch)`'s return is unchanged. Both call one internal helper:
  `raiseBases(ch, targets)`, where `targets` is `{statId: targetBase}`.
- `validate()`'s issue gains an optional `fix: "stats"`, only on an error from an unmet `requires.stats` entry. No
  other reader changes.
- **No** saved-file change: nothing new is stored.

## 9. The UI

**Stats' panel.** The title becomes "What each archetype asks of your stats" (draft, for the voice pass). The lines,
in data order:
- each Professional subtype's demands, met or short, as now;
- then one line per archetype with focus stats: "**Arcanist** · Focus Stats INT, COOL, EMP: its bonus points go
  here, and can pass 10". No met or short mark, since there's no demand to meet.

With an archetype chosen, only its lines show, open as now. A Vampire chosen gets a panel with its one line. Expert
mode doesn't fold the panel.

**The subtype card.** An unmet stat in "requires …" takes the problem style; met stats stay as they are. Same words.

**Raise to meet the minimums.** One button, drawn by `wizIssuesHtml` right after the first issue carrying
`fix: "stats"`, on Archetype and Review (QQ18). It works after `refreshNav` has redrawn the list: bind it by
delegation on `#main`, or have `refreshNav` bind it. A press:

| What the press does | Then |
|---|---|
| raises every short stat | the requires errors are gone, and the button with them. Focus goes to Continue if it's enabled, else to the issue list's first item (`tabindex=-1`, as Stats' pool line). It announces "Raised BOD to 8 and COOL to 7. 2 Stat Points left." |
| raises some, and the pool runs out | the button stays, with focus on it. The step note above the list says, and it announces: "Raised BOD to 8. COOL is 1 short of 7: lower another stat on Stats to make room." |
| raises nothing (the pool is empty, or every short stat is at its cap) | the same note, naming what's short, with nothing raised |

The button never lowers a stat, never spends CP, and never moves the step. The copy is all drafts, for the voice pass.

**PT4.**
- "Choose an Aberration." The fix is one article helper in the engine, used at both sites.
- Ambidextrous's tag, per QQ20.
- Accessible names: the subtype toggle reads "Select Enforcer" (or "Choose Wildblood" when more than one is picked)
  with `aria-pressed`. The Focused Skill toggle reads "Choose Rifles" / "Remove Rifles". The option pick reads
  "Choose <option>". The starting spell's Remove reads "Remove <spell>". The visible text is unchanged.
- The Expert hint: "Expert mode folds each entry to its name and cost; tap ? to read one." (draft, voice pass).
- A custom power short of CP: "A power costs 5 CP; 2 left." when 1–4 remain, from `powerRankCost()` and `cp().left`,
  in the wizard's line and the engine's three `why`s. At 0, unchanged.

## 10. Worked examples, as named tests

Each fails on `main`, except where it says otherwise.

In `tests/engine.test.mjs`, beside P4's:
1. **"Q2: raising to the minimums spends as the steppers would"**: the pre-flight's Enforcer with 6 points left
   becomes BOD 8 and COOL 7, with 2 left, `raised` naming both and `short` empty. `validate("archetype")` then
   has no requires error.
2. **"Q2: raising to the minimums stops where the pool does, and never lowers a stat"**: the same build with 2 points
   left raises BOD only, `short` is `[{id:"COOL", need:7, have:6}]`, and no other stat's base moves.
3. **"Q2: only an unmet stat demand's error carries the fix"**: the Enforcer's two requires errors have
   `fix:"stats"`, and the to-dos don't. Met, none does.
4. **"Q2: a single pick of a label that starts with a vowel reads 'an'"**: an Arcanist at Street Level gives
   "Choose an Aberration."
5. **"Q2: no rule tag repeats its entry's description"**: over every Advantage and Disadvantage.
6. **"Q2: a custom power with too few CP says what it costs and what's left"**: 2 left gives "A power costs 5 CP;
   2 left."; 0 left gives "No Character Points left." (the second half passes on `main`).

In `tests/smoke-wizard-expert.test.mjs`, beside 276's:
7. **"Q2: the Stats panel names every archetype's focus stats beside the subtypes' minimums"**: before an archetype,
   Arcanist, Vampire and Werewolf lines plus the eight subtypes; with Vampire chosen, a panel with its line only.
8. **"Q2: a subtype card marks a short stat as a problem, a met one as now"**.
9. **"Q2: Raise to meet the minimums fixes the Enforcer in one press"**: "4 to fix first" becomes "2 left to do",
   the stats read 8 and 7, it announces once, and focus is on a live element, not `<body>`.
10. **"Q2: the fix still works after refreshNav has redrawn the issue list"**: call `refreshNav()`, then press.
    *This one fails only if the binding is wrong; show it failing against a `bindMain`-only binding.*
11. **"Q2: the fix shows on Review while a minimum is unmet"** (QQ18).
12. **"Q2: Select and Choose toggles say what they pick"**: subtype, Focused Skill (wizard and the sheet's dialog),
    option pick and starting spell.
13. **"Q2: the Expert hint says what Expert mode does"**.

## 11. Tests beyond the examples

- **Mutation-test:**
  - example 1/2's raise: drop the `nextStatCost` check, then lower a stat;
  - example 3: put `fix` on every archetype error;
  - example 10: bind in `bindMain` only;
  - example 5: restore Ambidextrous's old tag.

  Name each mutant and the test that killed it in the PR. Check that no second path covers the line (WORK-ORDERS,
  *The pre-flight*).
- **Totality:** `raiseStatsToRequirements` on a character with no archetype, no stat pool, an unknown stat in
  `requires`, and a hostile file (`hostile.test.mjs`'s pattern), each returning `{ok:false}` or a no-op, never a throw.
- The P4 and 276 tests pass **unedited**. A change to one is a stop (§13).
- `voice.test.mjs`. `npm run phone-check`: the button wraps at 375px with no sideways overflow.

## 12. Steps

1. `git submodule update --init private`; `npm run test:fast` and `npm run test:wizard` on the branch, green.
2. Write examples 1–13 and show each failing on `main` (or say why it passes, as 6's second half does).
3. The engine: `raiseBases`, `raiseStatsToRequirements`, `fix:"stats"`, the article helper, the CP `why`s.
   `test:fast`.
4. The panel and the card. `test:fast` + `test:wizard`.
5. The fix button: draw, bind (surviving `refreshNav`), focus, announce. `test:fast` + `test:wizard`.
6. PT4's names, hint and data tag. `test:fast` + `test:wizard` + `test:sheet` (the sheet shares
   `focusedPickHtml`).
7. Mutation tests (§11). Save a fixed file and copy it back; never `git checkout` a file you just edited.
8. **The dev preview, with real clicks** (`shadows-dev-preview`):
   - the Enforcer case from Stats to Archetype to the press;
   - the short-pool case;
   - typing into a field on Archetype that runs `refreshNav`, then the press;
   - Review's button;
   - the panel at 375px and 1280px.

   Record each in the PR's *Evidence*. If something can't be done by hand, say so under *Where the order didn't fit*
   with what was done instead.
9. Close-out (§14). Then the full `npm run verify`, **before every push**, review fixes included.

Edit each test by hand. Never run a bulk edit (`sed`, a script) across `tests/`.

## 13. Stop and ask

- If the fix needs a change to `raiseStatsToFloor`'s return or any P4 test.
- If the fix would need to lower a stat or spend CP to meet a minimum (QQ17's default says it doesn't).
- If a subtype's demand turns out to read anything other than stats.
- If `fix` on an issue would have to reach `issuesHtml`'s other callers (the sheet, GM mode).
- **Not a stop:** the version literals the bump moves; a test that clicks a toggle by its visible text, which is
  unchanged anyway.

## 14. Close-out

- The `close-the-session` skill for *Rule or shape*:
  - the decision pasted from §3 with its number, date and *Built*;
  - its line in `INDEX.md` §3 under the wizard's topic;
  - `PT2` and `PT4` closed in INDEX §2;
  - the plan's Q2 row marked built;
  - STATE's *Playtest usability* row;
  - a row in `docs/log/shipped.md` and a `docs/log/2026.md` entry.
- **CHANGELOG** under `[Unreleased]`, then `npm run changelog` (drafts, for the voice pass):
  - "On Stats, the panel of what each archetype asks now names every archetype's Focus Stats, not only the
    Professional's subtypes."
  - "Picked a subtype your stats don't meet? **Raise to meet the minimums** spends your Stat Points to meet it in
    one press."
  - "An Arcanist reads \"Choose an Aberration\", Ambidextrous says its rule once, and a custom power short of CP says
    what it costs."
  - "Screen readers hear which subtype, skill or spell each Select, Choose and Remove button is for."
- `npm run bump` to the next minor.
- **PR title:** `Q2: stats that know the archetype, and the wizard's minors (PT2, PT4; Decision N)`. The template's
  sections, with **Where the order didn't fit**.
- **Review checklist:**
  - The Enforcer case, the short pool and Review's button, each in the dev preview with **real clicks**.
  - The button works after `refreshNav` (type in a field first) in a real browser.
  - Focus after each press is on a live element, and the announcement is heard once.
  - The P4 and 276 tests are unedited in the diff.
  - Nothing on the sheet moved except the Focused Skill toggle's name.
  - Decision N is under 350 words as pasted (`npm run verify:docs`).

## 15. Handing it over

The two prompts in `WORK-ORDERS.md`, with this order's path. This order's traps:
- **`refreshNav` redraws the issue list and binds nothing.** A button in it bound only in `bindMain` dies the first
  time a field is typed into. jsdom passes unless the test calls `refreshNav()` first.
- **A redraw refocuses before `bindMain` runs** (`keepPlace` inside `renderMain`): set focus after `update()`
  returns, never inside a handler the redraw is about to replace. Q1 lost a select this way.
- **Raise the base, read `statValue`.** The demand counts Boosts and bonuses, and the fix spends only the base. Write
  the target as base + (need − `statValue`), or a character with a Boost overshoots.
- **`issuesHtml` is shared.** The button belongs in `wizIssuesHtml`, never in `issuesHtml`.
- **Real clicks, before the PR.** Both of Q1's must-fixes were invisible to jsdom.
