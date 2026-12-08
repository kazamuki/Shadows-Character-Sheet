# Work order Q4 — What that hit did, and labels that agree

**Plan:** [playtest-usability](../playtest-usability.md), session Q4. Findings **PT7**, **PT9** and **PT13's sheet half**
of [the 2026-12-03 audit](../../../audits/2026-12-03_playtest-usability-audit.md): what a hit did is gone with its
six-second toast; three sheet labels contradict the state they show; HP stays calm green while hurt.

**Status:** drafted 2026-12-04 by Claude (Opus), Q3's reviewer, at the conductor's request. Ken answered QQ26–QQ28 (§4)
the same day: **all Default**. **Approved by Ken 2026-12-04**, in the conductor's session ("Approve", each question
answered with its recommended default).
**Branch:** the builder's own, cut from `main` once this order has merged.
**Runs beside:** nothing. Ken works the plan in order (QQ3). Q5 follows, on the sheet; **Q7 reuses this order's HP
tone** (§8, §9) for GM mode's rows and seats.
**Impeccable:** `clarify` and `polish` (the plan's row), for the preview's and the labels' words and the HP readouts.
**Tier:** Fix (QQ1: a Fix session still gets an order, a builder and a reviewer). No decision, no flag, no schema.

**Carried over from Q3** (PR #435):
- *The order's misses.*
  - Example 6 said no character could reach "1 left to do" on Review without `smokekit.mjs`. One can: the review built
    a fully spent character in the test file from engine calls. **Before an order says a test can't be written, it
    tries to write it.** §10's examples here were each probed on `ecc8441` with the characters they name.
  - Q2's rewritten review test and the Decision 162 smoke test were expected breaks, found by prototyping and named
    by hand. That worked: **this order's breaks come from the same kind of prototype** (§13), and it found none.
  - `refreshNav`'s `lock.disabled` is a surviving mutant: no Review control reaches it (Review's one input, the
    Çredits roll, redraws through `renderReview`). **This order touches neither the wizard's nav nor Review**, so it
    adds no path to that line, and the reviewer needn't re-run it.
- *The build's misses.*
  - A reboot killed background verifies with no notice. After one, check the branch (`git log -1`, `git status`) and
    re-run the full verify before trusting any earlier result.
  - A stray PowerShell `npm run verify`, started outside the order, competed for the machine. Run one verify at a time
    (the four-file cap from #436 helps, but two suites still halve each other).
  - The PR's branch was checked out in the main checkout, so the builder and reviewer worked detached or on their own
    branches and pushed with `git push origin HEAD:<branch>`. Never check out a branch another worktree holds.
  - `git pull --rebase` on a branch with a merge commit replays the merge and conflicts. Use `git fetch` and
    `git merge --ff-only`.
  - `smoke-readout`'s I4 test ("a pack reads in from Home and from the Threats tab…") flakes under load. If it fails in
    a full run, re-run that file alone and say so in the PR.
- *Ken's one answer during Q3* was the voice pass: keep "Mobility" spelled out in the Dwarf note, and ship both
  CHANGELOG lines, the second reading "a Dwarf's Mobility at 3". §15 carries it as a trap.
- *What this order does about them.* §10's examples name the characters they were probed on. §13's breaks come from a
  prototype run of the whole suite. §12 has the builder fetch and fast-forward before every push.

**Pre-flight:**
- **The commit is `ecc8441`.** It is `main` after #435: app **0.87.1** under `[Unreleased]`, last decision 334, last
  question QQ25.
- **The tier stays Fix.** Every change is a label, a readout's colour, or a preview of what the engine already does
  (Decision 99's `applyHit`). Nothing a character stores moves, and no rule changes. Two things came close:
  - The HP tone is a rule Q7 reuses, but it's a display rule, and QQ7 already answered it ("by Pain Level, from the
    colours Pain already uses"). It goes in `DESIGN.md`, where Q7 reads it, not the ledger.
  - The plan's *Done when* ("one tap") can't be met without PT18's "Last hit" line, which the plan holds (QQ28).
- **Probes on `ecc8441`** (smokekit's `lockedCharacter()`: an Arcanist, BOD 5, 5 Health Levels × 5 HP = 25 HP, no
  armor. Pain bands at 2, 5 and 8 Health Levels lost):
  - **The label.** `hitLabel(r)` (`sheet.js:1249`) says what came in and what got through: "Hit: 20 Ballistic → 20
    through". Apply commits it (`sheet.js:4090`), and the toast and the Activity Log show it word for word (the audit
    entry's `label`, "the words the toast and Activity show, fixed when made", SCHEMA §2). Nothing says what it did
    to Pain or which Conditions it added.
  - **The preview.** The hit panel's result (`sheet.js:1341–1373`) ends "Health Levels lost: 0 → 4. HP left: 25 → 5."
    It never names the Pain Level or a Condition's effect, and the Conditions to tick come after it.
  - **What the hit leads to depends on the answers.** 20 Ballistic, Shock Check failed, Bleeding ticked: on a copy,
    `applyHit` gives HP 25 → 5, Pain 0 → 1 (−1 skill), and adds Unconscious, Prone, Bleeding. 10 Energy with Agonized
    ticked: Pain 0 → **2** (the band gives 1, Agonized adds 1). 10 Energy with nothing ticked: Pain 0 → 1. So the
    preview's Pain is read from the character after the hit, with its Conditions, never from the band alone (`painFor`
    is the GM rows' band-only rule, and would say 1).
  - **Applying to a copy is safe and exact.** `applyHit` re-resolves from the same inputs (Decision 99). On a
    `clone(ch)` it changes only the copy (`ch.trackers.damage` stays 0 in the probe). The UI already does this:
    `Engine.setSanLost(clone(ch), v)` (`sheet.js:4190`).
  - **A hit that changes nothing:** 0 Ballistic gives HP 25 → 25, Pain 0 → 0, nothing added. Spectral Veil's
    immune hit is pinned by an exact label ("Hit: 10 Ballistic → 0 through, Spectral Veil",
    `smoke-sheet-play-loadout.test.mjs:649`).
  - **The toast cuts a long label on a phone.** `.toast .toast-msg` is one line with an ellipsis
    (`shadows.css:1291`), at most 560px or the viewport less 32px. Today's label fits. With its outcome it won't, at
    375px, and what's cut is the outcome. GM mode's toast already wraps (`.toast-msg.wrap`, `shadows.css:1292`).
  - **Sanity's buttons.** `sanControlsHtml` (`sheet.js:1647`): `data-san="-1"` reads "−1 loss" and **raises** SAN,
    `data-san="1"` reads "+1 loss" and lowers it. The binder (`sheet.js:4184`) logs "SAN loss −1" and "SAN loss +1".
    They're drawn on Trackers' Sanity card and in the Sanity popover, which both use this one function.
  - **The Pain readouts with Health at zero.** At 25 damage, `painState` is `{ level: 2, down: true }`. The vitals pill
    (`sheet.js:357`), the pinned panel's row (`sheet.js:389`) and the popover (`sheet.js:1768`) say DOWN. **Main's Pain
    card says "Lv 2"** (`sheet.js:546`), beside a Health card that says DOWN.
  - **Reload.** With no fitting ammo carried, Reload is enabled (it asks "Reload anyway?", Decision 145) but carries
    `.dry` (`sheet.js:2540`), a dashed border (`shadows.css:879`). A dashed button reads as unavailable.
  - **HP's colour.** Six readouts draw HP, all green until DOWN: the vitals pill (`sheet.js:357`), the pinned panel's
    row (`sheet.js:388`), Main's Health card (`sheet.js:544`), the Health popover (`sheet.js:1763`), Trackers' Damage
    card (`sheet.js:1840`), and the hit modal's head (`sheet.js:1273`). At 10 damage (2 Health Levels lost, Pain 1),
    all six are green. A GM's seat copy draws the sheet with the same functions, so it follows. GM mode's own `.enc-hp`
    (`gm.js:3944`) and `.seat-hp` (`gm.js:4829`) are Q7's.
  - **Pain with no HP lost.** Agonized alone gives Pain 1 at 25/25 (QQ26). Terminal Disease does the same (Decision
    236).
  - **Nothing pins today's words.** A prototype on `ecc8441` with the Sanity labels renamed, Main's Pain card saying
    DOWN, and the hit's outcome appended to its label: `npm test`, 2342 pass, **0 fail**. The only tests that read a
    hit label match its head by regex (`smoke-sheet-play-hits.test.mjs:289`, `smoke-sheet-play-loadout.test.mjs:594`)
    or pin a hit that changes nothing (`:649`). Every new behaviour needs its own test (§10).
- **The ledger, searched** by name for `hitLabel`, "Hit:", the audit label, `sanControlsHtml`, "SAN loss", `.dry`,
  Reload, the Pain card, `.cond`, `landedCls`, the toast and HP's green:
  - **49** (undo is last-in-first-out) and **281** (the Activity Log on Progression): unchanged; the log shows the
    label.
  - **99** (one `applyHit`, re-resolved): the preview reads it on a copy and writes nothing.
  - **119** (the popovers share Trackers' controls through `bindVitalControls`): the Sanity rename reaches both.
  - **145** ("Reload anyway?"): unchanged. Only the dashed look goes (QQ27).
  - **151** (Main's verbs): untouched.
  - **316** (what an action changed moves once): the flash and the count play as before. The tone is a colour on the
    number, not a beat, so nothing new moves. A heal that ends the Pain turns the number green after the green line,
    since both come from the same render.
  - **331** (Sanity's floor): "Lose 1" stops at the floor as "+1 loss" does.
  - `DESIGN.md`'s **One Meaning Rule** (magenta never marks something good) and **Read Rule** (magenta words take
    `--magenta-text`).
  - **Replaces:** nothing. No decision governs the button words, the label's tail, the dashed Reload or HP's colour.

---

## 1. Goal and Done when

After a hit, a player can see what it will do before pressing Apply, and find what it did afterwards: the HP it took,
the Pain Level it left, the penalty that brings, and the Conditions it added. The sheet's labels say what the buttons
do. HP looks hurt when the character is.

**Done when:**
- Take a hit's panel ends with what Apply will leave: HP, the Pain Level and its penalty, any Conditions ticked or
  added by a failed check, DOWN and a Death Mark when they apply. It updates as each box and check is answered.
- The toast and the Activity Log carry the same outcome after the hit's own line: "Hit: 20 Ballistic → 20 through ·
  −20 HP · Pain 1 · Unconscious, Prone, Bleeding". A hit that changes nothing reads as it does today.
- On a phone (375px), the hit's toast shows all of its words.
- Sanity's buttons read **Regain 1** and **Lose 1**, and the log says "Regain 1 Sanity" and "Lose 1 Sanity".
- Main's Pain card says DOWN whenever Health does.
- An enabled Reload looks enabled.
- Every HP readout on the sheet turns Neon Veil (read) at Pain 1 or more once HP is lost, and is green otherwise until
  DOWN.
- With QQ28's default: after any wait, what a hit did is two taps from any tab (Progression, then its Activity Log jump).

## 2. Tier, versions, numbers

- **Tier:** Fix.
- **App:** a patch bump, the next after `main`'s: 0.87.1 → **0.87.2** today. **No** character, table or pack schema
  move: nothing new is stored. **Game data:** no bump (Decision 68): no data edit.
- **Decisions:** none. **Flags:** none.
- **CHANGELOG:** under `[Unreleased]`. The release waits for the plan (QQ2).

## 3. Decisions

None. The pre-flight's ledger search found nothing this order replaces, and every change is a Fix. If the build finds
it must change a stored value, a rule, or what Apply writes, that's a stop (§13).

## 4. Questions for Ken

The plan's QQ1–QQ12 are answered (QQ7: HP's colour by Pain Level). These are new, from the pre-flight. Each has a
default; a blank is **Default**.

- **QQ26: HP's tone when the Pain doesn't come from HP.** Agonized or Terminal Disease puts a character at Pain 1 with
  every HP left. **Default:** HP keeps its green until some HP is lost; the Pain card already says why it hurts.
  Magenta never marks something good (the One Meaning Rule), and 25/25 is good. **Alternative:** strictly by Pain
  Level, as QQ7 reads literally: 25/25 in magenta while Agonized.
- **QQ27: The Reload that reloads from nothing.** **Default:** the dashed line goes, and it looks like any enabled
  button. Decision 145's "Reload anyway?" says what's missing at the moment it matters, and carried ammo shown on touch
  is PT16 (held). **Alternative:** a solid gold line (gold is caution), so a player can see before the fight which gun
  they carry nothing for.
- **QQ28: The plan's "one tap".** The plan's *Done when* is "after a hit, from any tab and after any wait, a player
  can find what it did in one tap". After the toast, the Activity Log is two taps (Progression, then its jump), and
  one tap needs a line that keeps the last hit in view: PT18's "Last hit" line, which the plan holds until the
  playtest. **Default:** *Done when* reads **two taps**; the toast has it in the first six seconds, and the log has it
  after. **Alternative:** the Health popover (one tap from every tab) shows the newest hit's log line, read from the
  audit with nothing stored. That's PT18 by another door, and it makes this order *Rule or shape*.

## 5. The assumption sweep

| What changes | True today, where | True after | Readers that care |
|---|---|---|---|
| A hit's outcome | Not computed. The panel shows HP and Health Levels before and after (`sheet.js:1373`) | `hitOutcome(ch, input, choices)` (`shared.js`, §8): `applyHit` on a `clone(ch)`, then `painState` before and after | The hit panel's new last block; Apply's label. **Twins:** both read the one helper, so the preview and the log never disagree |
| The hit's label | `hitLabel(r)`, "Hit: 20 Ballistic → 20 through" plus any power bits (`sheet.js:1249`) | the same head, then `· ` and the outcome's words when anything changed (§9) | `commit()` → `recordAction` (the log's `label`) and `showUndoToast` (`shared.js:430`); the Activity Log's `.what` (`sheet.js:2188`); the tests at `smoke-sheet-play-hits.test.mjs:289` and `smoke-sheet-play-loadout.test.mjs:594` (regex, still match) and `:649` (exact, unchanged: nothing changed) |
| The toast's message | one line, ellipsis (`shadows.css:1291`) | a hit's message wraps; every other character toast is as it was | `showUndoToast` (`shared.js:735`), which also draws "Undone: …"; `phone-check.mjs:1005–1010`, the toast against Log session's register line (a session's toast, not a hit's: unchanged) |
| Sanity's buttons | "−1 loss" (raises SAN), "+1 loss" (lowers it), `sheet.js:1649–1651`; logged "SAN loss ±1" (`sheet.js:4187`) | "Regain 1", "Lose 1"; logged "Regain 1 Sanity", "Lose 1 Sanity". `data-san` values, the floor's `disabled` and `aria-describedby` unchanged | Trackers' Sanity card and the Sanity popover, both `sanControlsHtml`; `smoke-sheet-play-hits.test.mjs:1510` (asserts `disabled`, message only), `:1587`, `:1589`; `smoke-sheet-skills-grid.test.mjs:385` (by attribute, unaffected). "Set SAN loss → N" (the typed field, `sheet.js:4190`) stays: it does set the loss |
| Main's Pain card | `Lv ${pain.level}` or "—" (`sheet.js:546`) | DOWN when `pain.down`, as the pill (`sheet.js:357`) | the meta line under it (unchanged: the penalty while Pain is 1 or more); `landedCls("pain")`'s `painup` flash (fires on `pa.down && !pb.down`, unchanged) |
| A dry Reload | `.dry`, dashed (`sheet.js:2540`, `shadows.css:879`) | QQ27: no `.dry` (default) or a gold line | the title (`reloadTitle`) and the ask (Decision 145), unchanged; `.btn:disabled` (`shadows.css:328`) still greys a Reload that can't act |
| HP's colour | green on six readouts until DOWN (pre-flight list); `.vpill.hp .vv`, `.vrow .v.hp`, `.cond.hp .big`, `.pop-now .big.hp`, `.trk .big.hp`, `.hit-now .big.hp` | `hpTone(ch)` (`shared.js`, §8) adds `hurt` to each readout at Pain 1 or more once HP is lost, and the six rules colour it `--magenta-text`. DOWN keeps today's `danger` / `bad` / `over` | every readout above, **twins counted**; the GM's seat copy (same functions); `landedCls`'s `struck` and `mended` (box-shadow and a line, not text colour: they don't fight); `build.test.mjs`'s Read Rule check for word colours; `DESIGN.md` lines 356–360 (Condition cards, Hit landing) |

## 6. Read first

- `CLAUDE.md`: *Hard constraints* 7 (store inputs, compute everything else) and 9 (maintainer content never renders),
  *Change tiers* (Fix), *Player-facing copy*.
- Decisions **99** (resolveHit and applyHit), **119** (the popovers), **145** (Reload anyway), **316** (the beats),
  **331** (Sanity's floor), **96** and **236** (Pain, Conditions, Terminal Disease, Pain Tolerance).
- `DESIGN.md`: the One Meaning Rule, the Read Rule, *Condition cards*, *Vitals pills and rows*, *Hit landing*.
- `sheet.js`: `hitLabel`, `hitModalParts`, `hitChoices`, `hitInput`, `bindHitModal` (Apply), `sanControlsHtml`,
  `bindVitalControls`' `[data-san]` binder, `renderShMain`'s `cond(…)` cards, `sheetVitalsBar`, `vitalsPanelHtml`,
  `vitalPopover`, `renderShTrackers`' Damage card, `roundsHtml`. `shared.js`: `commit`, `showUndoToast`, `clone`, `landedFrom`.
- `engine.js`: `applyHit`, `painState`, `hlState`, `conditionById`, `locationById`.

## 7. Out of scope

- A "Last hit" line anywhere (PT18, held), unless Ken takes QQ28's alternative.
- GM mode: `.enc-hp`, `.seat-hp`, a row's hit, Hit and Take (Q7, which reuses `hpTone`'s rule).
- TOL counting down and ammo shown on touch (PT16, held). The critique's "ammo count visible" is PT16's.
- Any change to what `applyHit` writes, or to `resolveHit`'s result.
- Rewording any other audit label ("Set SAN loss → N", Hurt, Heal, a SAN Breaker Check), or other toasts' wrapping.
- The sticky vitals (Q6), and the print sheet.

## 8. The shapes

- **No engine change.** Two helpers in `shared.js`, so Q7 can reuse them:
  - `hitOutcome(ch, input, choices)` → `null` when `Engine.resolveHit(ch, input)` isn't ok; otherwise
    `{ hp: { from, to }, pain: { from, to, skillPenalty }, down: bool, wentDown: bool, added: [{ id, name, location }],
    deathMark: bool, changed: bool }`. It applies the hit to `clone(ch)` with `Engine.applyHit`, reads
    `Engine.painState` on both, and takes `added` from `applyHit`'s result (names by `Engine.conditionById`; a
    body-part Condition carries the hit's location). `changed` is false when HP, Pain, DOWN, the Conditions and the
    Death Mark are all as they were. It never writes `ch`.
  - `hpTone(ch)` → `" hurt"` when `!pain.down && pain.level >= 1` and HP is lost (`hs.damage > 0 || hs.massive > 0`,
    QQ26's default), else `""`. Q7 calls it with a row's own numbers, so the builder may take `(pain, hs)` instead of
    `ch`; say which in the PR.
- The words are the UI's: one function, e.g. `hitOutcomeWords(o)`, builds the label's tail from `hitOutcome`, and the
  preview uses the same pieces. Never two builders for the same summary.
- No saved-file change. No `migrate()` step.

## 9. The UI

**Take a hit's panel.** A last block, after the checks and the Conditions to tick, says what Apply will leave. It is
drawn only when `hitOutcome(…).changed`. Each redraw (every box, check and number already redraws the panel) recomputes
it, so ticking Agonized moves its Pain. Drafted, for a voice pass:

> **After this hit:** 5 / 25 HP · Pain Level 1 (−1 skill · −1 Essence · −10% Breaker) · Unconscious, Prone, Bleeding

The penalty is `painPenaltyLine(pain, false)`, as the Pain card's. DOWN replaces the HP part's words when the hit
takes the last of it ("DOWN · 0 / 25 HP"), and a Death Mark is named ("a Death Mark"). A Shock Check not yet marked
leaves its Conditions out until it is; the footer already says what's left to mark (`hitPending`).

**The label, toast and log.** Apply's label is `hitLabel(r)`, then ` · ` and the outcome's words when it changed:

> Hit: 20 Ballistic → 20 through · −20 HP · Pain 1 · Unconscious, Prone, Bleeding

The order inside the tail is HP, DOWN, Pain (only when it moved), the Conditions added, the Death Mark. A hit's toast
wraps (the GM toast's `wrap`), so a phone shows it whole. How `commit` tells `showUndoToast` to wrap is the builder's
call; no other character toast changes.

**Sanity.** "Regain 1" on the left and "Lose 1" on the right, as Heal 1 and Hurt 1 sit (`vitalVerbsHtml`). "Lose 1"
keeps the floor's `disabled` and its line.

**Main's Pain card** reads DOWN when Health does. Its meta line is as it is.

**Reload** (QQ27's default): a Reload with nothing to reload from looks like any enabled button.

**HP's tone.** Each of the six readouts takes `hpTone`, and one CSS rule per surface colours it `--magenta-text`
(the Read Rule: these are words). DOWN is as it is. `DESIGN.md` gets one line under *Condition cards* and *Vitals pills
and rows*: HP is green while no HP is lost or the Pain Level is 0, Neon Veil (read) at Pain 1 or more, and DOWN as
before; Q7's encounter rows and seats take the same rule.

| What the player does | Where it lands | Focus |
|---|---|---|
| Ticks a Condition or marks a check in the hit panel | the last block redraws with the new Pain and Conditions | stays on the control (today's `redraw(sel)`) |
| Presses Apply | the hit is applied; the toast shows the label with its outcome, wrapped; the log's newest row is the same words | the modal's opener (today's `returnTo`) |
| Presses Undo on the hit's toast | "Undone: " and the whole label, wrapped | as today (`toastLanding`) |
| Presses Lose 1 / Regain 1 | SAN moves by 1; the toast says "Lose 1 Sanity" / "Regain 1 Sanity" | stays on the button (today) |

## 10. Worked examples, as named tests

Each fails on `main` unless it says otherwise. The characters are `smokekit`'s `lockedCharacter()` (25 HP, 5 Health
Levels × 5) with no armor, unless stated. Each was probed on `ecc8441`.

In `tests/smoke-sheet-play-hits.test.mjs`, beside the Take a hit tests:
1. **"Q4: Take a hit's last block says what Apply will leave"**: 20 Ballistic. Before the Shock Check is marked, the
   block has "5 / 25 HP" and "Pain Level 1 (−1 skill". Mark it failed and tick Bleeding: the block adds "Unconscious,
   Prone, Bleeding". The character's `trackers.damage` is still 0 (nothing is written before Apply).
2. **"Q4: a Condition that adds Pain moves the preview's Pain"**: 10 Energy. Nothing ticked: "Pain Level 1". Tick
   Agonized: "Pain Level 2". (The band alone would say 1.)
3. **"Q4: a hit's toast and its Activity Log line say what it did"**: example 1's hit applied. The audit label is
   exactly "Hit: 20 Ballistic → 20 through · −20 HP · Pain 1 · Unconscious, Prone, Bleeding" (or the voice pass's
   words), the toast's text is the same, its message carries the wrap class, and Progression's Activity Log shows it.
4. **"Q4: a hit that changes nothing reads as it did"**: 0 Ballistic: the label is exactly "Hit: 0 Ballistic → 0
   through", and the panel has no last block. (Passes on `main` for the label; it guards "a hit that changes nothing
   reads as it does today". `smoke-sheet-play-loadout.test.mjs:649` stays unedited.)
5. **"Q4: Sanity's buttons say Regain 1 and Lose 1, and the log agrees"**: on Trackers, Lose 1 lowers SAN by 1 and
   logs "Lose 1 Sanity"; Regain 1 raises it and logs "Regain 1 Sanity". The same from the Sanity popover.
6. **"Q4: Main's Pain card says DOWN when Health does"**: at 25 damage, Main's Pain card's big text is "DOWN", as the
   pill's.

In `tests/smoke-sheet-play-loadout.test.mjs`, beside Decision 145's Reload tests:
7. **"Q4: a Reload with nothing to reload from looks enabled"** (QQ27's default): the weapon from Decision 145's test,
   none carried: its Reload is enabled and has no `dry` class, and the ask still comes.

In `tests/smoke-sheet-play-hits.test.mjs` (it already reads the vitals pill; or `smoke-sheet-beats.test.mjs`, the builder's call):
8. **"Q4: every HP readout takes Pain's tone"**: at 10 damage (Pain 1), the vitals pill, the pinned panel's HP row,
   Main's Health card, the Health popover, Trackers' Damage card and the hit modal's head all carry `hurt`. At 4
   damage (Pain 0), none does. At 25 damage, none does and each carries today's down class. With Agonized and no damage
   (QQ26's default), none does. The test lists the six by selector and fails if one isn't found.

In `tests/build.test.mjs`:
9. **"Q4: a hurt HP readout reads in Neon Veil's read token"**: each surface's `hurt` rule sets `color` to
   `var(--magenta-text)`, and (QQ27's default) no `.dry` rule is left.

## 11. Tests beyond the examples

- **Mutation-test:**
  - example 1 or 2: compute the preview's Pain with `Engine.painFor` (the band alone): example 2 fails;
  - example 3: build the label from `hitLabel(r)` alone: fails;
  - example 3: drop the wrap: fails;
  - example 8: leave `hpTone` off one readout (Main's card): fails. Do the same for the popover: a twin with no test is
    how P8b's misses happened;
  - example 6: put "Lv" back on Main's card: fails.

  Name each mutant and the test that killed it in the PR. Check each for a second path that already covers the line.
- **Totality:** `hitOutcome` with a hit `resolveHit` refuses (no damage, an unknown type) returns `null`, and Apply's
  label is today's. A hostile character (`hostile.test.mjs`'s pattern: conditions with unknown ids, a NaN damage) gives
  an outcome or `null`, never a throw. An unknown Condition id in `added` has no name: it's left out, never "undefined".
- **Voice:** `voice.test.mjs` for the new strings.
- `npm run phone-check`: the frame fixture moves only where §13 allows, and every width fits.

## 12. Steps

1. `git submodule update --init private`; `npm ci`; `npm run test:fast` and `npm run test:sheet`, green.
2. Write examples 1–9 and show each failing on `main` (4's label half passes, and says why).
3. `hitOutcome`, `hitOutcomeWords` and the panel's last block. `test:fast` + `test:sheet`.
4. Apply's label and the hit's toast wrap. `test:fast` + `test:sheet`.
5. Sanity, Main's Pain card, Reload. `test:fast` + `test:sheet`.
6. `hpTone`, the six readouts, the CSS, and `DESIGN.md`'s lines. `test:fast` + `test:sheet` + `test:table` (the seat
   copy draws the sheet).
7. Mutation tests (§11). Save a fixed file and copy it back; never `git checkout` a file you just edited.
8. The dev preview, with real clicks, at 1280px and 375px: a locked character (the `preview-seed-locked-character`
   recipe, under a test id; never edit what's already in the preview's storage). Take a hit: 20 Ballistic, fail the
   Shock Check, tick Bleeding, read the block, Apply, read the toast at 375px, then Progression's Activity Log. Lose 1
   and Regain 1. Hurt to zero and read Main's Pain card. A gun with no ammo carried. HP at Pain 0, 1 and DOWN on every
   readout, in both themes.
9. `npm run phone-check`. Close-out (§14), then the full `npm run verify`.
10. **Before every push:** `git fetch` and `git merge --ff-only` (the reviewer may have pushed a nit; never
    `pull --rebase`), then the full `npm run verify` on what you're pushing.

## 13. Stop and ask

- If `hitOutcome` can't be built without changing `applyHit`, `resolveHit` or anything the engine writes.
- If any test outside §10 breaks. The prototype found none (below).
- If `phone-check`'s frame fixture differs anywhere but a sheet frame that draws a hit's toast or an HP readout's
  colour, or a box moves. A colour isn't a box, so the fixture should read "no difference": if it doesn't, stop.
- If the voice pass changes the label's shape (what comes first, or the separator), since examples 3 and 4 pin it.
- **Not a stop:**
  - the version literals the bump moves;
  - the words of §9's drafts, once the voice pass has picked them: change examples 1–5 to match, by hand.

**Expected breaks:** none. The prototype on `ecc8441` renamed Sanity's labels, made Main's Pain card say DOWN and
appended the outcome to the hit's label (by `clone` + `applyHit` + `painState`): `npm test`, 2342 tests, 2342 pass.
It didn't prototype the CSS or the wrap, which no test reads today.

## 14. Close-out

- The `close-the-session` skill for *Fix*:
  - `PT7` and `PT9` closed in INDEX §2. `PT13` stays open, its sheet half marked done ("Q4 (sheet, done) · Q7 (GM
    mode)");
  - the plan's Q4 row marked built;
  - STATE's *Playtest usability* row;
  - a row in `docs/log/shipped.md`. A `docs/log/2026.md` entry only if something was learned the hard way.
- **CHANGELOG** under `[Unreleased]`, then `npm run changelog` (drafts, for the voice pass):
  - "**Take a hit says what it will leave** before you apply it: your HP, your Pain Level and its penalty, and the
    Conditions it adds. The toast and the Activity Log say it too, so a hit can be checked afterwards."
  - "**Sanity's buttons say Lose 1 and Regain 1.** Main's Pain card says DOWN when your Health does, and a Reload that
    works no longer looks switched off."
  - "**HP turns from green once you're hurt,** taking the colour of your Pain."
- `npm run bump -- 0.87.2` (or the next patch, if `main` has moved).
- **PR title:** `Q4: what that hit did, and labels that agree (PT7, PT9, PT13)`. The template's sections, with
  **Where the order didn't fit**, every new string as it renders (for the voice pass), and the mutants.
- **Review checklist:**
  - The hit in the dev preview at 1280px and 375px, with real clicks: the block before and after each box, Apply, the
    whole toast at 375px, the log line the same words.
  - Agonized ticked moves the preview's Pain (example 2): the preview reads the character after the hit, not the band.
  - The preview and the label are built by one helper (grep for a second builder of the same words).
  - All six HP readouts take the tone, at Pain 0, 1 and DOWN, in both themes. The GM's seat copy too.
  - Nothing is written before Apply: `trackers` unchanged while the panel is open.
  - `DESIGN.md` has the HP tone, worded so Q7 can apply it to `.enc-hp` and `.seat-hp`.
  - No decision was needed. If the build added one, it's Ken's.

## 15. Handing it over

The two prompts in `WORK-ORDERS.md`, with this order's path. This order's traps:
- **Read Pain after the hit from the character after the hit.** A ticked Agonized, or a failed Shock Check's
  Conditions, move the Pain Level. `painFor` and `after.lost` know only the Health Levels.
- **Six readouts draw HP**, and one more if you count the seat copy. Miss one and the sheet disagrees with itself,
  which is the finding. The test lists them; so should the PR.
- **The toast truncates.** Without the wrap, the outcome is the part a phone cuts off.
- **Colour is words here.** The HP number is text, so it takes `--magenta-text`, never `--magenta` (the Read Rule,
  `build.test.mjs`).
- **Player copy that names a stat or a vital spells it out.** Ken's answer in Q3's voice pass kept "Mobility", not
  "MOB". Here that's "Lose 1 Sanity" in the log, not "SAN". The pill's own key ("SAN") stays as it is.
- **Fetch, then fast-forward, before every push.** Never `git pull --rebase` a branch with a merge on it.
