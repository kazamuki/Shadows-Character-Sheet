# Work order EN7: A panel as wide as you want

**Follows:** EN6 ([`archive/encounter-panel.md`](archive/encounter-panel.md), Decision 382). One session, one PR.
**Source:** Ken, 2026-12-23, after EN6: "the sidebar should be resizable - at least in encounter mode", with "some elements side-by-side if
it had enough room"; adding a Condition "drops down a huge list", so use "a pop out to select a condition (with maybe a filter)"; and an
underlined word in a popout "always shows as if I was hovering it".
**Built on:** Decisions 160 (Pin, and popouts to the left), 307 (the page's scroll box), 335 (the strip), 382 (two columns), 107 and 283 (the
Condition list), 139 (tips).

**Status:** drafted 2026-12-23 by Claude (Opus). **Approved by Ken 2026-12-23** ("Approve, all defaults"), so ENQ63–ENQ66 are
their defaults (§4). The build waits for his word.
**Branch:** cut from `origin/main`. PR to `main`. Ships on.
**Cadence:** the three-session loop in [`../WORK-ORDERS.md`](../WORK-ORDERS.md): **EN7 build** (Sonnet), then a fresh **EN7 review** (Opus).

**Beside WZ3** ([`wizard-motion/WZ3-picks-and-points.md`](wizard-motion/WZ3-picks-and-points.md)): both touch `shadows.css`, `shared.js`,
`phone-check.mjs`, the changelog, the next minor version and the next decision number. Build one, merge it, then the other.

**When sections disagree,** Ken's answers in §4 win, then *Done when* in §1.

**Carried over from EN6's review:** headless Chromium draws no scrollbar. On Windows one takes 15px from the panel and 15px from the page,
so every width here allows for both.

**Pre-flight:** 2026-12-23 at `54584be4` (app 0.116.0), read against the code. §9 was tried as a throwaway prototype in Chromium, then
removed. The character is a wounded Professional with an NCI, five parts and three Conditions.

| Panel width | Layout | Panel height |
|---|---|---|
| 300px, today | one column | 1,516px |
| 360px | one column | 1,327px |
| 480px | one column | 1,304px |
| 520px | two columns | 1,180px |
| 560px | two columns | 1,102px |
| 700px | two columns | 1,000px |

1. **The sheet can't go below 820px.** At 810px Main's Stats spill 4px sideways, and at 800px 9px; every other tab fits at 720px. With the
   page's scrollbar, that's 840px of window beside the panel.
2. **Two columns fit from 505px of panel,** down from 640px. `encounterFloors` passed at 505 (two columns) and 503 (one). A 1366px laptop
   can reach 526px, so it gets them, scrollbar included. A 1280px window stops at 440px and stays one column.
3. **The open list adds 740px to the 300px panel.** As a popout it adds nothing.
4. **Popouts run off short windows today.** Only one opened from the strip has a height limit. The Pain & Conditions popout with its list
   open ends at 1,127px in a 900px window from the panel, and at 1,414px from Main, and doesn't scroll. The new picker did the same at 600px.
5. **The underline is a bug.** An underlined word is a button, and `openPopover` focuses the first button in the popout. Opening SAN focuses
   WILL, and a focused word turns cyan and opens its tip.
6. **Ten existing tests break, all because the list is no longer in the page** (§11). The other 681 in `smoke-sheet*`, `build.test` and
   `voice.test` passed.

## 1. Goal

You set how wide the pinned panel is, it uses the room, and adding a Condition doesn't push anything around.

**Done when:**

- From 1280px, pinned, you can drag the panel's left edge, or focus it and use the arrow keys. A double-click goes back to 300px.
- The width is remembered by this browser, and is the same in and out of an encounter.
- The sheet beside it never spills sideways, on any tab, at any window size.
- The encounter panel is two columns from 505px.
- **Add a Condition**, in the panel and on Main, opens a popout with a filter. Nothing in the panel or the page moves when it opens.
- In Pain & Conditions the list still opens in place, with the same filter.
- No popout runs off the window. A tall one scrolls.
- Opening a popout never lights up an underlined word or opens its tip.

**Tier:** Rule or shape: two player-facing behaviours. The underline and the height limit are Fixes that ride along. No rule, saved file
or game data moves.

## 2. Versions

