# Work order CH7: chrome raises TOL, Frames have no slots, and one of each part to a place

**Plan:** [cybernetics](../cybernetics.md), session CH7, its last. Three rulings from 2026-12-21, the first Deighton's, relayed by Ken:

1. "Cybernetics that raise a stat can grant a synergy bonus, thus raising TOL (like BOD)", and "there is no cap on gear that can raise your stats".
2. Ken, in the same message: "we should remove 'Mod slots' -- you can slot in as much as you want. The soft limit will be sanity loss and cost."
3. Ken, the same day, answering CHQ118: "we should make it so it is unique per location? Like you can't have 15 punch spikes in your hand, but you could have one in each hand."

The first answers CHQ100, which CH6 left for a session of its own, and drops the +4 cap CHQ100 carried. The same day Ken reported that Deighton turned down the makers and the other proposals, so there is no CH6b.

**Status:** **approved by Ken, 2026-12-21.** Not started. EN2 has merged (#500), so it's ready once the pre-flight greps are re-run. Drafted the same day by Claude (Opus) from `main` at `6f65dec`. Ken answered CHQ116–CHQ118 (§4). His third answer added Decision N+2, which was read against the code but not prototyped.
**Branch:** the builder's own, cut from `main`.
**Runs beside:** nothing. **It waited for EN2's PR to merge** (#500, done): both change `sheet.js`, the versions, STATE, the ledger and the changelog, and EN2 draws the TOL and Chrome blocks this order makes move. Re-run the pre-flight's greps on `main` before the builder starts.
**Tier:** Rule or shape, with a character schema bump (a stored key goes).

**Pre-flight:** against `6f65dec`, by a prototype of both rules in the engine (six lines, thrown away) and a probe script run on `main` and on the prototype.

- **No loop.** `derivedCore` calling `chromeLift` looked circular, since `chromeSan` reads `derivedCore`. It isn't: `chromeLift` → `chromeGrants` → `cyberware` uses `chargeOf`, never `chromeSan`. A test pins it, because `chromeGrants` has a `catch` that would turn a loop into "no bonuses" in silence.
- **Probes** (every Basic Stat 8, Class I NCI):

| Character | `main` | Prototype |
|---|---|---|
| No parts | TOL 7, WILL 7 | the same |
| Muscle Fiber (+3 BOD, BOD 11) | TOL 7, WILL 7, SAN 75 | TOL 10, WILL 10, SAN 75 |
| Six Muscle Fibers (BOD 26; Decision N+2 now refuses the second) | TOL 7, SAN 60 | TOL 13, SAN 60 |
| A powered +4 BOD part, 3 Exhaustion: off, on, off | 4/7, 4/7, 4/7 | 4/7, **7/10**, 4/7 |
| Arcanist with Muscle Fiber | Spell Power 8, Spell Attack 16, starting spells count from 7 | Spell Power 11, Spell Attack 19, **starting spells count from 10** |

- **The last row is a trap.** `startingSpells` (`engine.js:5424`) reads `derived(ch).TOL`, so installing a part in play would hand an Arcanist three more starting spells. §3's first decision keeps that count on the stored stats.
- **Expected breaks, from running `test:fast` and `test:sheet` on the prototype:** the first four tests in §13 and no others (1,898 of 1,902 pass). The prototype kept the slot fields, so §13's last bullet is from grep, not from a run.
- **No released file holds chrome.** Every CH session is under `[Unreleased]`; the last release is 0.99.0. So dropping the stored `modSlots` loses nothing of a player's (CHQ84's reasoning).

**Carried over:** nothing from CH6's review beyond W202, which stays a wish.

---

## 1. Goal and Done when

A player installs Muscle Fiber Reinforcement. Their BOD goes from 8 to 11, and their TOL goes from 7 to 10, everywhere TOL shows, with the breakdown saying why. They fill an arm with as many different Mods as they can pay for, and put a Punch Spike in each hand, but never two in one.

