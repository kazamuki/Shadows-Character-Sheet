# Work order EN2: the panel

**Plan:** [encounter-mode](../encounter-mode.md), session EN2. The plan's §1 (*the pinned column and the strip*, *one
writer per resource*, *spells stay on the Character tab*, *accessibility*), §2 (*Starting*: Combat Sense for Order of
Engagement), §3 (*The panel*), §5 (*A second Turn Reset*, *Clutter*), and Ken's ENQ1, ENQ5, ENQ9, ENQ10, ENQ12, ENQ18,
with the defaults ENQ21, ENQ24, ENQ25 and ENQ26. It gives EN1's encounter its home: a panel in the vitals column's place
from 1280px and a bottom sheet below, holding the round, Turn Reset, the resources and the actions, with Main's cards
opening it. It settles W195. Timers (EN3), uses (EN4), End's effects and the wrap-up (EN5) come later, and this order
leaves them no placeholder.

**Status:** **approved 2026-12-20** by Ken ("I approve all the defaults then"), in the conductor session, after asking what
ENQ40's "closes the bottom sheet" means. ENQ35–ENQ41 are all Default. Drafted by Claude (Opus), EN1's reviewer, from `main` at `346834b`.
**Branch:** the builder's own, cut from `main`.
**Runs beside:** nothing. EN3 and EN4 wait on it.
**Tier:** Rule or shape, switched off (`FEATURES.encounter`). No character schema bump: EN2 stores nothing in the file.

**Pre-flight:** against `346834b` (`origin/main`, 2026-12-20, EN1 merged). Probes ran in jsdom against the built file (a
scratch test, not committed) and by reading the code. Findings:
- **The encounter's state is EN1's, and every reader EN2 needs exists.** `Engine.encounterState(ch)` returns `{ open,
  round, from, canStart, running, chrome, resetDue }`; `resetDue` already includes the "logged since `at`" test Ken chose
  on EN1's review (`engine.js`, `encounterState`). `trackers.encounter` is `{ round, from, at }`, gated on load and on
  Undo by `_gateEncounter`. EN2 adds no stored field, so it needs no gate.
- **The vitals column is one element in two modes, with one setter.** `#vdrawer` (`index.html:28`) is the flyout below
  1280px and the pinned column from it (`body.vitals-pinned`, CSS `shadows.css:1149–1158`, 300px, `--pin-w`). `syncVitals`
  (`app.js:166`) writes `open`, `aria-hidden` and `inert` from `vitalsShown()` (`app.js:115`). `vitalsColumn()`
  (`app.js:119`) is true when pinned with room and Help's column hasn't taken the place, and `stripShown()` (`app.js:120`)
  is its complement on the sheet. Help's column swaps the drawer out (`HELP_HOSTS.sheet.synced`, `sheet.js:~120`, the
  `vitalsSwapped` flag). Probe at 1300px on Main: `vitals-pinned` set, drawer `aria-hidden="false"`, no `#hdrstrip`. At
  900px: drawer hidden, `#hdrstrip` present.
- **The drawer is redrawn on every render, before the page is bound.** `renderMain` calls `renderDrawer(true)` and only then
  `bindSheet()` (`app.js:~264–265`). `renderDrawer` (`app.js:189`) rebuilds `#vdrawer` from `vitalsPanelHtml(ch)`
  (`sheet.js:406`) inside `keepPlace` and binds its own buttons. So the panel is drawn and bound there, never by
  `bindSheet`.
- **The plan's "Start in the bar" has no bar to sit in where it's needed.** The vitals bar (`sheetVitalsBar`,
  `sheet.js:379`) isn't drawn on Main (`app.js:~259`, `S.section==="main" ? ""`), and while the column is pinned CSS hides
  it on every tab (`body.vitals-pinned .vbar{display:none}`, `shadows.css:1156`; jsdom has no CSS, so the probe still
  finds it on Skills). Wherever the column isn't shown, the strip is (Decision 335), on every tab Main included. So
  Start's places are the column's head and the strip, never the bar (ENQ35).
- **Turn Reset from Main sends the player to Trackers.** Probe: the SFR popover's **Turn Reset** (`data-popreset`) at
  1300px and at 900px closes the popover, sets the tab to Trackers and opens the Reset panel there
  (`openVitalPopover`, `sheet.js:5729–5750`). This is the CH3 complaint the plan started from.
- **The act panels are bound on `#main` only.** `[data-actopen]`, `[data-act]`, `[data-actapply]`, `[data-actcancel]`,
  `[data-encstart]` and `[data-encresetfirst]` are bound in `bindSheet` (`sheet.js:5856–5965`) with
  `main.querySelectorAll`. `actPanelHtml` (`sheet.js:1800`) draws by `S.act.kind`, and its callers decide the place:
  Encounter block (`2166`), under Damage (`2185`), under Armor (`2196`), under Sanity (`2213`). An act panel drawn in the
  drawer would render and do nothing.
- **The weapons' Fire and Reload are bound on `#main` only** (`sheet.js:6458–6470`). The panel's attacks need the same
  binders on its root.
