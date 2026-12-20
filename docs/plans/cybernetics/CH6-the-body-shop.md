# Work order CH6: the Body Shop, as data

**Plan:** [cybernetics](../cybernetics.md), session CH6. It draws on four parts of the plan and four of Ken's answers.

From the plan:
- §1: a part is data, and a catalog part is a reference, never its numbers copied in.
- §2's *A part* list.
- §3's catalog row: "only `rid`, `id` and the choices made at install are stored".
- The CH6 row.

From Ken:
- CHQ10: a custom row and a catalog part are one shape.
- CHQ13: nothing to add to §2's fields.
- CHQ24: a cyber weapon's attack joins Main's attacks and its card has **Use**.
- CHQ29: the chopshop's discount is typed at install.

It builds:
- the `cyberware` catalog in the data: Ken's 93 Body Shop parts from *Shadows_Cybernetics_Gear_v2.xlsx* › Gear v2, with ten of them taken from *Shadows_Cybernetics_Synthesis.xlsx* › Gear v2 Merge (CHQ114);
- one resolver that turns a stored catalog row into the row every chrome reader already reads;
- **Add** and **Buy** from the catalog on Loadout, with the install choices a catalog part needs;
- a part's bonuses through more of the grant vocabulary traits already use;
- hand and arm weapons on Main: natural lines join the group through `kind` (Decision 290), and the rest show where the Ancient Weapon does.

Ken's steer (2026-12-19, in the conductor session) is that the order's main job is the shape: "I imagine we will have more to come and modifications, which is all just data changes, if we get the shape right". He also said "I did not want just 'more money = more damage' … I want interesting choices!", and Deighton plans to add many parts of his own. So this order gets the shape that takes new parts and changed values as data edits. It leaves the trade-off layer (maker grades, tuning profiles, Frame variants) to the next order, CH6b (CHQ99), and builds a resolver that layer slots into.

**Status:** **Approved by Ken 2026-12-19**, in the conductor session: CHQ99–CHQ115 all Default (asked together; CHQ99 "Default: CH6b", CHQ107 "Flag it (Default)", CHQ114 "Public docs (Default)", the rest "Approve the rest"). Then, before merge and in the same session, Ken read the stress-test synthesis and chose "Fold them in": the ten ready-now values it settles go into this order (see *Carried over from the synthesis*). Drafted 2026-12-19 by Claude (Opus), CH5's reviewer, from `main` with PR #493 merged.
**Branch:** the builder's own, cut from `main`.
**Runs beside:** nothing. Ken's stress tests against the gear catalog run alongside. Their synthesis's ten "Ready now" rows are in this order (*Carried over from the synthesis*, below). The rest land later as data edits, flagged until then (CHQ102).
**Tier:** Rule or shape, with a **character schema bump**:
- stored inputs: a catalog row's install choices;
- shape: the catalog section and its resolver;
- rules: which grants a part may carry, and where a part's attack shows;
- content: 93 parts, which move game data.

**Pre-flight:** against `29b0458` (`origin/main`, 2026-12-19, CH5 merged), with `private/` mounted. The probe script is in the reviewer's scratchpad (`ch6probe.mjs`), not committed. Findings:
- **There is no catalog.** `SHADOWS_DATA.cyberware` is `undefined` (probe). §3 says "the `cyberware` catalog (empty until CH6)", but nothing was ever added.
- **A catalog row is already a stored shape, and reads as missing.** `cyRow` (`engine.js:5511`) keeps `{ rid, id, notes }` for any row without `custom: true` and drops everything else.
  - Probe: `{ rid, id:"cyber-oculus", side:"left", sanCost:4 }` migrates to `{ rid, id, notes:"" }`, so the side and the rolled SAN are lost.
  - `cyberware(ch).rows` gives it `missing: true`, `name: <the id>`, `charge: 0` (`5697`).
  - `installCyberware(ch, { id:"cyber-oculus" })` refuses: "Choose a category." (`5796`, through `cyCheck` at `5729`).
  - `tests/engine.test.mjs:17603` pins "kept and reads as missing", and this order changes that for a known id.
- **About sixteen readers split custom rows from catalog rows by hand.** They test `r.custom===true`, `r.id!==undefined` or `.missing`:
  - `cyNormList`'s Frame set (`5548`);
  - `chromeMigrate`'s `can` (`5569`);
  - `chargeOf` (`5630`);
  - `chromeSan`'s names (`5654`);
  - `cyberware` (`5697`);
  - `editCyberware` (`5818`);
  - `chromeParts` (`5908`);
  - `chromeTrauma` (`5979`);
  - `cyberwareLocations` (`6010`);
  - `chromeRun` (`6072`);
  - `calibrateCyberware` (`6138`);
  - `chromeUpkeep` (`6160`);
  - `maintainCyberware` (`6201`);
  - `chromeDowntime` (`6215`, `6238`);
  - `chromeGrants` (`6258`).

  Each one is a sweep row (§5).
- **A Mod or Feature must sit in a Frame.** `cyberwareRules.categories` marks both `inFrame` (`shadows-data.js:5141`), and `cyRow` forces `modSlots ≥ 1` on them. Ken's list has five Mods with no slot at a location with no Frame: Proxy Jammer, Pulse Shielding and Weapon Mount (Torso), and Exo-Reinforcement and Structural Integrity Reinforcement (Full System). Four more Torso Mods take a slot, with no Torso Frame to hold them: Internal Compartment, Mag Holster, Snap Holster and U-Dock (CHQ104).
- **Chrome's bonuses reach two readers.** `chromeGrants` (`6249`) feeds `traitRows` (`1380`), which reads `TRAIT_TYPES` = checkMod, kicker, takeX, failOn, explodeOn, visibility (`494`), and `chromeLift` (`6266`), which reads `stat`.
  - `naturalArmor` (`1785`) walks Advantages, Disadvantages, Majors, the specialization, powers and starter powers. It doesn't read chrome.
  - Nor does `grants` (`228`, which reads `painIgnore`).
  - A custom row's grants pass `cyGrant` (`5476`), which keeps only `stat` and `checkMod` with no `whenText`.
  - Decision 350's *Revisit if* reads "CH6's catalog needs another grant type". It does.
