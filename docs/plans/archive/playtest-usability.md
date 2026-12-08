# Plan — Usable at the first open playtest

**Status:** **closed 2026-12-07, kept as history.** All nine sessions built (Q1–Q8 in 0.86.0–0.91.0, Q9 the
close); released as 0.89.0 and 0.91.0; the close is §7. Proposed 2026-12-03 by Claude (Opus), from the 2026-12-03 audit. **§5 answered by Ken the same day**
(QQ2, QQ3 and QQ12 his own way, the rest Default); approved when he merges it. Ken and Deighton play the first
playtest on **2026-12-07**. Nothing here is a decision until the session that builds it numbers it in `SCHEMA.md` §4. Its sessions are
`Q`_n_ (Q for quick to use: the letters before it were taken) and its questions `QQ`_n_ (§5). Its orders are in
`plans/archive/playtest-usability/`.
**Covers:** every pre-playtest finding of [`../../audits/2026-12-03_playtest-usability-audit.md`](../../audits/2026-12-03_playtest-usability-audit.md):
the ten fixes (PT1–PT4, PT7–PT9, PT11–PT13) and the three proposals (PT5, PT6, PT10). PT14–PT21 are held (§4).
**The yardstick:** `../../../PRODUCT.md`, *The usability yardstick* (Ken, 2026-12-03). Every order's *Done when* is
written against it.
**Sources:** `src/ui/wizard.js`, `src/ui/sheet.js`, `src/ui/gm.js`, `src/ui/shared.js`, `src/ui/app.js`,
`src/engine/engine.js` (`validate`, `encounterTitle`, the encounter rows), `src/styles/shadows.css`, `DESIGN.md`;
the three critique snapshots the audit names.
**Tier:** mixed, per session (§3).
**Checked against:** `main` at `e8eded9` (app 0.85.0). Each order is pre-flighted again against `main` when it's drafted.

---

## 1. The problem, as the playtest will meet it

The app is right; it isn't yet quick. Three critiques against Ken's yardstick found the same shape on every surface:
every number is correct, and the player or GM has to go and get it.

- **Making a character.** The veteran spends ~39 clicks and ~67 keys at best, two thirds of them filling Stats and
  Skills a field at a time, and the first stat field turns a typed 7 into 71 and then silently into 10. The learner
  spends stats before meeting the archetype minimums that make them matter.
- **Playing.** HP scrolls away on a phone. What a hit did is gone with its six-second toast. What to roll is four
  screens down Skills, and a spell card never says the dice.
- **Running a table.** A first-time GM without a Threats pack puts an NPC in a fight and gets "0 taken / Take": no
  HP ceiling, no Combat Sense, no rolls. Mid-fight, no row says what an NPC rolls.

## 2. Before every session

- **Read the audit's finding and its critique snapshot** before drafting. The snapshot has the measurements (taps,
  pixels, line numbers) the order's *Done when* starts from.
- **Seeing it run.** `shadows-dev-preview`, at 1280px and 375px; `npm run phone-check` holds the phone floors.
  A locked character to click through: the `preview-seed-locked-character` recipe (build it with `Engine`, seed
  `shadows.active.v1`, Open sheet). A lived-in table: `samples/dead-air.shadows-table.json`, seeded under a test id
  (CLAUDE.md, *Where things live*). Never edit what's already in the preview's storage: it's Ken's.
- **The impeccable command** each session names is how it does its design work. Its output is a proposal like any
  other: *Rule or shape* goes to Ken before it's built.
