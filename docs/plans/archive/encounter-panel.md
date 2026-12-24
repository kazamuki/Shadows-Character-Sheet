# Work order EN6: The panel, in reach

**Follows:** the encounter-mode plan, closed 2026-12-22 ([`encounter-mode.md`](encounter-mode.md)), whose panel EN2
built. One session, one PR.
**Source:** Ken, 2026-12-23: the panel "can get tall if you have cybernetics", and options "like round reset or end encounter" should
always be visible. Then Impeccable's layout assessment, whose five changes Ken asked to have drafted.
**Built on:** Decisions 361 (the panel), 362 (a control does the same thing wherever it's drawn), 349 and 353 (chrome's switches and
the NCI's block), 160 and 307 (Pin, the sticky head), 374 (a form's pinned foot, and the Undo message above it).

**Status:** drafted 2026-12-23 by Claude (Opus). **Approved by Ken 2026-12-23** ("Approve, all defaults"), so ENQ60–ENQ62 are
their defaults (§4). The build waits for his word.
**Built** 2026-12-23: app 0.116.0, Decision 382.
**Branch:** cut from `origin/main`. PR to `main`. Ships on: encounter mode is already launched (375).
**Cadence:** the three-session loop in [`../../WORK-ORDERS.md`](../../WORK-ORDERS.md): **EN6 build** (Sonnet), then a fresh **EN6 review** (Opus).

**Beside WZ3** (`../wizard-motion/`, its order merged the same day): both touch `shadows.css`, `phone-check.mjs`, the changelog, the next minor
version and the next decision number. Build one, merge it, then the other.

**When sections disagree,** Ken's answers in §4 win, then *Done when* in §1.

**Pre-flight:** 2026-12-23 at `c180b8f7` (app 0.115.0), read against the code. §9 was tried as a throwaway prototype in Chromium, then
removed, except where §15 says otherwise. The character is a wounded Professional with an NCI, five parts, three Conditions and one
limited use.

| Panel height | Window | Today | Prototype |
|---|---|---|---|
| Pinned column, 300px | 900px tall | 1,785px | 1,492px |
| Tablet, 768px | 716px of panel | 1,731px | 1,152px |
| Phone, 390px | 844px tall | 1,867px | 1,628px |

1. **Today, Take a hit starts at 1,048px and End encounter at 1,674px** in the column. Only the title row is sticky, so Turn Reset
   scrolls away too, even when it's due.
2. **All three buttons don't fit one 264px row.** They need about 300px. So End goes in the head and the other two in a bar.
3. **"End encounter" wraps in the head at 300px,** and makes it 68px tall. With the title's letter-spacing at .08em, 6px gaps and 8px of
   padding on the button, "Round 10", "End encounter" and "Unpin" share one 53px row.
4. **The bar floats halfway up a short panel** unless the panel is a column at least as tall as the drawer.
5. **The Undo message lands on the bar** below 1280px. `toastAboveFoot` only knows the GM's hit form today.
6. **No existing test breaks.** The prototype passed every `smoke-sheet*` file, `build.test` and `voice.test`: 682 tests, 0 failed.
7. **One `phone-check` rule breaks, on purpose.** `encounterFloors` wants focus below the head after Cancel. The button Cancel goes back
   to is now in the head (§11).

## 1. Goal

What you press every round stays on the screen, and what you read every round comes before what you read sometimes.

**Done when:**

- However far the panel is scrolled, Round n, End encounter, Turn Reset and Take a hit are on screen, at every width.
- The panel reads: vitals, attacks, then SFR, Magic or Chrome, then Conditions and timers, limited uses, and Stats.
- Each part of your chrome is one line when its name fits, with its switch at the right edge. A running part looks different from an idle
  one without relying on colour.
- The EM pulse, Firewall and System Failure controls sit in a fold that opens by itself when EMS drops or a System Failure is counting.
- From 640px of panel width, the panel is two columns.
- The Undo message never covers the bar.
- Every control writes exactly what it writes today.

**Tier:** Rule or shape: a player-facing layout that replaces part of 361. No rule, saved file or game data moves.

## 2. Versions

- **App:** the next minor.
- Game data, character, table, pack and ruleset: none.
- **Decision N,** the next free number when it's built.

## 3. The decision, drafted in full

