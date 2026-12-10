# Work order Q11: the wizard's spells fit the screen, and it says what it means

**Plan:** [open-playtest](../open-playtest.md), session Q11. Findings **PT22**, **PT24**, **PT35** and **PT23** of
[the 2026-12-07 feedback audit](../../../audits/2026-12-07_playtest-feedback-audit.md) §3:
- **PT22 (P1):** the starting-spells picker is cramped, and at 375px Choose is off the screen.
- **PT24:** three small wizard bugs: a typed value lost on Enter, raw ids in Review's Boost ledger, LUCK's "up to 2".
- **PT35:** the Vitals rail fails contrast in the light theme.
- **PT23 (Content):** Mend Flesh says "Restores 1d SP Health Levels", and nothing says what to roll. This order opens a
  flag for it. It doesn't answer the question.

**Status:** drafted 2026-12-09 by Claude (Opus), as orchestrator (Q10's reviewer). Ken answered QQ55–QQ59 (§4) the same
day: **all Default**. **Approved by Ken 2026-12-09**, in the conductor's session ("Approve, all Default").
**Branch:** the builder's own, cut from `main`.
**Runs beside:** Q12 (GM mode, `gm.js`) may run at the same time. Both share `CHANGELOG.md`, the version and STATE. Whichever
merges second takes the next patch (the plan's note).
**Impeccable:** `adapt` and `layout` (PT22), then `harden` (PT24), `polish` (PT35) and `clarify` (PT23).
**Tier:** Fix, plus one *Content* item (PT23's flag). No decision. One new flag, numbered **N** (the next free F-number on
`main` when it's built: F57 today). No `gamedataVersion` bump: §2 says why.

**Carried over from Q10** (its review and fix round, PR #453):
- **A width class on `.modal` must stay out of the phone rule.** Q10's `.modal.modal-wide` (0,2,0) beat the
  `@media (max-width:640px){ .modal{width:100vw; …; margin:0} }` rule (0,1,0). At 375px the catalog came out 343px wide,
  pinned left, with the sheet showing in a 32px strip. jsdom can't see it, and phone-check measures only the header. The
  fix scoped it to `@media (min-width:641px)` (`shadows.css:1363`). **The same trap is in this order twice:** the picker
  opening wide (QQ57), and PT35's light-theme rule against the rail's `max-width:1060px` strip rule (§5). Measure both
  with `getBoundingClientRect()` in the preview, at 375px and at the desktop width.
- **Ken's ruling on cues:** a "this opens" cue is `--dim`, not `--frame`. `--frame` on the dark panel is 1.61:1, and
  `--dim` is 5.65:1 on dark and 5.98:1 on light. A new cue or hint text in this order is `--dim` (or `--text`), never
  `--frame`.
- **phone-check's frame fixture hashes class strings.** A new class on an element of a sheet tab moves its `deep` hash
  on every frame that shows it, with no box moving. Q10 re-recorded 30 frames, and Ken accepted that. A class-only
  move is not a stop. A box that moves is.
- **Q10 added `openModal({ size: "wide" })`** (`shared.js:860`): `size: "wide"` puts `modal-wide` on the one dialog,
  1200px at desktop, and both `openModal` and `closeModal` clear it. The starting-spells picker is an `openModal`, the same
  one as the sheet's "Add from the book" (below), and doesn't pass a size today. QQ57 decides whether it does.
- Q8's lesson still holds: **a form that redraws keeps its state in `S`**, never in the DOM. Q4's traps also hold:
  **fetch, then fast-forward, before every push**, and never `git pull --rebase`.

**Pre-flight** (on `7a28d94`, `main` after #453: app **0.91.1** unreleased under `[Unreleased] — app 0.91.1`, last
decision 337, last flag F56, last question QQ54):
- **The picker is one function for two places.** The wizard's "Choose from the book" (`wizard.js:814`, bound at
  `wizard.js:1289`) calls `openSpellPicker("wizard")` in **`sheet.js:3627`**, the same modal as the sheet's Grimoire
  "+ Add from the book" (`openSpellPicker("sheet")`, `sheet.js:2985`). The modes differ only in `spellPickMode`
  (`sheet.js:2884`): title, status line, and each row's button. The results are `spellResultsHtml` (`sheet.js:2918`), a
  `<table class="ref spell-results">` with no `<thead>` and five cells a row: name and sub-line, TN · TH (`td.num`),
  range, effect, button. The filters are `spellPickerHtml` (`sheet.js:2932`), and the search lives in `S.spellPick.q`.
  `S.spellPick` is never cleared on close, so a search survives closing and reopening.
- **Probe, the wizard picker on `main`,** an Arcanist at Street on Character Points, Evocation at its base rank:
  - **1280px:** modal 920px, **125 rows, 103 greyed** (`tr.off`). TN/TH is 56px wide and wraps to 3–4 lines, 7 rows are
    in view, and the first button is `<button … data-startadd="dart">Choose</button>`, with no name.
  - **375px** (full-screen since Q10): body `clientWidth` 373, `scrollWidth` 442. The rightmost Choose's right edge is
    at 433, so it's off the screen. TN/TH is 36px wide and 114px tall.
- **The greyed rows are two kinds.** `canAddStartingSpell` (engine) refuses a TH over the Evocation cap, with `needs`,
  and also a pick past the count, and a duplicate. Once the count is full, every unchosen row is greyed. So "What I can
  take" can't simply hide every greyed row: after the last pick it would empty the list (QQ55).
- **PT24, Enter.** A stepper field's Enter calls `typedCommit(f)` (`wizard.js:1183`), which commits only its own field.
  Leaving a field by Tab commits it through `onchange` → `setTimeout(commitTyped, 0)` (`wizard.js:1178`). If the timer
  hasn't run when Enter redraws, which happens in a throttled tab, the earlier field's text is gone, because its new node's
  value is its default. `commitTyped(f)` (`wizard.js:1562`) already commits **every** field holding typed text, in turn.
  The stepper buttons and the chips have the same gap: `dirtyField()` (`wizard.js:1142`) finds only the **first** dirty
  field, and `typedCommit` commits that one (`wizard.js:1150`, `1200`).
- **PT24, the ledger.** Review's "Boost ledger" (`wizard.js:869`) prints `b.targetId` raw. Boosts are
  `{ targetType, targetId, times }`, and only `stat` and `skill` are written (`Engine.addBoost`, `engine.js:1221`;
  `boostSpent` filters a legacy `power`). A stat's id is its key ("BOD", as Review's Stats line prints it). A skill's id
  is the slug ("streetwise").
- **PT24, LUCK.** "Buy up LUCK" (`wizard.js:713`) says "1 CP a point · up to 2 (Max Character Point Boost)", but its
  stepper's value is **LUCK itself** (`luck.startingValue + bonus`, 4 at the start). A typed 2 steps toward 2, the −
  is off at bonus 0, and nothing happens (Decision 314: the loop stops at the first refused press). The CP Boosts
  rows for stats and skills (`wizard.js:820–833`) put **the number of boosts** in their steppers, and the value beside
  them ("value 9"). Decision 218 calls LUCK "a Boost like any stat or skill". LUCK's stepper is the odd one out (QQ58).
- **PT35, probe.** Light theme, 1280px, the wizard: `aside.vitals` is `rgba(17,30,61,.45)` (`shadows.css:374`) over
  the page's `#F5F4F2`, composited to `rgb(142,148,161)`, under `.vk` text in `--dim` (`#5B6472`): **1.97:1**. The rule
  has no light override. At ≤1060px the rail is the strip, with `background:var(--ground)` (`shadows.css:1430`, inside
  `@media (max-width:1060px)`), and the sheet hides the rail (`shadows.css:751`). `--dim` on `#FFFFFF` is 5.98:1, and
  on `--panel-2` (`#EDEBE7`) 5.02:1.
- **PT23.** A walk of every string in the data finds "1d SP" in **one** place: `mend-flesh.effect`. "SP + net Hits"
  (Force Armor) is a different question, already settled by Decision 147 (the words stand alone). The CRB mirror has
  the same line (`private/crb/Appendix_Book_of_Known_Spells.md:1087`). **Field Suture patch** (gear,
  `shadows-data.js:4809`) holds Mend Flesh, so the line also shows in Loadout (`sheet.js:2595`) and the equipment catalog
  (`sheet.js:2373`). **No spell carries `flagged` or `playerNote` today, and nothing renders a spell's `playerNote`**
  (spells aren't an Every word kind). A spell's `flagged` gates nothing: the one `flagged` gate in the engine is the IP
  buy's, for Advantages (`engine.js:3613`).
- **A prototype on `7a28d94`**, with the "What I can take" filter (wizard only, on, hiding `needs` rows) and Enter →
  `commitTyped(f)`: `npm run test:wizard` and `npm run test:sheet` give the breaks listed in §13.

## 1. Goal and Done when

A new Arcanist can find, read and take their starting spells at 1280px and on a phone, with what they can't take yet
out of the way. A veteran's typed numbers all land. Review names what was boosted, LUCK takes the number its line
promises, the Vitals rail is readable in the light theme, and Mend Flesh says plainly that its amount isn't settled.

**Done when:**
- At 1280px the picker shows TN · TH on one line under a header row (Spell, TN · TH, Range, Effect). At 375px each spell
  is a card, and every Choose is inside the screen: body `scrollWidth` equals its `clientWidth` (example 2).
- In the wizard, "What I can take" is on when the picker opens and hides the spells over the TH cap. Off, they're back
  with their "Needs Evocation N". A sort reads Tier (the default) or Name (examples 3 and 4).
- After a pick, the search box is empty, holds focus, and the list is unfiltered by text. Every row's button has a
  name with its spell ("Choose Dart") (example 5).
- A value typed in one stepper and left by Tab, then a value typed in another and Enter, both land, with no timer run
  between (example 6).
- Review's Boost ledger reads "Streetwise ×2", not "streetwise ×2" (example 7).
- Typing 2 into LUCK's field buys 2 (QQ58 Default) (example 8).
- In the light theme at 1280px every text in the wizard's Vitals rail is at least 4.5:1 against what's behind it. The strip
  at ≤1060px is unchanged (preview metrics, §12).
- Mend Flesh shows "Not settled yet" with its `playerNote` wherever its effect is drawn, and its SP is glossed where
  the player has a Spell Power (example 9).

## 2. Tier, versions, numbers

- **Fix**, for PT22, PT24 and PT35. A picker's layout and filter, three bugs, a colour. No rule moves, and nothing a
  character stores changes.
- **Content**, for PT23: a flag opened on one spell, with a `playerNote` (the `close-a-flag` skill, opening side). It
  changes no computed value and no choice (a spell's `flagged` gates nothing), so **no `gamedataVersion` bump**
  (Decision 68). Content still needs its log entry (`docs/log/2026.md`).
- **QQ58's default** changes what LUCK's stepper shows, not what's stored (`trackers.luck.bonus`) or any gate. It's
  Fix: Decision 218 already says LUCK is a Boost like a stat's.
- **App:** a patch. `0.91.2` if Q10's `0.91.1` is still unreleased (`npm run bump -- 0.91.2` renames the
  `[Unreleased]` heading), or the next one if Q12 merged first.
- **Flag:** one, **N**. **No decision.** If the build finds it needs one, **stop** (§13).

## 3. Decisions

None. The ledger was searched for what this order touches:
- **Decision 111** (starting spells, the picker as a modal, one modal for the sheet and the wizard): kept. The picker
  stays one function, and the filter is the wizard mode's.
- **Decisions W23, W24, W25, W47** (a row is its button, a greyed row says why, the head stays in view, a pick keeps its
  place). Kept, apart from where focus goes after a pick (§9): the search box, because the search clears.
- **Decision 147** (a Spell Power amount is a number): kept. It **rejected** a number for "1d SP" because it hangs on a
  roll. PT23 doesn't revisit that. It flags the book's missing count, which is a different question: how many dice?
- **Decision 314** (a typed stepper value steps through the buttons' gates): kept. PT24's Enter fix commits every held
  field through the same `typedCommit`.
- **Decision 218** (LUCK is a Boost like a stat's or a skill's): QQ58's default makes its stepper read like theirs.
- **Decision 335** and Q10's cue: no new cue here.

## 4. Questions for Ken

Each has a default; a blank is **Default**.

- **QQ55: What "What I can take" hides.** **Default:** the spells over the TH cap (the rows that say "Needs Evocation
  N"). A spell greyed only because the count is full stays listed, so the list never empties after the last pick.
  **Alternative:** every greyed row, which leaves nothing but your picks once the count is full.
- **QQ56: Where the search clears.** **Default:** after a pick in **both** places (the wizard and the sheet's "Add from
  the book"), with focus in the search box. **Alternative:** the wizard only. The sheet adds one spell at a time with IP,
  where a kept search costs nothing.
- **QQ57: The picker's width.** **Default:** both modes open `size: "wide"` (1200px at desktop, full-screen on a phone, as Q10
  scoped it). The Effect column is the one that wraps, so a wider dialog shows more rows. **Alternative:** the wizard only,
  or neither (the header row and one-line TN · TH alone).
- **QQ58: LUCK's stepper.** **Default:** like the CP Boosts rows for stats and skills, the stepper holds the **points
  bought** (0 to the Max Character Point Boost), and "LUCK 6" sits beside it, as a stat's "value 9" does. "up to 2"
  then means what a typed 2 does. **Alternative:** the stepper keeps LUCK's total, and the line says "from 4 up to 6".
  A typed 2 still does nothing, but the line no longer suggests it would.
- **QQ59: Mend Flesh's note on Field Suture patch.** **Default:** the `playerNote` shows wherever Mend Flesh's effect
  does, Loadout's Field Suture patch and the equipment catalog included. SP isn't glossed there (Decision 147: whose
  Spell Power a Talisman carries isn't written). **Alternative:** the spell's own places only (the picker, the wizard's
  list, the Grimoire).

**Copy, for the voice pass** (drafts):
- the `playerNote`: "How many Health Levels this restores isn't settled yet. Your GM rules it."
- the SP gloss on hover: "SP is your Spell Power: 7."
- the toggle: "What I can take".
- the sort: "Tier" · "Name".
- the column heads: "Spell" · "TN · TH" · "Range" · "Effect".

## 5. The assumption sweep

| What changes | True today (where) | True after | Guards that read it · where it renders · text that points at it |
|---|---|---|---|
| The picker's table | No `<thead>`; five cells; TN · TH wraps (`sheet.js:2918`) | A header row; TN · TH `nowrap`; cards at ≤640px (each cell labelled, as the catalog's `data-k`) | **Both modes** render it. Tests read `.spell-results tr b` (`smoke-sheet-skills-grid:77`): a `<thead>` row has no `b`, but check. **CSS:** `.spell-pick` and `.pick-head` are shared with the catalog (`cat-pick`) and the raise pickers (`raise-pick`, `sheet.js:1112`, `1168`, `1224`). **`.spell-results` is shared as well**: about ten raise, IP-buy and training tables are `spell-results raise-results` (`sheet.js:1080`, `1156`, `1220`, `3750`, `3766`, `3785`, `3914`, `3934`, `4067`, `4126`). Give the book picker's table a class of its own (`book-results`) and scope every new rule to it |
| The picker's width | 920px (no `size`) | `size: "wide"` (QQ57) | Q10's `@media (min-width:641px)` scope already keeps it full-screen on a phone. Measure at 375px and at 1280px |
| "What I can take" | — | `S.spellPick.all` (false: the filter on), wizard mode only; hides `canAddStartingSpell(…).needs` rows (QQ55) | **The status line** (`spellPickMode.wizard.status`) still counts every chosen spell. **"Nothing matches"** (`sheet.js:2922`): with the filter on and a search that only matches hidden spells, say so and offer the toggle, not "No spell in the book matches that". The tests that read a greyed "Needs Evocation N" (§13) turn the filter off first |
| The sort | Data order | `S.spellPick.sort`, "tier" (default: tier order, then the book's) or "name" | `spellMatches` (`sheet.js:2872`) is the one list. Its only callers are `spellResultsHtml` and the tests |
| The search after a pick | Kept (`S.spellPick.q`); `keepPlace` keeps focus on the row (W47) | Cleared after a pick (QQ56), focus to `[data-spellq]` | `keepPlace`'s fallbacks (`sheet.js:3634`) list `#modal-title`. A Remove keeps today's place, since the row stays |
| The row's button name | "Choose", "Add", "Remove", "Link yours", "Known", "Needs Evocation N" (`sheet.js:2891–2907`) | Each has an `aria-label` with the spell's name; the visible text is unchanged | `smoke-wizard-expert:574` and `smoke-wizard-steps:344` match `textContent` (unchanged). `smoke-wizard-expert:1519` reads the Grimoire list's own `aria-label` ("Remove Zap"), not the picker's |
| Enter in a stepper field | `typedCommit(f)`: its own field (`wizard.js:1183`) | `commitTyped(f)`: every held field, in turn | The button and chip presses (`wizard.js:1150`, `1200`) commit `dirtyField()`'s first field only: the same fix (`commitTyped(pending)`). `continueByEnter` reads `held`, computed before the commit, so it's unchanged |
| Review's Boost ledger | `b.targetId` raw (`wizard.js:869`) | A skill's name (`Engine.skillById`); a stat's id; an unknown id as written | **Twins:** a boost shows elsewhere as its stepper's label (`"boosts to "+name`, `wizard.js:824`, `832`), already named. Hostile: `migrate()` makes `boosts` rows (`engine.js:5979`); a non-string `targetId` must still print |
| LUCK's stepper | LUCK's total (`wizard.js:715`) | The points bought, with "LUCK N" beside it (QQ58) | `smoke-wizard-steps:1046` asserts "up to 2 (Max Character Point Boost)", which stays. **Twins:** the rail's and strip's LUCK pills (total, unchanged), Review's Derived line ("LUCK 6", unchanged). `applyStep("luck|x", ±1)` is unchanged; only the displayed value moves, so a typed number now means points |
| The rail's light background | `rgba(17,30,61,.45)` in both themes (`shadows.css:374`) | `:root[data-theme="light"]` gets a light ground (`--panel`), **only above 1060px** | The strip's `background:var(--ground)` is inside `@media (max-width:1060px)` at (0,0,2). A light rule at (0,2,2) beats it unless scoped (Q10's trap). The sheet hides the rail (`shadows.css:751`), and GM and Home hide it too (`1461`, `1468`) |
| Mend Flesh's data | `effect` only | `flagged: true`, `flagNote` naming **FN**, `playerNote` (§4) | **Renders** (each needs the note, since nothing draws a spell's `playerNote` today): the picker row (both modes, `sheet.js:2925`), the wizard's chosen list (`wizard.js:812`), the Grimoire card (`sheet.js:2971`, its body), Loadout's held-spell line (`sheet.js:2595`) and the equipment catalog's Notes (`sheet.js:2373`) (QQ59). **Guards:** `docs.test.mjs` (a `flagged` entry's `flagNote` names an open F); `engine.test.mjs`'s W32 guard excludes "1d SP" by its words (`engine.test.mjs:1888`), so it's unchanged; Decision 135's unread-key guard won't notice a `playerNote` nothing draws, so example 9 is the guard. **Text:** Decision 147's Rejected line and the W32 test's comment name "1d SP": both stay true |
| The SP gloss | Dart: `spText` puts `spTitle` on its number (`shared.js:37`). Mend Flesh: no number, so no title | A title on "SP" in a text that names it with no amount, when the character has a Spell Power: "SP is your Spell Power: 7." | Only where there's a Spell Power (`Engine.grimoire(ch).spellPower`). In the wizard before Evocation is bought, or on gear, there's no gloss (QQ59) |

## 6. Read first

- `CLAUDE.md`: hard constraints 3, 6, 9 (a `playerNote`, never "F57" in player copy), *Change tiers* (Content's log
  entry), *Flags*.
- `.claude/skills/close-a-flag` (the opening side): §5 row, INDEX §2 line, the data's `flagged` and `flagNote`.
- `docs/VOICE-APP.md` for the copy (§4). Q4's trap: a stat spelled out, except where the sheet prints a key. "SP" is the
  book's own short form, and the gloss spells it out.
- `src/ui/sheet.js`: `spellMatches`, `spellPickMode`, `spellResultsHtml`, `spellPickerHtml`, `openSpellPicker`,
  `grimoireHtml`; `catalogResultsHtml`'s card layout and `data-k` labels, for PT22's cards.
- `src/ui/wizard.js`: the stepper binders (`1137–1205`), `typedCommit`, `commitTyped`, `stepTo`; Review (`855–870`); LUCK
  (`709–716`); the CP Boosts rows (`816–833`); the chosen spells (`795–815`).
- `src/ui/shared.js`: `openModal` (`size`), `spText`, `spTitle`, `flagHtml`.
- `src/styles/shadows.css`: `.spell-results` (and who else uses it: §5), `.pick-head`, `.cat-results`'s ≤900px card block, `aside.vitals` and its
  `max-width:1060px` block, `.modal.modal-wide`'s scope.

## 7. Out of scope

- Answering PT23: no number for "1d SP" (Decision 147). The flag goes to Deighton.
- PT15 (the rest of the wizard's unexplained terms) and PT21 (the type sizes): after.
- The raise, IP-buy and training pickers and the catalog: they share `.spell-pick`, `.pick-head` and (all but the catalog) `.spell-results`. Their look doesn't move.
- GM mode (Q12). Anything in `gm.js`.
- A "What I can take" filter on the sheet's picker: after lock nothing gates a spell (Decision 111).

## 8. The shapes

- **Data:** `mend-flesh` gains `"flagged": true`, `"flagNote": "FN: …"` (names the question and Deighton) and
  `"playerNote": "…"` (§4). Nothing else.
- **`S.spellPick`:** `{ q, tier, domain, discipline, sort, all }`. `sort` is `"tier"` (default) or `"name"`. `all` is
  `false` by default (the filter is on), and it's read in wizard mode only. Unknown values read as the defaults.
- No engine change. No saved-file field, no `migrate()`.

## 9. The UI

**PT22, where things land:**

| Press | The list | Focus goes to |
|---|---|---|
| Choose (wizard) or Add (sheet) | The pick is made. The search clears (QQ56); filters, sort and the toggle stay | The search box |
| Remove (wizard) | The pick is undone; the search stays | The same row's button (W47, as today) |
| "What I can take" off/on | The `needs` rows come back or go | The toggle |
| Sort | Re-ordered | The sort |
| Done, ✕, Esc | Closes; `S.spellPick` keeps its filters (as today) | The opener (as today) |

- **The table:** a header row (Spell · TN · TH · Range · Effect · blank). TN · TH on one line. Below 641px each spell
  is a card, as the catalog's are: name and sub-line across the top, the numbers labelled in a wrapping row, the button
  last. At 768px nothing is past the dialog's right edge (if it is, move the card breakpoint up, as Q10 did, and say so).
- **The toggle** sits in the head with the filters, in the wizard only: a checkbox, "What I can take", checked.
- **The sort:** a `<select>` beside the filters. Tier, then Name.
- **The button's name:** `aria-label="Choose Dart"` (and "Add Dart", "Remove Dart", "Link Dart", "Known: Dart",
  "Dart needs Evocation 2"). Its visible text is unchanged.

**PT24:** no new UI. LUCK (QQ58): the stepper holds 0–2 at Street, and "LUCK 6" sits beside it in the stat rows' `<small>`
style.

**PT35:** the rail on light is `--panel` with its `--frame` border, above 1060px only.

**PT23:** the flag's line (`flagHtml`: "Not settled yet — …"), under the effect, wherever it's drawn (§5). In the picker
row, under the effect cell. The gloss: a `title` on the "SP" (an `<abbr>` or a span with a dotted underline, as `.sp-num`
reads).

## 10. Worked examples, as named tests

Write each first and show it failing on `main`, or say why it passes.

1. `smoke-wizard-steps`: **"Q11 (PT22): the starting-spells picker has a header row and TN · TH on one line"**. The
   `<thead>` names Spell, TN · TH, Range and Effect; Dart's TN · TH cell is "TN 7 · TH 1" with `white-space` `nowrap`
   (the class carries it: jsdom reads the class, the preview measures it).
2. `smoke-wizard-steps`: **"Q11 (PT22): on a phone each spell is a card"**. The card's cells carry their `data-k`
   labels. The 375px proof is the preview's metrics (§12), since jsdom has no layout.
3. `smoke-wizard-steps`: **"Q11 (PT22): What I can take hides what's over the cap, and only that"**. Evocation at base:
   on, no `[data-startadd="firebolt"]`. Off, it's there, disabled, "Needs Evocation 2". Fill the count: unchosen
   in-cap spells are still listed, greyed (QQ55). The sheet's picker has no toggle.
4. `smoke-wizard-steps`: **"Q11 (PT22): the picker sorts by tier or by name"**. Name: the first rows are alphabetical.
   Tier: cantrips first.
5. `smoke-wizard-steps`: **"Q11 (PT22): a pick clears the search, and each button names its spell"**. Type "dart",
   Choose: the search is empty, focused, and the list is the full one. Dart's row reads `aria-label` "Remove Dart". Then
   the same on the sheet's "Add from the book" (QQ56).
6. `smoke-wizard-steps`: **"Q11 (PT24): Enter commits every typed stepper, not just its own"**. Type into BOD's field
   and fire `change` (its timer pending), then type into REF's and press Enter **before any timer runs**: both land.
   Then the same with a press on another stepper's + instead of Enter.
7. `smoke-wizard-steps`: **"Q11 (PT24): Review's Boost ledger names what was boosted"**. Boost Streetwise twice and BOD
   once: "BOD ×1 · Streetwise ×2". An unknown skill id prints as written, and nothing throws.
8. `smoke-wizard-steps`: **"Q11 (PT24): LUCK's field takes the points to buy"** (QQ58 Default). Type 2, Enter: bonus 2,
   and "LUCK 6" beside it. Type 5: it stops at 2 (Decision 314).
9. `smoke-sheet-play-hits` or wherever the Grimoire is tested: **"Q11 (PT23): Mend Flesh says its amount isn't
   settled, everywhere it's drawn"**. Mend Flesh in the Grimoire, the picker (both modes), the wizard's list, and Field
   Suture patch in Loadout and the catalog: each shows the `playerNote`. With Spell Power, its "SP" carries the title
   "SP is your Spell Power: N". Field Suture patch's line doesn't (QQ59).

## 11. Tests beyond the examples

- `voice.test.mjs` passes the new strings. `docs.test.mjs` passes the flag (§5 row, INDEX line, `flagNote` names FN).
- `hostile.test.mjs`: a file with `boosts: [{ targetType:"skill", targetId: 42, times: 1 }]` reaches Review without
  throwing.
- **Mutation tests**, each against the fixed code, by saving the file and copying it back (never `git checkout`):
  - Enter back to `typedCommit(f)` → example 6 fails;
  - the filter hiding every greyed row → example 3's count-full half fails;
  - the ledger back to `b.targetId` → example 7 fails;
  - drop one renderer's `playerNote` (the Loadout line) → example 9 fails.

## 12. Steps

1. `git submodule update --init private`; `npm ci`; `npm run test:fast` and `npm run test:wizard`, green.
2. Write examples 1–9, and show each failing on `main`.
3. PT24: Enter and the presses (`commitTyped`), the ledger, LUCK. `test:fast` + `test:wizard`.
4. PT22: the table, the cards, the toggle, the sort, the search, the names, the width. `test:fast` + `test:wizard` +
   `test:sheet` (the sheet's picker is the same function).
5. PT35: the rail's light rule. PT23: the flag, its note in each renderer, the gloss. `test:fast` + `test:wizard` +
   `test:sheet`.
6. Mutation tests (§11).
7. The dev preview, with real clicks, an Arcanist on Character Points (seed `shadows.draft.v1` with the step's index),
   at 1280px, 768px and 375px:
   - Open the picker: the `<thead>`; TN · TH one line; the toggle; sort by Name.
   - Search "dart" and Choose: the search clears and focus is in it.
   - At each width: body `scrollWidth` against `clientWidth`, every button inside the dialog, and the dialog's width
     (`getBoundingClientRect`: 375 at 375px, 1200 at 1280px if QQ57).
   - Light theme at 1280px: every text in `aside.vitals` at 4.5:1 or more against its composited ground. At 1024px the
     strip looks as it does on `main`.
   - Type into two steppers, the second with Enter. Type 2 into LUCK.
   - On a locked Arcanist with Mend Flesh: the Grimoire card and the picker.
8. `npm run phone-check`. Close-out (§14), then the full `npm run verify`.
9. **Before every push:** `git fetch` and `git merge --ff-only`, then the full `npm run verify` on what you're pushing.

## 13. Stop and ask

- If any of it needs an engine change, a saved field, or a decision.
- If the raise, IP-buy or training pickers, or the catalog, look different (they share `.spell-pick`, `.pick-head` and `.spell-results`).
- If the toggle's rule can't be "`needs` only" without reading the engine's `why` text.
- If a test outside §10–§11 breaks, other than those below.
- **Not a stop:**
  - the version literals the bump moves;
  - the prototype's breaks (below), which encode a greyed row being listed with the filter's default;
  - phone-check's fixture moving `deep` hashes on the wizard's Character Points frames (new classes). A box that moves
    is a stop;
  - the words of §4's drafts, once the voice pass has picked them.

**Expected breaks** (the prototype on `7a28d94`: the filter on by default in the wizard, hiding `needs` rows; Enter →
`commitTyped(f)`):

`test:wizard`: 1383 tests, **1381 pass, 2 fail**; `test:sheet`: 1603 of 1603 pass. Both failures read a greyed
"Needs Evocation N" row that the filter now hides, and fail on `null.disabled`:
- `smoke-wizard-expert.test.mjs:565`, "Decision 265: a Street Arcanist's Evocation 3 opens TH 3 starting spells"
  (its line 573, `fireball`);
- `smoke-wizard-steps.test.mjs:333`, "starting spells: the count is TOL + the roll, the picker refuses a TH above
  Evocation, and buying a rank opens it" (its line 342, `firebolt`).

Each turns "What I can take" off before it reads the greyed row, and keeps its assertions. The Enter change broke
nothing. The prototype didn't include the table, the cards, the sort, the search, the names, the width, LUCK, the
ledger, the rail or the flag.

## 14. Close-out

- The `close-the-session` skill for *Fix*, plus Content's items for PT23:
  - PT22, PT24 and PT35 **closed** in INDEX §2. PT23 **flagged** (FN), with a pointer to the flag;
  - the flag: its §5 row and INDEX §2 line (the `close-a-flag` skill, opening side);
  - the plan's Q11 row marked built; STATE's *Playtest usability* row (its "Next" list, and "Deighton: FN");
  - a row in `docs/log/shipped.md`, and a `docs/log/2026.md` entry (Content).
- **CHANGELOG**, under `[Unreleased]`, then `npm run changelog` (drafts, for the voice pass):
  - "**Starting spells fit the screen.** The picker has column heads and keeps TN and TH on one line, and on a phone each
    spell is a card with Choose in reach. It opens on what you can take, sorts by tier or name, and clears the search
    after each pick."
  - "**The wizard keeps what you type.** A number typed in one box and left with Tab still lands when you press Enter in
    the next. Review's Boost ledger names your skills, and LUCK's box takes the points you're buying."
  - "**The Vitals rail is readable in the light theme.**"
  - "**Mend Flesh says its amount isn't settled yet,** and your GM rules it until the book does."
- `npm run bump -- 0.91.2`, or the next patch.
- **PR title:** `Q11: the wizard's spells fit the screen, and it says what it means (PT22, PT24, PT35, PT23)`. The
  template's sections, with **Where the order didn't fit**, every new string as it renders (for the voice pass), the
  mutants, and the preview's metrics.
- **Review checklist:**
  - The picker in the preview at 1280px, 768px and 375px, in both modes: nothing past the edge, every button reachable,
    the dialog full-screen on a phone and wide on a desktop.
  - Raise a Stat, the IP buy, Train and the catalogs look as they did (they share `.spell-pick` and `.spell-results`).
  - The filter's count-full case (QQ55). The search's focus after a pick (QQ56).
  - Enter with two typed steppers, in the preview with the tab in the background if it can be, otherwise the test.
  - The rail at 1280px in light, measured. The strip at 1024px unchanged.
  - Mend Flesh's note in all five places, and no "F57" or "flag" in player copy.
  - No decision was needed. If the build added one, it's Ken's.

## 15. Handing it over

The two prompts in `WORK-ORDERS.md`, with this order's path. This order's traps:
- **The picker is in `sheet.js` and serves both places.** A wizard-only behaviour reads `mode`, and a shared one is
  tested in both.
- **`.spell-pick`, `.pick-head` and even `.spell-results` are shared** with the catalog and about ten raise, IP-buy and
  training tables. Give the book picker's table its own class (`book-results`) and scope every new rule to it.
- **A width or a light-theme rule fights a media rule** (Q10's must-fix). Scope it, then measure it.
- **"Greyed" is two things.** Over the cap is `needs`, and count full isn't. Read `needs`, never the `why` text.
- **A `playerNote` nothing draws passes every guard.** Example 9 is the only thing that catches a missed renderer.
- **Fetch, then fast-forward, before every push.**