**Done when:**
- A working part's stat bonus moves TOL (and WILL, CHQ116) by the change in that stat's synergy bonus. A powered part's counts while it's on.
- Exhaustion never moves when a part goes on, off, in or out. Current TOL is still max less Exhaustion.
- Requirements, Focus caps, IP prices, SAN and starting spells still read the stored stats.
- A second copy of a Body Shop part is refused where one already sits, with a reason, and allowed on the other side.
- No cyberware screen, message, print line or data row mentions a Mod Slot, and no install is refused for want of one.
- Weapon and armor mod slots are unchanged.

## 2. Tier, versions, numbers

- **App:** the next minor. **Game data:** the next (computed values and data keys change). **Character schema:** the next (`cyberware[].modSlots` goes).
- **Decisions N, N+1 and N+2**, the next free numbers when built. No flags open or close.

## 3. Decisions, drafted in full

```
N. **Chrome's stat bonus reaches TOL and WILL through the stat's synergy bonus, with no cap; what a character qualifies for still reads the stored stat.**
     *<date> · Deighton, via Ken + Claude · Touches: derivedCore, derived TOL, derived WILL, derivedStats, chromeLift, derivedBreakdownStr, startingSpells, tolLeft, chromeCapacity, chromeCheck, spellPower, spellAttack, baseStatTable, Muscle Fiber Reinforcement, Decision 98, Decision 109, Decision 195, Decision 350, CHQ22, CHQ100, CHQ116, CHQ117, CH7*
     - **Decided:** TOL and WILL add the synergy bonuses of the stats as working chrome leaves them: a passive part's always, a powered part's while it's on. There is no cap, on one part's sum or on the stat. Exhaustion doesn't move when a part goes in, out, on or off, so max and current TOL move together. A form's lift still reaches neither (195). SAN reads the stored EMP. Requirements, Focus caps, IP prices and an Arcanist's starting spells read the stored stats.
     - **Why:** Deighton, 2026-12-21: a stat raised by chrome grants its synergy bonus, and gear that raises a stat has no cap.
     - **Rejected:**
       - A +4 cap on the BOD bonus for TOL (CHQ100): Deighton ruled there is none.
       - TOL alone, with WILL left on the stored stats: both are sums of the same synergy bonuses, and the sheet would need an exception no one ruled (CHQ116).
       - Holding current TOL still, as an Aberration does (109): switching a part on would write Exhaustion, and off again would have to unwrite it.
       - Starting spells from the raised TOL: they are chosen at creation, and a part bought in play would add some.
     - **Replaces:** Decision 350 in part (derived stats read the stored stat; TOL and WILL no longer do). Extends 98.
     - **Revisit if:** a powered part that raises its own capacity breaks play; Deighton rules on forms.
     - **Built:** …

N+1. **A Frame has no Mod Slots: it takes any number of Mods and Features that fit it, and Sanity and price are the limit.**
     *<date> · Ken + Claude · Touches: cyberware[].modSlots (removed), cyberware (data) modSlots, slotsUsedIn, cyCheck, editCyberware, catalogFits, cyberwareLine, cyberwareRules.categories holdsMods, cyPartHtml, the part dialog, the Body Shop browser, print's Cybernetics page, fits, Decision 347, Decision 357, CHQ105, CH7*
     - **Decided:** Parts neither give nor take slots. A Mod or Feature with `fits` still needs a Frame it fits, and leaves with it. `modSlots` leaves the catalog and the stored row. Weapon and armor mod slots are unchanged.
     - **Why:** Ken, 2026-12-21: "you can slot in as much as you want. The soft limit will be sanity loss and cost."
     - **Rejected:**
       - Keeping the count as a guide with no refusal: a number that limits nothing reads as a rule.
       - Dropping the Frame too: a Jolt-Fist still needs an arm to go in, and DeSync reads where a Mod sits.
     - **Replaces:** Decision 347 in part (Frames with free slots); 357 in part (Mod Slots in the catalog).
     - **Revisit if:** playtests show Sanity and price don't hold.
     - **Built:** …

N+2. **A place on the body takes one of each Body Shop part, unless the part's `max` says more.**
     *<date> · Ken + Claude · Touches: catalogFits, cyCatalogChoices, installCatalog, editCatalogRow, editCyberware, cySpot, cyberware (data) max, cyberwareRules.locations partOf, the part dialog, FlexSteel Skin, Muscle Fiber Reinforcement, Snap Reflexes, Punch Spike, Cyber Oculus, Decision 357, CHQ118, CH7*
     - **Decided:** A part can't go in where a copy of it already sits. The places are the head, the torso, each arm, each leg and Full System. An arm and the hand on the same side are one place, as are a leg and its foot. A Mod or Feature sits where its Frame does. `max` is now how many one place takes, and is 1 when a part has none; FlexSteel Skin keeps its 3. Different parts share a place freely. A custom part isn't counted.
     - **Why:** Ken, 2026-12-21: no fifteen Punch Spikes in one hand, but one in each hand is fine. It also stops a Full System stat part from stacking with itself, now that a stat has no cap.
     - **Rejected:**
       - No limit: six Muscle Fibers was BOD 26 for 18 SAN.
       - One per body: a Punch Spike in each hand should work.
       - Arm and hand as two places: an Arm / Hand Replacement includes the hand, so a Hand Replacement beside it would put two Punch Spikes on one side.
       - Matching custom parts by name: a rename would get round it, and a custom part is the GM's call.
     - **Replaces:** Decision 357 in part (`max` counted the whole body).
     - **Revisit if:** the book sells a part meant to be doubled up in one place (give it a `max`).
     - **Built:** …
```