- **Natural Armor sums.** `naturalArmor` adds every always-on grant and counts a `noStack` group once (`1817`–`1822`). The base 93 reach +5 with no Energy: FlexSteel Skin ×3, Bioceramic Dermal Plating 1, Genesis NanoMesh 1. Quicksilver Skin's +3 is conditional. The proposals' Penumbra 6 (+2) takes that to +7, as the conductor counted (CHQ109).
- **Main has two places for an attack that isn't carried.**
  - `naturalAttacks` (`7139`) builds one group from sources with a `kind`. `naturalGroupHtml` (`sheet.js:3740`) and `pNaturalRows` draw it.
  - An archetype weapon with no `kind` (the Ancient Weapon) is drawn after the group by `archetypeWeaponRowsHtml` (`sheet.js:3762`) and print's `pOwnWeaponRows` (`4114`), with name, attack, damage and two blank columns.
  - `weaponDefLine` (`engine.js:2770`) computes a catalog weapon's numbers for a character from a weapon-shaped def.
  - Main's weapon table (`weaponRowsHtml`, `2992`) is keyed by `ch.weapons` index (fire, reload, mode), so a chrome weapon can't join it without a second key.
- **The gear catalog browser** is `openCatalog(kind)` (`sheet.js:4358`), with kinds `weapons`, `armor` and `gear`. It reads `catalogGroups`, `catalogMatches` and `Engine.catalogLine`, and offers **Add** and **Buy**. Buy is one undoable action with the Çredits (`addLoadout`, `engine.js:3071`).
- **Decision 290 has no legs.** Scott (2026-11-15): "two different weapons (no legs)". The two leg spikes can't be natural lines without reopening it (CHQ106).
- **No Skill is named for a ranged cyber weapon.** 0470's Body Shop and the worksheet give ACC, damage, RoF and range, and never a Skill (`grep -n -i skill private/crb/0470_Cybernetics.md`: only Cybernetics and Firewall) (CHQ107).
- **Grenades already ship untyped** with a flag (`fg1-thunderclap`, F48). Wrist Rockets and the Micro Missile Pod follow that precedent (Blast, no damage type).
- **Two of the conductor's points move nothing in the code:**
  - **Aux and EMS "refill 1 per hour"** (Gear v2's Rules assumed). EMS already comes back 1 an hour with **Rest 1 hour** or **EMS +1** (Decision 353). Aux in the app isn't a pool that's spent. It is the capacity once the check fails, and it ends when rest brings TOL to the Aux value (Decision 351, 0470 *Exhaustion and Auxiliary Power*). "Refill" only means something under R2 or R2b, which were both declined.
  - **R2b.** The stress test's Read Me lists "smaller Aux (R2b)" in the kept package. Its own Proposed Changes tab, and Gear v2, say R2b was declined. The app matches declined: `nciClasses` Aux is 1–5 by class with no TOL−1 cap (`shadows-data.js:5124`). It's noted for Ken, and nothing is built.
- **W90 has a TriClaws ladder** of "+3 / +6 / +8 (the +12 → +8 change)" (`WISHLIST.md:383`). Gear v2 has TriClaws at 6 + BOD AP. That is one more conflict for the flag (CHQ102).

**Carried over** from CH5's review (PR #493). It found two should-fixes:
- **Stale trauma** was the order's miss: `chromeDowntime` returned early with no custom row, so trauma outlived the chrome. The conductor settled that a logged session with no chrome clears it.
- **An edit un-fried a part**: `editCyberware` didn't carry `spent`. That was there before CH5 too.

For this order, both lessons are the same one: **every writer and reader that tests for a custom row must now also see a catalog row** (§5's first rows). The builder's fix commit (`337abc4`) made `editCyberware` carry `rejected`, `spent` and `postOp`, and a catalog row's edit must too.

Also noted, with no change made: trauma and a chopshop part's `postOp` are still recorded while Cyber Psion is held, and show as due if it's untaken before a session is logged.

Two process notes:
- `npm run phone-check` exits 1 on `main` (18 stale frames in `tools/frame-fixture.json`), so it isn't a gate here.
- The voice test can flake on a random tag matching `\bF\d{1,3}\b` (`tests/voice.test.mjs` ~456). This order's flags are in `flagNote` only, never in player copy, so they don't widen that.

**Carried over from the synthesis** (Ken's *Shadows_Cybernetics_Synthesis.xlsx*, 2026-12-19, added before merge). Its Gear v2 Merge tab, rows C01–C22, gives exact values. Ken put the ten marked "Ready now" in the base 93 into this order:
- **The ten.** Plasma Ejector (C01), Nimbus Laz Cannon (C02), Micro Missile Pod (C03), PopShot (C05), MonoWhip (C08), Punch Spike (C09), Talons (C10), Knee Spikes (C11), Ankle / Heel Spikes (C12) and Data Spike (C22).
  - They take the merge row's Effect, Cost, Location and Energy (CHQ114).
  - Ken's damage test settles them, so they leave F-N (CHQ102).
  - The attack table (§8) and example 7 use their numbers.
- **Data Spike moves from Head to the arm.** It is an Arm / Hand Mod, so under CHQ103 it fits `arm-hand-replacement` and `hand-replacement`. Its "+3 Interface on a terminal or device you touch" is a `checkMod` on `interface` with that `whenText`. It has no Hijack line.
- **Its tags are already in the data.** Burning (`weaponTagGlossary`, `shadows-data.js:4447`), No Recoil (`4456`), Blast (`4470`) and the `rof` value `S/B` are there, so no new shape is needed.
- **The Micro Missile Pod stays untyped, with Blast.** The merge row drops "Explosive" and says nothing of Blast, so the order keeps the F48 precedent (no damage type, Blast) and no radius. Its "+2 ACC on Single" is `acc: 2`, and the Effect says Single.
- **Ken's Dec 19 rulings.**
  - A weapon pays per shot or strike, and a burst is one shot. CHQ110 already reads "per shot", and the merge rows say "per shot or burst".
  - Cyber BOD is capped at +4 for TOL. That belongs to the CHQ100 session, not CH6.
- **Held, unchanged here:**
  - Jolt-Fist, TriClaws, Thrusters, Stunner and Wrist Rockets keep Gear v2's values and flags. They wait on Q2 + Q3, or on Q5 for the rockets.
  - Ad Hoc Override, Power Feedback and the other hacking parts wait on the team's Hijack call. The proposed parts wait for CH6b.
  - Jolt-Fist's BOD+5 is agreed by both tests, but it's held with its Stun question (C13, C30).
  - Ironjaw's 2.3x edge over a regular brawler rides on Q2 (Paired).
- **A new shape, for CH6b.** The Arc Lash's "packet of 3 x 8" (C04) and the Busted Halo's two shells as one packet (C06) are a packet attack, which no `attack` key states yet.

---

## 1. Goal and Done when

A player opens **Installed Cybernetics** on Loadout, presses **Add from the Body Shop**, finds a Jolt-Fist under Arm, and presses **Buy**.
- The install asks only what the part leaves open: which Frame it goes in (here, the left Arm / Hand Replacement), where the work was done, and nothing else. A Frame would also ask its rolled SAN and the restorative tick, and a side.
- It installs at list price, less a chopshop's typed discount, in one undoable action with the Çredits.
- The row shows the catalog's numbers, with its Effect line.
- Its card on Main's Chrome panel has **Use**, and a Jolt-Fist line joins **Natural attacks** at BOD+3, Electric.
- A later data edit to the Jolt-Fist's damage, Energy or price changes every character's sheet, and no saved file changes.

**Done when:**
- `SHADOWS_DATA.cyberware` holds the 93 parts of Gear v2, ten of them with the synthesis's values, each with an immutable id. A test reads the source table (CHQ114) and checks every part's numbers against it, never the order's own list.
- A stored catalog row is `{ rid, id }` plus the choices §8 lists, and nothing else. Every chrome reader reads it, through one resolver, as it reads a custom row: SAN, the draw, Integration, Maintenance, Rejection, System Failure, EM pulses, grants and removal.
- An unknown id still loads, reads as missing, and keeps its choices.
- **Add** and **Buy** from the catalog work on Loadout and are refused with a reason when the body can't take the part, no Frame has room, or the install limit is reached.
- A catalog part's `grants` may use `stat`, `checkMod` (with `whenText`), `takeX`, `naturalArmor` and `painIgnore`, and each reaches its reader. Any other type fails a data test.
- A part with an `attack` and a `kind` is a natural line on Main and in print. One with an `attack` and no `kind` is a line after the group with its range, RoF and Energy per shot.
- Conflicting or team-filled values ship flagged, under three new F-numbers. The whole catalog carries one playtest note.
- `npm run verify` passes. The dev preview walks a purchase, a Frame with a Mod in it, a weapon on Main, and the GM seat staying inert.

## 2. Tier, versions, numbers

- **Tier:** Rule or shape.
- **App:** minor, 0.106.0 (a new capability).
- **Game data:** 0.73 (content added).
- **Character schema:** the next one, 0.46 at the pre-flight. A catalog row keeps more keys, with a `migrate()` step.
- **Table and pack schemas:** unchanged. The GM seat reads the character as it is.
- **Decisions:** two, **N** and **N+1** (§3).
- **Flags:** three, **F-N**, **F-N+1** and **F-N+2**. They're numbered at the build, the lowest free on `origin/main` (F61 at the pre-flight).

## 3. Decisions, drafted in full

```
N. **The Body Shop is data: a catalog part is stored as its id and the choices made at install, one resolver gives every chrome
   reader the full row, and where a part fits, what it costs and how many a body takes are the catalog's.**
   *2026-12-19 · Ken + Claude · Touches: cyberware (data), cyberware[].id, cyberware[].side, cyberware[].frame, cyberware[].sanCost,
   cyberware[].restorative, cyberware[].shop, cyRow, cyNormList, cyRows, cyResolve, cyCheck, installCyberware, installCatalog,
   editCyberware, removeCyberware, chargeOf, chromeSan, chromeMigrate, cyberware(), chromeParts, chromeRun, chromeTrauma,
   chromeUpkeep, maintainCyberware, chromeDowntime, calibrateCyberware, cyberwareLocations, catalogLine, openCatalog, fits, max,
   cyberwareRules.catalogNote, Loadout's Cybernetics section, Decision 347, Decision 354, Decision 356, CHQ10, CHQ29, CHQ99–CHQ115*
   - **Decided:** `cyberware` in the data lists each part once: category, location, Energy, how it draws, Mod Slots, SAN (a number or
     a die), cost, `fits` (the catalog Frames an in-Frame part goes in), `max` (installs a body takes), `grants`, `attack` and its
     Effect. A stored catalog row keeps `rid`, `id`, and only what install chose: side, Frame, a rolled SAN, restorative, shop,
     Integration and the marks. `cyResolve` merges the two into a custom row's shape, so no reader asks which kind it has. A Mod or
     Feature with no `fits` sits on the body at its location and takes no slot. An unknown id reads as missing and keeps its choices.
   - **Why:** the plan's §1 and §3: numbers live in the catalog, so a value change is a data edit (Ken, 2026-12-19).
   - **Rejected:**
     - Copying the numbers into the row: a corrected value would never reach a saved character.
     - A second set of readers for catalog rows: every CH5 should-fix was a reader that missed a row (CH5's review).
     - Torso Mods in a limb Frame: no Torso Frame exists, and the book lists them under Torso (CHQ104).
     - Maker grades and tuning in this session: they need per-part steps the 93 don't carry yet (CHQ99).
   - **Replaces:** Decision 347 in part (a catalog row was kept as `{ rid, id, notes }` and read as missing; a known id now resolves, and a Mod can sit on the body). Extends 354 (a catalog part's SAN) and 356 (its marks).
   - **Revisit if:** CH6b brings makers, tuning or Frame variants; a part needs a choice at install the shape doesn't store.
   - **Built:** <app/data/schema, PR, log>.

N+1. **A catalog part speaks the traits' grant vocabulary where a reader can hear it, and its attack joins Main: a natural line
   through its `kind`, any other after the group, billed per use on the Chrome panel.**
   *2026-12-19 · Ken + Claude · Touches: cyberware[].grants (data), cyberware[].attack, chromeGrants, cyberwareRules.grantTypes, traitRows,
   naturalArmor, grants painIgnore, takeX, checkMod whenText, naturalAttacks, chromeAttacks, naturalGroupHtml, pNaturalRows,
   archetypeWeaponRowsHtml, pOwnWeaponRows, weaponDefLine, draws "use", cyberwareRules.naturalArmorCap, Decision 290, Decision 350,
   CHQ24, CHQ60, CHQ103–CHQ110*
   - **Decided:** A catalog part's `grants` may be `stat`, `checkMod` (with `whenText`), `takeX`, `naturalArmor` or `painIgnore`
     (`cyberwareRules.grantTypes`), each read where traits' are, under 350's rule (powered parts while on). Anything else a part does
     is its Effect text. `attack` is weapon-shaped. With a natural `kind` it joins Natural attacks (290). Without one it is a line
     after the group, numbers from `weaponDefLine`, its Skill named only where the data names one. A weapon part draws per use, so
     **Use** bills a strike or a shot. `naturalArmorCap`, when set, caps chrome's Natural Armor.
   - **Why:** CHQ24 (the attack joins Main, Use bills it), CHQ60 (weapon bonuses ride the catalog), 350's *Revisit if*, and Ken's
     "interesting choices": a cap the team can set as data.
   - **Rejected:**
     - Every trait grant type for chrome: `startingCredits`, `derivedMod` and the rest have readers that must not see a part.
     - Chrome weapons in the carried table: it's keyed by `ch.weapons` index.
     - A Skill guessed for ranged chrome: the book names none (F-N+2).
     - Leg spikes as natural lines: 290 has no legs (CHQ106).
   - **Replaces:** Decision 350 in part (a part's bonus was `stat` or `checkMod` only). Extends 290 (a chrome source in the group) and 349 (Use).
   - **Revisit if:** the team sets a cap or a Skill, CH6b adds grade steps, or Deighton gives legs a natural attack.
   - **Built:** <app/data/schema, PR, log>.
```

Supersession marks:
- Decision 347 → `→ **Superseded in part by Decision N**`: a catalog row resolves, and a Mod can sit on the body.
- Decision 350 → `→ **Superseded in part by Decision N+1**`: a catalog part carries more grant types.
- Mark their INDEX lines the same way.

**Search done** (CLAUDE.md, *Decisions*):
- Touches for `cyberware`, `grants`, `naturalArmor`, `naturalAttacks`, `kind`, `catalogLine` and `openCatalog`: 104, 121, 200, 248, 290, 347–356.
- 248 (worn gear's grants) is not changed: written-in gear still carries none.
- 104 and 219 (Natural Armor) are read, not changed.
- 290's *Revisit if* is "a Milestone adds a natural attack". A chrome source is a new source, not a new count, so it extends 290.

## 4. Questions for Ken

Each has a default. A blank answer is "Default".

| # | Question | Default |
|---|---|---|
| **CHQ99** | **Makers, tuning profiles and Frame variants: this session, or the next?** Your aim is a trade-off, not a bigger number, with each grade's modifiers in data so Deighton can add his own. That needs three new things: an **effect step** stated per part (what +1 step does to *this* part: +1 to a named grant, +2 damage or +1 ACC; the Makers tab leaves that to the GM); stored `grade` and `tune` choices; and rules that aren't numbers (Hillcrest's grown parts need no NCI, Hyde's Firewall, a Kiba Frame's +2 damage to the Mods in it). None of it is in the 93 | **CH6b, drafted once CH6 merges.** CH6's resolver reads in one order, catalog → (CH6b's grade → tune → Frame) → caps, so CH6b slots in without moving a reader. The 30 proposed parts and the Frame variants are already rows in this shape (their Prop-tab values include the grade), so approving one is a data edit in either session, except the five below |
| **CHQ100** | **Cyber BOD raising TOL, capped at a +4 BOD bonus** (your 12/19 ruling, Gear v2's *Rules assumed*) contradicts Decision 350: a stat bonus never lifts `baseStatTable`, so TOL reads the stored stat. In CH6, or a session of its own? | **A session of its own after CH6**, superseding 350 in part. It moves every TOL reader (capacity, the card, the strip, print, Cascades) and the catalog doesn't need it. Muscle Fiber ships as Gear v2 says, +3 BOD at SAN 3, and the higher SAN is a data value either way |
| **CHQ101** | Gear v2's Read Me says the catalog is "a proposal for the team, not approved canon". Does the sheet say so? | **Yes, once**: `cyberwareRules.catalogNote` ("Body Shop numbers are still being playtested. Your GM may change them.") shows at the top of the catalog browser and on Loadout's section, as CH5's Maintenance note does. Not on every part |
| **CHQ102** | About twenty parts have values the two worksheet tabs disagree on, plus TriClaws' ladder in W90. Twelve have values the team filled in, and four aren't in the chapter's Body Shop | **Ship Gear v2's value. An attack's numbers take the List tab's, as the stress test did. Flag them in three groups:** F-N (the tabs disagree: High-Rez, Telescopics, Proxy Jammer, Pulse Shielding, DeTox, Jolt-Fist, Omni-Tool, Thrusters, Tremor Sensors, TriClaws, Flash Breaker, Voice Stress Analyzer, High-Def, Thunder Plugs / SoniCap; amended before merge: Data Spike, Laz Cannon, PopShot, Punch Spike and both leg spikes left it, settled by the synthesis), F-N+1 (team-filled or not in the chapter: the twelve GAP rows, plus DeTox, Cyber Light, Night Vision and Spectral Vision), F-N+2 (CHQ107). Your damage test or Deighton's ruling replaces a value as a data edit and closes the flag |
| **CHQ103** | Which Frames does a head part fit? The book sorts Head into Vision, Hearing and System | **The book's subheads:** Vision → Cyber Oculus; Hearing → Hyper Sonix; System → either head Frame. Arm / Hand Mods → Arm / Hand or Hand Replacement; Leg / Foot Mods → Leg / Foot or Foot Replacement; Polymorphic Grips → any limb Frame. A custom Frame takes any in-Frame catalog part whose `fits` names a Frame at its location (custom is how a table breaks rules) |
| **CHQ104** | Nine Mods are at Torso or Full System, where no Frame exists | **They sit on the body at their location and take no slot or Integration**, as every Mod takes none (CHQ46). Internal Compartment's "List restricts to Arm/Leg" goes under F-N |
| **CHQ105** | Ad Hoc Override lists 3 Mod Slots (no head Frame has 3); Tremor Sensors is an Implant with 1 Mod Slot | **Ad Hoc Override takes 1 slot. Tremor Sensors is an Implant with no slot.** Both are under F-N |
| **CHQ106** | Ankle / Heel Spikes and Knee Spikes do HTH damage, but Decision 290 has "no legs" | **No attack line.** Their Effect says the damage. Reopening 290 is Deighton's (its *Revisit if*) |
| **CHQ107** | Which Skill fires a ranged cyber weapon (Laz Cannon, Plasma Ejector, PopShot, Wrist Rockets, Micro Missile Pod, and MonoWhip's reach)? The book names none | **Flag it (F-N+2).** The line shows ACC, damage, range, RoF and Energy per shot, with no attack total and a `playerNote` ("Your GM says which Skill fires it"). MonoWhip rolls Melee, as a whip does. If you name a Skill in your answer, it ships instead |
| **CHQ108** | PopShot's 6 shells (3 in Gear v2), Wrist Rockets' 5, the Micro Missile Pod's 6: tracked? | **Shown, not tracked.** Capacity is text on the line. Tracking needs a stored count and a reload (W30's pattern), which goes to the wishlist |
| **CHQ109** | Stacking (your interesting-choices point). The base 93 reach +5 Natural Armor with no Energy, +7 with the proposals' Penumbra 6 (checked against `naturalArmor`'s sum). Bushido, Hot Tune and a Kiba Frame would stack to about +6 damage for +2 Energy (CH6b) | **A cap as data, read by the engine, value left to the team:** `cyberwareRules.naturalArmorCap` ships as `null` (no cap) and, once set, caps what chrome adds. CH6b adds the effect-step cap with its steps |
| **CHQ110** | Which parts draw per use? Gear v2: "per round for systems that stay on, and per shot for weapons" | **Per use:** every part with an `attack`, plus Stunner (on a hit), JumpJet Suite (a jump), EM-Shield (each Energy absorbs 6 Kinetic and 3 Energy, so Use twice for 12 and 6). **Sustained:** the rest. NanoFactory's 20 rounds and recovery are its Effect, not tracked |
| **CHQ111** | **Buy** price | List price, less the chopshop's discount typed at install (CHQ29), paid in the same action as the install. **Add** installs without paying, as the gear catalog does |
| **CHQ112** | Editing a catalog part | **The install's choices only:** side, the Frame it's in (for an in-Frame part), shop, the rolled SAN, restorative and notes. The numbers are the catalog's. To change them, remove it and **Add your own** |
| **CHQ113** | The Enforcer's Issued Hardware is "still a placeholder" in Gear v2 | **Unchanged.** The Interpreter installs its Class I NCI, and the package waits for its data |
| **CHQ114** | The source the test checks the data against | **The builder commits Gear v2's 93 rows (Name through Effect, no Old / Change / Why / Flags columns) as `docs/reference/cyberware-gear-v2.tsv`.** Those columns are what the app ships, and the design notes stay in your file. The test reads that file. *Amended before merge:* the file merges two workbooks. Its rows come from *Shadows_Cybernetics_Gear_v2.xlsx* › Gear v2. For the ten "Ready now" parts (C01–C03, C05, C08–C12, C22), Effect, Cost, Location and Energy come from *Shadows_Cybernetics_Synthesis.xlsx* › Gear v2 Merge. The test still checks one file |
| **CHQ115** | Ids | **Kebab case of Gear v2's whole name**, with " / " as "-" and quotes dropped (`high-rez-upscaler`, `targeting-reticle-weapon-link`). Immutable from this PR on. A later rename changes `name` only |

**The proposals that stay engine work, whatever the shape** (CHQ99): each is out of CH6 and CH6b.
- **Mule 7 Capacitor Bank**: capacity carried across rounds.
- The **+4 per-Skill cyberware cap**.
- **Trauma Shunt**'s reactive spend.
- **Bloom**'s extra attack.
- **Hillcrest**'s "0-Energy parts need no NCI": a `chromeAllowed` change.

They go to the wishlist.

## 5. The assumption sweep

What's true at `29b0458`, and what's true after. "Readers" were found with `grep -n "custom===true\|custom!==true\|id!==undefined\|id===undefined\|\.missing" src/engine/engine.js` (lines 5440–6330) and the same over `src/ui/sheet.js` and `src/ui/gm.js`.

| What | Today (where) | After |
|---|---|---|
| Catalog row's stored keys | `{ rid, id, notes }` (`cyRow`, `5514`) | Plus `side`, `frame`, `sanCost` (only when the catalog's SAN is a die), `restorative`, `shop`, `integrating`, `issued`, `spent`, `rejected`, `postOp`, each under the custom row's own rule |
| Reading a row | `cyRows` = `cyNormList(…, cyMintStable)` (`5622`) | `cyRows` returns **resolved** rows: a known id becomes a custom-shaped row with `id` kept and `catalog: true`. `cyNormList` stays the stored shape, for migrate and writers |
| Frame set for Mods | custom Frames only (`5548`) | Also catalog rows whose part is a Frame |
| `chromeMigrate`'s `can` | `custom===true` (`5569`) | Reads resolved rows |
| `chargeOf` | catalog row costs 0 (`5630`) | A resolved row's `sanCost`: the stored roll for a die, else the catalog's number |
| `chromeSan` names | id for catalog (`5654`) | The part's name |
| `cyberware()` | catalog → missing stub (`5697`) | Only an unknown id is the stub. A resolved row draws like a custom one, plus `catalog`, `effect`, `flagged`, `playerNote` |
| `installCyberware` / `cyCheck` | custom only (`5796`, `5729`) | `installCatalog(ch, id, choices, { buy })` checks `chromeAllowed`, `fits`, slots, `max`, side and the SAN roll, then stores, pays and holds SAN in one call |
| `editCyberware` | refuses catalog (`5818`) | On a catalog row, edits only CHQ112's keys and carries `rejected`, `spent` and `postOp` (CH5's carry-over) |
| `removeCyberware` | any row (`5849`) | Unchanged. A catalog Frame takes its Mods with it (CHQ30) |
| `chromeParts` | excludes missing (`5908`) | Includes resolved catalog parts |
| `chromeTrauma` | "any custom row" (`5979`) | "any known row" |
| `cyberwareLocations` | custom only (`6010`) | Every known row |
| `chromeRun` | `!r.missing` (`6072`) | Unchanged in code. Resolved rows aren't missing |
| `calibrateCyberware` | name by id (`6138`) | The part's name |
| `chromeUpkeep`, `maintainCyberware`, `chromeDowntime` | `custom===true` (`6160`, `6201`, `6215`, `6238`) | Every known row (CH5's stale-trauma lesson: the no-chrome clear still fires only with none) |
| `chromeGrants` | stored row's `grants` (`6258`) | The resolved row's: the catalog's for a catalog part |
| `traitRows` | TRAIT_TYPES from chrome (`1380`) | Unchanged, now with `whenText` and `takeX` from catalog parts |
| `naturalArmor` | no chrome (`1785`) | Adds `chromeGrants`' `naturalArmor` rows, capped by `naturalArmorCap` when set |
| `grants` painIgnore | traits only (`228`–`270`) | Adds chrome's `painIgnore` |
| `naturalAttacks` | form, archetype, fists (`7139`) | Plus `chromeAttacks(ch)` lines with a `kind`, source "chrome", `from` the part's name and side |
| Main's lines after the group | `archetypeWeaponRowsHtml` (`sheet.js:3762`); print `pOwnWeaponRows` (`4114`) | Plus chrome attacks with no `kind`, range and RoF filled |
| The catalog browser | kinds weapons, armor, gear (`sheet.js:4358`) | Plus `cyberware`, grouped by location then category. **Add** or **Buy** opens the install dialog with the part chosen |
| Sensor Drop, DeSync, EM pulse, Fried | read rows by rid (`chromeOffline` `5998`, `emPulse`) | Unchanged. Resolved rows carry the same keys. A test proves a catalog Infrared / UV drops on a Sensor Drop |
| GM seat | `inertSheet` draws the sheet (`gm.js`) | Unchanged. The browser button is disabled there like every control |
| Copy that points at this | "Add your own" (Loadout), the plan's "Add and Buy from the catalog once CH6 ships" | Loadout gains **Add from the Body Shop**. Grep `sheet.js` for "once the catalog" and "catalog" in chrome copy, and give each hit a row |

**Twins:** a part's numbers draw in four places, and all four read `cyberware()`: Loadout's row, its popover, Main's Chrome card and print's Cybernetics page. A weapon draws in two pairs: Main's group and print's group, and Main's after-group rows and print's.

## 6. Read first

- `CLAUDE.md`: constraints 6 (ids), 7 (store inputs), 8 (total), 10 (untrusted files); *Flags*; *Decisions*.
- SCHEMA §4: Decisions 290, 347, 349, 350, 353, 354, 356, and 104 with 219 for Natural Armor.
- The plan's §1–§3.
- `engine.js`: `cyRow`, `cyNormList`, `cyRows`, `cyCheck`, `installCyberware`, `editCyberware`, `chargeOf`, `cyberware`, `chromeGrants`, `naturalArmor`, `naturalAttacks`, `archetypeWeapons`, `weaponDefLine`, `catalogLine`, `addLoadout`.
- `sheet.js`: `cyPartHtml`, the install dialog, `openCatalog` and `catalogGroups`, `naturalGroupHtml`, `archetypeWeaponRowsHtml`, `pNaturalRows`, `pOwnWeaponRows`.
- The source: `C:\Users\kazam\Downloads\Shadows_Cybernetics_Gear_v2.xlsx` › Gear v2 (93 rows), `C:\Users\kazam\Downloads\Shadows_Cybernetics_Synthesis.xlsx` › Gear v2 Merge (rows C01–C22, the ten "Ready now" in the base 93), and `private/crb/0470_Cybernetics.md` › *The Body Shop* (line 294) for the subheads.

## 7. Out of scope

- Makers, tuning profiles and Frame variants (CHQ99), and the five engine-only proposals.
- Cyber BOD raising TOL (CHQ100).
- Any of the 30 proposed parts.
- Tracking shots (CHQ108).
- Starting loadouts (W194).
- Chems and consumables.
- NPC chrome.
- Changing any custom-row behaviour.
- Changing Decision 290's count or legs.
- Resolving a flagged value.

## 8. The shapes

**The data: `cyberware`**, after `nciClasses`. One entry per part, in Gear v2's order:

```js
{ "id": "jolt-fist", "name": "Jolt-Fist", "category": "mod", "location": "arm",
  "fits": ["arm-hand-replacement", "hand-replacement"],      // in-Frame parts only; absent = sits on the body at `location`
  "energy": 2, "draws": "use",                                // `draws` absent = sustained
  "modSlots": 1, "san": 2, "cost": 1150,                      // `san`: a number, or "1d4" / "1d6" (rolled and typed at install)
  "max": 3,                                                   // optional: installs a body takes
  "grants": [ … ],                                            // optional, types in cyberwareRules.grantTypes
  "attack": { "kind": "fist", "damage": "BOD+3", "damageType": "Electric", "tags": ["Stunning"] },
  "effect": "+3 HTH damage, Stun. On a hit the charge can stun the target.",
  "flagged": true, "flagNote": "F-N: …", "playerNote": "…" }  // flags as CLAUDE.md, *Flags*
```

- **`category`** is a `cyberwareRules.categories` id. **`location`** is a `locations` id: a Frame's own location (Cyber Oculus `head`, Arm / Hand Replacement `arm`), and a body part's place.
- **`fits`** names catalog Frame ids, per CHQ103. The six Frames are `cyber-oculus`, `hyper-sonix`, `arm-hand-replacement`, `hand-replacement`, `leg-foot-replacement` and `foot-replacement`.
- **`restorative`** is the category's (Frames), as now. A Frame's `modSlots` is what it gives.
- **`attack`** is weapon-shaped, with the keys `weapons[]` uses (`skill`, `damage`, `damageType`, `acc`, `range`, `rof`, `capacity`, `reach`, `tags`), plus `kind` for a natural line. It holds only what the part states.

The attacks, from Gear v2 (List numbers first, CHQ102), with the synthesis's ten (C01–C12) in place:

| Part | `attack` | Draws |
|---|---|---|
| Jolt-Fist | fist, BOD+3, Electric, Stunning | use 2 |
| Knuckle Studs | fist, BOD+3, Blunt | — (0) |
| Punch Spike | fist, BOD+5, Blunt, AP | — |
| Thrusters | fist, BOD+4, Blunt | use 1 |
| Talons | claw, BOD+5, Blade, AP, ACC +1 | — |
| TriClaws | claw, BOD+6, Blade, AP | — |
| MonoWhip | skill melee, BOD+8, Energy, AP, reach 2m (grapples, in the Effect) | use 2 |
| Nimbus Laz Cannon | 9, Energy, ACC +2, RoF S/B, 50m, No Recoil | use 3 |
| Plasma Ejector | 12, Energy, ACC +1, RoF S/B, 50m, Burning | use 5 |
| PopShot Attachment | 9, Ballistic, ACC +1, RoF S/B, 40m, capacity 6 | — (0) |
| Wrist Rockets | 10, untyped, Blast (2m), RoF 1–5, 60m, capacity 5 | use 3 |
| Micro Missile Pod | 10, untyped, Blast, ACC +2 (Single), RoF S/B, capacity 6 | use 3 |

**Grants** follow one rule, and the reviewer checks it by script against the Effect column:
- **Skill bonuses.** A Skill number in the Effect is a `checkMod` on that Skill, with `whenText` for any condition:
  - "Visual Awareness" and "Audio Awareness" are `awareness`, with `whenText` "to see" and "to hear";
  - "+2 Cybernetics (self)" has `whenText` "on your own chrome".
- **Other grants:**
  - "Take 8 Acrobatics" is `takeX`.
  - "+n Natural Armor" is `naturalArmor` (`plus`). Quicksilver Skin's carries `while` "for 5 minutes".
  - "Ignore 2 Pain Levels" is `painIgnore` (`perRank: 2`).
  - "+3 BOD" and "+3 REF" are `stat`.
- **Everything else is Effect text only:** ACC, auto Hits, "+2 Aimed", armor on limbs, ranges, immunities.

**`cyberwareRules`** gains:
- `grantTypes: ["stat", "checkMod", "takeX", "naturalArmor", "painIgnore"]`;
- `naturalArmorCap: null`;
- `catalogNote` (CHQ101);
- `catalogGroups`: the browser's groups, location then category, each a `{ id, name, location, categories }`. Names are for the voice pass.

**The stored catalog row** (`cyRow`, schema 0.46):

```js
{ rid, id, side?, frame?, sanCost?, restorative?, shop?, integrating, issued?, spent?, rejected?, postOp?, notes }
```

Each key follows the custom row's rule, with one difference: the catalog part decides where it applies.
- `side` only on a sided location.
- `frame` only on a part with `fits`.
- `sanCost` only when the part's `san` is a die, clamped to the die's range (1–4 or 1–6). Otherwise it's absent.
- `restorative` only on a Frame.
- `spent` only on a `singleUse` part (none of the 93).
- `postOp` only on a chopshop row.
- `integrating` 0–9.

An unknown id keeps the same keys, under the custom rules (side if `side` is left or right, `sanCost` 0–20), so a part added to the data later picks up the choices already made. **Migrate step 0.45 → 0.46:** nothing to convert. `cyRow` already reads old rows, which hold none of these keys.

**Engine functions** (all total; each write returns `{ ok, why }`):
- `cyResolve(row)` (internal): the custom-shaped row for a known id, or the row as it is.
- `Engine.cyberwareCatalog()`: the parts, each with its category, location and group names, for the browser.
- `Engine.catalogLine(ch, "cyberware", id)`: the browser's line (price, Energy, SAN, slots, Effect, `buy: { ok, why }`), as for the other kinds.
- `Engine.catalogFits(ch, id)`: the install's choices for this character:
  - `{ frames: [{ rid, name, free }], sided, sanDie, restorative, why }`;
  - `why` is set when nothing can take the part: chrome not allowed, no Frame with room, or `max` reached.
- `Engine.installCatalog(ch, id, choices, opts)`:
  - `choices` are `{ side, frame, sanCost, restorative, shop }`, and `opts` is `{ buy }`;
  - it refuses with a reason on a bad choice;
  - it stores, pays (list price × (1 − discount/100), rounded down) and holds SAN, and starts Integration (a chopshop adds its window and `postOp`);
  - it returns `{ ok, rid, name, where, paid }`.
- `Engine.chromeAttacks(ch)`: one line per working part with an `attack`, built from `weaponDefLine` (or the natural group's fields for a `kind`), with `energy` and `draws`. A part that's off doesn't make its line go away: the line says "Use it on the Chrome panel" (CHQ24). Offline, Fried or missing parts give none.

## 9. The UI

- **Loadout › Installed Cybernetics.** **Add from the Body Shop** sits beside **Add your own**. When `chromeAllowed` says no, it's disabled with the section's existing why line. It opens the catalog browser as `openCatalog("cyberware")`, with the same search, groups, sorts and "Only what I can afford", and the catalog note at the top. Each line shows name, category, Energy (with "per use"), Mod Slots, SAN, price and the Effect, plus a flagged part's `playerNote`.
- **Add / Buy** opens the install dialog with the part chosen. It asks only what `catalogFits` leaves open:
  - the Frame (a select of Frames with room, each saying its free slots);
  - the side (sided locations only);
  - "Rolled SAN (1d6)" (dice only);
  - restorative (Frames only);
  - where the work was done (clinic or chopshop, with the shop's name and discount: the existing control).

  The dialog shows the price it will pay. Confirm installs: one commit, one Undo, and focus returns to the section's heading. A refusal shows its `why` beside Confirm and keeps the dialog open.
- **A catalog row on Loadout** draws as a custom one, adding its Effect line under the name. Edit opens the dialog with CHQ112's fields only.
- **Main.** Chrome weapons follow §8: natural lines in the group's table with "Chrome · left arm" in their sub-line, and the rest after the group. A per-use part's card on the Chrome panel already has **Use** (CH3).
- **Print.** The Cybernetics page lists catalog rows by name and Effect, and print's weapon rows match Main's.
- **Copy for the voice pass** (paste each into the PR as it renders):
  - "Add from the Body Shop"
  - the catalog title "The Body Shop"
  - the catalog note
  - "Which Frame?" and "No Frame here has a free slot."
  - "You can install {n} of these."
  - "Rolled SAN ({die})"
  - "Use it on the Chrome panel"
  - "Your GM says which Skill fires it"

## 10. Worked examples, as named tests

These go in `tests/engine.test.mjs` unless named otherwise. Write them first and show each failing on `main`.

1. **"CH6 1: a catalog Frame and its Mod resolve, cost SAN and keep their choices."** A Mortal installs `cyber-oculus` (left, rolled SAN 4), then `infrared-uv` in it. Max SAN falls by 4 + 2. The Oculus shows 1 free slot. Migrate keeps `side`, `sanCost` and `frame` (the pre-flight probe lost them).
2. **"CH6 2: Buy pays list price, less a chopshop's discount."** Jolt-Fist (1,150Ç) at a chopshop at 20% pays 920, sets `postOp` and adds trauma. Undo restores the Çredits, the row and the trauma.
3. **"CH6 3: the install refuses what the body or the Frame can't take."** Each refusal names its `why`:
   - a Vision Mod with only a Hyper Sonix;
   - a fourth FlexSteel Skin;
   - an Arcanist buying Infrared / UV (powered, Decision 347);
   - a Frame with no free slot.
4. **"CH6 4: a value change in the data reaches a saved character."** Install Jolt-Fist, change its `energy` to 3 in a copy of the data, and the draw and the card read 3. The stored row is unchanged.
5. **"CH6 5: an unknown id loads, reads missing, and keeps its choices."** This replaces the test at `17603`. A row `{ id:"not-yet", side:"left", sanCost:3 }` migrates with both kept and reads `missing: true`.
6. **"CH6 6: catalog grants reach their readers."**
   - Pain Inhibitor on → `painIgnore` +2; off → 0.
   - FlexSteel ×3 + Bioceramic → Natural Armor +4.
   - With `naturalArmorCap: 2` in a copy of the data → +2.
   - Gyro Stabilizers → Take 8 on Acrobatics.
   - Infrared / UV → +2 Awareness "to see in the dark", and it drops to Standby on a Sensor Drop.
7. **"CH6 7: a chrome weapon on Main."** Jolt-Fist (left arm) is a natural line, kind fist, BOD+3 Electric, "Chrome · left arm". The Laz Cannon is an after-group line: ACC +2, 9 Energy, 50m, RoF S/B, No Recoil, "3 Energy a shot" (a burst is one shot), no attack total, and the `playerNote` shows. Two Uses bill 6 at Turn Reset.
8. **"CH6 8: maintenance, rejection and the downtime clear see a catalog row."** CH5's tests 1–11 are re-run with a catalog part in place of the custom one. Trauma clears at a log with no chrome left, catalog or custom.
9. **"CH6 9: the data matches Gear v2."** Read the merged `docs/reference/cyberware-gear-v2.tsv`. For each of the 93 rows, the id exists and name, category, location, cost, Energy, Mod Slots and SAN match, under CHQ104 and CHQ105's stated exceptions.
10. (`tests/smoke-sheet-chrome.test.mjs`) **"CH6 10: Body Shop purchase on Loadout."** Open the browser, filter to Arm, Buy a Jolt-Fist into a left Arm / Hand Replacement, and see the row, the Çredits and Main's natural line. Undo takes all three back.

## 11. Tests beyond the examples

- **Totality and hostile files:**
  - `catalogFits`, `installCatalog`, `chromeAttacks` and `cyberwareCatalog` on `null`, `{}`, a half-made character and a hostile `cyberware`. A hostile catalog row has a 1,000-char id, `side:"up"`, `sanCost:99` on a d6 part, a `frame` naming a stranger, and `grants` and `energy` keys (dropped: a catalog row's numbers are never stored).
  - Add the same to `tests/hostile.test.mjs`.
- **Data guards** (Decision 135 and this order). Mutation-test each against the data, by editing a copy:
  - every id unique and kebab;
  - every `fits` names a catalog Frame;
  - every `grants` type in `grantTypes`;
  - every `attack.kind` a natural kind;
  - every `location` and `category` known;
  - `san` a number or a die the rules know;
  - every flagged part names an open F-number.
- **An architecture guard:** no reader in `engine.js` between `cyRow` and `chromeGrants` tests `custom===true` except `cyRow`, `cyNormList` and the resolver. It's CH5's one-writer pattern, so a future reader can't miss catalog rows. Mutation-test it by putting one `custom===true` back into `chromeUpkeep`.
- **Nothing else moves:** snapshot the engine's chrome outputs over every custom-row fixture in CH2a–CH5's tests on `main` (in a scratch worktree, *How exact to be*) and diff the branch. Custom rows must read identically.
- **Voice:** run `tests/voice.test.mjs` on the new strings. Flags are in `flagNote` only.

## 12. Steps

1. Mount `private/`. On a fresh branch, `npm run test:fast`. Take the custom-row snapshot on `main` in a scratch worktree.
2. Export Gear v2, with the synthesis's ten rows merged in, to `docs/reference/cyberware-gear-v2.tsv` (CHQ114). Write examples 1–9 and show them failing.
3. Data: `cyberware`, the `cyberwareRules` keys, the three flags (SCHEMA §5 rows, INDEX §2 lines). `test:fast`.
4. Engine:
   1. `cyRow` and `cyNormList` for the new keys;
   2. `cyResolve` and resolved `cyRows`;
   3. sweep every reader in §5;
   4. `catalogFits`, `installCatalog`, the edit path, `chromeGrants`' types into `naturalArmor` and `grants`, `chromeAttacks`, `naturalAttacks`;
   5. migrate 0.46.

   Then `test:fast`, the snapshot diff, and the architecture guard.
5. UI: the browser kind, the install dialog's catalog mode, the row's Effect, Main's lines, print. Then `test:fast` and `test:sheet`.
6. Example 10. Decisions N and N+1, with marks. Changelog, versions, STATE, log, shipped row. Then `npm run verify`.
7. The dev preview (memory: seed `shadows.active.v1` as `{ ch, section }`), at desktop and 375px:
   - buy into a Frame, the refusals, Main's lines, Use and Turn Reset;
   - print preview;
   - the GM seat inert, with storage unchanged.

   Proof at 375px is metrics: `scrollWidth` against `clientWidth`, and nothing past the right edge.

## 13. Stop and ask

**Stop** when:
- a Gear v2 row can't be expressed in §8's shape without a choice this order doesn't make;
- a reader outside §5's table branches on custom rows;
- a flagged value would need a code path to show;
- the snapshot diff moves a custom row's output;
- the voice pass wants a string that changes behaviour.

**Not stops** (expected breaks):
- `engine.test.mjs:17603` (replaced by example 5);
- the version literals the bump moves;
- tests that count `cyberwareRules` keys or data sections;
- the AE2 numbers fixture if it lists data sections, regenerated and named in the PR.

## 14. Close-out

`close-the-session` at *Rule or shape*:
- CHANGELOG under `[Unreleased] — app 0.106.0`: "The Body Shop: buy cyberware from a catalog of 93 parts, each with its numbers, where it fits and what it does." and "Chrome weapons show on Main: claws and fists with your natural attacks, arm cannons after them.";
- `npm run changelog`;
- the bump;
- STATE's Cybernetics row;
- a log entry;
- a shipped row;
- INDEX §2 (the three flags) and §3 (N, N+1, with marks);
- the plan's CH6 row;
- W90's Plan line;
- new wishes for shot tracking (CHQ108) and the five engine proposals.

**PR title:** `CH6: the Body Shop, as data (Decisions N, N+1)`. Body: the template's sections, plus **Where the order didn't fit**, the voice strings as they render, and the snapshot diff's result.

**Review checklist:**
- Re-run §5's grep: no reader still asks custom-or-catalog outside the resolver.
- Example 9 reads the TSV, never a list in the test.
- Mutation-test the data guards and the architecture guard.
- Probe `main` and the PR with the pre-flight's catalog row.
- A data edit (example 4) reaches the sheet and leaves the file alone.
- A flagged part's `playerNote` renders and its F-number doesn't.
- The GM seat stays inert, and storage is unchanged.
- Undo after Buy restores Çredits, row, SAN and trauma.
- At 375px, the browser and the install dialog don't overflow.
- Check the shape against the source (*The cadence*, step 5): pick five Prop-tab parts and two Frame variants and confirm each is a data row in this shape, apart from CHQ99's grade and its five engine items.

## 15. Handing it over

Use the two prompts in `docs/WORK-ORDERS.md` with this order's path. The traps:
- **A catalog row's numbers are never stored.** If a test passes because the row carries `energy`, the resolver isn't being read.
- **Two shapes, one reader.** `cyNormList` is what's stored; `cyRows` is what's read. A writer that pushes a resolved row stores the catalog's numbers into the file. Writers work on `cyNormList`'s output, as `installCyberware` does now.
- **`fits` is catalog Frame ids, and a custom Frame matches by location** (CHQ103). Don't match by name.
- **Natural Armor and Pain have their own walkers** (`naturalArmor`, `grants`), not `traitGrants`. Add chrome to each, and to nothing else (N+1's *Rejected*).
- **The leg spikes have no line, and ranged chrome has no total.** Both are this order's choice, not a miss.
- **Flags live in `flagNote`.** A player string with "F" and digits trips the voice test's tag check.
- **CH5's carry-over:** every edit path carries `rejected`, `spent` and `postOp`, and the no-chrome trauma clear must count catalog rows as chrome.