```
N. **The encounter panel keeps its round and its two every-round buttons on screen, and reads attacks before resources.**
     *2026-12-23 · Ken + Claude · Touches: encounterPanelHtml, #vdrawer, dhead, encp-bar, Turn Reset, Take a hit, End encounter, Undo toast, toastAboveFoot, syncVitals, chromePartHtml, chromeNciHtml, EMS, Firewall, System Failure check, TOL, bottom sheet, phone-check, W128*
     - **Decided:** End encounter sits in the panel's sticky head beside Round n. Turn Reset and Take a hit are a bar pinned to its foot,
       and Turn Reset is the bar's only highlighted button, when it's due. The order is vitals, attacks, SFR, Magic or Chrome,
       Conditions, limited uses, Stats; from 640px of panel width, vitals and attacks are the left column. A running part is marked and
       bold. The NCI's block is a fold in the panel, opened by itself when EMS drops or a System Failure starts counting, and closed only
       by the player. Below 1280px the Undo message sits above the bar.
     - **Why:** with an NCI and five parts the panel ran 1,785px in a 900px window, Take a hit started at 1,048px, and Turn Reset
       scrolled away while it was due.
     - **Rejected:**
       - All three buttons in the bar: they don't fit 264px, and End, pressed once a fight, would sit beside a button pressed every round.
       - Folding the whole Chrome section: its switches are pressed most rounds.
       - Tabs inside the panel: a fight needs vitals and attacks together.
       - A wider column: 361 turned it down, because the page would jump at every Start and End.
     - **Replaces:** Decision 361 in part: the panel's order, and where Turn Reset, Take a hit and End sit.
     - **Revisit if:** a playtest finds End pressed by mistake, or the fold hides something a player needed.
     - **Built:** app X.Y.Z, PR, log entry.
```

Mark 361 `→ **Superseded in part by Decision N**` with that clause, and its INDEX line to match.

## 4. Questions for Ken, answered 2026-12-23

All three **Default**.

| # | Question | Default |
|---|---|---|
| **ENQ60** | Take a hit is purple in the panel today. In the bar it would sit beside Turn Reset, which turns purple when it's due. Which one stands out? | **Only Turn Reset, and only when it's due.** Take a hit is plain in the bar, and stays purple on Main |
| **ENQ61** | What is the fold called? | **Pulses and hacks · EMS 1 / 1.** The EMS count shows while it's closed |
| **ENQ62** | Does Chrome's popover, used outside a fight, get the fold too? | **No.** It marks running parts the same way, and nothing else in it moves |

## 5. The assumption sweep

By grep over `src`, `tests` and `tools`.

| What | Where | Today | After |
|---|---|---|---|
| `encounterPanelHtml` | `sheet.js:552`, called by `vitalsPanelHtml` | One column; Turn Reset under the head, Take a hit in Actions, End near the foot | §9's order, with two wrappers and the bar |
| `[data-actopen="encend"]`, `[data-actopen="reset"]` | `focusPanelOpener`; the panel's tests | One of each in `#vdrawer` | Still one of each, moved |
| `#vdrawer [data-hitopen]` | `openHitModal`'s return focus, `sheet.js:5846` | The one in Actions | The one in the bar. **Never two**, or focus lands on the wrong one |
| `[data-encsec="actions"] h3` | Focus after the last Nanomed Kit, `sheet.js:6358` | Under Chrome | Moves with its section |
| `sectionFor`, `openEncounterPanel(section)` | Main's cards and the strip's pills | Focus the section's heading | Unchanged |
| `.dhead` | The panel, plain Vitals, the wizard's flyout, Help | Shared styles | Every new rule is scoped to `.vdrawer.encounter` |
| Scroll margins, `64px 0 112px` | `shadows.css:1291` | Clear the head and the Undo message | Also clear a 70px head (touch) and the bar with the message above it: `84px 0 136px` in the prototype |
| `toastAboveFoot` | `shared.js:778` and its six callers there, `app.js:530`, `gm.js:5108` | Lifts over the GM's hit form | Also lifts over the bar while the bottom sheet is open. `syncVitals` calls it too (§15) |
| `body.vitals-pinned .toast` | `shadows.css:1259` | Centred on the page, beside the column | Unchanged: the column never sits under it |
| `chromePartHtml` | The panel and Chrome's popover | The same row whether on or off | Running rows carry a mark in both |
| `chromeNciHtml` | The panel and Chrome's popover | Always open | Inside the fold in the panel; bare in the popover (ENQ62) |
| `[data-empulse]`, `[data-emsplus]`, `[data-sysfailopen]` focus | `sheet.js:6087–6101`, `focusPanelOpener` | Focus the button | The fold must still be open when they do. `takeFocus` refuses a closed fold, and then the section's heading takes it |
| `chromeTimersHtml`, `chromeStateHtml` | The panel and the popover | Outside the NCI's block | Still outside the fold: what's counting always shows |
| `tolPanelHtml` | Magic; Chrome with TOL | In Chrome, between the Draw bar and the parts | In Chrome, after the parts and timers, with space above. Cast a spell still comes before TOL (W195). Magic is unchanged |
| `drawerFloors`, `inView` | `phone-check.mjs` | Opens every fold and measures it | The fold's heading is measured as well: 44px on touch |
| Help's words, `shadows-data.js:5471` | "The panel has your round, your resources and your attacks" | True | Still true. No data change |
| Main's own Take a hit, Trackers' Turn Reset | `sheet.js:2129`, `2464` | As they are | Unchanged (W205 is a separate wish) |