Mark 350, 347 and 357 `→ **Superseded in part by**` in SCHEMA §4 and INDEX §3.

## 4. Questions for Ken, answered 2026-12-21

| # | Ken's answer |
|---|---|
| **CHQ116** | **Yes.** "It can raise WILL as well." |
| **CHQ117** | **Allow it.** "We are not going to limit folks going crazy (for fun!)" |
| **CHQ118** | **(b) One of each part per location** (Decision N+2). **(a)**, the floor of 10 on maximum SAN, he didn't mention, so its default holds: leave it |

Ken, approving: where a part says a max, use it, so FlexSteel Skin keeps its 3. An Upgrade isn't a Mod: it sits on the body, never in a Frame, and all 15 are Torso or Full System, so each is once per body but FlexSteel.

One place per head means one Cyber Oculus, which reads as the pair of eyes. Ken was told and didn't change it. If a character should buy one per eye, that's `"max": 2` on the part.

The questions as asked:

| # | Question | Default |
|---|---|---|
| **CHQ116** | Deighton named TOL. **WILL** is built from the same bonuses (1 + BOD + INT + EMP). Does chrome raise it too? It matters for casters: an Arcanist's Spell Power and Spell Attack read WILL, so Muscle Fiber takes Spell Power from 8 to 11 in the probe | **Yes, both.** It's the same synergy bonus, and leaving WILL out would be an exception nobody ruled. Worth a line to Deighton, because of Spell Power |
| **CHQ117** | A powered part that raises BOD raises its own capacity while it's on: at 4/7 TOL, a 1-Energy +4 BOD part makes it 7/10. No Body Shop part does this today (Muscle Fiber and Snap Reflexes are both passive), but a custom one can | **Allow it.** It follows from the ruling, and the player pays Energy for it. If it goes off mid-fight, TOL drops back, to zero or below if they're worn down |
| **CHQ118** | Two places where Sanity stops being a limit. **(a)** Maximum SAN never goes under 10 (Decision 354), so once chrome has a character there, every further part costs no Sanity. **(b)** The same part can go in again and again: six Muscle Fibers is BOD 26 and TOL 13 for 18 SAN and Ç108,600. Price is the only limit left in both | **Leave both, and tell Deighton.** "One per body" is a one-word data edit for any part (`max: 1`), so it can land whenever he wants it. If you'd rather settle one now, I'd put `max: 1` on Muscle Fiber and Snap Reflexes |