- **Settled, and not reopened by any order here** without something new its *Rejected* list didn't weigh (Decision
  130): Decision 11 (a player's rolls are physical, so no roller), 145 (Reload asks before reloading from nothing),
  156 and 284 (every skill listed), 162 (no confirm before the lock) and 204 (a table reopens where the GM was).

## 3. Sessions

| Session | What | Findings | Impeccable | Tier | After |
|---|---|---|---|---|---|
| Q1 | The wizard's numbers take what you type ([order](playtest-usability/Q1-numbers-take-what-you-type.md), approved 2026-12-03, QQ13–QQ16: all Default; **built**, Decision 332) | PT1, PT3 | `harden` | Rule or shape (light) | — |
| Q2 | Stats that know the archetype, and the wizard's minors ([order](playtest-usability/Q2-stats-that-know-the-archetype.md), approved 2026-12-04, QQ17–QQ20 all Default; **built**, Decision 333) | PT2, PT4 | `clarify`, `harden` | Rule or shape (light) | Q1 |
| Q3 | No lock without the Çredits roll, plus Set all to 4 past a trait's cap and the phone-check fixture re-recorded (Ken, folded in 2026-12-04) ([order](playtest-usability/Q3-no-lock-without-the-credits-roll.md), approved 2026-12-04, QQ21–QQ25 all Default; **built**, Decision 334) | PT5 | — | Rule or shape | Q2 |
| Q4 | What that hit did, and labels that agree ([order](playtest-usability/Q4-what-that-hit-did.md), approved 2026-12-04, QQ26–QQ28 all Default; **built**) | PT7, PT9, PT13 (the sheet's half) | `clarify`, `polish` | Fix | — |
| Q5 | What do I roll ([order](playtest-usability/Q5-what-do-i-roll.md), approved 2026-12-06, QQ29–QQ31 all Default; **built**) | PT8 | `typeset`, `clarify` | Fix | Q4 |
| Q6 | HP that never scrolls away ([order](playtest-usability/Q6-hp-that-never-scrolls-away.md), approved 2026-12-07; QQ32–QQ35 all Default) — **built, Decision 335, released in 0.89.0** | PT6 | `layout` (a shape first) | Rule or shape | Q5 |
| Q7 | An NPC's rolls on its row, and the first table's bugs ([order](playtest-usability/Q7-an-npcs-rolls-on-its-row.md), approved 2026-12-07; QQ36–QQ40 all Default) — **built, Decision 336, app 0.90.0** | PT11, PT12, PT13 (GM mode's half) | `layout`, `harden` | Rule or shape (light: the row's rolls and its verb, superseding 269 in part) + Fix | Q4 (the HP scale) |
| Q8 | Quick stats from the fight ([order](playtest-usability/Q8-quick-stats-from-the-fight.md), drafted 2026-12-07, approved with QQ41–QQ45 all Default; **built in 0.91.0, Decision 337**) | PT10 | `shape`, then `onboard` | Rule or shape (no schema move under the defaults) | Q7 |
| Q9 | Measure it ([order](playtest-usability/Q9-measure-it.md), drafted 2026-12-07, revised after the playtest; QQ46–QQ50 all Default) — **built**: the playtest's account, three critiques, [the feedback audit](../../audits/2026-12-07_playtest-feedback-audit.md) (#449), the 0.91.0 release (#450), the packaging sheet and this close | — | `critique` ×3 | Docs | all |

**Three tracks, run in order.** The wizard (Q1 → Q2 → Q3), the sheet (Q4 → Q5 → Q6) and GM mode (Q7 → Q8) touch
different files for the most part and could run at once, but Ken will work them **one at a time, Q1 to Q8, over the
next few days** (QQ3), so each order is drafted from `main` with the last one merged. Where they meet: Q4 sets the HP colour scale Q7
reuses, every session adds CHANGELOG lines and an app bump, and the Rule-or-shape ones take decision numbers (the
next free on `main`, never reserved).

### Q1 — The wizard's numbers take what you type

`/impeccable harden the character creation wizard's number entry, for the veteran's fastest path`

PT1 and PT3. A stat or skill field selects its contents when it takes focus, so typing replaces. **The order's
pre-flight found Decision 314 rejected an error past a cap**, so the audit's "Max is 10" line isn't built unless Ken
reopens it (QQ13): with the field selected, the overshoot the critique hit can't happen. Fast entry (digit, Tab, digit) keeps every
value: the critique lost values in later fields at near-zero delay, so the deferred commit is hardened and pinned by
a smoke test. Enter continues on a step with nothing to fix (QQ4). Skill steppers take quick-set chips, 0 · 2 · 4 ·
the cap (QQ5).
**Done when:** the critique's Professional build drops from ~39 clicks and ~67 keys, the order states the new count,
and no keystroke sequence the critique used loses a value.
**Read first:** Decision 41 (the number-entry caret fix), W121's typed steppers (`pools-and-numbers`,
Decisions 312–315), 161, and 164 (a redraw keeps the keyboard's place).

### Q2 — Stats that know the archetype, and the wizard's minors

`/impeccable clarify the Stats step for a learner choosing stats before an archetype`

PT2 and PT4. The book's step order stays (Ken). Stats shows what every archetype asks: its focus stats and its
subtypes' minimums, where today the disclosure lists Professional's only. A subtype you don't qualify for says so
before it's picked (QQ6). The Archetype step's issue list gets a "Raise to meet the minimums" fix that reuses
`raiseStatsToFloor`. And PT4's minors: "a Aberration", Ambidextrous's line printed twice, accessible names for the
"Select" and "Choose" buttons, `appCopy.expertHint` showing with Expert mode off, "No Character Points left" while 2
remain.
**Tier:** the fix-it changes a character from a button and greys or flags choices, so the order is drafted as *Rule
or shape* unless its pre-flight shows Decisions 274–277 (E1b, the first-timer's wizard) already decide it.
**Done when:** a learner choosing Enforcer with BOD 7 learns it on Stats, or fixes it in one press from Archetype.

### Q3 — No lock without the Çredits roll

PT5 alone was a one-page order. Ken folded in two more (2026-12-04): **Set all to 4 past a trait's cap** (Q2's
review found it pushes a Dwarf's MOB to 4, which then refuses the lock), as *Fix* work inside the order, and **the
phone-check frame fixture, re-recorded** as its last step, since Q1–Q3 all move wizard frames. The order keeps its
fifteen sections, each short. `validate()` warns on a blank Çredits roll (`engine.js`, "Enter your starting Çredits roll"), so a
character locks with Ç0. Decision 162's own test (*can the app tell whether this is right?*) makes it an error that
holds Lock & Export, as an unspent pool does. The roll stays the player's (Decision 11). Wealthy's computed starting
Çredits (Decision 235) are read, not re-derived.
**Decision:** N, extending 162 in part. **Done when:** Lock & Export stays off with the roll blank, the nav says
why, and a character locked before this still opens.

### Q4 — What that hit did, and labels that agree

`/impeccable clarify what a hit did to the character, from the moment it lands until the GM moves on`

PT7, PT9 and the sheet's half of PT13. Take a hit's preview adds the Pain Level it leads to, the penalty, and any
Condition it adds, beside the Health Levels it already shows. The toast and the Activity Log's line carry the same
summary ("−17 HP · Pain 1 · Bleeding"), so the log can settle a disputed hit. The labels that contradict: Sanity's
"−1 loss" and "+1 loss" become "Lose 1" and "Regain 1"; Main's Pain card says DOWN when Health does; an enabled
Reload stops looking disabled. HP's number takes its colour from the Pain Level (QQ7), the scale Q7 reuses.
**Read first:** Decisions 49–50 (the audit trail and its labels), 96 and 236 (Pain and Take a hit), 119 (the
popovers), 316–319 (the motion plan's beats, so the colour change doesn't fight a flash), and `DESIGN.md`'s One
Meaning Rule.
**Done when:** after a hit, from any tab and after any wait, a player can find what it did in one tap.

### Q5 — What do I roll

`/impeccable typeset the Skills tab and the spell cards so the roll is the loudest thing on the row`

PT8. Every row stays (Decisions 156, 284). Skills gets a filter field that stays in view (QQ8 asks whether Main's
combat table gets it too). The check total becomes the largest thing in its row. A spell card says the roll in full:
"Roll 3d10 · TN 7 · need 1", the dice being the casting pool. (It read "Roll 1d10 + N" until Q5's pre-flight: a spell
rolls a pool of Evocation-rank d10s, `0480`, Step 2.) "1d10 + -1" reads "1d10 − 1" wherever a check is
written.
**Read first:** Decisions 136 and 286 (the Grimoire and its read mode), 233 (a trait on a skill's row), 284.
**Done when:** on a phone, Stealth's roll is found in two moves from the Skills tab, and a caster reads a spell's
roll off its card.

### Q6 — HP that never scrolls away

`/impeccable layout the vitals, so HP and Pain are in view on every tab at every width`

PT6, in two halves like E2: a **shape** Ken answers, then an order.
- **From 1280px** the vitals panel is pinned unless the player unpins it. Decision 160 made the pin opt-in (`app.js`,
  `PIN_KEY` reads `"pinned"`), and never weighed a default. A player who unpinned keeps that choice.
- **Below 1280px** a compact strip, sticky with the header, on every tab, Main included: HP · Pain · Luck · SAN, and
  TOL for a caster (QQ9). It opens the same popovers. The full bar and the flyout stay for detail.
- **The shape answers:** whether Main's Health and Pain cards still earn their room beside a pinned panel (QQ10);
  the header's height budget on a phone (Decisions 140 and 165, `phone-check`'s floors); and how the strip and the
  owed-pick line (Decision 273) share the top.
**Replaces in part:** 35, 160 and 165, by the order's search, which adds 140 (the header becomes three rows on the
sheet while the strip shows). [The order](playtest-usability/Q6-hp-that-never-scrolls-away.md) puts the strip in the
header as its own row, so every bar that already sticks under the header moves down with it. **Done when:** the critique's "scrolled down on a phone"
row reads *glance*.

### Q7 — An NPC's rolls on its row, and the first table's bugs

`/impeccable layout the encounter row so a GM reads what an NPC does without leaving the fight`

PT11, PT12 and GM mode's half of PT13. A row with a stat block shows its top two or three skills and its attack,
computed from the block. The name looks like the link it is. Arriving on a cast page from an encounter lands on the
stat block. The bugs: the default encounter name's date (`encounterTitle` slices the UTC `created`; it takes the
local day, as `localDay` gives a session's); "Add to encounter: …" shows the encounter's name; Find ranks a name match
first; the toast after "Add to a new encounter" opens it; at 375px the header gives the table's name its room. HP
takes Q4's scale; and raw damage is one verb wherever it's offered, the help drawer included.
**Read first:** Decisions 188–192 (the rows and the hit), 208 (Find and Jot), 211 (Add to an encounter), 255 (the
seat card's order), 258 (the frame), and `gm-at-the-table.md`'s findings #2, #30 and #36.
**Tier:** Fix, unless the pre-flight finds the row's contents are a decision (188, 192), in which case the row half
is *Rule or shape*.
**Done when:** "What does this NPC roll?" reads *glance* for an NPC with a block.
[The order](playtest-usability/Q7-an-npcs-rolls-on-its-row.md)'s pre-flight found the row's contents and its Take are Decision
269's, so that half is *Rule or shape* (one decision, superseding 269 in part); the bugs are *Fix*.

### Q8 — Quick stats from the fight

`/impeccable shape quick stats for an NPC, typed from its encounter row, for a GM with no pack`

PT10, in two halves: a **shape**, then an order. From a row's More, a GM gives an NPC HP, PROT, Combat Sense and one
attack line without leaving the fight. A cast row's quick stats become its member's stat block (a block grows from a
name, Decision 174), filled only as far as the GM typed. A typed-name row has no block today (`engine.js`: a row's
`block` is kept only for a pack's entry), so it needs one, or the row becomes a cast member (QQ11).
**Tier:** *Rule or shape*, and probably a **table schema** bump with its `migrateTable()` step (Decision 170).
**Read first:** Decisions 174, 175 (what a block stores), 184–185 (the builder), 188 and 191.
**Done when:** a first-time GM with no pack puts a statted NPC into a running fight in under a minute, from the
Encounters tab, and the row shows HP, Combat Sense and the attack.

### Q9 — Measure it

What happened, in the order QQ46 set:
1. **The 2026-12-07 playtest.** Ken and Deighton played it with two players, on what Q1–Q8 had merged; another of
   the team tried GM mode. No sheet was handed out first: Ken's account, ten items across the three surfaces, is the
   playtest's evidence, kept in the private repo (QQ48).
2. **A round of feedback.** The three critiques re-ran against the same yardstick, each beside its 2026-12-04
   snapshot and timing the same tasks, with the playtest's stuck points added. What they raised is
   [the feedback audit](../../audits/2026-12-07_playtest-feedback-audit.md): PT22–PT35, and PT14–PT21 re-ranked.
3. **Packaging it for new playtesters:** the 0.91.0 release, then the one-page sheet for their GMs,
   [`docs/playtest/stuck-sheet.md`](../../playtest/stuck-sheet.md), written against the live build.

## 4. Kept out

- **PT14–PT21**, held by Ken's scope answers: the lock toast, Expert mode as summary-first rows, TOL counted down and
  ammo on touch, a caster's Main, a "Last hit" line, GM mode's phone row, its other leftovers, and the detector's
  items. Q9's critiques re-ranked them: all after the open playtest, four narrowed (the feedback audit, §4).
- **Battle Hardened's immunity**, which the wizard never asks for: W132's, waiting on the book.
- **The printed sheet**: its own plan (`print-sheet-scotts-look.md`).

## 5. Questions for Ken

Each has a default. A question left blank is answered **Default** (`WORK-ORDERS.md`).

**Answered by Ken, 2026-12-03:** QQ2, QQ3 and QQ12 his own way (below each); every other question **Default**.

- **QQ1: Do the Fix sessions get work orders too?** `WORK-ORDERS.md` sends only *Rule or shape* (and large Content)
  through the loop. Ken's ask is to go through each at a deeper level. **Default: every session gets an order,
  the Fix ones a page or two (like U4), with a builder and a reviewer.**
- **QQ2: When does it ship?** **Default: each session ships when it merges**, its own CHANGELOG lines and app bump,
  as EQ3 did; a playtest build is whatever `main` holds that day.
  **Answered: released when the plan is done, all at once with a full changelog, or one release per surface** (the
  wizard, the sheet, GM mode) if one is finished well ahead. Each session still adds its CHANGELOG lines and its app
  bump under `[Unreleased]` as it merges (`CLAUDE.md`, *Change tiers*); only the release waits.
- **QQ3: May the three tracks run at once?** **Default: yes, one order per track at a time**, each on its own
  worktree; the conductor merges the bookkeeping (versions, CHANGELOG, STATE) as each lands.
  **Answered: they may, but Ken will work them in order,** Q1 to Q8, over the next few days.
- **QQ4: Enter on a wizard step.** **Default: Enter continues when the step has nothing to fix**, never from a
  textarea or the spell picker, and never on Review (Lock stays a press).
- **QQ5: Quick-set chips on skills.** **Default: 0 · 2 · 4 · the cap**, the cap being the power level's. Or none,
  and only Enter and select-on-focus.
- **QQ6: A subtype you don't qualify for.** **Default: still pickable, marked with what it needs** ("needs BOD 8"),
  because the fix-it can raise the stat. Or greyed out until you do.
- **QQ7: HP's colour.** **Default: by Pain Level**, from the colours Pain already uses, so the number and the Pain
  card never disagree. Or by the share of Health Levels left.
- **QQ8: The Skills filter on Main.** **Default: Skills only**; Main's combat table is short already.
- **QQ9: The sticky strip.** **Default: HP · Pain · Luck · SAN, TOL for a caster, and a Conditions count when any is
  on.** IP and MP stay in the full bar.
- **QQ10: Main beside a pinned panel.** **Default: Main keeps its cards in Q6**, and the playtest decides; Q6's shape
  says what slimming them would look like.
- **QQ11: Quick stats on a typed-name row.** **Default: the row becomes a cast member** with that block (one record,
  no schema change for rows). Or the row keeps its own block (a table schema bump).
- **QQ12: Who tries it first.** **Default: Brogan, then one or two people who have never played Shadows.**
  **Answered: Ken and Deighton, at the 2026-12-07 playtest**, then a round of feedback, then the app is packaged for
  playtesters who have never played Shadows (Q9).

*QQ13–QQ16 are Q1's, in [its order](playtest-usability/Q1-numbers-take-what-you-type.md) §4: all Default (Ken, 2026-12-03).*
*QQ17–QQ20 are Q2's, in [its order](playtest-usability/Q2-stats-that-know-the-archetype.md) §4.*
*QQ21–QQ25 are Q3's, in [its order](playtest-usability/Q3-no-lock-without-the-credits-roll.md) §4.*
*QQ26–QQ28 are Q4's, in [its order](playtest-usability/Q4-what-that-hit-did.md) §4.*
*QQ29–QQ31 are Q5's, in [its order](playtest-usability/Q5-what-do-i-roll.md) §4.*
*QQ32–QQ35 are Q6's, in [its order](playtest-usability/Q6-hp-that-never-scrolls-away.md) §4.*
*QQ36–QQ40 are Q7's, in [its order](playtest-usability/Q7-an-npcs-rolls-on-its-row.md) §4.*
*QQ41–QQ45 are Q8's, in [its order](playtest-usability/Q8-quick-stats-from-the-fight.md) §4.*
*QQ46–QQ50 are Q9's, in [its order](playtest-usability/Q9-measure-it.md) §4.*

## 6. Adding a session

*Closed with Q9: nothing more is added here.* While it was open, a new session took the next `Q` number, a row in §3's table and a section in §3, and
names its findings, its impeccable command and its tier. A finding the playtest raises goes to a new audit first,
then here if it's this plan's kind of work.

## 7. The close (2026-12-07)

**What the eight sessions moved,** measured by Q9's critiques against Ken's yardstick, each beside its 2026-12-04
snapshot:

| Surface | 2026-12-04 | 2026-12-07 | What moved |
|---|---|---|---|
| The creation wizard | 25/40 | **29/40** | The veteran's build ≈39 clicks + 67 keys → ≈35 + 44; Skills ≈50 inputs → 20 clicks; a typed stat takes what you type; Stats shows every archetype's minimums, with a fix-it; no lock without the Çredits roll |
| The play sheet | 24/40 | **28/40** | HP scrolled down on a phone: fails → glance; what a hit did, after its toast: fails → 2 taps; Stealth on a phone: a long scroll → 2 moves; a spell's roll: fails → on its card |
| GM mode | 26/40 | **28/40** | What an NPC rolls: fails → glance; a first-time GM's fight: an NPC with no stats and an OS file dialog → a statted NPC with no file; Find puts a name first; the default date is today's |

Every surface rose from Acceptable to Good, and every P1 a session targeted is gone. The P1s left are new: the
playtest found them (the feedback audit, §3).

**What shipped:** Q1–Q6 in **v0.89.0** and Q7–Q8 in **v0.91.0**, both released 2026-12-07 (QQ2: released when the plan
was done, one release per surface where one finished ahead).

**What's next** is the feedback audit's, not this plan's: its *before the open playtest* list (PT22–PT24, PT26–PT28,
PT31, PT35) as three Fix sessions, the wizard's, the sheet's and GM mode's, plus PT23's flag for Deighton; then its
two proposals, PT29 (grenades as a count) and PT30 (a casting panel, a plan of its own). Its §6 sketches them.
