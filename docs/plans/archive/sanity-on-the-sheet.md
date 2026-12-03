# Work order O1: Sanity on the sheet

**Plan:** none. A one-session order, like `archive/gm-loose-ends.md`. Its letters are `O1` for the session and `OQ`_n_ for its
questions (O for the floor under it: every other letter is taken).
**The ask:** **W134**, Sanity Loss and Recovery on the sheet. The book has carried it since the 2026-12-03 mirror
(`0300` › Sanity, `0540` › Sanity Loss, `0550` › Sanity), and Ken answered W134's three questions the same day:
- **The floor is always 10**, for Current SAN and for a Maximum SAN a Disadvantage has cut. Below it a SAN Breaker Check
  is almost impossible to pass; the 95% cap keeps a failure possible from the other side.
- **A Disadvantage taken in play cuts Maximum SAN** as one taken at creation does. `0300`'s "only installing cyberware
  lowers it in play" names the one cut a player *chooses* in play. The sheet already does this; nothing changes.

**Status:** **drafted 2026-12-03** by Claude (Opus), in the session that synced the 2026-12-03 mirror (PR #426), at
Ken's request ("Draft the order"). **Approved by Ken 2026-12-03**, in that session ("Approve, all defaults"): OQ1–OQ7
are each their default. **Built** 2026-12-03 as app 0.85.0, game data 0.62, Decision 331 (the PR is in `log/shipped.md`).
**Branch:** from `origin/main`; PR to `main`. Nothing ships switched off.
**Cadence:** the three-session loop in [`../../WORK-ORDERS.md`](../../WORK-ORDERS.md): a Sonnet builder titled `O1 build`, then
a fresh Opus reviewer titled `O1 review` once the PR is open. §15 is the hand-over.
**Runs beside:** nothing. It touches `engine.js` (`derived`, `sanState`, the IP and Steadied restores), `shadows-data.js`
(the SAN row, a new `sanityRules`), `sheet.js` (the four SAN readouts, the Trackers card and two new panels), `shared.js`
(the landed beat), and tests.

**Pre-flight** at `048c3b7` (`main`, after #426, the 2026-12-03 sync). Probed through `loadEngine()` and read in the
code. **Re-run it if anything has merged since:** the line numbers are as of that commit.
- **`sanState`** (`engine.js:3401`) is `{ max, loss, current: max(0, max − loss) }`. EMP 7 with 55 lost is 15; with 80
  lost it is **0**, and `ipCost(…, "restore", "san", 70)` is `ok` (it sells SAN below the book's floor).
- **The maximum's floor.** `derived()` applies the SAN row's `floor: 10` and `cap: 95` (`engine.js:939–945`), then a held
  trait's cut down to `modFloor: 1` (`:950–956`), then a manual adjustment with no floor at all (`:960`). EMP 3 with
  Hallucinations (−25) is **5**; EMP 1 with Minor Insanity 1 is **5**.
- **Decision 235 rejected the floor Ken has now chosen**: "flooring it at 10 after a cut (either makes a cut vanish)". It
  does make a cut vanish at low EMP: EMP 1 with Minor Insanity 1 will be 10, the same as EMP 1 with nothing. The book and
  Ken's reason are the new facts its **Rejected** line didn't weigh. §3's decision supersedes 235 in part, and the
  breakdown line says so where it happens (§9).
- **Five readouts colour SAN "danger" at half the maximum** (`san.current<=san.max/2`): the vitals pill (`sheet.js:360`),
  the pinned vitals drawer (`:391`), Main's Sanity card (`:550`), the SAN popover (`:1717`), the Trackers card (`:1821`);
  the wizard's draft vitals too (`wizard.js:85`, never lost SAN in a draft).
- **SAN's writers today:** the stepper and the field (`sheet.js:1602–1604`, binders `:4122–4127`) write
  `trackers.san.loss` straight, floored at 0 and at nothing above; IP's restore (`engine.js:3588–3595`, applied `:3658`);
  Steadied (`:3990–3992`, applied `:4048`), which reads the **stored** loss, not what shows.
- **Rest** (`sheet.js:1796`, panel `:1476`, apply `:4369`) is HP's: `Engine.naturalHealing` and `Engine.heal`, which
  refuses with no damage. Nothing restores SAN with time.
- **Pain's Breaker penalty** is `painState().breakerPenalty`: −5 a Pain Level (Pain 2 is −10), floor `breakerFloor` 10.
  The sheet states it in `painPenaltyLine` (`sheet.js:9`) and applies it nowhere: it never sees a Breaker Check.
- **Conditions:** `disoriented`, `frightened` and `stunned` exist (`shadows-data.js:5008`, `:5012`, `:5048`).
  `addCondition(ch, { id, note })` (`engine.js:1449`) keeps a note and refuses a duplicate. Frightened's own text is
  "while the source is present". Nothing ends a Condition at the end of a scene; the player clears it.
- **The Mindscape Visor** is in the gear catalog (`shadows-data.js:4719`, medical, "Doubles SAN recovery rate"). Nothing
  reads it.
- **A spell's charge isn't tracked** (no engine state; `spellcraftRules.charging` is text). A break losing the charge
  (`0540`) can only be said.
- **Help** (`sheetGuide`, Trackers' `for`, `shadows-data.js:5127`) says Sanity is a pool "you spend and get back"; the
  Trackers card says "recovery is a story, not a button" (`sheet.js:1823`).

### Carried over

No order came before this one in its area. From the sync (#426): **a `gamedataVersion` bump moves `samples/`**: rerun
`node tools/sample-table.mjs`, or `sample-table.test.mjs` fails (CI's shard 4; `test:fast` doesn't run it).

## 1. Goal and Done when

A player tracks Sanity the way the book plays it: a SAN Breaker Check's target in one place, a break by severity that
takes its SAN and its Condition in one press, the low-SAN effects shown while they apply, recovery by days of rest, and
a floor of 10 that nothing passes.

Done when:
1. No character shows Current or Maximum SAN below 10, however much is lost, cut or adjusted (OQ6), and the loss stepper
   stops at the floor and says so.
2. The Sanity card on Trackers has **SAN Breaker Check**: it shows the target (Current SAN, less Pain's Breaker penalty,
   never below 10; OQ1), and a break by Minor, Major or Severe takes 5, 10 or 20 and adds its Condition(s) in one commit
   and one Undo.
3. Below 50 the band's effect shows on the SAN card, the popover and the Trackers card, and Minor Insanity from a band is
   never a held Disadvantage: Maximum SAN doesn't move with the band.
4. **Recover** on the Sanity card proposes 5 a day for the days of rest, doubled by VR therapy, never past Maximum SAN.
5. IP's restore and Steadied sell and restore only the SAN that shows.
6. `npm run verify` passes; the worked examples (§10) failed on `main` first.

## 2. Tier, versions, numbers

**Rule or shape**: engine behaviour (a floor, new writers) and player-facing choices someone could have made otherwise.
- **App:** minor (a new capability): 0.84.0 if `main` is still at 0.83.1.
- **Game data:** bumped (computed Maximum SAN moves for a character whose cut took it below 10; new rules a character
  observes): 0.62 if `main` is still at 0.61.
- **Character schema:** none. `trackers.san.loss` stays the one stored input; a Condition entry already holds a `note`.
- **Decision:** one, **N** (the next free number on `origin/main` when built), superseding **235 in part**.
- **Samples:** rerun `node tools/sample-table.mjs` after the data bump.

## 3. The decision, drafted

```
N. **Sanity plays as the book has it: a floor of 10 under Current and Maximum SAN, a SAN Breaker Check that takes its loss and Condition by severity, the low-SAN bands while they apply, and recovery by days of rest.**
     *<date> · Ken + Claude · Touches: sanState, derived, modFloor, sanityRules, sanLoss, sanBreak, sanRecovery, ipCost restore, Steadied, the Sanity card, SAN Breaker Check, Recover, SAN danger, landedFrom, Minor Insanity, Mindscape Visor, W134*
     - **Decided:** SAN never shows below its row's `floor` (10): Maximum SAN after a cut (`modFloor` 10) and an adjustment, and Current SAN, with `lost` the SAN that shows gone. Every writer goes through `sanLoss`, which stops there. `sanityRules` holds `0540`'s severities and bands and `0550`'s recovery (5 a day, ×2 with VR therapy). The Breaker target is Current SAN plus Pain's Breaker penalty, never below 10. A band's Minor Insanity is shown, never held. IP and Steadied restore from `lost`. SAN reads danger while a band applies.
     - **Why:** `0300`, `0540` and `0550` (the 2026-12-03 mirror); Ken, 2026-12-03: below 10 a Breaker Check is almost impossible to pass, as the cap of 95 keeps a failure possible.
     - **Rejected:** keeping `modFloor` 1 (the book's floor is 10, and Ken ruled it holds a cut); storing loss past the floor (the book's numbers stop moving); SAN recovery inside HP's Rest (OQ4); a band's Minor Insanity as a held row (`0540`: it doesn't lower SAN); danger at half the maximum (the book's effects start under 50).
     - **Replaces:** Decision 235 in part (`modFloor` 1 → 10; its rejected "flooring it at 10 after a cut" is now the rule, and a cut at EMP 1 vanishes).
     - **Revisit if:** cyberware lowers Maximum SAN (W90: it reads the same floor); a GM needs SAN below 10; Deighton rules a band's "−1" is a die.
     - **Built:** app/data version, PR, log entry.
```

*Measured with `docs.test.mjs`'s `decisionWords`: under 350 (the builder measures again after filling the date and Built).*
Also, at build: mark **235** `→ **Superseded in part by Decision N**` (its `modFloor` and its rejected floor), and its
INDEX line `→ **superseded in part by N**`.

## 4. Questions for Ken

| Id | Question | Default |
|---|---|---|
| **OQ1** | The SAN Breaker target: does Pain's Breaker penalty (−5 a Pain Level) come off it? `0540` takes Pain off "Breaker Checks", and this is the book's "SAN Breaker Check". | **Yes**, never below 10, and the panel names the Pain part. |
| **OQ2** | A break **on the floor**: `0540` says "the numbers stop moving". Does the Condition still land? | **Yes**: the SAN stops, the Condition is taken, and the panel quotes the book's "you and your GM decide together what comes next". |
| **OQ3** | Severe is "Stunned for 1 round, then Frightened". The sheet has no round timer. | **Add both** at once, with Stunned's note "1 round"; the player clears it. |
| **OQ4** | Where SAN recovery lives: its own **Recover** on the Sanity card, or a SAN field inside HP's Rest panel? | **Its own.** HP's Rest is BOD a day and refuses with no damage; a SAN field there changes a tested panel and its log line. |
| **OQ5** | The SAN number's danger colour: today at half the maximum. | **While a band applies** (Current under 50), the book's own line, in all six places. |
| **OQ6** | An Admin adjustment to SAN: floored at 10 too? Today nothing floors it. | **Yes**, "always 10". |
| **OQ7** | A Mindscape Visor carried: does Recover tick VR therapy for you? | **Tick it, and name it**, as Speed Heal's gear line does; never used up. |

## 5. The assumption sweep

| What | Today (where) | After | Readers it moves |
|---|---|---|---|
| Maximum SAN's floor | `modFloor: 1` (`shadows-data.js:210`); adjustment unfloored (`engine.js:960`) | `modFloor: 10`; after the adjustment, SAN alone is floored at the row's `floor` (no other derived stat moves) | `derived` → `sanState`, `derivedBreakdownStr` (`sheet.js:282–292`), the print sheet's SAN row (`sheet.js:3138`), GM's seat line (`gm.js:4811`), `beatReads` (`shared.js:478`), `buildExport`'s `san` (`engine.js:9179`). Tests: `rules.test.mjs` P20a 1 (`:2559–2563`, `max 1`, "EMP 1 is 10, less 5"), `engine.test.mjs:476` (formula only, unmoved) |
| Current SAN | `max(0, max − loss)` (`engine.js:3401`) | `max(floor, max − loss)`, plus `lost`, `floor`, `onFloor`, `band`, `breaker` | every `sanState` reader above, and IP's and Steadied's. Tests: P12a 4b (`rules.test.mjs:1994–1999`: current 0, a restore of `max`), P20a 1 (`:2575–2576`, current 0) |
| Loss writers | stepper/field write `loss` direct (`sheet.js:4122–4127`) | through `Engine.sanLoss(ch, delta)` / `setSanLost` | `smoke-sheet-skills-grid.test.mjs:386` (+1 loss is 1, unmoved) |
| IP restore | `min(floor(loss), max)` (`engine.js:3590`) | `sanState(ch).lost` | Progression's restore row (`sheet.js:3756–3772`), smoke-progression-spend/-log (loss 12: unmoved) |
| Steadied | `min(points, san.loss)` (`engine.js:3991`), apply `:4048` | `lost` | `engine.test.mjs:8137–8146` (loss 12, 4: unmoved) |
| Danger colour | `current<=max/2` in `sheet.js:360`, `:391`, `:550`, `:1717`, `:1821`, `wizard.js:85` | `san.band` set | the six; grep the class names `danger`, `bad`, `over` near `san` |
| Trackers' Sanity card | stepper + "recovery is a story, not a button" (`sheet.js:1820–1823`) | stepper, band line, SAN Breaker Check, Recover; the sentence goes | `smoke-sheet-*` that read `.trk[data-float="san"]` or its text (grep "story, not a button": none in tests at `048c3b7`) |
| The landed beat | `landedFrom` flags Pain up (`shared.js:442–450`) | also `sanBand` when a loss enters a lower band; the band line takes it once (`landedCls("sanband")`) | reduced motion (`calm()`), Undo never beats |
| Help | Trackers' `for` (`shadows-data.js:5127`) | names SAN Breaker Check and Recover | `sheetGuide is shaped` (`engine.test.mjs`), the help-panel smoke (`smoke-sheet-help-panel.test.mjs:419`) |
| `sanityRules` | absent | new data key, every field read or text | `every data key is read by code` (Decision 135); voice (`voice.test.mjs`) |

**Every reader that draws the same number** (the twins): vitals pill, pinned vitals drawer, Main's card, popover,
Trackers card, wizard vitals, print, GM seat line, export. The floor reaches all of them through `sanState`/`derived`;
the danger colour reaches the first five and the wizard's (OQ5), the band line the popover, Main's card and Trackers.

## 6. Read first

`CLAUDE.md` (constraints 7, 8, 9, 10; *Decisions*; *Change tiers*). SCHEMA §4: **235** (the cut and `modFloor`), **227**
(IP restore), **217** (Steadied), **316** and **317** (the beats), **224** (holding spells, which this doesn't touch).
`private/crb/0300_Core_Mechanics.md` › Sanity, `0540_Conditions_and_Recovery.md` › Sanity Loss and › Pain Levels'
floors, `0550_Downtime.md` › Sanity and › What Doesn't Recover. Code: `sanState`, `derived`, `ipCost`/`spendIP` restore,
`minorChoice`/`takeMinorChoice`, `addCondition`, `painState`, `naturalHealing` (the shape Recover copies), `carriedGear`
and `gearUseHtml` (Speed Heal's gear line), `actPanelHtml`/`actInput` and the Rest panel, `landedFrom`/`landedCls`.

## 7. Out of scope

- **Maximum SAN from cyberware** (W90), and removing a part (`0550`'s 60/65).
- A band in the **GM seat line**, the print sheet or the export: they get the floor through `sanState`, nothing else.
- **Ending Conditions at the end of a scene**, a once-a-scene memory of triggers, and the weekly isolation check: text.
- **A spell's charge**: not tracked; the break's note says a charging Arcanist loses it.
- Liar's "reduced by 30% for the next 24 hours", and any timed SAN.
- Numbering the band's "−1" as a die or a TN: the sheet prints the book's words.

## 8. The shapes

**Data** (`shadows-data.js`):
- The SAN derived row: `"modFloor": 10` (was 1). `floor` and `cap` stay.
- A new top-level `"sanityRules"`, beside `recoveryRules`:

```
"sanityRules": {
  "breakerText": "Roll d% at or under your Current SAN. Hold, and nothing is lost. Break, and you lose SAN by severity and take a Condition for the rest of the scene.",
  "severities": [
    { "id": "minor",  "name": "Minor",  "loss": 5,  "conditions": ["disoriented"], "example": "A corpse in the wrong place; a Mark revealed; a Zombie getting back up." },
    { "id": "major",  "name": "Major",  "loss": 10, "conditions": ["frightened"], "noSource": ["disoriented"], "example": "A friend's body; a Ghoul feeding; a Fledgling frenzying on someone it knows." },
    { "id": "severe", "name": "Severe", "loss": 20, "conditions": ["stunned", "frightened"], "stunNote": "1 round", "example": "Something coming through a Gate; the attention of a Court-level power." }
  ],
  "onceText": "The same trigger is checked once per scene, and usually only the first time you meet it.",
  "isolationText": "Prolonged isolation is a Minor check once a week.",
  "chargeText": "Charging a spell? A break loses the charge, the same as taking a hit.",
  "floorText": "SAN never drops below 10%. On the floor, a break moves nothing: you and your GM decide together what comes next.",
  "bands": [
    { "from": 40, "to": 49, "text": "−1 to WILL Essence checks against fear." },
    { "from": 30, "to": 39, "text": "−1 to all WILL Essence checks." },
    { "from": 20, "to": 29, "text": "−1 to all WILL Essence checks.", "minorInsanity": 1 },
    { "from": 10, "to": 19, "text": "−2 to all WILL Essence checks.", "minorInsanity": 2 }
  ],
  "minorInsanityText": "Minor Insanity works as the Disadvantage: work out the trait with your GM. Gained this way, it doesn't lower your SAN, and it lifts when you climb out of the band.",
  "recovery": { "perDay": 5, "vrMultiplier": 2, "gear": "mindscape-visor",
    "text": "Uninterrupted rest or meditation brings back 5% SAN a day, never above your Maximum SAN.",
    "vrText": "VR therapy doubles the daily rate." }
}
```

The text is the book's, cut; it goes to the voice pass (§9). `example` is shown in the panel beside each severity.

**Engine** (`engine.js`), each total (constraint 8):
- `sanState(ch)` → `{ max, loss, current, lost, floor, onFloor, band, breaker }`. `floor` is the SAN row's `floor` (10),
  `current = max(floor, max − loss)` (when `max ≥ floor`, which the new floor makes always), `lost = max − current`,
  `onFloor = current === floor && lost > 0`, `band` the `sanityRules.bands` row holding `current` or `null`,
  `breaker = { target, pain, floor }` with `target = max(painState.breakerFloor ?? floor, current + painState.breakerPenalty)`
  (OQ1). A hostile `loss` (string, NaN, negative) reads as 0, as today.
- `sanLoss(ch, delta)` → `{ ok, from, to, stopped }`: the one writer. New `lost = clamp(lost + delta, 0, max − floor)`,
  written as `trackers.san.loss`. `stopped` is true when the floor took some of it. Refuses a non-integer.
- `setSanLost(ch, n)` for the field: the same clamp.
- `sanBreak(ch, { severity, sourcePresent, source })` → `{ ok, why, lost, conditions, onFloor }`: `sanLoss(severity.loss)`
  then `addCondition` for each id (Major with `sourcePresent === false` uses `noSource`; a `source` string becomes the
  Frightened entry's `note` "of <source>"; Severe's Stunned gets `stunNote`). A Condition already held is skipped, not a
  refusal (`addCondition`'s no-stacking rule). On the floor the loss is 0 and the Conditions still land (OQ2).
- `sanRecovery(ch, { days, vr })` → `{ perDay, days, multiplier, proposed, lost, gear }`: `proposed = min(lost, perDay ×
  days × (vr ? vrMultiplier : 1))`; `gear` is the carried Mindscape Visor, if any (OQ7). Applying is `sanLoss(ch, −n)`.
- `derived()`: SAN's `modFloor` 10 from the data, and after `adjFor(ch,"SAN")` SAN alone is floored at its row's `floor`
  (OQ6): `out.SAN = Math.max(<the row's floor>, out.SAN + adjFor(ch,"SAN"))`. Line 960 already names SAN; the guard
  (Decision 135) bans archetype ids, not stat ids.
- `ipCost` restore and Steadied read `sanState(ch).lost`.
- `migrate()`: nothing. A stored loss past the floor is clamped on read and normalised by the next write.

## 9. The UI

**The Sanity card on Trackers** (`sheet.js:1820`), in this order:
1. The number, as now; danger while a band applies (OQ5).
2. The stepper and the field, through `sanLoss`/`setSanLost`. At the floor, **+1 loss** is disabled and the line under it
   reads `floorText`.
3. The **band line** when a band applies: its `text`, and for 20–29 and 10–19 "Minor Insanity, rank N" linked to the
   term, with `minorInsanityText` on the term's tip. It takes the landed beat once when a loss enters it.
4. Two buttons in `trk-actions`: **SAN Breaker Check** and **Recover**, disabled while another panel is open, as Rest is.
5. The max line, without "recovery is a story, not a button". When the floor lifted a cut, the breakdown says so:
   "EMP 1 × 10 = 10% − 5 Minor Insanity → 10% (floor 10)".

**SAN Breaker Check panel** (an act panel, `kind: "sanbreak"`): the target as a big number ("Roll 35% or under"), the Pain
part named when there is one, `breakerText`, `onceText`, `isolationText`, `chargeText`. Then **Held** (closes, writes
nothing) and **Broke** with three severity choices, each with its loss, its Conditions and its `example`. Major asks
"Is the source still there?" (yes: Frightened, with an optional "of what" field; no: Disoriented). Apply is one commit,
labelled `SAN Breaker Check: Major, −10 SAN, Frightened (of the Ghoul)`; on the floor `…, on the floor, Frightened`.
Focus returns to the SAN Breaker Check button.

**Recover panel** (`kind: "sanrest"`): Days of rest, a **VR therapy** check (ticked and named "your Mindscape Visor" when
one is carried, OQ7), and SAN recovered (the proposal, editable down, never past `lost`). `recovery.text` and `vrText`
above. Apply commits `Recovered 3 days (VR therapy): +30 SAN`. Refused when nothing is lost, with the reason.

**The popover** (`sheet.js:1716`) and **Main's Sanity card** (`:550`): the band line under the number; danger per OQ5.
The vitals pill and the pinned drawer's row (`:391`): danger per OQ5 only.

**Help:** Trackers' `for` names **SAN Breaker Check** and **Recover**.

**Copy for the voice pass:** every string above in `sanityRules`, the two panel titles, the button labels, the band line,
the floor line and the Activity log labels. The builder pastes each into the PR as it renders.

## 10. Worked examples, as named tests

In `tests/rules.test.mjs` unless named, each written first and shown failing on `main`:
1. **"O1 1: Current SAN stops at 10, and a loss past it isn't recorded"**: EMP 7, lost 55 → 15; `sanLoss(+10)` → 10,
   `stopped`, `loss` 60; another `+5` → 10, `loss` 60, `onFloor`.
2. **"O1 2: a cut stops Maximum SAN at 10 (0300), so a cut at EMP 1 vanishes"**: EMP 3 + Hallucinations → 10 (was 5);
   EMP 1 + Minor Insanity 1 → 10; EMP 6 + Berserker still 45. Rewrites P20a 1's `max 1` and "EMP 1 is 10, less 5" lines.
3. **"O1 3: an Admin adjustment doesn't take SAN under 10"**: EMP 2, adjustment −15 → 10 (OQ6).
4. **"O1 4: a stored loss past the floor reads as the floor, and IP sells only what shows"**: EMP 7, `loss` 200 →
   current 10, `lost` 60; `ipCost(restore, san, 61)` refused, 60 is 300 IP. Rewrites P12a 4b.
5. **"O1 5: 0540's severities: Minor 5 Disoriented, Major 10 Frightened or Disoriented, Severe 20 Stunned and Frightened"**:
   the table read from the book (`0540` › Sanity Loss) against `sanityRules.severities`, and `sanBreak` on EMP 7 for each.
6. **"O1 6: a break on the floor moves no SAN and still takes its Condition"** (OQ2).
7. **"O1 7: 0540's bands, from 49 down to 10, and none at 50"**: the table read from the book against `sanityRules.bands`;
   `sanState(...).band` at 50, 49, 40, 39, 29, 20, 19, 10; Maximum SAN unchanged at every band.
8. **"O1 8: the SAN Breaker target is Current SAN less Pain's Breaker penalty, never below 10"**: current 45, Pain 2 → 35;
   current 12, Pain 3 → 10.
9. **"O1 9: 0550: 5 a day, VR therapy doubles it, never past Maximum SAN"**: lost 20; 3 days → 15; 3 days with VR → 20;
   the book's line pinned.
10. **"O1 10: Steadied restores only what shows"** (`engine.test.mjs`): `loss` 200 at EMP 7, Steadied's 10 → lost 50.
11. **"O1 11: one press of a break is one commit and one Undo"** (`smoke-sheet-*`, the Trackers file): Major with a
    source, the Activity log label, Undo restores SAN and the Conditions.
12. **"O1 12: Recover with a carried Mindscape Visor ticks VR therapy and names it"** (smoke).

## 11. Tests beyond the examples

- **Totality:** `sanState`, `sanBreak`, `sanRecovery` and `sanLoss` on `hostile.test.mjs`'s files, and on a character
  whose `trackers.san` is missing, a string, or `{ loss: "x" }`.
- **Data guards:** every `sanityRules` key read or text (Decision 135); every severity's Condition id exists (the
  "every id the game data points at exists" test); the bands don't overlap and cover 10–49.
- **Voice:** `sanityRules` text through `voice.test.mjs`.
- **Mutation-test:** put `modFloor` back to 1 (O1 2 fails); drop the floor in `sanState` (O1 1, O1 4); drop the Pain part
  (O1 8); let a band add a `derivedMod` (O1 7's unchanged maximum).
- **Nothing else moves:** the engine-outputs diff (*How exact to be*) over every archetype and trait at `main` and on the
  branch: only SAN's maximum for cut characters under 10, and the new `sanState` fields, may differ.

## 12. Steps

1. Snapshot the engine's outputs on `main` in a scratch worktree (*How exact to be*).
2. Write §10's examples; show them failing on `main`. `npm run test:fast`.
3. Data: `modFloor`, `sanityRules`, the game-data bump. `npm run test:fast`.
4. Engine: `sanState`, `sanLoss`, `setSanLost`, `sanBreak`, `sanRecovery`, `derived`'s floor after the adjustment, IP and
   Steadied. Rewrite the expected tests (§13). `npm run test:fast`.
5. UI: the Sanity card, both panels, the band line, the danger colour, the beat, Help. `npm run test:fast` and
   `npm run test:sheet`.
6. `node tools/sample-table.mjs`; the decision, its INDEX line, 235's marks; CHANGELOG, `npm run changelog`, `npm run bump`.
7. Dev preview (`shadows-dev-preview`, a locked character seeded per memory): lose SAN to the floor; each severity;
   Major with and without a source; a band crossed (the beat, and none under reduced motion); Recover with and without a
   visor; Undo after each; the popover and Main at phone width (`npm run phone-check`).
8. `npm run verify` in the background; open the PR.

## 13. Stop and ask

**Stop** if: a CRB line §10 reads has moved
from the 2026-12-03 mirror; a test other than those below breaks; the engine-outputs diff moves anything §11 doesn't
allow.

**Not a stop** (expected breaks, rewrite them): `rules.test.mjs` P20a 1 (the `max 1`, "EMP 1 is 10, less 5" and
"current 0" lines) and P12a 4b (current 0, the `max` restore); the version literals the bump moves; the sample table.

## 14. Close-out

`close-the-session` for **Rule or shape**: the decision (N) with its INDEX line and 235's marks; STATE rewritten (W134
off the waiting lists); W134 moved whole to `docs/log/wishes-granted.md`; a log entry; a `shipped.md` row with the PR
number; CHANGELOG under the new minor, in player voice, for example:
- *Sanity has a floor: it never drops below 10%, and a cut from a Disadvantage stops there too.*
- *The Sanity card has a **SAN Breaker Check**: it shows what to roll, and a break takes its SAN and its Condition in one
  press.*
- *Low Sanity shows what it costs while you're in it, and **Recover** brings SAN back with days of rest.*

**PR title:** `O1: Sanity on the sheet (W134; Decision N)`. Body: the template's sections, **Where the order didn't fit**
included, and every new string as it renders, for the voice pass.

**Review checklist:**
- The floor in all nine twins (§5), including the print sheet and the GM seat line.
- No writer of `trackers.san.loss` outside `sanLoss`/`setSanLost` (grep `san.loss =`).
- A break on the floor, a Major with no source, a Severe with Stunned already held: in the browser.
- The band's Minor Insanity never appears in Disadvantages, IP's buy-off list, or `derivedParts`.
- The beat plays once per band entered, never on Undo, never under reduced motion.
- Each mutation test, re-run.

## 15. Handing it over

The building and reviewing prompts in `WORK-ORDERS.md` › *The prompts*, with this file's path. This order's traps:
- **235 rejected this floor.** It is superseded in part, not forgotten: the breakdown line has to say the floor lifted a
  cut, or a player with EMP 1 and Minor Insanity sees a Disadvantage that does nothing and no reason.
- **Steadied reads the stored loss**, not what shows, unlike IP. Both move to `lost`; the Steadied test at loss 4 must
  still restore 4, not 10.
- **Don't store loss past the floor**, and don't clamp it in `migrate()`: a stored input stays as written until a
  writer touches it (constraint 7).
- **Mount `private/`** in the worktree (`git submodule update --init private`) before the first test, and rerun
  `node tools/sample-table.mjs` after the data bump.
