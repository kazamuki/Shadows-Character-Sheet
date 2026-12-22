# Plan — Cybernetics: chrome on the sheet, as 0470 plays it

**Status:** **closed 2026-12-21**: CH1–CH7 are built (*The close*, below). **Approved 2026-12-18** by Ken, proposed that day by Claude (Opus) from a planning talk with him. Every question in §6
is answered: Ken's two rounds, and Deighton's answers that Ken relayed from their talk on 2026-12-17. CH1's work order
([`cybernetics/CH1-tol-one-way.md`](cybernetics/CH1-tol-one-way.md)) is approved and built (app 0.100.0, Decision 346). CH2a's ([`cybernetics/CH2a-chrome-on-the-body.md`](cybernetics/CH2a-chrome-on-the-body.md)) is approved (Ken, 2026-12-18) and built (app 0.101.0, Decisions 347 and 348). CH2b's ([`cybernetics/CH2b-chrome-costs-sanity.md`](cybernetics/CH2b-chrome-costs-sanity.md)) is approved (Ken, 2026-12-19, all defaults) and built (app 0.104.0, Decisions 354 and 355).
**Tier of this document:** *Docs*. Each session names its own tier. Every session, CH6's catalog included (its order explains), is *Rule or
shape*.

Ken, 2026-12-18, from `0470_Cybernetics` (the mirror at `0d2b683`, Ken's full draft, confirmed by Deighton at the
2026-12-17 meeting) and Scott's TOL draw demo, which Deighton liked:

1. **Install chrome on a body**, like gear: implants, upgrades, replacements (Frames) and their Mods and Features,
   with every part's numbers filled in. Custom rows for now; Ken's catalog ships later and drops into the same
   shape.
2. **Full mechanics as 0470 reads**: the NCI and its four subsystems, Energy against TOL, Overdraw, Exhaustion,
   Auxiliary Power, System Failure, EM pulses, Integration, Sanity on install, Maintenance and Rejection.
3. **Running chrome feels like the demo**: switch systems on, watch the draw fill the capacity, end the round.
4. **Make TOL's direction clear**: *Gain Exhaustion* lowers it, *Rest 1 hour* brings it back, the same for
   casters and NCI holders, everywhere TOL shows.
5. **Say who can't have chrome**: Supernaturals, and an NCI is out of reach for Arcanists, so they can't run
   powered parts.

Sessions are `CH1`… (for chrome). Questions are `CHQ`_n_. Decisions and flags are numbered when each session is
built (`CLAUDE.md`, *Decisions*). This plan replaces W90's six questions: 0470 and Ken's answers settle all six
(§6, CHQ1–CHQ6).

---

## 1. What it must respect

- **The player rolls; the sheet reads** (Decision 11). A part's 1d4 SAN cost, the BOD Essence Check, the System
  Failure Breaker Check and its d100 are rolled at the table and typed in. The sheet never rolls.
