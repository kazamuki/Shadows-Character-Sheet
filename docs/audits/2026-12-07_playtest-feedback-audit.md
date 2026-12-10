# Audit: the first playtest's feedback

**Date:** 2026-12-07 · **Build audited:** `main` at `7ac2378` (app `0.91.0`)
**Asked for by:** Ken, as Q9 of [`../plans/archive/playtest-usability.md`](../plans/archive/playtest-usability.md), the plan's close. The
first playtest was played on 2026-12-07 on what Q1–Q8 had merged, and Ken says it went well. This audit takes his
account of it, re-runs the three critiques beside their 2026-12-04 snapshots, and ranks what's left for the open
playtest. **This is documentation only.** Nothing in `src/`, `tests/` or `tools/` changed. Every fix below waits on
its session; every proposal waits on Ken's yes.

---

## 0. How to read this

**Ids continue the `PT`_n_ block** (QQ49), registered in `INDEX.md` §2: PT22–PT35 are new here, and PT14–PT21 keep
their ids with a new rank. Nobody at the table is named (QQ48). Ken's account is kept as he gave it in the private
repo (`private/playtest/2026-12-07/`), and this file cites it by surface and item.

**The yardstick** is unchanged: `../../PRODUCT.md`, *The usability yardstick*. The sheet answers *how much HP*, *what
did that hit do* and *what do I roll* in a glance or one tap; the wizard serves the **learner** and the **veteran**;
GM mode is play first, for the GM who has never opened it.

**Method.** As in 2026-12-03: one Impeccable critique per surface, each two isolated assessments, a design review that
drove the live app (the dev preview at `main`) on its own throwaway characters and tables at 1280px and 375px, timing
the snapshot's own tasks, and the detector in its own tab. The playtest's stuck points were added as tasks. **Each new
snapshot was compared by hand** with its 2026-12-04 file: the tool keys its history by absolute path, and this run
came from a worktree.

**Ranks.** **Before** means before the open playtest: new players and GMs will hit it, and it fails a yardstick job or
loses what someone typed. **After** means it still wants doing, and the open playtest can wait for it. **Dropped**
means it's done or no longer true. **Tier** is `CLAUDE.md`'s.

**Ken's answer on two items, 2026-12-07** (relayed by the conductor): his account named two things that might be
broken rather than slow: Mend Flesh's "1d" (PT23) and Take a hit losing what was typed (PT26). Ken: "Go, neither holds
release (Recommended)". Mend Flesh becomes this finding and a question for Deighton; the lost Take-a-hit draft is
ranked before the open playtest. The release ships without either fix.

**Ken's answers on the rankings, 2026-12-07** (relayed by the conductor): "Approve as ranked (Recommended)": every rank
below stands as drawn. On whether PT29 (grenades) should come before the open playtest: "After, as PT proposals
(Recommended)": PT29 and PT30 stay after it, as PT proposals rather than wishlist ids.

---

## 1. Before and after

| Surface | 2026-12-04 | 2026-12-07 | P1s | Snapshots |
|---|---|---|---|---|
| The creation wizard | 25/40 (Acceptable) | **29/40 (Good)** | 3 → 1 | `../../.impeccable/critique/2026-12-04T00-10-20Z__src-ui-wizard-js.md` → `2026-12-08T02-53-45Z__src-ui-wizard-js.md` |
| The play sheet | 24/40 (Acceptable) | **28/40 (Good)** | 3 → 2 | `2026-12-04T02-26-59Z__src-ui-sheet-js.md` → `2026-12-08T02-55-56Z__src-ui-sheet-js.md` |
| GM mode | 26/40 (Acceptable) | **28/40 (Good)** | 3 → 2 | `2026-12-04T03-00-37Z__src-ui-gm-js.md` → `2026-12-08T02-48-09Z__src-ui-gm-js.md` |

The new files are stamped in UTC, which was already 2026-12-08. Every surface rose a band, and no heuristic fell
anywhere except the sheet's *User control* (4 → 3), for PT26. The P1s each plan session targeted are gone; the P1s
left are new ones the playtest found.

**The wizard** (learner and veteran)

