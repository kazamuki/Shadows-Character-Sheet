# Work order CH1: TOL reads one way

**Plan:** [cybernetics](../cybernetics.md), session CH1. The plan's §1 ("TOL has one count and one writer"), §2
(*Tolerance*), §3 (*The TOL card and strip pill*), and Ken's CHQ6 and CHQ33.

**Status:** drafted 2026-12-18 by Claude (Opus), as orchestrator, the same day Ken approved the plan. Ken answered
CHQ34–CHQ41 (§4) on 2026-12-18, in the planning session: all Default. **Approved by Ken 2026-12-18**, in that
session.
**Branch:** the builder's own, cut from `main`.
**Runs beside:** nothing. The plan's branch (`claude/crb-cybernetics-2026-12-18`: the mirror bump to `0d2b683` and
the plan) must merge first, so `main` carries the mirror this order reads.
**Tier:** Rule or shape. It's a player-facing behaviour someone could have chosen otherwise: new engine writers, new
controls on Main's TOL popover and Trackers, new Activity Log lines, and data copy. No saved-file shape moves.

**Pre-flight:** against `cc5c4e7` (`origin/main`, 2026-12-18). Findings:
- **The count already lives in one place.** The Arcanist's panel and the Custom archetype's (Uses magic) share the
  id `tol-spent`, and `panelStore` keeps both at `trackers.panel["tol-spent"].value` (`engine.js:5373`). So "one
  count" needs no migration and no schema bump. What's missing is one **writer**, and one set of words.
