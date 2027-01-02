# Plan — CRB catch-up: the sheet vs the book

**Status:** open, Ken's (a CRB writing pass, weekend of 2026-10-03). This is where Ken's CRB fixes live; `STATE.md` §5 points here instead of listing them. Tick an item off here when the book has it, and close the plan once nothing is left unticked or unasked.
**Compiled:** 2026-10-01, against every `.docx` in `%OneDrive%\Documents\Gaming\Shadows\Core Rule Book\CRB in progress\CRB v4\` as saved that night (0450 included), and game data 0.28 / app 0.36.0. Item ids (`CQ`_n_, F-numbers, Decisions) are the repo's; the Exceptions List's ids (`AD-`, `AR-`, `GR-`…) are the team's tracker in the same folder.
**Re-checked:** 2026-10-08, against the mirror as pulled 2026-10-07 (`private/` at `cea99a8`), which renamed every chapter to the source's four-digit numbers (`054` is now `0540_Conditions_and_Recovery.md`; the full mapping is in `log/2026.md`, 2026-10-08). Items the pull showed done are ticked, each marked *(10-07)*.
**Re-checked:** 2026-11-01, against the source folder's `_md\` as saved that day (not the mirror), marked *(11-01)*. Ken split `0430_Advantages` and `0440_Disadvantages` into `0430_Finish_Your_Character`, `0431_Disadvantages`, `0432_Advantages`, `0433_Final_Character_Points` and `0434_Character_Creation_Recap`; the 0430 and 0440 headings below now mean 0432 and 0431. The mirror still has the old names. Not re-checked: the Threat Codex, 2410/2644, and some 0460/0530/0540 details.
**Re-checked:** 2026-11-15, against the source folder's `_md\` and the mirror as refreshed that day (branch `claude/crb-mirror-2026-11-15`; the sheet was pinned at `cbe379a`), marked *(11-15)*. The mirror now carries `0430_Finish_Your_Character`, `0431_Disadvantages` and `0432_Advantages`; `0430_Advantages` and `0440_Disadvantages` stay only until the tests move. Chapters changed since 11-01: `0300`, `0432`, `0434`, `0460`, `0480` and the Book of Known Spells (`0400`, `0430`, `0433` and `0411` were saved with no text change; `0415_Custom_Archetype` and `0416_Character_history` are new and hold only a heading). Not re-checked, unchanged since: `0540`, `0550`, the Threat Codex, 2410/2644. **One rules change to log** (11-15): the four inscribed Cantrips moved from TN 8 to TN 7 (see 0480 and the Book of Known Spells below). **Two flags for Ken and Deighton** (book vs ruling; the sheet builds the rulings):
**Re-checked:** 2026-12-03, against the mirror as refreshed that day (`private/` at `8231528`), marked *(12-03)*: Sanity is in `0300`, `0540` and `0550`, and three `APPROVED` documents retired into their chapters. The sheet's side is in `log/2026.md`, 2026-12-03, and W134's questions.
**Re-checked:** 2026-12-18, the cybernetics chapters only, against the mirror as refreshed that day (`private/` at `0d2b683`), marked *(12-18)*: Ken's full `0470_Cybernetics` (confirmed by Deighton on 2026-12-17), the December `0411_Arcanist`, and the worksheet. The rulings Ken relayed from Deighton that day are in the new **0470_Cybernetics** section below; the sheet's side is `plans/archive/cybernetics.md`.
- **Power cap at creation.** *(Built 2026-11-04, Decisions 264 and 265.)* `0413:46` and `0414:48` say Character Points raise powers "up to your Max Starting Rank" (Vampire 1/2/2/3, Werewolf 1/1/2/2). The sheet now builds exactly that for the ranks, and `0433`'s "a new Power at rank 1" for learning one; Max Power Rank is retired and `0434` prints none. As built, a Street Level Vampire or Werewolf learns one power with CP and raises none.
- **What the Max Character Point Boost caps.** *(Built 2026-11-04, Decision 264.)* `0433:5` says "any one Stat, Skill, or Power", and the sheet now holds a power to it: every rank CP buys on a power is a Boost, at most the Max CP Boost times, under the power's own ceiling, the lower winning. Placements, Innate grants and IP are no Boost. Buying a new power with CP at rank 1 is built.
**Tier:** *Docs*. Nothing here changes the app. The app's own catch-up work went to `crb-v4-sync.md` and then `crb-sync-2026-10-22.md` (both closed, in `archive/`), each pass through the usual tiers.

**How this was checked.** Every chapter was converted and read against `shadows-data.js`. The catalogs were compared by script: all 57 Advantages, 30 Disadvantages, 36 Skills and 125 spells. Costs, max ranks, Universal tags, stat pairs, descriptions, TN/TH and Overflow lines all **match**, apart from the few items listed below. Most of what's left is rules the design team ruled on that the book never got.

**Legend:** ☐ to write · ⚖ the ruling is made, the book just needs it · ❓ needs a call before you can write it (who's named) · ✅ already done in the book (it used to be on STATE §5's list)

---

## 0200_Synergy_System

- ✅ ⚖ **The Core of Synergy › Stats › sidebar "Beyond Human Limits".** It says "the exact mechanics for this are explained later", but nothing later explains them. The curve was ruled on 2026-09-22 (Decision 98): **11–15 = +5, 16–20 = +6, 21–25 = +7, then +1 for every 5 points after that.** Write it into 0400's Bonuses table (below) and point this sidebar there.
- ✅ The TOL formula (Attributes) already reads INT, BOD and COOL. The Exceptions List's **AD-05** can close for 0200 and 040. It still names a `Stats_and_Attributes` file that isn't in the v4 folder.

## 0300_Core_Mechanics

- ☐ ⚖ **Durability (DUR), not Integrity (INT)** (Decision 417). *Armor integrity*, in the list of situational limits.
- ✅ ⚖ **Resources › Luck.** The book never says what Luck you start with. **Everyone starts with 4 LUCK** at every Power Level (Decision 157), and more can be bought at creation for **1 CP a point** (Decision 97). A bought point sits on top of the 4.
- ✅ ❓ **Resources › Credits.** The book never says what Çredits you start with. The sheet rolls **Street 3d4 × 100 · Heroic 4d4 × 100 · Shadows 5d4 × 100 · World Coming Down 5d10 × 100**. Those numbers came from the older REF draft. Confirm they still stand (Ken/D), then put them here or in 0400's table. *(11-01: the book prints these same rolls in `0433` and `0434`.)*
- ☐ ⚖ **A minus is a minus** (Ken, 2026-10-09). Write a negative number with the true minus, `−`, as 0530 already does, not a hyphen. Two places: **Overextension Risk: Essence Checks › Essence Check Outcomes**, the example's *Net Hits = -1* (its `–` there is a separator, and stays), and **Resources › Hit Points & Health Levels**, *Apply -1 modifier to any roll* and the worked example's *(-1 on Skill Checks*. The sheet shows `−` from app 0.39.1.
- ☐ ⚖ **Action Risk: Skill Checks: the difficulty names** (Deighton, 2026-10-10; `reference/rulings-2026-10-10.md`). Use **Easy / Average / Challenging** (10 / 15 / 20), as 2130 does, in 0300 too. *The sheet has this built (P9a, Decision 221).*
- ✅ *(11-15)* **Resources › Credits** now names the jobs board in full: "the Contract Retrieval and Networking Knowledgebase (CRANK)", where it said "Crank & Bank™". Nothing for the sheet to change; noted so the mirror diff isn't a surprise.
- ☐ ⚖ **Resources › Luck: a boosted die never explodes** (Deighton, 2026-11-12; `reference/meeting-2026-11-12.md`). Strike "boost a 9 to a 10 to explode the die": a Boost raises one die by 1, more Luck can go on the same die, a boosted 10 is just a 10 (explosions are natural) and a boosted 1 is no longer a Botch. Add the **Breaker Check** case: a Boost is +10 to the target, up to its maximum (Sanity's 95), an Explode is a re-roll keeping the better, and a Breaker Check has no crits. *The sheet's Luck spends say this from app 0.69.4.*

## 0400_Character_Creation

This chapter carries most of the creation economy, and almost none of it is written down.

- ✅ ⚖ **Rolling Stat Points.** Replace "Roll 3d10 + 30" with Deighton's playtested table (Decision 150). The GM picks one of two methods:
  - **Flat:** Street 45 · Heroic 50 · Shadows 55 · World Coming Down 60.
  - **Rolled:** 5 below the flat number + 1d10, so 40 / 45 / 50 / 55 + 1d10.
  - **The climbing buy:** every stat starts at 1 for free. Each point up to 6 costs 1 Stat Point, and each point from 7 to 10 costs 2, so **a 10 costs 13**. (Deighton confirmed that the base 1 is free.)
- ☐ ⚖ **Bonuses & Penalties table.** Add the rows past 10 from Decision 98 (see 0200). *(2026-10-04: not in the book yet. Ken is putting them at the end of character creation, after the Archetype is chosen, so mortals never see them while buying stats. 0200's sidebar already points to "character creation".)*
- ✅ ⚖ **Step 7, "Allocate any remaining points".** *(11-01: written in `0433_Final_Character_Points`, but it differs from Decisions 157 and 218: see the 11-01 flags at the top.)* The book never says what leftover CP buys. The sheet uses these rules, all of them ruled:
  - Boosting a **stat or skill costs 1 CP per point** (Decision 97).
  - **A power rank costs 5 CP**, for any power, and each is a Boost: no power is raised more than the Max Character Point Boost times (Decisions 157, 264). Max Power Rank is retired (Decision 265).
  - **Max Character Point Boost** (the app's name; the book's old column is "Max Freebie Boost" and v4 prints none): no single stat, skill or point of LUCK can be boosted more than **2 / 3 / 4 / 5** times by Power Level, and the table caps (stat 10, Max Skill Rank) still apply (Decisions 3 and 218).
  - **LUCK** at 1 CP a point counts against that cap: a Street Level character buys at most 2. The 4 everyone starts with is outside it (Decision 218).
- ✅ (suggestion) **One Campaign Power Level table.** *(11-01: it's in `0434_Character_Creation_Recap`, without Max Power Rank.)* The numbers are spread over 0400, 0420 and 0430, and two of those three are now wrong. A single table in 0400 would fix that: Stat Points (flat/rolled), Skill Points, Max Skill Rank, CP, Max Power Rank, Max Character Point Boost and starting Çredits. 0420 and 0430 would point to it.

## 0410–0414: Archetypes, Arcanist, Professional, Vampire, Werewolf

- ✅ *(12-18: the December 0411 says Enchantment opens at Evocation 3 and Alchemy at Enchantment 3, "including at character creation, if you spend Character Points")* ⚖ **0411 Arcanist › Core Mechanic.** "Evocation is … the only one available at character creation" is wrong under Scott's rule (Decision 265): Evocation starts at its scaling rank and CP raises it up to the Max Character Point Boost times; Enchantment and Alchemy open at creation once the Discipline before has 3 ranks (`0480` already asks for 3 ranks of Evocation before Enchantment). At Street Level Evocation 3 costs 10 CP of 5, so Enchantment needs Disadvantages and Alchemy is out of reach. Ken confirms with Scott.
- ☐ ⚖ *(12-18)* **0411 Arcanist › Vulnerabilities › Mortal Flesh and Chrome.** "Cybernetics are out of reach as well" is too strict (Ken, 2026-12-18): an Arcanist can't have an **NCI**, so no powered cyberware, but **mechanical and single-use chrome is fine**. Say that, keeping the reason (hardware wired into the nervous system disrupts the channel).
- ☐ ⚖ *(12-18)* **0412 Professional › Enforcer › Interpreter.** "Your Energy is your TOL plus the NCI bonus" no longer fits: 0470 says capacity is **TOL alone** and the NCI adds no bonus. Reword to "You have a **Class I** NCI installed at no cost" (Ken, 2026-12-18: Class I, upgradable later), and drop the Energy clause. Whether the free NCI still costs Maximum SAN is the sheet plan's CHQ14 (default: yes). *(CH2a: the sheet dropped the Energy sentence, Ken, CHQ53; the Class I wording is still the book's to make.)*

- ✅ ⚖ **Archetypes (opening list).** Two things are missing:
  - **Classification:** Arcanist and Professional are **Mortal**; Werewolf and Vampire are **Supernatural** (Decision 152).
  - **The Custom archetype**, written by the player with the GM. It names its own classification, which can be Mortal, Supernatural, or **Other** in its own words (Decision 153). 0450 and 2530 already mention custom archetypes, but 0410 doesn't.
- ✅ ⚖ **Werewolf › Baseline Traits › Supernatural.** "Unable to Purchase Advantages" should become **"Universal Advantages only"** (Decision 152, Deighton). The sheet already says so.
- ✅ ⚖ **Professional › Mercenary › Focused Skills.** "Handgun" should be **Handguns**.
- ✅ ⚖ **Professional › Slayer** and **› True Warrior › Focused Skills.** "Occult" should be **Occult Lore**.
- ✅ ⚖ **Professional › Jack of All Trades › Master of None.** Say that "up to rank 4" means ranks bought up to 4 cost 3 × rank, and that 4 → 5 is at the standard price (Ken's reading, which the sheet uses). Whether it also raises every skill's starting cap is still F33 for Deighton.
- ✅⚖ **Professional › Growth & Milestones reminder.** "Every session completed grants you ten IP" should read **5 IP per hour of play**, with Minor Milestones at 5, 15, 25 and Major Milestones at 10, 20, 30. This matches 0450 and its own conformance callout.
- ✅ ⚖ **General Milestones › 1 Major Milestone Required › Hardcore Parkour.** Prerequisites should be **1 Major Milestone, Acrobatics 4, Danger Sense 1**. Drop Cat Like Balance and Time Sense (Decision 129, Deighton).
- ✅ **General Milestones › 2 Major Milestones Required › Cyber Psion.** "Cyber Prothetical Advantage" should be **Cyber-Prophetical**. *(New typo.)*
- ✅ **End of the Arcanist section.** "Sythnosapien (Under Construction)": *now just delete it (see Cyborg removal below).* It also has no heading of its own, so it sits inside the Arcanist's Growth & Milestones. *(New since the 09-24 mirror: the Cyborg narrative was cut and replaced with this line.)*
- ❓ **Arcanist › Growth & Milestones** is empty (F32, Ken): bring in REF's Arcanist Majors, or wait for the Origins rewrite.
- ☐ ⚖ **General Milestones placement** (F9) (Deighton, 2026-10-10; `reference/rulings-2026-10-10.md`). They're **the Professional's only**, so where they sit is right; drop anything that says other archetypes can take them. Every archetype will get its own Major Milestones (Ken); the sheet follows (W103).
- ☐ **0414 Werewolf › slips** *(11-01: "ar", both "refule"s, "nd", "odl" and the empty heading are fixed; left: "carries", "fales", "make". 11-15: still all three, `0414:7`, `:158`, `:162`)* (found by `crb-v4-sync` P3, 2026-10-08; the sheet's data has the right words): "Not all Werewolves **carries**" (Werewolves in NYTE City's lead-in) → *carry*; "Trueborn **ar** the oldest" → *are*; "how you **refule**" (Origin intro) → *refuel*; "If your shifting check **fales**" → *fails*; "Most of what **make** a Werewolf dangerous" → *makes*; "the moon **nd** the bloodline … the **odl** duty" (Trueborn Powers) → *and*, *old*. A stray empty `##` heading sits above Playing a Werewolf.
- ✅ *(11-01)* **0414 Werewolf › Baseline Traits › Supernatural** prints two empty bullets under SFR/RoU and three more after the list closes. Fill or delete them.
- ✅ *(11-15)* **0414 Werewolf › Wildblood** has an empty four-column table and four empty `#####` headings before its Features. Delete them, or they were meant to hold something (the spirits?).
- ✅ *(11-01)* **0414 Werewolf › the heading still says "(Under Construction)".** The chapter is complete enough that the sheet carries all of it (Decisions 195–197). Drop the tag when you agree.
- ❓ **0414 Werewolf › Forge Fang's shift.** "Shift into Werewolf form by spending 1 HL." The sheet spends one Health Level *as the werewolf form counts them* (BOD +4 can make each Level bigger), so the track shows exactly one Level gone while shifted (Decision 195). Say which form's HL it is, if it matters to you.
- ☐ **0413 Vampire › slips** *(11-01: "desparate" and the empty headings are fixed; left: "patients", "your to decide", "to to", Odin's Aegis's full stop unchecked. 11-15: "patients" is fixed; left: "your to decide" `0413:27`, "to to" `0413:439`, Odin's Aegis's full stop)* (found by `crb-v4-sync` P4, 2026-10-08; the sheet's data has the right words): "Centuries of **patients**" (Vampires in NYTE City) → *patience*; "How you feed is **your** to decide" → *yours*; "prey on the **desparate**" → *desperate*; "drops **to to** their RoU" (Blood Frenzy) → *to*; Odin's Aegis's effect has no full stop. Two empty headings (a `##` above "In NYTE City they hide in plain sight", a `####` under Consecration), an empty `###` with an empty table under the Core Mechanic, and an empty row in the Growth & Milestones table.
- ☐ **0413 Vampire › AP 2 and AP 3** (Rend and Tear, Monstrous Maw; L5b, LQ46). The book's AP has no number (0460: it "bypasses the target's RES entirely"). The sheet prints "AP 2" and "AP 3" as written and computes nothing. Say what the number does, or drop it.
- ☐ **0413 Vampire › Blood Frenzy** says "(T7, S1)" where Hunger says "TN 7, TH 1" for the same check. One form.
- ☐ ⚖ **0413 Vampire › Day Rest** (Deighton, 2026-10-10; `reference/rulings-2026-10-10.md`). "+2 to that day's Thirst" means a day without rest costs **half your RoU plus 2 SFR**, and it **doesn't rise** day to day. Say it that way, without "cumulative". The sheet follows (W105).
- ☐ ⚖ **0413 Vampire › Built to Last** (F41) (Deighton, 2026-10-10; `reference/rulings-2026-10-10.md`). An Upyr **holds both** Iron Hide and Icebound Resilience; they just don't stack. "Choose a long shell or a short surge" reads as a creation pick, which it isn't: say both are held and only one runs at a time. The sheet follows (W105).
- ✅ *(11-15: the ruling moved to the book, not the other way: Decisions 264 and 265 build `0413:46` as printed, Bloodline powers at Rank 1 and CP up to Max Starting Rank. One small gap left for Ken: the text still doesn't say the Innate powers are rank 1)* ⚖ **0413 Vampire › Innate Powers and the Core Mechanic** *(11-01: rewritten, but Character Points now stop at Max Starting Rank, not Max Power Rank, and Innate powers aren't said to be rank 1: see the flags at the top)* (F39, Ken's ruling 2026-10-10, from the first playtest). "Every Vampire can learn these" should say every Innate power is **granted at rank 1**, and "Spend your Base Powers on Innate and Bloodline powers" should say **Bloodline powers**: one rank each, none above Max Starting Rank. No Base Power takes a power above Max Starting Rank; Character Points raise any held power at 5 a rank, up to Max Power Rank. The sheet follows (Decision 215).
- ✅ *(11-15: as 0413; `0414:48` gives the Innate powers, the Origin's Starter Power, and Origin powers at Rank 1 up to Max Starting Rank. Small gap: it doesn't say the Innate powers are rank 1 or that the starter power has no rank)* ⚖ **0414 Werewolf › Powers** *(11-01: rewritten, with the same Max Starting Rank question as 0413)* (F38, the same ruling). "Doesn't choose its powers; it carries the whole kit" should say the Innate powers are granted at rank 1, the Origin's **starter power** is held (it has no rank), and **Base Powers buy ranks in the Origin's other powers**, none above Max Starting Rank. Character Points raise any held ranked power, up to Max Power Rank. The sheet follows (Decision 215).
- ✅ *(11-01)* **0413 Vampire › the heading still says "(under construction)".** The sheet carries all of it but the Majors (Decisions 200–202). Drop the tag when you agree.

*From the powers-that-run plan (closed 2026-11-07, `archive/powers-that-run.md` §6):*

- ☐ **0412 › Battle Hardened and Elemental Blood** (W132's last two; held out of H2, HQ11). Battle Hardened is immune to "Dazed, Knocked Down, Agony, or Sickened" (`0412:224`), and the sheet has no Dazed or Sickened Condition (Agony and Knocked Down are near Agonized and Prone, not those words). Elemental Blood halves "Fire, Cold, or Lightning", and the sheet's damage types have no fire or cold (Burning and Electric are Energy, Decision 219; spells deal Elemental). Once the book names the Conditions and elements, a small order builds both.
- ❓ **0413 Vampire › the per-power RoU limit.** `0414:180` prints "no single power can cost more than your RoU" for Werewolves; `0413` prints nothing like it, so the sheet warns only the Werewolf (`powerCostCap`). If the book means both, it's one data key on the Vampire. Likely meant for both (the rebalancing sheet gives the two one cost logic), but that's the book's to say.
- ❓ **0413 Vampire › does a power need any state to run?** `0414` ties a Werewolf's to Werewolf Form; `0413` ties nothing. The sheet assumes no (HQ4).
- Quick Clot's last tick and Regeneration's end are open flags for Deighton (H3's HQ22, HQ23; `SCHEMA.md` §5), not CRB edits.

## 0420–0423: Skills

- ✅ ⚖ **Skills › Campaign Power Level table.** *(11-01: done, World Coming Down included.)* *(10-07: Skill Points and Shadows are in; **World Coming Down still prints Max Skill Rank 6**, where Decision 150 has 7; Ken confirmed 7, VQ6.)* This whole table moved in Decision 150:

  | Power Level | Skill Points (book now → should be) | Max Skill Rank (book now → should be) |
  |---|---|---|
  | Street | 40 + 3d10 → **40 + INT + REF** | 4 → **4** |
  | Heroic | 45 + 3d10 → **45 + INT + REF** | 5 → **5** |
  | Shadows | 50 + 3d10 → **50 + INT + REF** | 5 → **6** |
  | World Coming Down | 55 + 3d10 → **55 + INT + REF** | 6 → **7** |

  Skill Points are not rolled. A CP Boost to INT or REF raises them too (Ken).
- ✅ *(11-01, spot-checked)* *(10-07)* **0422_Utility_Skills** carries all sixteen General skills after the nine Utility ones, so they print twice (again in `0423_General_Skills`). Probably the source `.docx` kept them when the chapter was split.

## 0430_Advantages

- ✅ ⚖ **Advantages & Disadvantages › Campaign Power Level table.** CP should be **5 / 10 / 15 / 20**. The book says 10 / 15 / 20 / 25 (Decision 150).
- ✅ ⚖ **Intro: define "Universal".** Fifteen entries carry the tag, but the book never says what it means. Universal Advantages are open to every classification; the rest are Mortal-only, so **Werewolves and Vampires buy only the 15 Universal ones** (Decision 152). 2530 › Creating a Custom Advantage already has a sentence you can borrow ("Universal means it lands on every character sheet…").
- ✅ ⚖ **Long-Lived.** Say that ranks **stack**, so rank 3 gives 2 Minor + 1 Major Milestone, and that it's creation-only. The table as printed reads like each rank replaces the last (Decision 97, F17).
- ✅ ⚖ **Ghost TAG(s).** Add a line saying that the street calls this a Black TAG. *(Or put it in Gear's TAG section, below. One place is enough.)*
- ✅ The "Ambidextrousa" typo is fixed.
- ☐ ⚖ **Thick Skin.** "Natural Armor is unaffected by Armor Piercing effects" should add **unless the attack is a spell**: armor-piercing magic gets past Natural Armor (Ken's follow-up to Deighton's Q3, Decision 219). The sheet already does it.
- ☐ ⚖ **"Aimed shots" are the Called Shot stunt** (Deighton, 2026-10-16; `reference/rulings-2026-10-16.md`). 0430 still says "aimed shots"; 0530 › Stunts defines the **Called Shot**. Rewrite four entries to it:
  - **Ambidextrous:** you can make the Called Shot stunt with either hand.
  - **Bullseye:** a Called Shot gains +4 damage, +2 more per rank after the first.
  - **Quick Draw:** draw and use a weapon as a free action, and make a Called Shot as an Action instead of a Stunt. *(Deighton's line dropped the free-action draw; Ken kept it, 2026-10-16.)*
  - **Stunt Rider:** Called Shots from a moving vehicle with no penalties. The Bullseye sentence can go: Bullseye now applies to any Called Shot.
- ☐ ⚖ **Night Vision** uses the light levels (0530: Bright, Dim −1, Dark −3, Blind −5): no penalty on visual Awareness checks **or attacks** when visibility is Dim or Dark (Deighton, 2026-10-16).
- ☐ ⚖ **Archery Master** includes crossbows (the book says it doesn't). **Gun Master** includes beam weapons, and **Melee Master** includes Martial Arts and thrown weapons (Ken, 2026-10-16, thrown from the group). All three say "per round".
- ☐ ⚖ **Riposte:** once per round, after any successful parry (melee **or** Martial Arts); no longer a stunt ("I don't think defensive Stunts will work", Deighton, 2026-10-16).
- ☐ ⚖ **Scrapper:** damage from **Melee and Martial Arts** attacks is halved, rounded down, **but not less than 1** (replaces "hand-to-hand and blunt melee", Deighton, 2026-10-16).
- ☐ ⚖ **Backfooted:** defending against a **Combat Maneuver** (0530's four), not "a stunt maneuver (trip, throw, grapple, disarm)" (Deighton, 2026-10-16).
- ✅ *(11-01)* ⚖ **Magic Bane** "Magical effects"; **Spirit Guide** "once per rank per session" (wording, Deighton, 2026-10-16).
- ❓ **Deighton's notes for a design talk** (`reference/rulings-2026-10-16.md`, W130): Favored Skill (take the higher result), Nine Lives, Snatch (deflect), True Faith (12 rounds), Unshakeable (Surprise only grants +1), Medium (needs a mechanical benefit), Favors (a named person), Ghost TAG ("corporate AI"), Dream Walker (range), ~~Reputation (CRANK)~~ *(11-01: Reputation now runs on CRANK rep, max rank 3, starting rep 5 / 12 / 20)*.
- ℹ️ *(11-15, new in the book)* **Reputation** now ends "Can't be taken with Burned." A new exclusion between an Advantage and a Disadvantage. Check whether `0431` Burned says the same from its side, and whether the sheet blocks the pair.
- *(11-15)* All the 2026-10-16 items above (Called Shot ×4, Night Vision, the three Masters, Riposte, Scrapper, Backfooted, Thick Skin) are **still open**: `0432` prints the same text as on 11-01.

## 0440_Disadvantages

- ✅ **Faultlessly Honest.** The heading reads "Faultlessly Honest**1**", with a stray "1". *(New since the 09-24 mirror.)*
- ☐ **Minor Insanity** now reads "spend IP **during between sessions**" (`0431:281`). Drop "during". *(New typo, 11-01. Still there 11-15.)*
- ☐ ⚖ **Dwarf and Giant exclude each other** (Deighton, 2026-10-16). Say so on both.
- ❓ **Deighton's notes for a design talk** (W130): Age (MOB out of the caps; Werewolves and Vampires), Fanatic (MAG Skill Checks −1?), Gullible (a contested Deception at −2?), Hemophiliac (the Bleeding condition), Poverty (paid off at each Milestone, a named creditor), Addiction (as a whole).
- ✅ *(11-01: `0433` covers it)* ⚖ **End of the section: buying LUCK with CP.** Add a line on buying extra LUCK at **1 CP a point**, at creation, up to the Max Character Point Boost (Decisions 97, 218). 0300 › Luck states the price, but this is where players spend leftover CP (Ken, 2026-10-04).
- ✅ **Minor Insanity.** "You may spend IP during play to buy out this Disadvantage" should say **between sessions**, matching 0450 and its own callout.

## 0450_Advancement

0450 is ahead of the sheet in most places, and the sheet will follow it. Three things to decide while you're in there:

- ✅ *(11-01)* ⚖ **Minor Milestones: repeats** (Deighton, 2026-10-10; `reference/rulings-2026-10-10.md`). **Any option can be taken again, at any time**, as 0450 says. Keep it. The sheet follows (W103).
- ☐ ⚖ *(11-01: the Open Questions list is gone; whether each answer made it into the text isn't re-read)* **Your own editorial callouts** (Deighton, 2026-10-10; `reference/rulings-2026-10-10.md`). Resolve them in the text and delete the Open Questions list: **Talented** raises **any** Advantage you hold, and a new one must be 5 points or less. **Advantage ranks** cost the **same flat price** each (creation cost × 10), and a Disadvantage's buy-off follows. **Milestones and IPE:** Honed and Skilled **can't** push a score past 10. **MD threshold:** one MD is 10 points of Massive damage (10 Integrity, or 1 Health Level to whoever is inside), and the extra Health Level when armor drops to 0 stays (Ken). **Minor Milestone values:** use the **rebalanced** ones (Skilled two Skills a rank each, Improved 3d10+30, Redeemed 5 points or less).
- ❓ **Supernatural ceilings** (Deighton, 2026-10-10; `reference/rulings-2026-10-10.md`), half answered. "There is no ceiling to this. If you need a soft cap as a point of reference it can stop at 50." Ken is confirming that it means no actual limit, and whether Skills and Powers share the headroom. Then 0413 and 0414 can each say it.

## 0460_Gear

- ☐ ⚖ **Durability (DUR), not Integrity (INT)** (Decision 417). The Massive tag, the INTEGRITY (INT) entry, Repairing Armor, Compromised, Quality, the three armor tables' INT column, head and hand armor, Self-Healing, Tri-Weave and the Field Repair Kit (twice). **Leave Cerebryx-5's INT: it's Intelligence.** Also the vehicle, powered armor and mech sections and their tables, and the **Integrity Check**, which becomes the Durability Check (PQ25). *Structural Integrity Reinforcement* keeps its name.
- ☐ ⚖ **Weapon tags › Blast.** It says everyone caught Scrambles on a **REF** Essence Check; `0530` says **MOB** (*Scramble*, the grenade steps and the summary table). Ken ruled MOB on 2026-12-25 (SM5), and the sheet's Blast tag says MOB. Change the one word.
- ☐ ⚖ **Armor › Upgrades › Resistance** (Decision 219; PQ1). Say that Resistance **halves the damage first, rounding down**, then PROT and RES, and which damage types each covers (Thermal: Burning; Electric: Electric; Freezing: none yet, F42).
- ☐ ⚖ **Armor › Upgrades › Warding.** Replace the single Warding ("extends RES to magical damage") with **Warding — Elemental, Warding — Spirit, Warding — Aether and Self-mending**, each taking a mod slot, as 0480 Magic's Services already price them (Decision 143).
- ☐ ⚖ **Equipment › Field & Recovery › Nanomed Kit.** "Clears Bleeding, Poisoned, and Agonized" should add **Paralyzed**, to match 0540 (Decision 105, CQ12).
- ☐ ⚖ **Introduction › The TAG (Black TAG paragraph).** Say a Black TAG *is* the Ghost TAG(s) Advantage (Decision 146), unless you put it in 0430 instead.
- ☐ ⚖ **Weapons › Grenades table** (built in the app, Decision 219; the book still to say it) (Deighton, 2026-10-10; `reference/rulings-2026-10-10.md`). **Grenades and explosives deal Massive damage.** Say so in the table (or its lead-in), and the 2x+ Injured stands.
- ☐ **Weapons › the weapon tables' Range column** (L2, Decision 247). The tables say Low, Medium, Long or Extreme, and 0530's Range bands are Close, Short, Medium, Long and Extreme, so "Low" isn't a band. A weapon the player writes in picks one of 0530's bands; the catalog keeps the tables' word until the book moves. Ken's call whether the tables move to the bands (the data doesn't until the book does).
- ✅ **Siege** now reads "This weapon deals Massive damage", and the Massive category covers people (CQ4).
- ✅ **The Conditions table is gone**, leaving a pointer to Conditions & Recovery (CQ8).
- ✅ **Suppression** and **Blast** now have rules. That answers F28 and F29 from the book's side; the sheet needs to catch up (see the end of this list).
- ☐ ⚖ **Gear's open questions** (Deighton, 2026-10-10; *the sheet has F26, F30 and F31 built, P9a, Decision 221*; `reference/rulings-2026-10-10.md`). **Anti-Materiel** (F30): nothing extra against people; it means vehicle armor doesn't stop the round. **Reach** (F31): the column is how far the weapon reaches, in **meters**; the tag marks an unusual reach (the mono-whip) and adds nothing. **Shotguns** (F26): a shotgun takes neither the Scope (it doesn't use one) nor Angel Rounds (they need a box magazine with a power cell). **Electric and Burning** (F23) are **Energy**, so Ablative Plating covers them, and the **Resistance** upgrade halves the damage **before** PROT and RES. **Powered Armor** is a vehicle with its own Integrity. **A partly spent magazine** (F34) is **kept with its count**; 0530's Reload could say so. **The sheet is ahead of the book on one number: the Razorwhip's Reach is 2m** (Deighton's "5 or 6 feet" for the mono-whip, rounded to the sheet's meters), where `0460`'s table prints 1m. Ken updates the CRB; the mirror follows. The sheet is also ahead of the book on two weapon tags (Decision 288): GM mode's Reference, under Weapon tags, says *Anti-Materiel* and *Reach* as ruled, and each carries a `rulingSource` in `weaponTagGlossary`. When 0460's tag list says so, take both off.
- ☐ **Weapons › Grenades: the EG-3 has two names** *(new 11-15)*. The description (`0460:427`) and EMP and Vehicles (`0460:1337`) call it **"Killswitch"**; the grenade table (`0460:416`) still calls it **EG-3 "Blackout"**. "Blackout" is now also what the VS-3 Curtain's cloud does ("turns the space inside it to Blackout", Notes: "Smoke, Blackout, 3 rounds"), which reads as a Condition, and `0540` has no Blackout Condition. Pick the grenade's name for the table, and say whether Blackout is a Condition (it goes in `0540`) or plain description. The Warden-C's tear gas now points at three VS-3 "Curtain"s, not EG-3s. The sheet calls the grenade "Blackout" (`shadows-data.js`, with F48's flag).
- ℹ️ *(11-15)* Other grenade changes since 11-01: SG-2 "Shockwave" adds **Blinded** to its Notes and is now described as a flashbang. ~~FG-1 "Thunderclap" (1x Injured, 2x+ Maimed; it was +5 dmg / Injured)~~ *(confirmed final by Ken 2026-11-16; the sheet follows in app 0.71.1)*. Still unsettled from 11-01: the `X1/ X2+` header against the book's "1x", and the **Sword** and **Tonfa** rows' blank fields. The sheet's grenade test reads this table.
- ☐ ⚖ **"EM pulse", not "EMP"** (2026-11-12 meeting). *(2027-01-01, Ken: most of this is done in the CRB, but not synced yet. Check it at the next sync; the app follows as W220.)* *(11-15: none of these changed; the new "Killswitch" text still says "electromagnetic pulse grenade" and "EMP damage".)* EMP means Empathy; an electromagnetic effect is an EM pulse (EM beam, and so on). Where the sheet quotes the book it still says EMP: **0412** Enforcer's Hardened ("resist EMP"), **0414** Forge Fang's Drone Pack ("EMP Vulnerable") and its weakness named **EMP**, and **0460**'s EMP tag, EMP Shielding, the EMP Tip and the Blackout grenade.

## 0470_Cybernetics

*(12-18) Ken's full draft replaced the outline. The rulings below are Deighton's, relayed by Ken on 2026-12-18 from their talk the night before, unless marked Ken's. The sheet builds them (`plans/archive/cybernetics.md` §2).*

- ✅ *(12-18)* **Re-scoped.** No Cyborg in it any more: anyone can carry chrome, and the NCI is what runs powered parts. The old "Cyborg's equivalent of a Bound caster" line is gone.
- ✅ *(12-18)* **Removal › Maximum SAN.** Removal now restores the ceiling, matching `0550` (the 12-03 item under 0550 below).
- ☐ ⚖ **Overdraw › when the bill comes due.** Say what's billed: at the end of the round, a sustained system is billed if it was **on when you took an action** that round; a per-use system (the Nimbus Laz Cannon) is billed each time it's used. A system left on from last round can be switched off **before you act** and costs nothing that round. Today "Power Down … before the bill comes due" reads as if you can fire, power down and pay nothing.
- ☐ ⚖ **Exhaustion and Auxiliary Power › "prior turn".** Should read **prior round**, as everything else does. Worth a sentence that the TH keeps building round over round on Aux until a check fails.
- ☐ ⚖ **Auxiliary Power › what it is.** Say plainly that once TOL hits 0 and the BOD check fails, **Aux becomes your capacity** in TOL's place.
- ❓ **Auxiliary Power › when it steps back.** "Until you rest long enough to recover TOL equal to your Aux base" reads two ways: rest hours equal to Aux, or until current TOL is back up to the Aux value. The sheet plays the second (`plans/archive/cybernetics.md`, CHQ27). Ken confirms.
- ☐ ⚖ **Tolerance › below zero.** Current TOL can go **below zero** from Overdraw, as a caster's can past a Rupture. Say so, so the BOD check's TH reads straight off it.
- ☐ ⚖ **Integration › NCIs.** "Replacements (Frames) and NCIs: 2 sessions" of double Energy doesn't fit a part with no Energy. Ken's ruling: an integrating **NCI works at half strength**, its EMS, Aux, Firewall and NSB each halved, rounded up, for its 2 sessions. ❓ Deighton to confirm the wording; the sheet builds it.
- ☐ ⚖ **Stats from chrome** (Ken). A part's stat bonus **can go past the human limit of 10**, on the Beyond Human Limits curve, but Required Stats and Focus caps read the **base** stat, so removing the part never leaves a character below a requirement they met. Say both, probably under How Cyberware Works.
- ☐ ⚖ *(12-21)* **Tolerance › chrome raises it** (Deighton, via Ken). A stat raised by cyberware grants its synergy bonus, so a BOD part raises TOL. Say it where TOL's formula is given, and that **no cap** applies to gear that raises a stat. WILL, built from the same bonuses, rises too (Ken; the sheet plan's CHQ116), so an Arcanist's Spell Power does as well: tell Deighton.
- ☐ ⚖ *(12-21)* **Mod Slots go** (Ken). A Frame takes as many Mods and Features as fit it; Sanity and price are the limit. Cut or reword: Lexicon › Frame, Mod and Mod Slot; Body Locations › limbs ("the deepest Mod Slots"); The Body Shop › the Mod Slots column's line, and the counts on both **Frames** lines; the chems note ("zero Mod Slots"). Weapon and armor mod slots (`0530`) stay.
- ☐ ⚖ *(12-21)* **One of each part to a place** (Ken). The same part can't go in twice in the head, the torso, one arm (with its hand), one leg (with its foot) or Full System. One in each hand is fine. FlexSteel Skin keeps its limit of 3. Say it under Body Locations, and tell Deighton.
- ☐ ⚖ **Removal › the example.** "A 5-point implant" can't exist: implants and upgrades cost a flat 1–3. Make it a replacement that rolled 5 on its 1d6, or a 3-point implant (Ken: either).
- ☐ **The NCI table** may still change (the pull log says its numbers are open). The sheet builds it as data, so a change is a game-data edit.
- ☐ **Cybernetics_Worksheet_v2 › NCI List** is the older model (Efficiency Bonus, Load Capacity, EMP Resistance, other prices) and is now visible. Retire it or bring it into line with 0470's table, so the two don't disagree.
- ℹ️ **Rejection and Maintenance** are marked TRY THIS OUT. The sheet builds them for the playtest and labels them as playtest rules.

## 0480_Magic

- ☐ ⚖ **Concentration** (Deighton, 2026-10-10; `reference/rulings-2026-10-10.md`). Replace "sets aside dice equal to its Threshold" with: a Concentration spell is held **only once it succeeds**, then sets aside **one die** for as long as it's held, from every Essence roll (casting, Charging, defending, resisting). An Arcanist can hold **as many spells as their Evocation rank**. Anything that would break concentration (taking damage, a Shock, going down) calls for a **WILL Essence check** to keep it, its **TN and TH still to set**; the GM decides when someone is unconscious. The Spellcraft line "those dice are unavailable" changes to match. The sheet follows (W87).
- ☐ ⚖ **A 10 adds no +1x** (Ken, 2027-01-01, print plan PQ32). A 10 is a Hit and another roll, and Overflow is only the net Hits above the TH. Three places say a 10 also adds +1x: the glossary's **Overflow** ("or an explosion occurs"), **Overflow** ("Each explosion … generates an additional +1x"), and Example 1, whose total becomes 1x. The sheet changes in PS5.
- ☐ ⚖ **Aberrations › Elemental Blood** (Ken, 2027-01-01, print plan PQ33). The element comes from the Elements domain, on a d10: Fire, Lightning, Water, Air or Earth, two numbers each. Water covers cold. It replaces "Roll 1d3: Fire, Cold, Lightning". The sheet changes in PS5.
- ☐ ⚖ **Wherever "½ SP" is first explained.** Say that **halves round up** (Ken, Decision 147). Mostly it's the spells that use ½ SP, but the rule belongs here once.
- ☐ ⚖ **Spellcraft › Mastery.** "A Mastered spell costs 30 IP × TH" should say **by default**, modified by Origin: Book 25, Blood 35 (0411). This comes from 0450's conformance callout.
- ✅ *(11-15)* **Enchantment/Alchemy, the Artifact line** ("built from a Known spell uses that spell's TN"). The Book of Known Spells prints **TN 8** on four inscribed Cantrips (Everlight, Hearthstone, Sure Grip, Watchward), where a Cantrip is TN 7. One of them moves (Scott). The sheet follows the appendix's TN 8. **Answered in the book: all four now print TN 7** (`Appendix_Book_of_Known_Spells.md:2296`, `:2338`, `:2402`, `:2422`). **This is a rules change for the sheet:** `shadows-data.js` has `tn: 8` on all four spells (and on their charms, Artifacts and wards through the spell), so the data moves to 7 and the spells test against the appendix will fail until it does. *(Built 2026-11-16, app 0.71.1, game data 0.57: no new Decision, it answers Decision 136's Revisit-if.)* Confirm with Scott that it's his call.

## Appendix_Book_of_Known_Spells

- ☐ ⚖ **Durability (DUR), not Integrity (INT)** (Decision 417). Mend, Earthen Shield, Decay Burst, Frost Wall, Ironhide and Unmake: effects and Overflow. Then delete the word-swap line in `R14` (`tests/rules.test.mjs`).
- ✅ **Counterspell and Silence are back** (Counterspell under Advanced › Soul).
- ✅ *(11-15)* The four inscribed Cantrips' TN 8 → **TN 7** (see 0480 above).
- ☐ **Those four TN lines, retyped** (found moving the pointer, 2026-11-16). The 7 came through Word as its own italic run, so the mirror reads `*Insight · TN* *7* *· TH 3 …*` (`:2300`, `:2342`, `:2406`, `:2426`). Cosmetic now: the sheet's spells test joins the runs, and the data moved to TN 7 (app 0.71.1, game data 0.57). Retype each line as one italic run when you're next in the appendix.
- ☐ **Consecration (inscribed)** still says "cyborgs" (`:2452`); see the Cyborg list below.
- ℹ️ Mastering an inscribed spell prices off the form's TH, so Warding — Aether (TH 9) costs **270 IP** to Master. That isn't a mistake, but Scott may want to see the number.

## 0000_Index

- ☐ ⚖ **Durability (DUR), not Integrity (INT)** (Decision 417). The one mention in the Combat Encounters summary.

## 0520_Environmental_Encounters

- ☐ ⚖ **Durability (DUR), not Integrity (INT)** (Decision 417). Doors, locks, cameras and the rest have an *Integrity rating*, and the table of classes under it has an INT column (PQ25).

## 0530_Combat_Encounters

- ☐ ⚖ **Durability (DUR), not Integrity (INT)** (Decision 417). Massive damage, *Wear and Integrity*, and the Quick Reference. Then delete the word-swap line in the book-panel test (`tests/rules.test.mjs`).
- ☐ ⚖ **Movement › Jump** (Deighton, 2026-10-10; `reference/rulings-2026-10-10.md`). The book promises a jump distance (MOB's description) and never gives one: **Jump = Sprint ÷ 4, rounded down**; with Fleet of Foot, Sprint doubles first. The sheet follows (W98).
- ☐ ⚖ *(11-15: half there. `0530:120` now says order runs "as individuals or as sides, in waves", but the bullets under it are still the individual roll in descending order, ties re-rolled)* **Order of Engagement › as sides, in waves** (Deighton, 2026-10-10; `reference/rulings-2026-10-10.md`). Write it as he runs it: the player closest to the danger rolls Combat Sense, the enemy rolls theirs, and the higher side acts first, its players in whatever order they work out; then it flips. The best roll leads each wave; whether the order is rolled again depends on the fight (Ken). GM mode follows (GQ30, Decision 210).
- ☐ ⚖ **Making an Attack › Rate of Fire › Single** ("Stunt – Called Shot … apply the Injured or Maimed condition") and **Stunts › Called Shot › Limb** ("normal damage, plus Injured"). Both should say that a Called Shot inflicts Injured or Maimed **only when the weapon deals Massive damage**, a sniper rifle for example (CQ5). Also **Tens and Ones** ("the same grenade might … escalate to Injured") ties to the grenade question above.
- 🚩 *(11-15, the 0530 text the sheet hasn't seen; source saved 2026-10-30, not mirrored until 11-15)* **Massive Damage was rewritten the other way from the ruling below, and adds a rule.** It now says each point of MD strips 10 Integrity **and removes 1 Health Level**, that **Health Levels removed this way lower the character's maximum** ("8 of 8 who loses 2 is now at 6 of 6"), regained through Improvement Points, and that a hit removing 1–2 HL inflicts Injured, 3 or more Maimed. The ruling below keeps 1 HL per 10 points and drops the Injured/Maimed bands. The permanent maximum loss is new to the catch-up. Ken and Deighton decide which stands before the sheet moves.
- ℹ️ *(11-15, also new to the sheet in 0530)* **Parry** now covers Melee **and Martial Arts** (a handheld weapon, either skill). A new **X Factor** heading names the explosion count (X1, X2, X3…), says a weapon that cares says so on its entry, and that a spell's Overflow uses the same X notation; this is where `0460`'s `X1/ X2+` header comes from, so the "1x" naming question is now the book's choice of X1.
- ☐ ⚖ **Damage and Armor › Massive Damage** (Deighton, 2026-10-10; `reference/rulings-2026-10-10.md`). **1 Health Level per 10 points stays**; MD is shorthand for it (one MD = 10 Integrity, or 1 Health Level to whoever is inside), and the extra Health Level when armor drops to 0 stays. Drop the move to MD 1–2 = Injured, MD 3–4 = Maimed.
- ☐ ⚖ *(11-15: mostly written. `0530:397–405` says natural weapons "attack in pairs", two attacks per Attack Action, any mix, and that a handheld weapon isn't natural. Missing: "stop at two" / two *different* natural weapons, either can be a Combat Maneuver, never in a round with a carried weapon, and **the Melee Master line**. Also note the book says "per Attack Action", the ruling says "a round")* **Making an Attack › natural attacks** (Deighton, the 2026-10-23 meeting; `reference/meeting-2026-10-23.md`). After "You get one Standard Action per turn", say that **natural attacks** (claws, teeth, fists; blades or studs on the fists still count, a carried weapon doesn't) give **two attacks a round** by default, in any mix (claw-claw, claw-bite), and stop at two. Not an Advantage. Its details are answered (2026-11-12 and 2026-11-15, `reference/meeting-2026-11-12.md`): two *different* natural weapons, so no legs; either can be a Combat Maneuver; never in a round you attack with a carried weapon; and **Melee Master adds one attack a rank** to the count ("1 additional attack per round when making melee attacks, Martial Arts … included"). Say the default **and** the mastery line.
- ☐ **Surprise and Ambush › Unshakeable** (found building S10f). `0430` Unshakeable says "Surprise grants no Synergy Bonus against you", but `0530`'s Surprise gives the attackers +1 to their first Attack roll and names no Synergy Bonus. One of them is stale. The data's Unshakeable text is not touched.
- ✅ **CQ11 looks resolved.** Enemy armor is "static and doesn't roll", and the worked example's vest now "absorbs 2". Worth one glance, then strike it.
- ☐ ⚖ **Spending SFR is a free action** (Deighton, 2026-11-12; `reference/meeting-2026-11-12.md`). Spending SFR to engage a utility or support power is a free action, up to Rate of Use; an attack made with a power is the Standard Action. Three places say otherwise: **Use a Power** ("Using a Power is a Standard Action, unless otherwise specified"), **Standard Action › Activate a Power**, and the **Quick Reference**, which lists *Activate a Power — SFR, up to your Rate of Use* under Standard Action. The sheet is ahead of the book (Decision 288): from app 0.69.4 GM mode's Reference lists *Activate a Power* (SFR on a utility or support power) under Free Action and *Attack with a Power* under Standard Action. The sheet's item says *on your turn*, the narrower reading, until Deighton says whether a free SFR spend can come on another character's turn (the book's Free Actions come "on anybody's turn" and "produce no mechanical advantage"; Rate of Use is per turn in 0300 and per round in 0414). When the book says so, take off both items' `rulingSource`.

## 0540_Conditions_and_Recovery

- ☐ **Shock: Pain from the hit itself doesn't count** (SMQ4, Ken 2026-12-24). "Pain is applied after effects have landed, not during." `0540` takes a die off Essence Checks for each Pain Level and exempts only the check at zero, so a reader can't tell whether the Pain a hit has just caused cuts that hit's own Shock Check. Say it doesn't, and that Pain you already had does.
- ☐ ⚖ **Nine Lives** (ENQ50, Ken 2026-12-22). `0540` gives a free pass on the check at zero, nine times; `0432` gives up to nine extra rolls. Say one. *The sheet plays `0540`'s free pass (Decision 370), and since the launch its rule line says so (Decision 375); its description is cut to the flavor line, so `0432`'s rolls no longer show.*
- ☐ ⚖ **Dying › ongoing damage** (F24) (Deighton, 2026-10-10; `reference/rulings-2026-10-10.md`). When Bleeding or Burning ticks on a Dying character, they make **the WILL check as usual, plus** take a Death Mark per ticking source. Say both. *The sheet has this built (Decision 220); the book still needs to say it.*
- ☐ ⚖ **Healing past zero** (F36) (Deighton, 2026-10-10; `reference/rulings-2026-10-10.md`). **Healing counts from 0 HP**; damage taken past zero only shows how bad things are while Dying. A GM can keep it for grittier play, as an optional rule. *The sheet has this built (Decision 220, an Admin option); the book still needs to say it.*
- ☐ ⚖ **Conditions table.** Add a **Dying** row (CQ9). Effect: Helpless; WILL Essence TN 8 TH 2 at every Reset; a failure or any damage is a Death Mark; three Death Marks and you die. Recovery: Medical (Difficulty 20) or a Nanomed Kit.
- ☐ ⚖ **Conditions table, Injured** (and 0550, below). 0540 says "Focused Healing or 1 week downtime", but 0550 says Injured "must be resolved through Focused Healing". Make them agree (CQ13). The sheet allows both.
- ☐ ⚖ **How Conditions Work.** Add two ruled lines (Decision 98, F20, F21, CQ2):
  - A Condition's "−1 to all rolls" comes off **Skill Checks only**, not Essence dice or Breaker %.
  - **Different Conditions stack with each other**, and all the penalties on one roll stop at **−8**. 0530's Quick Reference has the −8 cap for modifiers but doesn't say it includes Conditions.
- ☐ ⚖ **Going Down › Shock.** "Half your Health Levels" means **half your maximum, rounded up**: BOD 5 → 3 (CQ10).
- ☐ (optional) Only **Injured and Maimed** take a body part, and the same one can be on two parts, e.g. an Injured arm and an Injured leg (CQ3).
- ☐ ⚖ **A minus is a minus** (Ken, 2026-10-09). Write a negative number with `−`, as 0530 does. In the **Conditions** table: Bleeding (*-1 HP per round*), Blinded (*-5*), Burning (*-1*), Disoriented (*-1*), Frightened (*-1*), Grappled (*-5*), Prone (*-3*), Restrained (*-5*) and Shocked (*-1*). Under **Pain**: the three per-level penalties (*-1 to Skill Checks*, *-1 die*, *-5%*) and the high-BOD example (*-3*, *-3*, *-15%*). The sheet shows `−` from app 0.39.1.

## 0550_Downtime

- ☐ ⚖ **Durability (DUR), not Integrity (INT)** (Decision 417). *Armor Integrity* comes back through repair kits and shops.
- ☐ ⚖ **Healing › Focused Healing.** Make it agree with 0540 on Injured (CQ13).
- ✅ *(12-18: 0470 › Removal now restores the ceiling, with the same 60/65 example)* **Sanity › Maximum SAN against `0470`.** `0550` says removing the hardware brings Maximum SAN back (the 60/65 example); `0470` › Removal still reads "Open: whether removal restores SAN ceiling." Close `0470`'s note to match. *The sheet carries neither yet (W90).*
- ☐ *(12-03)* **Sanity › IP.** `0550` says IP brings back Maximum SAN; `0450` says IP restores "Sanity lost to chrome, horror, and everything else", never past "EMP × 10%, no higher than 95%". Both can be true (IP buys back either), but `0450`'s maximum leaves out a Disadvantage's cut, which the sheet applies (P20a). Say which maximum. *The sheet restores lost SAN at 10 for 50 IP, up to the maximum after the cut.*

## 1100_Places

- ☐ **Greenwall, just above its heading.** An empty `### ` heading sits between The Public Trust (Capital Heights) and `### Greenwall` (the mirror's `1100_Places.md:221`). Delete it. *(Found by S6's pre-flight, 2026-10-23.)*
- ☐ **Greenwall › its opening paragraph** (the mirror's `1100_Places.md:225`). It ends in a stray fragment, "— old, disturbed, …", left over from an edit. Finish the sentence or cut the fragment. The sheet's gazetteer summary for Greenwall leaves the fragment out. *(S6's pre-flight, 2026-10-23.)*
- ☐ **Suncoast City › its cult's name** (the mirror's `1100_Places.md:293` and `:331`). The zone's paragraph calls it *the Shining Path*; its Factions entry is *The Transcendent Path*. Pick one. The sheet's gazetteer id stays `transcendent-path` whatever the book picks. *(S6's build, 2026-10-23.)*
- ✅ *(11-01)* **Neurodyne Industries › its Overview** (the mirror's `1200_Powers.md:151`). The paragraph is cut off mid-sentence ("…the LINK has never"). Finish it. The sheet's summary says only what comes before the cut. *(S6's build, 2026-10-23.)*

## Threat Codex: the Expansion and the Site Profiles

- ☐ **The approved Expansion still says "nothing here is approved"** (its line 11). The file was renamed from the draft, not edited. *(Found by S12b's pre-flight, 2026-10-24.)*
- ☐ **The Expansion's field list** (`APPROVED_Threat_Codex_Expansion.md:102–120`) has no *Ways In* or *Layering*, which Scott's Site Profiles add to every profile. Say whether they are fields.
- ☐ **The pilot's Long Stretch** (`APPROVED_Threat_Codex_Pilot_Entries.md`, slides 29–30) has neither *Ways In* nor *Layering*; the draft's TP1 does. The sheet's pack reads the draft.
- ☐ ❓ **The profiles' two ⚑ marks are still open** (`Threat_Codex_Site_Profiles.md:289` and `:373`): the Ramble's *Overflow one x-tier higher* against Magic 3.0's Overflow tiers, and the Ley-Grid's *DeSync*. The sheet copies both as text.
- ☐ ❓ **The fifteen profiles are a draft** (`private/crb/README.md:86`, "not approved"). The sheet builds all fifteen from it; say when they are approved.

## 2000_GM_Workshop

- ☐ ⚖ **Durability (DUR), not Integrity (INT)** (Decision 417). Custom armor's *integrity pool* and Tri-Weave. *Integrity of the information market* is fiction and stays.

## 2410_Factions_and_City and 2644_Faction_Tracker

- ☐ ❓ **The stance and the positions never mention each other.** The Faction Tracker's *Stance toward the Crew* is a line from *Hostile* to *Allied*; `2410`'s positions are *Neutral*, *Aware* and *Active*. Say whether the second describes how closely the faction watches the crew and the first where it stands, or whether one replaces the other. The sheet keeps both, as the book prints them. *(Found by S7's pre-flight, 2026-10-23.)*

## 2520_Customizing_NYTE_City

- ☐ ⚖ **Durability (DUR), not Integrity (INT)** (Decision 417). The same two custom armor sentences as 2000.

## 2530_Customizing_Characters (GM Workshop)

- ☐ **Advantages and Disadvantages, the paragraph on buying off a Disadvantage.** "bought off with IP **during play**" should say **between sessions**, the same fix as 044.
- ☐ (suggestion) **Custom Archetypes › The Mechanical Skeleton.** Add **classification** (Mortal / Supernatural / Other). It decides which Advantages a custom archetype can buy, and the sheet's Custom archetype asks for it (Decisions 152–153).

---

## 2625_CRANK_and_Bank (Scott's CRANK rulings, built as S25)

- ☐ ⚖ **Running a CRANK job off-screen** (Scott, 2026-11-03: "Off-screen jobs always pay the lowest of the range. Legendary shouldn't be done off-screen."). `2625` says "Çredits in the lower half of their tier's payout range". The sheet follows Scott (Decision 295): the floor of the tier's range, and no off-screen Legendary work. The book should say the same.
- ☐ ⚖ **Rep stops at 0** (Scott, 2026-11-03, F37). The book never says what a walk-out does at rep 0 or 1. The sheet stops it at 0 (Decision 296); only **Burned** (`0431`) starts a character below 0. The book could say so in the Reputation paragraph.

## 2612_Mortal_Threats

- ☐ ⚖ **Durability (DUR), not Integrity (INT)** (Decision 417). Stat blocks' armor lines say *INT 10*; so does 2230's example table. The GM's pack takes it from the next pack build. The trait *Structural Integrity* stays.

## Cyborg removal: every place the book mentions it

*Added after the 2026-10-01 decision. Cyborg is no longer an archetype. Cybernetics become a list, plus a mini-game that's still in flux, open to Professionals only. Arcanists, Vampires and Werewolves can't take cybernetics.*

**Rules chapters**
- ✅ **0000_Index** › Archetypes: "3. Cyborg". Remove it. 0470 Cybernetics stays.
- ✅ **0200_Synergy_System** › Attributes › Tolerance: "running cybernetics that feed on your bioelectricity". Keep it or cut it, depending on whether the mini-game uses TOL (question below). *(12-18: it does, so keep it.)*
- ✅ *(10-07)* **0300_Core_Mechanics** › Resources › Credits: "for anyone running on hardware – cyborgs especially". Reword to anyone running chrome.
- ✅ *(10-07)* **0410_Archetypes** › Archetypes (opening list): remove the Cyborg entry. Also remove the "Sythnosapien (Under Construction)" line, which makes that typo fix moot. Reading Archetypes lists "Chrome Loadout" as a specialization example; drop it.
- ☐ **0450_Advancement** › Spending IP: "Cyborgs spend IP to make new hardware their own" should be **Professionals with cybernetics**, or wherever the mini-game prices it.
- ✅ *(12-18: re-scoped; its own section above has what's left)* **0470_Cybernetics** is the chapter this hits hardest. It's still an outline, and it's written as the Cyborg's core mechanic: it calls Overdraw "the Cyborg's equivalent of a Bound caster choosing to Rupture". It needs re-scoping to "what a Professional can install", plus the mini-game.
- ✅ *(10-07)* **0550_Downtime** › Exhaustion: "Cyborgs and Arcanists run on Tolerance". Arcanists only, unless the mini-game uses TOL.
  - ☐ *(12-18)* It does: 0470 runs chrome on TOL. Make it **Arcanists and anyone running chrome on an NCI**.
- ☐ **Appendix_Book_of_Known_Spells** *(10-07: Consecrate is fixed; the inscribed Consecration still says "cyborgs")* › Consecration and the matching Standard spell (Withering (Holy)): "werewolves, Arcanists, cyborgs and ordinary people feel nothing". Remove "cyborgs".

**GM Workshop**
- ☐ **2110_What_is_Shadows**: "vampires, werewolves, arcanists, cyborgs, and professionals".
- ☐ **2120_Character_Creation** › Archetypes › Cyborg: this is a whole subsection (lines 35–41). The callout "Cyberware and maintenance for the Cyborg" needs to move to the Professional.
- ☐ **2510_What_Holds_the_System_Together** › the roles paragraph: "A Professional can acquire cybernetics, but not so many that they stop needing a Cyborg". This argument for keeping Cyborgs is now the argument against them; rewrite it.
- ☐ **Vire, the GM Workshop's example Cyborg**, appears in **2310** (cast list), **2510** (Vire interfacing with nodes; Rook's black-market implant) and **2530** › Pack Leader Protocol › Spotlight check ("Cyborgs can interface with systems…"). Recast Vire as a chromed Professional, probably a Fence or a Wheelman.
- ☐ **2200** › Tone ("a rooftop cyborg attack"), **2230** › enemy roles ("a vampire, a cyborg, or…") and **2420** › Milestones ("a powerful Cyborg…"). Here "cyborg" mostly means an NPC or the genre. Fine for NPCs; reword where it means a PC archetype.
- ☐ **2000_GM_Workshop** has 21 mentions, but it's the stale compiled file (TC-02). Rebuild or retire it rather than editing it.

**Exceptions List:** AR-01, AR-02, AR-03, CY-01, CY-02, TC-04 and FP-04's "Sequence after AR-01" all assumed a Cyborg or Synthosapien archetype. Close or re-scope them.

**Questions this raises (for the meeting that settles the mini-game)**
- ✅ *(12-18, Ken: the Forge Fang is the exception; its chrome is its powers, not installed parts, and EM pulses reach them)* **Forge Fangs.** Werewolves can't take cybernetics, but the Forge Fang is "corporate engineering and primal biology", and 2530's Pack Leader Protocol example is built on "corporate cybernetics". Is Seta-16 genetic, not chrome (1200 Powers says "genetic re-sequencing"), and does 2530's example need rewording?
- ✅ *(12-18: yes, 0470's capacity is current TOL)* **Does the mini-game run on TOL?** That decides 0200's and 0550's wording, and whether TOL matters to a Professional at all.
- ✅ *(12-18, Ken: allowed; a Custom archetype is how a table breaks the rules. Magical beings get flagged once they're in the system)* **Custom archetypes and cybernetics:** allowed, GM's call, or a fourth line in the Mechanical Skeleton?
- ✅ *(12-18, Ken: Supernaturals can't, Forge Fangs aside; Arcanists can't have an NCI but can carry mechanical and single-use chrome; the reason is in the December 0411)* **"Cannot get cybernetics" vs. classification.** The Arcanist is Mortal but can't take chrome, so this rule isn't Mortal vs. Supernatural. 0410 and 0470 should say it per archetype, and the reason (Aether and chrome don't mix?) is worth a line of fiction.
- ℹ️ **These still fit as they are:** the Cybernetics skill, Cyber-Prophetical, Cyber Allergy, the Cyber Psion milestone, and the Enforcer's free implants (all Professional-reachable). Cyber-Prophetical's open SAN-vs-TOL question (F5) moves to the mini-game.

---

## Questions to send before writing

These block book text, so send them before you write those sections. Deighton's flags are already grouped as one ask in `STATE.md` §5:

- **Deighton:** ~~F23 + F25~~ (ruled and built, Decision 219), ~~F24 (ongoing damage while Dying)~~ (ruled and built, Decision 220), ~~F26, F30, F31~~ (ruled and built, Decision 221), F33, F34 (does a swapped magazine keep its rounds?), ~~F36 (is damage past zero kept?)~~ (ruled and built, Decision 220), ~~the MD threshold, and whether grenades deal Massive~~ (ruled 2026-10-10; built, Decision 219).
- **Team:** whether Minor Milestones can repeat, Talented scope, Advantage rank pricing, Milestones past 10, Supernatural ceilings, and starting Çredits.
- **Scott:** ~~TN 8 vs. TN 7 on the inscribed Cantrips~~ (the book now says TN 7, 11-15; confirm it's his change), and whose 0480 review closes MG-01 and MG-02.

## Not CRB edits: where the book is ahead of the sheet

Moved on 2026-10-08 to **`plans/archive/crb-v4-sync.md`** (closed 2026-10-23,
as is its successor for the 2026-10-22 mirror, `plans/archive/crb-sync-2026-10-22.md`), which is the app's side of
this plan: every place the 2026-10-07 mirror is ahead of the sheet, sorted into
passes, each through its own tier. This plan keeps only what the book needs.
