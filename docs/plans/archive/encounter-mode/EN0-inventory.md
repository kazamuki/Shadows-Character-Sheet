# EN0 — The inventory: what an encounter, a scene and a session limit

**Session:** EN0 of [`encounter-mode.md`](../encounter-mode.md). **Tier:** *Docs* (no work order: `WORK-ORDERS.md`,
*Which work goes through it*). **Status:** drafted 2026-12-20 by Claude (Opus), for Ken to approve with the plan
(ENQ22).
**Swept:** `src/data/shadows-data.js` at `44a15d8` (game data 0.73), every string, for once or N times per encounter,
combat, scene, session, day or ever; at, after or until the end of an encounter, combat or scene; and lasting N or a
die of rounds. Then the CRB mirror (`private/crb` at `0d2b683`) for the same words, to find what the data says
another way. NPC traits (`2612`, `2616`, the Threat Codex) are listed at the end and left out: they're the GM's.

## The calls

Each row gets one call. Sessions are the plan's.

| Call | Means |
|---|---|
| **Use** (EN4) | A `limit` tag on the effect; the panel shows uses left over the maximum, and **Use** marks one |
| **Timer** (EN3) | A `rounds` tag; using it (or the source that gives it) starts a timer that every Turn Reset counts down |
| **At End** (EN5) | An `endsWith` tag; End encounter applies it through the effect's own writer |
| **Ask at End** (EN5) | End's dialog asks one question the sheet can't know (a number of doses), then applies it |
| **Built** | The sheet already does it; the plan only moves where it's counted |
| **Text** | Stays words on its card. Usually because it acts on someone else, the GM rules it, or it lasts a single round |

**Why one-round effects stay text.** An effect "for 1 round" ends at the very next Reset, so a timer adds a line and
a click and saves nothing. The exception would be one whose number the sheet applies; none do today.

**Effects on someone else stay text.** The claws' Bleeding for N rounds, a Stunner's Dazed for 1d4, Nightmare
Visage's Frightened, Ferocious Howl, and most spells' durations land on the target, whose sheet isn't this one
(that's W204's, once a table drives encounters).

## 1. Once (or N times) per encounter

| Effect | Where | What it says | Call |
|---|---|---|---|
| Favored Skill | Advantage | Once per encounter, re-roll a botch on the chosen Skill; no LUCK on it. A Skill a rank | **Use**: one per chosen Skill |
| Junkyard Genius | Advantage | Once per encounter, improvise a device (+3 to TECH Skill Checks); it falls inert at the end of the encounter | **Use**, and **At End** ends its line |
| True Faith | Advantage | Activated once per encounter: a 12-round aura | **Use** that starts a 12-round **Timer** |
| Untouchable | Advantage | Each rank grants 1 use per combat encounter: add Acrobatics to a Dodge, a natural 1 doesn't botch | **Use**: the maximum is the rank |
| Master of None | Professional specialization | Once per encounter, a +1d4 kicker on as many Skills as your INT bonus, kept for the encounter | **Use**; which Skills stays text |
| Deathless Resilience | Vampire power | 3 SFR, once per encounter | **Use**, its SFR through the tracker's writer |
| Seta-16 Surge | Werewolf power | Once per encounter, regain rank × 3 SFR; when the encounter ends, one withdrawal step | **Use**, and **At End** takes the step through the withdrawal track's writer (Decision 196) |
| Berserker | Disadvantage | Triggers once per encounter and lasts until its end; −2 to defensive actions | **Use** marked when it triggers, cleared at End; the penalty stays text |
| Blood Lust | Disadvantage | First blood in an encounter: a Sanity Check. Pass, and it's off until the next one | **Use** marked with the check, cleared at End; the fail's effects stay text |
| Fanatic | Disadvantage | Once per encounter, a Sanity Check to stop yourself overreacting | **Use** |
| Defensive Dance · Bullet Ballet · Martial Momentum | Major Milestones | Once per encounter, after two successes in a round, +4 on the next | **Use** |
| Survival Instinct | Major Milestone | Once per encounter, a 1d4 Kicker Die on a Defensive Action (its kicker grant already shows) | **Use** |
| Unfazed | Major Milestone | Once per encounter, automatically succeed on a Sanity Breaker Check | **Use**, offered on the SAN Breaker Check panel too |
| Surprise or Ambush | `0530` | Limited to once per encounter | **Text**: the GM's call |