- **`bindVitalControls(root)` is reusable, but thirteen of its handlers return focus by `popEl()` or `#main`.** It binds
  every control a popover holds (`sheet.js:5459–5725`). Its focus returns at 5473, 5485, 5498, 5537, 5624, 5645, 5661,
  5668, 5677, 5686, 5692, 5699 and 5710 look in the popover (`popEl()`) or in `#main`. In the panel they would find
  nothing and drop focus to `<body>`, the slip EN1's review found on End's Cancel. Two of them already ask
  `b.closest(".pop-body")` first (Surge, `5624`, `5710`): that's the pattern to generalize.
- **Cast a spell from a popover is bound outside the binder.** `[data-popcast]` and `[data-pophit]` are bound in
  `openVitalPopover` (`5735–5738`), not in `bindVitalControls`, so the panel binds its own, with `returnTo` its button.
- **Every way to spend SFR is already on the page, in three places.** The SFR popover holds the tracker's −1/+1
  (`trkControlHtml`), the round's count against RoU (`sfrRoundText`), and Start/Stop for each sustained power
  (`vitalPopover`, `key==="sfr"`, `sheet.js:~2080`). The HP popover holds Vitality Surge (`surgeHtml`, `sheet.js:1318`),
  which spends SFR to heal. The panel's SFR section is those, in one place.
- **Combat Sense is the roll for Order of Engagement, and nothing in the data says so.** `combat-sense` is a skill row
  (`shadows-data.js:538`); no field marks it. Naming the id in code fails the architecture guard (Decision 135).
  Decision 336's precedent is a flag on the skill row (`attack: true`, read by GM mode). EN2 adds `initiative: true` and
  one engine reader. No character's values or choices change, so no game-data bump (Decision 68).
- **EN1's stand-in goes.** The Trackers **Encounter** block (`sheet.js:2159–2167`, ENQ33's default) holds Start and End
  until this order. Its seven smoke tests (`tests/smoke-sheet-encounter.test.mjs`, EN1 11 to 15, 13b, 13c) find it by
  `[data-encounter]`, `[data-encstart]` and `[data-actopen="encend"]` (20 hits). They move to the panel's selectors.
