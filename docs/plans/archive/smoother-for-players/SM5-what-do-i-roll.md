# Work order SM5: What do I roll?

**Plan:** [`../smoother-for-players.md`](../smoother-for-players.md), session SM5. It closes PT18, PT40, PT41 and PT42.
**Status:** drafted 2026-12-25 by Claude (Opus). **Approved by Ken 2026-12-25** ("Approve"). SM5Q1–SM5Q5 are the
defaults; SM5Q6 is MOB, with a Scramble line in the panel; SM5Q7 is the default with one label fixed (§4). Ready to build.
**Branch:** the builder's own, cut from `main`. **Beside other work:** nothing that edits `sheet.js`, `shared.js`, `shadows.css` or the
encounter panel (SM6).
**Cadence:** [`../../../WORK-ORDERS.md`](../../../WORK-ORDERS.md): **SM5 build** (Sonnet), then a fresh **SM5 review** (Opus).

**In one paragraph.** The encounter panel says what to roll when someone attacks you: Dodge, a Parry for each weapon that can, Scramble, and
your armor.
HP's popover says what the last hit did. Find a skill answers to the words players say, so "sneak" finds Stealth. The cast panel says what the
spell did, and every cast ends by saying so.

**Already settled:** the last hit is read from the audit trail, never stored; no cast log (Decision 340); no spells on Main (158); Main keeps
its copies of what the panel holds until a playtest says otherwise (361, SMQ7, W205).

**Pre-flight** on `d6700cd4` (app 0.123.0, game data 0.77, last decision 395, last flag F63), with a throwaway prototype of §8 except what
§8.6 lists:

- **The panel can't answer an attack.** It has no Dodge, Parry or armor. Main has them, but on a phone the panel covers Main.
- **Decision 122 turned down "a defense readout"** because one Defense number would be invented. This isn't one: each line is a roll the book
  names. The new decision says so.
- **Find a skill already looks in Covers when no name matches,** by any run of letters. So "lie" finds Medical and Awareness, "car" finds
  Medical, and "sneak", "hide", "hack", "fight", "notice" and "drive" find nothing.
- **A cast that changes nothing closes in silence.** A Manifest, a Fizzle, and an Overflow with nothing to count or hold: no toast, no line.
  An Overflow lists every tier, not the one you got. A Manifest with 10s has a tier too, and shows none.
- **The hit's log line leaves out a passed Shock Check.** A failed one shows only as its Conditions.
- **Panel sizes, after Actions** (SM5Q1). The bar is the panel's pinned foot; anything past it needs a scroll. In px from the window's top:

  | Character | 360×640, bar at 579 | 375×740, bar at 679 | 1280×900, bar at 839 |
  |---|---|---|---|
  | No armor, no Parry | 450–564 | 426–540 | 387–526 |
  | Armor, no Parry | 526–681 | 503–657 | 470–649 |
  | Armor, one Parry | 478–633 | 455–590 | 440–595 |
  | Armor, three Parries, Restrained | 655–915 | 632–892 | 658–942 |

  Everything under it moves down by its height and 14px: 128 to 298px. No width scrolls sideways. **These were measured without the
  Scramble line** Ken's SM5Q6 answer adds, so expect one or two lines more, and measure again.
- **HP's popover** goes from 208px to 263px with a last hit, and fits at 360 and 1280.
- **Tests on the prototype.** `test:sheet`, `test:wizard` and the engine, docs, voice, build, hostile and rules files: five fail, all listed in
  §13. An earlier version also ran the full suite, `test:table` included; three of the same five failed.
- **`phone-check`, the full run on the prototype:** every layout row fits. Four timing rows failed: `nightFloors` twice (the race in §11) and
  `readoutFloors`, "the readout was still there at 1.3s", twice. Alone, `nightFloors` passed, and `readoutFloors` failed a different row once. On
  `main`, `readoutFloors` alone passed twice. The prototype doesn't touch the readout, so a slow machine is likely, not proven.
- **Causes of the flaky rows** are in §11: two are reproduced, two aren't.
- **Nothing needs saving,** so no schema moves.

**Carried over from SM4.**
- *The order's misses:* a half-typed table that left out three controls; a sentence that went false after a rename; a claim about a function
  read from memory. So §9's tables were made by grep, and every sentence in §8 is checked against each state it's drawn in.