## 2. Per scene

End encounter ends the scene (Ken, ENQ15), so these clear or apply at End. Outside an encounter they stay text (W208).

| Effect | Where | What it says | Call |
|---|---|---|---|
| Sustained powers outside an encounter | The Shift; `APPROVED_Vampire_and_Werewolf_rebalancing` | Pays again each round, once per scene outside an encounter | **Built** for rounds (Decision 266); what End does is ENQ20 |
| Scent Tracking · Pheromone Aura · Ancestral Wisdom · Predator's Allure · Instinctive Awareness · The Passenger's Eyes | Werewolf powers | 1 SFR per scene | **Use** marked when paid (`per: "scene"`, max 1), so a second activation in the scene is free; cleared at End |
| Between Forms | Werewolf Major | Once per scene, one piece of Werewolf form for up to WILL rounds | **Use** that starts a WILL-round **Timer** |
| Refuel | Werewolf specialization | A Seta-16 dose restores SFR equal to your RoU at the end of the scene | **Ask at End**: "Took a Seta-16 dose this scene?", then restores RoU through the SFR writer |
| Quickstitch | Gear (`0460`) | +2 Health Levels a dose for the scene; at its end 1 is lost per dose, Unconscious rather than Dying if it empties the last | **Ask at End**: doses taken this scene, then the damage through `applyHit`'s path (found in the mirror; the data's note says it as "1 comes back out") |
| Ironhide | Spell, 2x+ | Armor lost to damage is restored at the end of the scene | **Text**: cast on someone's armor, rarely your own |
| Borrowed Time · Tether | Spells | A Scene's reroll; not twice on a target in a scene | **Text**: on a target |
| A SAN trigger | `sanityRules.onceText` | The same horror asks once a scene | **Text**: the GM's |

## 3. Per session, and ever

Per-session uses clear on Log session and survive End, like LUCK (Ken, ENQ16). "Ever" uses never clear.

| Effect | Where | What it says | Call |
|---|---|---|---|
| Spirit Guide | Advantage | Call on your guide once per rank per session | **Use**: the maximum is the rank |
| Time Sense | Advantage | Once per session, Take 8 on a check about time | **Use** |
| Vanish | Professional specialization | Auto-succeed a Stealth check as many times a session as your REF Bonus | **Use**: the maximum is a stat's bonus, a third kind of maximum beside a number and the rank |
| Legendary Weapon | Major Milestone | A signature effect once per session | **Use** |
| LUCK | Resource | Refreshes each session | **Built**; unchanged |
| Divine Intervention | Advantage | Once, ever | **Use** (`per: "ever"`), if Ken wants "ever" in EN4 (below) |
| Nine Lives | Advantage | Nine extra Death Saves in your lifetime; never refills | **Use** (`per: "ever"`, max 9), offered where the Death Save is asked: the sheet's At zero check, in Take a hit and in the Reset panel (EN4's pre-flight) |
| Favors | Advantage | One favor per rank; spending one lowers the rank | **Text**: spending one is a rank change, not a use |
| Aether Reservoir · Wardbreaker rod | Aberration; artifact | Once per day: 2 TOL back; one counter | **Text**, missed here and found by EN4's pre-flight (ENQ52): the sheet doesn't know a day |

## 4. At the end of the encounter

What End encounter runs (EN5), beside clearing encounter and scene uses.