| Task | 2026-12-04 | 2026-12-07 |
|---|---|---|
| Veteran, Professional/Mercenary, end to end | ≈39 clicks + 67 keys | **≈35 clicks + 44 keys** |
| The same, mouse only | 150+ | **≈55 clicks**, plus the name and the Çredits roll |
| Skills | ≈50 inputs | **20 clicks** at 1280px (no chips below 640px, Decision 332) |
| Stats | ≈24 inputs | ≈25 (unchanged) |
| The Arcanist's extra | ≈17 clicks + 4 keys | ≈16 clicks + 7 keys |
| A typed 7 in a stat showing 1 | 71, clamped to 10, 13 points spent | 7 (select on focus) |
| A blank Çredits roll | locks as Ç0 | holds Lock & Export, and says why |
| *Playtest:* finding and taking a starting spell | — | 4 keys + 1 click a spell at 1280px; TN/TH wraps to 3 lines; at 375px **Choose is cut off the screen** (PT22) |
| *Playtest:* what Mend Flesh rolls | — | "Restores 1d SP Health Levels", as the book says; no way to tell (PT23) |

**The play sheet** (each job from wherever the player is)

| Job | 2026-12-04 | 2026-12-07 |
|---|---|---|
| How much HP, top of the page | glance | glance (pinned panel at 1280px, the strip below) |
| How much HP, scrolled down on a phone | **fails** (one long flick) | **glance** |
| What that hit did, during the toast | glance | glance, with Pain: "−16 HP · Pain 1" |
| What that hit did, after the toast | **fails** | **2 taps** (Progression, Activity Log); PT18 would make it one |
| What to roll: a shot, at 1280px | glance | glance |
| What to roll: a shot, on a phone | 1.6 screens | ≈1.8 screens (Fists and a grenade sort above the gun) |
| What to roll: Stealth on a phone | y=3468, a long scroll | **2 moves** (the Skills filter) |
| What to roll: casting a spell | **fails** (no roll on the card) | **2 taps**: "Roll 1d10 · TN 7 · need 1" |
| Luck · Sanity · Undo | 2–3 gestures · 2 taps, labels backwards · 1 tap | 2 taps · 2 taps, "Regain 1 / Lose 1" · 1 tap |
| *Playtest:* a check inside Take a hit that needs another stat | — | **fails**: the stat is under the modal, and closing it loses the entry (PT26) |
| *Playtest:* recording a cast | — | **fails**: nowhere to put hits, duds, TOL lost or the Cascade (PT30) |
| *Playtest:* using a grenade | — | it never goes; Remove is the only way (PT29) |

**GM mode** (the first-time GM, with players waiting)

| Task | 2026-12-04 | 2026-12-07 |
|---|---|---|
| Back to the fight · an NPC's toughness · a clock · a jot | glance · glance · one press · one press | the same |
| What does this NPC roll? | **fails** (hidden link, 2–3 scrolls) | **glance** on any row with a block |
| Find a person, place or note | one press, name ranked 3rd | one press, **name first** |
| First-time GM, Home to a statted fight | ~14 taps + typing + an OS file dialog; the NPC has no stats | **~15 taps + typing, no file dialog**; the NPC has HP, armor, Combat Sense and an attack |
| Rows on a phone screen | 1.3 | ≈2.2 (the sticky chrome is still 207px) |
| *Playtest:* delete an encounter | — | 3 taps and one Undo, but Delete is the page's last item, up to 6 screens down (PT31) |

---

## 2. The playtest

Ken's account, item by item, with the yardstick job it touches. Four played: two designers and two players, one of
them a first-time Shadows player. Another of the team tried GM mode.