- **The bug Ken saw is the popover.** Main's TOL popover shows current TOL big ("2 / 3") but draws the TOL Spent
  tracker's control (`trkControlHtml(p.id, p.title, false)`, `sheet.js:1914`), so its **+** adds to Spent and
  *lowers* the number above it. Its buttons are named "Add 1 to TOL Spent" and "Take 1 off TOL Spent". Trackers
  draws the same control under a big **Spent** count ("1 / 3", `sheet.js:2030`), with "2 of 3 TOL left" as a sub line
  (`sheet.js:2034`, from AE3's AEQ26). Main's card and the strip's pill show current TOL and have no buttons.
- **Three writers reach the count:** the tracker control (`adjustPanelTracker` via `[data-trk]`, `sheet.js:4891`),
  `applyCast` (`engine.js:5207–5208`, a Prepared spend and a Rupture's degree) and `intervene` (`engine.js:7343`).
  `keepCurrentTOL` (`engine.js:4539`) shifts the count when Drained comes or goes, so current TOL never moves
  (Decision 109). It stays as it is.
- **Slow Tide** (an Aberration, `shadows-data.js:6473`) reads "TOL recovers at 1 point per 2 hours of rest". No code
  reads it. A button named "Rest 1 hour" that gives back a point would lie to its holder (CHQ36).
- **App 0.99.0 → 0.100.0.** No tool or test parses the minor as one or two digits that the pre-flight found
  (`cmpVer` in `app.js` splits on dots). §13 says to stop if one does.

**Carried over:** nothing. This is the plan's first order. From the last reviews this year, two habits this order
follows: **every place that draws the same number is a row** in §5 (AE5's miss), and **run `npm run verify` in one
foreground call and quote its `# fail` line** in the PR (AE5's build miss).

---

## 1. Goal and Done when

A caster (and, from CH2a, anyone with an NCI) works TOL with two words that can't be read backwards:
**Gain Exhaustion** lowers TOL, **Rest 1 hour** brings 1 back. Every place TOL shows reads **current / max**. No
control anywhere moves the number the other way from its name.

**Done when:**
- Main's TOL popover and Trackers' Tolerance block both show current / max, with **Gain Exhaustion**, the amount
  field and **Rest 1 hour** (its name follows the amount, "Rest 3 hours", and Slow Tide's two hours a point).
- The words "TOL Spent" appear nowhere a player can see: not on the sheet, in the Activity Log, in Help, or in the
  data's player-facing text. The panel's id `tol-spent` and the stored count don't change.
- The Activity Log reads "Gained 2 Exhaustion" and "Rested 1 hour". One press is one Undo.
- Casting, Cosmic Intervention and the TOL control all write through one engine writer, and an architecture guard
  fails on any other write to the count.
- TOL's description, the Magic reference's Exhaustion line and the glossary say what Exhaustion is, in the book's
  terms.
- Past zero, the Cascade panel opens exactly as today (Decision 106, 315).

## 2. Tier, versions, numbers

- **Tier:** Rule or shape.
- **App:** minor, **0.99.0 → 0.100.0** (`npm run bump -- 0.100.0`), with a `CHANGELOG.md` line and
  `npm run changelog`.
- **Game data:** **no bump**. Titles, notes and descriptions change, and Slow Tide gains a key that only names a
  button. No character's computed values or choices move (Decision 68). §11's "nothing else moves" diff proves it.
- **Character schema, table schema, pack schema:** no change.
- **Decision:** one, **N** (the next free number on `origin/main` when it's built), drafted in §3.
- **Flags:** none opened, none closed.

## 3. Decision, drafted in full

```
N. **TOL reads one way: every place it shows reads current over max; Gain Exhaustion lowers it and Rest gives it back, and one engine writer moves it.**
     *2026-12-18 · Ken + Claude · Touches: Engine.tolLeft, Engine.gainExhaustion, Engine.restHours, tol-spent, adjustPanelTracker, applyCast, intervene, the TOL popover, Trackers' Tolerance block, data-tolleft, trkControlHtml, trkNames, tolControlHtml, the Activity Log's TOL lines, slow-tide restHours, derived TOL description, spellcraftRules.exhaustion, the Exhaustion glossary term, Decision 106, Decision 315, Decision 340, CH1, CHQ34–CHQ41*
     - **Decided:** TOL's count stays where it is (`trackers.panel["tol-spent"].value`) and is now named for what it is, Exhaustion: current TOL is max less Exhaustion. `Engine.gainExhaustion(ch, n)` and `Engine.restHours(ch, n)` are its only writers; casting and Cosmic Intervention call the first. Main's TOL popover and Trackers' Tolerance block show current / max with **Gain Exhaustion**, the amount and **Rest 1 hour** (the name follows the amount, and an Aberration's `restHours` doubles the hours a point takes). Rest is disabled at full TOL. The log says "Gained 2 Exhaustion" and "Rested 1 hour".
     - **Why:** Ken, 2026-12-18: Main's popover showed TOL left while its + raised TOL Spent, and Trackers counted the other way. The book's own word for TOL lost is Exhaustion (0470, 0411), and it's the same for a caster and an NCI holder, so one count and two words serve both.
     - **Rejected:**
       - Keeping − and + with clearer names: a symbol beside a number still reads as that number's direction.
       - Storing current TOL instead of Exhaustion: a schema bump, and Drained's rule (109) is simplest on Exhaustion.
       - A separate Exhaustion tracker beside TOL: two numbers for one thing, which is what PT16 was about.
       - Computing Slow Tide's recovery rate in code: a data key names the button; the count still moves by points.
     - **Replaces:** Decision 340 in part (Trackers no longer shows TOL Spent with a "TOL left" line, AEQ26: it shows TOL itself). Decision 315 in part (TOL's control names its buttons in words, not − and +; the amount stays). Decision 106 in part (the Arcanist's tracker is shown as Tolerance, not TOL Spent; its id stays).
     - **Revisit if:** an NCI holder's capacity (CH2a, CH3) needs TOL drawn in a way this one control can't carry.
     - **Built:** app 0.100.0, no game-data or schema move, PR (this one), log entry.
```

Supersession marks the builder adds (`CLAUDE.md`, *Decisions*): on **340**, **315** and **106**, a
`→ **Superseded in part by Decision N**` line saying what changed (the Replaces clauses above), and the same mark on
their `INDEX.md` §3 lines. N's own INDEX line goes under the topic that holds 340.

## 4. Questions for Ken

**Answered by Ken, 2026-12-18: all Default.**

| # | Question | Default |
|---|---|---|
| CHQ34 | Button order, and what Enter does in the amount field | **Gain Exhaustion** on the left and **Rest** on the right, since the number shown goes down on the left and up on the right, as every other tracker's − and + do. Enter presses **Gain Exhaustion**, as Enter presses "spend" on every other tracker (Decision 315) |
| CHQ35 | Rest at full TOL | **Disabled**, with its accessible name "TOL is full". Gain Exhaustion is never disabled: past zero is the Cascade (315) |
| CHQ36 | Slow Tide (1 point per 2 hours) | A data key on the Aberration, `restHours: 2`. Its holder's button reads "Rest 2 hours" and gives back 1; an amount of 3 reads "Rest 6 hours" and gives back 3. The log says the hours |
| CHQ37 | The Activity Log's words | "Gained 2 Exhaustion" and "Rested 1 hour" (or "Rested 6 hours"). The count that actually moved, as today (`trkMoved`) |
| CHQ38 | A glossary term for Exhaustion | **Yes**: forms Exhaustion and Exhausted, its words from `spellcraftRules.exhaustion`, so Help and the term links explain it where it shows |
| CHQ39 | Trackers' block below the number | "Exhaustion 2" when there is any (nothing at 0), then the panel's note as today. "2 of 3 TOL left" goes: the big number says it |
| CHQ40 | The Custom archetype's Uses magic tracker | **The same control and words.** It shares the count already; F56 (whether its spends Cascade) is unchanged |
| CHQ41 | The block's title on Trackers, and the popover's link | **Tolerance** (the data's `title`), and the popover's button reads "Tolerance on Trackers" |

## 5. The assumption sweep

Found by grepping `tolLeft(`, `tol-spent`, `TOL Spent`, `tolText(`, `trkControlHtml(`, `trackerTitle(`,
`data-tolleft`, `data-toltrk`, `adjustPanelTracker(`, `keepCurrentTOL`, `"exhaustion"` and `slow-tide`.

| What | Today (where) | After |
|---|---|---|
| `Engine.tolLeft` | `{ panelId, max, spent, left, atMax }` (`engine.js:5067`) | Unchanged, plus `exhaustion` (= `spent`). Still the one reader for every card, pill, popover and the cast panel |
| The count's writers | `adjustPanelTracker` from `[data-trk]` (`sheet.js:4891`), `applyCast` (`engine.js:5207`, `5208`), `intervene` (`engine.js:7343`) | `gainExhaustion` and `restHours`, which call `adjustPanelTracker` on `tolLeft(ch).panelId`. `applyCast` and `intervene` call `gainExhaustion`. A guard fails on any other `adjustPanelTracker` call that names the TOL panel |
| `keepCurrentTOL` (Drained) | Shifts every `max: "TOL"` tracker (`engine.js:4539`) | **Unchanged.** It's the Aberration's rule, not a spend, and its comment says so |
| Main's TOL popover | Big current / max; `trkControlHtml(p.id, p.title, false)`: + raises Spent (`sheet.js:1914`); link "TOL Spent on Trackers" (`sheet.js:1918`) | Big current / max; `tolControlHtml(ch)`; link "Tolerance on Trackers" |
| Trackers' block | h2 "TOL Spent"; big **Spent** / max; the same control; "2 of 3 TOL left" (`sheet.js:2029–2034`) | h2 from the data's title, "Tolerance"; big **current** / max, `bad` at 0 or below; `tolControlHtml(ch)`; "Exhaustion 2" (CHQ39); the note or `atMax`; Ask your patron and the waiting lines as today |
| The Cascade panel past zero | Opens when `cur > effMax` (Spent past max, `sheet.js:2042`) | Opens when current TOL is below zero: the same condition, read from `tolLeft` |
| Main's TOL card | Current / max, "Exhausted" at 0 or below (`sheet.js:600`) | **Unchanged** (a twin: checked, not changed) |
| The strip's TOL pill | Current (`sheet.js:368`) | **Unchanged** (a twin) |
| The cast panel's and Ask your patron's lines | "TOL 3 → 1" (`sheet.js:4396`, `4436`, `4599`, `4648`, `4751`) | **Unchanged**: they already speak in TOL |
| `trackerTitle` and the log line | "TOL Spent +1" (`sheet.js:1950`, `4901`) | TOL's presses log "Gained n Exhaustion" or "Rested n hour(s)"; `trackerTitle` keeps serving every other tracker, and its comment's example changes |
| `trkNames` | TOL's buttons named "Add 1 to TOL Spent" / "Take 1 off TOL Spent" (`sheet.js:1818`) | Not used for TOL. `tolControlHtml` names them "Gain 1 Exhaustion" / "Rest 1 hour", following the amount (`paintTrkNames`' twin for TOL) |
| The amount field's Enter | Clicks the `|1` button (`sheet.js:4916`) | On the TOL control it clicks **Gain Exhaustion** (CHQ34) |
| Data: the panels | `title: "TOL Spent"` (`shadows-data.js:2670`, `3705`); notes "Every Rupture spends TOL…" and "Spend TOL as your powers say…" | `title: "Tolerance"`; notes in Exhaustion's words (§9) |
| Data: Custom's mechanic option | "Tracks TOL Spent and the Cascade, as an Arcanist does." (`shadows-data.js:3681`) | "Tracks TOL, Exhaustion and the Cascade, as an Arcanist does." |
| Data: derived TOL's description | "How much Aetheric backlash…" (`shadows-data.js:184`), read by Help's TOL term | §9's rewrite |
| Data: `spellcraftRules.exhaustion` | "…not a separate tracked resource…" (`shadows-data.js:6310`), shown in the Magic reference (`sheet.js:981`) | §9's rewrite |
| Data: the resources comment | "there is no separate Exhaustion pool" (`shadows-data.js:221`) | Says the count is Exhaustion, kept on the TOL panel |
| Data: Slow Tide | Text only (`shadows-data.js:6473`) | Adds `"restHours": 2`, read only by the Rest button's name and the log |
| Data: glossary | No Exhaustion term (`gameTerms`, `shadows-data.js:1238`) | A row whose tip reads `spellcraftRules.exhaustion` through `from.rule` (CHQ38). "Exhausted" in any sheet sentence becomes a term link (`Engine.termSpans`) |
| Print | Derived TOL's max only (`sheet.js:3462`); no TOL tracker printed | **Unchanged** |
| A seat's sheet in GM mode | Same renderers | Same: the popover and Trackers follow. No strip on a seat (Decision 335) |
| Comments naming TOL Spent | `sheet.js:352`, `1949`, `2040`; `engine.js:5063`, `5190`, `5295`, `7293` | Say Exhaustion |

**Which guards read a value this changes?** The Cascade panel's open condition (row above), `casting().exhausted`
(reads `tolLeft`, unchanged), the F56 test on the panels' flags (`engine.test.mjs:14688`, unchanged: the flag stays on
Custom's), `voice.test.mjs`'s TOL control names (§10 rewrites it).
**Where does each new line render?** "Exhaustion n" on Trackers only. The control on the popover and Trackers. The
glossary term wherever Help lists words for a tab.
**What text points at what this changes?** Every "TOL Spent" in the data, the copy and the comments is a row above.
`grep -rn "TOL Spent" src/` must come back empty at the end except the decision citations in comments, if any.

## 6. Read first

- `CLAUDE.md`: constraints 5, 7, 8 and 9, *Change tiers*, *Decisions*.
- `docs/SCHEMA.md` §4: Decisions **106**, **109**, **110**, **315**, **335**, **340**, **343**.
- `src/engine/engine.js`: `tolLeft`, `casting`, `applyCast`, `intervene`, `adjustPanelTracker`, `panelStore`,
  `keepCurrentTOL`, `aberrationState`.
- `src/ui/sheet.js`: `trkControlHtml`, `trkNames`, `paintTrkNames`, `trkMoved`, `trackerTitle`, the popover's
  `key==="tol"` branch, `renderShTrackers`' tracker loop, the `[data-trk]` and `[data-trkamt]` binders.
- `tests/smokekit.mjs` (its TOL helpers at `:394` and `:416`), `tests/smoke-sheet-strip.test.mjs`.

## 7. Out of scope

- **No NCI, chrome or capacity.** CH2a adds the NCI as a second way to have TOL's tracker; this order only makes the
  tracker ready to be shared (one reader, two writers).
- **No change to Drained, the Cascade, Cast, Ask your patron or F56.**
- **No TOL tracker for characters who don't work TOL** (CHQ33). A Professional sees TOL where they do today, and
  nothing more.
- **No rest that refills anything else** (EMS is CH4's, CHQ26).
- **No motion on TOL** (Decision 316's list doesn't include it; leave it out).
- **No change to `tools/sample-table.mjs`**: no stored field moves. If `tests/sample-table.test.mjs` breaks on a
  label, it's a §13 stop.

## 8. The shapes

```js
// Exhaustion lowers current TOL. n is a whole number from 1; anything else is refused.
Engine.gainExhaustion(ch, n)
  // → { ok:true, moved, before, after }   before/after are current TOL (tolLeft(ch).left)
  // → { ok:false, why } — no TOL tracker on this sheet ("This sheet doesn't track TOL."), or a bad amount
// Rest gives TOL back: n hours. Each point takes the hours an Aberration's restHours says (1 without one).
Engine.restHours(ch, n)
  // → { ok:true, moved, hours, before, after }   moved = points given back, never past full; hours = n
  // → { ok:false, why } — no tracker, a bad amount, or already full ("TOL is full.")
Engine.restRate(ch)          // → hours a point takes: the largest restHours among held Aberrations, else 1
```

- Both writers go through `adjustPanelTracker(ch, tolLeft(ch).panelId, ±points)`, so the clamp at 0 Exhaustion and
  the round counting (225, 315) behave as they do now.
- `restHours(ch, n)` gives back `floor(n / restRate)` points, at least 0; an amount that buys no point is refused
  ("Slow Tide: 2 hours a point."). The UI never sends one: its amount is in points and its name shows the hours
  (CHQ36).
- Total (constraint 8): a hostile count (`"lots"`, negative, NaN), a missing panel, a non-object `ch` all return
  `{ ok:false, why }` or a result, never a throw. `restRate` returns 1 on anything it can't read, and ignores a
  `restHours` that isn't a whole number from 1 to 24.
- `tolLeft` gains `exhaustion` (the same number as `spent`). Nothing else changes shape.
- No saved field moves. `migrate()` doesn't change.

## 9. The UI

**The TOL control** (`tolControlHtml(ch)`), on Main's TOL popover and on Trackers' Tolerance block. Both are the same
group:

`[ Gain 1 Exhaustion ] [ 1 ] [ Rest 1 hour ]`

- **Gain Exhaustion** calls `gainExhaustion` with the amount, as one commit. The log line is "Gained n Exhaustion".
- **Rest** calls `restHours` with amount × `restRate` hours, as one commit. The log line is "Rested n hour(s)" (the
  hours). Disabled at full TOL, named "TOL is full" (CHQ35).
- The amount field is today's (`trk-amt`, 1 to 9999, back to 1 after a press, Decision 315). Its names follow the
  amount as typed: "Gain 3 Exhaustion", "Rest 3 hours" (or "Rest 6 hours" with Slow Tide). Enter presses Gain
  Exhaustion; Escape puts it back to 1 (CHQ34).
- Visible labels can be shorter than the accessible names if a phone needs it ("Gain", "Rest 1 h"), but each
  button's accessible name is the full phrase. At 375px the popover's row must not overflow sideways
  (`npm run phone-check`).

**Where things land:**

| Press | Writes | Focus after | Log |
|---|---|---|---|
| Gain Exhaustion (popover) | `gainExhaustion(ch, n)` | Stays on Gain Exhaustion in the redrawn popover | "Gained n Exhaustion" |
| Rest (popover) | `restHours(ch, n × rate)` | Rest, or Gain Exhaustion if Rest is now disabled | "Rested h hour(s)" |
| Gain Exhaustion (Trackers) | as above | Stays on the button; past zero, the Cascade panel opens below as today | as above |
| Rest (Trackers) | as above | As for the popover | as above |
| Tolerance on Trackers (popover) | nothing | Trackers' Tolerance block (`[data-toltrk]`, as today) | — |

**Copy** (drafted; **marked for a voice pass** before merge):
- Trackers' block title: **Tolerance** (CHQ41). The popover's link: **Tolerance on Trackers**.
- The line under the number: **Exhaustion 2** (only above 0).
- The Arcanist panel's `note`: "Every Rupture is Exhaustion equal to its degree: Duds minus Hits. Each hour of
  uninterrupted rest gives back 1."
- The Custom panel's `note`: "Gain Exhaustion as your powers say. Past zero, the Cascade panel opens; whether a spend
  sets one off is your GM's call."
- `atMax` for both: unchanged in sense, "Exhausted. No Spellcraft until TOL is back above zero. An hour's rest gives
  back 1." (Custom's: "…No more TOL to spend…").
- Derived TOL's `description`: "Your body's endurance: how much strain it can carry before it gives out. Exhaustion
  lowers it, from a Rupture, a hazard or anything else that wears you down, and each hour of uninterrupted rest gives
  1 back. At zero you're Exhausted."
- `spellcraftRules.exhaustion`: "Exhaustion is TOL lost: a Rupture is Exhaustion equal to its degree. At zero or below
  you're Exhausted and can't make Spellcraft rolls until TOL is above zero again. Each hour of uninterrupted rest gives
  back 1 TOL; an interrupted hour doesn't count."
- The glossary term: a `gameTerms` row `{ "id": "exhaustion", "title": "Exhaustion", "forms": ["Exhaustion", "Exhausted"], "from": { "rule": "spellcraftRules.exhaustion" } }`, the shape `prot` and `res` use (Decision 287). Check that `termSpans` linking "Exhausted" in the card's and the cast panel's sentences reads well, and say so in the PR.

No "TOL Spent", no flag ids, no build state (constraint 9; `voice.test.mjs`).

## 10. Worked examples, as named tests

Write these first and show each failing on `main` (or say why it already passes).

1. **`tests/engine.test.mjs`: "CH1: Exhaustion lowers current TOL and rest gives it back, through two writers"**. An
   Arcanist with TOL 3 and no Exhaustion. `gainExhaustion(ch, 2)` → `{ moved:2, before:3, after:1 }`;
   `restHours(ch, 1)` → `{ moved:1, hours:1, before:1, after:2 }`; `restHours(ch, 5)` → `{ moved:1, before:2, after:3 }`
   (clamped at full); `restHours(ch, 1)` at full → `{ ok:false, why:"TOL is full." }`; `gainExhaustion(ch, 5)` from 3
   → `after: -2`. The stored count is `trackers.panel["tol-spent"].value` throughout (2, 1, 0, 0, 5).
2. **`tests/engine.test.mjs`: "CH1: Slow Tide makes a point of rest take two hours"**. With Slow Tide held and 2
   Exhaustion: `restRate(ch)` is 2; `restHours(ch, 2)` gives back 1; `restHours(ch, 1)` is refused with Slow Tide's
   reason; `restHours(ch, 4)` gives back 1 more (full). Without it, `restRate` is 1.
3. **`tests/engine.test.mjs`: "CH1: a cast and a Cosmic Intervention gain Exhaustion through the one writer"**. Reuse
   AE3's and AE5b's fixtures: a Rupture 2 moves the count by 2, Nudge by 2. **The guard:** no `adjustPanelTracker(`
   call in `engine.js` names the TOL panel outside `gainExhaustion` and `restHours` (read the source, as the other
   architecture guards do). **Mutation-test it**: put `applyCast`'s old `adjustPanelTracker(ch, cs.panelId, …)` back and
   watch it fail.
4. **`tests/smoke-sheet-play-loadout.test.mjs`: "CH1: Main's TOL popover: Gain Exhaustion lowers the number it
   shows, and Rest gives it back"**. An Arcanist at 3 / 3. Open the popover, press Gain Exhaustion: the popover reads
   "2 / 3", Main's card "2/3", the strip's pill "2"; the log's last label is "Gained 1 Exhaustion". Press Rest: "3 / 3",
   "Rested 1 hour". Rest is now disabled and named "TOL is full". One Undo after each press puts the last back.
5. **`tests/smoke-sheet-play-loadout.test.mjs`: "CH1: an amount gains or rests that much, in one change"**. Type 3,
   press Gain: the button's name was "Gain 3 Exhaustion" before the press, the log says "Gained 3 Exhaustion", the
   count moved by 3, one Undo entry, and the field is back to 1.
6. **`tests/smoke-sheet-strip.test.mjs`: "CH1: Trackers' Tolerance block reads current over max, as the strip, the
   card and the popover do"**. Rewrites the test at `:58`. At 1 Exhaustion of 3: the block's h2 is "Tolerance", its big
   number "2 / 3", the line "Exhaustion 1", and no `[data-tolleft]` line. Past zero (5 of 3): "−2 / 3" in all four
   places, and the Cascade panel is open on Trackers.
7. **`tests/smoke-sheet-play-hits.test.mjs`: the test at `:580`** keeps its name and meaning, pressing Gain
   Exhaustion instead of `[data-trk="tol-spent|1"]`.
8. **`tests/voice.test.mjs`: "CH1: TOL Spent is nowhere a player reads"**. Render every tab of a locked Arcanist and a
   Custom archetype with Uses magic, open the TOL popover, and read the Activity Log after a Gain and a Rest: no
   "TOL Spent", "Spent" beside TOL, "Add 1 to" or "Take 1 off" on the TOL control. The data's player-facing strings
   (`title`, `note`, `atMax`, `description`, `spellcraftRules.exhaustion`) carry no "TOL Spent". Replaces the
   assertions at `:373–376` that pin TOL's old names (keep the SFR half).
9. **`tests/smoke-sheet-play-loadout.test.mjs`: "CH1: Slow Tide's holder rests two hours a point"**. With Slow Tide
   and 2 Exhaustion, the button reads "Rest 2 hours" and gives back 1; the log says "Rested 2 hours".

## 11. Tests beyond the examples

- **Nothing else moves:** before touching the engine, snapshot every computed output over every archetype,
  specialization and trait on `main` (`WORK-ORDERS.md`, *How exact to be*, in a scratch worktree) and diff the branch
  against it. Expected: only `tolLeft`'s new `exhaustion` key.
- **Hostile:** `hostile.test.mjs` already feeds `panel["tol-spent"]` junk (`:82`). Add: `gainExhaustion` and
  `restHours` on that character return a result or a `why`, never throw; a hostile `restHours` on a data Aberration
  is ignored (patch the data in the test).
- **Totality:** both writers and `restRate` on `{}`, `null`, a Professional (no tracker), a Werewolf.
- **Voice:** example 8.
- **Guards to mutation-test:** example 3's writer guard; example 8's "TOL Spent" sweep (put the old title back in the
  data and watch it fail); CHQ35's disabled Rest (remove the disable and watch example 4 fail).

## 12. Steps

1. `git submodule update --init private`, then `npm run test:fast` (a fresh branch from `main`).
2. Take the "nothing else moves" snapshot (§11) on `main`.
3. Write §10's examples; show them failing on `main`.
4. Engine: `gainExhaustion`, `restHours`, `restRate`, `tolLeft`'s `exhaustion`; `applyCast` and `intervene` through
   `gainExhaustion`; the guard. `npm run test:fast`.
5. Data: titles, notes, the Custom option, derived TOL, `spellcraftRules.exhaustion`, the resources comment, Slow
   Tide's `restHours`, the glossary term. `npm run test:fast`.
6. UI: `tolControlHtml`, the popover, Trackers' block, the log lines, Enter. `npm run test:fast && npm run test:sheet`.
7. The rest of §10 and §11; update the expected breaks (§13). `npm run test:sheet && npm run test:table` (a seat's
   sheet draws the same block).
8. The decision, its supersession marks, INDEX, the changelog line, `npm run changelog`, `npm run bump -- 0.100.0`.
9. Run it in the dev preview (`shadows-dev-preview`): an Arcanist's popover and Trackers at desktop and 375px, a
   Slow Tide holder, a Custom with Uses magic, and the Cascade past zero. `npm run phone-check`.
10. `npm run verify`, in **one foreground call**; quote its exit code and `# fail` line in the PR.

## 13. Stop and ask

**Stop and ask the conductor** if:
- Any test outside the expected list below breaks for a reason the order doesn't cover.
- `tests/sample-table.test.mjs` or the sample table needs a change.
- A tool or test assumes a two-digit minor version (`0.100.0`).
- The phone check fails on the popover's row and shorter visible labels don't fix it.
- Something else writes the TOL count that §5 didn't list.

**Expected breaks (not stops; update them in the same change):** the assertions that pin the old names, title or
lines: `smoke-sheet-archetypes-kinds.test.mjs:332` (its h2 check becomes "Tolerance"),
`smoke-sheet-play-hits.test.mjs:587`, `smoke-sheet-play-loadout.test.mjs:1226–1227` and `:1370–1373` (the log labels),
`smoke-sheet-skills-grid.test.mjs:1094` (the popover's control), `smoke-sheet-strip.test.mjs:58`,
`voice.test.mjs:373–376`, `engine.test.mjs:1810` if it pins the title or note, and the version literals the bump
moves.

## 14. Close-out

Follow the `close-the-session` skill for **Rule or shape**:
- Decision N with its INDEX line and the marks on 106, 315 and 340.
- `CHANGELOG.md` under `## [Unreleased] — app 0.100.0`, in player voice:
  "- TOL reads one way everywhere: the number is what you have left. **Gain Exhaustion** takes it down and
  **Rest 1 hour** gives a point back, on Main's TOL card and on Trackers."
- `npm run changelog`, `npm run bump -- 0.100.0`.
- STATE rewritten where it names CH1; the plan's CH1 row marked built; a log entry; a `shipped.md` row.
- **PR title:** `CH1: TOL reads one way (Decision N)`.
- **PR body:** the template's sections, plus **The strings, as they render** (for the voice pass) and **Where the
  order didn't fit** (empty is fine).

**Review checklist:**
- The popover's buttons, pressed in the browser, move the number on the popover, Main's card and the strip the
  way their names say. Also at 375px, and on a seat's sheet in GM mode.
- No "TOL Spent" a player can read, on any tab, in Help or in the Activity Log (`grep -rn "TOL Spent" src/`).
- The writer guard fails when `applyCast`'s old write is put back.
- Drained still leaves current TOL where it was (Decision 109's tests pass untouched).
- The Cascade panel opens past zero from Gain Exhaustion on Trackers, as before.
- Slow Tide's button and log say two hours a point.
- The "nothing else moves" diff shows only `exhaustion`.
- Game data and schemas didn't move.

## 15. Handing it over

The two prompts in `WORK-ORDERS.md` with this order's path, `docs/plans/cybernetics/CH1-tol-one-way.md`, and these
traps:
- **The popover and Trackers are twins.** Change both through one `tolControlHtml`, or one will keep the old + and −.
- **`trkMoved` and the `[data-trk]` binder are shared** with SFR and named pools. Don't change them for TOL; give the
  TOL control its own attribute and binder, and leave every other tracker exactly as it is.
- **Enter in the amount field** clicks a `|1` button by attribute today. The TOL control needs its own Enter.
- **`keepCurrentTOL` is not a spend.** Leave it writing the count directly, and except it from the writer guard by
  name.
- **The data's `note` and `atMax` show on Trackers, and `atMax` is also `casting().why`** (the cast panel's disabled
  reason, `engine.test.mjs:16044`). Reword it in sense only.