| Effect | Where | What it does at End | Call |
|---|---|---|---|
| Armor wear | `armorRules.wearNote`; `0530` | Anyone hit rolls once for wear, 1d4 to 1d10 by the GM | **Built**: End opens **After the fight** when a hit landed since Start |
| Self-Healing armor | Armor feature | After each encounter, 1d4: on 3+, regain 1d4 Integrity | **Built**, in the same panel |
| Junkyard Genius's device | Advantage | Falls inert | **At End** |
| Seta-16 Surge's withdrawal | Werewolf power | One withdrawal step, if it was used | **At End** |
| Berserker · Blood Lust | Disadvantages | Their state ends | **At End**, with their uses |
| Refuel · Quickstitch | §2 | End of the scene | **Ask at End** |
| EMS refilling | `Cybernetics_Systems`; Ken, Dec 19 | Recovers 1 an hour after the encounter | **Built**: Rest gives EMS back by the hour (Decision 353). End adds nothing |
| Running powers and chrome | Decisions 266, 349 | Listed, Switch off ticked | End's dialog (ENQ14), EN1 |

## 5. For a number of rounds

| Effect | Where | Length | Call |
|---|---|---|---|
| System Failure's rows | `cyberwareRules.systemFailure` | 2, 3 or 1d4 rounds | **Built** (Decision 352); EN3 moves them into `trackers.timers` |
| True Faith | Advantage | 12 rounds | **Timer** (§1) |
| Between Forms | Werewolf Major | WILL rounds | **Timer** (§2) |
| Icebound Resilience | Vampire power, runs (Decision 266) | 3 rounds | **Timer** that stops the run when it ends |
| Blood of Valhalla's aftermath | Vampire power | −4 to combat actions for 1d4 rounds when it ends; can't restart until then | **Timer**, the 1d4 asked when it stops; the penalty stays text |
| Hallucinations | Disadvantage | 1d4 rounds | **Timer**, the 1d4 asked |
| Anodyne "Hush" | Gear | −1 Pain Level for 1d4 rounds | **Text** (ENQ46): the GM rolls the length and keeps it from the player |
| NanoFactory | Cyberware | 5 HP a round while on, up to 20 rounds | **Text**, missed here and found by EN3 (ENQ48, W209) |
| Battleborn Instinct | Werewolf power | WILL rounds | **Text**, missed here and found by EN3 (ENQ48, W209) |
| Nanomed Kit | Gear; `recoveryRules.nanomed` | 1 HP a round for BOD rounds | **Timer**; whether each Reset heals through `roundHeals` (as Blood of Valhalla's does, Decision 268) is EN3's question. A second kit in a day thinning out stays text |
| Nano Surgical Factory | Cyberware | 5 HP a round for 3 rounds | **Timer**, with the Nanomed Kit's question |
| Monstrous Maw · Ferocious Howl · one-round spells | Powers, spells | 1 round | **Text** (one round) |
| Spells' durations | `spells[].duration` | 18 last 1 round, 18 Concentration, 2 a Scene, the rest instant, minutes, hours or until triggered | **Text**: on a target, or one round; Concentration is already a held spell (Decision 115) |

## What this settles for the plan

- **About 40 effects are tracked**: 28 uses (15 per encounter, 7 per scene, 4 per session, 2 ever); 8 timers
  beside System Failure's; 5 things End does or asks. The rest stay text, for the reasons above.
- **A use's maximum has three kinds**: a number, the rank, or a stat's bonus (Vanish). EN4's `limit` tag takes
  all three.
- **"Ever" is a fourth reset** beside encounter, scene and session: Divine Intervention and Nine Lives, both on
  W128's list. Default: in EN4. It's the same tag and the same count, cleared by nothing.
- **Ask at End is new.** Two effects need a number the sheet doesn't hold (a Seta-16 dose, Quickstitch's doses).
  End's dialog asks them only when the character has the effect.
- **Two timers would move computed numbers** (Hush's Pain, the regeneration heals). EN3's order asks Ken whether
  they apply or stay text.
- **A correction to the seed:** the claws' Bleeding for N rounds lands on the target, so it isn't a timer on this
  sheet.

## Left out: NPC traits

`2612`, `2616` and the Threat Codex give NPCs once-per-encounter, per-scene and per-session traits (Call It In, Clean
Exit, Eliminate the Variable, a Vampire's Deathless Resilience once per scene, and about 40 more). They belong to
GM mode's cast and encounters, not a player's sheet; W204 is where they'd meet.