| Ken's item | Surface | The job it fails | What the critique found | Finding |
|---|---|---|---|---|
| Wizard 1: starting spells need more room; TN/TH scrunched | Wizard | Learner reads a spell; veteran picks ten | 920px modal, TN/TH 56px wide in three lines; at 375px five lines and Choose clipped | PT22 |
| Wizard 2: starting spells should sort; there are a lot | Wizard | Veteran's fewest clicks | 39 rows, 17 greyed, no sort, no "what I can take"; search doesn't clear after Choose | PT22 |
| Wizard 3: Mend Flesh says "1d", not what to roll | Wizard, sheet | Learner: what will it do at the table | The app copies the book's "1d SP" word for word; Decision 147 gives a roll no number; no flag names the question | PT23 |
| Sheet 1: popups too narrow, columns scrunched | Sheet | What do I buy, fast | Catalog capped at 920px, RoF and Cap. empty for melee; at 768px Buy is clipped | PT27 |
| Sheet 2: grenades should be one use | Sheet | — (a rule's bookkeeping) | A grenade is a permanent weapon row; nothing spends it | PT29 |
| Sheet 3: two players didn't know a catalog row opens | Sheet | Finding what an item does | `tr.catrow` has a pointer and hover tint, no chevron; touch has neither; not focusable | PT28 |
| Sheet 4: a panel for casting, like Take a hit | Sheet | What do I roll, and what did it do | No place to record hits, duds, TOL lost to a Rupture, the Cascade | PT30 |
| Sheet 5: a check in Take a hit needed BOD; closing to look lost the hit | Sheet | What did that hit do | The Shock check names "BOD Essence Check TN 8 TH 2", no dice; BOD under the modal; `onClose` drops `S.hit` (sheet.js:4145) | PT26 |
| Sheet 6: unclear what can be tapped; a player didn't know the vitals open | Sheet | HP and Pain in one tap | Main's tiles are buttons that look like cards; the TOL pill looks like a button and isn't | PT28 |
| GM 1: delete an encounter instead of removing everyone | GM mode | Prep second, but quick | Delete exists, one Undo, but it's the page's last item; the plan opens in a running fight and pushes it further | PT31 |

**What worked,** by the measurements above, and in Ken's own word that the game went well: HP never scrolls away;
the roll is the loudest thing on a skill row; a hit's toast and log say what it did; a first-time GM stats an NPC
from the fight; an NPC's rolls are on its row.

---

## 3. Before the open playtest

| Id | Surface | What | Sev | Tier | Command |
|---|---|---|---|---|---|
| `PT22` | Wizard | **The starting-spells picker is cramped, and on a phone it can't be used.** At 1280px the 920px modal shows ~6 rows and TN/TH wraps to three lines; at 375px it wraps to five and every Choose button sits past the screen's edge (right=420; `.modal-body` scrolls sideways). No column headers, no sort, and 17 of 39 rows greyed among the rest; the search keeps its text after Choose; each button is named only "Choose". Fix: TN/TH on one line with a header row; a card per spell at narrow widths; a sort (tier, name) and a "What I can take" toggle, on by default; search clears after a pick; "Choose Dart" | P1 | Fix | adapt, layout |
| `PT23` | Wizard, sheet | **Mend Flesh says "Restores 1d SP Health Levels".** The book's words (Appendix, *Book of Known Spells*), copied faithfully; Decision 147 gives a rolled amount no number, so nothing tells a player what to roll. A rules question for Deighton: open a flag with a `playerNote` ("your GM rules how many Health Levels it restores") until he rules, and gloss SP on the row as Dart's tooltip does. Other spells with a die and SP may share it: the flag's session checks | P2 | Content (a flag) | clarify |
| `PT24` | Wizard | **Three small wizard bugs.** Enter on a stepper commits only its own field and redraws, so values typed into earlier fields and left by Tab can be lost (`typedCommit`, wizard.js:1183; seen with timers throttled, rare in a foreground tab); Review's Boost ledger prints raw ids, "streetwise ×2" (wizard.js:869); typing 2 into LUCK's "Buy up LUCK · up to 2" does nothing and says nothing (check Decision 314 for the allowed form) | P2 | Fix | harden |
| `PT26` | Sheet | **Take a hit hides the stat its check needs, and loses what was typed when closed.** The Shock check reads "BOD Essence Check TN 8 TH 2" with no dice count; at 1280px BOD's label is under the dialog, at 375px nothing shows; closing to look runs `onClose: S.hit=null` (sheet.js:4145), so ✕, Cancel and Escape all drop the entry. The at-zero WILL prompt has the same gap. Fix: write the check in full ("Roll BOD 5 dice · TN 8 · need 2"); keep `S.hit` until Apply or a new hit. Q8's lesson holds: a form that redraws keeps its draft in `S` | P1 | Fix | harden, clarify |
| `PT27` | Sheet | **The popups are too narrow.** The catalog is `min(920px, 100vw − 32px)` (shadows.css:1347): names wrap two or three lines while RoF and Cap. sit empty for melee and grenades; at 768px it spills sideways (769 in 700) and clips Buy; below 640px it's a card list. Fix: let catalog-class dialogs grow (≈1200px); hide a column every visible row leaves blank; switch to cards below ≈900px | P2 | Fix | adapt |
| `PT28` | Sheet | **Nothing says what opens.** Catalog rows expand on click with no chevron, no touch cue and no keyboard focus; Main's tiles are buttons that look like readouts; spell cards' `<details>` lack the ▸ every other group shows; the header strip's TOL pill looks like HP's and opens nothing. Fix: one cue for "this opens" (the existing ▸, or a corner ›) on rows, tiles and summaries; rows focusable; the TOL pill a button like the rest, or styled as a readout | P2 | Fix | clarify, polish |
| `PT31` | GM mode | **Deleting an encounter is six screens down, and the plan opens mid-fight.** Delete works (one tap, a confirm, one Undo) but is the page's last item: 4,610px on a planned encounter at 1280px. The plan worksheet is meant to close once the encounter runs (`encPlanEditHtml`, gm.js:4450), but its `ontoggle` (gm.js:4890) fires on the first render of an open `<details>` and records it open, so in the same sitting a running fight shows the ~30-field plan and Delete is 5,073px down. Fix: record only the GM's own toggle; put Delete where a GM looks (the encounter list's row, or beside Rename) | P1 | Fix | harden |
| `PT35` | Wizard | **The Vitals rail fails contrast in the light theme**: 2.0:1, `--dim` text on `aside.vitals`' fixed `rgba(17,30,61,.45)` (shadows.css:374), which has no light override; desktop widths only | P2 | Fix | polish |

## 4. After the open playtest

**PT14–PT21, re-ranked**, then the new findings ranked after.

| Id | Surface | What, as it stands now | Rank | Tier |
|---|---|---|---|---|
| `PT14` | Wizard | The lock's toast: not re-checked (locking exports a file); no session touched it | after | Fix |
| `PT15` | Wizard | Explanation is all-or-nothing: TN/TH, syn, Focused 5, SP and "INT · COOL · EMP" are still unexplained; ⛔ is still a hover title. PT23's gloss is a first piece | after | Rule or shape |
| `PT16` | Sheet | **Narrowed:** a weapon's rounds now show ("16/16" on Main), so only TOL is left, "TOL 1 left" in the strip beside "TOL Spent 0/1" on Trackers. Goes with PT30, which reworks TOL | after, with PT30 | Fix |
| `PT17` | Sheet | A caster's Main shows only a TOL tile (Decision 158). PT30's panel would give it something to show | after, with PT30 | Rule or shape |
| `PT18` | Sheet | A "Last hit" line: after the toast a hit is 2 taps away, and the log drops the Shock result | after | Rule or shape |
| `PT19` | GM mode | **Changed:** rows ≈2.2 a phone screen (were 1.3), the table's name has its room; the sticky chrome is still 207px, and the active tab can sit off-screen. Ken's rule stands: playtest GMs run from a laptop or tablet | after | Fix |
| `PT20` | GM mode | **Narrowed:** "formula N" is gone; still true: "not a piece the book lists" (gm.js:3995), seating a character already in this browser needs Export then Import, the plan on a running fight's page (its bug is PT31) | after | Fix, and Rule or shape for seating from the roster |
| `PT21` | All | **Narrowed:** still true: h1 → h3 on Power Level and Archetype; prose at 11.2–11.84px (`.vsub`, `.dice-note`, `.cost`, the picker's `.sub`/`.why`); CP's all-caps rules of 34–87 characters; violet on Review's name; the ⋮ menu's shadow (shadows.css:1227); Reference's Skills tables now up to 151 characters a line. The light-theme contrast is split out as PT35 | after | Fix |
| `PT25` | Wizard | **Changing archetype clears an Arcanist's choices without a word.** The clear is Decision 111's and stays; what's new is a warning or an Undo toast ("Aberration, 3 spells and the Focus bonus cleared · Undo"), and Professional's free Educated ranks leaving Skills at −20 with no fix. A player-facing behaviour, so proposed | after | Rule or shape (light) |
| `PT29` | Sheet | **A grenade is never used up.** It's a weapon row with an attack and Remove; nothing spends it, and the log reads Remove as dropping it. Equipment has Use one (Decision 121); a weapon doesn't. A grenade with a count and "Throw one", logged and undoable, moves the weapon row's shape. Its damage type is F48's | after (first of the proposals) | Rule or shape |
| `PT30` | Sheet | **A panel for casting, shaped like Take a hit.** The player enters the hits and duds they rolled; the panel shows net hits against TH, the Rupture's degree and the TOL lost, spends the TOL on Apply, logs one line, and opens the Cascade's instruction for the GM. The roll stays physical (Decision 11) and the GM runs the Cascade (Decision 115). A Custom archetype's spend past zero is F56's. A capability, so a plan of its own | **planned:** `plans/magic-glow-up.md` AE3 (2026-12-10) | Rule or shape |
| `PT32` | GM mode | **A Codex copy's source tag opens a stale entry** after quick stats edits the copy (Q8's review): the row says BOD 8, the printed entry BOD 3. Decision 188 keeps the copy's block its own, so the tag says what it opens ("Printed entry") or marks the copy edited; it isn't relinked | after | Fix |
| `PT33` | GM mode | **The New NPC toast covers the quick stats form at 375px** (Q8's review), over Weapon and near Save, and the form's scroll hides which NPC it's for under the sticky chrome. With PT19 | after, with PT19 | Fix |
| `PT34` | GM mode | **Words that mean two things.** "CS —" (the turn-order roll, Decision 270) beside "Combat Sense 6" (the block's total) on one row; the encounter's "Add a player" makes a scratch row, the Players tab's makes a seat; the Hit panel defaults to Blade beside a "Rook's SMG" placeholder | after | Fix |
| `PT36` | All | **On iPhone and iPad, Cancel in an "are you sure?" dialog leaves focus nowhere** (Q12's review). Safari doesn't focus a tapped button, so `openModal` records `<body>` as the opener (`shared.js:867`), and `askFirst` (`shared.js:1237`) passes no `returnTo`, so on close nothing gets focus. Decision 164 says never `<body>`. It hits every confirm. The fix: `askFirst` passes a `returnTo` for the control that opened it | after | Fix |
| `PT37` | GM mode | **Opening a planned encounter focuses its Name field** (Q12's review), so on a phone the keyboard rises each time an encounter is opened. Q11's lesson (a focus move is checked on a phone) applies: land on the heading or a button, and leave the field for a tap | after | Fix |

**Dropped:** none. Each held item is still at least partly true; PT16, PT19, PT20 and PT21 are narrowed above.

## 5. Raised, and already settled

| The critique said | Settled by | Why it stays |
|---|---|---|
| Changing archetype shouldn't clear an Arcanist's picks | Decision 111 | The clear stays, so an old Arcanist's picks don't come back; PT25 adds only a warning or Undo |
| Roll the casting pool, or the Cascade die, in the app | Decisions 11, 115 | A player's rolls are physical, and the GM runs the Cascade; PT30 records, it doesn't roll |
| Give Mend Flesh a number | Decision 147 | A rolled amount gets no number; PT23 flags the book's wording instead |
| Grey out a subtype you don't qualify for | Decisions 276, 333 | Still pickable, marked, with the fix-it |
| Skill chips on a phone | Decision 332 (QQ16) | No chips below 640px |
| Link a Codex copy back to its pack | Decision 188 | A copy owns its block; PT32 labels the tag |
| Take the plan off the encounter page | Decision 252 | The plan stays; PT31 fixes only when it's open |
| Spells on Main | Decision 158 | Traits and spells stay on Character; PT17 holds the question |

## 6. How to run it

**The plan is closed** (Q9). The before list is a new plan's, or new sessions under one, each drafted from `main`
with the usual pre-flight (`../WORK-ORDERS.md`). A sketch, by surface, so no two touch the same file:

- **The wizard, Fix:** PT22, PT24 and PT35. One session; `adapt`, then `harden`. App patch bump.
- **The sheet, Fix:** PT26, PT27 and PT28. One session; `harden` and `clarify`, then `adapt`. App patch bump.
- **GM mode, Fix:** PT31. Small: the toggle and where Delete sits. It can ride with the sheet's session if one
  conductor runs both, since it touches only `gm.js`.
- **PT23, Content:** the flag (the `close-a-flag` skill, opening), its `playerNote` and SP's gloss; the question goes
  to Deighton. Small enough to fold into the wizard's session.

Then the after list, starting with the two proposals Ken asked for at the table: **PT29** (grenades as a count), a
one-session work order, and **PT30** (the casting panel), a plan of its own with a shape first, as Q6 and Q8 had. The
held Fix items (PT14, PT16, PT19–PT21, PT32–PT34) batch by surface whenever a session has room.