- *The build's:* a caption hung past its column; a test named for six places drew five; two lines had no test. §10 names one test for each line.
- *The method:* press with a mouse button held for about 80ms, and by touch. An instant click hid two of SM4's three bugs.

---

## 1. Goal and Done when

Mid-fight, a player finds what to roll and what just happened without leaving the screen they're on.

- With an encounter open, the panel shows Dodge, a Parry for each weapon that can, Scramble, and worn armor, or says why there's none.
- HP's popover says what the last hit did and when. Undo the hit and the line goes back to the one before, or away.
- "sneak", "hide", "hack", "fight", "notice" and "drive" each find their skill, in Skills and in the wizard.
- The cast panel shows the spell's effect worked out, the Overflow tiers up to the one you got, and the Spell Attack when there is one.
- Every cast ends in a message, a Fizzle included.
- `phone-check`'s `nightFloors` and `tagScanFloors` pass with the CPU slowed.

## 2. Tier, versions, numbers

*Rule or shape.* App: a minor bump (0.124.0 if nothing lands first). **Game data: no bump** (Decision 68): new keys, but no computed value or
choice moves. No schema moves. Decisions **N** to **N+3** and flag **FN**, the next free numbers when
built. The Blast tag's stat changes from REF to MOB, but it's words: grep that nothing computes from it.

## 3. Decisions, drafted in full

```
N. **The encounter panel says what to roll when you're attacked: Dodge, a Parry for each weapon that can, Scramble, and your armor.**
     *<date> · Ken + Claude · Touches: encounterPanelHtml, panelDefenseHtml, data-encsec, Engine.defenses, defenseRules, barsDefense, Restrained, Dodge, Parry, Parry Bonus, Scramble, Blast, armorState, PROT, RES, Integrity, natural armor, Helpless, conditionTotalsNote, W13, W162, PT40*
     - **Decided:** A section, "When you're attacked", sits under Actions. It has Dodge's check, a Parry line for each different Melee or
       Martial Arts weapon carried (the weapon's own skill plus its Parry Bonus), Scramble's dice (MOB Essence, less Pain and held spells, as 390 has it)
       with TN 8, TH 2 unless the attack says otherwise, and worn armor with PROT, RES and Integrity. A Condition
       that rules a defense out names itself; a Helpless one replaces the rolls. Attack and Defense penalties are named, never added in.
     - **Why:** on a phone the panel covers Main, so an attack sent the player out of the panel to find a roll (PT40).
     - **Rejected:**
       - One Defense number: Decision 122, still right. No rule has one.
       - Only the best Parry: which weapon is in hand is the player's to know.
       - Parrying with fists or claws: the book asks for a handheld weapon.
       - Leaving Scramble out because 0460 says REF and 0530 says MOB: Ken ruled MOB (2026-12-25), so the Blast tag's words follow.
       - Scramble's check with no dice count: an attack can change the TN and TH, never the dice, and 390 gives the dice.
       - Above Actions: 382 put attacks first, and most characters' defenses still fit above the bar.
     - **Replaces:** Decision 361 and 382 in part (what the panel holds). 122 in part (the rolls are in the panel; still no single number).
     - **Revisit if:** W162 is ruled, or a playtest finds the section too far down.
     - **Built:** …

N+1. **HP's popover shows the last hit, read from the Activity Log, and a hit's line says how its check went.**
     *<date> · Ken + Claude · Touches: vitalPopover, Engine.lastHit, audit, hitLabel, hitOutcomeWords, Take a hit, Shock Check, check at zero, Undo, PT18, Decisions 99, 119*
     - **Decided:** `Engine.lastHit` returns the newest log line that is a hit, with its time. Undoing a hit takes its line away, so the
       popover shows the one before. Healing leaves it. A hit's own line now ends with its Shock Check or check at zero, passed or failed.
     - **Why:** the toast goes in six seconds, and "what did that do?" comes after (PT18).
     - **Rejected:** a stored last hit: undo and copies would need to keep it true. The line on Main: another number that moves the page.
     - **Replaces:** nothing.
     - **Revisit if:** hits get a kind of their own in the log.
     - **Built:** …

N+2. **The cast panel says what the spell did, and every cast ends by saying so.**
     *<date> · Ken + Claude · Touches: castBodyHtml, castDoesHtml, castLabel, notice, commit toast, spAmounts, overflow, data-castoverflow, tensWhen, Spell Attack, Fizzle, Manifest, TH 0, PT41, F57, Decisions 158, 340*
     - **Decided:** A spell that works shows its effect with Spell Power worked out, the x-tiers up to the one it reached, and the Spell Attack to roll
       if it's an offensive spell its target Dodges, and what the target defends with. The tier shows for a Manifest with 10s too.
       Every cast ends in a toast, a Fizzle and a TH 0 cast included. One that changes nothing still writes no log line.
     - **Why:** the panel knew the spell and said only "Manifest" (PT41).
     - **Rejected:**
       - A cast log: 340, nothing would read it.
       - Adding the tier's damage to the base: the tiers are written as sentences, and some replace the base.
     - **Replaces:** Decision 340 in part (what the panel says, and "nothing written" now comes with a message).
     - **Revisit if:** Overflow tiers become numbers in the data.
     - **Built:** …

N+3. **Find a skill answers to the words players use, held on each skill, from one reader.**
     *<date> · Ken + Claude · Touches: searchWords, Engine.skillFinds, applySkillFilter, applyPickFilter, data-skillfind, data-skillrow, covers, alloc-row, PT42, PT8, Decision 135*
     - **Decided:** A skill may hold `searchWords`. A search shows skills whose name contains it or that have a word starting with it; if there
       are none, skills whose Covers contains it. The Skills tab, a GM's seat and the wizard's Skills step use the same reader.
     - **Why:** a new player says "sneak". The book says Stealth (PT42).
     - **Rejected:** a longer Covers: that's the book's text. Matching anywhere inside a word: "lie" would find "client". Showing the words on the row.
     - **Replaces:** nothing. The Covers fallback stays, last.
     - **Revisit if:** playtesters type words that find nothing.
     - **Built:** …
```