**Not asked, since the rulings settle it:** weapon and armor mod slots stay. They cost no Sanity, and their counts are the book's (`0530`, and four Majors that add slots).

## 5. The assumption sweep

Readers found with `grep -n "baseStatTable\|statTable(\|derived(\|\.TOL\b\|\.WILL\|tolLeft"` over `src/`, and `grep -n -i "modslot\|mod slot\|slotsUsed\|givesSlots"`.

**TOL and WILL**

| What | Today (where) | After |
|---|---|---|
| `derivedCore` | `baseStatTable` for every row (`engine.js:971`) | `sumOfModifiers` rows read `derivedStats(ch)`; `percent` (SAN) still reads `baseStatTable` |
| `derivedBreakdownStr` | `baseStatTable` (`sheet.js:267`), so the rise would show as an unexplained "+ 3 bonus" | Reads `Engine.derivedStats` for a sum row. Its INT, BOD and COOL figures add up to the total |
| `startingSpells` | `derived(ch).TOL` (`5424`) | TOL without chrome's lift. The Origin's count and the roll are unchanged |
| `sfr` | `derived(ch)[f.stat]`, WILL (`1045`) | Unchanged in code. Supernaturals take no chrome, so no pool moves. A test says so |
| `spellPower`, `spellAttack`, the improvised builder | `derived(ch).WILL` (`4704`, `4736`, `4945`) | Follow WILL (CHQ116). `spellAttack`'s REF is the stored score (`4737`) and stays so |
| `panelMax`, `tolLeft`, `casting`, `chromeCapacity`, `chromeCheck` | `derived(ch).TOL` through the panel (`6791`, `5177`, `6315`, `6324`) | Follow, no edit. On Aux, a rise that lifts current TOL to the Aux value reads as TOL's capacity while it lasts; only rest clears the stored `aux`, as now |
| `keepCurrentTOL` | An Aberration's change in max (`4650`) | Unchanged. It compares TOL before and after its own write, with the same chrome in both |
| Honed's list | Shows `derived` WILL and TOL (`4274`) | Shows the raised value. What Honed adds is unchanged |
| `requirements`, Focus caps, IP prices, `statAtCap` | `baseStatTable` / `statValue` | Unchanged |
| Vitals panel, strip, Main, Trackers, print (`sheet.js:314`, `369`, `408`, `599`, `4099`), wizard | `Engine.derived` / `tolLeft` | Follow, no edit. The wizard sees only an issued NCI, which gives no stat |
| EN2's panel | Reads `tolLeft` and the TOL block | Follows. Check on `main` once it lands |
| A part goes Offline, Rejected or Fried, or its NCI goes | `chromeGrants` skips an offline, dead or single-use part (`6540`) | TOL falls with it, no edit. A Rejected part still gives its bonus, as now |

**Mod Slots**