- **App:** the next minor.
- Game data, character, table, pack and ruleset: none.
- **Decisions N and N+1,** the next free numbers when it's built.

## 3. The decisions, drafted in full

```
N. **The pinned panel is as wide as the player sets it, and the encounter panel uses two columns from 505px.**
     *2026-12-23 · Ken + Claude · Touches: #vdrawer, vsplit, --pin-w, Pin, vitals-pinned, vitalsColumn, syncVitals, shadows.ui.vitalsWidth, encp-cols, encounter panel, vitals panel, #app, footer, toast, W128*
     - **Decided:** From 1280px the pinned panel's left edge drags, or takes the arrow keys, from 300px up to 720px, always leaving the sheet
       840px of the window. A double-click puts it back to 300px. The width is this browser's, and is the same in and out of an encounter.
       A window too narrow for it shows the panel narrower and forgets nothing. The encounter panel is two columns from 505px of panel.
     - **Why:** Ken: at 300px it's very thin, and with room its sections can sit side by side. At 520px a full chrome panel is 1,180px tall,
       not 1,516px.
     - **Rejected:**
       - A panel that widens only in an encounter: 361 turned it down, because the page jumps at every Start and End.
       - Preset sizes on a button: a fourth button doesn't fit the head at 300px, and a drag sets any size.
       - The width in the character file: it's how this screen is laid out, like the pin (160).
     - **Replaces:** Decision 160 in part (the panel's fixed 300px); Decision 382 in part (two columns from 640px).
     - **Revisit if:** players don't find the edge, or a plain vitals panel looks empty when it's wide.
     - **Built:** app X.Y.Z, PR, log entry.

N+1. **Add a Condition opens a popout with a filter, on Main and in the encounter panel.**
     *2026-12-23 · Ken + Claude · Touches: conditionAddHtml, conditionsHtml, data-condpalette, data-condquick, data-condq, S.condPalette, S.condPick, Pain & Conditions popover, openPopover, placePopover, vpop, Main tab, encounter panel, W14*
     - **Decided:** The list opens beside the panel, or by its button on Main. Typing filters it by name or effect, and Enter adds the only
       match. A Condition that needs a body part asks in the same popout. Adding one closes it. In Pain & Conditions the list opens in
       place as before, with the filter. Every popout stops at the window's edge and scrolls.
     - **Why:** Ken: the list pushed the panel 740px taller, while the page beside it was free.
     - **Rejected:**
       - A second popout over Pain & Conditions: one popout is open at a time, and there the list moves nothing else.
       - A dialog: it stops the page for a one-press job.
       - Leaving it open after an add: the chip that appears moves the button, and the popout with it.
     - **Replaces:** Decision 107 in part (W14's list folded into the page: it's a popout, and stays folded only in Pain & Conditions).
     - **Revisit if:** players often add several Conditions in a row.
     - **Built:** app X.Y.Z, PR, log entry.
```