**The flag** (§5 row, `flagged` and `flagNote` in the data, INDEX §2 line):

- **FN, "Does Pain lower a Spell Attack?"** Pain takes from Skill Checks, and 0480 gives a Spell Attack as Evocation Rank + REF + WILL with no
  word on Pain. The sheet leaves it out today without saying so. On `spellcraftRules.spellAttack`, with the playerNote *"Your Pain isn't in
  this number. Ask your GM whether it counts."* For Deighton.

**No flag for Scramble.** 0460's Blast says a REF Essence Check; 0530 says MOB three times (*Scramble*, the grenade steps and the summary
table). Ken answered SM5Q6 with MOB, so the app's Blast tag changes and `crb-catch-up.md` asks for 0460's one word.

## 4. Questions for Ken

Ken answered all seven on 2026-12-25, picking from the options the conductor put to him:

- **SM5Q1–SM5Q5:** the default, each time.
- **SM5Q6:** "MOB, and show it". The builder fixes the app's Blast words and adds the Scramble line (§8.1). Ken fixes 0460.
  Asked again the same day, because Decision 390 gives an Essence Check's dice and the first wording didn't: "Show the dice".
- **SM5Q7:** "Yes, with that fix". The cast panel's effect line is **Base effect** when a tier shows, because a tier can replace that number
  (§8.3).

| # | Question | Default, and my recommendation |
|---|---|---|
| **SM5Q1** | Where does "When you're attacked" go in the panel? | **Under Actions.** It keeps your order from EN6, attacks first. At 375 and 1280 most characters see it all without scrolling; at 360 the armor can fall under the bar. The other choice is above Actions: always in view, but your attacks move down 128 to 298px |
| **SM5Q2** | One Parry line for each weapon that can, or only the best? | **One for each.** Three weapons make the section about 260px tall. The best one alone is shorter, but it may not be the weapon in your hand |
| **SM5Q3** | Should a hit's log line say how the Shock Check or the check at zero went? | **Yes.** "· Shock Check passed". Today a pass leaves no trace. Old lines stay as they are |
| **SM5Q4** | When a cast works, should the panel also give the Spell Attack to roll? | **Yes,** for offensive spells the target Dodges. It's the next roll, and the number is only on the Grimoire today |
| **SM5Q5** | Should a cast that changes nothing still say something? | **Yes,** a short message: "Firebolt: Fizzle". Nothing goes in the Activity Log |
| **SM5Q6** | A blast is Scrambled with REF in 0460 and MOB in 0530. Which is right? | **Flag it, and leave Scramble out of the panel.** If you answer now, the builder fixes the app's words, you fix the book, and there's no flag |
| **SM5Q7** | Are the words right? The panel (§8.1), the last hit (§8.2), the cast (§8.3) and the search words (§8.4) | **Yes.** Tool voice throughout |