| What | Today (where) | After |
|---|---|---|
| The catalog | `modSlots` on every part | Gone. Six Frames' Effects say "Provides n Mod Slots." (`shadows-data.js:5140`, `5141`, `5183`–`5186`): reworded, §9 |
| `cyberwareRules.categories` | `givesSlots` on `frame` (`5248`) and its comment (`5235`) | Renamed `holdsMods`. Readers: `engine.js:5602`, `5640`, `5812`, `5827`, `5878`, `6145`; `sheet.js:3658` |
| `cyRow`, `cyResolve` | Clamp and store `modSlots` (`5640`, `5602`) | Neither has the key. An old file's is dropped on load |
| `slotsUsedIn`, `chromeFree` | `5732`, `5797` | Deleted |
| `cyberware()` | `modSlots`, `slotsUsed` on a row and the missing stub (`5806`, `5811`) | Gone. `mods` stays |
| `cyCheck` | Needs 1 slot, refuses past the free count (`5871`–`5889`) | Neither. "Choose a Frame." stays |
| `editCyberware` | Refuses a shrink below what's used (`5933`); `modSlots` in `CY_EDITABLE` (`5924`) | Both gone |
| `catalogFits` | "No Frame here has a free slot." (`6036`–`6042`) | Offers every Frame that fits. The no-Frame message stays. `frames[]` drops `free` |
| `cyberwareLine` | `modSlots` (`6145`) | Gone |
| Loadout's row, print's notes | "n of m Mod Slots used" (`sheet.js:3455`, `4385`) | Gone. The Mods are already listed under their Frame |
| The part dialog | "Mod Slots it gives / needs" (`3637`, `3657`–`3659`) | Gone, with its toggle |
| The Body Shop browser | A **Slots** column (`2662`) and its cell in `catalogCellsHtml` | Gone. `cols` follows `head.length` |
| `docs/reference/cyberware-gear-v2.tsv` | A Mod Slots column, and the six Effects | Column dropped, the six Effects as §9. The test that reads it (`engine.test.mjs:18875`) follows |
| `CHANGELOG.md` | "Frames with their Mods in their slots" (`[Unreleased]`, **Install chrome**) | Edited in place: nobody has seen it |
| **Not this:** `modSlots` on weapons, armor and Majors | `2525`, `12414` in tests; `row.grants` type `modSlots`; `modNote` (`4520`) | Untouched. The key has the same name, so never search and replace it |

**One to a place**

| What | Today (where) | After |
|---|---|---|
| `max` in `catalogFits` | Counts copies on the whole body, and only for a part that has it (`6031`) | Counts copies in the place; no `max` means 1. Only FlexSteel Skin has one, at Full System, so its 3 and its message don't move |
| The Frames offered | Any that fit with a free slot (`6036`) | Any that fit whose place has no copy. None left: a `why` |
| The sides offered | Always both (`sheet.js:3714`) | `fit.sides`, the open ones. `cyCatalogChoices` refuses a taken side too, since the dialog isn't the gate |
| `editCatalogRow` | `self` is left out of the count (`6109`); a "no free slot" `why` is waved through (`6110`) | Same, and the row's own Frame and side are always offered, so a note can be edited on a row that is already over |
| **Moving a Frame** (`editCatalogRow`'s side; `editCyberware` on a custom Frame's location or side) | Its Mods go with it, unchecked | Refused if one of its Mods has a copy where it's going |
| `cyberwareLine`'s `buy` / `add` | `fit.why` (`6137`) | Follow, no edit |
| `migrate()` | Keeps every row | Unchanged. It never drops a part for being a copy |
| `chromeOffline`, the DeSync choice | `cyberwareLocations`: arm and hand apart | Unchanged. DeSync is not this rule; don't fold `partOf` into it |
| `shadows-data.js:5136`'s comment | "`max` is how many a body takes" | "how many one place takes; 1 when absent" |

## 6. Read first

- `CLAUDE.md`: constraints 6, 7, 8 and 10.
- SCHEMA §4: Decisions 98, 109, 195, 235, 347, 350, 354, 357, 358.
- `engine.js`: `baseStatTable`, `statTable`, `derivedCore`, `derived`, `chromeGrants`, `chromeLift`, `chromeSan`, `startingSpells`, `cyRow`, `cyResolve`, `cyCheck`, `editCyberware`, `catalogFits`.
- `sheet.js`: `derivedBreakdownStr`, `cyPartHtml`, the part dialog, `catalogResultsHtml`, `catalogCellsHtml`.

## 7. Out of scope

- A form raising TOL or WILL (195), and SAN from a raised EMP.
- Weapon and armor mod slots.
- `naturalArmorCap`: Natural Armor isn't a stat. It stays `null`.
- Makers, tuning, Frame variants and the proposed parts: turned down.
- F61, F62, F63, W196 and W202.
- The floor of 10 on maximum SAN (Decision 354), and any limit on custom parts.

## 8. The shapes

