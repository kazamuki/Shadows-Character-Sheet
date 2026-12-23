# Plan — Encounter mode: a panel for the fight

**Status:** **closed 2026-12-22**: EN0 to EN5 are built and encounter mode is launched (Decision 374). **Approved 2026-12-20** by Ken ("Approve, draft EN1"), with EN0's list and every default in §6. Proposed that
day by Claude (Opus) from a planning talk with Ken, which started from a seed Ken wrote with another session. EN0's
inventory is drafted; EN1's order is [`encounter-mode/EN1-the-encounter-as-state.md`](encounter-mode/EN1-the-encounter-as-state.md).
**Tier of this document:** *Docs*. Each session names its own tier. EN0 is *Docs*; EN1–EN5 are *Rule or shape*.

Ken, 2026-12-20, after testing cybernetics (CH3's Chrome card sends Turn Reset to the Trackers tab):

1. **A Start encounter button reachable from anywhere** that opens a panel in the pinned vitals column's place: always
   one click away, while the rest of the sheet stays readable and usable. Not a lock on other tabs.
2. **The panel holds the actions; Main holds the reference.** Turn Reset, Chrome, Cast a spell, spending SFR (every
   way the character can spend it, against Rate of Use), Take a hit, Conditions and timed effects live in the panel.
   Main stays as it is.
3. **The sheet knows an encounter**, which W128 says it doesn't today. Starting one counts rounds; ending one runs
   every end-of-encounter effect, the way Log session runs the end-of-session ones.
4. **Limited uses are within reach and tracked** (once per encounter, per scene, per session), so players stay
   honest and watch their resources drop.
5. **A wrap-up on End**, shown to the player and written as End's Activity Log entry, so a fight can be remembered
   without scrolling 50 lines.
6. **Combat first.** Social and environmental encounters come later, on the same state.
7. **Laptops first, but responsive.** The sheet may sit in a thin window beside other things, so the panel works
   at phone width.

Sessions are `EN0`… (for encounter). Questions are `ENQ`_n_. Decisions and flags are numbered when each session is
built (`CLAUDE.md`, *Decisions*). This plan takes up W128 (the sheet knows when an encounter ends) and settles W195
(a caster's card).

---

## 1. What it must respect

- **The player rolls; the sheet reads** (Decision 11). A timed Condition's rounds, a kicker, armor wear's die: typed in.
- **Store inputs, compute the rest** (constraint 7). The encounter stores that it is open, its round and where it
  started in the Activity Log. Uses store a count, timers their rounds left. Everything shown, the wrap-up included,
  is computed.
- **One writer per resource.** The panel calls the writers Main and Trackers call: `applyReset` for Turn Reset
  (Decisions 225, 266, 268, 349, 351, 352), the SFR tracker's, the chrome writers, `gainExhaustion` and casting's
  (346), `applyHit`. No second path.
- **The round rides on Turn Reset, never beside it.** Turn Reset already clears SFR's round, re-spends running
  powers, heals, bills chrome, asks the BOD check past zero and counts System Failure timers. While an encounter is
  open, every Turn Reset, wherever it is pressed (Trackers, the Chrome popover, the panel), also closes the round.
- **The book's order of play** (0500). The GM frames the space, Order of Engagement, turns, then Reset closes the
  round, repeated until the stakes resolve. An encounter is any scene run in structured turns, combat, social or
  environmental (0300). End of an encounter is the end of its scene (Ken, ENQ15).
- **Log session's order holds** (317 and the session effects). With an encounter open it ends the encounter first,
  wrap-up included, then does what it does now, inside one Undo.
- **A file is untrusted input** (constraint 10): every new field gets `migrate()`, and a hostile `encounter`,
  `timers` or `uses` comes out safe and capped.
- **The pinned column and the strip** (Decisions 335, 160 in part, 140). The panel takes the vitals column's place
  from 1280px and carries the vitals at its top. Below that, the strip stays and the panel is a sheet over the page.
  Help's column (335) and the panel don't show at once. `npm run phone-check` covers it.
- **Spells stay on the Character tab** (158). The panel opens the cast panel (340), not a spell list. **Exhausted
  disables Cast and says why** (340).
- **The print sheet and the front page are full** (96, 153). The panel is screen-only.
- **Rules still moving stay data.** Charging and Extended cast wait on the Jan 7 magic talk (W203, W207); a timed
  effect's length is read from its data row, never written in code.
- **An unfinished feature ships switched off** (`FEATURES`, Decision 173). EN1–EN4 build behind `FEATURES.encounter`;
  EN5 turns it on.
- **Accessibility** (WCAG 2.2 AA): the panel is reachable by keyboard, its open and close are announced, focus moves
  into it and back, and a countdown is a number, not only a colour.

## 2. The rules as the sheet plays them

**Starting.** **Start encounter** opens Round 1 (the book's order: engagement and turns come before the first
Reset, ENQ19). Things already switched on or running stay as they are; chrome's free window (349) is unchanged.
Start shows Combat Sense as the roll for Order of Engagement and stores nothing about it (ENQ21).

**A round.** Turn Reset is the existing Turn Reset. While an encounter is open it also closes the round: the round
goes up by 1, and the panel's header reads the new number. Outside an encounter, Turn Reset does what it does now
and counts no round.

**Timed effects.** An effect that lasts a number of rounds starts a timer: a System Failure row (as today, 352), a
Condition added with a length (the panel asks the rolled number when the source gives a die), an effect that says
"for N rounds" (True Faith's 12-round aura, Between Forms' WILL rounds, a Nanomed Kit's BOD rounds). An effect that
lands on someone else (the claws' Bleeding, a Stunner's Dazed) is the target's, not a timer here (EN0). Every
Turn Reset counts every timer down by 1, in or out of an encounter, as System Failure's do today. A timer at 0 ends
its Condition or effect with a line in the Reset's summary. A logged session ends them all, as it ends System
Failure's now.

**Limited uses.** An effect the data tags with a limit shows in the panel as uses left over its maximum, with its
own text: Favored Skill's re-roll (once per encounter), Untouchable (its rank, per combat), Seta-16 Surge, the
two-success Talents, the once-per-scene Werewolf talent, and per-session ones such as Divine Intervention, Favors
and Nine Lives (W128's list). **Use** marks one. Nothing blocks a player from going past the limit; the sheet warns,
as it does past Rate of Use (225). **End encounter** clears encounter and scene uses; **Log session** clears session
uses (Ken, ENQ16). A per-session use can be spent inside an encounter and survives its End, like LUCK.

**Ending.** **End encounter** opens a short dialog and, on Apply, does in one Undo:
1. lists what is still running, each running power and switched-on part with **Switch off** ticked; untick one to
   keep it into what comes next (Ken, ENQ14). A kept power pays its once-per-scene cost now, through the one writer,
   because a new scene has begun; kept chrome isn't billed until the next Turn Reset (ENQ20);
2. runs every effect the data tags "at the end of the encounter" or "at the end of the scene" (EN0 lists them):
   armor wear and self-repair through the existing **After the fight** panel, the improvised device falling inert,
   Seta-16's withdrawal step. Two need a number the sheet doesn't hold, so End asks them only when the character
   has the effect: whether a Seta-16 dose was taken this scene (Refuel), and Quickstitch's doses. EMS already
   comes back by the hour (353), so End adds nothing for it;
3. clears encounter and scene uses;
4. closes the encounter and writes its Activity Log entry, which is the wrap-up.

**The wrap-up.** End's Activity Log entry reads "Ended the encounter · 6 rounds", and opening it shows the rest,
computed from the entries since Start (their recorded changes, never their wording): damage taken, Conditions
picked up and shed, LUCK and SFR spent, Sanity lost, Exhaustion gained (TOL spent is the same number, and Energy is never spent: ENQ55), uses spent, what is still running. The
player sees it on End, with a Close. Nothing new is stored but the entry, and undoing End removes it with the rest.

**Ending the session mid-encounter.** Log session runs End encounter first (without its questions: the form offers "End encounter first" instead, ENQ58; its
wrap-up written as its own entry), then the session's IP, Milestones and the rest, in one commit and one Undo
(Ken, ENQ17). **One entry, not two** (ENQ32, found building EN1): one commit writes one Activity Log entry, so Log session's
entry starts "Ended the encounter · 3 rounds." and carries the session; EN5's wrap-up rides in that entry.

## 3. The shape

**Stored** (character schema bump, each with its `migrate()` step):
- `trackers.encounter`: `null`, or `{ round, from }` while one is open: the round (1 to a cap) and the Activity Log
  `seq` at Start, which the wrap-up reads from. No `kind` until social and environmental encounters exist (W206).
  GM mode's table encounter has `status` and `round` (Decision 261); the names stay compatible for W204.
- `trackers.timers`: one list of counts of rounds left, each with exactly one of `from` (a System Failure row), `condition`
  or `effect` by id, and `rounds` (`SCHEMA.md` §3, Decision 366). It replaces `trackers.chrome.timers` (352), which
  `migrate()` moves across (ENQ27). Turn Reset counts it down whether or not an encounter is open.
- `trackers.uses`: `{ effectId: count }`, or `effectId:skill` where the effect is used once for each thing picked. Its reset
  (`encounter`, `scene`, `session`, `ever`) and maximum (a number, the rank, or a stat's bonus) come from the effect's data
  tag, never the file (ENQ28, ENQ30; `SCHEMA.md` §3, Decision 369).

**Data.** A `limit` tag on an effect (`{ per: "encounter" | "scene" | "session" | "ever", text, max?, pick?, sfr?, gives?, passes?, name? }`), an `endsWith` tag for
"at the end of the encounter / scene", and `rounds` on an effect that lasts N rounds, in the P18 `grants` shape
W128 points to. EN0's list ([`encounter-mode/EN0-inventory.md`](encounter-mode/EN0-inventory.md)) tags about 40
effects; the rest stay text.

**Readers.** `Engine.encounterState(ch)` (open, round, what's running, uses, timers, what End would do) and
`Engine.encounterSummary(ch, fromSeq, toSeq)`. Writers: `encounterStart`, `encounterEnd(ch, choices)`, `useLimited`,
and `applyReset` and `logSession` extended. The panel and Main both read them. (`startEncounter`, `endEncounter` and
`encounterWrapUp` are GM mode's table functions, so the sheet's take these names; EN1's pre-flight.)

**The panel.** **Start encounter** sits in the vitals column's head when the column shows, and in the strip otherwise (ENQ35, which corrects ENQ26). Open, the
panel takes the vitals column from 1280px (Ken, ENQ18), and below that is a bottom sheet, full screen at phone width,
with the strip showing **Round n** to reopen it (ENQ25). Order: round and **Turn Reset** at the top; the vitals;
resources (SFR with this round's spend against RoU and every way to spend it, TOL, Chrome with its draw); actions
(attacks, **Cast a spell**, **Take a hit**); Conditions and timers; uses; **End encounter**. A section shows only when
it applies, as Main's cards do (ENQ24). While the encounter is open, Main's Chrome, TOL and SFR cards open the panel at
their own section with focus there (Ken, ENQ9).

## 4. Sessions

| Session | What | Tier | Waits on |
|---|---|---|---|
| **EN0** | **The inventory** ([`encounter-mode/EN0-inventory.md`](encounter-mode/EN0-inventory.md), drafted 2026-12-20). Every once-per-encounter, per-scene, per-session, end-of-encounter, end-of-scene and N-rounds effect in the data and the CRB mirror, with its text, where it lives, and whether it's tracked or stays text. Closes W128's design question. | Docs | ✅ approved with the plan (Ken, 2026-12-20) |
| **EN1** | **The encounter as state.** `trackers.encounter`, Start and End (End's switch-off list, ENQ14, ENQ20), the round on Turn Reset wherever it's pressed, Undo, reload, `migrate()` and hostile files, Log session ending it first. A bare button and line behind `FEATURES.encounter`. **Built 2026-12-20** (app 0.106.0 unchanged, character schema 0.47, Decisions 359 and 360, PR (this one)). | Rule or shape | EN0 |
| **EN2** | **The panel.** Its place in the vitals column, the bottom sheet and full screen below, the strip's Round pill, the sections and their writers (SFR's spend list against RoU folded in), Main's cards opening it, attacks in both places, keyboard and screen reader, phone-check. Settles W195. **Built 2026-12-21** (switched off, no app, data or schema bump, Decisions 361 and 362, PR #500). Its order: [`encounter-mode/EN2-the-panel.md`](encounter-mode/EN2-the-panel.md). | Rule or shape | EN1 |
| **EN3** | **Timers.** `trackers.timers` taking over chrome's, Conditions and effects with a length (asked when rolled), the countdown on every Turn Reset, the end lines. Its order: [`encounter-mode/EN3-timers.md`](encounter-mode/EN3-timers.md), **approved 2026-12-22** (ENQ42–ENQ48 all Default); re-pre-flighted after CH7. **Built 2026-12-21** (switched off, character schema 0.49, Decisions 366 and 367). | Rule or shape | EN2 |
| **EN4** | **Limited uses.** EN0's `limit` tags in the data, `trackers.uses`, **Use** and the warning, End and Log session clearing theirs. Its order: [`encounter-mode/EN4-limited-uses.md`](encounter-mode/EN4-limited-uses.md), **approved 2026-12-22** (ENQ49–ENQ52 all Default). **Built 2026-12-22** (switched off, character schema 0.50, Decisions 369 and 370). | Rule or shape | EN2 (beside EN3) |
| **EN5** | **End's effects, the wrap-up, launch.** EN0's `endsWith` effects through their writers, After the fight from End, the wrap-up from the Activity Log, Log session's one entry carrying it (ENQ32); Nine Lives' own rule line rewritten to the free pass (ENQ50); `FEATURES.encounter` on, What's new. Its order: [`encounter-mode/EN5-end-wrapup-launch.md`](encounter-mode/EN5-end-wrapup-launch.md), **approved 2026-12-22** (ENQ53–ENQ59 all Default): two PRs, End and the wrap-up switched off, then the launch. **PR 1 built** (Decisions 372, 373); PR 2 is the launch. **Built 2026-12-22**: part A switched off (Decisions 372, 373, PR #519); part B the launch (Decision 374). Log session asks none of End's questions (ENQ58): it says what it ends and has **End encounter first**. Order: [`encounter-mode/EN5-end-wrapup-launch.md`](encounter-mode/EN5-end-wrapup-launch.md). | Rule or shape | EN3, EN4  |

**Order.** EN0 first: the uses and end effects are only as good as its list. EN1 sets the state every later session
reads. The panel comes second so timers and uses are built into their real home, never a stand-in thrown away later.
EN3 and EN4 touch different code and can run beside each other. EN5 last, since it ends what the others start.

**Help ships with the words.** A session that puts a game word on the sheet (Encounter, Round, Scene) adds its Vocab
row in the same PR, quoted from the CRB, with no `forms` (Decision 291).

**Not in this plan** (each its own wish):
- **Extended cast** (W203). Ken's rule is recorded there; it changes what the cast panel spends, so it waits on the
  Jan 7 magic talk and belongs with the magic plan. The panel will open whatever the cast panel becomes.
- **GM mode driving player encounters** (W204), once a table and its players' sheets connect.
- **Hiding Main's duplicate controls while an encounter runs** (W205), if playtests find it cluttered.
- **Social and environmental encounters** (W206), on the same state.
- **Charging as a pending effect** (W207), once the Jan 7 talk settles what charging does.
- **Battleborn Instinct's and the NanoFactory's rounds** (W209), left as text by EN3 (ENQ48).
- **Aether Reservoir and the Wardbreaker rod** (W212), once a day, left as text by EN4 (ENQ52).
- **A scene without an encounter** (W208): per-scene effects outside an encounter stay text until the sheet knows a
  scene on its own.

## 5. What this costs to get wrong

- **A second Turn Reset.** If the panel's Reset differs from Trackers' in any way, numbers drift. One writer; a test
  presses Reset from each place with an encounter open and compares the characters.
- **A round counted outside an encounter, or missed inside one.** A test presses Turn Reset with none open (no round)
  and from the Chrome popover with one open (round + 1).
- **Log session's order.** End before the session, inside one Undo: a test logs a session mid-encounter and checks
  each end effect ran once, then undoes it and checks the character matches the one before.
- **A timer counted twice.** System Failure's timers move into `trackers.timers`; a test runs a saved CH4 character
  with a timer through `migrate()` and one Reset.
- **A wrap-up that reads wording.** The wrap-up totals the entries' recorded changes. A test rewords a log label and
  the wrap-up doesn't move.
- **Clutter.** Duplicate controls on Main and in the panel; W205 is the way out.
- **Hard-coding moving rules.** Timed lengths, limits and end effects are data tags; an architecture guard fails on an
  effect id in the panel's code.

## 6. Questions

**Answered (Ken, 2026-12-20)**

| # | Question | Answer |
|---|---|---|
| ENQ1 | A mode that hides other tabs, or a tab? | A panel, opened from anywhere, always one click away; the rest of the sheet stays open. Don't limit how a table plays. |
| ENQ2 | What do Start and End do? | End runs every end-of-encounter effect, as Log session does for a session. Log session ends an open encounter first. |
| ENQ3 | GM mode link? | Not now (W204). |
| ENQ4 | Screens? | Mostly laptops; may be a thin side window. Responsive, like the rest of the sheet. |
| ENQ5 | Panel contents? | The action things: Chrome, Cast, SFR spending against RoU, Turn Reset. Main is not rearranged. |
| ENQ6 | Round count? | Yes, with timed Conditions and effects counted down. |
| ENQ7 | A wrap-up? | Yes, for the player and in the log. |
| ENQ8 | Survives reload? Undo? | Open until End encounter or Log session. Start and End are undoable. |
| ENQ9 | Main's cards while an encounter runs? | Chrome, TOL and SFR open the panel instead of their popovers. |
| ENQ10 | Attacks? | On Main and in the panel; hiding Main's copies is W205. |
| ENQ11 | Kinds of encounter? | Combat first (W206 for the rest). |
| ENQ12 | Settle W195 here? | Yes: casting starts from the panel, like chrome, and the sheet tracks TOL behind it. |
| ENQ13 | Extended cast? | Later, as W203, with the magic plan. |
| ENQ14 | Running powers and chrome at End? | End lists them with Switch off ticked; untick to keep them for a fight that follows. |
| ENQ15 | Is the end of an encounter the end of a scene? | Yes. An encounter happens inside a scene; a scene can start ordinary and become one. |
| ENQ16 | Per-session uses? | Tracked in the panel, spendable in an encounter, cleared only by Log session, like LUCK. |
| ENQ17 | Where does the wrap-up go? | It's End's Activity Log entry. Log session mid-encounter writes the wrap-up and then the session's IP and Milestones. |
| ENQ18 | The panel from 1280px? | It takes the vitals column's place, with HP and the vitals at its top: what's vital now is the encounter. |

**Answered by default** (Ken approved the plan with every default, 2026-12-20)

| # | Question | Answer |
|---|---|---|
| ENQ19 | Does Round 1 start at Start, or at the first Turn Reset? | At Start. The book puts engagement and turns before the first Reset (0500), so each Reset closes the round it ends. |
| ENQ20 | A power kept on at End: when does it pay? Kept chrome? | The power pays its once-per-scene cost at End (a new scene has begun); kept chrome isn't billed until the next Turn Reset. |
| ENQ21 | Initiative? | Store nothing. Start names Combat Sense as the roll for Order of Engagement. |
| ENQ22 | Which effects are tracked and which stay text? | EN0's list, which Ken approves with EN1's order. |
| ENQ23 | The wrap-up's detail? | Totals (a damage type isn't stored today, so by type would need a new field), and one optional line the player types on End, kept in End's entry. |
| ENQ24 | A slimmer panel for a character with no SFR, TOL or chrome? | No separate mode: a section shows only when it applies. |
| ENQ25 | Below 1280px? | A bottom sheet over the page, full screen at phone width; the strip shows **Round n** to reopen it. |
| ENQ26 | Where does Start encounter live? | The bar, beside Vitals, and the strip below 1280px. |
| ENQ27 | Where do timers live? | One `trackers.timers`, replacing `chrome.timers`, counted by every Turn Reset in or out of an encounter. Rejected: an encounter-only list beside chrome's, which would count System Failure twice or not at all. |
| ENQ28 | Where do uses live? | `trackers.uses`, outside the encounter, because session uses outlive it. The limit and reset are the effect's data. |
| ENQ29 | Charging's pending line (Ken asked for it in ENQ6)? | Waits on the Jan 7 talk (W207); the panel leaves room for it. |
| ENQ31 | End encounter when the round hasn't been reset (chrome on, SFR spent this round, something ticking)? | **Default** (Ken, 2026-12-20, with EN1's order). The panel says "This round hasn't had its Turn Reset" and offers **Turn Reset first**; End stays available and clears the round unbilled. |
| ENQ32 | Log session mid-encounter: one Activity Log entry or two? | **Default.** One entry, one Undo, its label starting "Ended the encounter · N rounds." |
| ENQ33 | Where does EN1's bare control sit until EN2's panel? | **Default.** An **Encounter** block on Trackers, above Damage. |
| ENQ34 | Does Start need a locked sheet? | **Default.** Yes: "Encounters start once the character is locked." |
| ENQ35 | Start's place, since the bar isn't drawn on Main or while the column is pinned? | **Default.** The column's head when the column shows, the strip otherwise. |
| ENQ36 | The full vitals readout while the drawer is the panel? | **Default.** Kept, under a closed **Stats** disclosure at the panel's foot. |
| ENQ37 | The strip's TOL and SFR pills in an encounter? | **Default.** They open the panel at their section, as Main's cards do. |
| ENQ38 | Below 1280px, does Start open the panel at once? | **Default.** Yes: the bottom sheet opens on Round 1. |
| ENQ39 | Order of Engagement's roll? | **Default.** `initiative: true` on Combat Sense; the head shows it in Round 1 only. |
| ENQ40 | A tab press while the bottom sheet is open? | **Default.** Closes it; **Round n** reopens it. |
| ENQ41 | An archetype form's switch in the panel? | **Default.** Not in EN2: it stays on Main. |
| ENQ42 | Where does a player type how long a Condition lasts? | **Default** (Ken, 2026-12-22, with EN3's order). On its opened chip, a "Rounds left" box beside the note. Adding stays one tap; blank means until something ends it. |
| ENQ43 | What does End encounter do with timers still counting? Today it leaves System Failure's running | **Default** (Ken, 2026-12-22, with EN3's order). Lists them under Still running, each with End it ticked, as powers and chrome are. Untick one to carry it into a fight that follows. |
| ENQ44 | Does a Nanomed Kit heal round by round? Today it gives all its HP on the press | **Default** (Ken, 2026-12-22, with EN3's order). Yes, in an encounter: 1 HP at each Turn Reset for BOD rounds, as the book says. Outside one, all at once, as now. The Nano Surgical Factory works the same: 1 Health Level at once, then 5 HP a round for 3 rounds. |
| ENQ45 | A fight ends with healing still to come. Is it lost? | **Default** (Ken, 2026-12-22, with EN3's order). No. Ending the timer gives the rest at once: the nanites keep working after the shooting stops. |
| ENQ46 | Anodyne "Hush": EN0 listed it as a timer, but the book has the GM roll its length and not tell the player | **Default** (Ken, 2026-12-22, with EN3's order). No timer. It stays as text, and the sheet's Pain doesn't move. |
| ENQ47 | Blood of Valhalla can't restart until its crash (1d4 rounds) is over. Refuse Start, or warn? | **Default** (Ken, 2026-12-22, with EN3's order). Refuse, and say how many rounds are left, as Start already refuses what the pool can't pay. The −4 stays text. If the player never starts the crash, nothing is refused. |
| ENQ48 | EN0 missed the NanoFactory (up to 20 rounds of healing while on, then a recovery time) and Battleborn Instinct (WILL rounds) | **Default** (Ken, 2026-12-22, with EN3's order). Leave both as text, and make them a wish. Battleborn Instinct needs a Start that spends its SFR, which players would see with the switch off. The NanoFactory's 20 rounds are a budget that refills by the hour, not a countdown. |
| ENQ30 | Uses that never reset (Divine Intervention, Nine Lives, from W128's list)? | In EN4, as a fourth reset, `ever`: the same tag and count, cleared by nothing. |

**Answered with EN4's order** (2026-12-22; its §4 has them in full)

| # | Question | Default |
|---|---|---|
| ENQ49 | Where do session and lifetime uses show outside an encounter, where there's no panel? | **Default** (Ken, 2026-12-22, with EN4's order). A small "Limited uses" block on Main, under Conditions, only for a character who has one. |
| ENQ50 | Nine Lives: `0540` gives a free pass on the At zero check, `0432` extra rolls. Which does the sheet play? | **Default** (Ken, 2026-12-22, with EN4's order). The free pass, as a third answer beside Passed and Failed. Choosing it spends one. |
| ENQ51 | Can a use be put back? | **Default** (Ken, 2026-12-22, with EN4's order). Yes, "Put one back": the use only, never its SFR or rounds. |
| ENQ52 | EN0 missed two "once per day" effects, Aether Reservoir and the Wardbreaker rod. Count them? | **Default** (Ken, 2026-12-22, with EN4's order). No. Both stay text, as a wish: the sheet doesn't know a day. |
| ENQ53 | EN5: one PR, or End first and the launch after it? | **Default** (Ken, 2026-12-22, with EN5's order). Two PRs under one order. |
| ENQ54 | What does End do with Blinded, Deafened and Disoriented, which end with the scene "if temporary"? | **Default** (Ken, 2026-12-22, with EN5's order). List each with "End it" ticked. |
| ENQ55 | TOL spent, Energy and Exhaustion on the wrap-up: one line? | **Default** (Ken, 2026-12-22, with EN5's order). Yes, Exhaustion gained once, and Sanity lost is added. |
| ENQ56 | Quickstitch's doses: typed, or filled in from the gear used since Start? | **Default** (Ken, 2026-12-22, with EN5's order). Filled in, and editable. |
| ENQ57 | Nine Lives' description still gives `0432`'s extra rolls. Cut that paragraph on the sheet? | **Default** (Ken, 2026-12-22, with EN5's order). Yes. |
| ENQ58 | Does Log session ask End's questions mid-fight? | **Default** (Ken, 2026-12-22, with EN5's order). No: it says what it ends and offers "End encounter first". |
| ENQ59 | On a phone, Start encounter takes a second line of the header on every tab. Keep it there? | **Default** (Ken, 2026-12-22, with EN5's order). Yes, as a pill the size of Round n. |