- **Store inputs, compute everything else** (constraint 7). A part row stores what was chosen or rolled: which part,
  where, the SAN it rolled, whether it's on, integration sessions left. Max SAN, capacity, the draw and the NCI's
  numbers are computed. A catalog part is a reference, never its numbers copied in (W90's note).
- **A part is data, never code.** A part's stat or Skill bonus rides `grants()`, as traits and worn gear already do
  (Decision 248's `wornGrants`), so a catalog part and a custom row are one shape. Adding a part needs zero app
  changes (`CLAUDE.md`, *Where things live*).
- **Ids are immutable** (constraint 6). Catalog parts and NCI classes get ids before they ship. A row that another
  row points at (a Mod in its Frame) gets its own row id.
- **Every new stored field gets a `migrate()` step**, and a file is untrusted input (constraint 10): a hostile
  `cyberware` array, a negative Energy, a Mod pointing at a Frame that isn't there all come out safe.
- **One reader per question.** Who may install what (`Engine.chromeAllowed`), the capacity and draw, the NCI's
  numbers and Max SAN each have one engine reader. Main, Loadout, Trackers, the strip and print all draw from them.
- **TOL has one count and one writer.** Casters and NCI holders work the same number. The Arcanist's TOL Spent,
  the Custom archetype's (F56) and an NCI holder's are one thing with one set of words (CH1).
- **Playtest rules are labelled as playtest rules.** Maintenance and Rejection are marked TRY THIS OUT in 0470.
  The sheet builds them (Ken, CHQ15) and says they're being tried, in a `playerNote`.
- **Loadout holds what you carry, Main holds what you switch** (Decision 282). Installed Cybernetics is already a
  named section of Loadout. The switches for powered systems live on Main.

## 2. The rules as the sheet plays them

0470 as written, plus the rulings Ken gave on 2026-12-18 (marked *Ken* or *Deighton via Ken*). Where a ruling
isn't in the book yet, `crb-catch-up.md` › 0470 carries the edit.

**Tolerance.** Everyone has TOL (`1 + INT + BOD + COOL` bonuses, minimum 1; Decision 103, which 0470 matches).
It's human endurance. Only casters and NCI holders work it by hand, so only they get its tracker and Main's
card (Ken, CHQ6). Current TOL = TOL − Exhaustion. **Exhaustion** lowers current TOL, and **an hour's rest**
brings 1 back. Drained (Decision 109) is what lowers max TOL. Current TOL can go **below zero for chrome too**,
as it does for a caster (Deighton via Ken, CHQ19).

**Who can take chrome** (Ken, CHQ7–CHQ9):

| Who | Chrome | NCI and powered parts |
|---|---|---|
| Mortal, Other | Yes | Yes |
| **Arcanist** | Mechanical and single-use only | **No**: hardware wired into the nerves disrupts the channel (0411; its line is corrected to allow mechanical chrome) |
| Supernatural (Vampire, Werewolf) | No | No |
| **Forge Fang** | Its chrome is its powers: no install list | No. Its own EM pulse vulnerability stands, and it reaches its powers (0414) |
| Magical being | No, to be flagged when Magical beings exist as data | No |
| Custom | Yes: a Custom archetype is how a table breaks the rules (Ken) | Yes |
| Anyone with **Cyber Allergy** | No | No |

This is data: a field on each classification, which an archetype may narrow (the Arcanist's "unpowered").
`Engine.chromeAllowed` is its one reader, and it returns why when the answer is no, so Loadout can say so.

**A part.** Category (Implant, Upgrade, Replacement/Frame, Mod, Feature, or the NCI), body location (Head, Torso,
a limb with its side, Full System), Energy, how it draws (sustained, or per use), Mod Slots (given by a Frame,
needed by a Mod or Feature), SAN cost (flat 1–3, or 1d4 or 1d6 rolled at install), price, single-use or not,
vulnerabilities, what it grants, an optional attack, and its description. A part with Energy above 0 is
**powered** and needs an NCI. Without one, a body can carry only mechanical and single-use parts (0470).

**The NCI.** One per body, Class I–V from 0470's table: EMS, Aux, Firewall, NSB, SAN cost, price. The table is
data and may change; that's a game-data change, nothing more (Ken, CHQ20). The **Enforcer's Interpreter** installs a
Class I at no cost, and it can be upgraded later (Ken, CHQ11).

**Energy and capacity.** A system at rest draws nothing. Turning one on or off is free. Capacity is **current
TOL**, or **Aux** once Aux has taken over. A newly installed powered part draws **double** while it integrates.

**When the draw is billed** (Deighton via Ken, CHQ17). At the end of the round, a sustained system is billed if it
was on when you took an action that round. A per-use system (the Nimbus Laz Cannon) is billed its Energy each time
it's used. A system left on from last round can be switched off before you act, and then it costs nothing that
round. Every point of the round's draw above capacity is 1 Exhaustion.

**Past zero** (Deighton via Ken, CHQ18). With current TOL at 0 or below and powered systems still running, roll a
BOD Essence Check (TN 8) with a TH equal to the Exhaustion taken last round. Pass: the systems stay live. Fail:
**Aux takes over** as your capacity. Each further round of Exhaustion while on Aux means another BOD check, its TH
adding the new Exhaustion to the last TH. Fail that, and it's a **System Failure**. Aux steps back once rest has
brought TOL back to the Aux value (CHQ27).

**System Failure.** A Sanity Breaker Check: d% at or under current SAN + NSB (+10% for EMP Shielding against a
pulse), never above 95%, less Pain as every Breaker Check is (Decision 331). On a Break, d100 on the System Failure
table. The sheet applies what it can (DeSynced, Disoriented, a Power Short's damage, a system to Standby) and says
the rest, as the Cascade panel does (Decision 115).

**EM pulses.** EMS absorbs one and drops by 1. At 0 EMS, a pulse is a System Failure check. With no NCI,
mechanical chrome ignores it and an unused single-use part is fried. EMS comes back 1 an hour once the encounter
ends.

**Where the work is done.** A licensed clinic charges list price. A chopshop's discount is whatever that shop charges
(0470 says 20–30%), typed with the shop's name when the part is bought (Ken, CHQ29). A chopshop install adds +1
session of Integration and −2 on the first Maintenance, and counts as combat trauma for Rejection.

**Integration.** Implants and Upgrades take 1 session, Frames and the NCI 2, a chopshop install +1. Mods and
Features sit in a Frame's Mod Slots and take none, powered or not (Ken, CHQ46). A powered part
draws double until it's integrated. **An integrating NCI works at half strength**: EMS, Aux, Firewall and NSB are
halved, rounded up (Ken, CHQ21; 0470's "NCIs: 2 sessions" of double Energy didn't fit a part with no Energy).
Logging a session takes 1 off every count. A Downtime Cybernetics check (Difficulty 15, +5 with the Maintenance Kit)
takes 1 more.

**Sanity.** Every part lowers **Maximum SAN** by its SAN cost: halved for a restorative replacement (rounded down,
minimum 1), nothing with Cyber-Prophetical. Current SAN only drops if it's now above the new maximum. Removing a
part gives the ceiling back but not current SAN (0470's 60/65 example). Buying back costs 5 IP a point, in Downtime,
never past the unaugmented ceiling. The sheet stores SAN as `trackers.san.loss`, so install, removal and buy-back
each move the loss through its one writer to keep current SAN where the book puts it:

| Event | Before | After | Loss |
|---|---|---|---|
| Install a 3-point part at 50/60 | 50/60 | 50/57 | 10 → 7 |
| Install a 3-point part at 60/60 | 60/60 | 57/57 | 0 → 0 |
| Remove a 5-point part at 60/60 | 60/60 | 60/65 | 0 → 5 |
| Buy back 2 points at 55/55 | 55/55 | 55/57 | 0 → 2 |

**Stats from chrome** (Ken, CHQ22). A part's stat bonus can go past 10, on the Beyond Human Limits curve
(Decision 98). Required Stats and Focus caps read the **base** stat, never chrome's bonus, as they already ignore a
Werewolf's form (Decision 195). Ken's reason: take the part out, and the character would fall below a requirement
they'd met.

**Maintenance and Rejection** (TRY THIS OUT; Ken: build it, CHQ15). A Cybernetics check in Downtime, Difficulty 15,
or 20 for damaged, DeSynced or chopshop hardware, +5 with the kit. Rank 0 still rolls. Success prevents Rejection,
restores what was offline and takes 1 off Integration. Failure is double time or 10% of the price in parts. Going
into Downtime after combat trauma (Massive Damage, a System Failure or a chopshop install) without Maintenance is a
BOD Essence Check (TN 8, TH 1). Fail, and the hardware is Rejected: −1 to checks using it until it's maintained.
**Cyber Psion** skips both: its chrome "no longer needs repair".

## 3. The shape

**On the character** (a schema bump, CH2a):
- `cyberware`: an array of rows: `{ rid, id | custom, name, category, location, side?, frame?, energy, draws,
  modSlots, sanCost, restorative?, shop?, integrating, singleUse?, spent?, rejected?, notes }`.
  For a catalog row only `rid`, `id` and the choices made at install are stored, and the rest is read from the
  catalog. `shop` is where the work was done, as typed at install: `{ name, chopshop, discount }` (CHQ29). A custom row stores every field (Ken, CHQ10). The NCI is a row with `category: "nci"` and a `class`.
- `trackers.chrome`: what's running and the round: `{ on: [rid], billed: [rid], uses: {rid: n}, aux, auxTH,
  emsSpent, timers: [{ rid | location, what, rounds }] }`.
- `progression`: the SAN bought back, as points. Max SAN reads `min(bought back, what installed chrome takes)`, so
  removing a part never wastes IP, and a later install uses those points again (CHQ28).

**In the data:** `nciClasses` (0470's table), `cyberwareRules` (integration windows, the chopshop's +1 and
discount, the System Failure table, the Breaker cap, removal's 25%), a `chrome` field on each classification and
the Arcanist, the `cyberware` catalog (empty until CH6), and the copy.

**Readers:** `Engine.chromeAllowed(ch)`, `Engine.nci(ch)` (class, its numbers, halved while it integrates),
`Engine.chromeRun(ch)` (capacity, the round's draw by part, Overdraw, whether Aux is on, the next BOD check's TH),
`Engine.cyberware(ch)` (each row resolved, with its slots and what it grants), and `derived(ch).SAN` learning the
chrome cut. `grants()` reads a powered part's bonus only while it's on, and a passive part's always.

**On the page:**
- **Loadout › Installed Cybernetics**: the NCI card (class, EMS, Aux, Firewall, NSB, and "integrating: half
  strength, 1 session left"), then parts by body location, each Frame with its Mods in its slots. **Add your own**
  now. **Add** and **Buy** from the catalog once CH6 ships, as the gear catalog does. Install asks for a rolled SAN
  cost, where the work was done (a clinic, or a chopshop with its name and discount), and the restorative tick. When `chromeAllowed` says no, the section says why in one line.
- **Main › Chrome**, the demo's panel: a card per powered part (its Energy, sustained or per use, integrating),
  a segmented bar of the round's draw against capacity with the ceiling marked and Overdraw hatched past it, the
  big readout **Draw 7 / 10** (never "TOL 3": TOL doesn't fall inside the ceiling), and **Turn Reset** (CHQ55: Turn Reset
  is the round's end, so there is no End round). Turn Reset is one undoable commit: Overdraw becomes Exhaustion, then the BOD
  check or System Failure if one is due. **One card for TOL** (Ken, CHQ74 on CH4's order): for any working NCI, Chrome
  takes the TOL card's place on Main, with TOL's current / max as its meta line, and its popover carries TOL's
  **Gain Exhaustion** and **Rest 1 hour**, Cast a spell and Ask your patron for a character who has them, the EMS count,
  **Hit by an EM pulse**, **EMS +1**, the System Failure check and the Firewall line.
- **The TOL card** (CH1), for a caster with no chrome: current / max, **Gain Exhaustion**, **Rest 1 hour**, unchanged.
  The caster card update (casting from Main's card, TOL second) is W195. **The strip's TOL pill** stays for everyone
  with TOL (CHQ58).
- **Print**: the NCI and installed parts on Loadout's page. The front page is full (Decision 96) and stays as it is.

**What carries over from the demo:** the coloured pips filling the capacity, the ceiling marker and the hatching
past it, cards with their cost, Turn Reset, and a few rounds of history. **What doesn't:** the number counting down
as systems switch on, and weapons shutting off by themselves (the older `Cybernetics_Systems` model). The colours
get an `/impeccable` colorize pass in CH3 (Ken, CHQ16).

## 4. Sessions

| Session | What | Tier | Waits on |
|---|---|---|---|
| **CH1** | **TOL reads one way** (order: [`cybernetics/CH1-tol-one-way.md`](cybernetics/CH1-tol-one-way.md), drafted 2026-12-18, approved by Ken the same day, CHQ34–CHQ41 all Default). One TOL count with one writer for casters and NCI holders. Main's card, the strip's pill, the popover and Trackers say **current / max**, with **Gain Exhaustion** and **Rest 1 hour** (the amount field stays, Decision 315), so no button ever moves the number the other way to its name. TOL's description covers chrome as well as the Aether. The Arcanist's panel and the Custom archetype's keep their ids. Fixes Main's popover, whose + lowers the "TOL left" it shows | Rule or shape | **Built** (app 0.100.0, Decision 346, PR #483). Nothing |
| **CH2a** | **Chrome on the body** (order: [`cybernetics/CH2a-chrome-on-the-body.md`](cybernetics/CH2a-chrome-on-the-body.md), drafted and approved 2026-12-18; Ken answered CHQ42–CHQ54 (no feature switch; the Interpreter loses its Energy sentence)). `cyberware` rows and `chromeAllowed` (§2's table, Cyber Allergy, the Arcanist's mechanical-only). The NCI row and `nciClasses`. Locations and sides, Frames and their Mod Slots, custom rows with every field, removal. The Enforcer's Interpreter installs a Class I. Loadout's section, and print. Character schema bump | Rule or shape | CH1 (the TOL card it lights up) |
| **CH2b** | **Chrome costs Sanity** (order: [`cybernetics/CH2b-chrome-costs-sanity.md`](cybernetics/CH2b-chrome-costs-sanity.md), approved 2026-12-19, all defaults; CHQ79–CHQ88; **built**, app 0.104.0, Decisions 354 and 355; no `sanRolled` is stored, the typed cost is the roll). The SAN cost on install (a rolled one typed in), restorative halving, Cyber-Prophetical (W127), §2's loss moves, buy-back for 5 IP a point (an IP buy, journaled), and removal giving the ceiling back | Rule or shape | CH2a |
| **CH3** | **Running chrome** (order: [`cybernetics/CH3-running-chrome.md`](cybernetics/CH3-running-chrome.md), drafted and approved 2026-12-18; Ken answered CHQ55–CHQ67 the same day: Default except CHQ56, Turn Reset bills everything on with no **I've acted**, and CHQ67, Help rows): the demo's panel on Main, so powered chrome is reached there the way spells and SFR are (Ken, CHQ43). Toggles and Use, the bar, Turn Reset billing as §2 says (CHQ55), Overdraw into Exhaustion, double draw while integrating and the count down (a logged session, a Downtime check). Parts' grants (past 10, base for requirements). Hardwired's 1d4 named on the panel. The colorize pass. Help rows for Overdraw, Integration and Energy Capacity | Rule or shape | **Built** (app 0.102.0, Decisions 349 and 350, PR #487) |
| **CH4** | **When chrome fails** (order: [`cybernetics/CH4-when-chrome-fails.md`](cybernetics/CH4-when-chrome-fails.md), drafted and approved 2026-12-18; Chrome replaces TOL on Main, CHQ74). The BOD check past zero, Aux taking over and the cumulative TH, the System Failure check and table, Standby and DeSynced counted down by Turn Reset, EMS and **Hit by an EM pulse**, a single-use part fried with no NCI, the NCI at half strength while it integrates, and the Firewall's opposed check named. Help rows for Aux and System Failure | Rule or shape | **Built** (app 0.103.0, Decisions 351, 352 and 353, PR #489) |
| **CH5** | **Maintenance and Rejection** (order: [`cybernetics/CH5-maintenance-and-rejection.md`](cybernetics/CH5-maintenance-and-rejection.md), approved 2026-12-19, all defaults; CHQ89–CHQ98), as playtest rules with their note. Rejection's check offered at a logged session when it's due. Cyber Psion skips both | Rule or shape | **Built** (app 0.105.0, Decision 356, PR #493) |
| **CH6** | ✅ built (0.106.0, Decisions 357 and 358). **Ken's catalog, as data** (order: [`cybernetics/CH6-the-body-shop.md`](cybernetics/CH6-the-body-shop.md), drafted 2026-12-19 from Ken's *Gear v2* (93 parts), approved 2026-12-19, all defaults; CHQ99–CHQ115; Rule or shape, since the catalog row keeps its install choices and a part carries more grant types; makers, tuning and Frame variants default to a CH6b). Parts with ids, grants, attacks and slot rules (a Feature that fits only a Cyber Oculus). Hand and arm weapons join Main's natural attacks through a data `kind` (loadout-and-gear-v2's L10, Decision 290). Game-data bump | Rule or shape | CH2a's shape; Ken's catalog |
| **CH7** | **Chrome raises TOL, and Frames have no slots** (order: [`cybernetics/CH7-tol-from-chrome-no-slots.md`](cybernetics/CH7-tol-from-chrome-no-slots.md), **approved 2026-12-21**; CHQ116–CHQ118 answered). Deighton and Ken, 2026-12-21: a stat raised by chrome grants its synergy bonus, so TOL rises, with no cap; Mod Slots go, and Sanity and price are the limit; one of each part to a place. The plan's last session, and its close | Rule or shape | **Built** (app 0.107.0, Decisions 363, 364 and 365, PR #503) |

**Order.** CH1 first: it's small, it fixes a confusing control today, and every later session draws the TOL it
settles. CH2a sets the shape. CH2b and CH3 can run beside each other once it lands (Loadout's SAN and Main's panel
touch different code). CH4 follows CH3. CH5 any time after CH2a. CH6 lands whenever the catalog does, after CH2a.

**Help ships with the words** (Ken, CHQ67). Each session adds Help's Vocab rows for the game words it puts on the sheet,
in the same PR, never as a wish for later. They are `gameTerms` rows with **no `forms`** (the K2 guard refuses forms, so no
sentence on the sheet changes), and their text is quoted from the CRB word for word (Decision 291; E8 3 checks it). CH3
adds Overdraw, Integration and Energy Capacity; CH4 adds Aux and System Failure; a later session adds whatever words it
brings.

**Ruled on 2026-12-21** (Ken, relaying Deighton), over what §2, §3 and §6 say, which stand as written; CH7 built these:
- A stat raised by chrome grants its synergy bonus, so it raises TOL. No cap on gear that raises a stat. (CHQ100, and its +4 cap is dropped.)
- No Mod Slots: a Frame takes as many Mods and Features as fit it. Sanity and price are the soft limit. (Over CHQ2's last sentence.)
- Chrome raises WILL the same way, and a powered part may raise its own capacity (Ken, CHQ116, CHQ117).
- One of each Body Shop part to a place: one in each hand, never two in one (Ken, CHQ118).
- Makers, tuning, Frame variants and the other proposals are turned down, so there's no CH6b (CHQ99).

**Not in this plan:**
- **Starting loadouts in the wizard** (a Gear step for everyone, the Enforcer's "pile of Çredits, go choose your
  parts"). Ken plans basic loadouts for every character, so it's its own plan (W194). Until then the Enforcer locks
  with its Class I NCI and buys parts on Loadout with its starting Çredits.
- **Saved Cyborgs.** They stay as they are (Ken, CHQ12; Decision 277). W61 is unchanged.
- **Chems and consumables.** 0470 sells them at the same counter, but they aren't cyberware: gear, as the catalog
  already holds the Cybernetics Maintenance Kit.
- **NPC chrome in GM mode**: a later wish, once a stat block has somewhere to put it.

## The close

**Closed 2026-12-21**, three days after it was approved. CH1–CH7 are app 0.100.0 to 0.107.0 and Decisions 346–358 and 363–365. None of it
has been released yet: the last release is 0.99.0.

What's left, and where it went:
- **Deighton:** F61 (the two worksheet tabs disagree), F62 (parts the team filled in) and F63 (no Skill for ranged chrome). Each part it
  touches carries a note for the player until he answers.
- **Ken's CRB pass:** `plans/crb-catch-up.md` › 0470, with CH7's three rulings.
- **The wishlist:** W194 (starting loadouts), W196 (counting a chrome weapon's shots), W202 (left and right for eyes and ears) and W61 (what
  a retired archetype's characters become).
- **Turned down** by Deighton (Ken, 2026-12-21): makers, tuning, Frame variants and the other proposals (CHQ99), so W197–W201 closed unbuilt.
- **Left alone:** Maximum SAN never drops under 10 (Decision 354), so past that point more chrome costs only Çredits (CHQ118).

## 5. What this costs to get wrong

- **A powered part on a body that can't run it.** `chromeAllowed` is the only gate, and the engine refuses the
  install, not just the button. A hostile file with an Arcanist's NCI loads, plays the NCI as absent, and says so.
- **Max SAN and current SAN drifting.** §2's four cases are tests, and so are a removal after a buy-back and a
  restorative part with Cyber-Prophetical. The loss moves only through its writer.
- **Billing twice, or never.** Turn Reset is one commit, and a test walks the ruling: on from last round and
  switched off before acting costs nothing; switched off after acting costs its draw; a per-use part used twice
  costs twice.
- **Two places doing TOL.** Once CH1 lands, an architecture guard fails on a TOL count read outside its reader.
- **The demo's model creeping back.** "TOL counts down as you switch on" is what the older rules said. The panel's
  readout is the draw, and a test pins that switching a system on leaves current TOL unchanged.

## 6. Questions

**Answered (Ken, 2026-12-18; Deighton's via Ken, from their talk on 2026-12-17)**

| # | Question | Answer |
|---|---|---|
| CHQ1 | W90's 1: the NCI's numbers | 0470's Class I–V table (EMS, Aux, Firewall, NSB, SAN cost, price). The worksheet's NCI List is the older model |
| CHQ2 | W90's 2: what Load Capacity counts | Nothing: there's no load limit. Capacity is TOL alone. Mod Slots on Frames are the only count |
| CHQ3 | W90's 3: which list is the rules | Neither: Ken's catalog, to come (CH6). Custom rows until then |
| CHQ4 | W90's 4: SAN cost as dice | Rolled once at install, in points |
| CHQ5 | W90's 5: Exhaustion's recovery | 1 hour of uninterrupted rest per point |
| CHQ6 | Does everyone have TOL? | Yes, it's human endurance. Only casters and NCI holders work it, so only they get its tracker |
| CHQ7 | Supernaturals and the Forge Fang | Supernaturals can't take chrome. The Forge Fang is the exception: its chrome is its powers, and EM pulses reach them |
| CHQ8 | Arcanists: no NCI, or no chrome? | No NCI. Mechanical and single-use chrome is fine; 0411's line is being corrected |
| CHQ9 | Custom and Magical beings | Custom may break the rules, so let it ride. Magical beings get flagged once they're in the system |
| CHQ10 | Custom rows | They carry every field a catalog part does |
| CHQ11 | Chrome at creation; the Enforcer's NCI | Chrome at creation is wanted, through the planned basic loadouts (W194). The Enforcer starts with a Class I NCI, upgradable later |
| CHQ12 | Saved Cyborgs | Leave them as they are |
| CHQ13 | The catalog's fields | Nothing to add to §2's list |
| CHQ15 | Maintenance and Rejection | Build them, to playtest |
| CHQ16 | The demo's colours | Keep the filling pips; an `/impeccable` colorize pass picks the colours |
| CHQ17 | When is Overdraw billed? | End of round, for anything on when you took an action, and per use for a per-use cost. Switch off before acting and it costs nothing that round |
| CHQ18 | Aux | Aux becomes your capacity once TOL hits 0 and the BOD check fails. Overdraw on Aux builds the TH round over round until a fail and a System Failure check. "Prior turn" should read round (CRB) |
| CHQ19 | Can current TOL go below zero for chrome? | Yes, as for a caster: consistent, and the BOD TH is simple to read |
| CHQ20 | The NCI table may change | Use it now; a change is a game-data change |
| CHQ21 | Integration for an NCI | It works at half strength until integrated, each number halved, rounded up |
| CHQ22 | Stats from chrome past 10; requirements and Focus caps | Past 10, yes. Requirements and Focus caps read the base stat |

**Answered (Ken, 2026-12-18, second round: Default for each, with three follow-ups)**

| # | Question | Answer |
|---|---|---|
| CHQ14 | The Enforcer's free NCI: does it still cost Maximum SAN (Class I's 2)? | **Yes.** Interpreter waives the Çredits, not the surgery (Default) |
| CHQ23 | How does the panel know you've acted, for billing (CHQ17)? | Systems still on from last round switch off for free **until the first thing you do on the panel this round** (a Use, or switching something on), or the next Turn Reset. From then on, anything on this round is billed (Default). *Amended by Ken's CHQ56 (2026-12-18): there's no **I've acted** button; timing is the player's word. Turn Reset bills every part that's on and every Use, and a mistaken click is put right with Undo* |
| CHQ24 | Where do a cyber weapon's attack and its per-use cost meet? | Its attack line joins Main's attacks (L10). Its card on the Chrome panel has **Use**, which bills it. The attack line names its Energy (Default) |
| CHQ25 | History on the panel | The last three rounds, one line each ("Round 3: drew 7 of 5, 2 Exhaustion"), read from the Activity Log, not stored twice (Default) |
| CHQ26 | Does **Rest 1 hour** also bring back EMS? | **Yes.** EMS comes back 1 an hour once the encounter is over, rest or no rest (0470). So **Rest 1 hour** brings back 1 TOL and 1 EMS, and **EMS +1** covers an hour that passes without rest, when only EMS comes back (Ken confirmed the reading) |
| CHQ27 | When does Aux step back? | When rest brings current TOL back up to the Aux value or above (Default; also a ❓ in `crb-catch-up.md` › 0470, since the book reads two ways) |
| CHQ28 | IP bought back, then the part removed | Kept as points, counted only up to what installed chrome takes. Nothing is refunded or lost (Default) |
| CHQ29 | The chopshop's discount | **Typed when the part is bought, since it varies from shop to shop** (Ken). The row stores where the work was done: the shop's name, clinic or chopshop, and the discount. The field suggests 20–30% (0470) and takes any figure. A chopshop adds +1 session of Integration and −2 on the first Maintenance |
| CHQ30 | Removing a Frame | Its Mods come out with it, in the same commit, each giving its SAN back (Default) |
| CHQ31 | A limb's side | Arm, hand, leg and foot rows name a side, left or right, for DeSync and restorative parts (Default) |
| CHQ32 | Hardwired (the Enforcer's 1d4) | Named on the Chrome panel as a reminder; no roll is added for you (Default) |
| CHQ33 | TOL for a Professional with no NCI | **TOL still exists for everyone** and keeps showing where it does today: the Soul stats, the vitals panel and print. What a character who doesn't work it lacks is the **tracker**: no TOL card on Main, no strip pill, no Exhaustion buttons. Those appear with an NCI or a caster's panel (Ken confirmed the reading) |