- **phone-check fails on `main` already.** On `346834b` its last line is "Over budget at: all." (as EN1's PR recorded),
  so a clean run can't be the bar. EN2's is a diff against `main`, plus new frames that must fit (§11).
- **Versions on `main`:** app 0.106.0, game data 0.73, character schema 0.47. Next free decision: 361. Next free ENQ: 35.

**Carried over** (from EN1's review and build, the latest whose lessons apply):
- **"The round isn't finished" reads one test.** ENQ31's line fired right after a Reset because "a Reset would do
  something" is always true with a power running or chrome on. Ken chose to store `at`, and `encounterState(ch).resetDue`
  now means "something was logged since the round opened and a Reset would do something". Every EN2 control or line that
  says a round is unfinished (Turn Reset's emphasis in the panel's head, any hint) reads `resetDue` and nothing else.
- **A new stored field needs both gates.** Undo didn't gate `trackers.encounter` until the review (Decision 124). EN2
  stores nothing in the file; if a build finds it must, that's a *Stop and ask*.
- **Name focus return for every panel and press.** End's Cancel dropped focus to `<body>`. §9's table names the focus
  target of every press EN2 adds, and §10 tests each.
- **A label that names what an action did reads before the action changes it.** `logSession` had to read
  `stopped`/`chromeOff` before `encounterEnd`. Any label EN2 writes is built from a dry run, as the act panels do.
- **Pushing before reporting.** EN1's order reached `main` by a cherry-pick because #497 merged first. This order's PR
  carries only docs, and is pushed before it's reported.

---

## 1. Goal and Done when

With the switch on, a player starts an encounter from wherever their vitals are, and the encounter's controls are in one
place for the whole fight: the round and Turn Reset, the vitals, SFR and every way to spend it, TOL with **Cast a spell**
first, Chrome, Take a hit, the attacks, Conditions, and End. On a laptop it's the right-hand column; in a thin window or
on a phone it's a sheet over the page that the strip's **Round n** brings back. Nothing a press does differs from the same
press on Main or Trackers. With the switch off, nothing changes.

**Done when:**
- With `?encounter=on` and a locked character, **Start encounter** shows in the vitals column's head when the column is
  shown, and in the strip otherwise. It's one commit, as EN1's was.
- While an encounter is open the column (from 1280px, pinned) **is the panel**: "Round n", **Turn Reset**, the vitals,
  then the sections that apply, then **End encounter**. Below 1280px, or unpinned, the strip shows **Round n**, which
  opens the same panel as a bottom sheet (full screen under 640px wide).
- **Turn Reset** in the panel opens the Reset panel inside the panel. Apply is the same `applyReset` commit as Trackers',
  and the tab doesn't change.
- With an encounter open, the SFR and Chrome popovers' **Turn Reset** opens the Reset panel in the encounter panel, not on
  Trackers. With none open, they do exactly what they do on `main`.
- With an encounter open, Main's **Chrome**, **TOL** and **SFR** cards (and the strip's TOL and SFR pills, ENQ37) open the
  panel at their section, with focus on its heading.
- The SFR section holds the round's spend against RoU, −1/+1, Start and Stop for each sustained power, and Vitality Surge
  where the character has it. The magic section puts **Cast a spell** (or why not) before TOL. The Chrome section holds
  the draw, the parts, the System Failure timers and the NCI block. Each shows only when it applies.
- The panel lists the character's attacks (weapons, natural and chrome weapons) with Fire and Reload, the same writers as
  Main's. Main's weapons are unchanged.
- In Round 1 the panel's head names Order of Engagement's roll: "Order of Engagement: Combat Sense 1d10 + 5", plus any
  kicker dice (the skill the data marks `initiative`, its check as the Skills table writes it).
- **End encounter** opens EN1's End panel inside the panel. The Trackers block is gone.
- Every press in §9's table puts focus where it says. Opening and closing the panel is announced. Esc closes the bottom
  sheet and puts focus back on what opened it.
- With the switch off, nothing renders and nothing moves: no Start, no Round pill, the popovers' Turn Reset still goes
  to Trackers, and `phone-check` matches `main`.

## 2. Tier, versions, numbers

- **Tier:** Rule or shape.
- **App:** **no bump** (switched off, Decision 173). Player lines go in `docs/plans/encounter-mode/changelog-pending.md`.
- **Game data:** **no bump.** `initiative: true` on one skill row changes no character's values or choices (Decision 68).
- **Character, table, pack schema:** no change. EN2 stores nothing in a file.
- **Decisions:** two, **N** and **N+1** (the next free numbers on `origin/main` when built; 361 and 362 today), drafted in
  §3.
- **Flags:** none.

## 3. Decisions, drafted in full

```
N. **The encounter has a panel: the vitals column's place from 1280px, a bottom sheet below, and Start where the vitals are.**
     *2026-12-20 · Ken + Claude · Touches: encounter panel, #vdrawer, vitalsPanelHtml, vitalsColumn, stripShown, the strip, Round pill, Start encounter, bottom sheet, Help's column, initiative, Order of Engagement, Combat Sense, encounterState, Main's Chrome card, TOL card, SFR card, FEATURES.encounter, W195, ENQ35–ENQ41*
     - **Decided:** While an encounter is open the vitals drawer is the encounter panel: Round, Turn Reset and Order of
       Engagement's roll (Round 1); the vitals; then, each only when it applies, SFR with every way to spend it against RoU,
       magic with Cast a spell before TOL, Chrome, Take a hit and the attacks, Conditions; then End. From 1280px, pinned,
       it is the column; elsewhere the strip shows Round n, which opens it as a bottom sheet, full screen under 640px wide.
       Start sits in the column's head or the strip. Main's Chrome, TOL and SFR cards and the strip's TOL and SFR pills open
       the panel at their section. The skill row marked `initiative` names the roll. Switched off until EN5.
     - **Why:** one place for a fight, always one press away, without hiding the sheet (Ken, ENQ1, ENQ18); one element and
       one setter keep focus, inert and Help's swap as they are (166, 335).
     - **Rejected:** a second aside beside the drawer (two setters, two swaps with Help); Start in the bar (not drawn on
       Main or while pinned); a wider column in an encounter (the page jumps at every Start and End); a card on Main for
       casting (W195's alternative: casting starts from the panel, ENQ12).
     - **Replaces:** 335 in part (the column holds the panel in an encounter; the strip gains Start and Round); 340 and 353
       in part (Main's TOL and Chrome cards open the panel in an encounter); 359 in part (the Trackers block, ENQ33, goes).
     - **Revisit if:** a playtest finds the duplicated controls cluttered (W205), or the 300px column too narrow for attacks.
     - **Built:** app unchanged, behind `FEATURES.encounter`; PR #…, `docs/log/2026.md` (encounter-mode EN2).

N+1. **A control does the same thing wherever it's drawn: the act panels, the popovers' controls and the weapons bind to the root they're in, and focus comes back there.**
     *2026-12-20 · Ken + Claude · Touches: bindActControls, bindVitalControls, bindWeaponControls, S.act.where, actPanelHtml, data-popreset, Turn Reset, End encounter, System Failure check, popEl, homeOf, takeFocus, ENQ9*
     - **Decided:** The act panels (Turn Reset, End encounter, System Failure and the rest) draw where they were opened:
       `S.act.where` is "panel" or the tab. One binder per family takes a root: the act panels', the popovers' controls, and
       Fire and Reload. A control returns focus inside the root it was pressed in. With an encounter open, a popover's Turn
       Reset opens the Reset panel in the encounter panel; with none, it goes to Trackers as now.
     - **Why:** a press in the panel that worked only on `#main` would draw and do nothing, and a second copy of a handler
       is a second writer (plan §5).
     - **Rejected:** copying the handlers into the panel (two writers drift); moving every act panel into the encounter
       panel (Trackers keeps its own outside a fight); leaving the popover's Turn Reset on Trackers (the complaint that
       started the plan).
     - **Replaces:** 225 and 349 in part (in an encounter, a popover's Turn Reset opens in the panel). Extends 100 (one form
       in S.act) and 166 (focus goes back where it came from).
     - **Revisit if:** two act panels need to be open at once.
     - **Built:** with Decision N.
