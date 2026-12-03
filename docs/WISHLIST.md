# Wishlist — ideas not yet scheduled

A parking lot. Things worth doing that nobody has committed to yet — mostly UX
and table feel. **Nothing here is a decision or a plan.** When an item gets
picked up it moves out: into a branch, a `plans/` doc if it takes more than one
session, and a numbered decision in `SCHEMA.md` §4 when it lands. Then its
entry moves, whole, to [`log/wishes-granted.md`](log/wishes-granted.md), with a
pointer on its heading to where it went. This list only ever shows what's open.

This is not `STATE.md` §3. STATE is the pick-up-work view for things that are
in flight or waiting on someone. An item here is waiting on nobody but a free
session and Ken saying yes.

**Adding an item:** next free `W` number, never reused. Put it under the area
it touches; who raised it, and where, goes in its byline. Say what the player
feels today (not just the fix), and anything the fix has to respect — a hard
constraint from `CLAUDE.md`, a decision, a rules question. A rules question
means the item is blocked on Deighton, and it says so. Give it a **Plan** line.
Claude adds items here too, marked as such; Ken triages them.

**Status:** 💡 idea · 🔎 needs a look (shape unclear) · ⏭ ready (shape is clear, just needs doing)

**Plan and Goes with.** The line under each heading says where the item
stands with the plans in `plans/`:
- **a link to a plan**, and its order once one is drafted: a plan covers it.
  The plan's row holds the status (approved, shelved, built), so it isn't
  repeated here;
- **set aside by** a plan, with why: a plan looked at it and left it out;
- **none yet**: no plan has looked at it.

**Goes with** names the items worth building in the same order, and it is
always written both ways. A plan or work order that takes an item up, sets it
aside or drops it rewrites the item's Plan line in the same change.
`tests/docs.test.mjs` checks that each link points at a live plan that names
the item, that every wish in a pending order's row points back at that plan,
and that Goes with is mutual.

---

## 1. Items

### Wizard

**W181 — Copy as a draft: a variant of a character, from its creation choices.** *Ken, from the characters-you-can-trust plan (TQ6), 2026-11-27 · 💡 · Rule or shape*\
**Plan:** none yet

W122's Copy (T3) makes an exact copy, play and all. For "Mara, if she'd taken Hacking", a player wants the wizard reopened at
Review with the original's creation choices and none of its play. *To respect:* the sheet keeps no creation snapshot apart
from play (IP buys, Milestones and Admin edits change the same fields), so it starts as a design: what a creation snapshot is,
and whether `lock` should keep one. A new TAG, as W122's (Decision 128).

**W131 — Expert mode as one long page.** *Ken, after P13 · 💡 · Rule or shape · raised 2026-10-17*\
**Plan:** none yet

*The finding-things plan (closed; E1b, EQ10) set this aside: its order was the first-timer's, and this is the veteran's.*