**Settled here, so not asked:** the wizard's Skills filter gets the same words, because it's the same question asked earlier. Main, Trackers'
Damage block and the paper sheets don't change.

## 5. The assumption sweep

| What changes | Today | After | Who else reads it, and what happens there |
|---|---|---|---|
| The panel's sections | `encounterPanelHtml`: Actions, then SFR, Magic or Chrome, Conditions | A defense section after Actions, in the left column when there are two | `smoke` test *EN6 2* pins the order. `phone-check` measures the panel. Main's cards open the panel at a section by `data-encsec`: unchanged |
| Who sees the panel | Only a player's sheet: `encounterHere()` needs `S.screen==="sheet"` | The same | **A GM's seat** never draws it, so it shows no defense section. Print never does |
| Restrained | "Cannot Dodge" is text only | A `barsDefense` key the engine reads | The Condition's text stays. A guard fails on a data key nothing reads |
| Attack and Defense penalties | `conditionTotalsNote(ch, true)` under Main's Combat | Also in the section | The same function and the same sentence. Restrained's −5 is still drawn when Dodge is ruled out, because it lowers a Parry and your attacks |
| Pain and other penalties | Inside `skillLine`'s total | Inside Dodge's and Parry's totals, from the same reader | Must equal the Skills tab's Dodge at every Pain Level |
| Powers that help you defend | Marks on Dodge and Melee, on the Skills tab | Dodge's marks print under Dodge | Melee's are mostly about attacks, so Parry prints none. **W162** covers the rest, and waits on Deighton |
| Armor | Main's Combat, `armorState(ch).worn` | Also in the section | Same reader, `armorDownNote` and `naturalArmorText`, so they can't disagree |
| HP's popover | The number, the stepper, surges | The last hit above the stepper | **Twin:** Trackers' Damage block. Leave it: the Activity Log is on the same tab |
| Whether a seat shows the last hit | `inertSheet` turns `[data-vpop]` off | The same | A seat can't open the popover. The log line's new words do show there |
| The hit's label | `hitLabel` plus `hitOutcomeWords` | Plus the check | The toast, the Activity Log, `Engine.lastHit`, two tests (§13). Hurt, Heal and Turn Reset share the kind `damage`, so the prefix "Hit: " is what marks a hit |
| A copy, or a cleared log | The audit is emptied | No last hit | Right: nothing is drawn |
| The cast's Overflow list | Every tier, on an Overflow only | 1x to the tier reached, on any cast that works | The Grimoire card keeps the full list; `spellOverflowItems` stays for it |
| A cast that changes nothing | Closes in silence | A `notice` | `notice` is only words: no Undo, because there's nothing to undo |
| Find a skill | Name, then Covers | Name or words, then Covers | Three places: the Skills tab, a seat's Skills tab (`[data-skillfind]` is live there), the wizard's step. The wizard's `applyPickFilter` also serves Character Points and Archetype, whose rows have no `data-skillrow` and must not change |
| GM Reference | Lists Covers | The same | Out of scope |

**Text that points at what changes:** the sheet's Help says "The panel has your round, your resources and your attacks." It becomes "The panel
has your round, your attacks, what to roll when you're attacked, and your resources." Grep "Overflow", "simply works" and "Find a skill" for others.

## 6. Read first

- `src/ui/sheet.js`: `encounterPanelHtml`, `panelAttacksHtml`, `applySkillFilter`, `vitalPopover`, `castLabel` to the cast's Apply handler.
- `src/ui/shared.js`: `applyPickFilter`, `notice`. `src/engine/engine.js`: `skillLine`, `conditionState`, `armorState`, `weaponLine`, `grimoire`.
- `docs/SCHEMA.md`: Decisions 96, 98, 122, 158, 340, 361, 382, 385, 386, 390.
- `private/crb/0530` *Defending*, and `0480` Steps 5 and 6.

## 7. Out of scope

W162. Adding up damage. Hiding Main's copies (W205). A cast log. Range and cover. A Cancel or Undo on `notice`.
Anything under the GM's screens.

## 8. Shapes

### 8.1 The defense section

Data, beside the other rules blocks:

```
"defenseRules": {
  "actions": [
    { "id": "dodge", "name": "Dodge", "skill": "dodge" },
    { "id": "parry", "name": "Parry", "weapons": ["melee", "martialArts"], "noneText": "no weapon to Parry with" },
    { "id": "scramble", "name": "Scramble", "roll": { "stat": "MOB", "tn": 8, "th": 2, "pain": true } }
  ],
  "helplessText": "You can't defend while you're {names}."
}
```

