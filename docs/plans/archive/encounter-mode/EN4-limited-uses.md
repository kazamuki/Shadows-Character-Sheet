# Work order EN4: limited uses

**Plan:** [encounter-mode](../encounter-mode.md), session EN4: §2 (*Limited uses*), §3 (`trackers.uses`), ENQ16, ENQ28, ENQ30, and
the **Use** rows of [EN0's inventory](EN0-inventory.md) §1–§3. What a character can do once a fight, a scene, a session or ever
is counted on the sheet, and comes back when it should.

**Status:** **approved 2026-12-22** by Ken ("Approve"), in the conductor session. ENQ49–ENQ52 are all Default. **Built** (Decisions 369 and 370, PR #515).
Drafted 2026-12-22 by Claude (Opus), EN3's reviewer.
**Branch:** the builder's own, cut from `main`.
**Runs beside:** anything that stays out of `trackers`, `encounterEnd`, `logSession`, the encounter panel, the At Zero checks and
the SAN Breaker panel. TM2 (GM mode, PR 513) does.
**Tier:** Rule or shape, switched off (`FEATURES.encounter`), with a character schema bump.

## Pre-flight

On `b095b5b` (2026-12-22, app 0.108.0, game data 0.74, character schema 0.49), by reading the code and by running a prototype in a
scratch worktree: the 28 tags, `trackers.uses`, its gate and a reader. All thrown away. Line numbers below are that commit's.

| Probe | Result |
|---|---|
| **A gate that keeps only what the character holds** (as `timersOf` does) | It loses an *ever* count. Nine Lives spent 3 times, the Advantage removed, 3 damage; Undo the damage, Undo the removal: the Advantage is back and its count is **gone**. So the gate keeps any count whose id the **data** tags, and readers skip what isn't held (§8) |
| Untouchable, rank 3, `max: { perRank:1 }` | **2 uses, not 3.** `modAt` (`2492`) is `plus + perRank × (rank − 1)`, so a rank's worth is `{ plus:1, perRank:1 }`. `runCost` reads the same two words as `perRank × rank + plus`; the tag uses `modAt`'s |
| A Werewolf, 8 SFR spent with 4 this round, given 6 back through `adjustPanelTracker(−6)` | `spent` 2, but **`turn` 0**: the round's spend is forgotten and the RoU warning goes with it. Seta-16 Surge needs its own write, as `feed()` has (`7988`) |
| End with a use spent, then Undo | The use comes back, because `_gateUses` runs **after** `_gateEncounter`. Run before it, the encounter still reads closed and the use is dropped |
| The 28 tags in the data | Each id is on one row only. A Favored Skill with two Skills reads as two uses, `favored-skill:rifles` and `favored-skill:stealth` |

**What reading found:**
- **The book's Death Save is the sheet's At zero check.** `0540` gives Nine Lives "a free pass on this check without rolling", nine
  times. It's asked in **two** places, Take a hit (`sheet.js:1610`) and the Reset panel (`1781`), which already say "Nine Lives can
  pass this check for you without a roll" and count nothing. `0432` words it differently (nine extra rolls), and so does the
  Advantage's own rule line in the data ("when one fails, roll again from the pool"). Deighton's note leans to the pass: "spend one
  of the lives to automatically succeed a Death Save" (`reference/rulings-2026-10-16.md`). ENQ50.
- **True Faith and Between Forms already have a Start** in the panel (EN3) with no use counted. A second button beside it
  would let a player start one without spending it. One button does both.
- **Outside an encounter there is no panel**, so a session's or a lifetime's use would have nowhere to be pressed. ENQ49.
- **The SAN Breaker Check opens on Trackers only**, encounter or not. Unfazed's offer goes in that form, wherever it's drawn.
- **EN0 missed two "once per day" effects:** Aether Reservoir (an Aberration, 2 TOL) and the Wardbreaker rod. No reset here is a day. ENQ52.

**Carried over from EN3.** *The order's misses:*
- `S.condInfo` was an index into a list three more presses could shorten. The sweep covers **view state** too, not only saved data (§5).
- `logSession`'s row gave the timers' names and not the HP they gave back. §8 says what **each clearing path returns and what its line says**.

*The build's:*
- Two limbs coming back merged into one line with the switch off. Compare the switched-off sheet with **two of the same thing** on it.
- Leaving a typed field ate the next click, or dropped focus. This order adds no typed field; if one appears, it uses `commit`'s `typed`.
- Three lines had no test that would catch them breaking, and 4 of the review's first 20 mutants survived. §11 names mutants for
  the Reset, End, Log session and claimed-row paths.
- **A late redraw finds focus again only through a `data-` attribute** (`keepPlace`, `dataKey`). Every new thing that takes focus has one.
- A shared list crossed into GM mode's claimed row and healed it. §5 checks the copy.
- PR 510 changed `followCondInfo` (it runs with the switch off) and `afterPress`. Read both as they are now, not as EN3's order has them.

---

## 1. Goal and Done when

A player with Untouchable at rank 3 dodges and presses **Use**. The panel says 2 of 3 are left. They End the encounter and all three
are back. Nine Lives pays for a failed fall at zero and says how many are left, for good.

**Done when** (switch on):
- The panel has a **Limited uses** section: each limited effect the character holds, how many are left, and **Use**.
- Past the limit, Use still works, and the row says so: the sheet warns and never blocks (Decision 225's rule).
- Use does what the effect costs and starts in the same commit: a power's SFR, Seta-16 Surge's regain, True Faith's 12 rounds.
- End encounter brings back encounter and scene uses. Log session brings back those and the session's. Nothing brings back an *ever*.
- Nine Lives can answer an At zero check, and Unfazed a SAN Breaker Check, where the check is asked.
- One use can be put back. Every press is one Undo, and puts focus where §9 says.

**Switched off, nothing changes for a player.** The file gains an empty `trackers.uses`.

## 2. Tier, versions, numbers

- **App:** no bump (Decision 173). Player lines go in `changelog-pending.md`.
- **Game data:** no bump: the tags change nothing a character computes with the switch off (68; EN3's `timer` tags are the precedent).
- **Character schema:** the next. The samples are rebuilt (`tools/sample-table.mjs`).
- **Decisions:** N and N+1, the next free on `origin/main`. **Flags:** none.

## 3. Decisions, drafted in full

```
N. **A limited effect is counted as uses spent; its limit and what brings it back are the data's, and only End and Log session clear it.**
     *<date> · Ken + Claude · Touches: trackers.uses, grants limit, usesOf, Engine.limitedUses, useLimited, putBackUse, clearUses, encounterEnd, logSession, _gateUses, undoLastAction, Limited uses, End encounter, Log session, Favored Skill, Untouchable, Nine Lives, Divine Intervention, Spirit Guide, Vanish, W128, W208, ENQ16, ENQ28, ENQ30, ENQ49, ENQ51, EN4*
     - **Decided:** `trackers.uses` holds how many times each limited effect was used. The effect's `limit` tag says how many it
       has (a number, a rank's, a stat's bonus) and what clears it: an encounter, a scene, a session, or nothing. End encounter
       clears the first two; a logged session clears those and its own. Past the limit the sheet warns and never blocks. A count
       outlives losing the effect, so an *ever* use can't be had twice. A use can be put back.
     - **Why:** the count is the input and the rest is computed (constraint 7); a GM may allow one more, as with Rate of Use (225).
     - **Rejected:** storing what's left (a rank bought mid-fight would be wrong); refusing past the limit; dropping a count
       with its effect, as timers do (366): an *ever* count was lost through two Undos; uses inside `trackers.encounter` (ENQ28).
     - **Replaces:** nothing. Extends 225, 359 and 360.
     - **Revisit if:** the sheet knows a scene (W208) or a day.
     - **Built:** …

N+1. **Using a limited effect does what the data says it does: pays its SFR, starts its rounds, or passes the check it answers.**
     *<date> · Ken + Claude · Touches: useLimited, limit.sfr, limit.gives, limit.passes, startTimer, timerStarts, adjustPanelTracker, trackers.sfr, damageRules.atZero.freePass, At zero, Take a hit, Turn Reset, SAN Breaker Check, Unfazed, Nine Lives, Deathless Resilience, Seta-16 Surge, Scent Tracking, Pheromone Aura, Ancestral Wisdom, Predator's Allure, Instinctive Awareness, The Passenger's Eyes, True Faith, Between Forms, ENQ50, ENQ51, EN4*
     - **Decided:** Use is one commit. A power's price is spent through the SFR tracker's writer, counts toward Rate of Use, and is
       refused when the pool can't pay. A price per scene is paid once, and the row then says Paid. Seta-16 Surge's regain never
       lowers the round's spend. True Faith and Between Forms start their rounds from Use, their only button. Nine Lives is a
       third answer to an At zero check, and Unfazed to a SAN Breaker Check. What else an effect does stays its words.
     - **Why:** two buttons for one effect would let one be pressed without the other; `0540` gives the free pass at that check.
     - **Rejected:** applying the +4s, kickers and re-rolls (the player rolls, 11, and each fits one roll); Nine Lives as extra
       rolls (`0432`'s wording; the sheet's check follows `0540`, and Deighton's note leans the same way).
     - **Replaces:** 367 in part (two effects start from Use, not Start). Extends 266, 331.
     - **Revisit if:** Deighton reworks Nine Lives, True Faith or Favored Skill (W130).
     - **Built:** …
```

Mark 367 `→ **Superseded in part by**` in SCHEMA §4 and INDEX §3.

## 4. Questions for Ken

All four answered by Ken, 2026-12-22: **Default**.

| # | Question | Default |
|---|---|---|
| **ENQ49** | Session and lifetime uses matter outside a fight (Spirit Guide, Vanish, Nine Lives), where there's no panel. Where do they show? | **A small "Limited uses" block on Main, under Conditions**, only for a character who has one, with only those uses. The panel shows all of them. |
| **ENQ50** | Nine Lives: `0540` says a free pass on the At zero check, nine times. `0432` says up to nine extra rolls. Which does the sheet play? | **The free pass**, which the check already words that way. The Advantage's own rule line says extra rolls; EN5 corrects it before launch, since players see it now. "Nine Lives" becomes a third answer beside Passed and Failed, and choosing it spends one. The two chapters' wording goes on the book's fix list. |
| **ENQ51** | Can a use be put back? | **Yes: a small "Put one back"** once one is spent, as LUCK has +1. Undo covers a slip; this covers "the GM says that one didn't count" three presses later. It gives back the use only, never the SFR or the rounds. |
| **ENQ52** | EN0 missed two "once per day" effects: Aether Reservoir (an Aberration that recovers 2 TOL) and the Wardbreaker rod. Count them? | **No: leave both as text, and make them a wish.** The sheet doesn't know a day, and a session isn't one. |

**Not asked**, because the plan, EN0 or an earlier answer settles it: past the limit warns (§2 of the plan); one use for each Skill
in Favored Skill; Berserker, Blood Lust and Fanatic are marked when they trigger; a per-scene price is marked when paid;
encounter and scene uses need an open encounter (W208).

## 5. The assumption sweep

Found with `grep -n "\.grants\b"`, `grep -n "_gateTimers\|_gateEncounter"`, `grep -n "encounterEnd(\|logSession("`,
`grep -n "atZero\|sanBreak"`, `grep -n "timerStarts\|data-timerstart"` and `grep -n "S\.act\b\|S\.hit\b"` over `src/`, `tests/` and `tools/`.

**Saved data and the engine** (`engine.js`)

| What | Today | After |
|---|---|---|
| `newCharacter()` trackers (`~150`) | No `uses` | `uses: {}` |
| `migrate()` (`8572`, gates at `8897`) and `undoLastAction` (`8387`) | Gate the encounter, then timers | Then uses: **after** the encounter, in both |
| `encounterEnd` (`7476`) | Returns nine things | Clears encounter and scene uses; adds `usesCleared` |
| `logSession` (`4463`) | Ends the encounter, then the rest | Clears session uses too, and any encounter or scene count; `usesCleared` is End's and its own, each key once |
| `grantSources` (`319`) | Advantages, disadvantages, Majors, the chosen specialization, Origin, powers at rank | The one list of what's held. An archetype power's rank is already right there |
| `timerStarts` (`6589`) | Lists True Faith and Between Forms | Still lists them, each row with `limited: true`. `EN3 7` and the totality test read this list |
| `startTimer` (`6600`) | The one starter | Unchanged. `useLimited` calls it |
| `applyHit`, `applyReset`, `resolveHit` | `atZero: "pass"\|"fail"` | **Unchanged.** The screen turns Nine Lives into "pass" and counts it in the same commit |
| `sanBreak` (`3761`) | Takes a loss by severity | Unchanged: Unfazed loses nothing, so it never calls it |
| `_seatStandIn` (`13546`) | A copy of the player's file | `uses` comes with it and nothing reads it there. A test holds a claimed row's hit and Reset equal with and without |
| `effectTagsFor` (`~566`) | Skips a grant type it doesn't know | A `limit` draws no chip. Checked by the prototype |
| R16 (`rules.test.mjs`) reads `grants[0]` | — | The tag goes **last** in its list |

**The screen** (`sheet.js`)

| What | Today | After |
|---|---|---|
| `encounterPanelHtml` (`510`) | Ends with Conditions and timers, then End | Limited uses between them |
| `timerStartsHtml` (`225`) | Draws every start | Skips `limited` ones. Hallucinations and the crash stay |
| `[data-timerend]`'s focus (`5729`) | Looks for the effect's Start | For True Faith and Between Forms, their **Use** |
| Main (`736`) | Conditions | Then the block of ENQ49, on a player's own sheet only (`S.screen==="sheet"`) |
| `passFail("atZero")` in Take a hit (`1528`, `1611`) and `actPassFail` in Reset (`1678`, `1782`) | Two answers | A third while Nine Lives has any left |
| The sentence beside both (`freePassHeld`) | "Nine Lives can pass this check for you without a roll." | Switched on, with none left, it isn't drawn |
| `hitChoices` (`1476`), Reset's Apply (`6099`) | Pass `atZero` on | Turn the third answer into `"pass"` first, in one helper both use. `hitOutcome`'s preview goes through it too |
| `sanBreakPanelHtml` (`1904`) | **Held** and Apply | Also **Unfazed**, in an encounter, while it has one left |
| `encendPanelHtml` (`1715`) | Lists what runs | One line naming the uses that come back |
| `encounterEndLabel` (`1704`), Log session's label (`~6413`) | — | §8's words |
| GM mode's own At zero prompt (`gm.js:4095`) | Says "on their sheet" for a player | Unchanged |
| Print | — | Nothing is printed: a count is stale by the next press |

**View state that names what this order adds or removes**

| State | Risk | After |
|---|---|---|
| `S.hit.atZero`, `S.act.atZero` | The Reset form stays open in the panel while **Use** on Nine Lives' row takes the last one, or an Undo brings a use back | Apply checks again: none left means a notice and the answer cleared, never a tenth life spent quietly |
| `S.act` for `sanbreak` | End, or Undo of Start, while the form is open on Trackers | **Unfazed** goes with the redraw; its press checks again |
| `S.act.keep` (End's form) | Holds timer keys; True Faith can start under it | By key already. Its row appears ticked |
| `S.condInfo`, `S.condOf` | An index into Conditions | Nothing here adds or removes a Condition except through `applyHit` and `applyReset`, as now |
| `S.encPanel`, `[data-encsec]` | Names a section | A new id, `uses`. The fallback to a section's heading works if the heading has `tabindex="-1"` |
| Every new button | Carries a key | `data-useit`, `data-useback` hold the use's **key**, never an index |

**What Undo can bring back:** a use, with its SFR and its timer; an encounter with its uses; an effect whose count was kept.

**Guards that name things:** the unread-key guard (every key in a `limit` tag is read), CH6's part `KEYS` (no part is tagged),
the architecture guard on ids in code, `EN3: nothing else moves for chrome's timers` (compares all of `trackers`).

## 6. Read first

- `CLAUDE.md`: constraints 5–10; *Decisions*. SCHEMA §4: 11, 225, 266, 331, 359–362, 366, 367.
- `engine.js`: every function §5 names; `picksFor`, `modAt`, `statTable`, `startCheck`, `surgePower`, `feed`, `sfrTrackerPanel`.
- `sheet.js`: every function §5 names; `homeOf` to `focusPanelOpener`; `[data-surgego]`'s handler, the nearest pattern for Use.
- `shared.js`: `commit`, `afterPress`, `keepPlace`, `dataKey`, `attrSel`.

## 7. Out of scope

- **What End does to an effect** (EN5): the withdrawal step, the device going inert, Refuel, Quickstitch. EN5 reads "was Seta-16
  Surge used?" from `trackers.uses` before End clears it, so clearing is the last thing End does to uses.
- **The wrap-up** (EN5). It reads the entries' recorded changes, so nothing is stored for it here.
- Applying a use's bonus to a roll; Favors (a rank change); LUCK (built); anything per day (ENQ52); a scene with no encounter (W208).
- **Nine Lives' own rule line** ("when one fails, roll again from the pool"). A player sees it with the switch off, so EN5 rewrites it (ENQ50).
- GM mode showing a player's uses (W204). Vocab rows and turning the switch on (EN5).
- Whether a Werewolf power needs Werewolf Form to be used. Its card says so; the sheet doesn't check.

## 8. The shapes

**Stored:** `trackers.uses`, `{ <key>: n }`: `n` a whole number, 1–99. No zeroes: a count that reaches 0 loses its key. The key is
the effect's id, or `<id>:<skill id>` for an effect tagged `pick`.

**`usesOf(ch)`** is the one normalizer: load, Undo (`_gateUses`) and every reader and writer use it. It keeps an entry only when
the key is its own, the id is one **the data tags** (held or not), the part after `:` is an option of that pick (and there is one
only when the tag has `pick`), the count is in range, and, for an encounter or scene use, an encounter is open. It builds the
object fresh, so `__proto__` and strangers never get in. The tagged ids come from one walk of the data, done once.

**Data.** `{ "type":"limit", "per": …, "text": … }`, **last** in `grants`. Every other key is optional and read by code:

| Key | Means |
|---|---|
| `per` | `encounter`, `scene`, `session` or `ever` |
| `max` | A number (1 when absent); `{ plus, perRank }` by `modAt`; or `{ bonus:"REF" }`, that stat's bonus. Never below 0. At 0 the effect isn't listed |
| `pick` | The id of the effect's pick: one use for each thing chosen |
| `sfr` | What a use costs. With `per:"scene"`, paid once a scene |
| `gives` | `{ sfr:{ plus, perRank } }`, by `modAt` |
| `passes` | The check a use answers: `atZero` or `sanBreak` |
| `name` | When the effect's name isn't the row's |

| Rows | Tag beyond `type` and `text` |
|---|---|
| Favored Skill | `per:"encounter", pick:"skill"` |
| Untouchable | `per:"encounter", max:{ plus:1, perRank:1 }` |
| Junkyard Genius, True Faith, Berserker, Blood Lust, Fanatic, Defensive Dance, Bullet Ballet, Martial Momentum, Survival Instinct | `per:"encounter"` |
| Jack of All Trades (`jack-of-all-trades`) | `per:"encounter", name:"Master of None"` |
| Unfazed | `per:"encounter", passes:"sanBreak"` |
| Deathless Resilience | `per:"encounter", sfr:3` |
| Seta-16 Surge | `per:"encounter", gives:{ sfr:{ plus:3, perRank:3 } }` |
| Scent Tracking, Pheromone Aura, Ancestral Wisdom, Predator's Allure, Instinctive Awareness, The Passenger's Eyes | `per:"scene", sfr:1` |
| Between Forms | `per:"scene"` |
| Spirit Guide | `per:"session", max:{ plus:1, perRank:1 }` |
| Time Sense, Legendary Weapon | `per:"session"` |
| Cleaner (`cleaner`) | `per:"session", name:"Vanish", max:{ bonus:"REF" }` |
| Divine Intervention | `per:"ever"` |
| Nine Lives | `per:"ever", max:9, passes:"atZero"` |

That is 28 rows: 15, 7, 4 and 2. True Faith's and Between Forms' `timer` tags stay as they are. A test fails if two rows with one id are tagged.

**Engine** (each total; a refusal is `{ ok:false, why }`):
- **`limitedUses(ch)`** → `[{ key, id, name, text, per, max, used, left, past, marks, sfr, gives, paid, passes, timer, can:{ ok, why } }]`, held
  effects only, by `per` in the order above, then the data's. `marks` is true for a Disadvantage. `paid` is a scene price already
  paid. A picked use's `name` is "Favored Skill (Rifles)".
- **`useLimited(ch, key)`** → `{ ok, name, used, max, left, past, sfr, gained, rounds }`. It refuses, in this order: an unlocked
  sheet; an effect not held; an encounter or scene use with none open ("Start an encounter first."); a scene price already paid;
  a pool that can't pay (`startCheck`'s words: "Deathless Resilience needs 3 SFR, 2 left."); a timer still counting; a regain with
  nothing spent ("Your SFR is full."). **It never refuses because the limit is reached.** The price goes through
  `adjustPanelTracker`. The regain writes `spent` the way `feed()` does and leaves `turn` alone.
- **`putBackUse(ch, key)`** → `{ ok, name, used, max, left }`: the count, down by 1. Nothing else moves.
- **`passFor(ch, check)`** → the `limitedUses` row that answers `check` and has one left and may be used now, or null.
- **`clearUses(ch, pers)`** (not exported) → `[{ key, name, used }]`, each once. The one place a count is cleared.

**What each clearing path returns and says:**

| Path | Clears | Returns | Its line |
|---|---|---|---|
| `encounterEnd` | encounter, scene | `usesCleared`, last of its writes | "Ended the encounter · 4 rounds. …. Uses back: Untouchable, Favored Skill (Rifles)" |
| `logSession`, none open | session, and a stray encounter or scene count | `usesCleared` | "Log session: The Pier. Uses back: Vanish." |
| `logSession`, one open | all three | One `usesCleared`: End's, then its own | "Ended the encounter · 4 rounds. Log session: The Pier. Uses back: Untouchable, Vanish." |
| Turn Reset | none | — | — |

An effect the character no longer holds is cleared too, and not named. With nothing cleared the line is EN3's, word for word.

## 9. The UI

Drawn only with `featureOn("encounter")` on a player's own sheet (`timersShown()`). One function draws the rows for the panel
(all of them) and Main (session and ever, ENQ49), and one binder in `bindVitalControls` serves both.

- **A row:** the name; the count; the text; **Use**; and, once one is spent, **Put one back**. A Disadvantage has one button: **Mark**,
  then **Unmark** once it's marked (Ken, at review), so it can't be marked twice.
- **The count:** "2 of 3 left this encounter" (or "this scene", "this session", "in your lifetime"). Past the limit: "1 past its limit. Your GM's call.",
  in the warning style and in words. A Disadvantage says "Not yet this encounter", then "Marked this encounter". A scene price says "Paid this scene".
- **The button:** **Use**; **Mark** for a Disadvantage; "Use, 3 SFR" with a price; "Use, +6 SFR" for a regain, the number it will really give.
  A disabled one says why beside it, as Start does. A paid one is gone.
- **The section:** heading "Limited uses", `data-encsec="uses"`, `tabindex="-1"`. Main's block has the same heading and is under Conditions.
  Neither is drawn empty.
- **At zero:** the third answer is "Nine Lives (7 left)". **SAN Breaker Check:** a button beside **Held**, "Unfazed".
- **End's form:** "Uses that come back: Untouchable, Favored Skill (Rifles)."

| Press | Record | What shows, and where | Focus |
|---|---|---|---|
| **Use** | "Used Untouchable: 2 of 3 left this encounter" | The row, in place | The same button |
| **Use**, past the limit | "Used Untouchable: 1 past its limit" | The row warns | The same button |
| **Use**, a price | "Used Deathless Resilience: 3 SFR, 0 of 1 left this encounter" | The row; SFR's section and its round line move | The same button |
| **Use**, a scene price | "Paid Scent Tracking: 1 SFR this scene" | "Paid this scene"; the button goes | **Put one back** |
| **Use**, a regain | "Used Seta-16 Surge: +6 SFR" | The row; SFR | The same button |
| **Use**, True Faith | "Used True Faith: 12 rounds" | Its row here, and its count under Conditions | The same button, now disabled while it counts, so **Put one back** |
| **Use**, refused | none | A notice with the reason | The button |
| **Mark** | "Marked Berserker" | "Marked this encounter"; **Mark** goes | **Unmark** |
| **Unmark** | "Unmarked Berserker" | "Not yet this encounter" | **Mark** |
| **Put one back**, a scene price | "Put back Scent Tracking: not paid this scene" | "Paid this scene" goes; **Use** is back | **Use** |
| **Put one back** | "Put back Untouchable: 3 of 3 left this encounter" | The row | The same button; at 0 spent it goes, so **Use** |
| True Faith's **End** (timers) | As now | Its row goes | Its **Use** |
| **Nine Lives**, Take a hit | The hit's line, then " · Nine Lives: 6 left" | Unconscious and Prone, as a pass | As Apply does now |
| **Nine Lives**, Reset | Reset's line, with "Nine Lives: 6 left" | The same | The panel's **Turn Reset**, as now |
| **Unfazed** | "SAN Breaker Check: Unfazed" | The form closes; no SAN lost | The **SAN Breaker Check** button |
| End's **Apply**, Log session | §8 | The section goes with the panel; Main's block shows its counts | As now |
| Undo of any of these | The entry goes | The use, the SFR and the rounds come back together | `toastLanding()` |

"In place" means the panel doesn't jump; the focused button is in view through `showInPanel`. Nothing new is announced: the toast says
the record, as for every commit. A Reset still sends EN2's one message.

**Copy** needs a voice pass: every string above, pasted into the PR as it renders. Tool voice. `text` lines as voice-passed at review, checked
against the book's words: Favored Skill "Re-roll a botch and take the second result. No LUCK on it."; Junkyard Genius "Improvise a device: +3 to TECH Skill Checks while it works.";
True Faith "A 12-round aura against the supernatural."; Untouchable "Add your Acrobatics rank to a Dodge. A natural 1 doesn't botch.";
Master of None "+1d4 on as many Skills as your INT bonus, until the encounter ends."; Deathless Resilience "Dropped to 0 Health? Rise with 1 Health Level. Not against Withering.";
Seta-16 Surge "Take SFR back now. One withdrawal step when the encounter ends; no dose clears it before a night's rest."; Berserker "The Sanity Check at the start of combat.";
Blood Lust "The Sanity Check at first blood."; Fanatic "The Sanity Check that holds you back."; Defensive Dance "Two Defensive Actions that succeed in a row in one round: +4 on the next.";
Bullet Ballet "Two ranged hits in a row in one round: +4 on your next attack with that weapon."; Martial Momentum "Two Melee or Martial Arts hits in a row in one round: +4 on your next attack with that weapon.";
Survival Instinct "+1d4 on a Defensive Action."; Unfazed "Pass a SAN Breaker Check."; the six scene powers, in order, "A bonus to Tracking creatures within a mile.", "A bonus to Intimidation.", "A bonus to Occult Lore on the supernatural.", "A bonus to Persuasion and Seduction within 10 meters.", "A bonus to Intuition for threats and moods within 10 meters." and "See Unbodied spirits, and where the veil runs thin."; Between Forms "One piece of the wolf, for up to WILL rounds.";
Spirit Guide "Call your guide: EMP, TN 8, TH 2."; Time Sense "Take 8 on a check about time."; Vanish "Pass a Stealth check."; Legendary Weapon "Its signature effect.";
Divine Intervention "Full health, a cure, a lifted curse or an automatic Death Save. Your GM picks."; Nine Lives "Pass the check at zero without a roll."

## 10. Worked examples, as named tests

`tests/engine.test.mjs`, written first and failing on `main`:

1. `EN4 1: every limited effect is counted from its tag`: each of the 28, on a character who holds it, with `max` worked out from the tag and
   the character; Untouchable at rank 1, 2, 3 is 1, 2, 3. Tagged ids are unique. A new tagged row needs a holder here, as `EN3 7`.
2. `EN4 2: a use counts, goes past its limit, and comes back one at a time`: Untouchable rank 2: used three times, `left` 0, `past` 1; put back twice; the key goes at 0.
3. `EN4 3: Favored Skill has a use for each Skill`: Rifles spent leaves Stealth's.
4. `EN4 4: a price is spent once, counted this round, and refused when the pool can't pay`: Deathless Resilience: `spent` +3, `turn` +3; at 2 left, refused and nothing moves.
   Scent Tracking: 1, then refused as paid; after End and a new Start, 1 again.
5. `EN4 5: Seta-16 Surge gives SFR back and leaves the round alone`: rank 2, 8 spent, 4 this round → 2 spent, 4 this round; 5 spent → 0, gained 5; 0 spent, refused.
6. `EN4 6: True Faith's use starts its rounds, once at a time`: 12 rounds and one use; a second refused while it counts; one **kept past End** still bars Use in the next encounter, whose count is 0.
7. `EN4 7: End brings back encounter and scene uses and nothing else`, and names each once.
8. `EN4 8: a logged session brings back everything but ever`, in and out of an encounter; `usesCleared` names each once.
9. `EN4 9: an encounter's use needs one open; a session's doesn't`.
10. `EN4 10: an ever count outlives the Advantage`: the pre-flight's first probe, by its two Undos.
11. `EN4 11: Undo of End brings the uses back`, and Undo of a Use brings back the SFR, `turn` and the timer.
12. `EN4 12: Vanish follows REF`: the bonus from `statTable`; a REF with no bonus lists nothing; a bonus that falls below what's spent reads `past`, and isn't rewritten.

`tests/hostile.test.mjs`: `EN4 13: a hostile uses is safe on load and on Undo`: an array, `__proto__`, `constructor`, −1, 1.5, "2", 1e9, a stranger's id,
`untouchable:rifles`, `favored-skill`, `favored-skill:nope`, and an encounter use with none open.

A new `tests/smoke-sheet-encounter-uses.test.mjs`, at 1300px and 390px:

14. `EN4 14: switched off, nothing new draws and nothing reads differently`: with `uses` filled in, **two** chosen Skills and two Majors tagged; every tab, both At zero checks and the SAN Breaker form.
15. `EN4 15: Use, Mark and Put one back land as the table says`: each of §9's rows, by a real press, from the panel and from Main.
16. `EN4 16: Main shows a session's and a lifetime's uses, in and out of an encounter, and nothing for a character with neither`.
17. `EN4 17: True Faith has one button`, and its timer's End goes to it.
18. `EN4 18: Nine Lives answers At zero in Take a hit and in the Reset panel`: Unconscious and Prone, one spent, one commit; the preview line agrees; at 9 spent it isn't offered.
19. `EN4 19: a Reset form left open doesn't spend a life that's gone`: the last one used from its row under the form, then Apply.
20. `EN4 20: Unfazed closes the SAN Breaker Check`: no SAN lost, one commit; not offered outside an encounter or once used; gone when Undo closes the encounter under it.
21. `EN4 21: End's form, End's line and Log session's line name the same uses`.
22. `EN4 22: Undo over the panel keeps focus on the sheet`.
23. `EN4 23: a GM's copy of a player's sheet draws none of it, and a claimed row's hit and Reset are the same with uses and without`.

## 11. Tests beyond the examples

- **Nothing else moves:** `encounterEnd`, `logSession`, `applyHit` and `applyReset` on EN3's fixture and on a character with no uses, taken on `main` in
  a scratch worktree first, equal but for `usesCleared: []` and `trackers.uses: {}`.
- **Totality:** every new export on `null`, `{}`, a new character, a write-in archetype and a hostile one.
- **Mutation-test**, by copying the file and never `git checkout`:

| Path | Mutant | Caught by |
|---|---|---|
| Gate | Keep only held effects; run `_gateUses` before `_gateEncounter`; leave it off Undo; leave it off `migrate` | 10; 11; 13; 13 |
| End | Clear nothing; clear session uses too; skip a scene's; drop `usesCleared` | 7; 7; 4 and 7; 21 |
| Log session | Clear only its own; clear `ever`; name End's twice; leave End's out of the line | 8; 8; 8; 21 |
| Reset | Clear uses; send `"nine-lives"` on instead of `"pass"`; skip the count; skip the second check on Apply | 7; 18; 18; 19 |
| Claimed row | Draw the rows when `S.screen==="table"`; offer Nine Lives there | 23 |
| Use | `perRank × rank`; regain through `adjustPanelTracker`; no `turn` on a price; refuse at the limit; charge a paid scene again | 1; 5; 4; 2; 4 |
| Focus | Drop `data-useback`; leave focus on the button that went | 15 |
| Switch | Draw the block with the switch off; the third answer with it off | 14 |

- **`phone-check`**, since jsdom sees no layout: two frames at each of `encounterFloors`' sizes. A Werewolf with the six scene powers, half of them
  paid, Seta-16 Surge and Favored Skill twice, one past its limit; and Main's block. No overflow, 24px or 44px targets, 11px text.

## 12. Steps

1. If `main` has moved past `b095b5b` in `src/` or `tests/`, re-run the pre-flight's probes and tell the conductor what moved.
2. In a scratch worktree on `main` with its own `npm ci`: §11's before-values.
3. The tags, the shape, the gate, the schema step, the samples. Tests 1, 10, 13. `test:fast`, `test:table`.
4. `limitedUses`, `useLimited`, `putBackUse`, `clearUses`, End and Log session. Tests 2–9, 11, 12. `test:fast`.
5. The section, the block, the one button for True Faith. Tests 14–17, 22, 23. `test:fast`, `test:sheet`.
6. Nine Lives, Unfazed, End's form and the two lines. Tests 18–21. `test:fast`, `test:sheet`.
7. §11's mutants.
8. The dev preview with `?encounter=on` at 1440px, 900px and 390px, from a scrolled panel: every row of §9, then Undo. Is the focused
   control in view, and can Undo be pressed? Then the switch off, beside `main`.
9. `phone-check`, close-out, the full `npm run verify`.

## 13. Stop and ask

**Stop if:** a player sees a difference with the switch off; a use needs more stored than a count; a second place wants to clear one;
`applyHit`, `applyReset` or `sanBreak` has to change; a limit needs a number the book doesn't give; a tag needs a key §8 doesn't have.

**Expected breaks, not stops.** The prototype (tags, shape, gate and reader; no screen) over the whole suite broke three of 2,906:
`EN3: nothing else moves for chrome's timers` in `engine.test.mjs`, whose saved trackers have no `uses`, and
`the committed sample is what the builder makes` and `the gate keeps the sample exactly as written` in `sample-table.test.mjs`, until the sample is rebuilt.
Also expected, from the screen: the schema version literals (`grep -n '"0\.49"' tests/*.mjs`), and `EN3 17`, which presses True Faith's Start.

## 14. Close-out

- The `close-the-session` skill's items for this tier. `changelog-pending.md`, *EN4: limited uses*: "What you can do once a fight, a scene or a session is counted,
  and comes back when it should." / "Using a power pays its SFR and starts its rounds in one press." / "Nine Lives and Unfazed are there when the check is."
- The plan: EN4's row built; §3's `limit` shape corrected to §8's; ENQ49–ENQ52 with Ken's answers. ENQ52's wish, the next free `W`. ENQ50's line in
  `crb-catch-up.md` (`0432` against `0540`). STATE §3's row. The log and the shipped board.
- **PR title:** `EN4: limited uses, switched off (Decisions N, N+1)`. The body says what each preview width showed, lists the voice pass's strings, and has
  **Where the order didn't fit** (empty is a fine answer).

**Review checklist**, beyond the suite passing:
- [ ] One place clears a count, one adds one, one takes one back: `grep -n "trackers\.uses"` in `src/`.
- [ ] The sweep redone by grep, every reader of `atZero` first, then view state.
- [ ] The first probe by hand: Nine Lives spent, the Advantage removed, Undo twice.
- [ ] Every row of §9's table pressed in a scrolled panel at 1440px and 390px: focus in view, Undo pressable.
- [ ] End, and Log session mid-encounter, with one use of each kind: what's cleared, what each line says.
- [ ] Switched off: `main` and the branch side by side, with two of the same kind of effect.
- [ ] Every `text` line against the book.
- [ ] No effect id in `src/engine/` or `src/ui/`. §11's mutants, and a few of the reviewer's own.

## 15. Handing it over

The two prompts in `docs/WORK-ORDERS.md` with this path. Traps:
- **The gate asks the data, not the character.** Copying `timersOf` loses a lifetime's count.
- **`_gateUses` goes after `_gateEncounter`**, on load and on Undo.
- **`{ perRank:1 }` is a rank short.** `modAt` starts counting at the second rank.
- **`adjustPanelTracker` with a minus un-counts the round.**
- **At the limit, Use still works.** Only a paid scene, an empty pool, a timer, a full pool or no encounter refuses.
- **At zero is asked in two places**, and the hit's preview is a third reader.
- **The engine doesn't know the switch.** Nothing in `applyHit`, `applyReset` or `timerStarts` may behave differently because a count exists.
- **`trackers.chrome.uses` is something else** (CH3's uses this round). Don't share a name in a helper or a selector.
- **The tag goes last in `grants`.** Nine rows have no `grants` yet: Jack of All Trades, Deathless Resilience, The Passenger's Eyes, Seta-16 Surge, Defensive Dance, Bullet Ballet, Martial Momentum, Unfazed and Legendary Weapon.