- **`Engine.derivedStats(ch)`** → `{ STAT: { value, mod, chrome? } }`: the stored stats plus `chromeLift`, never a form's lift. The one reader of what a sum-type derived stat adds up. Total: a bad character gives what `baseStatTable` would, with no lift.
- **`derivedCore(ch, { stored })`**: `stored: true` leaves chrome out. Only `startingSpells` asks for it, and it applies the same adjustments and Aberrations `derived` does, so the count matches `main`'s for a character with no chrome.
- **Stored row:** `cyberware[]` loses `modSlots`. `migrate()` drops it through `cyRow`; the schema bump goes in the same commit, with a line beside 0.41's comment.
- **Data:** a catalog part loses `modSlots`; `frame` has `holdsMods: true`; the `hand` location has `partOf: "arm"` and `foot` has `partOf: "leg"`.
- **`cySpot(row, frames)`** → a key for the place a row sits in: its Frame's location if it has one, else its own, taken through `partOf`, with the side. Private to the engine. `catalogFits` and the two edit paths use it, and nothing else decides a place.

## 9. The UI

- **The TOL and WILL breakdowns** use the raised stat's bonus and name chrome once where it counted, for example `1 + INT 2 + BOD 5 + COOL 2 = 10 (chrome: BOD 8 → 11)`: the stored score, then the score with chrome (Ken's voice pass, 2026-12-22).
- **Switching a bonus part on Main** redraws TOL wherever it shows, with no toast of its own.
- **The six Frames' Effects** (voice pass): "Eye replacement. Holds any Mods or Features that fit." / "Inner-ear replacement. Holds any Mods or Features that fit." / the four limb Frames: "Holds any Mods or Features that fit."
- **The part dialog** for a Mod or Feature asks which Frame, and nothing about slots. A side or Frame that already holds a copy isn't offered.
- **New refusals** (tool voice, voice pass): "You already have one. A body takes one." / "You already have one on each side." / "Every Frame it fits already has one." / "There's already one in your left arm." / "Punch Spike is already in your left arm. Take one out first." (moving a Frame).

## 10. Worked examples, as named tests

In `tests/engine.test.mjs`, written first and shown failing on `main`:

1. `CH7 1: a passive part's stat bonus raises TOL and WILL by its synergy bonus` — every stat 8, Muscle Fiber: 7 → 10 for both, SAN still from the stored EMP.
2. `CH7 2: a powered part raises TOL only while it's on, and Exhaustion stays` — the 4/7, 7/10, 4/7 row, and stored Exhaustion is 3 throughout.
3. `CH7 3: there is no cap` — Muscle Fiber beside a custom BOD part, and BOD past 10 follow `statMod`; the expected values are computed from the data's curve.
4. `CH7 4: starting spells, requirements and Focus caps don't move` — an Arcanist's `startingSpells` base is 7 before and after (**passes on `main`; it must fail on a build that skips §8's `stored`**).
5. `CH7 5: a form still raises neither` — a Werewolf in form (passes on `main`).
6. `CH7 6: a Frame takes any number of Mods that fit` — a Hand Replacement with four different Mods; every Frame offered.
7. `CH7 7: an old row's modSlots is dropped on load, and nothing else moves`.
8. `CH7 8: no cyberware data names a slot` — walks `cyberware` and `cyberwareRules` for `modSlots`, `givesSlots` and /mod slot/i.
9. `CH7 11: one of each part to a place` — a second Punch Spike is refused in the left hand and allowed in the right; refused in a left Hand Replacement when the left Arm / Hand Replacement has one; Talons beside it are fine; a second Muscle Fiber is refused; a third FlexSteel Skin is allowed and a fourth isn't; Tremor Sensors go in each leg once.
10. `CH7 12: moving a Frame can't bring two copies together` — for a catalog and a custom Frame; and a note still edits on a loaded row that is already over.

In the smoke files: `CH7 9: the TOL breakdown adds up with chrome in it` (the figures in the string sum to the total), and `CH7 10: Loadout, the Body Shop, the part dialog and print never say Mod Slot for chrome`, with a weapon on the same sheet still showing its own slots. `CH7 13: the dialog offers only the open side`.