Restrained gains `"barsDefense": ["dodge"]`. `Engine.defenses(ch)` returns `{ rows, helpless, attackDefense, armor }` and throws for nothing.
A row is `{ id, name, with, trained, checkBonus, kickers, marks, barredBy }`, or carries `none` when there's nothing to roll. Parry's total is the
weapon's own skill plus its Parry Bonus; a custom weapon has no bonus. Two rows with the same name and total are one.
An action with a `roll` is its own case, with neither `skill` nor `weapons`: its row is `{ id, name, roll }`, where `roll` is
`Engine.essenceRoll(ch, action.roll)`. Don't let it fall into the Parry branch. `checkRollHtml` draws two paragraphs, too long here, so the
panel has its own one-line form. A `roll` that comes back `null` draws no row.

| When | What the section says |
|---|---|
| Heading | **When you're attacked** |
| Dodge, trained or not | **Dodge** 1d10 + 10 · untrained adds the small word "untrained" |
| Restrained | **Dodge** not while Restrained |
| A Melee or Martial Arts weapon | **Parry** Combat Knife 1d10 + 6 |
| None | **Parry** no weapon to Parry with |
| Unless Helpless, after the Parry lines | **Scramble** Roll 4d10 of MOB Essence. TN 8, TH 2, unless the attack says otherwise |
| Held spells leave no dice | **Scramble** no dice left. Let go of a spell, or ask your GM |
| MOB is 0 and nothing is held | No Scramble line, as `checkRollHtml` says nothing then |
| Restrained | The Scramble line stays: the book's Restrained names only Dodge |
| A power that helps you Dodge | Its line from the Skills tab, unchanged |
| Paralyzed, Stunned, Unconscious or Dying | "You can't defend while you're Stunned." in place of every roll; armor stays |
| Blinded, Prone or Restrained | Main's own line: "Attack/Defense: Prone −3 — not in the totals." Left out while a Helpless Condition replaces the rolls (Ken, 2026-12-25) |
| Armor | **Kevlar Vest** PROT 1d6, then "RES +2 (Kinetic) · Light coverage (torso) · Integrity 20 / 20" |
| Armor at 0 Integrity | The same, with Main's note |
| No armor | **Armor** none worn |
| Natural armor | Main's own line |

### 8.2 The last hit

`Engine.lastHit(ch)` → `{ text, date }` or `null`, from the newest `damage` line starting "Hit: ". In the popover, between the HP line and the
stepper: **Last hit** 2026-12-25 16:19 30 Elemental → 29 through · −18 HP · DOWN. It uses the log's own time format. With no hit, nothing.

The hit's label adds, after what it did: "· Shock Check passed", "· Shock Check failed", "· check at zero passed" or "· check at zero failed".

### 8.3 What a cast did

Under the outcome, when the spell works (TH 0 included, under "No roll: it simply works."):

