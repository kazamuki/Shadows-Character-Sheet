# Work order Q10: the sheet keeps what you typed, and shows what opens

**Plan:** [open-playtest](../open-playtest.md), session Q10. Findings **PT26**, **PT27** and **PT28** of
[the 2026-12-07 feedback audit](../../../audits/2026-12-07_playtest-feedback-audit.md) §3, each from Ken's account of the
first playtest (the audit's §2, Sheet 1, 3, 5 and 6):
- **PT26:** Take a hit hides the stat its check needs, and closing it to look loses what was typed.
- **PT27:** the catalog popups are too narrow.
- **PT28:** nothing says what opens.

**Status:** drafted 2026-12-09 by Claude (Opus), as conductor. Ken answered QQ51–QQ54 (§4) the same day: **all
Default**. **Approved by Ken 2026-12-09**, in the conductor's session ("Approve, all Default").
**Branch:** the builder's own, cut from `main`.
**Runs beside:** Q11 (the wizard) and Q12 (GM mode) may run at once (the plan's note on the shared changelog).
**Impeccable:** `harden` and `clarify` (PT26), then `adapt` (PT27), and `clarify` and `polish` (PT28).
**Tier:** Fix. No decision, no flag, no schema. QQ51's default adds a data key that a reader reads. No character's values
or choices move, so `gamedataVersion` stays (Decision 68). §2 says why this is still Fix.

**Carried over from Q9** (the audit; nothing was built):
- The critiques were run from a worktree, so the tool's history didn't line up. Compare a before and after by hand.
- Q8's lesson, in the audit's PT26 row: **a form that redraws keeps its draft in `S`**, never in the DOM.
- Q4's traps still hold: **fetch, then fast-forward, before every push**, and never `git pull --rebase`. A stat or
  vital in player copy is spelled out ("Body"), except where the sheet already prints the short form as a key. This
  order's check line follows the data's own "BOD" (QQ51).

**Pre-flight:**
- **The commit is `564d793`** (`main` after #451): app **0.91.0** released, no `[Unreleased]` lines yet, last decision
  337, last question QQ50.
- **PT26, the draft.** `openHitModal` (`sheet.js:4138`) always builds a fresh `S.hit`. Its `onClose`
  (`sheet.js:4145`) sets `S.hit=null`. `closeModal` (`shared.js:871`) runs `onClose` for ✕, Esc, the backdrop and
  Cancel alike: Cancel is `b.onclick=closeModal` (`sheet.js:4186`). Three other places clear it on purpose: Apply
  (`sheet.js:4192`), the Health popover's Turn Reset (`sheet.js:4393`), and opening any Recovery panel
  (`sheet.js:4508`). `S.hit.owner` is set at open and is never read back.
- **PT26, the check line.** The three checks are strings in the data: `damageRules.shock.check`, `atZero.check` and
  `whileDying.resetCheck` (`shadows-data.js:4942`, `4947`, `4956`), each like "BOD Essence Check TN 8 TH 2". They're
  drawn as-is in four places on the sheet: the hit panel's Shock and At zero (`sheet.js:1466–1467`), and Turn Reset's
  At zero and Dying (`sheet.js:1543`, `1545`). GM mode draws two of them for an NPC (`gm.js:4073–4074`, via
  `engine.js:10986–10987`). No reader knows which stat a check rolls. The book (`0300_Core_Mechanics.md`, *Building an
  Essence Check*) says the dice are the stat's value. The app deliberately doesn't compute an Essence pool (the B8
  comment, `sheet.js:5–8`): Pain's floor and a held spell's die are stated beside it, never applied.
- **PT27.** Every modal is `.modal{width:min(920px, calc(100vw - 32px))}` (`shadows.css:1347`). `openModal`
  (`shared.js:859`) takes no size, and **the `#modal` element is reused** by every dialog, so a size class set for
  one must be gone for the next. The catalog (`catalogResultsHtml`, `sheet.js:2373`) is a table above 640px and cards
  below it (`shadows.css:886–896`). Weapons have six columns plus Price and the actions. For melee and grenades, RoF
  and Cap. print "—" on every row (`catalogCellsHtml`, `sheet.js:2357`). The audit measured 769px of table in a 700px
  body at 768px, with Buy clipped.
- **PT28.** Catalog rows open on click (`sheet.js:3660`) with `cursor:pointer` and a hover tint (`shadows.css:879–880`),
  but no chevron and no `tabindex`. `aria-expanded` is on the `<tr>`, which isn't focusable. `details.group` and
  `details.pick.trait` show ▸/▾ (`shadows.css:320`, `1240`). `.spell > summary` sets `list-style:none` and shows no cue
  (`shadows.css:831`). Main's Condition and vital tiles are `<button class="cond act">` (`sheet.js:583`), styled
  like readouts. In the header strip, pills with a popover are `<button class="vpill act">`, and TOL and SFR are
  `<div class="vpill">` (`sheet.js:348–351`, `373–375`): both look the same.
- **A prototype of PT26's draft** on `564d793` (reuse `S.hit` when its owner is the open character, drop `onClose`,
  have Cancel clear it): `npm run test:sheet`, 1592 of 1593 pass. The one break is the expected one (§13).

## 1. Goal and Done when

A player can close Take a hit to look at their sheet and come back to what they typed. They can see which stat a
damage check rolls without leaving the dialog, read a catalog without a name wrapping three lines, and tell what opens
before they tap it.

**Done when:**
- ✕, Esc or the backdrop, then Take a hit again: every field, box and answer is as it was left (example 1).
- Cancel, Apply, a new round, opening a Recovery panel, or switching characters starts the next hit empty (examples
  2 and 3).
- The Shock, At zero and Dying checks show the stat's value next to the check, wherever the sheet draws them (example 4).
- At 1280px the weapons catalog is wider than 920px. With a melee group showing, RoF and Cap. aren't columns. At 768px
  nothing in the dialog is past its right edge, and Buy is on screen (examples 5 and 6, plus the preview's metrics).
- A catalog row opens from the keyboard, and every row, Main tile and spell card that opens shows the same cue. A
  readout pill doesn't look like a button pill (examples 7–9).

## 2. Tier, versions, numbers

- **Fix.** Every change is a draft kept longer, a stat's value shown, a dialog's width, or a cue. No rule moves, and
  nothing a character stores changes.
- **QQ51's data key** (`stat` on three checks) is a key a reader reads (Decision 135). No computed value or choice
  moves, so no `gamedataVersion`. It is the one part close to *Rule or shape*. Its alternative keeps the order clear of
  the data.
- **App:** a patch, `0.91.1`, or the next one if Q11 or Q12 merged first.
- No decision, no flag, no schema. **If the build finds it needs a decision, stop** (§13).

## 3. Decisions

None. The ledger was searched for what this order touches:
- **Decision 99** (Take a hit) and **W6** (it's a modal): neither says what closing does to the form. The comment
  "Cancel, ×, Esc and the backdrop all drop the form" (`sheet.js:4134`) is the code's, not a decision's, and this
  order rewrites it.
- **Decision 111** (the modal): a native `<dialog>`, one element reused. Kept: the size is a class on that element.
- **Decision 335** (the strip, one pill helper): kept. PT28 only changes how a pill that opens nothing looks.
- **Decision 158** (Main's tiles): kept.
- **B8** (no Essence pool computed): kept. QQ51 shows the stat, not a pool.

## 4. Questions for Ken

New, from the pre-flight. Each has a default; a blank is **Default**.

- **QQ51: What the check line shows.** **Default:** a `stat` key on the three checks in the data (`"stat": "BOD"`,
  `"WILL"`, `"WILL"`), and the line reads "BOD Essence Check TN 8 TH 2 · your BOD **5**". It shows the stat's value
  (`Engine.statValue`), not a pool, as B8 asks: the Pain line in the same dialog already says what Pain takes off.
  GM mode's two lines stay as they are. **Alternative A:** a pool, "Roll 4 dice · TN 8 · need 2", with Pain and held
  spells applied and the floor of 1. That's a computed value the app has refused since B8, so it's *Rule or shape*, a
  decision, and not by Thursday. **Alternative B:** no data key. The sheet reads the stat from the start of the string.
  That parses display text, which Decision 135 exists to stop.
- **QQ52: Reopening a kept hit.** **Default:** a line at the top of the dialog, "Still here from before.", with a
  **Start over** button that clears the form in place. A pre-filled form with no word looks like a bug. **Alternative:**
  no line. Cancel is the way to start over.
- **QQ53: Cancel.** **Default:** Cancel drops the draft (it's the one close that says so). ✕, Esc and the backdrop keep
  it. **Alternative:** every close keeps the draft, and only Start over or Apply clears it.
- **QQ54: The TOL and SFR pills.** **Default:** they stay readouts and look like it: no border and no button shape,
  so only pills that open something look pressable. **Alternative:** TOL opens a popover like HP's. That's a new
  control, so it's PT30's (the casting panel), and not here.

## 5. The assumption sweep

| What changes | True today (where) | True after | Guards that read it · where it renders · text that points at it |
|---|---|---|---|
| `S.hit` lifetime | New at every open; `onClose` nulls it (`sheet.js:4142`, `4145`) | Kept across ✕, Esc and the backdrop. Cleared by Apply, Cancel (QQ53), Start over (QQ52), the Turn Reset door (`4393`), a Recovery panel (`4508`), and an `owner` that isn't `S.ch` | Every bind handler starts with `if (!S.hit) return` (`4150–4175`): still true while open. `hitModalParts` reads `S.hit` only when open. **Text:** the comment at `sheet.js:4134`; the test at `smoke-sheet-play-hits.test.mjs:336` (its name and its last assertion) |
| `S.hit.owner` | Set, never read | Read at open: a draft for another character is dropped | `grep -n "\.owner" src/ui/sheet.js`: `S.act.owner` has the same pattern. Keep it the same |
| A kept draft against a changed character | — | The preview recomputes from the live character at open (`hitModalParts` → `Engine.resolveHit(ch, …)`). An undo or a damage press between is read fresh | Nothing to change. Example 1b pins it |
| The check line | The data's string, drawn as-is (`sheet.js:1466`, `1467`, `1543`, `1545`) | The string, then "· your BOD 5" from the `stat` key | **Renders:** these four. GM mode's `gm.js:4073–4074` doesn't change (out of scope). **Guards:** `engine.test.mjs`'s "data key nothing reads" check: the new key must have a reader on the sheet. `hostile.test.mjs` doesn't load the data's rules |
| Modal width | One width for all (`shadows.css:1347`) | `openModal({ …, size: "wide" })` sets a class on `#modal`. Every `openModal` and `closeModal` clears it first | **Every `openModal` call** (grep: 14 on the sheet, more in the wizard, GM mode and app) must look as it did: no size means today's width |
| Catalog columns | Fixed per kind (`sheet.js:2376`) | A column whose every *listed* row prints "—" is dropped, header and cells together, and the detail row's `colspan` follows | The search and filters change the list, so the columns follow them. The phone card layout reads `data-k` labels, so a dropped column simply has no card cell |
| Catalog breakpoint | Cards below 640px (`shadows.css:886`) | Cards below ≈900px | `phone-check`'s frames at 768px move (expected, §13) |
| Catalog row | `<tr>` opens on click, not focusable | Keyboard can open it, and it shows the cue | `sheet.js:3660`'s click handler keeps working. Add and Buy clicks must not toggle the row (they don't today: check the handler's early returns) |
| The "opens" cue | ▸/▾ on `details.group` and `.pick.trait`; none on `.spell`, `.cond.act`, `.catrow` | One cue, in `DESIGN.md`, on all of them | **Text:** `DESIGN.md`'s component notes; `.impeccable/design.json` if it lists components |
| Readout pills | `<div class="vpill">`, looking like `<button class="vpill act">` | A readout loses the button look (QQ54) | Strip at phone widths: `phone-check` header height must not grow |

## 6. Read first

- `CLAUDE.md`: hard constraints 3 (no inline styles), 7 and 9, and *Change tiers*.
- `docs/VOICE-APP.md` for the two new strings (QQ52), and Q4's trap on spelling out stats.
- `DESIGN.md`: components, focus, and colour roles (the cue's colour is `--frame` like the existing ▸, never a meaning
  colour).
- `src/ui/sheet.js`: `openHitModal`, `bindHitModal`, `hitPanelHtml`'s checks, the Recovery panels' checks (`1540–1546`),
  `catalogCellsHtml`, `catalogResultsHtml`, the catalog binder near `3648–3670`, `vpillHtml`, and Main's tiles (`583`).
- `src/ui/shared.js`: `openModal`, `closeModal`.
- `src/styles/shadows.css`: `.modal`, `.cat-results`, `details.group>summary::before`, `.spell > summary`, `.vpill`, `.cond.act`.

## 7. Out of scope

- GM mode's check lines (`gm.js:4073–4074`), and anything in `gm.js` (Q12).
- The wizard's spell picker (PT22, Q11). The sheet's own spell picker (`sheet.js:3614`) keeps its width unless QQ
  says so. Note in the PR whether it looks cramped, but don't change it.
- An Essence pool (QQ51, Alternative A), a "Last hit" line (PT18), a casting panel or TOL popover (PT30, QQ54).
- Saving a draft hit across a reload. `S` isn't saved, and a hit draft shouldn't be.

## 8. The shapes

- **Data:** `damageRules.shock.stat`, `damageRules.atZero.stat`, `damageRules.whileDying.resetStat` (QQ51 Default),
  each a stat id from `stats`. A missing or unknown id: the line is the string alone, as today. Nothing else reads
  them.
- **`openModal({ …, size })`:** `size` is `"wide"` or absent. Unknown values are ignored.
- **`S.hit`:** unchanged shape, plus nothing. `owner` is now read.
- No saved-file field, no `migrate()`, no engine change.

## 9. The UI

**PT26, where things land:**

| Press | The draft | Focus goes to |
|---|---|---|
| ✕, Esc, backdrop | Kept | The control that opened it (as today) |
| Take a hit again, from any door (Trackers, the Health popover, Main) | The kept draft, with QQ52's line | The first field, as today |
| Start over (QQ52) | Cleared in place, the dialog stays open | Damage |
| Cancel | Cleared (QQ53) | The opener |
| Apply | Cleared, the hit committed (as today) | The opener |
| Turn Reset from the Health popover; any Recovery panel | Cleared (as today) | As today |
| Another character opened | Dropped at the next open (`owner`) | — |

**The check line:** after the check's own words, a separator and "your BOD **5**" in the check's row. The stat's short
name is the one the data's check already uses, and the number is bold, as Q5's roll lines are.

**PT27:** the three catalogs open `size: "wide"`, `min(1200px, calc(100vw - 32px))`. Below ≈900px they are the card
list. Columns every listed row leaves blank are hidden. A weapon group that's all melee shows no RoF or Cap. column.

**PT28:** one "this opens" cue, the existing ▸/▾ in `--frame`, on: catalog rows (in the name cell, ▾ when open), spell
cards' summaries, and Main's tiles (a corner ›, since a tile opens a popover rather than unfolding). Catalog rows are
reachable by Tab, and Enter or Space toggles them. Their `aria-expanded` sits on the focusable thing. A readout pill
has no border or button shape (QQ54). Record the cue in `DESIGN.md`.

**Copy (drafts, for the voice pass):** "Still here from before." · "Start over" · "your BOD 5".

## 10. Worked examples, as named tests

Write each first and show it failing on `main`, or say why it passes.

1. `smoke-sheet-play-hits`: **"Q10 (PT26): closing Take a hit keeps what was typed"**. Damage 12, Type Energy, the
   Shock Check (if asked) Failed, then Esc. Reopen: the same values. Then ✕ and the backdrop do the same. 1b: between
   close and reopen, press Hurt 1: the preview's HP left reads one lower.
2. `smoke-sheet-play-hits`: **"Q10 (PT26): Cancel, Apply and Start over clear the hit"**. One each, then reopen empty.
3. `smoke-sheet-play-hits`: **"Q10 (PT26): a kept hit doesn't follow you to another character"**.
4. `smoke-sheet-play-hits`: **"Q10 (PT26): every damage check shows the stat it rolls"**. `lockedCharacter()` has
   BOD 5. A hit that asks Shock reads "your BOD 5". A hit to zero reads "your WILL N". Turn Reset while Dying reads it
   on the Dying line. Then the same with `damageRules.shock.stat` deleted from a copy of the data: the line is the
   string alone, and nothing throws.
5. `smoke-sheet-play-loadout`: **"Q10 (PT27): the catalogs open wide, and other dialogs don't"**. The class is on
   `#modal` for the weapons catalog, and gone when Take a hit opens next.
6. `smoke-sheet-play-loadout`: **"Q10 (PT27): a column every row leaves blank isn't drawn"**. The melee group: no RoF
   or Cap. header or cell, and the detail row's `colspan` matches. Clear the filter: they're back.
7. `smoke-sheet-play-loadout`: **"Q10 (PT28): a catalog row opens from the keyboard"**. Focus it, then Enter: the
   detail shows and `aria-expanded` is true. Space closes it. Buy still buys without toggling the row.
8. `smoke-sheet-strip`: **"Q10 (PT28): a pill that opens nothing isn't a button and doesn't look like one"**. TOL on an
   Arcanist: a `div`, without the class that draws the button's border.
9. `smoke-sheet-play-hits` or wherever Main's tiles are tested: **"Q10 (PT28): what opens shows the cue"**. Main's
   tiles, a catalog row and a spell card's summary each carry the cue's class (or computed `::before`/`::after`
   content, if jsdom gives it; otherwise the class).

## 11. Tests beyond the examples

- Rewrite `smoke-sheet-play-hits.test.mjs:336`'s name and last assertion: Esc **keeps** the form now (the expected
  break, §13).
- `voice.test.mjs` must pass the two new strings.
- **Mutation tests**, each against the fixed code, by saving the file and copying it back (never `git checkout`):
  - put `onClose: ()=>{ S.hit=null; }` back → example 1 fails;
  - drop the `owner` check → example 3 fails;
  - remove the class reset in `openModal` → example 5 fails;
  - render every column → example 6 fails.

## 12. Steps

1. `git submodule update --init private`; `npm ci`; `npm run test:fast` and `npm run test:sheet`, green.
2. Write examples 1–9 and show each failing on `main`.
3. PT26: the draft (`openHitModal`, Cancel, Start over), then the check line and its data key. `test:fast` +
   `test:sheet`.
4. PT27: `openModal`'s size, the catalog's columns and breakpoint. `test:fast` + `test:sheet` + `test:table` (GM mode
   opens modals) + `test:wizard` (so does the wizard).
5. PT28: the cue, focusable rows, readout pills, `DESIGN.md`. `test:fast` + `test:sheet`.
6. Mutation tests (§11).
7. The dev preview, with real clicks, at 1280px, 768px and 375px, on a locked character (the
   `preview-seed-locked-character` recipe, under a test id). Take a hit: type a hit, Esc, look at BOD on Character,
   reopen, Start over, Apply one. The weapons catalog at each width: the document's `scrollWidth` against
   `clientWidth`, and no element in the dialog past its right edge. Tab to a catalog row and open it. Main's tiles and
   the strip, in both themes.
8. `npm run phone-check`. Close-out (§14), then the full `npm run verify`.
9. **Before every push:** `git fetch` and `git merge --ff-only`, then the full `npm run verify` on what you're pushing.

## 13. Stop and ask

- If keeping the draft needs anything in the engine, or anything saved.
- If any `openModal` other than the three catalogs changes width or look.
- If the cue can't be the existing ▸/▾ without a new colour or a new icon.
- If a test outside §10–§11 breaks, other than those listed below.
- **Not a stop:**
  - the version literals the bump moves;
  - `smoke-sheet-play-hits.test.mjs:336` ("…Esc drops the form"): its name and last assertion encode the old
    behaviour, and this order rewrites them;
  - `phone-check`'s frame fixture moving for the catalog at 768px. Record it with `--record-fixture` and say so in the
    PR. A frame that moves anywhere else is a stop;
  - the words of §9's drafts, once the voice pass has picked them.

**Expected breaks:** one. The prototype on `564d793` (§0's draft change only) ran `npm run test:sheet`: 1593 tests,
1592 pass, and the one failure is `smoke-sheet-play-hits.test.mjs`'s "…Esc drops the form" (its last assertion, "a
cancelled hit's form came back"). It didn't prototype the check line, the width, the columns or the cue.

## 14. Close-out

- The `close-the-session` skill for *Fix*:
  - `PT26`, `PT27` and `PT28` closed in INDEX §2;
  - the plan's Q10 row marked built;
  - STATE's *Playtest usability* row (its "Next" list);
  - a row in `docs/log/shipped.md`. A `docs/log/2026.md` entry only if something was learned the hard way.
- **CHANGELOG** under `[Unreleased]`, then `npm run changelog` (drafts, for the voice pass):
  - "**Take a hit remembers what you typed.** Close it to check your sheet, and it's still there when you come back.
    Cancel or Start over clears it. Each damage check also shows your score in the stat it rolls."
  - "**The catalogs are wider,** and they hide columns that are blank for everything you're looking at. On a tablet
    they're a card list, so Buy is never off the edge."
  - "**What opens says so.** Catalog rows, spell cards and Main's tiles show a ▸, and a catalog row opens from the
    keyboard. TOL and SFR in the header no longer look like buttons."
- `npm run bump -- 0.91.1`, or the next patch.
- **PR title:** `Q10: the sheet keeps what you typed, and shows what opens (PT26, PT27, PT28)`. The template's
  sections, with **Where the order didn't fit**, every new string as it renders (for the voice pass), and the mutants.
- **Review checklist:**
  - The hit in the preview: close three ways, reopen, Start over, Cancel, Apply, switch characters.
  - Every `openModal` caller looks as it did except the catalogs (a pass through the sheet's, the wizard's and GM
    mode's dialogs).
  - The catalog at 1280px, 900px, 768px and 375px: nothing past the edge, Buy reachable, blank columns gone and back.
  - The cue on every opener named in §9, and on nothing that doesn't open.
  - `S.hit` is never written to the character before Apply (`trackers` unchanged while a draft is kept).
  - No decision was needed. If the build added one, it's Ken's.

## 15. Handing it over

The two prompts in `WORK-ORDERS.md`, with this order's path. This order's traps:
- **`#modal` is one element for every dialog.** A size class left on it widens the next dialog, which is likely
  Take a hit. Clear it in both `openModal` and `closeModal`.
- **`closeModal` runs `onClose` for every way out, Cancel included.** Cancel's clearing has to be its own.
- **A kept draft is read against the live character.** Don't cache the preview; `hitModalParts` already recomputes.
- **Blank columns follow the list,** not the kind: a search that leaves only guns brings RoF back.
- **Don't add a `tabindex` to a `<tr>` and stop there.** Put the expand control where focus and `aria-expanded`
  agree (a button in the name cell is the usual answer), and keep the row's click.
- **Fetch, then fast-forward, before every push.**