Mark 160, 382 and 107 `→ **Superseded in part by Decision N**` (or N+1) with those clauses, and their INDEX lines to match. While 382 is
open, its *Decided* says the fold is "opened by itself when EMS drops". It opens the first time, and stays closed once the player closes it
(Ken, 2026-12-23, on PR #544). Put that in 382's mark as a clarification; it isn't a change.

## 4. Questions for Ken, answered 2026-12-23

All four **Default**.

| # | Question | Default |
|---|---|---|
| **ENQ63** | Is the width the same outside a fight? | **Yes.** One width, so the page never jumps at Start or End |
| **ENQ64** | In Pain & Conditions, does the list become a popout too? | **No.** It still opens in place, with the filter. You said it works better there, and it moves nothing else |
| **ENQ65** | After you add a Condition, does the picker close? | **Yes.** To add another, press Add a Condition again |
| **ENQ66** | What does the panel start at, for someone who never resizes it? | **300px, as today.** Nobody's sheet gets narrower on an update |

## 5. The assumption sweep

By grep over `src`, `tests` and `tools`.

| What | Where | Today | After |
|---|---|---|---|
| `--pin-w` | `shadows.css:1240`; the page, the drawer, the footer, the toast | A fixed 300px | Set on the root element, within the limits. All four follow it |
| `--help-w` | Help's column | Its own width; takes the panel's place | Unchanged. No edge to drag while Help is showing |
| `vitalsColumn` | `app.js:119` | True when the panel is a column on screen | The one test for whether the edge shows |
| `syncVitals`, `renderDrawer` | `app.js:169, 218` | `renderDrawer` replaces everything in the drawer | The edge is outside the drawer, so a redraw can't end a drag |
| `PIN_KEY` | `app.js:103` | `shadows.ui.vitalsPinned` | A second key beside it, `shadows.ui.vitalsWidth` |
| `#app`'s scrollbar | Decision 307 | At the column's left edge | The edge to drag is **inside** the column, in its 18px of padding, never over the scrollbar |
| `.vdrawer` unpinned, or below 1280px | `shadows.css` | Flyout or bottom sheet | Unchanged, and no edge. Bottom sheets from 505px now use two columns |
| `.encp-body`'s container query | `shadows.css:1284` | `604px` of content | `468px`: 505px, less 36px of padding and 1px of border |
| `#hdr` measuring, and the sheet's screen-width queries | `app.js`, `shadows.css` | Read the window | Can't see the panel, which is why the sheet's 840px is a hard limit |
| `print.css:19` | Hides `#vdrawer` and the rest | — | Add the new edge to the list |
| `conditionAddHtml` | `sheet.js:177`, from `conditionsHtml` | One folded list, drawn by all three callers | The panel (`:589`) and Main (`:797`) draw the button; the popout (`:2383`) keeps the fold |
| `S.condPalette`, `S.condPick` | `sheet.js:187`, `5874–5887` | Shared by every copy of the list | `condPalette` is the fold's alone. Cancel, close and a new character clear `condPick` and the filter |
| `[data-condpalette] > summary` as a focus target | `sheet.js:5899`, `5966` | Where focus goes when the last chip or timer has gone | Or the button, where that's what's drawn |
| `[data-vpop]` | `renderDrawer`, `sheet.js:6424`, the outside-press test, `popTrigger` | Every popout's opener | The button is one, with the key `condadd`. No other wiring is needed |
| `#main [data-vpop]` as a fallback | `app.js:237` | The first card on Main | Still the first card: the button comes later |
| `placePopover` | `shared.js:972` | Only the strip's popouts are kept to the window's height | All of them are |
| `openPopover`'s first focus | `shared.js:1016` | The first button or number box, an underlined word included | The first that isn't `[data-tip]` |
| Other openers that set focus | `openModal`; `takeFocus` | Look for an input or a named control | Unchanged: neither can land on a word by accident |
| The GM's Condition form | `gm.js`, `data-econd-*` | Its own select | Unchanged |
| `phone-check`'s `panelParts` | `phone-check.mjs:873` | Two columns at 640px | At 505px |

## 6. Read first

- `CLAUDE.md`; SCHEMA §1 *Conventions* (focus and redraws); Decisions 107, 139, 160, 283, 307, 335, 361 and 382.
- `app.js`: `setVitalsPinned`, `vitalsColumn`, `syncVitals`, `renderDrawer`. `shared.js`: `placePopover` to `closePopover`, `keepPlace`, the tips.
- `sheet.js`: `conditionAddHtml`, `conditionsHtml`, `vitalPopover`, `openVitalPopover`, the Condition binders at `5862`.
- `shadows.css`: the pinned block at `1236`, the encounter panel, `.popover`. `DESIGN.md`.

## 7. Out of scope

- A new layout for the plain vitals panel when it's wide.
- Resizing Help, the bottom sheet, the wizard's flyout or anything of the GM's.
- Changing Main so it fits below 820px.
- The engine, any writer and any Activity Log label.

## 8. The shapes

Nothing saved in a character. One browser key, **`shadows.ui.vitalsWidth`**, a whole number of pixels as text.

- Anything that isn't a number from 300 to 720 reads as 300. A browser that refuses storage still resizes, until the page closes.
- **What's shown** is the stored width, held between 300 and the smaller of 720 and the window's width less 840.
- A window resize changes what's shown, never what's stored. Only a drag, a key or a double-click stores.
- The filter's text is browser state beside `S.condPick`. It clears when the list closes, when a Condition is added and with another character.

## 9. The UI

**The edge.** A strip down the inside of the panel's left side, up to 18px wide, full height. It shows a 3px cyan line on hover, on focus and
during a drag, with the left-right cursor. It's there only while the panel is a column on screen.

- It's a `separator` a screen reader can use: named **Panel width**, with its smallest, largest and current values. It comes just before the
  panel in the Tab order.
- **Drag:** the panel follows the pointer, by mouse, pen or touch, and stores on release. Text isn't selected on the way. Starting a drag
  closes an open popout.
- **Keys:** Left widens and Right narrows, 20px a press. Home is 300px and End is the widest that fits.
- **Double-click:** 300px.

**The picker.** Titled **Add a Condition**, opened by a button with those words where the fold's heading was. Beside the panel to its left;
on Main below the button, or above it when there's more room there.

- A filter first, **Filter Conditions**, then the body-part question when there is one, then the chips as they look today. Ones you have
  stay greyed out.
- Typing hides the chips whose name and effect don't contain the text, in either case. With none left: **No Condition matches.**
- Enter in the filter adds the match when exactly one that can be added is left. Otherwise it does nothing.
- The filter keeps its text and cursor through a redraw.

**Every popout** stops 8px from the window's edges and scrolls inside, with its title and ✕ staying in view.

**Where things land:**

| Press | What shows | Focus |
|---|---|---|
| Add a Condition, with a mouse or keyboard | The picker | The filter |
| Add a Condition, by touch | The picker | Its title, so the on-screen keyboard doesn't cover the list |
| Add a Condition again, ✕ or Esc | The picker closes | Add a Condition |
| A chip | It's added, with Undo as today; the picker closes | Add a Condition |
| A chip that needs a body part | The question, under the filter, scrolled into view | The body-part list |
| Cancel on the body part | The question goes | The chip pressed |
| Add, with a body part | As a chip | Add a Condition |
| A chip in Pain & Conditions | It's added and the list stays open, as today | As today |
| SAN, or any popout with an underlined word | The popout | Its first control that isn't one; if there's none, the ✕ |

## 10. Worked examples, as named tests

A new file, `smoke-sheet-panel-width.test.mjs`, for 1–4; the rest in `smoke-sheet-play-hits.test.mjs`. Show each failing on `main` first.

- **"EN7 1: the edge shows only while the panel is a column":** pinned at 1300px; not unpinned, not at 900px, not with Help open, not on Home,
  in the wizard or at a GM's table.
- **"EN7 2: keys set the width, and it's remembered":** Left from 300 is 320; Home; End; a double-click; a reload.
- **"EN7 3: the sheet keeps 840px":** 600 stored shows 440 in a 1280px window and 600 in a 1440px one, and is still stored as 600.
- **"EN7 4: a bad stored width is 300":** `""`, `"abc"`, `"-5"`, `"99999"`, `"NaN"`, and storage that throws.
- **"EN7 5: Add a Condition opens the picker, and nothing else is redrawn taller":** on Main and in the panel, there's no `[data-condquick]`
  outside `#vpop`.
- **"EN7 6: the filter":** "bl" leaves Bleeding and Blinded; "helpless" finds by effect; no match says so; Enter with one match adds it, and
  with two, or one you already have, doesn't.
- **"EN7 7: a body part is asked in the picker":** Injured, then Cancel, then Injured, a part and Add.
- **"EN7 8: focus":** every row of *Where things land*.
- **"EN7 9: a popout never opens on an underlined word":** SAN with a band, from Main, the strip and the panel. No tip is open. Then every
  key `vitalPopover` knows, for each of the panel tests' characters.

## 11. Tests beyond the examples

- **`phone-check`:** `panelParts` at 505px; `encounterFloors` at 505 and 503px wide in place of 640 and 639. Add a pass: at windows of 1280,
  1366, 1440 and 1920px with the panel at its widest, **with 15px taken for each scrollbar**, no tab spills sideways, and the encounter panel
  is two columns from 1366px. Add the picker, Pain & Conditions with its list open, and SAN, at 1280 × 600, 1440 × 900 and 390 × 844: inside
  the window, scrolled to its last chip. Add a Condition is 44px tall on touch.
- **Mutation-test:** the 840px, the stored width surviving a narrow window, the height limit, the `[data-tip]` rule, and the edge going away
  with Help.
- **These ten break, and change only to open the picker first:** EN2 15 (`encounter-panel`); EN3 23 (`encounter-timers`); in `play-hits`, the
  Condition added on Main, the body-part picker, the palette chip in one click, and W47's; in `play-loadout`, Decision 283's three; E7 6f
  (`progression-log`). Two of them also pin where focus lands: W47's now lands on the button, since the picker closes, and 283's Clear lands
  on the button once no chip is left. What each one proves stays.

## 12. Steps

1. §10's tests, failing.
2. The underline and every popout's height limit.
3. The picker and its filter, then the ten tests.
4. The width: the limits and storage first, then the edge.
5. Two columns from 505px.
6. `phone-check`, then docs (§14). Look at it in the dev preview at 1920, 1440, 1366, 1280 and 390px, in both themes, by mouse, keyboard and
   touch.

After each step and before the push, run what `CLAUDE.md` asks. The area run is `test:sheet`.

## 13. Stop and ask

- A tab spills sideways with the sheet at 840px less its scrollbar.
- Two columns don't fit at 505px for one of `encounterChars()`.
- An existing test breaks that §11 doesn't name.
- A writer, an Activity Log label or the engine has to change.
- A popout's height limit changes how one that fits today looks or where it sits.

**Not a stop:** the ten tests in §11; the version literals the bump moves; `phone-check`'s 640px rule.

## 14. Copy, docs, the PR and the review

**New words,** for the voice pass: **Panel width** (heard, not seen), **Filter Conditions**, **No Condition matches.**

- Decisions N and N+1 with their marks, INDEX §2 and §3; STATE's *Encounter mode* row; `DESIGN.md`, a line on the edge and one on the picker;
  a log entry; `shipped.md`; `tests/timings.json` for the new file. Move this file to `archive/`.
- `CHANGELOG.md`, under *The Sheet*:
  - *New:* **Drag the pinned panel's edge to make it wider.** With enough room, an encounter's sections sit side by side.
  - *Improved:* **Add a Condition opens beside the panel, with a filter.** Nothing moves when it opens.
  - *Fixed:* **A tall popout no longer runs off the bottom of the window.** It scrolls.
  - *Fixed:* **An underlined word in a popout lights up only when you point at it or reach it with the keyboard.**
- PR title: `EN7: a panel as wide as you want (Decisions N and N+1)`. Its body says what every order's PR says, with **Where the order didn't
  fit**. Pictures at 1440px, wide and at 300px, and of the picker, if they can be attached.

**Review checklist**

- [ ] §9's table, press by press: a mouse at 1440px, a keyboard, and touch at 390px.
- [ ] Drag quickly past both limits, let go outside the window, and drag while a round's numbers are still counting.
- [ ] On Windows with ordinary scrollbars, the page's scrollbar still works right beside the edge.
- [ ] Resize the window down and back up: the chosen width returns.
- [ ] Open and close Help, unpin and pin, start and end an encounter, at a wide setting. Nothing jumps except as it does today.
- [ ] The toast, the footer and a vitals row's popout sit right at 300, 505 and 720px.
- [ ] The plain vitals panel at 720px is plain but not broken. Report how it looks, for Ken.
- [ ] Printing shows no edge.
- [ ] Every popout that fits today looks the same as on `main`.
- [ ] Tab onto an underlined word still lights it and opens its tip.

## 15. Handing it over

The prompts are in [`../WORK-ORDERS.md`](../WORK-ORDERS.md), with this file's path. This order's own traps:

- **The page's scrollbar touches the panel's left side.** An edge that overlaps it steals the scrollbar's drag.
- **`renderDrawer` replaces the drawer's contents,** so an edge drawn inside it dies mid-drag.
- **The popout's position is worked out before its height limit is set.** Clear the old limit, measure, then place it. The title must stay
  still while the body scrolls, and `placePopover` runs on every scroll event, the popout's own included.
- **Opening the fold in Pain & Conditions makes the popout taller without a redraw,** so nothing places it again today. It has to be.
- **`keepPlace` matches a control by all its `data-*` attributes.** Keep the filter's text out of them, or a redraw loses the cursor.
- **Filtering hides chips; it doesn't redraw.** `.cond-chip` sets its own `display`, so `hidden` alone won't hide one.
- **The prototype left focus on the Injured chip** instead of the body-part list. §9's table is right.
- **Not prototyped:** touch dragging, focus on the title by touch, Enter in the filter, a title that stays put, and the light theme.