| Line | Words | When |
|---|---|---|
| Effect, no tier | **What it does:** 5 (SP Damage) | A book spell, x is 0 or it lists no tiers. The worked-out number, as on its card |
| Effect, with a tier | **Base effect:** 3 (½ SP Damage) | The same line when the tier line shows: a tier can add to the number or replace it (Dart's 1x) |
| Tier | **1x** and that tier's words, then **2x+** and its | x is 1 or more and the spell lists tiers. 1x first, then each listed tier up to the one reached, each with its own amount: most spells list 1x and 2x+, but Chain Lightning and Ice Barrage list 1x, 2x and 3x (Ken, 2026-12-25) |
| Attack | **Spell Attack** 1d10 + 11 | `spellType` is offensive and `defending` starts with "Dodge" |
| Pain | FN's playerNote | Under the attack, when a Pain Level applies |
| Conditions | "Conditions aren't in this number: Burning −1, Prone −3." | Under the attack, naming Conditions that take from all rolls or from attacks, a situational one (Frightened) last with its own words; Grappled isn't named; nothing when none do. The number doesn't change (Ken, 2026-12-25) |
| Defense | **Defending:** WILL Essence, if unwilling | Every book spell whose `defending` isn't empty or "None", in the card's own words with its numbers worked out, under an attack line too |

- **Your own spell:** the effect line and an **Overflow:** line (Ken, 2026-12-25), from what you typed in Effect and Overflow, shown whole. The effect line is **Base effect**
  when x is 1 or more and Overflow is typed, and **What it does** otherwise. No attack line: the sheet doesn't know.
- **Something else, and Talismans or other prepared forms:** none of these lines. A prepared form keeps its own.
- **A Rupture, a Cascade or a Fizzle:** none.
- **Don't build a sentence round `defending`.** Its values run from "Dodge" to "Sovereign Soul applies if unwilling" and "None to imbue; the
  attack resolves normally". Only a label followed by the words is true of all of them. The prototype had a sentence.
- **F57's Mend Flesh** keeps its note wherever its amount shows.

The toast is `castLabel`, plus the amount when the spell works, has one and reached no tier: "Firebolt: Manifest · 6 (SP Damage)". With a tier it's
`castLabel` alone, because a tier can replace the base: Dart's base is 3, and its 1x is 5. The prototype got this wrong. The log line stays `castLabel`.

### 8.4 The search words

| Skill | Words | Skill | Words |
|---|---|---|---|
| Archery | shoot, bow | Interface | hack, hacking, computer |
| Beam Weapons | shoot, gun, laser | Programming | code, computer |
| Handguns | shoot, gun, pistol | Medical | heal, doctor |
| Heavy Weapons | shoot, gun, rocket | Basic Tech | fix, mechanic |
| Rifles | shoot, gun, sniper, shotgun | Awareness | notice, perception, spot, listen |
| SMGs | shoot, gun | Stealth | sneak, hide |
| Melee | fight, sword, knife, stab, throw, grenade | Pilot | drive, driving, car |
| Martial Arts | fight, punch, kick, wrestle | Deception | lie |
| Dodge | evade | Persuasion | convince |
| Demolitions | bomb, defuse | Intimidation | scare, threaten |
| | | Seduction | flirt |

`Engine.skillFinds(text)` returns ids: a skill whose name contains the text, or with a word that starts with it; if none, one whose Covers contains
it. Empty text returns every skill. Before you ship a word, read the skill's Covers and description in the data. If they don't support it, leave
it out and say so in the PR.

### 8.5 Names

`Engine.defenses`, `Engine.lastHit`, `Engine.skillFinds`; `panelDefenseHtml`, `lastHitHtml`, `castDoesHtml`, `castToast`. Attributes:
`data-encsec="defense"`, `data-encdef`, `data-encarmor`, `data-lasthit`, `data-castdoes`, `data-casttier`, `data-castattack`, `data-castdefend`,
`data-skillrow`. Grep each before you use it: five files share one scope.

### 8.6 Not in the prototype

The Scramble line and the Blast tag's words, the **Base effect** label, the Defending label, the Pain note, the flag, a typed spell's Effect and Overflow, the lines under a TH 0 cast, and the Help sentence.

## 9. The UI

- **Nothing new is a control.** No line in the section, the popover or the cast panel takes a press or a tab stop, except a word tip or RES
  mark the shared functions already make.
- **The section** uses the panel's attack rows, so it wraps the way they do. Notes are at least .78rem and 4.5:1 in both themes.
- **The cast's lines** sit inside `data-castout`, which is `aria-live="polite"`: they're read once, with the outcome, and not again on a keystroke that
  changes nothing.
- **`notice`** takes no focus.

| Focus, after | Goes to |
|---|---|
| Done on a cast that changed nothing | The Cast button that opened it, as today. Checked with an 80ms press on the prototype |
| Apply on a cast | Where it goes today |
| Closing HP's popover | Its pill or card, as today |

| Half typed | Then | Expect |
|---|---|---|
| Hits in the cast panel | Type another digit | The tier and amounts follow; focus and caret stay |
| A search in Find a skill | A redraw (Undo, a pill) | The text and the matches stay, as today |
| A search in the wizard | A rank press on a row it found | The row stays, as today |
| The HP stepper | The popover redraws | The last hit doesn't move the stepper under the finger mid-press |

## 10. Worked examples, as named tests

**Engine:**
1. *SM5: Dodge in the panel is the Skills tab's total,* at Pain 0, 2 and 4, trained and not.
2. *SM5: a Parry is the weapon's own skill plus its Parry Bonus:* a +1 and a +2 weapon, a Martial Arts weapon, a custom one with no bonus.
3. *SM5: fists, claws, guns and grenades don't Parry.* Grenades use Melee and still don't.
4. *SM5: Restrained rules out Dodge and not Parry; each Helpless Condition rules out both.* All four, from the data.
5. *SM5: the last hit is the newest hit.* Hit, Heal, Hurt, Turn Reset: still the hit. Undo: the one before, then none.
6. *SM5: the three readers survive any file.* No audit, a null row, a label that's a number, weapons with no name, `defenseRules` missing.
7. *SM5: Scramble's dice are `essenceRoll`'s,* at Pain 0, 2 and 4, with a spell held, with MOB over 10, with no dice left, and with MOB at 0.
8. *SM5: the words find the skills:* one row for every word in §8.4, plus "sne" finds Stealth, "lie" finds only Deception, "climb" still finds
   Athletics by Covers, "xyz" finds none.

**Sheet and wizard:**
9. *The section, one test per row of §8.1's table.*
10. *A GM's seat has no defense section and no last hit, and its Find a skill knows "sneak".*
11. *The popover shows the last hit, and nothing before the first.*
12. *A hit's line and toast say how its check went,* all four ways, and say nothing when there was no check.
13. *A cast that works says what it does,* one test per row of §8.3, and its toast has no amount once a tier is reached: a Manifest, 1x, 3x (shows 2x+), Chain Lightning and Ice Barrage at 2x, 3x and 4x
    (4x shows 3x), a Manifest with 10s, an own spell,
    Something else, a Talisman, TH 0.
14. *A Dodge spell gives the Spell Attack; a mind spell, an area spell and a harmless one don't.* With Pain, the note.
15. *A cast that changes nothing says so and writes nothing:* Manifest, Fizzle, TH 0.
16. *The wizard's Skills filter knows "sneak", and its other filters are unchanged.*

## 11. Other tests, mutations and `phone-check`

**Mutations, each caught by a named test:** drop `barsDefense`; use Melee for a Martial Arts weapon; count grenades; drop the "Hit: " prefix check; read
the audit oldest first; show the tier only on an Overflow; show every tier; look up `2x+` by name; let Scramble take the Parry branch; drop its Pain; drop `notice`; match words anywhere instead of at the start;
prefer Covers to words.

**New `phone-check` rows:** the panel with three Parries, Restrained and armor at 360, 375 and 1280, no sideways scroll, and the bar still pinned;
HP's popover with a long last hit at 360, all on screen.

**The rows that fail on a slow machine.** This changes `tools/phone-check.mjs` only, never the app. The CPU was slowed with Chromium's own throttle.

| Pass | What happens | Proof | The fix |
|---|---|---|---|
| `nightFloors`, "no ip float; no mp float" | It clicks, waits a fixed 330ms, then looks for floats that live about 750ms. On a slow machine they've gone | **Reproduced:** at 14× slower, one of two runs found no float. Unslowed, a look at 900ms finds none either | Before the click, add a one-time click listener in the page that takes the measurement 330ms after the click lands, and return that. At 14× it passed both runs |
| `tagScanFloors`, "focus in the TAG doesn't show the button" | It waits a fixed 250ms, then reads an opacity that's still changing | **Reproduced:** at 4× slower, it read 0.75 with the 150ms change 68ms in. It read 1 a moment later | Wait two frames, then for the element's running animations to finish. Passed at 1×, 6× and 14× |
| `wizardSteps`, "five fast presses leave nothing moving" | It presses five times, waits a fixed 500ms, then asks if anything is running | **Not reproduced,** at up to 14×. It can only fail if the first frame is more than about 180ms late, so the same cause is likely, not proven | The same wait, with a 3-second limit so an animation that never ends still fails |
| `readoutFloors`, "the readout was still there at 1.3s" | It looks at a fixed time after a file is chosen | **Not looked into.** Seen three times on 2026-12-25, a different row each run | Find the cause first. If it's the same family, fix it the same way; if it isn't, say so in the PR and leave it |

Run the four passes with the CPU at 6× before and after, and put both results in the PR. Don't leave the throttle in.

## 12. Steps

1. `test:fast` on the fresh branch.
2. The engine's three readers, the data, tests 1 to 8.
3. The panel section, tests 9 and 10.
4. The popover and the hit's line, tests 11 and 12.
5. The cast, tests 13 to 15.
6. The two filters, test 16.
7. The flag, the Blast tag's words, the Help sentence, the expected breaks.
8. `phone-check`'s flaky rows, then the new ones.
9. Press everything in §9 in Chromium, with an 80ms mouse press and by touch, at 375 and 1280. Then close out.

Before the push: `CLAUDE.md`'s list, plus `test:sheet`, `test:wizard` and one full `phone-check` with nothing beside it.

## 13. Stop and ask

- A sentence in §8 isn't true in some state you can reach.
- A defense needs a rule the book doesn't state. Flag it; don't pick.
- An expected break isn't in this list, or one of these passes untouched:

| Test | File | Why it breaks |
|---|---|---|
| *AE3: a cast that moves nothing says Done and writes nothing* | `smoke-sheet-play-hits` | It asserts no toast. Keep its other half: no log line |
| *AE3: an Overflow shows the card's own Overflow lines* | `smoke-sheet-play-hits` | One tier now, in a new place |
| *Q4: a hit's toast and its Activity Log line say what it did* | `smoke-sheet-play-hits` | The check's result is added |
| *Q4 review: a hit on someone already DOWN…* | `smoke-sheet-play-hits` | The same |
| *EN6 2: attacks come before resources, and Conditions after* | the encounter panel's file | A new section in the order |
| *322: the Reference has Skills, Powers and Equipment after CRANK, and the thirteen are unchanged* | `engine` | Its fixture, `ref-thirteen.fixture.json`, holds the Blast tag's words. Change REF to MOB in that one string, and nothing else in the file. By reading: the prototype didn't change the tag |

## 14. Close-out

`close-the-session`, *Rule or shape*:

- Decisions N to N+3, their INDEX lines, and the marks on 122, 340, 361 and 382 in both files. Flag FN (`close-a-flag`).
- `docs/plans/crb-catch-up.md`, under 0460: Blast's Scramble is a **MOB** Essence Check, as 0530 says (Ken, 2026-12-25). That file is read by
  tests, so CI runs in full.
- PT18, PT40, PT41 and PT42 closed in INDEX §2. A line on W162 that the panel's Parry reads Martial Arts weapons and prints no traits.
- `npm run bump`, `CHANGELOG.md` under *The Sheet* and *Character Creation*, `npm run changelog`:
  - *New: In an encounter, the panel says what to roll when you're attacked: Dodge, a Parry for each weapon that can, Scramble, and your armor.*
  - *New: Tap HP to see what the last hit did.*
  - *Improved: Casting a spell says what it did, the Overflow you reached and the Spell Attack to roll. A Fizzle says so too.*
  - *Improved: Find a skill knows everyday words. Type "sneak" and you get Stealth.*
  - *Improved: A hit's line in the Activity Log says whether you passed the Shock Check.*
  - *Improved (Character Creation): Finding a skill knows everyday words too.*
  - *Fixed (The Sheet, last): A Blast is Scrambled with MOB, as the combat rules say. The Blast tag said REF.*
- STATE, the plan's SM5 row, the log, `log/shipped.md`.
- **PR title:** `SM5: What do I roll? (PT18, PT40, PT41, PT42; Decisions N to N+3)`. The body uses the template, with *Where the order didn't
  fit*. Under *Not checked*: a real phone and a screen reader, unless someone has tried them.

**Review checklist**

- Redo §5 by grep: every reader of `attackDefense`, of a `damage` log line, of `overflow`, and every skill filter.
- Work out one Dodge and two Parries by hand from the book, with Pain and a Condition, before you look at the panel.
- Cast one spell of every `defending` in the data, and one of every kind of Overflow tier. Is each line true?
- Grep for REF beside Scramble or Blast in the data and the copy. Is any left?
- Take five hits, undo three, heal, reset the round. Is the last hit right each time?
- Type every word in §8.4 a letter at a time, in both places.
- Slow the CPU and run the four `phone-check` passes yourself.

## 15. Handing it over

The two prompts in `WORK-ORDERS.md`, with this path. This order's traps:

- **`weaponLine(…).parry` is a string,** "+1" or `null`.
- **`weaponCategory`, not `skill`, says what can Parry.** Grenades roll Melee.
- **A spell's `sp` on a Grimoire line is already worked out.** Don't call `spAmounts` on it again.
- **`applyPickFilter` serves three steps.** Only rows with `data-skillrow` use the new reader.
- **The hit's label is what `lastHit` reads.** Change its first word and the popover goes quiet; test 5 is the guard.
- **No skill id in code** (Decision 135): `defenseRules` names Dodge, the engine doesn't.