```

## 4. Questions for Ken

All seven answered by Ken, 2026-12-20: **Default**.

| # | Question | Default |
|---|---|---|
| ENQ35 | Start's place, since the bar isn't drawn on Main or while the column is pinned (ENQ26 said the bar)? | The column's head when the column shows, the strip otherwise: wherever the vitals are, on every tab. |
| ENQ36 | The full vitals readout (stats, TOL, WILL and SAN breakdowns) while the drawer is the panel? | Kept, under a closed **Stats** disclosure at the panel's foot. Rejected: dropping it (a stat lookup mid-fight would mean leaving the panel). |
| ENQ37 | The strip's TOL and SFR pills in an encounter? | They open the panel at their section, as Main's cards do (ENQ9). HP, Pain, SAN and LUCK keep their popovers. |
| ENQ38 | Below 1280px, does Start open the panel at once? | Yes: the bottom sheet opens on Round 1 with focus on its heading. |
| ENQ39 | Order of Engagement's roll? | A data flag, `initiative: true` on Combat Sense, read by `encounterState`. The head shows it in Round 1 only. Nothing is stored or rolled (ENQ21). |
| ENQ40 | A tab press while the bottom sheet is open? | Closes it, as it closes the flyout (Decision 166); **Round n** reopens it. The column doesn't close (it isn't a flyout). |
| ENQ41 | An archetype form's switch (Werewolf Form) in the panel? | Not in EN2: it stays on Main (Decision 282 makes Main its one place). A wish if a playtest wants it. |

## 5. The assumption sweep

| What changes | True today (where) | True after | Readers, renders, text that points at it |
|---|---|---|---|
| `#vdrawer`'s content | `vitalsPanelHtml(ch)` always (`sheet.js:406`, drawn by `renderDrawer`, `app.js:189`) | The encounter panel while `featureOn("encounter") && encounterState(ch).open`, else the same vitals panel | `syncVitals` (`app.js:166`), `vitalsHandBack` (`158`), Help's swap (`sheet.js:~120`), `keepPlace`'s selectors in `renderDrawer` (`["#main [data-vitals-toggle]", "#main [data-vpop]"]`), smoke tests reading `#vdrawer` (`smoke-sheet-strip`, `-help-panel`, `-play-hits`, `-archetypes-kinds`; unchanged switched off) |
| The drawer's geometry below 1280px | A right-hand flyout, 300px (`shadows.css:1111`) | Unchanged for vitals; in an encounter, a bottom sheet (full screen under 640px) | CSS only; `phone-check`'s frames (§11); the scrim (`#vscrim`) |
| The vitals column's head | "Vitals", Pin/Unpin, Close (`vitalsPanelHtml`) | Gains **Start encounter** while closed and startable (ENQ35) | `vitalsColumn()`; `encounterState(ch).canStart` |
| The strip | HP, Pain, Cond, SAN, LUCK, TOL, SFR (`sheetStripHtml`, `sheet.js:359`; `renderStrip`, `app.js:137`) | Plus **Start encounter**, or **Round n** while open, outside the sideways row | `phone-check`'s header budget; `smoke-sheet-strip.test.mjs` (unchanged switched off); `renderStrip`'s `keepPlace` selectors |
| Main's Chrome, TOL, SFR cards | Open their popovers (`data-vpop`, `sheet.js:604`, `607`, `~612`; bound `5821`) | In an encounter, open the panel at their section | `openVitalPopover`; the strip's pills (`app.js:154`); the cast panel's focus list (`sheet.js:5380–5383`, `[data-vpop="tol"]`, `[data-vpop="chrome"]`): in an encounter it returns focus to the panel's **Cast a spell** |
| `data-popreset` | Closes the popover, Trackers, Reset panel (`sheet.js:5739`) | In an encounter, the Reset panel in the encounter panel; else unchanged | EN1 12's "two doors" (the SFR popover), the Chrome smoke tests (switched off, unchanged) |
| The act panels' place | Each caller draws `actPanelHtml` by kind (`2166`, `2185`, `2196`, `2213`) | `S.act.where`: "panel" draws only in the panel, else as now | `newActForm`, `[data-actopen]` (where it was pressed), the four callers, `[data-encresetfirst]` (EN1: opens Reset; in the panel, in the panel) |
| The act panels' binders | `bindSheet`, `main.querySelectorAll` (`5856–5965`) | `bindActControls(root)`, called for `#main` and the drawer | Every branch of the `[data-actapply]` chain (reset, rest, focused, nanomed, sanbreak, sanrest, sysfail, encend, wear); its focus returns (`takeFocus(document.querySelector(…))`) |
| `bindVitalControls`' focus returns | `popEl()` or `#main` (13 sites, listed in the pre-flight) | `homeOf(el)`: the popover body, the panel, or `#main`, whichever holds the pressed control | Every control the panel reuses: tracker steppers, Start/Stop, Surge, chrome switch/use, EMS, pulse, clear-early, Conditions, TOL's controls |
| Fire and Reload | Bound on `#main` (`6458–6470`) | `bindWeaponControls(root)` for `#main` and the drawer | Loadout's own rows (the same binder) |
| The Trackers **Encounter** block | Start/End, EN1's stand-in (`2159–2167`) | Gone | EN1 11–15, 13b, 13c (selectors move to the panel); Log session's line stays (`2478`) |
| `encounterState(ch)` | `{ open, round, from, canStart, running, chrome, resetDue }` | Adds `initiative: { name, total, kickers } \| null` | The panel's head; engine totality sweep |
| A skill row's `initiative` | Absent | `true` on `combat-sense` only | `encounterState`; `engine.test.mjs`'s unread-key guard (Decision 135); CRB conformance of skill rows (a test that compares rows to the book: the flag is ours, like `attack`) |

