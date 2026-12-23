# Work order EN5: End's effects, the wrap-up, and launch

**Plan:** [encounter-mode](../encounter-mode.md), session EN5: §2 (*Ending*, *The wrap-up*), ENQ14, ENQ15, ENQ17, ENQ23, ENQ32, ENQ50,
and the **At End** and **Ask at End** rows of [EN0's inventory](EN0-inventory.md). End does what a fight's end does, says what the
fight cost, and then every player gets encounter mode.

**Status:** **approved 2026-12-22** by Ken ("Approve"), in the conductor session. ENQ53–ENQ59 are all Default. **Built**: Part A in PR #519 (Decisions 372 and 373), Part B in PR #522 (Decision 375).
Drafted 2026-12-22 by Claude (Opus), EN4's reviewer.
**Branch:** the builder's own, cut from `main`. Two PRs, one after the other (ENQ53): **PR 1** is Part A, **PR 2** is Part B.
**Runs beside:** anything that stays out of `encounterEnd`, `logSession`, the End form, After the fight and the Activity Log. TM2
(PR 516, GM mode) is open: it moves the app's minor and touches `shadows.css`, `shared.js` and `phone-check.mjs`. It merges first,
or PR 2 rebases on it.
**Tier:** Rule or shape. No saved shape moves.

## Pre-flight

On `eef60f2` (2026-12-22, app 0.108.0, game data 0.74, character schema 0.50), by reading the code, by running a prototype of End's
effects and the wrap-up in a scratch copy, and by running the whole suite with `FEATURES.encounter` set to `true`. All thrown away.
Line numbers are that commit's. TM2 hadn't merged.

| Probe | Result |
|---|---|
| **The suite with the switch on for everyone** | 2,932 tests, **4 fail, and they're the four that say "switched off"**: `EN1 11`, `EN2 3`, `EN3 15`, `EN4 14`. §5 says what each becomes |
| **phone-check with the switch on** | **Over budget on phones, with no fight on.** **Start encounter** drops to a second line of the header: 186px, 22% of the screen, on the touch phone, and 163px of 162 on the small one, on every tab. The budget is 20%. Given the Round pill's shape instead of a small button's, it measured 162px and 156px, so it fits. ENQ59. The frame fixture also differs in 28 frames, as it should |
| **A GM's copy of a file with an open encounter, switch on** | Progression says "Ends the encounter (Round 1) first, switching everything off." **on the GM's screen.** `logSessionHtml` (`sheet.js:2678`) asks `featureOn`, not `timersShown()`. Nothing else of the encounter draws in a copy |
| **What End's entry records** | Its patch holds `trackers.encounter` as it was, `{ round, from, at }`. So an old End entry can still say where its fight began, and the wrap-up needs **nothing new stored** |
| **Reading the fight from the log** | An entry holds only what was there *before* it, never after. Walking back from the character as it is now, undoing one entry at a time on a copy, gives every state in between. It read the same totals at End and after three more entries. 3,000 entries took under 50 ms |
| **The log cleared in Admin mid-fight** | `seq` starts again at 1, so `from` points at nothing, or later at a stranger. The reader has to find the Start entry itself, or say it can't |
| **A Forge Fang ending a fight** (§10's example) | One Undo put back SFR, damage, the withdrawal step, the Condition and the uses |

**What reading found:**
- **Quickstitch's last dose takes its row off the sheet** (`useGear`, `3208`). "Ask only if they carry it" would stop asking exactly
  the character who used the whole strip. So End also asks when some left their gear since Start, and knows how many (ENQ56).
- **TOL spent and Exhaustion gained are one number** since Decision 346, and Energy is never spent: it's a ceiling each round, and
  only Overdraw costs, as Exhaustion (349). The plan's wrap-up lists all three. ENQ55.
- **EN0 missed the Conditions that can end with the scene**: Blinded, Deafened and Disoriented (`0540:49`, `60`, `75`). EN3 left them
  to this session. ENQ54.
- **Self-Healing armor rolls after *each* encounter** (`0460:913`), hit or not. `armorWear` (`3378`) can't take that roll without a wear die.
- **EN0 sent Quickstitch's loss through `applyHit`.** That path asks for a check at zero and makes you Dying, which the book rules out here
  (`0460:1054`). §8 step 6 writes it directly instead.
- **EN2's list for launch was empty.** Its PR (#500) found no guide line that names Trackers as Turn Reset's home, and neither does
  mine. What Help lacks is any mention of an encounter.
- **Nine Lives' card shows two texts.** The rule line is ours; the description above it is `0432`'s own words. ENQ57.

**Carried over from EN4.** *The order's misses:*
- **Drafted `text` lines changed two rules** ("+4 with that weapon" for "your next attack"). Every line in §9 names the book line it was checked against.
- **A mark isn't a use**, so "past its limit" didn't fit a Disadvantage. §10 walks each new thing through a second press.
- One of §9's examples contradicted §8's order of steps. §8 has the one order here, and §10's numbers come from running it.
- Six powers all said only "Lasts the scene." A line says what *this* effect does.
- Wrapping toasts weren't in the order. Ken kept them: a line the player must read isn't cut short.

*The build's:*
- **The Turn Reset toast that spends a life was cut off at 390px**, and the count is said last. Any label that grows here wraps.
- **A mutant was called caught when only half was**: load was tested, Undo wasn't. §11's table names the path for each.
- **Mutants that survived until the review:** the cap of 99, one Skill picked twice, an unheld *ever* count dropped, Undo's gate order.
  Two are still unguarded: the Reset form's preview (`resetPanelHtml`'s `lands`) reading the raw "free" answer, and Unfazed's check for a stale key.
- Only one of EN4's smoke tests ran narrow. Part A's run at 1300 **and** 390.

---

## 1. Goal and Done when

A Forge Fang wins a fight and presses **End encounter**. The form asks if they took a dose and how the armor held up. One press later the
sheet is right, and a card says what the fight cost. A week on, the Activity Log still says it.

**Part A is done when** (switch on; still off for players):
- End applies what the data tags: a withdrawal step if Seta-16 Surge was used, a device gone inert, a rage over. It says each one first.
- End asks only what the sheet can't know, only when it applies: a Seta-16 dose, Quickstitch's doses, wear on the armor. Leaving them all blank never stops End.
- Everything End does is one Activity Log entry and one Undo.
- The wrap-up opens on End, and from the entry any time later. It reads recorded changes, never a label.
- Log session mid-fight is still one entry.

**Part B is done when:**
- `FEATURES.encounter` is `true`, the changelog has its lines, and Help has the words.
- Every test in §5's launch table has become what the table says.
- The walk through a whole fight (§12, step 10) has been done in a browser at 1440, 900 and 390, and phone-check fits at every width.

## 2. Tier, versions, numbers

| | Part A (PR 1) | Part B (PR 2) |
|---|---|---|
| **App** | None: switched off. Player lines go in `changelog-pending.md` | **A minor bump**, from whatever `main` has then |
| **Game data** | None: the tags change nothing a player sees yet (EN3 and EN4's precedent) | **0.74 → 0.75.** With the switch on, a character can use, time and end what EN3, EN4 and Part A tagged (Decision 68). One bump covers all three |
| **Character schema** | None. The entry's label and patch hold everything | None |
| **Decisions** | N and N+1 | The next after them |

**Flags:** none. Take the lowest free numbers on `origin/main` when you write the entries. TM2 will renumber too.

## 3. Decisions, drafted in full

```
N. **End encounter does what the data says a fight's end does, asks only what the sheet can't know, and it's one Undo.**
     *<date> · Ken + Claude · Touches: grants endsWith, Engine.endEffects, encounterEnd, choices.asked, choices.wear, choices.ended, armorWear, After the fight, Self-Healing, Seta-16 Surge, Refuel, Quickstitch, Junkyard Genius, Berserker, Blood Lust, Call of the Wild, conditions endsWithScene, Blinded, Deafened, Disoriented, logSession, W128, ENQ14, ENQ15, ENQ54, ENQ56, ENQ58, EN5*
     - **Decided:** an `endsWith` grant says what an effect does when the encounter ends (which ends its scene): a tracker's
       step, the pool's refill, Health Levels lost, or only words. A tag marked `used` applies if a use was spent. End asks for
       a dose, a number of doses, or armor wear only when it applies, and a blank answer means none. Each goes through the
       effect's own writer. Refuel lands before a kept power pays; healing still owed lands before Quickstitch takes its
       Health Levels, which can leave you Unconscious but never Dying. Log session applies what needs no answer.
     - **Why:** the book puts these at the end of the encounter or the scene, and they're the ones players forget.
     - **Rejected:** ids in End's code (135); After the fight opening after End (two Undos for one press); refusing End until
       everything is answered; storing a dose when it's taken (a new field for one question).
     - **Replaces:** nothing. Extends 100, 196, 360, 366, 367, 369.
     - **Revisit if:** the sheet knows a scene (W208), or the book changes one of these effects.
     - **Built:** …

N+1. **The wrap-up is read back from the Activity Log's recorded changes, whenever it's opened, and nothing of it is stored.**
     *<date> · Ken + Claude · Touches: Engine.encounterSummary, Activity Log, End encounter, encounterEndLabel, trackers.encounter, recordAction, audit patch, Admin's Clear activity log, W128, ENQ17, ENQ23, ENQ32, ENQ55, EN5*
     - **Decided:** the summary undoes the log one entry at a time on a copy and adds up what each entry changed between Start and
       End: damage taken, Sanity lost, LUCK and SFR spent, Exhaustion gained, Conditions picked up and shed, uses spent, and what
       still runs. End's own changes aren't the fight's. End's entry records the encounter it closed, so its fight can be found
       later. If the Start entry is gone, it says so and gives no totals. The player's line is part of the entry's label.
     - **Why:** labels get reworded and changes don't. A stored total is a second copy to go wrong (constraint 7).
     - **Rejected:** parsing labels; storing totals in the entry (a file could claim any); comparing only the first state and the
       last (SFR spent and won back would read as nothing spent); taking a press of − off what was spent (it can't tell a
       correction from a refill, and Undo already leaves nothing behind).
     - **Replaces:** nothing. Extends 49 and 359.
     - **Revisit if:** an entry records its after as well as its before, or the log gets a limit on its length.
     - **Built:** …

N+2. **Encounter mode is launched: `FEATURES.encounter` is true, and the switch stays, on.**
     *<date> · Ken + Claude · Touches: FEATURES.encounter, featureOn, ?encounter=on, ?encounter=off, shadows.feature.encounter, launch line, changelog-pending, CHANGELOG, boot features option, ENC_OFF, gameTerms, Encounter, Round, Scene, Nine Lives, Log a session, game data 0.75, W128, ENQ50, ENQ53, ENQ57, Decision 173, Decision 260*
     - **Decided:** every locked sheet has **Start encounter**. The switch stays in `FEATURES`, on, so `?encounter=off` no longer hides
       it, and the switched-off path stays tested through `boot({ features: { encounter:false } })`. Nine Lives' rule line says the free
       pass. Game data moves once, for the timers, limits and end effects a player now sees.
     - **Why:** as 260: 173 names this release as the launch, and the switch is the way back.
     - **Rejected:** removing the switch and its checks (no visible change, and no way back); a game-data bump for each session that
       added tags (no player could see them, 68).
     - **Replaces:** 359 in part (it's no longer off).
     - **Revisit if:** encounter mode has to be withdrawn: set it false, as 214 did for CRANK.
     - **Built:** …
```

Mark 359 `→ **Superseded in part by**` in SCHEMA §4 and INDEX §3, with PR 2.

## 4. Questions for Ken

All seven answered by Ken, 2026-12-22: **Default**. ENQ58 changes plan §2, which had Log session ask End's questions.

| # | Question | Default | Why |
|---|---|---|---|
| **ENQ53** | One PR for everything, or End first and the launch after it? | **Two PRs, one order, the same builder.** Part A merges switched off; Part B turns it on. | Launch touches every locked sheet's header, so its review should be about that and nothing else. If launch has to come back out, it's one small PR. GM mode's launch was its own PR too (#279). |
| **ENQ54** | Blinded, Deafened and Disoriented end with the scene "if temporary", and the sheet doesn't know which are. What does End do with them? | **List them under Still running, each with "End it" ticked.** Untick one that's here to stay. | Same as timers (ENQ43). Most come from a flash or a blast, and a wrong tick shows on the form before you press. Book: `0540_Conditions_and_Recovery.md`, lines 49, 60 and 75. |
| **ENQ55** | You approved a wrap-up with TOL, Energy and Exhaustion on it. On the sheet the first and last are one number, and Energy is never spent. Show one line? | **Yes: Exhaustion gained, once. And add Sanity lost**, which the plan left out. | Three lines would say one thing twice and one thing that never happens. Sanity is what a horror fight costs. Book: `0470_Cybernetics.md`, lines 53 and 73 (only Overdraw costs TOL). |
| **ENQ56** | Quickstitch takes back 1 Health Level a dose. Does the player type the doses, or does End fill in what left their gear? | **Fill it in, and let them change it.** Two used from the strip since Start reads 2. | A blank box is how a debt gets forgotten. The player lowers it if one went into a crewmate. Book: `0460_Gear.md`, line 1054. |
| **ENQ57** | Nine Lives' rule line becomes the free pass (ENQ50). The description above it is still `0432`'s: "roll up to 9 times". Change that too? | **Yes: cut its rules paragraph on the sheet**, and leave the line in the book's voice. The rule line says the rule. | At launch the card would say both on one screen. `0540:220` has the pass, `0432_Advantages.md:406` the rolls, and it's already on the book's fix list. |
| **ENQ58** | Logging a session mid-fight ends the fight. Should it ask End's questions too? The plan says yes. | **No. It says what it ends, and has an "End encounter first" button.** What needs no answer still happens. | It would be End's whole form again inside another form. Someone with doses to count or armor to roll for presses one button. |
| **ENQ59** | On a phone, Start encounter takes a second line of the header on every tab, fight or no fight. Keep it there? | **Yes, as a pill the size of Round n.** The header grows from about 132px to 160px, and stays inside its budget. | 361 put it there so a fight starts from any tab in one press. The other way is to show it below 768px only on Main and Trackers: a shorter header, and one more press from the other tabs. Shortening the word to "Start" isn't enough for the longest strips. |

**Not asked**, because the plan or an earlier answer settles it: armor wear is part of End and its Undo (plan §2); totals, with one
typed line (ENQ23); one entry for Log session (ENQ32); the free pass (ENQ50); the switch stays in the code after launch (260).

## 5. The assumption sweep

Found with `grep -n "encounterEnd(\|logSession("`, `grep -n "armorWear"`, `grep -n "\.audit\b"`, `grep -n "featureOn(\"encounter\")\|timersShown()\|encounterHere()"`,
`grep -n "shadows.feature.encounter\|ENC_ON"` and `grep -n "gameTerms"` over `src/`, `tests/` and `tools/`.

**The engine** (`engine.js`)

| What | Today | After |
|---|---|---|
| `encounterEnd` (`~7646`) | Clears SFR's round, charges kept powers, ends timers, clears chrome, clears uses, closes | §8's order. Uses are read **first** and cleared **last** |
| `logSession` (`~4465`) | Calls `encounterEnd(ch, {})` | The same call. The step from Seta-16 Surge now lands; `did` comes back for its line |
| `armorWear` (`3378`) | Needs a wear die | Also takes `{ noHit:true }`: Self-Healing's roll alone. The After the fight form on Trackers never passes it |
| `adjustPanelTracker` (`7375`) | The tracker's one writer. A minus takes from this round's spend first | Writes the withdrawal step and Refuel. The round's spend is already cleared by then, so nothing is lost there |
| `undoLastAction` (`~8387`), `_applyOp` | The one undo | The summary uses `_applyOp` on a copy. Undo is unchanged |
| `migrate()` | Gates `audit` to safe paths | Unchanged |
| `grantSources`, `limitedUses`, `grants()`, `effectTagsFor` | Skip a grant type they don't know | Skip `endsWith` too. With the tags in, `rules` and `hostile` pass, and `engine` fails only the four tests §13 names. |
| `carriedGear`, `useGear` (`3202`, `3208`) | The row goes with the last dose | Unchanged |
| `_seatStandIn` (`~13720`) | A copy of the player's file | Nothing reads `endsWith` there |

**The screen**

| What | Today | After |
|---|---|---|
| `encendPanelHtml`, `actInput`, `newActForm` (`sheet.js:1766`, `1743`, `1681`) | Switch off, End it, uses that come back | Plus §9's rows. The form is redrawn on every change, so its answers live in `S.act` |
| `wearPanelHtml` (`1931`) | Draws its own fields | Its fields become one helper both forms draw |
| `encounterEndLabel` (`~1753`) | Says what stopped and what was kept | Plus what End did, and the player's line |
| Log session's line and its form (`~6498`, `2678`) | "Ends the encounter (Round 2) first, switching everything off." | §9. **Drawn only on the player's own sheet** (`timersShown()`), which fixes the GM's copy |
| The Activity Log (`2745`) | A row is text | An entry that closed an encounter gets a button |
| `showUndoToast`, `toastLanding`, `openModal` (`shared.js`) | The toast rides inside an open dialog | Undo from there takes back End, so **the wrap-up closes with it** |
| `stripEncounterHtml` (`468`), `.enc-pill` (`shadows.css:1221`) | Start is a `btn sm`, which grows to a finger's height on touch and wraps the strip | Start takes the Round pill's look and its `::after` hit area, below 1280px. In Part A (ENQ59) |
| Loadout's gear lines | Quickstitch has no `grants` | It has one. Nothing new draws |

**View state:** `S.act` (End's answers; dropped when the encounter closes, `renderDrawer`), the open dialog, `S.vitalsOpen`.

**What launch flips.** Every test that says "switched off, nothing draws", found by running the suite with the switch on:

| Test | What it becomes |
|---|---|
| `EN1 11` (`smoke-sheet-encounter`) | Boots with `ENC_OFF`. Its second half boots plainly and finds Start: the launch's own test |
| `EN2 3` (`…-encounter-panel`) | Boots with `ENC_OFF` |
| `EN3 15` (`…-encounter-timers`) | Boots with `ENC_OFF` |
| `EN4 14` (`…-encounter-uses`) | Boots with `ENC_OFF` |
| `EN3 8` (`engine.test`) | Still passes: it's the engine's own path with no count asked. Only its comment, "The live app, switched off", is reworded |
| `build.test`, "a feature ships switched off until…" | `launches` gains `encounter: "Start an encounter."` |
| `phone-check`'s sheet frames | Pass, once ENQ59's pill is in. Then `--record-fixture`: 28 frames moved in the prototype (the check names the first eight, sheet tabs at 390 and 768). Any wizard or Home frame among them is a bug |
| `ENC_ON` in five smoke files, and the key in `phone-check.mjs` | A no-op, kept, as `GM_ON` was (260) |

`ENC_OFF = { features: { encounter:false } }` goes in `smokekit.mjs` beside `GM_OFF`. An empty `storage` no longer means "off": the four tests pass today *because* of the default.

**Guards that read it:** the unread-key guard (every key in an `endsWith` tag is read by code), the architecture guard on ids in code,
the voice tests (every new line), `docs.test` (versions, ledger, changelog).

## 6. Read first

- `CLAUDE.md`: constraints 5–10, *Versions*, *Change tiers*. SCHEMA §4: 49, 68, 100, 173, 196, 260, 291, 346, 349, 359–362, 366, 367, 369, 370.
- `engine.js`: every function §5 names; `endTimers`, `clearUses`, `usePool`, `hlState`, `healStep`, `addCondition`, `removeCondition`, `_walk`, `_applyOp`.
- `sheet.js`: every function §5 names; `usesBackWords`; `[data-seslog]`'s handler. `shared.js`: `commit`, `openModal`, `closeModal`, `showUndoToast`.
- `docs/VOICE-APP.md`. EN4's PR (#515), for its review.

## 7. Out of scope

- **Applying Quickstitch's 2 Health Levels** when it's taken, or a dose clearing Call of the Wild. The player does both today.
- **Withdrawal's −1 Rate of Use, and its "SFR can't refill above half".** The sheet prints the step and computes neither. Refuel gives the Rate of Use the sheet shows.
- The other effects that last "until the encounter ends" and that nothing tracks (Predator's Mark, Apex Fury, Steel Fangs and the like).
- A scene without an encounter (W208), hiding Main's duplicates (W205), a GM's table seeing the wrap-up (W204).
- Showing a wrap-up for an encounter still open, a limit on the log's length, printing the wrap-up.
- Changing the Activity Log for any other kind of entry.

## 8. The shapes

**Stored: nothing new.** End's entry is `{ seq, date, kind:"encounter", label, patch }`, as now.

**The tag**, last in an effect's `grants`:
`{ "type":"endsWith", "text":"…", "when"?:"used", "ask"?:"took"|"count", "name"?, "sfr"?:"rou", "losesLevels"?:1, "empties"?:"unconscious", "tracker"?:"call-of-the-wild" }`

| Effect | Tag |
|---|---|
| Junkyard Genius, Berserker, Blood Lust | `when:"used"`, `text` |
| Seta-16 Surge | `when:"used"`, `tracker`, `text` |
| The Forge Fang specialization | `name:"Refuel"`, `ask:"took"`, `sfr:"rou"`, `text` |
| Quickstitch | `ask:"count"`, `losesLevels:1`, `empties:"unconscious"`, `text` |

**A Condition** that can end with the scene has `endsWithScene: true`: Blinded, Deafened, Disoriented.

**`endEffects(ch)`** lists what applies now: each tagged effect the character holds, whose `when` is met, and tagged gear carried now or
gone since Start. Each row has a `key` (the effect's id), its `name` and `text`, what it asks, and `took`: how many left the gear.
Total; `[]` with no encounter open.

**`encounterEnd(ch, choices)`** gains `asked: { <key>: true | n }`, `wear: { difficulty, roll, selfHealCheck, selfHealRoll, noHit }` and
`ended: [condition ids]`. A missing or senseless answer means none. `n` is capped at 99. **The order, and the only one:**

1. `endEffects` is read. If `wear` was given, it's applied; if `armorWear` refuses, End refuses with its words **and nothing has been written**.
   The form sends `wear` only when one of its rolls is typed. On Self-Healing armor a wear die typed without the Self-Healing roll is
   half an answer: the form shows `armorWear`'s own words and greys **End encounter** until it's finished or cleared.
2. SFR's round clears. **Refuel** refills the pool. Kept powers pay.
3. Timers not kept end, and give the healing they owed.
4. The ticked Conditions end.
5. Chrome's round clears.
6. The withdrawal step (never past the tracker's last), then Quickstitch: `losesLevels` × doses × HP a level, at the Health Levels the character has by then.
   It stops at zero HP, adds nothing past zero, and if it took the last Health Level it adds Unconscious. A character already at zero loses nothing.
7. Encounter and scene uses clear. The encounter closes.

It returns what it does now, plus `did`: a row for each thing that applied, with what it moved (`{ key, name, sfr }`, `{ key, name, hp, down }`,
`{ key, name, from, to }`, or a name and its words), `wear` (armorWear's answer) and `conditionsEnded`.

**`encounterSummary(ch, endSeq?)`**: with no `endSeq`, the open encounter so far; with one, the encounter that entry closed. Returns
`{ ok, rounds, damage, massive, san, luck, sfr, exhaustion, gained, shed, uses, running, took }`. `gained` and `shed` are Conditions
with a count; `running` is what's left on after End, Conditions included.
- It counts entries **after** Start's and **before** End's. For each number it adds only rises.
- `ok:false` with `rounds` when the Start entry (the one at `from` that opened an encounter) isn't in the log before End's.
- Pure: it works on a copy, never writes, never throws.

## 9. What the player sees

**End's form**, top to bottom. A row shows only when it applies.

| Row | When | Text (**bold** is for the voice pass) |
|---|---|---|
| Turn Reset first | As now | As now |
| Still running | As now, plus ENQ54's Conditions | "Blinded", with **End it** ticked |
| What ends | A use was spent | Its name, then its text (below) |
| Refuel | Forge Fang | Checkbox: **"Took a Seta-16 dose this scene"**. Ticked: "SFR 5 / 13 → 10 / 13." Already full: "Your SFR is full." |
| Quickstitch | Carried, or some gone since Start | Number: **"Quickstitch doses you took this scene"**. Above 0: "2 Health Levels go: HP left 30 → 20." If it empties the last: **"That's your last Health Level. You're Unconscious, not Dying."** |
| Armor wear | Body armor worn that isn't scrap, and you took damage or the armor lost Integrity since Start; or it has Self-Healing and has lost some | After the fight's own fields. **"If a hit landed, roll for wear. Leave it blank to do it later on Trackers."** |
| Uses that come back | As now | As now |
| Your line | Always | Text, 140 characters at most: **"Anything to remember? (optional)"** |

**The effects' texts, each checked against the book:**

| Effect | Text | Book |
|---|---|---|
| Junkyard Genius | Your improvised device falls inert. | `0432_Advantages.md:292` |
| Berserker | **If you went berserk, it ends here.** | `0431_Disadvantages.md:49` |
| Blood Lust | **If the blood had you, it lets go.** | `0431_Disadvantages.md:77` |
| Seta-16 Surge | One withdrawal step. No dose clears it until you've had a night's rest. | `0414_Werewolf.md:328` |
| Refuel | A dose restores SFR equal to your RoU. | `0414_Werewolf.md:146` |
| Quickstitch | You lose 1 Health Level for each dose. | `0460_Gear.md:1054` |

**The wrap-up** is one dialog, drawn by one function, opened by End and by the log. Title: **"The fight · 6 rounds"** (an encounter that closed in its
first round: "1 round"). Its first line is the entry's own label. Then, each only when it isn't zero:
"Damage taken 14", "Massive damage: 1 Health Level", "Sanity lost 5", "LUCK spent 2", "SFR spent 11", "Exhaustion gained 3",
"Picked up: Blinded, Bleeding", "Shed: Blinded", "Used: Seta-16 Surge", "Still running: Iron Hide". Nothing at all: **"It cost you nothing you can count."**
No totals to give: **"The start of this fight isn't in the log any more, so there's nothing to add up."**

| Press | The log | What shows | Focus |
|---|---|---|---|
| **End encounter** | One entry: "Ended the encounter · 2 rounds: We got the case. Refuel +5 SFR. Seta-16 Surge: Call of the Wild 0 → 1. Quickstitch −10 HP. …" | The wrap-up, with the toast inside it. The toast wraps | The dialog's Close |
| **Close**, or Esc | Nothing | The sheet, vitals back | **Start encounter**, where it shows |
| **Undo** in the toast, wrap-up open | Entry gone | The wrap-up closes; the encounter is back | The panel's head, or **Round n** below 1280px |
| **The fight** on a log row | Nothing | That fight's wrap-up | Back to the same row on Close |
| **End encounter first**, on Log a session | Nothing | End's form, in the panel | Its heading |
| **Log session**, encounter open | One entry, as now, plus "Seta-16 Surge: Call of the Wild 0 → 1" | The night's own beat. **No dialog over it**; its log row has **The fight**. Blinded and the like stay, since nobody was asked | As now |

Log a session's line: **"Ends the encounter (Round 2) first and switches everything off. Took doses, or a hit to your armor? End it yourself first."**

**Part B's copy.** Help's Vocab, quoted, with no `forms` (291):

| Word | Text | Book |
|---|---|---|
| Encounter | Any scene the GM frames in structured turns (Combat, Social, or Environmental). If the GM isn’t running turns, you’re outside of an encounter. | `0300_Core_Mechanics.md:45` |
| Round | One full pass through the turn order during an encounter. | `0300_Core_Mechanics.md:47` |
| Scene | A stretch of play where a situation runs into a decision you make. What carries into the next one is fallout. | `0500_Playing_the_Game.md:19` (its first letter raised; the sentence before it cut) |

- **Main's Help** gains Encounter and Round in its words, and a tip: **"When a fight starts, press **Start encounter**. The panel has your round, your resources and your attacks."**
- **Progression's Help** gains a tip: **"A fight you ended is in the **Activity Log**. Press **The fight** to see what it cost."**
- **Nine Lives' rule line:** **"Nine free passes in your lifetime: when a check at zero is called for, pass it without rolling. They never refill."** (`0540_Conditions_and_Recovery.md:220`)
  ENQ57, if yes: its description keeps only "Most people get one chance. You get nine. The city will catch up eventually."

**`CHANGELOG.md`**, trimmed from `changelog-pending.md`'s eleven lines as 260 did (**all for the voice pass**):
- **Start an encounter.** A fight gets its own panel: the round, Turn Reset, your resources, your attacks and your Conditions in one place. Main's Chrome, TOL and SFR open it while the fight is on.
- **Rounds count themselves down.** Give a Condition its rounds and it comes off when they're up. Auras and crashes keep their own count, and in a fight a Nanomed Kit heals a round at a time.
- **Limited uses.** What you can do once a fight, a scene or a session is counted, and comes back when it should. Using a power pays its SFR in the same press.
- **End it in one press.** What's running switches off unless you keep it. The sheet asks about armor wear and doses if you have any, and one Undo takes it all back.
- **What the fight cost.** A wrap-up adds up your damage, Conditions, LUCK, SFR and uses. It stays in the Activity Log with a line of your own.
- **Nine Lives and Unfazed** are offered right where you mark the check. Nine Lives is a free pass at zero, nine times, as the book plays it.
- Logging a session ends an open encounter first, in the same Undo.
- Encounter, Round and Scene are in Help's Vocab.

## 10. Worked examples, each a named test

The Forge Fang is Heroic with every Stat at 6: 13 SFR, RoU 5, 6 Health Levels of 5 HP. Numbers are the prototype's.

- **EN5 1.** 11 SFR spent, Seta-16 Surge (+3) used, damage 0, two Quickstitch doses. End with the dose ticked and 2 typed: `spent` 8 → 3, Call of the Wild 0 → 1,
  damage 0 → 10, uses `{}`. One Undo: the character is exactly as it was.
- **EN5 2.** 22 damage of 30, 2 doses: damage 30, not 32. Unconscious, not Dying, nothing past zero.
- **EN5 3.** Already at zero, 2 doses: damage doesn't move and no Condition is added.
- **EN5 4.** Call of the Wild at 3, Surge used: it stays 3, and End still says the step.
- **EN5 5.** Surge used **twice** (the sheet warns, never blocks): one step, not two. Surge never used: no step, no row. Used, then put back: no step.
- **EN5 6.** Both of 2 doses used since Start, so the row is gone from Loadout: End still asks, and offers 2. Doses used before Start: `took` is 0.
- **EN5 7.** A Nanomed Kit owing 4 HP, 28 damage of 30, 1 dose: the 4 lands first (24), then the 5 (29). Still standing. The other way round it would be 30, then 26, and Unconscious.
- **EN5 8.** A kept Iron Hide pays for the next scene as before, and the summary doesn't count it as the fight's.
- **EN5 9.** Wear: heavy difficulty with no roll typed is no wear, and End goes through. A 9 on a d6 refuses, and **nothing** on the character has changed.
  Self-Healing with no hit: a 3 and a 2 give back 2 Integrity with no wear roll. A wear die on Self-Healing armor with its roll blank refuses; clear the die and End goes through.
- **EN5 10.** Blinded and Prone at End: Blinded is listed and ends, Prone isn't listed and stays. Blinded unticked stays. Blinded with rounds left is listed once, with the timers.
- **EN5 11.** The summary of EN5 1's fight, plus 9 damage taken and healed, 2 LUCK, Blinded picked up and shed: damage 9, LUCK 2, SFR 11, both lists Blinded, 2 rounds.
  The same after three more entries, one of them another Start.
- **EN5 12.** Every label in the log reworded: the summary doesn't move.
- **EN5 13.** The log cleared mid-fight: `ok:false`, with the rounds. Still so once the new log has grown past the old `from`.
- **EN5 14.** Log session mid-fight: one entry, the step taken once, no doses counted. Its row opens the same summary End would have given.

**Press everything twice.** End can't be pressed twice: the encounter is closed. End, Undo, End again gives EN5 1's numbers again. **The fight** twice shows the same thing.

## 11. Tests beyond the examples

**Engine**
- **Total:** `endEffects`, `encounterSummary` and `encounterEnd` over the degenerate characters, and over junk `choices` (`asked` an array, `count` −1, `"2"`, 1e9, NaN; `ended` naming a Condition nobody has, or one the data doesn't tag).
- **Hostile** (`hostile.test.mjs`): entries whose patches write `trackers`, `conditions` and `gear` as numbers and strings; an End entry whose `from` is a string or points at itself; two entries with one `seq`. No throw, no change to the character, and every name on the screen escaped.
- **Nothing else moves:** End, Log session and one Reset over the sample characters, compared with a fixture written from `main`, for characters who hold none of the tagged effects.
- **The data:** every `endsWith` has a `text` and names a real tracker or Condition. No id in `sheet.js` or `engine.js`.

**The screen**, at 1300 **and** 390: §9's table, row by row, with focus. Undo from inside the wrap-up. The GM's copy shows no line about ending an encounter,
no **The fight**, and an open encounter in a claimed file changes nothing. A 140-character line with a `<b>` in it. phone-check gains End's form with every row on it, and the wrap-up, at every EN2 frame's width.

**Mutants.** Each must fail a named test before the PR opens. Say which.

| Mutant | Path |
|---|---|
| Uses cleared before `endEffects` is read | End, **and** Log session |
| Refuel after kept powers pay | End. No character reaches it today (no Forge Fang power pays each round), so test it with `withData` or drop the claim |
| Quickstitch before the healing owed | EN5 7 |
| Quickstitch past zero HP, or adding Dying | EN5 2 |
| A step for each use | EN5 5 |
| Wear applied before it's checked | EN5 9 |
| `took` read from gear carried now | EN5 6 |
| The summary counts End's own entry | EN5 8 |
| The summary compares only first and last | EN5 11 (Surge gave SFR back) |
| The Start entry found by `seq` alone | EN5 13's second half |
| The wrap-up stays open after Undo | The screen, at 1300 and at 390 |
| Log a session's line asks `featureOn` | The GM's copy |
| `FEATURES.encounter` true with no launch line | `build.test` |

**Also close EN4's two open ones** (Part A): the Reset form's preview with "free" chosen, and Unfazed pressed from a stale form.

## 12. Steps

**Part A (PR 1)**
1. `npm run test:fast` on the fresh branch. Write the fixture from `main`.
2. The tags and `endEffects`. **First probe:** EN5 1 through the engine, before any screen.
3. `encounterEnd` in §8's order; `armorWear`'s `noHit`; `logSession`. EN5 1–10, 14.
4. `encounterSummary`. EN5 11–13, hostile, totality.
5. End's form, its label, the shared wear fields. Check at 390 with every row showing.
6. Start as a pill below 1280px (ENQ59); a phone-check frame with the switch on and **no** encounter open, which EN2's frames never had.
   The wrap-up dialog, the log's button, Undo from inside it, Log a session's line and button.
7. Mutants. `npm run verify`, `npm run phone-check`, the close-out for a switched-off session. **PR 1. Stop until it's merged.**

**Part B (PR 2)**, on a branch cut from `main` after PR 1 merges
8. The switch, `ENC_OFF`, §5's launch table. Then the suite and phone-check: only what the table names may have moved.
9. Vocab, Help, Nine Lives, game data, `npm run bump`, `CHANGELOG.md`, `npm run changelog`. Delete `changelog-pending.md`.
10. **The walk**, in a browser with no `?encounter` and a clean profile, at 1440, 900 and 390. One fight, start to end, on a Forge Fang with armor, Quickstitch and Nine Lives,
    then a chrome user and a caster: Start; take a hit; Blinded for 2 rounds; three Turn Resets; use, put back, use past the limit; fall to zero and spend a life; cast; switch chrome on and overdraw;
    End with everything answered; read the wrap-up; Undo; End again; reload; open it from the log; Log session mid-fight. Say in the PR what each step showed.
11. **The sweep**, each with the switch on and nobody asking for it: a file saved before 0.47, and one from a tester with an encounter open; an unlocked character (no Start); print, with an encounter open; the GM's copy, every tab;
    Help open beside the panel; What's new; Home; `dist/`'s single file opened from disk. One line each in the PR.
12. `npm run verify`, `npm run phone-check`. **PR 2.** Ken merges and releases.

## 13. Stop and ask

- Any of §5's launch table is wrong: a test not on it fails with the switch on.
- §9's texts and the book disagree, or an effect needs a second kind of question.
- The summary needs something the patches don't record.
- The header doesn't fit at a width that fits on `main` with the switch on.
- Anything that would change a saved shape.

**Expected breaks, Part A:** four in `engine.test`, all found by running it with the prototype in. Change each only as said:

| Test | Why it fails | What it becomes |
|---|---|---|
| "the Werewolf's vulnerabilities…" (VQ10, 196), `3291` | It holds that no specialization option carries `grants` | An option may carry `endsWith`, and nothing else |
| `L3 4 (engine)`, `10835` | It holds that every gear grant is a `checkMod` or a `weaponBonus` | It knows `endsWith` and checks its shape |
| `CH2a: the writer guard`, `17632` | It lists every caller of `adjustPanelTracker` | Refuel is the sixth SFR caller, through `panel = sfrTrackerPanel(ch)`. The withdrawal step is named on its own line |
| `EN4: nothing else moves…`, `20026` | `encounterEnd`'s answer has new keys | The new keys are stripped before comparing, as `usesCleared` is. **The fixture isn't rewritten** |

**Expected breaks, Part B:** §5's launch table, and tests that quote Nine Lives' rule line or the game-data version.

## 14. Close-out and review

**Part A:** Decisions N and N+1 with their INDEX lines; STATE; a row in `shipped.md`, a log entry; EN5's lines in `changelog-pending.md`; the plan's row says PR 1.
**Part B:** N+2, and 359's mark; versions everywhere `docs.test` checks; STATE §3 (encounter mode is out); the plan's status **closed**, its ENQ32 correction made in EN5's row; W128 closed; W130's Nine Lives note; `crb-catch-up.md`'s Nine Lives line; `INDEX.md`; the plan moved to `archive/` with its links.

**For the reviewer:**
- [ ] Run EN5 1 by hand, then Undo it.
- [ ] Read the wrap-up against a fight you kept notes on.
- [ ] Every text in §9 against the book line beside it.
- [ ] End's form at 390 with every row showing: is Apply reachable, and is it one glance?
- [ ] Part B: the diff outside tests and docs is the switch, data and copy. If it's more, ask why.
- [ ] A file from the live site, opened in the build.

## 15. Handing it over

**Builder (Sonnet).** Run `git submodule update --init private` before any test. Read §8's order twice: most of what can go wrong here is one step landing before another.
Two traps: `encounterEnd` refusing halfway leaves a half-ended fight, so the wear check comes before every write; and `renderDrawer` drops `S.act` the moment the encounter closes, so take what you need from the form before the commit.
Copy marked bold is a draft: put it in the PR for Ken's voice pass, don't polish it.

**Reviewer (Opus), fresh for each PR.** PR 2 is small and reaches everyone. Spend the time on old files and phone widths, not the diff.
