# Work order Q6 — HP that never scrolls away

**Plan:** [playtest-usability](../playtest-usability.md), session Q6. Finding **PT6** of
[the 2026-12-03 audit](../../../audits/2026-12-03_playtest-usability-audit.md): HP is lost on scroll. The vitals bar is
static, Main has cards instead (Decision 35), and from 1280px the panel that would hold HP in view is pinned only by
a player who finds Pin (Decision 160 made it opt-in and never weighed a default).

**Status:** drafted 2026-12-07 by Claude (Opus), Q5's reviewer, at the conductor's request. **Approved by Ken
2026-12-07**, in the conductor's session: the shape and Decision N ("Approve the shape"), and QQ32–QQ35
(§4) all **Default** ("Bar keeps the rest", "Whenever no panel", "SFR in, drop /max").
**Branch:** the builder's own, cut from `main` once this order has merged.
**Runs beside:** nothing. Ken works the plan in order (QQ3). Q7 follows, in GM mode: this order leaves the table's
header, its seat copy's bar and its rows alone (§7).
**Impeccable:** `layout` (the plan's row), for the strip's row and the header's height budget.
**Tier:** Rule or shape: a player-facing behaviour someone could have chosen otherwise (the pin's default, where HP
lives below 1280px). One decision, **N**. No flag, no schema, no game data.

**The shape, in one paragraph, for Ken.** HP, Pain, SAN and LUCK are on screen on every sheet tab at every width.
From 1280px the vitals panel is pinned unless the player has unpinned it. Wherever the panel isn't a column (below
1280px, unpinned, or while Help's column has its place), a **strip** of those four, plus TOL for a caster and a
Conditions count when one is on, is a **third row of the sticky header**. Because it's part of the header, everything
that already sticks under the header (the Skills filter, Character's and Loadout's jump bars, a jump's landing, the
readout) moves down by the strip's height with no extra rule, since they all read `--hdr-off`, which the header's
own height sets. Its pills open the same popovers the bar's do. Main keeps its cards (QQ10). The GM's seat copy has no
strip: a table's header is the table's (Decision 258).

**Carried over from Q5** (PR #440):
- *The order's misses.*
  - Q5 said "the seat copy draws the sheet" and never asked what that meant for a new control or a sticky bar. The
    seat copy grew a live input (test 256 had to accept it) and its sticky bars covered the table's Back-to-players
    bar. **This order says what the seat copy does with every new thing** (§5's *Seat copy* column, example 8).
  - Example 5 reached only checks; the builder had to add 5b and 5c for the raise list and two print attack cells.
    **Each twin site here has its own example or its own line in one** (§5's *Twins* rows, §10).
- *The build's lessons.*
  - The Skills filter landed below the vitals bar because `app.js` draws the bar before the tab's body. This order
    puts the strip in the header, so no sticky element in `#main` has to know about it (§9, example 10).
  - `.app:has(.jumpbar.sticky) aside.vitals{position:static}` (`shadows.css:1406`), named in the plan's notes as the
    rule Q6 stacks against, is the **wizard's** rail rule (Decision 161, below 1060px). On the locked sheet the rail
    is gone (Decision 35) and the vitals bar sits in `#main`, not sticky. The pre-flight read it; nothing here
    changes it.
  - The builder skipped the both-themes pass until review. **It's step 9 here**, with what to measure.
- *Ken's answers during Q5.* The seat copy keeps reader controls: it's read the way a player reads it. And the voice
  pass took the reviewer's lighter wording over the draft's: §9's strings are drafts, and the reviewer drafts
  alternatives beside them.

**Pre-flight:**
- **The commit is `8f1ac80`.** It is `main` after #440: app **0.88.0** under `[Unreleased]`, last decision **334**, last
  question **QQ31**. Nothing moved since Q5's order but Q5 itself.
- **Probes on `8f1ac80`**, in the dev preview at 390×844, an Arcanist with every stat 5:
  - **The header** is 94px on every sheet tab (11%); `--hdr-off` is 94px. Its grid is `"brand act theme" / "nav nav
    nav"`.
  - **Main** has no vitals bar. Its Health card (`.cond-grid`) starts at **252px** (30% is phone-check's floor,
    `HP_MAX_SHARE`). Scrolled, nothing shows HP.
  - **Every other tab** draws the vitals bar (`sheetVitalsBar`, `sheet.js:347`) at 114px, 60px tall: HP, Pain, Cond
    (when any), SAN, LUCK, SFR (when any), Ç, IP, MP and the Vitals toggle, one sideways row. It scrolls away.
  - **The sticky bars** in the sheet: Skills' filter (Q5) and Character's jump bar stick at 94px, 61px tall.
    Loadout's jump bar is sticky when it draws. All three use `top: var(--hdr-off)`.
  - **A prototype strip**, as a third header row of the bar's pills (HP, Pain, SAN, LUCK, TOL): with the bar's
    two-line pills it is 49px, the header **143px (17%)**, and five pills fit in 346px. With one-line pills it's 31px
    and the header 125px (15%), but five pills need 441px and scroll sideways; without the `/max` they need 351px. A
    sixth pill (Conditions) fits neither way without trimming. `--hdr-off` followed the header to 143px on its own,
    and the Skills filter stuck at 143px with no change to its rule.
  - **The pin** reads `localStorage["shadows.ui.vitalsPinned"] === "pinned"` (`app.js:102`). A new browser is unpinned.
  - **TOL.** "TOL for a caster" is the tracker panel whose `overMax` is `"cascade"`: the Arcanist's *TOL Spent* and
    the custom archetype's *Uses magic* mechanic. Its `max` is `"TOL"` and it counts what's spent, so TOL left is
    `max − count` (`Engine.panelTracker`). The Cyborg's *Tolerance Load* also has `max: "TOL"`, but it's a load, not
    a caster's pool, and has no `overMax`. **Keying on `max: "TOL"` would put it in the strip.** Key on `overMax`.
  - **A prototype of the pin's default** (one line, `!== "unpinned"`), run with `npm test`: see §13.
  - **A prototype of the strip** (drawn into the header after the tab's body, the bar dropping the strip's pills on
    the player's sheet): see §13.
- **The ledger, searched** by name for the vitals bar, `vbar`, `vpill`, the vitals panel, `vdrawer`, Pin,
  `vitalsPinned`, `PIN_MEDIA`, `header.top`, `--hdr-live`, `--hdr-off`, the sticky jump bar, the strip, `phone-check`,
  `HP_MAX_SHARE`, Main's cards, `main-pin`, popovers and their scope, the help column, the owed-pick line and the
  beats:
  - **35** (the rail retires on lock; the bar on every tab but Main): **superseded in part**. Below 1280px the bar no
    longer repeats what the strip shows (QQ32's default).
  - **140** (the header is two thin rows; 88px; it lets go below 540px tall): **superseded in part**. On the sheet,
    while the strip shows, it is three rows. The short-screen rule stands, so on a phone held sideways the strip goes
    with the header (§7).
  - **160** (Pin from 1280px, opt-in): **superseded in part**. Pinned unless unpinned; the strip shows wherever the
    panel isn't a column. Its *Rejected* weighed hiding the panel on Main and pinning below 1280px, never a default.
    The default is what's new.
  - **165** (the phone sheet: Main's Health card under 30%, one-row bars, Pin on Main): **superseded in part**.
    phone-check's HP floor moves from Main's card to the strip's HP in the pinned header (§11). The one-row rule
    stands. Main's *Pin vitals* stays for an unpinned wide screen.
  - **161** (the wizard's sticky rail line, below 1060px): untouched. The wizard has no strip.
  - **166** (the flyout: inert when closed, Esc one layer, a tab move closes it): unchanged; the strip isn't a layer.
  - **209** (a sticky jump bar's `top`; the Reference's lets go on a phone), **Q5's filter**: unchanged. They read
    `--hdr-off`.
  - **258** (a table's frame: no vitals column, Back in a bar under the header): unchanged. No strip in table mode.
  - **273** (the owed-pick line at the top of each tab): unchanged. It stays in the page under the strip and scrolls
    away; the strip doesn't carry it.
  - **289** (the sheet's Help column; from 1280px it takes the pinned panel's place): read. While it has the
    panel's place, the strip shows (QQ33).
  - **307** (from 1280px the page scrolls in its own box): read. The header is outside the box, so the strip stays.
  - **316** (a change counts on every twin; the float rises from the readout you're looking at): extended, not
    changed. The strip's numbers are `countHtml` twins and count with the rest. The float's host is unchanged.
  - **119**, **W2**, **W3** (the pills and cards open popovers): the strip's pills open the same ones.
  - **Replaces:** 35, 140, 160 and 165, each in part.

---

## 1. Goal and Done when

A player sees their HP, Pain, SAN and LUCK without scrolling, on every tab, at every width.

**Done when:**
- At 390px, 768px and 1024px, on every sheet tab, scrolled to the bottom, the strip's HP is inside the pinned header
  and reads what the Health card reads.
- At 1300px with nothing stored, the vitals panel is pinned; with `"unpinned"` stored, it isn't, and the strip shows.
- Tapping a strip pill opens the same popover its card or pill opens, and closing it puts focus back on the pill.
- The Skills filter and Character's jump bar stick directly under the strip, with no rule of their own changed.
- The GM's seat copy shows no strip, and its vitals bar keeps every pill.
- The critique's "scrolled down on a phone" row reads *glance* (Q9 measures it).

## 2. Tier, versions, numbers

- **Tier:** Rule or shape. **Propose before building:** this order is the proposal; Ken approves it.
- **App:** a **minor** bump, the next after `main`'s: 0.88.0 → **0.89.0** if nothing else lands first (a new place
  for the vitals). **No** character, table or pack schema move: the pin is the browser's (Decision 160), and the strip
  is drawn, never stored. **Game data:** no bump (Decision 68): no data edit.
- **Decisions:** one, **N** (the next free number on `origin/main` when the entry is written; `CLAUDE.md`,
  *Decisions*). **Flags:** none.
- **CHANGELOG:** under `[Unreleased]`. The release waits for the plan (QQ2).

## 3. Decisions

N. **HP, Pain, SAN and LUCK stay in view on the sheet: from 1280px the vitals panel is pinned unless you unpin it,
   and wherever it isn't a column, a strip in the header holds them.**
     *<date> · Ken + Claude · Touches: vitalsPinned, PIN_KEY, shadows.ui.vitalsPinned, setVitalsPinned, vitals-pinned,
     the strip, header.top, --hdr-live, --hdr-off, sheetVitalsBar, vbar, vpill, popTrigger, placePopover,
     openVitalPopover, Main's cards, main-pin, Help's column, drawReadOnly, phone-check, HP_MAX_SHARE,
     HEADER_MAX_SHARE, PT6*
     - **Decided:** From 1280px the vitals panel is pinned unless this browser has stored "unpinned". Wherever the
       panel isn't a column on screen (below 1280px, unpinned, or while Help's column has its place), the sheet's
       header gains a third row: HP, Pain, SAN and LUCK, TOL for a caster and a Conditions count when one is on, each
       opening the popover its card opens. Below that, the vitals bar keeps only what the strip doesn't show. A
       table's header and its seat copy have no strip. On a screen under 540px tall the header, strip and all, still
       scrolls away (Decision 140).
     - **Why:** the playtest audit lost HP on every scroll (PT6), and Decision 160 never weighed a default. A row of
       the header is sticky already, and everything that sticks under the header reads its height, so nothing in the
       page has to stack by hand. At 390×844 the header goes from 94px to about 143px (17%), inside phone-check's 20%.
     - **Rejected:**
       - A sticky strip at the top of the page: every sticky bar in `#main` (the Skills filter, the jump bars) would
         need its `top` raised by the strip's height, and the bar is drawn before the tab's body.
       - Making the vitals bar itself sticky: 60px of nine pills that scroll sideways, IP and MP included.
       - The strip on every tab but Main: Main scrolled is the fight view, and its Health card scrolls away too.
       - Slimming Main's cards beside a pinned panel: QQ10 keeps them; the playtest decides.
       - The strip on a phone held sideways: Decision 140 gives a short screen to the page.
       - Pinning by storing "pinned" for everyone: a player who unpinned would lose that choice.
     - **Replaces:** Decision 35 in part (below 1280px the bar drops what the strip shows); Decision 140 in part (on
       the sheet, with the strip, the header is three rows); Decision 160 in part (pinned unless unpinned; the strip
       where the panel isn't a column); Decision 165 in part (phone-check's HP floor is the strip's HP, not Main's
       card).
     - **Revisit if:** players on small phones find the header too tall, or the playtest finds Main's cards redundant
       beside the strip.
     - **Built:** app <version>, PR <n>, log entry <date>.

*(About 330 words with **Built** filled in, against the ledger's cap of 350. If QQ32 or QQ33 take their alternative,
the **Decided** sentence they touch changes and its **Replaces** clause goes.)*

**Supersession marks** (`CLAUDE.md`, *Decisions*):
- Decision 35's entry: `→ **Superseded in part by Decision N** — below 1280px the bar drops what the header's strip
  shows.` Its INDEX line (under *Sheet & play tracking*) gains `· **N**` after its existing mark.
- Decision 140's: `→ **Superseded in part by Decision N** — on the sheet, while the strip shows, the header is three
  rows.`
- Decision 160's: `→ **Superseded in part by Decision N** — pinned unless unpinned, and a strip in the header wherever
  the panel isn't a column.`
- Decision 165's: `→ **Superseded in part by Decision N** — phone-check's HP floor is the strip's HP.`
- Each INDEX §3 line gets `→ **superseded in part by N**` (or `, N` added to its existing mark). The new INDEX line
  goes under *Sheet & play tracking*, beside 160's.

## 4. Questions for Ken

The plan's QQ1–QQ12 are answered: QQ9 (the strip's contents) and QQ10 (Main keeps its cards) are this order's.
These are new, from the pre-flight. Each has a default; a blank is **Default**.

**Answered by Ken, 2026-12-07: all Default.**

- **QQ32: The vitals bar under the strip.** Below 1280px, on every tab but Main, the strip (in the header) and the bar
  (at the top of the page) both say HP, Pain, SAN and LUCK, about 20px apart. **Default: the bar keeps only what the
  strip doesn't show** (SFR, Ç, IP, MP and the Vitals toggle). The seat copy's bar keeps every pill, since it has no
  strip. **Alternative:** the bar is unchanged, as the plan's "the full bar stays for detail" reads.
- **QQ33: A wide screen without the panel.** From 1280px, a player who unpinned, or who has Help's column open where
  the panel was, has no HP on screen once they scroll. **Default: the strip shows whenever the panel isn't a column,
  at any width.** **Alternative:** the strip is below 1280px only, as the plan says.
- **QQ34: SFR in the strip.** QQ9 puts TOL in for a caster because it's a pool spent mid-fight. SFR is the same for a
  vampire or a shifter, and it's in the bar today. **Default: SFR too, for a character with an SFR pool**, as the bar
  shows it ("SFR 3/5"). **Alternative:** QQ9 as written, TOL only.
- **QQ35: When the strip doesn't fit a phone.** A caster with a Condition has six pills; at 390px, six don't fit
  without trimming. **Default: the `/max` goes first** ("HP 25", "SAN 50", "LUCK 4", "TOL 7"), keeping every pill in
  view and the colour carrying hurt (Q4's HP tone). The max stays one tap away in the popover. **Alternative:** the
  row keeps the max and scrolls sideways past a fade, as the bar does (Decision 165).

## 5. The assumption sweep

Each row was grepped by its readers on `8f1ac80`. **Twins** (everything that draws the same number or the same
trigger) are rows of their own.

| What changes | True today, where | True after | Readers that care | Seat copy |
|---|---|---|---|---|
| The pin's default | `vitalsPinned()` = stored `"pinned"` (`app.js:102`) | stored value isn't `"unpinned"` | `vitalsShown` (`:113`), `renderDrawer`'s `vitals-pinned` (`:148`), the Pin button's toggle (`:158`), Help's swap (`sheet.js:125`), the panel's Pin/Unpin label (`sheet.js:379`), Main's *Pin vitals* (`sheet.js:550`, CSS `shadows.css:1608`); tests at 1300px that assert "pinned before anyone asked" (§13); phone-check's unpinned widths (§11) | n/a: a table isn't the sheet (258) |
| Where HP lives below 1280px | Main's Health card; elsewhere the bar's pill; both scroll | also the strip, a third row of `header.top`, sticky with it | `--hdr-live` (`app.js:401`, a `ResizeObserver` on the header) → `--hdr-off` → every `top: var(--hdr-off)` (the jump bars, Q5's filter, `#wiz-issues`'s margin) and every `scroll-margin-top` that adds to it; `jumpTo` (`shared.js:1362`, reads the stuck bar's `top`); the readout's top (`shared.js:1187`, the header's bottom); `nudgeToNight` (`shared.js:668`); `anchorKept` (`shared.js:1298`): each follows the header's bottom and needs nothing new; phone-check's header share (`HEADER_MAX_SHARE` 0.2) | no strip; `renderTableChrome` draws a table's header |
| The strip's content | — | HP (`hpTone`, `landedCls("hp")`, `countHtml("hp")`), Pain, Cond when any, SAN, LUCK, TOL for an `overMax:"cascade"` tracker, SFR when any (QQ34) | **twins of each number:** the bar's pills (`sheet.js:356`–`:366`), Main's cards (`:552`–`:556`), the panel's rows (`:390`–`:399`), the popovers' readouts, Trackers' readouts (`:1940`–`:1962`): the strip reads the same engine calls, never its own sum | — |
| The bar's pills (QQ32) | every pill, on every tab but Main (`app.js:213`, `sheet.js:347`) | on the player's sheet, while the strip shows, only what the strip doesn't | `drawReadOnly` (`gm.js:4914`) calls the same function: **it must keep every pill**; `#main .vbar .vpill` in phone-check's one-row rule (`phone-check.mjs:1331`); tests that read the bar's HP (§13) | every pill, as today |
| A popover's trigger | in `#main` or `#vdrawer`, by `scope` (`shared.js:918`) | also in the strip, its own scope | `popTrigger`, `placePopover` (`shared.js:919`: `absolute` in page coordinates, so from a sticky strip it would scroll away from its pill), `drawPopover`'s `aria-expanded`, `refreshPopover`'s re-find after a redraw (`:957`), the outside-click rule (`:908`, any `[data-vpop]`), `openHitModal`'s return selector (`sheet.js:4353`) | — |
| `[data-vpop="hp"]` found document-wide | `sheet.js:4195` (W42: after Heal 1 greys out, focus goes to "the Health card") takes the first match in the document | the header now comes first | **scope it to `#main`**, or focus lands on the strip and W42's path changes. Example 4 | — |
| The beats | `playBeats` counts every `[data-count]` twin; the float rises from the popover's or `#main`'s `data-float` (`shared.js:582`–`:600`) | the strip's numbers count with the rest; the float is unchanged | the strip must be drawn **after** `landedNow` and `beatsNow` are set (`app.js:206`), or it misses the flash: `renderTopChrome` runs before them (`app.js:194`) | — |
| phone-check's HP floor | Main's `.cond-grid` top ≤ 30% of the height, phones only (`phone-check.mjs:1323`, `HP_MAX_SHARE`) | the strip's HP pill is inside the header after scrolling to the bottom, on every sheet tab below 1280px and at 1300px unpinned; absent at 1300px pinned | `LAYOUT_WIDTHS`' `pinned` seeding (`:68`); the frame fixture (`tools/frame-fixture.json`) moves on every sheet frame (§13) | the table rows check `tbl-bar` + header (`:381`): unchanged |
| The header's height | 94px on the sheet at 390px (Decision 140's 88px plus Q-era growth) | ~143px while the strip shows | `HEADER_MAX_SHARE` (0.2), `BAR_MAX_SHARE` (0.34, a sticky bar alone), the 540px-tall rule (`shadows.css:1415`) | unchanged |
| Crossing 1280px | the `PIN_MEDIA` listener re-renders the drawer (`app.js:393`) | it redraws the strip too | `harness.mjs`'s `resize()` fires the same listener in jsdom | — |
| Text that names where HP is | the bar's comment "Main has its condition strip" (`sheet.js:344`), `app.js:212`, Main's `main-pin` comment (`sheet.js:548`), the sheetGuide's lines about the vitals | rewritten where they name the bar as HP's place | grep `sheetGuide` and `appCopy` for "vitals bar", "Pin", "pinned" before writing §9's strings | — |

## 6. Read first

- `CLAUDE.md`: *Hard constraints* 3 (no inline styles) and 7, *Change tiers* (Rule or shape), *Decisions*,
  *Player-facing copy*.
- Decisions **35**, **140**, **160**, **165** (what this replaces in part), **161**, **166**, **209**, **258**, **273**,
  **289**, **307**, **316** (§ Pre-flight's list says how each is read).
- `app.js`: `PIN_KEY` to `renderDrawer` (`:98`–`:172`), `renderMain`'s sheet branch (`:197`–`:224`), the header's
  measure (`:396`–`:403`). `sheet.js`: `sheetVitalsBar`, `vitalsPanelHtml`, Main's `cond`, `bindSheet`,
  `openVitalPopover`, Help's `synced`. `shared.js`: `popTrigger`, `placePopover`, `refreshPopover`, `playBeats`,
  `jumpTo`. `gm.js`: `drawReadOnly`, `renderTableChrome`.
- `shadows.css`: the header (`header.top`), `.vbar`/`.vpill` (`:940`–`:962`), `.jumpbar.sticky` (`:1379`), the 1060px
  block (`:1391`–`:1411`, the wizard's) and the 540px block, the pinned panel (`:1030`–`:1040`), `.main-pin`.
- `tools/phone-check.mjs`: `HEADER_MAX_SHARE`, `HP_MAX_SHARE`, `LAYOUT_WIDTHS`, the sheet's measure (`:1300`–`:1345`).
- `DESIGN.md`: the Read Rule (`-text` tokens for words), touch targets.

## 7. Out of scope

- Slimming or removing Main's cards (QQ10: the playtest decides).
- The wizard (its rail line is Decision 161's), Home, and GM mode: a table's header, its rows and its seat copy's
  bar. Q7 is GM mode's.
- A phone held sideways (under 540px tall): the header and the strip scroll away (Decision 140).
- New popovers. TOL's pill is a readout: nothing opens from it, as the bar's SFR pill is today. (A TOL popover is a
  wish, not this order.)
- The pinned panel's contents, its width, and Help's column (Decision 289): only whether the strip shows beside them.
- Any stored field. The strip is drawn, never saved.

## 8. The shapes

- **No engine change.** The strip reads `Engine.health`, `painState`, `hlState`, `conditionState`, `sanState`,
  `luckState`, `sfr` and `panelTracker` as the bar and Trackers do. TOL left is `max − count` of each tracker panel
  whose `overMax` is `"cascade"` (`Engine.archPanels(ch)`), its max being `Engine.panelTracker(ch, p).max`. Below zero
  it reads with the sheet's minus ("TOL −2") in the danger colour: the Cascade is TOL below zero (Decision 106).
- **One UI function builds the strip** (`sheetStripHtml(ch)` or the like, in `sheet.js`, beside `sheetVitalsBar`), and
  `sheetVitalsBar(ch, { strip })` drops the strip's pills when the strip shows (QQ32). `drawReadOnly` passes nothing,
  so the seat copy's bar keeps every pill. **Never two builders for one pill**: the strip and the bar share the pill
  helper.
- **Whether the strip shows** is one predicate, in `app.js` beside `vitalsShown`: the sheet is open, and the panel
  isn't a column on screen (not pinned with room, or Help's column has taken its place). It decides in JavaScript
  (not only by CSS), so jsdom tests can read it and the bar can know.
- **The pin:** `vitalsPinned()` reads `getItem(PIN_KEY) !== "unpinned"`. `setVitalsPinned` is unchanged (it stores
  either word). A storage that throws reads as pinned, which the 1280px media query still gates.
- **Popover scope:** the strip is a scope of its own for `popTrigger` (as `#vdrawer` is). From the strip, the popover
  is placed `fixed` under its pill and kept on screen, so the page scrolling under it doesn't carry it off (the
  panel's `from-rail` placement is the model).
- No saved-file change, no `migrate()` step.

## 9. The UI

**The strip.** On the sheet, while the predicate holds, `header.top` gains a third row across its full width,
under the tabs: one line of compact pills, each a button with the same `data-vpop` key its card has, opening the same
popover. It's drawn in the sheet's render pass after the tab's body (so a hit's flash and count reach it), into an
element of its own that `renderTopChrome` never rewrites. Its colours are the bar's (HP takes Q4's tone, Pain and a
Condition their danger colours). Hit targets are 44px under `pointer:coarse`, as the header's own buttons are
(`.hdr-act::after`), whatever the pill's drawn height.

**Its budget, measured, not marked up.** At 390×844 the header with the strip is **at most 150px** (18%), every pill
in view with no sideways scroll for the widest strip (a caster with a Condition, and SFR if QQ34 holds), trimming per
QQ35. At 768 and 1024 the same, with the max kept. The prototype's numbers (§ Pre-flight) are the starting point.

**The bar** (QQ32's default): below the strip, on every tab but Main, it keeps SFR, Ç, IP, MP and Vitals ▸. The seat
copy's bar keeps every pill.

**From 1280px:** pinned unless unpinned. Unpinned, or with Help's column in the panel's place, the strip shows (QQ33).
Crossing 1280px either way redraws the strip with the drawer.

| What the player does | Where it lands | Focus |
|---|---|---|
| Opens the sheet on a phone | the strip under the tabs, on every tab | the tab's (today) |
| Scrolls any tab | the strip stays; the Skills filter and the jump bars stick under it | unchanged |
| Taps a strip pill | its popover, under the pill, staying put as the page scrolls | in the popover (today's rule) |
| Closes the popover (×, Esc, outside) | — | back on the strip's pill |
| Takes a hit from the popover | the strip's HP counts and flashes with Main's card | stays in the popover (Q4) |
| Heal 1 on Main until it greys out | — | Main's Health card, never the strip (W42) |
| Opens Help's column at 1300px, pinned | the panel gives way, the strip shows | in Help |
| Unpins at 1300px | the panel goes, the strip shows | the bar's Vitals toggle, or the tab (today's `vitalsHandBack`) |
| Opens a seat's copy in GM mode | no strip; the seat's bar has every pill | the table's (today) |
| Turns a phone sideways (under 540px tall) | the header and strip scroll with the page | unchanged |

**Copy**, drafted for a voice pass: the strip's `aria-label` "Vitals" (the bar's), its pills' keys as the bar's
("HP", "Pain", "Cond", "SAN", "LUCK", "SFR") and "TOL". No new sentence, unless the sweep's last row finds a guide line
that names the bar as where HP is; that line is rewritten and pasted into the PR.

## 10. Worked examples, as named tests

Each fails on `main` unless it says otherwise. The character is `smokekit`'s `lockedCharacter()` (an Arcanist, every
stat 5) unless stated. jsdom has no layout: these pin state, classes, text and focus; the layout is §11's phone-check.

In a new `tests/smoke-sheet-strip.test.mjs` (add it to `tools/test-run.mjs`'s sheet area and to
`tests/timings.json` by `npm run test:time`):
1. **"Q6: the strip is a header row on every sheet tab below 1280px"**: at width 390, for each of the seven tabs,
   `header.top [data-vstrip]` holds HP, Pain, SAN and LUCK pills, and TOL for the Arcanist; Home, the wizard and a GM
   table draw none.
2. **"Q6: the strip reads what the cards read"**: hurt by 7 (Q4's tone), one Condition on, TOL Spent 2: the strip's
   HP text and tone class equal Main's Health card's; Pain reads its level; "Cond" reads 1; TOL reads `max − 2` from
   `Engine.panelTracker`. Down: HP reads the past-zero text and Pain "DOWN". A Cyborg (Tolerance Load) has no TOL pill.
   With QQ34, a vampire's SFR reads what the bar's does.
3. **"Q6: a strip pill opens its popover and gives focus back"**: click the strip's HP: `#vpop` is open, the pill's
   `aria-expanded` is "true". Escape: focus is on the strip's HP. Hurt 1 in the popover: the popover stays, still
   anchored to the strip's pill (`refreshPopover` found it).
4. **"Q6: Heal 1 on Main keeps W42's focus on Main's card"**: on Main, hurt by 1, press Heal 1 by keyboard until it
   greys out: focus is on `#main [data-vpop="hp"]`, not the strip's. (Fails only once the strip exists and the
   selector isn't scoped. Show it failing on the branch with `sheet.js:4195` unscoped.)
5. **"Q6: pinned unless unpinned"**: at width 1300, nothing stored: `body.vitals-pinned`, the panel shown, no strip.
   `"unpinned"` stored: not pinned, the strip shows. `"pinned"` stored: pinned. At width 390, nothing stored: the strip
   shows and the panel isn't on screen. Resize 390 → 1300: the strip goes, the panel comes.
6. **"Q6: Help's column takes the panel's place, and the strip comes back"** (QQ33): at 1300, pinned, open Help: the
   strip shows. Close Help: it goes.
7. **"Q6: below 1280px the bar keeps only what the strip doesn't show"** (QQ32): on Skills at 390, `#main .vbar` has
   Ç, IP, MP and the toggle, and no `[data-vpop="hp"]`; at 1300 unpinned the same. (At 1300 pinned the CSS hides the
   whole bar, `body.vitals-pinned .vbar{display:none}`, as today: unchanged.)
8. **"Q6: the seat copy has no strip, and its bar keeps every pill"**: open a GM table with a seat, its copy's Skills
   tab: no `[data-vstrip]` anywhere; `[data-rosheet] .vbar` holds HP, Pain, SAN and LUCK.
9. **"Q6: a hit counts and flashes in the strip"** (not calm): take 3 from the HP popover: the strip's
   `[data-count="hp"]` is tagged `data-from`, and its pill has the hit's landed class, as Main's card does.

In `tests/build.test.mjs`:
10. **"Q6: the strip is a row of the header, and no sticky bar in the page knows its height"**: the strip's rule
    spans the header's grid (`grid-column: 1 / -1`) and isn't itself `position: sticky` (the header is); every
    `position: sticky` rule under `#main` or `.jumpbar` uses `top: var(--hdr-off)` with nothing added for the strip.

## 11. Tests beyond the examples

- **phone-check** (`tools/phone-check.mjs`), in the same PR:
  - **The HP floor** becomes: after scrolling the page to its bottom, the strip's HP pill's box is inside the
    header's box, on every sheet tab, at 390, 768 and 1024, and at 1300 with `"unpinned"` seeded; at 1300 pinned
    there's no strip. `HP_MAX_SHARE` and its Main-card measure go, with Decision 165's mark.
  - **The strip's row:** one line of pills, none past the strip's right edge (no sideways scroll), at 390 for the
    widest strip (seed a caster with a Condition; a vampire too if QQ34 holds).
  - `HEADER_MAX_SHARE` stays 0.2; the header at 390×844 is ≤ 150px with the strip.
  - **Seed the pin explicitly** where a row means unpinned (the 1600 and 1100 `LAYOUT_WIDTHS`, the 1300/1980 frames),
    so a row keeps meaning what it measured.
  - Then `--record-fixture` once its differences are only §13's.
- **Mutation-test:**
  - the predicate: draw the strip only below 1280px (ignore an unpinned wide screen): example 5 fails;
  - the pin: back to `=== "pinned"`: example 5 fails;
  - `drawReadOnly`'s bar: pass the strip flag: example 8 fails;
  - `sheet.js:4195`: unscope it: example 4 fails;
  - the strip drawn in `renderTopChrome` (before `landedNow`): example 9 fails;
  - TOL keyed on `max === "TOL"`: example 2's Cyborg fails.
  Name each mutant and the test that killed it in the PR. Check each for a second path that already covers the line.
- **Hostile:** a character whose `trackers` or `panelData` is garbage (`hostile.test.mjs`'s pattern) draws a strip
  of text, never throws (the engine's readers are total; the strip adds none of its own).
- **Voice:** `voice.test.mjs` on any new or rewritten string.

## 12. Steps

1. `git submodule update --init private`; `npm ci`; `npm run test:fast` and `npm run test:sheet`, green.
2. Write examples 1–10 and show each failing on `main` (4 fails only on a branch with an unscoped selector: say so).
3. The pin's default and the predicate. Update §13's expected breaks in the same commit. `test:fast` + `test:sheet`.
4. The strip: its builder, its place in the header, its drawing pass, its popover scope and placement,
   `sheet.js:4195`'s scope. `test:fast` + `test:sheet` + `test:table`.
5. The bar (QQ32) and the seat copy's full bar. `test:fast` + `test:sheet` + `test:table`.
6. The CSS: the header's third row, the compact pills, the touch targets. `test:fast` + `test:sheet`.
7. phone-check: the HP floor, the strip's row, the pin seeding. Run it; fix until it fits.
8. Mutation tests (§11). Save a fixed file and copy it back; never `git checkout` a file you just edited.
9. **The dev preview, both themes.** With real clicks, a locked character seeded under a test id (the
   `preview-seed-locked-character` recipe; never touch what's already in the preview's storage):
   - at 390×844 and 1024×768: every tab, scrolled to the bottom, the strip in view; tap HP, take a hit, close: focus
     on the pill; the Skills filter and Character's jump bar stuck directly under the strip (their `top` equals the
     header's bottom);
   - at 1300×900: nothing stored → pinned; Unpin → the strip; Help's column → the strip;
   - a GM table's seat copy (the sample table, `samples/`): no strip, the bar whole;
   - **both themes**: by `getComputedStyle`, each strip pill's key and value colours against the header's background,
     at 4.5:1 or better for words (the Read Rule), in dark and in light. Paste the numbers in the PR.
10. `npm run phone-check`, then `--record-fixture`. Close-out (§14), then the full `npm run verify`.
11. **Before every push:** `git fetch` and `git merge --ff-only`, then the full `npm run verify` on what you're pushing.

## 13. Stop and ask

- If the strip can't fit at 390px within §9's budget, even with QQ35's trim.
- If anything in `#main` needs its sticky `top` changed for the strip (that's the shape failing).
- If a test outside §10 and the expected breaks below breaks.
- If phone-check's frame fixture differs on a table frame or the wizard's.
- If the pin's default needs a stored-value migration (it shouldn't: absent and `"pinned"` both read pinned).
- **Not a stop:**
  - the version literals the bump moves;
  - the words of §9's drafts once the voice pass has picked them;
  - **the expected breaks** (below): update each in the same commit as the change that breaks it, to the new
    behaviour, never by deleting the assertion.

**Expected breaks**, from two prototypes on `8f1ac80`, each run with `npm test`:
the pin default alone (`vitalsPinned` reading `!== "unpinned"`) failed 4 of 2370; that plus a rough strip
(HP, Pain, SAN, LUCK and Cond moved out of the bar into a header row, popovers scoped to it) failed 9. The
prototype built no CSS, no TOL, no phone-check change and no fixed popover placement, so the build may meet
more; each is a stop-and-ask only if it isn't one of these shapes.

| # | Test | What broke | The change |
|---|---|---|---|
| 1 | `smoke-sheet-archetypes-kinds.test.mjs:140` "Pinned vitals: Pin keeps the panel…" | "pinned before anyone asked" | The panel is now pinned by default: assert that, then Unpin, and check the bar comes back as before |
| 2 | `smoke-sheet-archetypes-kinds.test.mjs:168` "W58: a pinned panel goes with the sheet…" | "Pin didn't pin" (Pin is already on, so the press unpins) | Seed `shadows.ui.vitalsPinned = "unpinned"` first, so the test still presses Pin from unpinned |
| 3 | `smoke-sheet-archetypes-kinds.test.mjs:229` "W58: pinned with room is not closed…" | "the pinned panel is inert" | The same seed; the 1280 crossing it tests is unchanged |
| 4 | `smoke-table-play.test.mjs:3137` "Decision 304: Print on a table page…" (its line 3158) | the body's class list is `['vitals-pinned']`, not `['']` | Assert no `table-print` class on the body, not an empty class list: `vitals-pinned` is now there by default and is not what the test is about |
| 5 | `smoke-sheet-archetypes-kinds.test.mjs:258` "W45: the vitals bar and the sheet's jump bars are one row each…" | "the vitals bar's pills aren't in a sideways row" (it looks for `[data-vpop="hp"]` in the bar) | Look for a pill the bar keeps (`[data-vpop="cred"]`), and add the same one-row check for the strip |
| 6 | `smoke-sheet-beats.test.mjs:71` "I1: a hit fills its Health Levels in order…" | "a heal should put a green line on the HP block and the pill" (`#main .vpill.mended`) | Read the strip's HP pill (`[data-vstrip] .vpill.mended`); `playBeats` already counts every twin |
| 7 | `smoke-sheet-skills-grid.test.mjs:257` "W15: a hit lands once — the HP readouts…" | "the HP readouts didn't flash" (`#main .vpill.hp.struck`) | The same: the strip's HP pill, and assert it flashes once |
| 8 | `smoke-sheet-play-hits.test.mjs:631` "W47: the popover and the Raise modal keep focus inside them…" | `click: no element for #main [data-vpop="luck"]` | Open LUCK from the strip, with the strip's popover scope; the focus checks are unchanged |
| 9 | `smoke-sheet-skills-grid.test.mjs:417` "W42: Main's Heal 1 · Hurt 1 · Take a hit row…" | "a greyed Heal 1 handed focus to Hurt 1" | Not a test to edit: the focus fallback at `sheet.js:4195` finds `[data-vpop="hp"]` document-wide and now lands on the strip's pill, not Main's Health card. Fix the code (§5's `sheet.js:4195` row: scope it to `#main`) and this test passes unchanged; it is example 4's twin |

## 14. Close-out

- The `close-the-session` skill for *Rule or shape*:
  - Decision **N** pasted from §3 with **Built** filled; the four supersession marks; the INDEX §3 lines;
  - `PT6` closed in INDEX §2;
  - the plan's Q6 row marked built, with the decision's number;
  - STATE's *Playtest usability* row, rewritten;
  - a row in `docs/log/shipped.md`; a `docs/log/2026.md` entry (Rule or shape takes one).
- **CHANGELOG** under `[Unreleased]`, then `npm run changelog` (drafts, for the voice pass):
  - "**Your HP never scrolls away.** On a phone or tablet, HP, Pain, SAN and Luck sit under the tabs on every tab, and
    tap open as their cards do. A caster sees TOL there too."
  - "**On a wide screen the vitals panel starts pinned.** Unpin it and the same strip takes its place."
- `npm run bump -- 0.89.0` (or the next minor, if `main` has moved).
- **PR title:** `Q6: HP that never scrolls away (PT6; Decision N)`. The template's sections, with **Where the order
  didn't fit**, every new string as it renders, the mutants, phone-check's table before and after, and the contrast
  numbers.
- **Review checklist:**
  - At 390px with real taps: every tab scrolled to the bottom shows the strip; a pill's popover stays under its pill
    as the page scrolls; focus comes back to the pill.
  - The Skills filter's and Character's jump bar's `top` equals the header's bottom with the strip, and neither rule
    changed.
  - Every twin of each strip number agrees (the bar, Main's cards, the panel, the popover, Trackers) after a hit, a
    heal, a SAN loss, a Luck spend and a TOL spend.
  - `sheet.js:4195`'s selector is scoped, and W42's path still lands on Main's card.
  - The seat copy: no strip, its bar whole, its Back bar still pinned (Q5's review fix).
  - Contrast in both themes, measured.
  - Nothing stored but the pin's existing key.
  - The decision's text matches what was built; QQ32–QQ35's answers are in it.

## 15. Handing it over

The two prompts in `WORK-ORDERS.md`, with this order's path. This order's traps:
- **The strip is a header row, not a sticky element in the page.** If you find yourself raising a sticky bar's `top`,
  stop: the header's height already carries it (`--hdr-live`).
- **Draw it after the body.** `renderTopChrome` runs before `landedNow` and `beatsNow` are set; a strip drawn there
  never flashes.
- **The seat copy calls `sheetVitalsBar` too.** It has no strip, so its bar keeps every pill.
- **One document-wide `[data-vpop="hp"]`** (`sheet.js:4195`) and the tests' unscoped selectors will find the strip
  first. Scope the code; update each test in §13's list to the twin it meant.
- **TOL is the `overMax: "cascade"` tracker**, not every `max: "TOL"` one (the Cyborg's).
- **A popover from a sticky trigger is placed `fixed`.** `placePopover`'s page-coordinate placement scrolls it off
  its pill.
- **Fetch, then fast-forward, before every push.**