## 6. Read first

- `CLAUDE.md`; SCHEMA §1 *Conventions* (focus and redraws); Decisions 361, 362, 353, 349, 307 and 374.
- `sheet.js`: `encounterPanelHtml`, `pinButtonsHtml`, `chromePartHtml`, `chromeNciHtml`, `focusPanelOpener`, `openActInPanel`.
- `app.js`: `renderDrawer`, `syncVitals`, `openEncounterPanel`, `startEncounter`. `shared.js`: `toastAboveFoot`, `takeFocus`, `keepPlace`.
- `shadows.css`: the block from *The encounter panel (Decision 361)*. `DESIGN.md` for the bar and the running mark.

## 7. Out of scope

- The engine, any writer, any label in the Activity Log, and what a form asks.
- Hiding Main's duplicate controls in a fight (W205).
- Motion on the bar, the marks or the fold. If Ken wants some, it comes after this has been played.
- The vitals panel outside an encounter, the header strip, and the GM's screens.

## 8. The shapes

Nothing saved. One piece of browser state for the fold, held beside `S.encStatsOpen`: which character it's for, whether it's open, and
whether it was needed at the last draw. **Needed** means `run.nci.emsLeft < run.nci.ems`, or `run.timers.length > 0`.

- It starts closed, or open if it's needed at the first draw.
- When it goes from not needed to needed, it opens.
- Nothing else opens or closes it but the player. EMS coming back doesn't close it under their finger.
- Another character starts fresh.

## 9. The UI

**The head,** sticky as now: Round n, End encounter, Unpin (from 1280px), Close. One row at 300px, up to Round 99.

**The bar,** pinned to the panel's foot: Turn Reset and Take a hit, equal widths, at least 44px tall at every width, clear of a phone's
home indicator. In a panel shorter than its window it still sits at the bottom. It stays, and stays live, while a form is open in the
panel: asking for the form that's already open keeps what's typed in it, as today.

**The body:**

| Left, or first | Right, or after |
|---|---|
| Order of Engagement (Round 1); the vitals; **Actions**: Nanomed Kit when you carry one, then the attacks | **SFR**; **Magic**; **Chrome**; **Conditions and timers**; **Limited uses** |

An open form sits above both columns and Stats below both, each at full width. The reading order and the Tab order are the same as in one
column. The two columns start when **the panel** is 640px wide, not the window.

**Chrome,** in order: Draw and its line, Aux and the check, the Draw bar, the parts, what's counting, TOL, the fold.

- **A part's row** keeps its words. Its switch sits at the right edge and never wraps below; a long name wraps beside it.
- **A running part** has a 3px cyan edge and bold words. Its button already says "Switch off".
- **The fold** holds what `chromeNciHtml` draws today.

**Where things land:**

| Press | The panel | Focus |
|---|---|---|
| Turn Reset, or End encounter | Its form opens at the top, in view | The form's heading, as today |
| Apply or Cancel on Turn Reset | The form closes | Turn Reset, in the bar |
| Cancel on End | The form closes | End encounter, in the head |
| Take a hit, then close or apply | The dialog opens over the page, as today | Take a hit, in the bar |
| A part's switch | The row's mark changes and nothing else moves, unless Draw goes over or comes back under | The same row's switch |
| Hit by an EM pulse, or EMS +1 | The fold stays open | As today |
| Cancel on System Failure | The form closes | System Failure check if the fold is open, else Chrome's heading |

## 10. Worked examples, as named tests

In `smoke-sheet-encounter-panel.test.mjs`. Show each failing on `main` first.

- **"EN6 1: Round, End, Turn Reset and Take a hit sit in the parts that don't scroll":** End is in `.dhead`; the other two are in the bar;
  there is one of each in `#vdrawer`.
- **"EN6 2: attacks come before resources, and Conditions after":** the sections' order for a character with chrome, for one with SFR and
  chrome, and for a caster.
- **"EN6 3: only a due Turn Reset is highlighted in the bar":** before anything is logged, after a part is switched on, and after the Reset.
- **"EN6 4: a running part is marked, in the panel and in the popover":** on, off, and a part used rather than switched.
- **"EN6 5: the fold opens when it's needed, and only the player closes it":** closed at full EMS; open after a pulse; still open after
  EMS +1 back to full; closed by a press, and still closed after another press redraws the panel; open again at the next pulse.
