# Audit: usability before the first open playtest

**Date:** 2026-12-03 · **Build audited:** `main` at `528a660` (app `0.84.0`)
**Asked for by:** Ken. The first open playtest puts the app in front of many new players and GMs, so the next few
sessions go to making it easy to use and to find things in. **This is documentation only.** Nothing in `src/`,
`tests/` or `tools/` changed. Every fix below waits on its batch; every proposal waits on Ken's yes.

---

## 0. How to read this

**Ids are `PT`_n_** (PT for playtest), registered in `INDEX.md` §2. A, B and C stay with the code audits. They're numbered by surface, not by
section: the wizard is PT1–PT5, the sheet PT6–PT9, GM mode PT10–PT13, and what's held is PT14–PT21.

**The yardstick** is Ken's, written into `../../PRODUCT.md` (*The usability yardstick*) so every Impeccable run reads it:

- **The sheet fades into the background.** *How much HP do I have? How much damage did I just take, and what did it do
  to me? What skill do I use here, and what do I roll?* Each takes a glance, or one tap at most, from anywhere.
- **Character creation serves two players.** The **learner** wants as much explanation as it takes. The **veteran**
  wants the fewest clicks and keystrokes from idea to finished character, and the learner's explanation never blocks
  them.
- **GM mode is play first** (Decision 204's plan): what the GM needs mid-scene is a glance away. For the playtest, the
  GM who has never opened it, with players waiting, is the case that matters.

**Method.** One Impeccable critique per surface, each run as two isolated assessments: a design review that drove the
live app on its own throwaway characters and tables, at desktop and at 375px, counting taps; and the deterministic
detector, in its own tab. The snapshots are the record of each run:

| Surface | Score | P1s | Snapshot |
|---|---|---|---|
| The creation wizard | 25/40 | 3 | `../../.impeccable/critique/2026-12-04T00-10-20Z__src-ui-wizard-js.md` (first run for this target) |
| The play sheet | 24/40 | 3 | `../../.impeccable/critique/2026-12-04T02-26-59Z__src-ui-sheet-js.md` (was 30; the drop is the new yardstick, not regressions) |
| GM mode | 26/40 | 3 | `../../.impeccable/critique/2026-12-04T03-00-37Z__src-ui-gm-js.md` (28 → 27 → 27 → 26 over runs judging different jobs) |

**Every finding was searched against the ledger before it was written here** (Decision 130). Five the critiques raised
are already settled, and are in §4 rather than re-proposed.

**Tier** is CLAUDE.md's. **Before** means Ken put it in the pre-playtest list; **after** means it's held.

---

## 1. Before the playtest: fixes

| Id | Surface | What | Sev | Tier | Command |
|---|---|---|---|---|---|
| `PT1` | Wizard | **Number fields don't select on focus, and overflow clamps silently.** Clicking a stat showing 1 and typing 7 gives 71, clamped to 10, spending 13 points with no word. Fast typing (digit, Tab, digit) lost values in later fields. Fix: select on focus; a short line on a clamp ("Max is 10"); harden the deferred commit | P1 | Fix | harden |
| `PT2` | Wizard | **Stats come before the choice that gives them meaning.** The minimums disclosure on Stats lists Professional subtypes only; an unqualified subtype is pickable and fails afterwards ("4 to fix first") with no way out. Keep the book's step order (Ken). Fix: every archetype's minimums and focus stats on Stats; flag a subtype you don't qualify for before it's picked; a "Raise to meet the minimums" fix in the issue list, reusing `raiseStatsToFloor` | P1 | Fix | clarify, harden |
| `PT3` | Wizard | **No fast path for the veteran.** A Professional build is ~39 clicks and ~67 keys at best; Skills alone is ~50 inputs. Fix: Enter continues on a step with no errors; quick-set chips (0 / 2 / 4 / max) on skill steppers | P2 | Fix | harden |
| `PT4` | Wizard | **Quick minors.** "Choose a Aberration"; Ambidextrous prints its line twice; eight subtype buttons named "Select" and nine combat skills "Choose", with nothing else in their accessible names; `appCopy.expertHint` ("Tap ? to read one") shows with Expert mode off; "No Character Points left" under Add power while 2 remain | P3 | Fix | clarify |
| `PT7` | Sheet | **What a hit did is gone after six seconds.** Take a hit's preview stops at Health Levels; the toast and the Activity Log say "Hit: 20 Ballistic → 17 through". Fix: the preview adds the Pain Level change, its penalty and any Conditions; the toast and the log line carry the same summary ("−17 HP · Pain 1 · Bleeding") | P1 | Fix | clarify |
| `PT8` | Sheet | **What do I roll is a scroll.** On a phone Stealth is 4 screens down Skills, and its "1d10 + 12" is 13px, about its label's size; a spell card shows "TN 7 · TH 1" and never the dice. Fix, keeping every row (Decision 156): a sticky filter on Skills; the check total the largest thing in its row; "Roll 1d10 + N · TN · need" on each spell card; "1d10 + -1" reads "1d10 − 1" | P1 | Fix | typeset, clarify |
| `PT9` | Sheet | **Labels that contradict.** Sanity's "−1 loss" button raises Sanity (rename "Lose 1" / "Regain 1"); Main's Pain card says "Lv 3" while Health says DOWN; an enabled Reload is styled disabled | P2 | Fix | clarify, polish |
| `PT11` | GM mode | **What an NPC rolls isn't on the row.** Rows show toughness, never attacks or skills; the name opens the stat block but looks like text (no hover on touch); the cast page puts the stat block 2–3 scrolls under the narrative. Fix: the row shows its top 2–3 skills and its attack, computed from the block; a visible link; arriving from an encounter lands on the stat block. The pre-flight checks Decisions 188 and 191–192 for the row's contents | P1 | Fix | layout |
| `PT12` | GM mode | **Bugs a first table hits.** A default encounter name is dated tomorrow in an American evening (`encounterTitle` slices the UTC `created`); "Add to encounter: Achterberg's c…" cuts off the name it exists to show (`.tbl-bar` button capped at 13rem); Find ranks a name match under two mentions; the toast after "Add to a new encounter" doesn't link to it; at 375px the header leaves `.brand` 66px, so even "Dead Air" clips, against `DESIGN.md`'s "the prefix drops so the name gets the room" | P2 | Fix | harden |
| `PT13` | Sheet, GM mode | **HP is calm green while hurt.** The sheet's HP stays green at Pain 2; an encounter row's HP is green until Down (`.enc-hp`). Fix: tint HP by Pain Level, one scale on both. And GM mode says **Hit** and **Take** for different things on different rows, while its help names only Hit and Heal: one verb for raw damage, help included | P2 | Fix | clarify, polish |

## 2. Before the playtest: proposals

Each changes a rule, a shape or a behaviour someone could have chosen otherwise, so each is proposed, numbered and
built as a work order (`../WORK-ORDERS.md`). None is a decision until it's numbered.

| Id | What | Sev | Extends or touches | Command |
|---|---|---|---|---|
| `PT5` | **A blank Çredits roll locks as Ç0.** Decision 162's own test (*can the app tell?*) says yes, so a blank roll becomes an error that holds Lock & Export, like a pool left to spend. The roll stays the player's (Decision 11): no roller | P1 | 162 | harden |
| `PT6` | **HP is lost on scroll.** The vitals bar is static and Main has cards instead (Decision 35). Ken's shape: **from 1280px the vitals panel is pinned by default** (Decision 160 made it opt-in and never weighed a default), and **below 1280px a compact sticky strip** (HP · Pain · Luck · SAN, TOL for a caster) sits in the header on every tab, Main included. Open question for the proposal: pinned, do Main's Health and Pain cards still earn their room? (160 rejected hiding the panel on Main, because the page jumps) | P1 | 35, 140, 160, 165 | layout |
| `PT10` | **A new GM can't give an NPC stats from inside a fight.** Without a Threats pack a name-only NPC's row reads "0 taken / Take": no HP ceiling, no Combat Sense, no rolls. The route is Cast → Edit → the full form, on another tab, with players waiting. Ken's shape: **quick stats on the row** from its More: HP, PROT, Combat Sense and one attack line, for any NPC, ad hoc ones included | P1 | 174, 175, 188 | shape, onboard |

## 3. After the playtest

Held by Ken's scope answers. Each still wants doing; the playtest will say how much.

| Id | Surface | What | Tier |
|---|---|---|---|
| `PT14` | Wizard | **The lock's payoff is easy to miss.** Decision 163's toast rendered low-contrast near the bottom edge, partly covered, and faded with the file name, the one fact the player must keep. Fix its contrast and placement; 163 rejected a full-screen card | Fix |
| `PT15` | Wizard | **Explanation is all-or-nothing.** Expert mode is the only dial: off, a phone's stat row is ~250px; on, the learner loses everything; Power Level and Stats have no tips. Summary-first rows for everyone with the full text a tap away; term tips (Max CP Boost, Focused, syn, TN/TH, TOL/WILL/SAN); labels on the bare number columns. Touches 232 and 234 | Rule or shape |
| `PT16` | Sheet | TOL counts up as "Spent" while every other pool counts down; a weapon's rounds show only in a hover title, which phones never show | Fix |
| `PT17` | Sheet | **A caster's Main shows only a TOL tile**, and spells live on Character (Decision 158). A caster's Main could show their spells the way a gunner's shows weapons. Ken chose the spell card's roll line (PT8) for now | Rule or shape |
| `PT18` | Sheet | A "Last hit" line under the Health card that stays until the next change | Rule or shape |
| `PT19` | GM mode | **A phone can't hold the fight**: 207px of sticky chrome, rows 196–342px, about 1.3 rows a screen; the phone's Tonight strip drops the thread and clock chips. A compact row by default; fewer header buttons under 400px. Ken: playtest GMs run from a laptop or tablet | Fix |
| `PT20` | GM mode | The ~30-field plan template shares a running fight's page; Players are keyed by the player's name, the character's under it (the earlier plan's finding #36, reversed); a character already in this browser can't be seated without Export, then Import; "formula N" and "not a piece the book lists" still on stat blocks (finding #30) | Fix, and Rule or shape for seating from the roster |
| `PT21` | All | **What the detector found that isn't the brand:** 11.2–11.8px Inter prose (stat descriptions, `.dice-note`, `.cost`, `.vsub`, `.trk .sub`, `#nat-rules`) under `DESIGN.md`'s .8rem for secondary prose; headings that skip from h1 to h3 on Power Level and Archetype; Character Points' all-caps rules running 34–87 characters; violet on Review's character name; a changed vital's glow (`.v.pulse`) that stays until the next redraw; Reference's Skills table and Who knows what with no line-length cap; the ⋮ menu's shadow, outside `DESIGN.md`'s three | Fix |

**Left out on purpose:** Battle Hardened's condition immunity, which the wizard never asks for, is W132's and waits on
the book naming its Conditions.

## 4. Raised, and already settled

| The critique said | Settled by | Why it stays |
|---|---|---|
| Confirm before Lock & Export | Decision 162 | Rejected: a question whose only right answer is "go back". Unspent points block the lock instead; PT5 extends that |
| Roll 3d4 (Çredits), 1d4 (Arcanist) or the PROT die for the player | Decision 11 | Every player roll is physical; its *Revisit if* (remote play) hasn't happened |
| Reload from nothing in one tap, without asking | Decision 145 | Ken kept the fallback, asked and audited |
| Skills tab: trained skills first, or untrained hidden | Decisions 156, 284 | Every character's list reads the same; PT8's filter does the finding instead |
| Open a table on its running fight | Decision 204 | Rejected "always Sessions" so a reload mid-fight keeps the GM's tab |

## 5. How to run it

**The plan is [`../plans/archive/playtest-usability.md`](../plans/archive/playtest-usability.md)**: these findings as sessions Q1–Q9,
each with its own work order and questions. What follows was the audit's first sketch of it.


- **Fixes as three batches,** one per surface, each a Fix-tier branch with its changelog lines and an app patch bump:
  the wizard (PT1–PT4), the sheet (PT7–PT9 and PT13's sheet half), GM mode (PT11, PT12 and PT13's GM half).
- **Proposals as one-session work orders,** drafted and pre-flighted against `main`: PT5 is small, PT6 and PT10 are
  the two that change what the screen is.
- **Then measure it.** Re-run each surface's critique against the same yardstick, and before the open playtest watch
  two or three people who have never seen the app (Brogan first) try five of the yardstick's jobs without help. Give
  the playtest's GMs a one-page sheet for where players got stuck; that sheet is the next audit's input.

*Since (2026-12-07): the plan closed with Q9. The playtest's feedback is [`2026-12-07_playtest-feedback-audit.md`](2026-12-07_playtest-feedback-audit.md), and the one-page sheet is [`../playtest/stuck-sheet.md`](../playtest/stuck-sheet.md).*