**Text that points at what moves.** `grep -rn "Turn Reset\|Trackers" src/data/shadows-data.js` finds `sheetGuide` lines
and `appCopy` that send a player to Trackers for Turn Reset. None changes while the switch is off; each that names
Trackers as Turn Reset's only home is listed in the PR for EN5's launch to reword (not edited here). `grep -n "Pin
vitals\|main-pin" src/ui/sheet.js` (Main's Pin button) is unchanged.

## 6. Read first

- `CLAUDE.md`: constraints 3, 5, 9; *Decisions*; *Change tiers*.
- `docs/SCHEMA.md` §4: Decisions 100 (one form in S.act), 160 and 335 (the pinned column and the strip), 166 (the flyout's
  focus and Esc), 225 (SFR's round), 282 (forms switch on Main), 307 (the page's scroll box), 336 (`attack` on a skill
  row), 340 and 353 (Cast, the Chrome card), 349 (chrome's round), 359 and 360 (EN1).
- `src/ui/app.js`: `vitalsShown`, `vitalsColumn`, `stripShown`, `renderStrip`, `syncVitals`, `openVitals`,
  `closeVitals`, `renderDrawer` (`100–222`), `renderMain` (`234`).
- `src/ui/sheet.js`: Help's host (`~100–150`), `sheetStripHtml` (`359`), `vitalsPanelHtml` (`406`), `renderShMain`'s
  cards (`564–640`), `surgeHtml` (`1318`), the act-panel family (`1524–1810`), `chromePartHtml`, `chromeTimersHtml`,
  `chromeNciHtml`, `tolBlockHtml`, `vitalPopover` (`2000–2120`), `renderShTrackers`' Encounter block (`2159`),
  `openHitModal` (`5008`), `openCast` (`5386`), `bindVitalControls` (`5459`), `openVitalPopover` (`5729`), `bindSheet`'s
  act binders (`5856–5965`) and weapons (`6458`).
- `src/ui/shared.js`: `takeFocus` (`363`), `announce` (`102`), `openPopover`/`placePopover` (`931–990`), `keepPlace`.
- `src/styles/shadows.css`: `.vdrawer` and the pinned rules (`1111–1158`), Help's column (`1160–1220`).
- `tests/smokekit.mjs` (`openSheet` takes `{ width }`), `tests/smoke-sheet-encounter.test.mjs` (EN1's), `tools/phone-check.mjs`.

## 7. Out of scope

- **Timers** (EN3): System Failure's stay in the Chrome section as they are; no Conditions with a length.
- **Uses** (EN4) and **End's effects and the wrap-up** (EN5): no placeholder sections.
- **Hiding Main's duplicates** (W205): Main's cards, weapons and verbs stay as they are.
- **Turning the switch on**, `CHANGELOG.md`, an app bump, Vocab rows (EN5 adds Encounter, Round and Scene with the launch;
  the words show only with the switch on until then).
- **A keyboard shortcut** for the panel. **Named pools** and **feeding** (they stay on Main). **Forms** (ENQ41).
- **GM mode.** A seat's read-only sheet draws no panel (`S.screen==="table"`).

## 8. The shapes

**Stored:** nothing.

**Data:** `initiative: true` on the `combat-sense` skill row in `src/data/shadows-data.js`, beside its other keys. No
other row carries it. No `gamedataVersion` bump (Decision 68).

**Engine** (total, constraint 8):
- `encounterState(ch)` gains `initiative`: the first skill row with `initiative === true`, as `{ name, total, kickers }`
  from `skillLine(ch, id)`'s check, as Main's Combat skills table shows it, or `null` when no row has the flag
  or the line can't be read. A closed encounter or garbage reads `initiative: null`. No other engine change.

**UI state** (not stored): `S.encPanel`: the section to open at (`"sfr"`, `"magic"`, `"chrome"`, or null for the top).
`S.act.where`: `"panel"` when an act panel was opened from the panel or from a popover in an encounter, else unset (the
tab draws it, as now). The bottom sheet's open state is `S.vitalsOpen`, the same flag the flyout uses.

## 9. The UI

Everything here shows only when `featureOn("encounter")`, on a locked character's sheet (`S.screen==="sheet"`).

**Start.** In the column's head (beside Pin) while the column shows, or at the strip's end, outside its sideways row
(as the bar's Vitals toggle sits outside its row), while it shows: **Start encounter**, while `canStart.ok`. Unlocked:
nothing. Start commits as EN1's did ("Started an encounter").

**The panel** (the drawer while open):
1. **Head:** "Round n" as its heading; **Turn Reset** (primary while `resetDue`, plain otherwise); in Round 1 only, "Order
   of Engagement: Combat Sense 1d10 + 5" (from `initiative`; nothing when null); Close below 1280px, Unpin from it, as now.
2. **Vitals:** HP, Pain, Conditions' count, SAN, LUCK and Ç, the same rows as the vitals panel, each opening its popover to
   the panel's left (`scope "#vdrawer"`, as now). SFR and TOL aren't repeated here: they lead their sections.
3. **SFR** (a character with SFR): the count over max and the round's line against RoU (`sfrRoundText`), −1/+1, each
   running power with Stop and each startable one with Start (the popover's rows), and Vitality Surge's row where
   `Engine.surgeable(ch)` lists one.
4. **Magic** (a character with TOL and no chrome): **Cast a spell** first, or the reason it can't (W195, Decision 340),
   then TOL over max, Gain Exhaustion, Rest 1 hour and Ask your patron (`tolBlockHtml`'s pieces, casting first).
5. **Chrome** (a character who runs chrome): the draw bar and line, the TOL block with Cast first (Decision 353: one
   section, as one card), each part's Switch or Use, the System Failure timers, the NCI block.
6. **Actions:** **Take a hit**; the attacks, each a compact row (name, Attack, Dmg, rounds left) with Fire and Reload where
   Main has them; natural and chrome weapons as Main lists them.
7. **Conditions:** the active Conditions with Clear, and Add (`conditionsHtml`).
8. **End encounter.** Then, closed, **Stats** (ENQ36): the vitals panel's stat and derived rows.

A section shows only when it applies (ENQ24). Each section has a heading that takes focus (`tabindex="-1"`).

**The bottom sheet** (below 1280px, or unpinned): the same panel, rising from the bottom over the page with the scrim,
at most about 70% of the window's height and scrolling inside; under 640px wide, the whole screen. Opened by the strip's
**Round n**, by Start (ENQ38), by Main's cards and the strip's TOL and SFR pills (ENQ37), or by a popover's Turn Reset.
Esc closes it (one layer, Decision 166), as do Close, the scrim and a tab press (ENQ40).

**Help's column.** From 1280px, Help's column and the panel don't show at once: Help takes the place as it takes the
vitals' today (the strip and its Round pill come back). **Round n** while Help's column is open closes Help and the panel
returns.

**Announcements.** Opening the bottom sheet announces "Encounter, Round 3". A Turn Reset applied in an encounter announces
"Round 4" (once, after the commit). Closing announces nothing (focus moving says it).

**Where things land** (record, view and focus for every press EN2 adds):

| Press | Record | View after | Focus |
|---|---|---|---|
| Start (column head) | "Started an encounter" | Column is the panel, Round 1 | The panel's heading |
| Start (strip) | "Started an encounter" | Bottom sheet opens, Round 1 (ENQ38) | The panel's heading |
| **Round n** (strip) | none | Bottom sheet opens (Help's column closes, from 1280px) | The panel's heading |
| Close, Esc, scrim, tab press | none | Bottom sheet closes | **Round n** in the strip (a tab press: the new tab's title, as now) |
| Main's Chrome/TOL/SFR card, strip's TOL/SFR pill | none | The panel at that section (bottom sheet opens if needed) | That section's heading |
| Panel's **Turn Reset** | none | The Reset panel inside the panel, under the head | The Reset panel's heading |
| Reset's **Apply** (in the panel) | `applyReset`, Trackers' label | Panel, the new round | The panel's **Turn Reset** |
| Reset's **Cancel** (in the panel) | none | Panel | The panel's **Turn Reset** |
| A popover's **Turn Reset** in an encounter | none | The Reset panel in the encounter panel (bottom sheet opens if needed); tab unchanged | The Reset panel's heading |
| Panel's **End encounter** | none | EN1's End panel inside the panel | Its heading |
| End's **Apply** | EN1's End commit | The vitals panel again (the drawer stops being the panel); bottom sheet closes | **Start encounter** where it now shows |
| End's **Cancel** | none | Panel | The panel's **End encounter** |
| End's **Turn Reset first** | none | The Reset panel in the panel | The Reset panel's heading |
| **Take a hit** (panel) | as now | The hit modal | Back to the panel's **Take a hit** on close |
| **Cast a spell** (panel) | as now | The cast panel (modal) | Back to the panel's **Cast a spell**, or the magic section's heading once Cast is disabled |
| Fire, Reload, −1/+1, Start/Stop, Surge, chrome Switch/Use, Conditions (panel) | as on Main/Trackers | Panel, redrawn | The same control in the panel (or its section's heading if it's gone or disabled) |
| System Failure check (panel's Chrome section) | as now | The System Failure act panel inside the panel | Its heading |

**Copy** (drafted; **voice pass**: the builder pastes each as it renders into the PR): "Start encounter"; "Round 3" (head
and strip pill); "Order of Engagement: Combat Sense 1d10 + 5"; the section headings "SFR", "Magic", "Chrome", "Actions",
"Conditions", "Stats"; "End encounter"; the announcements "Encounter, Round 3" and "Round 4"; the pill's accessible name
"Round 3, open the encounter". Tool voice: the player is mid-fight.

## 10. Worked examples, as named tests

Engine (`tests/engine.test.mjs`), written first and shown failing on `main`:
1. `EN2 1: encounterState names Order of Engagement's roll` — an open encounter on a locked character: `initiative.name`
   is the flagged skill's name and `initiative.total` equals `skillLine(ch, "combat-sense")`'s total (the test reads the
   flagged row from the data, never the id by hand); closed: `null`; garbage character: `null`, no throw.
2. `EN2 2: one skill row carries initiative` — the data has exactly one row with `initiative === true`.

Smoke (a new `tests/smoke-sheet-encounter-panel.test.mjs`, booted with `shadows.feature.encounter: "on"` and the width
named):
3. `EN2 3: switched off, no Start, no Round pill, and the popover's Turn Reset goes to Trackers` — 1300px and 900px, booted
   without the key: no `[data-encstart]` anywhere, no Round pill; the SFR popover's Turn Reset lands on Trackers (as on
   `main`).
4. `EN2 4: Start sits where the vitals are` — 1300px on Main: Start in `#vdrawer`'s head, none in the strip; 900px on Main
   and on Skills: Start in `#hdrstrip`, none in the drawer.
5. `EN2 5: from 1280px the column is the panel` — 1300px, Start: `#vdrawer` holds "Round 1", Turn Reset, the vitals rows,
   End encounter; focus on the panel's heading; `#hdrstrip` absent.
6. `EN2 6: below 1280px Round n opens the panel as a bottom sheet` — 900px, Start: the sheet opens (ENQ38) with focus on its
   heading; Esc closes it and focus is on the strip's **Round 1**; pressing it reopens.
7. `EN2 7: Turn Reset in the panel stays in the panel and is Trackers' writer` — an Upyr with two running powers, Start,
   the panel's Turn Reset: the Reset panel is in `#vdrawer`, the tab hasn't changed; Apply: "Round 2", the audit's label is
   the one Trackers writes for the same press, and the character deep-equals the same press made from Trackers on a twin
   (`meta` aside); focus on the panel's Turn Reset.
8. `EN2 8: a popover's Turn Reset opens in the panel during an encounter` — 1300px, Main's SFR popover's Turn Reset with an
   encounter open: the Reset panel in `#vdrawer`, the tab still Main; Apply counts the round.
9. `EN2 9: Main's cards open the panel at their section` — a caster (TOL card), an SFR character, a chrome character: each
   card press (and the strip's TOL/SFR pill at 900px) puts focus on its section's heading in the panel; no popover opens.
10. `EN2 10: the SFR section is every way to spend SFR` — an Upyr with Vitality Surge: the round's line against RoU, −1/+1,
    Stop for each running power, Start for a startable one, the Surge row; +1 in the panel moves `sfr.spent` and
    `sfr.turn` as the popover's does, and focus stays on +1.
11. `EN2 11: magic puts Cast first and says why it can't` — a Grimoire caster: **Cast a spell** precedes the TOL count; at
    TOL 0 the reason shows in its place; Cast opens the cast panel and closing it returns focus to the panel's Cast.
12. `EN2 12: attacks fire from the panel through Main's writer` — a character with a magazine weapon: Fire in the panel
    writes the label Main's Fire writes and spends the same rounds; focus stays on Fire (or Reload once empty).
13. `EN2 13: End from the panel, and focus after` — Start, End encounter in the panel, Cancel: focus on the panel's End;
    End, Apply: the drawer is the vitals panel again, focus on Start encounter; one Undo restores the open encounter.
14. `EN2 14: Help's column and the panel take turns` — 1300px, encounter open, Help opened: the drawer is inert, the strip
    and its Round pill show; Round 1 closes Help and the panel has focus.
15. `EN2 15: a control in the panel returns focus in the panel` — for each family the panel reuses (a chrome Switch, a
    Condition's Clear, Stop on a running power): after the press, `document.activeElement` is inside `#vdrawer`, never
    `<body>`.

EN1's smoke tests (`smoke-sheet-encounter.test.mjs`, EN1 11–15, 13b, 13c) move to the panel's selectors (Start in the
strip or column, End in the panel); what each asserts doesn't change.

## 11. Tests beyond the examples

- **Totality:** `encounterState` stays in the engine's totality sweep with `initiative`.
- **Voice:** `voice.test.mjs` passes with the new strings.
- **The unread-key guard** (`engine.test.mjs`, Decision 135) sees `initiative` read.
- **phone-check:** extend `tools/phone-check.mjs` with an open encounter (the switch on, a locked chrome caster with SFR,
  so every section shows) at 1300px pinned (the panel as the column), 768px and 390px (the bottom sheet open): no
  sideways overflow in the page or the panel, the header within its budget with the Round pill, controls at the finger
  sizes it already checks. **Passing:** run it on `main` and on the branch and diff the outputs: no line that passed on
  `main` fails on the branch, and the new encounter frames report no overflow. The run still ends "Over budget at: all."
  as `main` does (B19).
- **Mutation-test** (§12 step 9): make `bindActControls` bind only `#main` (EN2 7 must fail); make `homeOf` return `#main`
  always (EN2 15 must fail); make `data-popreset` ignore the encounter (EN2 8 must fail); show the panel with the switch
  off (EN2 3 must fail). Each mutation is checked for a second path that already covers the line.

## 12. Steps

1. `git submodule update --init private`; `npm run test:fast` on the fresh branch.
2. Write §10's examples 1–2 and 3–15; run them; show they fail on `main` (paste the output). Run `npm run phone-check`
   on `main` and keep its output.
3. Data and engine: `initiative: true` on Combat Sense; `encounterState`'s `initiative`. `npm run test:fast`.
4. The binders first, with no panel yet: `bindActControls(root)`, `bindWeaponControls(root)`, `homeOf(el)` in
   `bindVitalControls`' thirteen returns; `bindSheet` calls the new binders for `#main`. Nothing a player sees changes:
   `npm run test:fast && npm run test:sheet` must pass untouched.
5. `S.act.where` and the four callers; `data-popreset` in an encounter. `npm run test:sheet`.
6. The panel in `renderDrawer` (`vitalsPanelHtml`'s encounter branch), its binding there, Start in the head and the strip,
   the Round pill, the bottom sheet's CSS, Main's cards and the strip's pills, Help's turn-taking, the announcements.
   Remove the Trackers block. Move EN1's smoke tests to the new selectors. `npm run test:fast && npm run test:sheet`.
7. Examples 3–15 pass. `npm run test:sheet`.
8. **The walkthrough**, in the dev preview (`shadows-dev-preview`) with `?encounter=on`, at 1440px (pinned), 900px and
   390px, with a locked chrome caster with SFR seeded: Start; a Turn Reset from the panel and one from Main's SFR popover;
   Cast; Fire; a chrome Switch; Take a hit; End with a power kept; Undo; then Help's column at 1440px. Then
   `?encounter=off`: nothing. Page text or screenshots of each state go in the PR.
9. The mutation tests (§11), each against the built code, pasted.
10. `npm run phone-check` on the branch, diffed against step 2's; `npm run verify`.

## 13. Stop and ask

**Stop and ask the conductor if:**
- a press in the panel needs a writer the same press on Main or Trackers doesn't use (a second writer);
- the panel can't live in `#vdrawer` without a second inert or focus setter;
- anything must be stored in the character file;
- a test outside §5's list breaks for a reason other than EN1's moved selectors;
- `phone-check` fails a frame on the branch that passes on `main`;
- a player-visible string shows with the switch off.

**Not a stop:** EN1's seven smoke tests moving to the panel's selectors; the strip's `keepPlace` selectors gaining the
Round pill; a CRB-conformance test on skill rows that needs `initiative` listed beside `attack` as one of the app's own
keys.

## 14. Close-out

`close-the-session` skill, *Rule or shape*:
- Decisions N and N+1 pasted into `SCHEMA.md` §4, *Built* filled; INDEX §3 lines under **Encounters on the sheet**;
  supersession marks on 335, 340, 353 and 359 (in part), and 225 and 349 (in part), with their INDEX lines.
- SCHEMA §2 (the game data): `initiative` on a skill row.
- `docs/plans/encounter-mode/changelog-pending.md`: draft player lines ("The encounter has its own panel: the round, Turn
  Reset, your resources and your attacks in one place." / "Main's Chrome, TOL and SFR open it while a fight is on.").
  No `CHANGELOG.md` line, no app bump.
- The plan: EN2's row **built**, with the PR; §3's Start sentence corrected to ENQ35's answer; ENQ35–ENQ41 into §6 with
  Ken's answers.
- `WISHLIST.md`: W195's Plan line, settled by EN2. W205's stays set aside.
- STATE §3's row: EN2 built, EN3 and EN4 next. `docs/log/2026.md` entry; `docs/log/shipped.md` row "(switched off; no app,
  data or schema bump)".
- **PR title:** `EN2: the encounter panel, switched off (Decisions N, N+1)`. Body: the template's sections, **Where the
  order didn't fit** (empty is fine), "The walkthrough, done" with what was seen at each width, the voice pass's strings,
  the phone-check diff, and the guide lines that name Trackers as Turn Reset's home (for EN5).

**Review checklist** (beyond the suite passing):
- [ ] One writer: the panel's Turn Reset and Trackers' give the same character and label (EN2 7), and the reviewer's own
      press of each in the preview.
- [ ] Every binder the panel uses is the shared one: `grep -n "querySelectorAll(\"\[data-actapply\]\")\|\[data-fire\]"
      src/ui/sheet.js` finds each bound once, inside its `bind…Controls(root)`.
- [ ] No focus is dropped: EN2 13 and 15, and the reviewer tabs through each section in the preview at 1440px and 390px
      and presses one control in each.
- [ ] The popover's Turn Reset with no encounter is `main`'s (EN2 3) and the reviewer's own look.
- [ ] "Round unfinished" reads `resetDue` only: `grep -n "resetDue\|\.due\b" src/ui/` finds no other test.
- [ ] Switched off, nothing renders: EN2 3, and the reviewer's own look with `?encounter=off` at 1440px and 900px.
- [ ] `phone-check`'s diff against `main` is in the PR and shows no new failure; the encounter frames show no overflow.
- [ ] Bottom sheet: Esc, Close, scrim and a tab press each close it with focus as §9 says; a screen reader hears
      "Encounter, Round n" on open.
- [ ] Every §9 string is in the PR's voice-pass list.

## 15. Handing it over

The two prompts in `docs/WORK-ORDERS.md` with this order's path, `docs/plans/encounter-mode/EN2-the-panel.md`. This
order's traps:
- **`#main` is baked into the binders.** Step 4 moves them to roots before any panel exists, so a break shows as a failing
  existing test, not a dead button in a new place.
- **The drawer is drawn before the page is bound** (`renderMain`: `renderDrawer(true)` then `bindSheet()`). Bind the
  panel in `renderDrawer`, and don't let `bindSheet` bind the drawer's controls a second time (a double commit per press).
- **`popEl()` returns null outside a popover.** Every focus return in a shared binder asks `homeOf(el)` first.
- **jsdom has no CSS.** The pinned bar is hidden by CSS only, so tests read `vitalsColumn()`/`stripShown()` and the
  elements' places, never computed visibility. The bottom sheet's geometry is proved by `phone-check`, not jsdom.
- **One `S.act`.** An act panel opened in the panel draws only there (`where:"panel"`); Trackers must not draw it too.
- **Help's swap already exists.** Reuse `vitalsSwapped` and `synced`; a second swap for the panel is a second setter.
- **`resetDue` is the only "unfinished round" test** (EN1's carried-over miss).
- **The skill id stays in the data.** The head reads `encounterState(ch).initiative`; neither UI nor engine names
  `combat-sense`.