An experienced player who knows what they want could make a character on one scrolling page: every creation step in order, folded as Expert mode folds
them, with one sticky bar that jumps between steps and filters, instead of eight screens and seven Continues. P13 and P19 make it plausible: Expert mode
cuts the Character Points step by about half (34,903 → 16,902px at 375px), and Skills and CP already have a filter and jumps.
**Claude's read (2026-10-17): worth doing, but two costs decide it.** (1) **Re-rendering.** Every stepper press redraws `#main`, and the CP step alone is
about 200KB of HTML. One page means the whole wizard on every press, so it needs per-section redraws first; measure a press on a phone-class CPU before
designing. (2) **One sticky bar, not three:** the Skills bar, the CP bar and the rail's points left would otherwise stack. Also: `validate()` speaks per
step, so the page needs each step's errors beside its section and Review's lock gate at the end; and a choice that changes what a later step offers
(Power Level, archetype, specialization) must reflow the sections below without losing the reader's place (`anchorKept`). **A cheaper first cut** may cover
most of the want: once Power Level and Archetype are chosen, every step is reachable from the rail in any order, with Expert mode on. Ask Ken which pain
it is, the clicking or not seeing the whole build at once, before writing the order.
*To respect:* Decision 232 and P19's N+1 (Expert mode is the browser's, never the character's); Decision 161 (the phone rail); Decision 162 (lock waits
until every point that can buy something is spent); Decision 164 (a press keeps the keyboard's place).

### Reading the sheet

The 2026-09-30 design critique (27/40, snapshot in `.impeccable/critique/`)
and its 2026-10-01 re-run (29/40) are mostly built: W43, W42, W44, W46, W47
and W57, then W45 and W58 (Decisions 165 and 166). Since W43, controls are 44px on a touchscreen and
`npm run phone-check` fails on anything smaller, or on text under 11px; since
W45 it also fails on a vitals bar or a sheet's jump bar of two rows, and on a
phone's Health card below 30% of the screen. A new control inherits those
floors rather than re-arguing them.

**W100 — Distances in meters or feet.** *Ken · 💡 · Fix (UI) · raised 2026-10-10 with F31's ruling*\
**Plan:** none yet

*Set aside by the player sheet's plan when it closed (2026-10-24, `plans/archive/sheet-wishlist.md` §4): distances are text today, so it starts as data work.*

Deighton thinks in feet (the mono-whip reaches "5 or 6 feet"), the sheet in
meters. Ken's idea: a metric/imperial switch, so a table that plays in feet
reads every range, reach, radius and movement figure that way.
*To respect:* display only; the data stays in meters. Most distances are text
today (`"2m"`, `"5m radius"`, range bands in the quick reference), so converting
them means storing the numbers (Decision 134) before any switch. A view
setting, remembered in the browser, never in the character.
*2026-10-16, the effects sign-off:* Deighton, on Danger Sense: "should be meters" (Ken asked the same). Its 5, 50 and 500 feet, Aura Sight's 30 and True Faith's 10 are this entry's to convert; the numbers aren't picked yet (`reference/rulings-2026-10-16.md`).

**W117 — A Talented Advantage asks for its pick.** *Claude, from P12a · 💡 · Fix · raised 2026-10-16*\
**Plan:** none yet · **Goes with:** W118

A locked sheet has nowhere to make a pick. Talented's new Favored Skill, Refined Skill or Common Sense lands with no skill chosen, and does nothing until
someone finds the Admin edit. The IP buy asks for the pick in the same purchase (Decision 227); Talented's chooser could do the same.
*To respect:* Decision 217 (Talented is free, and takes a new Advantage worth 5 or less) and Decision 78 (a text pick may stay empty).

**W118 — Show the Advantages bought in play apart from the creation ones.** *Claude, from P12a · 💡 · Rule or shape · raised 2026-10-16*\
**Plan:** none yet · **Goes with:** W117

Admin's CP echo and the Character tab's "N CP" count an Advantage bought with IP (or by Talented) as Character Points spent. They are reference only and
Admin says so, but a player reading "20 CP" on a card can't tell which ranks were paid for at creation. A mark on a bought-in-play rank would fix it.
*To respect:* Decision 227 rejected subtracting the journal's Advantage ranks from `advSpent` (a second source for one number, and Talented's free ranks aren't in the journal).

**W119 — The Combat Maneuver line on the printed sheet.** *Claude, from P12b's PQ7 · 💡 · Fix · raised 2026-10-16*\
**Plan:** none yet

P12b put each style's Combat Maneuvers (Stun → Stunned · 1d10 + 10 (Karate +1)) under Martial Arts' row on Main and the Skills tab, and left print
alone (Ken took PQ7's default). A character who plays from paper has the style chips and their "+1 Stun" text and no number to roll. `pSkillCellsHtml` is the
print renderer for a skill row; the line is `Engine.maneuverChecks`, so print only draws it. Print's front page is full (Decision 96): put it on the skills page.
*To respect:* Decision 229. Player-visible: a CHANGELOG line and a patch bump.

**W159 — Main's vitals row fills its width at 768 and 1280.** *Claude, from E7's pre-flight, 2026-11-14 · 💡 · Rule or shape*\
**Plan:** none yet

*The finding-things plan (closed; E7, EQ64) set this aside: filling the row changes every card's width at 1280, and so its height, which is E3's revisit condition.*

Main's vitals grid has five tracks at 768 and eight of 142px at 1280, so seven cards leave three empty cells at 768 and one at 1280. At 768 it reads as a tablet layout, not a break. Filling the row (for example `auto-fill` to `auto-fit` with a maximum) would widen the cards and change their heights. *To respect:* Decision 140 (the header) and E3's balance at 1280×860 (measured in the plan's E3 order), so measure Main's Combat top and the fight's bottom before and after, and bring it back to Ken as E3's question.

### Rules in play: powers, rounds, encounters, Sanity

**W128 — The sheet knows when an encounter ends.** *Claude, from P18's sign-off · 🔎 · Rule or shape · raised 2026-10-16*\
**Plan:** none yet

*the motion plan (closed 2026-11-26, its §4, in the archive) set this aside: an encounter's end takes the register's stamp once its design exists.*

Many effects run "per encounter", "once per session" or "for 12 rounds": Favored Skill's re-roll, Untouchable's uses, Spirit Guide's calls, Time Sense,
True Faith's aura, Blood Lust's state after a failed check. Ken wants some of them tracked (Divine Intervention spent, Favors used, Nine Lives counting
down, True Faith activated for 12 resets). The sheet knows a round (Turn Reset, Decision 225) and a session (Log session), but not an encounter.
This is the prerequisite for **limited uses**: a counter on an effect with its reset (never, per session, per encounter), and for any state an
encounter starts and ends.
*To respect:* the design first: how an encounter starts and ends on a player's sheet (a button? GM mode's encounters, S10, once seats exist?). Then the
uses counters as P18-shaped data on the effect. Its own plan, probably two orders.

**W160 — A trained weapon that counts as natural.** *Deighton, at the 2026-11-12 meeting · 💡 · Rule or shape · raised 2026-11-15*\
**Plan:** [loadout-and-gear-v2 L9](plans/loadout-and-gear-v2.md), waiting on Deighton's ruling

Deighton floated that a weapon a character is trained with (his eskrima sticks) could count as a natural weapon, so it joins the group of natural attacks. Not ruled. L4 builds the group by a data `kind` (Decision 290); a trained weapon would need a rule for which weapons qualify and where the sheet reads the training. Ask him before any plan.

**W132 — Powers that answer a hit, or heal while they run.** *Ken, from re-running P21's pre-flight · 💡 · Rule or shape · raised 2026-10-21*\
**Plan:** set aside by [crb-catch-up](plans/crb-catch-up.md) (0410–0414): H2 and H3 built the rest (Decisions 267 and 268; `plans/archive/powers-that-run.md`); Battle Hardened and Elemental Blood wait on the book naming their Conditions and elements

P20b taught Take a hit and Rest what a held **trait** does (Scrapper, Giant, Thick Skull, Rapid Healing). The same jobs done by a **power, Aberration or Major** are still table rules, and the player does the arithmetic. The P21 inventory listed them for P20 (c44–c53). P20b's order passed them to "P21", and P21 leaves them to later orders, so nothing in the sheet-wishlist plan builds them. Ken parked them here so that plan can close (2026-10-21).
- **The hit:** Odin's Aegis ("Reduce the damage of one Elemental, Spirit, or Aether attack by your BOD bonus + 2 × rank"), Null Field ("Absorbs up to 5 Elemental, Spirit, or Aether damage", +5 a rank), Red Mist and Spectral Veil ("immune to Physical damage" while running), Elemental Blood ("Halve damage you take from that element", rolled 1d3), Silverscar ("Withering damage from silver is halved (never below 1)"), Battle Hardened's immunity to one combat condition (a second and third in place of a Major).
- **Healing:** Regeneration ("While transformed, regenerate 1 HL per round") and Bone and Sinew (2), Vitality Surge (rank HL a round at 2 SFR each), Blood of Valhalla (rank HL a round, never Withering), Quick Clot (Bleeding ends at the next Reset).
- **A neighbour:** Adaptive Skeleton's Natural Armor 2 while it runs (inventory b21), which `naturalArmor` misses because it doesn't scan a starter power (P21 §7).

*To respect:* P20b's `meleeTaken` stage (Decision 236: after Natural Armor, before Wither Ward) is where a reduction joins the hit. Most rows need to know a power is **running**, which nothing stores yet (W110, P21's PQ2). Battle Hardened and Elemental Blood need a **saved pick** (a schema bump, with P21 §7's Skill Paragon and Weapon Expert group). Silverscar needs the hit to know **silver**, which `damageTypes` doesn't say. Regeneration reads the Form (Decision 195). Likely two orders: the hit, then healing. Each row's sentence is in `plans/archive/sheet-wishlist/P21-inventory.md` (c44–c53, b21).

**W134 — Sanity Loss and Recovery on the sheet.** *Claude, from the 2026-10-22 mirror · 💡 · Rule or shape · raised 2026-10-22*\
**Plan:** [sanity-on-the-sheet](plans/sanity-on-the-sheet.md), order O1 (drafted 2026-12-03, waiting on Ken) · **Goes with:** W90

*the motion plan (closed 2026-11-26, its §4, in the archive) set this aside: a band crossed takes the Pain Level's beat once the book has the rules. It has them now.*

**Unblocked 2026-12-03** (the book has the rules), and in scope under the freeze, all three questions below answered by Ken the same day. Its order is O1. W90 holds only its Maximum SAN from chrome.

**The book carries it since the 2026-12-03 mirror** (Scott's accepted proposal, retired from the mirror the
same day). `0300` › Sanity: **Current** and **Maximum SAN**, and the SAN Breaker Check (d% at or under
Current SAN). `0540` › Sanity Loss: a break costs **5%, 10% or 20%** by severity (Minor, Major, Severe) and a
Condition for the scene (Disoriented; Frightened of the source; Stunned 1 round, then Frightened); the same
trigger once a scene; prolonged isolation a Minor check a week; a charging Arcanist who breaks loses the
charge. **Four bands** below 50% (40–49 −1 to WILL Essence checks against fear; 30–39 −1 to all WILL checks;
20–29 that and Minor Insanity rank 1; 10–19 −2 and rank 2), lasting while SAN sits in them; **the floor**,
10%, where a break moves nothing. `0550` › Sanity: **5% a day** of uninterrupted rest or meditation, VR
therapy doubles it, never above Maximum SAN; Maximum SAN comes back only through IP or removing the
hardware (60/60 pulling a 5-point implant sits at 60/65).

The sheet's SAN card counts loss and nothing else. Today it **matches** the book on the maximum's formula,
floor and cap (EMP × 10, 10, 95), on Disadvantages cutting the maximum at creation (P20a; `0300`'s "only
installing cyberware lowers it *in play*" leaves creation alone), and on IP's price (`0450`: 10 lost SAN for
50 IP, pinned in `rules.test.mjs`). It **differs** in two places, both for Deighton:

**Questions before a plan** (proposals, nothing built). **1 and 2 answered by Ken, 2026-12-03: the floor is
always 10**, for Current and Maximum SAN alike. Below it a SAN Breaker Check becomes almost impossible to
pass, and the 95% cap is the same idea from the other side: there is always a chance to hold and a chance
to break. **Q3 answered by Ken, 2026-12-03:** a Disadvantage taken in play (a GM grants one) lowers Maximum SAN as at
creation; `0300`'s "only cyberware" means it's the only cut a player chooses in play. The sheet already does this.
1. ✅ **The floor under Current SAN.** `0300` and `0540`: SAN "never drops below 10%". The sheet lets the loss
   tracker take Current SAN to 0. *Proposed:* Current SAN stops at 10; a loss past it isn't recorded, and the
   card says you're on the floor (what comes next is the table's, as `0540` says).
2. ✅ **The floor under Maximum SAN.** A Disadvantage's cut can take the maximum below 10 (EMP 3 with
   Hallucinations is 30 − 25 = 5; the sheet's floor for a cut is 1, Decision 235). *Proposed:* the 10% floor
   holds the maximum too, so a cut stops at 10. *(Building it moves Decision 235's `modFloor` for SAN from 1
   to 10: a numbered decision in the W134 order.)*
3. ✅ **A Disadvantage taken in play.** `0300` says only cyberware lowers Maximum SAN in play; the sheet cuts it
   for a Disadvantage held at any time (one an Admin adds after lock, say). *Proposed:* a held Disadvantage's
   cut is part of the character wherever it was taken, as at creation, and `0300`'s line is about what
   happens to you, not what you are.

*To respect:* Minor Insanity from a band is a band effect, not a held Disadvantage: it doesn't lower SAN
again (`0540` says so, and P20a's cut must not fire for it) and leaves when SAN climbs out. A charge lost to
a break joins `spellcraftRules.charging`'s break text. Severity buttons and recovery go through `commit()`
like every SAN change. Maximum SAN from chrome is W90's, with the install it reads.

**W162 — Parry's bonuses reach Martial Arts.** *Ken + Claude, from moving the mirror to 2026-11-15 · 💡 · Content · raised 2026-11-16*\
**Plan:** none yet

`0530` now rolls a Parry on "Melee/Martial Arts" with a handheld weapon of either skill (it was Melee alone). Two grants that mean "on a Parry" still name
Melee only: Preternatural Speed's +2 "on defensive actions (Dodge and Parry)" (`skills: ["dodge", "melee"]`) and a once-per-encounter 1d4 kicker "on a
Defensive Action (such as Dodge or Parry)". A Martial Arts character's Parry misses both. Adding `martial-arts` to each would also show them on Martial Arts
attack checks (the `whenText` says when), as it already does on Melee's.
*To respect:* a computed value moves, so `gamedataVersion` (Decision 68). Ask Deighton first whether the bonuses follow the Parry or stay with Melee.

### Advantages & Disadvantages

Most of these came from P18's sign-off (2026-10-16), with Deighton's words in
[`reference/rulings-2026-10-16.md`](reference/rulings-2026-10-16.md).

**W123 — Followers and minions get a sheet of their own.** *Ken, from P18's sign-off · 💡 · Rule or shape · raised 2026-10-16*\
**Plan:** none yet

Followers/Minion grants a follower or companion per rank, and today they're a name in a text pick. Ken: taking it should open a mini-sheet per follower,
and a new area on the character's sheet to see them. GM mode's cast stat block (Decision 175) is the nearest existing shape.
*To respect:* a save-file shape (schema bump, `migrate()`); the follower's stats are the GM's call ("GM Approval needed"), so the sheet records, never rolls.
*2026-10-16:* Deighton: "we'll need to define what a minion or companion is. Are they controlled by GM or player? are they a combatant? What are their stats/skills?" Those answers come before the sheet.

**W124 — Poverty's debt as a balance you pay into.** *Ken, from P18's sign-off · 💡 · Rule or shape · raised 2026-10-16*\
**Plan:** none yet · **Goes with:** W129

*the motion plan (closed 2026-11-26, its §4, in the archive) set this aside: I2's Milestone beat carries the money once Deighton's rules are built.*

Poverty sets a debt of at least Ç75,000, more each rank, takes half of what the character earns against it, and bars legal gear until it's paid. The
sheet shows none of it. A debt balance beside the Çredits ledger, with "half of income goes to the debt" applied when Çredits come in, would.
*To respect:* the Çredits ledger (`addCredits`, which never refuses a negative balance); **a rules question first:** is rank 1's debt Ç75,000 or Ç95,000 ("at least
Ç75,000 … each Rank raises your outstanding debts by Ç20,000")? Deighton's.
*2026-10-16:* Deighton: a tracker, paid off at each Milestone "until it disappears on its own. Like getting garnished", and owed "to a specific person or corporation" (a text pick, as W126 asks for Contacts). Pairs with W129.

**W125 — Addiction keeps time.** *Ken, from P18's sign-off · 💡 · Rule or shape · raised 2026-10-16*\
**Plan:** none yet

Addiction says how long the character can go without (2 days, 18 hours, 6 hours by rank) and what withdrawal does. Ken: track the time since the last fix,
and raise a flag the player clears by using or by marking the time as passed, as the Vampire's Thirst does for feeding (P17, Decision 223).
*To respect:* the sheet has no clock. Time passes by sessions and by what the player says, so this is a tracker the player advances, not a timer.
Withdrawal's TN and Pain Level effects are P18's table rules until then.
*2026-10-16:* Deighton flagged Addiction to discuss as a whole: "there are a lot of things that relate to Addiction mechanic".

**W126 — Contacts say who they are.** *Ken, from P18's sign-off · 💡 · Content · raised 2026-10-16*\
**Plan:** none yet

Contacts (Major) and Contacts (Minor) have no pick, so the player can't write down who the contact is. A text pick per rank, like Followers' and
Enemies', would let the sheet show "Minor Contacts: Rook (fence), Vee (LINK hacker)".
*To respect:* Decision 77's picks (`type: "text"`, `perRank`); the Character tab's cards already show picks (`selHtml`). `gamedataVersion` per 68.

**W129 — Wealthy pays out at each Milestone.** *Deighton and Ken, from P18's sign-off · 💡 · Rule or shape · raised 2026-10-16*\
**Plan:** none yet · **Goes with:** W124

*the motion plan (closed 2026-11-26, its §4, in the archive) set this aside: the payday arrives on I2's Milestone beat once the rule is Deighton's.*

Wealthy grants Ç2,000 a month per rank, and the sheet doesn't track months. Deighton: "I'd love if wealthy paid out at each milestone", and maybe a payday at
every Minor or Major Milestone for everyone ("UBI or your wealthy advantage or something"). Taking a Milestone could add the Çredits through the ledger.
*To respect:* a rules change to the book's monthly income (Deighton's, then 0430's text); `addCredits`; W124 pays Poverty's debt down on the same beat.
Wealthy's starting Ç10,000 is P20's (unanimous: once).

**W130 — Deighton's notes on the Advantages and Disadvantages.** *Deighton, from P18's sign-off · 🔎 · Rule or shape · raised 2026-10-16*\
**Plan:** [crb-catch-up](plans/crb-catch-up.md): a design talk with Deighton, then the book, then the data

Signing off P18's effects, Deighton left proposals on entries that work poorly as written: Favored Skill (take the higher result), Nine Lives (spend a life to
pass a Death Save), Snatch (deflect, not catch, a bullet), True Faith (12 rounds is too long), Unshakeable (Surprise only grants +1), Medium (needs a
mechanical benefit), Favors (from a named person), Fanatic (MAG Skill Checks −1?), Gullible (a contested Deception at −2?), Hemophiliac (the Bleeding
condition's numbers), Age (MOB out of its caps; how it meets Werewolves and Vampires), Ghost TAG ("corporate AI"), Dream Walker (range). Each is in his
words in `reference/rulings-2026-10-16.md`.
*To respect:* rules changes, so a design talk first, then the book (`crb-catch-up.md`), then the data and P18's tags in one pass each. Age's MOB bears
on P20's stat caps: ask before P20 is written.

**W177 — A player removes Burned once it's paid off, without Admin mode.** *Ken, from the Sheet Help Read, 2026-11-24 · 💡 · Rule or shape*\
**Plan:** none yet

Once a Burned character earns CRANK rep back to 0, the sheet says "Burned is paid off. Remove it on Admin." (`resources.crank.paidOffText` and `sheetGuide.lines.burnedRemove`). Today a held Disadvantage comes off only on the Admin tab, which needs Admin mode, so a player clearing a debt the book says they've cleared has to switch into the GM's correction mode. Ken wants it removable without Admin mode. Decision 296 rejected the engine removing Burned on its own ("the engine never edits what a player holds") but never ruled on a player's own Remove button, so this is a new player-facing behaviour: a decision, and CRANK's rules are Scott's. *To respect:* the start rep written at the lock stays (296), removing Burned moves no rep, and it's one `commit()` with an Undo. `burnedRemove`'s line changes with it.

### Loadout & catalog

**W69 — Gear that changes what you can do while you wear it.** *Ken, from Deighton · ⏭ · Rule or shape · raised 2026-10-08 · answered by Deighton 2026-10-10*\
**Plan:** set aside by [loadout-and-gear-v2 §4](plans/loadout-and-gear-v2.md): L1 and L3 built the worn half (PR #252, PR #257: `plans/archive/loadout-and-gear/L3-worn-modifiers.md`); the suit half (was L7, Powered Armor's enhancements, PA5–PA8 answered) left the plan 2026-11-15 with vehicles, since a suit is one. It follows W91, whose shelved order is `plans/archive/loadout-and-gear/L6-vehicles.md` · **Goes with:** W91

Deighton's ask: powered armor worn over the body should show its bonuses where
they land. Armor giving +5 to BOD skills and damage should raise Melee and
Martial Arts while it's checked as worn, **without touching the BOD bonus**,
because it reinforces the body for a while rather than changing it. The same
goes for REF, MOB and the rest. Today a worn piece answers a hit and nothing
else; a bonus it prints is text the player applies by hand.
*L1 (PR #252) typed the 12 handguns and SMGs Ballistic and flagged the 10 weapons the book doesn't type (F48); the three grenades that deal no damage stay untyped.*
**Ken's reading (2026-10-08):** a piece of gear or armor carries **modifiers**
that apply only while it's worn, to **stats, skills, weapons and powers**.
Weapons are addressed by class, **ranged or melee** and **kinetic or energy**,
so a modifier can read "+2 ACC to ranged weapons" or "+2 damage to energy
weapons". **A third address, from the first playtest (Brogan, 2026-10-10):**
by weapon **feature**, so SMARTLink Gloves (`smartlink-gloves`, "+2 ACC when
using SMARTLink-compatible weapons", in the catalog today as a note) reaches
only weapons whose `features` carry `SMART Link`. Modifiers are **never negative**. A skill modifier adds **ranks
only**: an untrained skill gets the ranks but not its Synergy. A power
modifier applies only to a power held at **rank 1 or more**, so +2 Evocation
on a Professional does nothing.
*Later, not in the first cut:* gear that **grants a power** while worn, and
modifiers on **stunts**.
*To respect:* constraint 7, store inputs: the modifier lives on the catalog
entry (or the custom row), "worn" is the stored input, and every number it
moves is computed, never written to the character. Constraint 6 for any new
catalog key. **Deighton answered the open questions (2026-10-10, `reference/rulings-2026-10-10.md`
Q12–Q16):** a stat modifier reaches that stat's **skill checks and damage
only**, never Health Levels or TOL; two pieces' modifiers to one target
**stack**; **Electric and Burning count as energy**; a worn bonus **can pass
10**; and **Powered Armor is a vehicle** (W91), not a worn piece. What's left
is data work: "kinetic or energy" reads `damageType`, which only 29 of the 54
weapons carry today (`Normal`, `Ballistic`, `Electric`, `Energy`, `Burning`),
so the rest need one. Prices
and caps (`ipCost`, `canBoost`) must keep reading the rank without the worn
bonus, or taking armor off would change what the next rank costs.

**W91 — Vehicles you can buy and own, Powered Armor among them.** *Ken, from Brogan · 🔎 · Content, then Rule or shape · raised 2026-10-10*\
**Plan:** set aside by [loadout-and-gear-v2 §4](plans/loadout-and-gear-v2.md) on 2026-11-15 (Ken): it waits on Deighton's vehicle follow-ups. Its shelved order is `plans/archive/loadout-and-gear/L6-vehicles.md` (was sheet-wishlist's P14), to be re-pre-flighted against `main` if it's revived · **Goes with:** W69, W90

There are no vehicles in the app: only the Pilot skill and Machindo. `0460`
has the chapter: **Grounders** and **Jumpers** (Seats, PROT, RES, INT, Speed,
Mods, Availability, Cost), **Vehicle Armor Kits**, **Powered Armor** and **Mech
Suits**. The first cut is a vehicle catalog in Loadout's picker
(`openCatalog` takes a new `kind`, Decision 118) and an owned vehicle on
Loadout that reads like a catalog line. *Later:* a vehicle's own damage
(Integrity, Systems, the Integrity Check and the System Failure table) and its
mounted weapons.
*To respect:* constraint 6 for every new id, `gamedataVersion` per Decision 68.
An owned vehicle is a save-file shape change. Powered Armor is worn and
amplifies the body (`0460`: the pilot uses their own combat skills), so it's
a question between this entry and W69. **Deighton ruled (2026-10-10, `reference/rulings-2026-10-10.md`
Q16): Powered Armor is a vehicle, with its own Integrity**, so it's this
entry's. One MD of Massive damage is 10 Integrity off it, or 1 Health Level to
the wearer once it gets through (Q6).

**W108 — Magazines sized by the weapon, and combining part-used ones.** *Ken · 💡 · Rule or shape · raised 2026-10-15 with P9b's PQ3 · wants thinking time*\
**Plan:** set aside by [loadout-and-gear-v2 §4](plans/loadout-and-gear-v2.md): starts with Ken's CRB change to how magazines fit

Gear sells rounds by the magazine and Weapon Type, so one Rifle Rounds magazine fills a
3+1 VR-50 "Verdict" or a 30+1 AR-9X (Decision 145). P9b keeps a part-used magazine
with its count, which puts the simplification in view: 18 rounds out of an AR load 4
into the Verdict and leave 14 in the magazine. Ken: it breaks immersion. A magazine
that belongs to a weapon (or a capacity) would read truer.
*To respect:* it changes what a bought magazine is, so it starts with the CRB: Gear
would price magazines per weapon, or say they fit by capacity. 145's *Revisit if*
already names it ("a weapon takes a magazine another of its type can't").
**Combining part-used magazines** (Ken, the same day): two Rifle mags of 18 and 6
into one. It belongs here, not as its own wish, because "full" has no meaning
until a magazine has a size. Today any whole magazine fills any weapon of its
type, so a combined one could be called whole at any count. Questions to settle
first: what size a combined magazine is; whether specialty rounds can be combined
with standard ones (they can't share a magazine's tags); and whether it costs an
action at the table. P9b leaves merging out of scope (its §7).

### Cybernetics

The Cyborg archetype was cut, and cybernetics are gear, Professionals only
(W90). Everything here waits on that design, and on F6. F19, the install cost, is answered by the book
(`0300`, `0550`: the part's SAN cost off Maximum SAN, closed 2026-12-03).

**W61 — A retired archetype folds its characters into Custom.** *Ken · 🔎 · raised 2026-10-01 with the Cyborg cut; Rule or shape*\
**Plan:** set aside by [loadout-and-gear-v2 §4](plans/loadout-and-gear-v2.md): waits on the cybernetics design (F6), with W90 · **Goes with:** W90

The team has cut the Cyborg (`plans/crb-catch-up.md`), and an id can never
just be deleted (constraint 6). Today a removed archetype leaves a character
on an orphan that `versionCheck` reports and every reader has to step around.
Ken's idea: the Custom archetype's write-in fields can hold an orphaned
character, so make that the endpoint for **any** archetype that's removed or
reshaped out from under its players. It shouldn't happen often, but it's
cheap hardening against it.

*The shape Claude proposed.* A data key on the archetype, e.g.
`"retired": { "into": "custom" }`, and not an id check in `migrate()`
(Decision 135 bans archetype ids in code). On load, a character on a retired
archetype gets the archetype's name, summary, classification, baseline traits,
vulnerabilities and powers copied into `archetypeChoices.writeIn` and
`powers`. Then it switches to Custom, a notice says what happened and to see
the GM, and the journal records it. This is triggered by the game data, not
the save-file schema, so it's a load-time conversion beside `migrate()`, not
a schema step, and it has to be safe to run twice. The cousin pattern is
Decision 143's `retired` armor upgrade, which still works but isn't offered.
That's the other option to weigh: **retire in place** (the archetype keeps
working for those who have it and just can't be picked) vs. **fold into
Custom** (its rules are gone, so the character shouldn't keep running on
them).

*Caveats to relitigate before building:*
1. **Computed bonuses vanish silently.** Constraint 7 means an archetype's
   bonuses aren't stored on the character; they're computed from its data.
   Fold a character into Custom and anything the archetype computed is gone:
   an Arcanist's TOL bonus and focus-stat bonus, a Professional's Focused
   Skill price and starting-cap bonus, Natural Advantages' free ranks, a
   Werewolf's SFR and RoU. The conversion either writes them down first (as
   Adjustments or trait text) or names each one the player is losing.
2. **Panels without a Custom twin.** Custom has no `table` panel, so an
   archetype's table rows (Cyborg's Installed Cybernetics) would have to
   become trait text or notes. Trackers with no matching mechanic
   (Cyborg's Tolerance Load) have no home; Custom's "magic" box means TOL
   Spent and the Cascade, which is the wrong fit.
3. **Choices that only made sense inside the archetype**: a specialization
   pick, focus allocations, Disciplines. Each becomes text, or is dropped
   with a note.
4. **It's one way.** A converted file that's saved stays Custom, even if the
   archetype later returns.
5. **Custom is a holding pen, not always the destination.** A chromed ex-Cyborg
   really belongs on the Professional with cybernetics, and the subtype is the
   player's and GM's pick, not something a migration can guess. The notice
   has to say "your GM rebuilds this in Admin", not imply the job is done.
6. **Is it a rescue or insurance?** The wizard lets a player pick Cyborg today
   (with a warning), and the Cyborg has no content, so a saved one holds at
   most table rows and a tracker count. Ask whether anyone has one. Either way
   it's worth having for Vampire and Werewolf, both still draft.

*To respect:* constraints 6–8 and 10 (the conversion runs on untrusted files
and must stay total), Decision 135, Decision 153's write-in shape, and
Decision 152 (the folded character keeps its classification, so what it may
buy doesn't change under it). Lands with the Cyborg's retirement, which needs
its own numbered decision.

**W90 — Cybernetics.** *Ken, from Brogan; rewritten 2026-10-22 with Deighton's system · 🔎 · Rule or shape · raised 2026-10-10 · needs its own plan; Deighton for the questions below*\
**Plan:** set aside by [loadout-and-gear-v2 §4](plans/loadout-and-gear-v2.md): waits on the cybernetics design (F6) and Deighton's six questions; it needs a plan of its own. Its hand cyberware joins the natural group as loadout-and-gear-v2 L10, after that plan · **Goes with:** W61, W91, W127, W134
*Natural weapons (L4, Decision 290):* cyberware on the hands is a natural weapon by the 2026-11-12 ruling, so it joins the natural group through a data `kind`, and a worn melee bonus already reaches it. The tri-claws' ladder is +3 / +6 / +8 (the +12 → +8 change), and stacking adds to BOD once.

Playtesters want chrome, and as of 2026-10-22 there is something to build from. The Cyborg archetype was
cut (STATE §3); cybernetics are **gear, Professionals only**, and the **Enforcer is the cybernetics
Professional**, confirmed for the MVP by the Q4 scope freeze (`APPROVED_Q4_Scope_Freeze`). Deighton's
system is accepted in principle (Ken), and two documents carry it in `private/crb/`:

- **`Cybernetics_Systems`** — the rules. Every system runs through a **Neurocybernetic Interpreter (NCI)**
  with four functions: an **EM Sheath** (blocks a number of EMP hazards, back 1 an hour), **Auxiliary
  Power** (a reservoir that stands in for TOL once Exhaustion takes it to 0), a **Firewall** (opposed
  against Hijack) and a **Neurostatic Buffer** (adds to the System Failure check). Powered systems cost
  **Energy** (NRG): a weapon draws on TOL until the round resets, a defense commits it until released, and
  each point past TOL is Exhaustion. **System Failure** is a d100 Breaker Check against Sanity, with an
  eight-row table from "no penalty" to "incapacitated 1d4 rounds".
- **`Cybernetics_Worksheet_v2`** — the data. Seven NCI models in five classes (Raptor Z4, Class II, 2,000Ç,
  to the X-127 Viper, Class V, 10,800Ç) with Efficiency Bonus, Load Capacity, Buffer, Firewall and EMP
  Resistance; about 80 parts as Augmentations, Features, Implants, Mods and Replacements, each with a
  **Sanity cost**, Energy, Mod Slots, bonuses, vulnerabilities and a price; cyber weapons and defenses;
  and the chems. Its hidden "Cyber Sheet Baseline" sheet sketches a sheet: NCI block, a body map, augmented
  stats, cyber weapons.

What it would give the sheet: an **NCI** card (class, Energy = TOL + its bonus, EMP resist, Firewall,
Buffer, Load used of Load Capacity), cybernetics as **loadout rows** with a location and their mods,
their bonuses through `grants` like any trait (a +3 BOD, Natural Armor, a Skill bonus, Take 8), cyber
weapons on Main's attacks, an Energy tracker beside TOL, and **System Failure** as a roll with its table.
Installing a part lowers **Maximum SAN** by its cost (`0300` › Sanity; removing it or IP brings the ceiling
back, `0550` › Sanity), which answered F19 (closed 2026-12-03) and gives W127 (Cyber-Prophetical) and Cyber Allergy something to read. The Enforcer's Duty Grade
(Interpreter: a free NCI; Hardwired: a 1d4 kicker when a system does the work) waits on this too.
Hardened (the Enforcer's Duty Grade) is text until an Enforcer can be made to resist EMP; then it's a
choice on that check. Issued Hardware, which `0412` leaves as a placeholder, is added here when it's written (YQ3).

**Questions for Deighton before a plan** (the two documents disagree, or the worksheet is mid-edit):
1. **The NCI's numbers.** The rules name EM Sheath, Auxiliary Power, Firewall and Buffer; the NCI list
   has Efficiency Bonus, Load Capacity, Buffer, Firewall and EMP Resistance, and no Auxiliary Power.
   Is Efficiency Bonus the "NCI bonus" Energy adds (the Enforcer's Interpreter) and the "Power Core"?
   Is EMP Resistance (+10 to +35) the EM Sheath's count, or a percentage?
2. **What a Load Capacity counts.** The worksheet lists four options (parts only; parts and mods; a points
   pool; replacements 3, augments 2, implants 1) and picks none.
3. **Which list is the rules.** The visible Cybertech sheet and the hidden catalog disagree part by part
   (Gyro Stabilizers Take 5 or Take 8; TriClaws 12 + BOD or +12; Thunder Plugs against Stun or Daze;
   Muscle Fiber Reinforcement's mod slots blank; Wrist Rockets 5 or 10 a burst). Several bonuses use words
   the book doesn't (HP, "HTH Damage", "Death save", "Fragmentation" as a Condition).
4. **Sanity cost as dice.** Many parts cost 1d4 or 1d6 Sanity: rolled once at install, and is it points
   or percent of the 10–95% SAN scale?
5. **Exhaustion's recovery.** "It takes 1 per point of TOL for fully recover": 1 what?
6. **Stat bonuses past the cap.** +3 BOD and +3 REF parts: do they push past 10, and do they count for
   Required Stats and Focus caps?

*To respect:* store inputs, compute everything else (constraint 7): a part is a catalog reference on a
loadout row, never its bonuses copied in. Ids are immutable (constraint 6), so parts get ids before
anything ships. **Sequence after loadout-and-gear's L6 (archived)** (vehicles, the first new loadout row) and build on its row shape. Retiring
`cyborg` is W61's question and closes F6; the install cost is the book's (F19, closed 2026-12-03). Vampires, Werewolves and Arcanists
can't take chrome. A rules question stays a flag, never a guess in code.

*When `cyborg` retires:* `panelRows` (`src/ui/shared.js`) assigns `ch.panelData[key] = []` while it
draws, so looking at a Cyborg's Loadout saves an empty `augments` (no audit entry, a new changed stamp;
found in S3c's review, PR #270). `augments` is the only `table` panel in the data, so the retirement ends
it, but the write stays for the next one. Make the draw read `ch.panelData[key] || []`, and let the add
handler create the key. Ken chose this over a separate Fix (2026-10-30).

**W127 — Cyber-Prophetical, once cybernetics are gear.** *Ken, from P18's sign-off · 💡 · Rule or shape · raised 2026-10-16*\
**Plan:** set aside by [loadout-and-gear-v2 §4](plans/loadout-and-gear-v2.md): waits on cybernetics as gear, with W90 · **Goes with:** W90

Cyber-Prophetical means no Sanity loss from cybernetics, and the sheet can't apply it until it knows a character has them. When cybernetics are gear with
a Sanity cost, this becomes a computed effect that zeroes it.
*To respect:* the install cost (`0300`: Maximum SAN, by the part's SAN cost; F19, closed 2026-12-03) and Cyber Allergy (no cybernetics at all), which reads the same gear. Waits on cybernetics as gear.

### Custom characters & custom rows

W48–W52 were raised 2026-09-30 while planning the custom archetype
(`plans/archive/custom-archetype.md`), by walking a made-up character through every
step. Each is a place someone might want to write something in that the plan
leaves out on purpose.

**W48 — Natural Armor a custom character writes in, which the hit panel uses.** *Claude · 🔎 · touches F25*\
**Plan:** none yet · **Goes with:** W109

A tough creature's "hide like stone" can be written as a trait, but the hit
resolver won't subtract it. Natural Armor's sources are `grants` on
advantages, Major Milestones and specializations (Decision 104); a written-in
trait has no `grants`. *To respect:* how Natural Armor answers a hit is the
F25 stub, still Deighton's.

**W50 — Stat changes at creation.** *Claude · 💡*\
**Plan:** none yet

*Set aside by the player sheet's plan when it closed (2026-10-24, `plans/archive/sheet-wishlist.md` §4): an idea, not shaped.*

Deighton sets a custom character's stat changes "in the same stroke as
powers", but the Adjustments ledger is only on the sheet, after lock. Fine at a
table where characters lock together; awkward for someone building alone.
*To respect:* a stat change at creation must not read as Stat Points spent.

**W51 — A shapeshifting form toggle for a custom character.** *Claude · 💡*\
**Plan:** none yet

*Set aside by the player sheet's plan when it closed (2026-10-24, `plans/archive/sheet-wishlist.md` §4): an idea, not shaped.*

The Werewolf's form toggle has fixed options from the data. A custom
shapeshifter writes its forms as powers for now; a toggle with options the
player names would put the form on the sheet.

**W52 — Written-in Major Milestones.** *Claude · 💡*\
**Plan:** none yet

*Set aside by the player sheet's plan when it closed (2026-10-24, `plans/archive/sheet-wishlist.md` §4): an idea, not shaped.*

A custom archetype has no Major Milestones of its own; the general Majors are
open to it. The Adjustments ledger covers a GM's custom reward meanwhile.

**W109 — A custom row can opt into what a book row does.** *Ken · 🔎 · Rule or shape · raised 2026-10-15 with P10's PQ7*\
**Plan:** a written-in weapon's part in loadout-and-gear (archived) L2b (`plans/archive/loadout-and-gear/L2b-custom-weapon-fire-and-reload.md`): its fire modes and its reload from carried ammo. The rest is set aside by [loadout-and-gear-v2 §4](plans/loadout-and-gear-v2.md): wider than gear; L2 gave a custom weapon the catalog's fields, and L3's LQ6 kept custom modifiers out · **Goes with:** W48

A written-in spell, piece of gear, weapon or power is text to the engine: the sheet can't
hold a custom Concentration spell (P10's PQ7), and no other custom row can switch on
anything a book row's data switches on. Ken: if a tag changes behaviour, a custom
addition should be able to tick it.
*Claude's read:* few behaviours are tags today. Ammo tags join a weapon's line on Reload
(`ammoTags`), and after P10 `Concentration` makes a spell holdable. Most behaviour lives in
other fields: a weapon's `damageType`, a power's `grants` (Natural Armor), a magazine's
`reload`. So the shape is "a custom row offers, per kind, the switches the engine reads
for that kind", not free-form tags. A tag that does nothing would look as if it did.
*To respect:*
- **The list comes from the data, never code.** A behaviour tag is declared in its
  glossary (e.g. `behaviour: true`, with the kinds it applies to), and the custom form
  offers exactly those (Decision 135: a data field is read by code, or it's text).
- **A saved tag is an id.** Once a character file stores `"Concentration"` on a custom
  row, renaming that tag breaks the file (constraint 6), so behaviour tags need ids
  separate from their display names.
- **The engine stays total** (constraint 8): a custom row with a junk tag reads as
  untagged, and `migrate` keeps only strings.
- **Balance is the table's.** A custom weapon ticking AP is the GM's call, as its damage
  already is.

Start with the kinds that already have a behaviour tag (spells after P10, ammunition),
then grow the list kind by kind as each behaviour is made data-driven.

### Files, tabs & the hosted site

**W63 — The hosted sheet is a demo; the full game is a pack you slot in.** *Ken · 🔎 · Rule or shape · raised 2026-10-04 · reopens GQ10 in part*\
**Plan:** none yet

*Set aside by the player sheet's plan when it closed (2026-10-24, `plans/archive/sheet-wishlist.md` §4): waits on Ken: which slice is free.*

Today `charactersheet.shadowsrpg.com` is the whole sheet: every archetype,
the full catalog, all of it, free. Ken wants the live site to be a **demo**: a
real taste of Shadows and its data that everyone gets, with the full CRB
content arriving as a file the player adds to unlock the rest. It is the same
move as GQ10's Codex pack, applied to the core game: the mode and its logic
ship in every build, and a pack supplies the content.
*Settled with Ken, 2026-10-04:*
- **A slice is free.** The demo carries a limited set of archetypes and data,
  not the whole book. The player builds and plays **one real character**
  through the whole wizard and sheet, with save and export working.
- **Demo characters carry over.** A character made in the demo stays valid
  once the pack is added. IDs are immutable (constraint 6), so this holds if
  the demo's data is a strict subset of the full data, and a test should
  prove it (every demo id exists in the full data).
- **The unlock is the same `.shadows-pack.json` as the Codex.** One pack
  mechanism, imported once, checked like any untrusted file (Decision 124).
  The CRB is a core pack and the Codex is a GM pack. The file is built from
  `private/` (Decision 167).
*What the shape has to respect, as Claude sees it:*
- **GQ10 changes in part.** It says "core player content stays free in the
  sheet, Vampire and Werewolf included," and that the repo stays public "as a
  matter of trust." Taking this up means a numbered decision that narrows
  GQ10 and marks it superseded in part. It must also say which archetypes
  are in the slice. That is a content call (Ken, and Deighton for what the
  demo shows of the rules), not an engineering one.
- **The "slice" is the hard design question.** Candidate cuts: a few
  archetypes, or all archetypes with trimmed catalogs, or the full rules with
  a character cap. Each decides what a demo player can miss. This is the
  first thing to settle, because the data split follows from it.
- **The app must still make no network request** (constraint 1, Decision
  137). The pack is a file the player adds, never a fetch. The site and the
  offline file both work the same way: demo until a pack is slotted in.
- **One app, one version history.** Same reasoning as GQ10's rejection of two
  builds. The demo is the data subset, not a second codebase. `gamedataVersion`
  moves with the data a character can observe (Decision 68), and a pack
  carries its own content version.
- **The engine is total** (constraint 8). A character that references an id
  the loaded data lacks (a full character opened in a demo, or a pack removed
  afterwards) must not throw. It should open read-only or say plainly what's
  missing, in tool voice. Same rule for a pack older than the character.
- **Repo vs. protection.** This repo is public, so the demo is a **trust and
  product line, not DRM**: anyone can read the data from the source. Say so
  in the decision, so nobody later treats it as access control. The CRB text
  itself is in `private/` and stays out of the public tree already. Whether
  the *game data* (370KB of descriptions and rules text in `shadows-data.js`)
  also moves into the pack is part of the slice question.
- **How the full pack reaches people** (Patreon, a store, handed out, free
  for backers) and whether it is paid is Ken's and Deighton's, and not an app
  question. The app only needs a good "add your pack" moment (W62's loading
  screen fits) and an honest demo state.
- **Voice.** The demo's framing ("you're seeing a slice of NYTE City") is
  player copy and gets a voice pass (`VOICE-APP.md`). It is data in
  `appCopy`, and it never narrates build state (constraint 9).
- **The pack's gate is shared work.** S9 of `plans/archive/gm-mode.md` built the
  pack shape, gate, storage key and import. Build the demo after that, or
  with it, so there is one pack mechanism.
*Open for whoever picks it up:* the slice (which archetypes, which catalogs);
whether the demo is also a quickstart path (a guided first character) or
just a trimmed sheet; what the Home screen says before a pack is slotted
in; whether a pack can be removed, and what that does to characters that
use it.

**W138 — Shadows accounts: sign in with Discord, open your sheets anywhere, join a table.** *Ken · 🔎 · Rule or shape · raised 2026-10-28*\
**Plan:** [accounts-and-sync](plans/accounts-and-sync.md), after GM mode's plan is done

A player's characters live in one browser. Moving to another computer means
exporting a file and carrying it over, and handing a sheet to the GM is the
same file passed around. The wish: sign in with Discord (storing only an id
and a name), keep characters and tables online so any browser can open them,
and join a GM's table with the account, so a seat takes the sheet directly.
It carries W29's stages 2–3. *It must respect:* constraint 1 (the folder copy
never needs it, and can't sign in), the player owning the character, and
`migrate()` as the gate on every copy that comes down.

### GM mode

W29 is the whole of GM mode. The rest are Ken's notes from playing with the
build (switched off) and from its work orders. Each sits alongside W29's plan,
not inside it, until a work order picks it up.

**W29 — A GM mode: link to the table's characters, read them, leave notes.** *Ken · 🔎 · raised 2026-09-24*\
**Plan:** [accounts-and-sync](plans/accounts-and-sync.md)'s N4–N5, for live sync (stages 2–3). The file-based stage and the toolkit were GM mode's two plans, both closed and in `plans/archive/` (`gm-mode.md`, S1–S21, and `gm-mode-next.md`, S22–S31); what they left is W183–W185 and the other wishes in this section

Raised 2026-09-24, at the end of the whole-app audit. Today a GM who wants a
player's HP, Conditions or loadout asks for it, or collects exported files by
hand. The wish: the GM links up with the characters at the table, sees their
data without asking, and can put notes onto a character's sheet.

*What already points this way.*
- **Identity.** Every character has a permanent NYTE City intake number (Decision 128).
- **What gets synced.** A character stores only inputs (constraint 7), and every change
  is already a small structural patch in the audit trail (Decisions 48–49). Those
  patches are exactly what a sync layer sends.
- **One engine on both ends.** The engine is pure and never touches the DOM
  (constraint 5), so a server could run the same code to check and compute.
- **The gate.** `migrate()` already treats every file as untrusted (Decision 124). A
  server would run the same gate on everything it accepts.

*What it must respect.*
- **Constraint 1.** The sheet keeps working from `file://` with no server. Linking is
  an extra that needs a network, never a requirement.
- **The player owns the character.** The GM doesn't edit it. GM writes are *notes*
  and *suggestions* ("take 12 Ballistic to the torso") that the player accepts, and an
  accepted one becomes an ordinary undoable action on the player's own sheet. That
  also avoids the hard problem of two people editing one sheet.
- **The intake number is a name, not a key.** It's printed on paper. Access comes from
  joining a table, never from knowing a number.
- **Consent and privacy.** Joining a table is what lets the GM see a sheet, and
  leaving stops it. Player data on a server means someone owns the hosting, the
  cost and how long it's kept.

*A skeleton, cheapest first.*
1. **No server.** With the roster (Decision 141), a GM's browser holds several characters
   read-only, imported from the players' exports and refreshed by re-importing (a
   newer copy of the same intake number just updates; Decision 128's rule). GM
   notes go back as a small "dispatch" file a player imports into a *From your GM*
   inbox. Most of the value, with no infrastructure.
2. **Live, read-only.** A table service. A player's sheet pushes its latest snapshot,
   and the GM's view subscribes.
3. **Two-way, player-approved.** GM notes and suggested changes are pushed to the
   player's sheet and accepted or declined there.
4. **The GM toolkit on top:** initiative, one hit applied to several characters,
   encounter state. That's Scott's area, so his design as much as the app's.

For stages 2–3, the API is roughly:
```
POST   /tables                           GM creates a table        → { tableId, joinCode }
POST   /tables/:t/seats                  player joins: code + a character snapshot → { seatToken }
GET    /tables/:t/characters             GM: every seated character, latest snapshot + revision
PUT    /characters/:intake               player: new snapshot { rev, character }, or the patches since rev
GET    /tables/:t/events                 live stream (SSE or WebSocket): { intake, rev } changed
POST   /characters/:intake/notes         GM: { text, visibility: "player" | "gm-only" }
POST   /characters/:intake/suggestions   GM: { label, patch } → the player accepts or declines
DELETE /tables/:t/seats/:intake          player leaves; the GM's copy goes with them
```
It can stay small: one serverless function and one store per table (Cloudflare
Workers with Durable Objects, or a hosted realtime database). Players join with
a code or a QR at the table; accounts can wait.

*Before anything is built:* who hosts and pays; whether stage 1 is enough on its
own; how long player data is kept; and whether this is the character sheet's
job or the GM toolkit's.

**W68 — How well a cast member knows each of the crew: a face, a regular, a name.** *Ken · 💡 · Rule or shape · raised 2026-10-07 in W29 S10c's order*\
**Plan:** none yet

*GM mode's next plan (closed 2026-12-03, `plans/archive/gm-mode-next.md`) asked this as GQ31 in S28's order, and Ken took the default: not built.*

A GM's hint for the scene: does Dez half-recognise Rook ("you look familiar"),
know them by sight ("I know you"), or know their name ("hey there, Rook")?
Nothing records it today. S10c's wrap-up writes a *fought* interaction with
every PC in the room as its crew, so *Who knows what* already lists who has
crossed paths with whom, and how often. A GM can read the first two levels
off that list.
*The idea in two parts.* **Seen them** is derived: a count of the
interactions a member and a crew name share (fights, words, favours), shown
as a hint on the member's page and in *Who knows what*, and never stored
(constraint 7). **Knows their name** can't be counted, because one meeting can
give it away and ten might not. It's a fact the GM records, as an interaction
kind (*learned their name*) or a mark on the interaction that gave it away.
*To respect:* Decision 177 (interactions are the history; no second place for
the same sentence), 179 (*Who knows what*). No player rule is about being
recognised: CRANK rep (169) is standing on the platform, and the Reputation
advantage (`0430`/`0432`) now only sets starting CRANK rep; its old "people
occasionally recognize you" line is gone (checked 2026-11-19, S28's GQ31). Crew are
typed names, read as the seat that answers to them (Decision 254).

**W146 — The dispatch: a GM sends a player changes to accept.** *Ken, from re-vetting GM mode's plan · 💡 · Rule or shape · raised 2026-11-06*\
**Plan:** none yet

The first GM-mode plan's S2 (a dispatch file, and the player's inbox where each item is Accepted or Declined, as an undoable
change), S4 (GM writes: a note to a player, the composer, reconciliation on re-import) and S13's handouts. They are drafted in
`plans/archive/gm-mode.md` §4d and §6, and were shelved when GQ20 found hand entry works at Scott's and Deighton's tables.
Build it only if hand entry drifts, or when live sync starts: [accounts-and-sync](plans/accounts-and-sync.md)'s N5 carries
dispatches to a player's inbox, posted instead of saved, and builds on this. Its open question is GQ3 (one file per table).

**W150 — Help's polish: the foot links, an A–Z jump in Every word, a stronger heading.** *Claude, from S31's re-critique (PR #323), 2026-11-12; Ken: one W item · 💡 · Fix*\
**Plan:** none yet

*The help-on-the-sheet plan (closed 2026-11-25) built the rest: K1 (0.70.0) the foot's switches on a phone, K2 (0.71.0) the A–Z jump and filter in Every word, and K4 (0.75.0) Help's heading, tabs and Close held at the panel's top. Left: whether the heading itself is strong enough, checked in the app against K4's head before it closes.*

Not planned: best done after Deighton's read of Help's words (S31, GQ39) is in, since his answers may move the copy these sit around. S31's Help panel works, and its review found three things that read poorly. On a phone the foot (A night at the table, Every word,
Keys and the Guide lines switch) is about 530px below the fold, so a GM has to scroll the whole page's help to reach the one link
they came for. **Every word** is 43 terms in one A–Z list with no jump to a letter. And the panel's heading is the page's name in small
mono caps, which is weak next to the page's own title. *To respect:* the words stay in `gmGuide` (Decision 278), the panel never
traps focus (166), and the column keeps 258's 20rem card floor.

**W151 — A new thread is always in reach.** *Ken, from the Sessions tab's layout pass, 2026-11-12 · 💡 · Rule or shape*\
**Plan:** none yet

On Sessions, **New thread** is a field below every open thread and the Closed fold, so a GM with a long list scrolls past
all of it to write down the hook a player just raised, mid-scene, which is the moment it has to be quick. Two shapes, not
exclusive: the add field leads the Threads section, or **Jot** (the header's quick note, reachable from every page) gets a
"make it a thread" choice, so a thread is a keystroke away wherever the GM is. The second is the one that fits play first,
prep second. *To respect:* the cast and city keep their add fields at the foot of their lists today, so moving only this one
is a choice to make for every page at once, not one-off; and Jot's note stays a note unless the GM asks otherwise.

**W155 — Stealth reads the light: +1 in Dim, +3 in Dark, +5 in Blind.** *Ken, from E8's review, 2026-11-14 · 🔧 · Content*\
**Plan:** none yet

CRB 0530 (Visibility) gives each light level a Stealth bonus beside its attack penalty: Dim +1, Dark +3, Blind +5. The `visibility` table holds only `attack`, so a Dim or Dark tip says what the light does to an attack and nothing about Stealth. Adding the numbers is a Content change (`gamedataVersion`, Decision 68), and a Stealth check would read them, so it's a rules-and-UI order of its own, not a rider on E8. *To respect:* the numbers come from the CRB mirror, never typed in code (Decision 135), and Night Vision and Night Eyes shift the level a check reads as (Decision 233, 237), so work out which light a Stealth check uses before wiring it.

**W157 — RES reads gone for a scrapped piece in GM mode's seat line and on paper.** *Ken, from E4's order (EQ50), PR #341, 2026-11-14 · 🔧 · Fix*\
**Plan:** [gm-loose-ends](plans/gm-loose-ends.md), order S32

E4 struck RES on the sheet for a body piece at Integrity 0, because the engine already stops applying it (CRB 0460 §Integrity). Two places still print it as a number: GM mode's seat line ("RES +6 · INT 0/10 · Scrap", `gm.js` `seatArmorText`; the compromised case already says "RES is gone", and `smoke-table-seat-fight.test.mjs` pins "· Scrap"), and the printed sheet's RES column (`sheet.js` print view, beside "0 / 10 scrap"). *To respect:* Decisions 191 and 257 (the seat reads the sheet's pipeline), and the print sheet's text-only armour row.

**W173 — The browser's own Print on a table page.** *Ken, from S26 · ⏭ · Fix (UI) · raised 2026-11-19*\
**Plan:** [gm-loose-ends](plans/gm-loose-ends.md), order S32

S26's Print button prints a session, a cast member or an encounter as it reads. The browser's own Print (Ctrl+P, the menu) on a table page still prints `#printSheet`, which is empty or holds the last character printed. It would have to tell a character's print from a table page's. *To respect:* the character's print must not move (Decision 304).

**W179 — The Players tab says whether a character has a piece of gear.** *Deighton via GQ29, from S27's order (GQ89), 2026-11-27 · 💡 · Fix*\
**Plan:** [gm-loose-ends](plans/gm-loose-ends.md), order S32

Deighton's wording in GQ29 was "whether a character has a piece of gear". That is per character, so it isn't on the Reference (which lists what gear *is*, Decision 322); the Players tab holds each seat's sheet. A small read: a line on a seat that names a piece of gear the character carries, found by Find.

**W180 — The Recovery panel's "With Skill" actions.** *Ken + Claude, from the 2026-11-20 mirror audit (GQ92), 2026-11-27 · 💡 · Content*\
**Plan:** none yet

The book's Recovery has *With Skill* actions (Medical: Stop the Bleeding, Treat the Agonized, Stabilize the Dying; Battle Chems) that the Reference's Recovery panel lacks. A gap, not drift (`docs/audits/2026-11-20_reference-and-codex-pack-vs-mirror.md`). A small Content order: new `recoveryRules` data and a panel part in `_refRecovery`.

**W183 — Scott's play report on the live version, and a closing critique.** *Ken, from closing GM mode's next plan (its S22), 2026-12-03 · 💡 · Docs, then whatever it finds*\
**Plan:** none yet · **Goes with:** W184, W185

*Was S22 in GM mode's next plan (closed 2026-12-03, `plans/archive/gm-mode-next.md` §2–§4), where it was meant to come first.*

GM mode changed a lot after Scott last ran a session with it: the at-the-table plan's U1–U5 (Decisions 269–272), then S23–S31
(the leftovers, NPC rules, CRANK, a session's record, Reference+, the cast at a glance, Home's rest, notes with categories and
tags, Help on every page). Nobody has watched a GM run a whole night on what's live. The wish has two halves:
- **Scott runs a session on the live version** (`charactersheet.shadowsrpg.com`) and says what got in the way. He tells Ken when
  it's done; nobody asks him to reopen a page (STATE's standing rule for Scott).
- **A closing critique.** A session re-runs `/impeccable critique` on the Dead Air sample table (`samples/`, how to open it is in
  `CLAUDE.md`). The last plan's scores ran 24 → 25 → 27 → 28 → 28 → 27, and the snapshots are in `.impeccable/critique/`.

*What it decides:* which of this section's wishes matter, and in what order. The ones most likely to move: W146 (the dispatch;
GQ20 says hand entry works, so it's built only if that drifts), W151 (a new thread from Jot), W166–W168 and W170 (S23's
leftovers), and W172 (a jobs board). A report that names something new gets a W of its own.
*To respect:* it's a report, not a build; whatever it finds goes through the usual tiers.

**W184 — Supernatural Orders in the NPC builder.** *Ken, from closing GM mode's next plan (its S12a), 2026-12-03 · 💡 · Content · waits on Scott*\
**Plan:** none yet · **Goes with:** W183, W185

*Was S12a in GM mode's next plan (closed 2026-12-03); first drafted as S12 in `plans/archive/gm-mode.md` §6, "What's left".
S12b, the Site Profiles half, was built (Decisions 250–251).*

A supernatural threat in the Codex has an **Order** as well as an Origin: Vampiric, Therianthropic, Fae, Undead, Spirit,
Elemental, Beast. Each applies a stat modifier during construction (Vampiric REF +1 · BOD +1 · EMP −1, and so on) and opens
with the traits its members share. The cast member's builder offers Origin only today. **GQ17 approved the Orders on
2026-10-10** (Ken), so the rules aren't in question: the source is.
- **Waiting on Scott:** the Orders table, with its Profile and Formation columns, lives only in `WIP_Threat_Codex_v2` (its
  `### Orders`, at the mirror `c99bb58`). It has to move into the mirrored `2610` first. The order's pre-flight checks the
  source folder, not just the mirror, for the table and for the "proposed modifier" heading gone.
- **What it builds** (S12's draft): the seven Orders and their modifiers; the Bound / Changed / Other case rule, whose overlap
  and cap rules are arithmetic the builder can do, and whose −2 it flags for the GM as v2 says; the ~28 entries' Orders, and
  the lieutenants as roster examples. The shape is meant to be there already (`rules`, `resolution`, `vulnerabilities`,
  `overrides`, clocks), so it should be content. If it needs code, that's a finding about S8's and S9's shape.
- **Rides with it, Scott's too:** GQ5, whether the Origin Matrix's 7 × 8 concept grid is canon and with which origins (default:
  not in the app until it's in the Codex); and approving the fifteen Site Profiles, or saying what changes. Until he does,
  the Threat Codex pack keeps its draft label (`contentVersion`).
*To respect:* the pack is built from `private/` (`npm run codex-pack`), never hand-edited; Decisions 180–182 (packs), 250–251
(Site Profiles), and 293 (TOL and WILL, which an Order's modifier moves).

**W185 — The Codex's Shared Rules and its new card format.** *Ken, from closing GM mode's next plan (its S17), 2026-12-03 · 💡 · Content + shape · waits on Scott*\
**Plan:** none yet · **Goes with:** W183, W184

*Was S17 in GM mode's next plan (closed 2026-12-03); its row is also in `plans/archive/gm-mode.md` §6, "Still to build".*

`WIP_Threat_Codex_v2` has a **Shared Rules** section the cards lean on, and a card format that the mirrored `2612` entries
don't use yet:
- **The rules:** a swarm takes at most 1 from a single-target attack; an NPC parries with the weapon's skill plus its Parry;
  social checks are against Difficulty 15; the Free, Fast and full Action. They'd be a Reference panel beside the others
  (Decision 322's Reference+).
- **The card:** each entry's **Tag line** (Origin, Order and Case: "Street · Therianthropic · Bound", which players can read
  with a Tactics check), **Role line** and **Hook** (one italic line on how to run it), shown on its Threats card.
- **Waiting on Scott:** bringing `2612`'s entries into v2's format. Then the pack builder in `private/` follows first (a Fix
  the size of Y0's), then this order.
- **GQ22 rides with it:** eight trait names on entries aren't in the glossary under that name (the Pointman's *Controlled
  Violence*, *Clear the Room* and *Take the Hit*; *Ghost Roads* and *Terrain Native*; two design notes set in bold;
  *Sanctified Rosary — if carried*), and the entries print *Handgun*, *Rifle* and *SMG* for the skills *Handguns*, *Rifles*
  and *SMGs*. The full question is in `plans/archive/gm-mode.md` §9. Default: the names stay as printed until Scott fixes
  them while he's rewriting the entries, or says they stay.
*To respect:* the Reference reads the pack and the data, never a second copy of the words (322); a Tag line is player-visible
in the fiction, so check it with Scott before the card shows it to anyone but the GM.

### For the designers

**W56 — A tuning bench: change the game's numbers, see what moves, hand back a change request.** *Ken · ⏭ · shaped with Claude 2026-10-01*\
**Plan:** none yet · **Goes with:** W116

*Set aside by the player sheet's plan when it closed (2026-10-24, `plans/archive/sheet-wishlist.md` §4): tooling, best as its own plan.*

Raised 2026-10-01. Today a numeric ruling (LUCK starting at 4, not 2) reaches
the app by Ken relaying it to Claude in a session. `shadows-data.js` is
meant for designers in a text editor (SCHEMA §1), but it's thousands of
lines of JSON, and finding the number is the easy half. The hard half is
what the number touches. The wish is a page Ken, Scott or Deighton opens,
changes numbers on, and exports as something a session then lands.

*The shape.*
- **A bench, not an editor.** It never writes `shadows-data.js`. It exports
  a *change request*: a small file listing each change as
  `{ path, from, to }`, with who proposed it, why, and the `gamedataVersion` it
  was made against. A session lands it as *Content* tier work, with the
  version bump, the changelog line, the CRB cross-check and any flag it closes.
  The tool takes the typing out of the change. Review still happens.
- **Show what moves.** A number on its own is hard to judge, so the bench shows
  what it does to characters. It loads the real engine with no DOM (constraint 5),
  so it can run sample characters (one per archetype at each power level)
  before and after the change, side by side: HP, SAN, LUCK, CP left, whatever
  differs. Deighton then sees "every Street-level character starts with 2 more
  LUCK" and not only `resources.luck.startingValue: 2 → 4`. Without this
  part it's a form over a JSON file. This part is why it's worth building.
- **Only real knobs.** It offers only numbers the engine actually reads. The
  Decision 135 key guard already knows which those are, and the bench should
  use that list and not keep its own. Invariants that look like settings
  (1 Health Level per BOD, Decision 64) aren't offered.
- **Catch prose that goes stale.** Text often repeats a number. A vehicle
  perk spells out "Boosting costs 1 LUCK, Exploding costs 2 LUCK", and SAN's
  description says the cap is 95%. The bench lists every text field that
  quotes a changed number, so the request flags the copy for a voice pass and
  the copy doesn't drift.
- **Lives in `tools/`, never shipped.** It isn't part of the player build or
  `src/`. Like the app it runs from `file://` (classic scripts, export through
  a Blob download), so it can go to Deighton as a folder.

*Settled with Ken, 2026-10-01.*
1. **Numbers only, to start.** Adding or editing advantages, archetypes or
   powers would be a content editor, which is a much bigger tool and a
   separate wish if it's ever wanted.
2. **Not hosted, to start.** It goes out as a folder. A page on the live site
   would always match `main`, so it's worth revisiting, but it would be a
   public page offering to change the rules.
3. **Sign-off stays a conversation.** Ken, Scott and Claude can raise anything
   with Deighton as needed. The request records who proposed each change, and
   the bench doesn't add an approval step.
4. **Ken hands the request to Claude, and a skill lands it.** A new
   `.claude/skills/` runbook (working name `land-a-tuning`), alongside
   `close-a-flag`. It checks the request was made against the current
   `gamedataVersion`, applies each path, and runs the before/after diff to
   decide whether Decision 68 calls for a bump. It goes through the CRB
   cross-check and pins any worked example in `tests/rules.test.mjs`. It
   rewrites or flags the stale prose, closes any flag the change answers,
   writes the changelog line, and runs `verify`. The rules stay in
   `CLAUDE.md`, and the skill only carries the steps. If applying the paths
   turns out to be fiddly, a small script can do that one step.

*Also a review sheet.* The idea came from wanting to hand Deighton the raw
numbers to check. So the bench should be readable as an audit as much as a
place to edit. Each number shows its label, its section and the text that
explains it. A **Confirmed** tick sits beside each one, and it goes out in the
same request file. A request made up only of ticks is a useful result in its
own right: a record of which numbers Deighton has checked, and against which
`gamedataVersion`.

*To respect:* constraints 1, 5 and 6 (an id is never offered for editing).
Decision 68 (a change no character can observe bumps nothing, and the
before/after diff is how you tell). Decision 135. *Change tiers* in
`CLAUDE.md`: a request is input to a Content change and doesn't replace one.
Building the bench itself is tooling no player sees, so it's not *Rule or
shape* work. Choosing how designer changes reach the data is a workflow choice
someone could have made differently, so it probably earns a decision when it
lands.

**W116 — Could anyone but Ken's sessions change the app?** *Claude · 💡 · Docs · raised 2026-10-15*\
**Plan:** none yet · **Goes with:** W56

The process docs are written for Claude sessions, and CLAUDE.md alone is
about 350 lines. "Designers edit these" (`src/data/`) in practice means
Ken's sessions edit them. That may be fine, but it should be chosen, not just
happen. If Scott or Deighton should be able to land a number or a line of
copy themselves, W56's tuning bench is the shape for numbers, and a
one-page "how to change one thing" guide could be the rest.

### The project itself

Ken asked Claude on 2026-10-15 what in the project could cause trouble down
the road, or has drifted from the norm over 200-plus decisions. These came out
of that review (W116 too, under *For the designers*). They're about how the
project is built and run, not what a player sees, except W114. Figures are as
measured that day: about 23k lines of app code, 22k of tests, 13.5k of docs,
and 226 decisions with 83 supersession marks.

**W111 — Archive the decisions that have been wholly superseded.** *Claude, raised by Ken's review · 🔎 · Docs · raised 2026-10-15*\
**Plan:** none yet · **Goes with:** W112

SCHEMA §4 keeps every decision forever, so a cold session pays for dead
entries every time it searches the ledger, and Decision 130's "search before
you propose" gets slower with each one. Entries wholly replaced by a later
decision could move to an archive file under `docs/log/`, leaving SCHEMA with
only the decisions that are true now.
*To respect:* numbers are never reused or renumbered (578 citations in `src/`
point at them). `docs.test.mjs` checks the ledger against INDEX §3 and refuses
a gap, so the archive has to count as part of the ledger, or SCHEMA keeps a
one-line stub per moved entry. Deciding which of those two is the open
question. Superseded *in part* stays in place. INDEX keeps its struck-through
lines, pointing at the archive.

**W112 — Number fewer decisions.** *Claude · 💡 · Docs, process · raised 2026-10-15*\
**Plan:** none yet · **Goes with:** W111

The bar is "a player-facing behaviour someone could reasonably have chosen
otherwise", and nearly every UI tweak clears it. So a card's line spacing can
become a ledger entry, and the entries that govern rules and file shapes get
buried among them. One option: number rules, data and save-file shapes, and
architecture. UI choices would live in the PR and the log, with a decision
only when one is reversed or argued over.
*To respect:* this changes CLAUDE.md's *Decisions* and *Change tiers*
sections and Decision 131, so it is itself a decision, proposed before it's
made. Pairs with W111.

**W113 — Retire guards, not only add them.** *Claude · 💡 · Fix, process · raised 2026-10-15*\
**Plan:** none yet

The tests are about as large as the app (`engine.test.mjs` alone is 8.6k
lines). Every finding that becomes a mutation-tested guard stays forever.
Several test files read `src/` as text and pattern-match it, which checks how
the code is written rather than what it does, so a harmless refactor can
break them. Add a question to the per-batch review: does any guard this batch
touched still protect something, and could a text guard become a behaviour
test?
*To respect:* the guards on CLAUDE.md's hard constraints stay. A `todo` test
is a known defect, never retired to tidy the output.

**W114 — Cap the character's audit log.** *Claude · 🔎 · Rule or shape · raised 2026-10-15*\
**Plan:** none yet

`ch.audit` has no limit. The GM table's log is capped at 500
(`TABLE_AUDIT_MAX`), but a character's grows with every action for the life
of the campaign. The whole file is rewritten to `localStorage` on every
action, and under `file://` Chromium gives every local page one shared
origin, so all characters share one ~5MB quota. A failed save is already
reported to the player, so nothing is lost silently. It's still a wall a long
campaign will hit.
*To respect:* a cap changes how far back undo reaches, so propose it first.
Measure bytes per entry and the size of a long campaign before choosing a
number. Find every reader of `ch.audit`, not only undo. Decision 124 governs
what undo may write. A cap applied on load is a `migrate()` concern.

**W115 — Split the engine into character and table scripts.** *Claude · 💡 · Rule or shape (architecture) · raised 2026-10-15*\
**Plan:** none yet

`src/engine/engine.js` is about 7k lines: character rules, migration, the
audit, and the whole GM table and encounter engine. The no-modules rule
doesn't require one file (the UI is already five classic scripts). Two engine
scripts would give each session a smaller file to hold.
*To respect:* constraints 2, 4 and 5 (classic scripts, fixed order, no DOM).
`tools/build.mjs` and the build tests list the scripts. Tests load the engine
with no DOM, so both halves have to load that way.

**W148 — Read CI on the head commit instead of re-running the suite in review.** *Claude, from Ken on E1a's build · ⏭ · Docs, process · raised 2026-11-11*\
**Plan:** none yet

A work order's PR runs the full suite on one head commit up to four times: the
builder's `npm run verify`, the reviewer's, CI's, and the conductor's before it
tells Ken the PR is ready. The suite is now the slowest part of the loop. CI
already runs it on every push. The reviewer and the conductor could check that
CI is green on the exact head commit (`gh pr checks`, against `headRefOid`)
and run locally only what CI can't: the mutation tests, the dev preview, a
scratch probe of `main`, and the named tests behind each finding
(`node --test --test-name-pattern=…`). The builder still runs `verify` before
each push, since it's the one changing code.
*To respect:* a green check counts only for the commit it ran on, so a nit
the reviewer pushes needs CI again before "Ready to merge". The edit is to
the reviewer prompt in `docs/WORK-ORDERS.md` and the `run-a-work-order`
skill's step 6. CLAUDE.md's "after a change, the full `npm run verify`,
always" stays true of whoever makes the change.

**W163 — The tests read `0431` and `0432`, and the retired chapters leave the mirror.** *Ken + Claude, from moving the mirror to 2026-11-15 · 💡 · Fix · raised 2026-11-16*\
**Plan:** none yet

Five reads in `tests/rules.test.mjs` (the header comment, and the CRB checks near the Advantages, Stealth, Disadvantages and exclusion tests) still open
`0430_Advantages.md` and `0440_Disadvantages.md`, names the book retired when Ken split the chapter on 2026-11-01. The mirror keeps both only for these
tests. Point them at `0432_Advantages.md` and `0431_Disadvantages.md`, check each still finds its text, then Ken removes the two files from Shadows-Private.
*To respect:* the mirror is never edited here; its removal is a Shadows-Private change, and the pointer moves after it.

**W164 — A command that shows which weapon numbers a change moved.** *Ken, from L5b's build · 💡 · Docs, tooling · raised 2026-11-16*\
**Plan:** none yet

L5b's order asked for a fixture diff: every archetype, specialization and form, holding every power plus a knife, a pistol and a grenade, with `naturalAttacks`, `archetypeWeapons` and `weaponLine` read on `origin/main` and on the branch, and the fields that moved listed. The builder wrote it as a throwaway script, and the next order that touches a weapon line would write it again (the [loadout-and-gear-v2](plans/loadout-and-gear-v2.md) follow-ons, L8 to L10, each do). The ask: a tool in `tools/`, beside `phone-check`, that does it (`node tools/weapon-diff.mjs`) and prints which fields moved and in how many cases, with a switch to run the running powers too. It reads `origin/main` through a `git worktree` and loads the engine by `vm`, as `tests/harness.mjs` does, so it needs no `node_modules` in the second tree.
*To respect:* it's a report, not a guard; an order says which moves are expected.

**W165 — An unnamed character seats under its TAG.** *Ken + Claude, from S23's build and review · 💡 · Rule or shape · raised 2026-11-19*\
**Plan:** [gm-loose-ends](plans/gm-loose-ends.md), order S32

A character with no name is a seat called by its raw TAG (`TAG-…`) on the card, the page, Find and Activity. The engine's `seatView.name` falls back to the TAG, and crew-by-name matching reads it, so a relabel in the UI alone would disagree with those. *Ask:* should it read "Unnamed" with the TAG beneath, and does matching keep the TAG? *To respect:* Decision 255 (a seat answers to names).

*Ken's answer, 2026-11-19: build it as W171.*

**W166 — "formula" beside an NPC's TOL and WILL is unexplained.** *Ken + Claude, from S23's build and review · 💡 · Fix · raised 2026-11-19*\
**Plan:** none yet

*Left over from S23 (GM mode's next plan (closed 2026-12-03, `plans/archive/gm-mode-next.md`), §6). Not in S32's loose ends: the copy is the rule's word, so Deighton reads it first.*

Decision 293's note (`formula 12`, `override · formula 12`) has no tip. It wants a tip and its copy, through the voice pass. *To respect:* it is the rule's word, so Deighton reads the copy.

**W167 — A member's read view orders its fields as its form does, and a session's Debrief and Close-out agree.** *Ken + Claude, from S23's build and review · 💡 · Rule or shape · raised 2026-11-19*\
**Plan:** none yet

*Left over from S23 (GM mode's next plan (closed 2026-12-03, `plans/archive/gm-mode-next.md`), §6). Not in S32's loose ends: it reopens Decision 271, so it waits on Ken's ruling on which order wins.*

The read view runs want, pushed, line, clocks, got; the form runs want, got, line, pushed. A session reads Close-out before Debrief and edits Debrief first. Making them agree **reopens Decision 271** (the dossier's order), so it needs a ruling on which order wins.

**W168 — Modal titles are in the display face.** *Ken + Claude, from S23's build and review · 💡 · Fix · raised 2026-11-19*\
**Plan:** none yet

*Left over from S23 (GM mode's next plan (closed 2026-12-03, `plans/archive/gm-mode-next.md`), §6). Not in S32's loose ends: the modal is shared, so it moves the sheet's dialogs too.*

`.modal-head h2` is Cerulean Nights, and DESIGN.md keeps the display face for names and the brand. The modal is shared with the sheet, so a change moves the sheet's dialogs too; it needs its own order.

**W169 — Threats' "Slot in a pack" is software voice.** *Ken + Claude, from S23's build and review · 💡 · Voice · raised 2026-11-19*\
**Plan:** [gm-loose-ends](plans/gm-loose-ends.md), order S32

The empty Threats tab's button says "Slot in a pack". A voice pass (`VOICE-APP.md`).

**W170 — The Tonight strip on a phone: Down on a page's bar, and chips beside a long "Add to encounter".** *Ken + Claude, from S23's build and review · 💡 · Fix · raised 2026-11-19*\
**Plan:** none yet

*Left over from S23 (GM mode's next plan (closed 2026-12-03, `plans/archive/gm-mode-next.md`), §6). Not in S32's loose ends: it waits on Ken's ask, a second row or a shorter Add.*

S23 keeps Down on a tab's own bar at 375px (it fits there). On a page's bar the strip holds a fixed 14rem for the lead and Unexported, and a third chip cut both to stubs (measured at 375px). At 1024px four chips and Back still don't all fit beside Add to encounter, though the button now gives way first (13rem). *Ask:* a second row, or a shorter Add, for a page's bar. *To respect:* Fight first (Ken), Decision 270.

**W171 — An unnamed character's seat reads "<player>'s character", with its TAG beneath.** *Ken, from S23's review · 💡 · Rule or shape · raised 2026-11-19*\
**Plan:** [gm-loose-ends](plans/gm-loose-ends.md), order S32

Today `seatView.name` falls back to the raw TAG. Change it in the engine so the card, the page, Find, Activity and crew-by-name matching all agree on "<player>'s character", the TAG shown beneath it. It's a shape change to what a seat answers to (Decision 255), so it takes a decision and a sweep of every reader of the name. Answers W165.

**W172 — A jobs board: CRANK jobs posted before they run.** *Ken + Claude, from S11b · 💡 · Rule or shape · raised 2026-11-19*\
**Plan:** none yet

*S11b (GM mode's next plan (closed 2026-12-03, `plans/archive/gm-mode-next.md`)) left this as GQ74's default: no board, a contract is a thread.*

A GM who wants to post jobs, see which the crew has taken and keep the ones nobody did could use a board on the Sessions tab. S11b (Decision 302) settles a job at the close-out and keeps no jobs record: a contract is a thread, and Next session lists the open ones. A board would point at the same threads, adding a posted, taken and done state, and who the crew took it for. Worth building if Scott's play (S22) asks for it.

**W178 — Why the sheet tests are slow.** *Ken + Claude, from the faster-verify order (ZQ5), 2026-11-26 · 💡 · Fix*\
**Plan:** none yet

Profile `smoke-sheet-help-lines` (three tests, about 55s each) and the other sheet smoke files: one `boot()` parses the 2.7 MB page in under a second, so the time goes into drawing the sheet again and again. Find what each test redraws, fix the setup without dropping a check, and re-time with `npm run test:time`. Decision 321 split the six slowest files in two as a first cut and left this open.

## 2. Notes for whoever picks these up

- **Next free number: W186.** Everything above is open. What was built is in
  [`log/wishes-granted.md`](log/wishes-granted.md).
- **The primitives worth reusing.** A modal (`openModal`, Decision 111) for
  anything that takes the screen; a popover (`openPopover`, Decision 119)
  for a small panel beside what opened it, which follows the render; the
  catalog browser (`openCatalog`, Decision 118), which takes a new catalog
  as a `kind` with `Engine.catalogLine` reading it; the undo toast, which
  every `commit()` gets for free.
- **One binder per set of controls.** Trackers' vitals controls are bound by
  `bindVitalControls(root)`, so a popover and the page can't drift apart.
  A new place that shows the same controls should call it, not copy it.
- Most of these don't touch rules. If one starts to — e.g. it wants to show a
  computed number the engine doesn't have yet — that part stops and goes to
  Deighton.

**W175 — A site profile's Exposure "Add someone" should pick its crew with buttons too.** *Claude, from S28's build (§7), 2026-11-20 · 💡 · Fix (UI) · raised 2026-11-20*\
**Plan:** [gm-loose-ends](plans/gm-loose-ends.md), order S32

A site profile's Exposure rows (`exposure-names`) still take a crew name as typed text on a datalist, the way a line's Crew did before Decision 310. If the wish is the same one, it is the crew picker (`crewPickHtml`, `bindCrewPick`) over each row's name. S28 left it out on purpose; a row is one name, not a list, so check that before reusing the picker as it is.

**W182 — An old file imported first, then its re-export with its own TAG, makes two copies.** *Claude, from T2's review (PR #420), 2026-11-30; Ken: wishlist it · 💡 · Rule or shape · raised 2026-11-30*\
**Plan:** none yet

The mirror of TQ12. An id-less old file is imported first and stored under its derived TAG (Decision 326). Later a pre-T2 re-export of the same character arrives carrying its own random TAG, and Home or a seat adds it as a second copy with no ask, because the two TAGs differ and nothing compares `created` and name when the file has a TAG. A fix would let a file's own TAG be overridden by a match on `created` and name, which is a rule of its own under Decisions 133 and 141 (a file's TAG is its identity), so it needs a proposal, not a patch.