- **"EN6 6: focus comes back to the bar and the head":** every row of *Where things land*, at 1300 and 900px.
- **"EN6 7: System Failure opened from the popover, then cancelled, with the fold closed":** focus is on Chrome's heading.

## 11. Tests beyond the examples

- **`phone-check`, `encounterFloors`:** `inView` accepts a control inside the head or the bar when it's on screen; anything else must sit
  below the head **and above the bar**. Add, with the panel scrolled to its middle: both rows are on screen, the head is one row at Round 10,
  the bar touches the panel's foot (the caster is the short one), no part's switch wraps, two columns from 640px and one below, and the
  Undo message is clear of the bar straight after Start.
- **Add a character** to `encounterChars()` with five parts, three Conditions and a limited use. Two parts didn't show the problem.
- **Mutation-test:** the due highlight, the fold's "only the player closes it", the toast's lift on opening, and the bar's place in a short panel.
- **Not expected to change:** any test that exists today (pre-flight 6).

## 12. Steps

1. §10's tests, failing.
2. The panel's order, its two wrappers, the head and the bar.
3. Chrome: the rows, the mark, TOL's place, the fold and its state.
4. The Undo message, then the scroll margins.
5. The two columns.
6. `phone-check`, then docs (§14). Look at it in the dev preview at 1440, 1300, 768 and 390px, in both themes.

After each step and before the push, run what `CLAUDE.md` asks. The area run is `test:sheet`.

## 13. Stop and ask

- "Round 10", "End encounter" and "Unpin" don't fit one row at 300px without changing the words.
- A writer, an Activity Log label or the engine has to change.
- Any existing test breaks.
- The panel or the page scrolls sideways at any width.
- Two columns need a different reading order from one.

**Not a stop:** the version literals the bump moves; `encounterFloors`' focus rule, which §11 rewrites.

## 14. Copy, docs, the PR and the review

**New words,** for the voice pass: the fold's heading, **Pulses and hacks · EMS 1 / 1** (ENQ61). Everything else keeps today's words.

- Decision N, the mark on 361, INDEX §2 and §3; STATE's *Encounter mode* row; `DESIGN.md`, a line on the panel's bar; a log entry;
  `shipped.md`. Move this file to `archive/` when it merges.
- `CHANGELOG.md`, under *The Sheet*:
  - *Improved:* **Turn Reset, Take a hit and End encounter stay on screen in a fight.** Your attacks come right after your vitals.
  - *Improved:* **Chrome takes less room in the encounter panel.** Running parts stand out, and pulses and hacks fold away until you need them.
  - *Look and feel:* **On a tablet, the encounter panel uses two columns.**
- PR title: `EN6: the encounter panel, in reach (Decision N)`. Its body says what every order's PR says, with **Where the order didn't fit**.
  Paste before and after pictures at 1440, 768 and 390px.

**Review checklist**

- [ ] §9's tables, press by press, with touch at 390px, a mouse at 1300px, and a keyboard.
- [ ] A whole fight with five parts: Start, three rounds, a pulse at 0 EMS, a hit, End, Undo.
- [ ] Undo straight after Start on a phone: the message is above the bar at once, not after the next press.
- [ ] Unpinned at 1440px, the panel is a bottom sheet with two columns.
- [ ] A vitals row's popover, opened from the panel, still sits beside its row, in the column and in the sheet.
- [ ] A running part can be told apart in grayscale, and in the light theme.
- [ ] The plain Vitals panel, the wizard's flyout and Help look as they did.
- [ ] At 200% zoom on a laptop, the head and the bar leave room to read between them.

## 15. Handing it over

The prompts are in [`../../WORK-ORDERS.md`](../../WORK-ORDERS.md), with this file's path. This order's own traps:

- **`startEncounter` shows the Undo message before the sheet opens.** Unless `syncVitals` places it again, it sits on the bar until the
  next change.
- **The sheet slides up over .26s.** Lift the message by the bar's height, not by where the bar is on screen during the slide.
- **A `<details open>` put in by `innerHTML` fires `toggle`.** Record the player's choice from a press on the summary. With `ontoggle`, the
  fold opening itself would be taken for a press.
- **The drawer's bottom padding lifts a sticky bar off the foot.** The prototype set it to 0 in an encounter and gave Stats the space.
- **The drawer became a size container** for the two columns. Check nothing fixed or anchored inside it moved.
- **Not prototyped:** the fold's rule in §8 (the prototype's was simpler), the mark in Chrome's popover, the light theme, and 200% zoom.