## 11. Tests beyond the examples

- **Nothing else moves:** the fixture diff in `docs/WORK-ORDERS.md`, over every archetype, specialization and trait **with no chrome**: identical on `main` and the branch.
- **Totality:** `derivedStats` on `null`, `{}` and a hostile `cyberware`.
- **Mutation-test:** `derivedCore` without the lift (1, 2, 3); `startingSpells` on the raised TOL (4); `derivedStats` reading `statTable` (5); a forced throw in `chromeGrants` (1); `cySpot` without `partOf` (11); no check on a moved Frame's Mods (12).

## 12. Steps

1. The fixture snapshot from a scratch worktree on `main`.
2. The engine tests, failing where §10 says. Then the engine's TOL half; `test:fast`.
3. The engine's slot half, the data and the TSV; `test:fast`. Then one to a place; `test:fast`.
4. `sheet.js`; `test:fast` and `test:sheet`, plus `test:wizard`.
5. Dev preview: an NCI holder installs Muscle Fiber and a custom powered +4 BOD part, switches it on and off with 3 Exhaustion, and reads TOL on Main, the strip, the popover, Trackers and print. The Body Shop at phone width.
6. Close-out, then the full `npm run verify`.

## 13. Stop and ask

**Stop if:** a derived value moves for a character with no chrome; anything outside `cyberware` loses a `modSlots`; a test not listed here fails for a reason other than a version literal or a slot field.

**Expected breaks, not stops:**
- `CH2a: Frames hold Mods in their slots, and take them out with them` (the refusal, the shrink and `slotsUsed` go; the removal half stays).
- `CH3: a powered part's bonus counts only while it's on; a passive part's always` (`a BOD part doesn't raise TOL` expects 5, now 7).
- `CH3 20: a stat bonus shows under the stat…` in the sheet's smoke tests (the same sentence, 5 → 7).
- `CH6 3: the install refuses what the body or the Frame can't take, each with its why` ("No Frame here has a free slot.").
- Any fixture that puts two of one Body Shop part in one place. Change the fixture, not the rule.
- Once the fields go: `smoke-sheet-play-loadout.test.mjs:1783–1799`, `engine.test.mjs:18713`, `18875–18927`, `18946`, `hostile.test.mjs:2055`, `2064`. Fixtures that pass `modSlots` to `installCyberware` still work, since the key is ignored; tidy them.

## 14. Close-out

- The `close-the-session` skill's items for this tier. Changelog, under `[Unreleased]`: "**Chrome raises your TOL.** A part that raises BOD raises your TOL and WILL with it, for as long as it's working. Any stat that feeds them counts." and "**Fill your Frames.** A Frame takes as many Mods as your Sanity and your Çredits will stand, one of each to a limb." Edit **Install chrome**'s "in their slots".
- **This is the plan's last session**, so the same PR closes it: the plan and its orders move to `plans/archive/`, W90 goes to wishes granted, W197–W201 (the turned-down proposals) close, L10 is marked built by CH6 in `loadout-and-gear-v2.md`, and INDEX, STATE and every Plan line follow. If that swamps the diff, it's a Docs PR straight after.
- **PR title:** `CH7: chrome raises TOL, no Mod Slots, one of each part to a place (Decisions N, N+1, N+2)`.
- **Review checklist:** the sweep redone by grep; a no-chrome fixture diff that's empty; weapon mod slots intact in the app; the breakdown adds up; starting spells don't move; TOL right in every place at once after a switch, EN2's panel included.

## 15. Handing it over

The two prompts in `docs/WORK-ORDERS.md`, with this path. Traps:
- `modSlots` is also a weapon, armor and Major key. Edit by section, never by search and replace.
- `chromeGrants` swallows errors, so a mistake there reads as "no bonus", not as a crash.
- `statTable` includes a form's lift. `derivedStats` must not.
- `naturalArmorCap` and the 1–10 limit on one custom bonus aren't the cap Deighton ruled out. The first isn't a stat, and the second is a field's range.
