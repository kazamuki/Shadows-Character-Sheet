# Work order S32: GM mode's loose ends

**Plan:** none. A one-session order, like `archive/faster-verify.md`. It keeps GM mode's letters (`S` for the session, `GQ`
for its questions, from **GQ103**), because GM mode's second plan closed into it (`archive/gm-mode-next.md`, 2026-12-03).
**The asks:** six wishes that wait on nobody.
- **W171**, with W165, which it answers: an unnamed character's seat reads "<player>'s character", with its TAG beneath.
- **W157:** RES reads gone for a scrapped piece in the seat line and on paper.
- **W173:** the browser's own Print on a table page.
- **W175:** a site profile's Exposure picks its crew with buttons.
- **W179:** Find says which seat carries a piece of gear.
- **W169:** "Slot in a pack" is software voice.

**Left out**, each waiting on something its own entry names: W166 (Deighton reads the copy), W167 (reopens 271), W168
(moves the sheet's dialogs too), W170 (Ken's ask), W172 (no board, GQ74).
**Status:** **drafted 2026-12-03** by Claude (Opus), in the session that closed GM mode's plan, at Ken's request ("Lets do
the GM Loose ends"). **Approved by Ken 2026-12-03**, in that session ("I agree with those 4 questions' defaults"): GQ103–GQ106 are each their default.
**Built 2026-12-03** (S32 build; app 0.84.0, Decisions 328–330). Archived with the PR, kept as history.
**Branch:** from `origin/main`; PR to `main`. Nothing ships switched off (GM mode is launched, Decision 260).
**Cadence:** the three-session loop in [`../WORK-ORDERS.md`](../WORK-ORDERS.md): a Sonnet builder titled `S32 build`, then a
fresh Opus reviewer titled `S32 review` once the PR is open. §15 is the hand-over.
**Runs beside:** nothing else in GM mode. It touches `engine.js` (the seat index, `tableSearch`), `gm.js`, `app.js`
(printing), `sheet.js` (`pArmorRows`), `print.css`, `shadows-data.js` (the GM guide's words), and tests.

**Pre-flight** at `a981df8` (`main`, after #423, Release 0.83.0). Probed through `loadEngine()` on Dead Air
(`samples/dead-air.shadows-table.json`, after `migrateTable`), and read in the code. **Re-run it if anything has merged
since:** the line numbers below are as of that commit.
- **The unnamed seat.** Dead Air has one: Priya Raman's **retired** seat `TAG-S7GW-10QH-HW76`, with no copy and no names.
  `seatView(t, tag).name` is `"TAG-S7GW-10QH-HW76"`. The name comes from `_seatIndex` (`engine.js:9044`):
  `head = own name || first typed name || s.tag` (`:9050`). **Matching never reads the TAG.** `sets` and `by` hold only
  the copy's name and the typed names (`:9051–9056`). So W165's worry, that crew-by-name matching reads the TAG, is wrong:
  only the *label* falls back to it. The readers of `head`, every one a label:
  - `seatView` (`:9223`), and through it `playerList`, the card and the seat page (`gm.js:4822`, `:4858`, `:4916`).
  - `crewView`'s groups (`:8117`, `:8119`, where Find over the crew also matches on `head`).
  - The award totals (`:8964`), `_seatClashes` (`:9210`), and `_rowSeat`'s clash and no-copy names (`:10695–10696`).
  - `tableSearch`'s seat hit, through `v.name` (`:8787`).

  Two readers test **`name === tag`** to mean "no name": `seatPicks` (`engine.js:9248`, an unnamed seat gets no crew
  button) and `namesSeatsFirst` (`gm.js:4781`, the datalist leaves it out). `importSeat` makes its own fallback,
  `shown = name || tag` (`:9120`), for its messages and Activity's "Seated …" (`gm.js:4975`). `engine.test.mjs:12258` finds
  Dead Air's nameless seat by `v.name === v.tag`.
- **The armor line.** `seatArmorText` (`gm.js:3938`) prints `RES +${w.res}` whatever the piece's state, then
  `· Scrap` or `· Compromised: RES is gone`. Both of its readers (the encounter row `:3943` and the Hit panel `:4084`) draw
  it. The sheet already strikes RES through on a downed piece (`resOffHtml`, `sheet.js:2620`, E4). Print's
  `pArmorRows` (`sheet.js:3296`) prints `"+"+p.res` in the RES column for a scrapped or Compromised piece. The pins:
  `smoke-table-seat-fight.test.mjs:135–143` (the endings `· Compromised: RES is gone` and `· Scrap`), and
  `smoke-sheet-play-loadout.test.mjs:949–969` (the sheet's `.res-off` text, which this order doesn't move).
- **Printing.** `printSheet(ch)` (`app.js:235`) fills `#printSheet` and calls `window.print()`. `printTablePage`
  (`gm.js:2818`) adds `body.table-print` and opens folds, marks empty fields and sizes textareas. It restores everything on
  `afterprint`, or on the next touch where `afterprint` never comes. **No `beforeprint` listener exists anywhere** in
  `src/`. `print.css:19` hides `#app` and shows `#printSheet`, so the browser's own Print (Ctrl/⌘+P, the menu) prints
  whatever `#printSheet` last held. That's nothing, or the last character printed, on a table page **and on the player's
  own sheet** too. Decision 304's *Rejected* named the table half (W173).
- **Exposure.** A row is `{ name, n }` (table schema, `SCHEMA.md` §3, `exposure`). The form draws a typed name on a
  datalist `exposure-names` (`gm.js:1919`, choices from `crewNameChoices`) and **Add someone** (`[data-eadd]`, `:1938`)
  adds a blank row. The crew picker (`crewPickHtml`/`bindCrewPick`, `gm.js:2614–2660`) toggles names in a *list*. An
  Exposure row is a *counter per person*, so the picker doesn't fit as it is (S28 said so, W175).
- **Find and gear.** `tableSearch` returns `{ kind, id, title, field, snip }`. A seat matches on its character's name,
  names, player and TAG (`engine.js:8786–8788`). Dead Air's Mara carries a Smart Deck I and a commlink, a Cheapshot and a
  Kevlar Vest. `tableSearch(t, "Kevlar")`, `"Cheapshot"` and `"commlink"` all return `[]` today.
- **"Slot in."** Every place the GM reads it:
  - The empty Threats tab's button (`gm.js:3657`) and the line above it (`shadows-data.js:5831`, `gmGuide` empty text
    `threats`).
  - A Help tip (`:5516`), the pack toast `{name} slotted in: {n} entries` (`:4200`), and a pack card's "slotted in <date>"
    (`gm.js:3564`).
  - Lines about an older pack (`gm.js:3519`) and a missing one (`:1942`, `:1946`).
  - Home's own import button already says **Import a file** (`wizard.js:939`), and a pack's note says "The file you
    imported".
  - `voice.test.mjs:296` keeps a list of U4's retired phrases.

The **assumption sweep** (§5) is the order's own. The builder re-greps every row before changing it.

---

## 1. Goal and Done when

**Goal.** Six small things a GM trips on, cleared in one PR: a seat that reads as a code, an armor line that promises a
RES it doesn't give, a Ctrl+P that prints the wrong thing, a typed name where the crew is a press away, gear Find can't
find, and a button in software voice.

**Done when:**
1. Priya's retired seat reads **Priya Raman's character** on its card, its page, Find, Activity and every other label, and
   its TAG shows beneath the label wherever a seat's card or page shows one. No typed name answers to that label (GQ103).
2. A scrapped or Compromised body piece's seat line strikes RES through as the sheet does, and print's RES column marks it
   gone. Nothing else in the line moves.
3. Ctrl/⌘+P on a session's, a cast member's or an encounter's page prints what its Print button does. On a seat's
   read-only sheet and on the player's own sheet it prints that character. On any other table page it prints the page as
   it reads (GQ104).
4. On an Exposure track the active seats without a row are buttons that add one row named for them. **Add someone** stays
   for anyone else (GQ105).
5. Find "kevlar" on Dead Air returns Mara's seat, with the field **Gear** and the piece's name as its snippet.
6. Every "slot in" a GM reads says what the act is (GQ106), and the voice test keeps the old words out.

## 2. Tier, versions, numbers

**Rule or shape.** W171 changes what a seat is called everywhere (255), W173 reverses a *Rejected* line in 304, and W179
widens Find (255's "Find finds a seat by its names"). W157, W175 and W169 are Fixes riding along.
- **App: minor bump** (a new capability: Find reads gear, and the browser's Print works on every page). `npm run bump`.
- **Game data, character schema, table schema, pack schema: none.** No stored field moves: the label is computed (constraint
  7), and an Exposure row is the shape it was. The builder proves the table file's shape unchanged by a round trip of Dead
  Air through `migrateTable` on `main` and on the branch, diffed.
- **Decisions N, N+1, N+2:** the lowest free numbers on `origin/main` when the entries are written (328, 329 and 330 at
  the pre-flight). The order writes N everywhere: the entries, the INDEX lines, code comments and test names.
- **CHANGELOG** lines in player voice under `[Unreleased]`, and `npm run changelog`.

## 3. The decisions, drafted

**N. A seat with no name is called "<player>'s character", its TAG beneath; the label answers to nothing.**
*2026-12-03 · Ken + Claude · Touches: seatView, _seatIndex, head, playerList, seatPicks, namesSeatsFirst, importSeat,
crewView, Find, Activity, the seat card, the seat page, W165, W171, Decision 254, Decision 255, Decision 262*
- **Decided:** A seat whose character has no name and whose GM has added none is labelled "<player>'s character" in the
  engine, so every reader shows the same words ("An unnamed character" when the player has no name either). The card and
  the page show its TAG beneath. The label is never a name: no typed name answers to it, and the seat still gets no crew
  button until it has a name.
- **Why:** A TAG reads as a code, and the player is how a GM knows whose it is. Putting it in the engine keeps every
  reader agreeing (W165's worry). The pre-flight found that matching never read the TAG, so only labels change.
- **Rejected:** "Unnamed" (two at one table read the same, and it says nothing about whose it is). Relabelling in the UI
  alone (Find, Activity and the award log would disagree). Letting the label answer to typed names (it changes the moment
  the character is named, and a line written to it would lose its seat).
- **Replaces:** Decision 255 in part (what a seat with no name is called).
- **Revisit if:** two unnamed seats for one player turn up at a real table and the TAG beneath isn't enough.

**N+1. The browser's own Print does what the page's Print does.**
*Touches: beforeprint, afterprint, printSheet, printTablePage, #printSheet, table-print, the seat's sheet, W173, Decision
304*
- **Decided:** Ctrl/⌘+P or the browser's menu prints what the page in front offers. On a session's, cast member's or
  encounter's page that's the page as it reads (304). On a seat's read-only sheet, or the player's own running sheet, it's
  that character's print. On any other table page it's the page as it reads. Where nothing applies (Home, the wizard)
  nothing changes.
- **Why:** A GM who presses Ctrl+P on a page gets an empty sheet or someone else's. The prep is already written and
  generic over `#main`.
- **Rejected:** Leaving the browser's Print alone (304's choice: it couldn't tell a character's print from a page's; a
  `beforeprint` that reads what's on screen can). Blocking Ctrl+P on a table page (it hides the problem).
- **Replaces:** Decision 304 in part (its *Rejected* "The browser's own Print reaching table pages").
- **Revisit if:** a browser fires `beforeprint` after capturing the page (the prep would miss), or a page needs a print of
  its own.

**N+2. Find finds a seat by what its character carries.**
*Touches: tableSearch, Find, the seat hit, gear, weapons, armor, W179, GQ29, GQ89, Decision 255, Decision 322*
- **Decided:** Find matches a seat with a copy on the names of its character's weapons, armor and gear, written-in ones
  included, and the hit names the field **Gear** and the piece. It reads a fresh copy (256), never stores anything.
- **Why:** Deighton's ask (GQ29): whether a character has a piece of gear. The Reference lists what gear is (322). Which
  character has it is a seat's, and Find is where a GM looks.
- **Rejected:** A "carries" line on every seat card (the card spread is full: 255's order of Health, Awareness and
  Conditions first). A gear filter on the Players tab (a new control for a rare question).
- **Replaces:** Decision 255 in part (Find finds a seat by its names; now also by its gear).
- **Revisit if:** gear names crowd Find's results at a large table.

The builder writes these in the ledger's shape (`CLAUDE.md`, *Decisions*), with **Rejected**, **Replaces** and **Built**
filled in. It marks 255 and 304 `→ **Superseded in part by Decision N**` (or N+1, N+2) with a clause each, and marks their
INDEX lines.

## 4. Questions for Ken

Each has a default. **Answered 2026-12-03 (Ken): all four on their defaults.**

| # | Question | Default |
|---|---|---|
| **GQ103** | Should a typed "Priya's character" answer to the unnamed seat? W171 says matching should "agree" with the label | **No.** Matching never read the TAG, so the label agrees everywhere it shows. A label that answers would go stale the moment the character is named |
| **GQ104** | Should the browser's Print on the **player's own sheet** print that character too? It prints an empty or stale `#printSheet` today, the same defect as W173's | **Yes**, in this order: it's the same listener |
| **GQ105** | What does an Exposure track's crew look like? (a) A button per active seat with no row yet, which adds a row named for it, with Add someone kept for anyone else. (b) The crew picker as it is | **(a)**, because a row is a counter per person, not a list. A seat's row is named with the seat's name, so it answers to the seat as a typed one does |
| **GQ106** | How far does "slot in" go? (a) Every place the GM reads it says **import** / **imported**, the word Home already uses. (b) The empty Threats tab only (its button and the line above it) | **(a)**: one act, one word. The builder pastes every string for the voice pass before merge |

## 5. The assumption sweep

For each thing the order changes: what's true today, where it is, and what's true after. The builder re-greps each one by
its field or function, not from this table.

| What changes | Today (`a981df8`) | After |
|---|---|---|
| `_seatIndex` `head` | own name, else first typed name, else the TAG (`engine.js:9050`) | …else "<player>'s character" or "An unnamed character". `sets`/`by` unchanged |
| A "has a name" test | `v.name === v.tag` in `seatPicks` (`:9248`), `namesSeatsFirst` (`gm.js:4781`), `engine.test.mjs:12258` | A field on `seatView`, `named: true/false`, read by all three; no reader compares a name to a TAG |
| `importSeat`'s `shown` | `name \|\| tag` (`:9120`): its messages and Activity's "Seated TAG-…" | The same label as `head`, from the player the file is seated on |
| `crewView`, award totals, clashes, `_rowSeat` | read `head` (`:8119`, `:8964`, `:9210`, `:10695`) | Show the label. Grep every `head.get(` for a reader that should be a name instead (none at pre-flight) |
| The seat card and page | `v.name` in the button and `h1` (`gm.js:4822`, `:4858`, `:4916`); TAG shown where 255 puts it | The label; TAG beneath on an unnamed seat if not already shown there. Check the h1's `data-seath` focus target still lands |
| `seatArmorText` | `RES +N` plain, then the state (`gm.js:3938`) | RES in the sheet's strike (`.res-off`) when down; the endings `· Scrap` and `· Compromised: RES is gone` unchanged |
| `pArmorRows` RES | `"+"+p.res` always (`sheet.js:3296`) | Struck on paper when down (a class `print.css` strikes), number kept, as on screen |
| Printing | No `beforeprint`. `#printSheet` holds the last print | One `beforeprint` listener (in `app.js`, beside `printSheet`). It does nothing while a print is already prepared, so the buttons' own paths don't run twice. Otherwise it prepares what §3 N+1 says |
| `printTablePage` | prep + `window.print()` in one function | Its prep and restore split out so `beforeprint` reuses them; the button still prints |
| Exposure add | blank row + datalist (`gm.js:1919`, `:1938`) | Seat buttons for the active seats with no row, then Add someone |
| `tableSearch` seat fields | Character, Answers to, Player, TAG (`:8787`) | + one `Gear` field per weapon, armor piece and gear row on the seat's migrated copy (`seatCharacter`), names as the sheet shows them |
| "slot in" strings | the eight places in the pre-flight | per GQ106. `gmGuide` words through the data, never hard-coded in `gm.js` |
| `voice.test.mjs:296` | U4's retired phrases | + the "slot in" phrases this order retires |

**Readers that aren't about display.** `seatPicks` decides who gets a crew button. A wrong `named` flag either gives an
unnamed seat a button (a crew line written to a label) or takes one from a named seat. `_rowSeat` decides which PC row in
a fight is a seated character (257): it reads `sets`, which doesn't change, so a fight's seat stays the same. Assert that.

## 6. Read first

`CLAUDE.md`. Decisions **254, 255, 256, 257, 262, 304, 310, 322** in `SCHEMA.md` §4. `VOICE-APP.md` (tool voice for the
print and Find words; the GM guide's voice for its tip). W165, W171, W157, W173, W175, W179 and W169 in `WISHLIST.md`.
`archive/gm-mode-next.md` §6 (S23's verdicts) for where these came from.

## 7. Out of scope

W166, W167, W168, W170 and W172 (above). Renaming a seat from its page (the GM can already add names, 255). Gear on the
seat *card*. Printing Home or the wizard. The CHANGELOG's past entries that say "slot in" (history).

## 8. The shapes

- `seatView(t, tag)` gains `named` (boolean). `name` stays a string and is now never the TAG. Nothing stored.
- `tableSearch` seat hits may carry `field: "Gear"`. No new kind, so `FIND_KINDS` doesn't change.
- No new data keys, except the GM guide's changed strings, which keep their keys.

## 9. What a GM sees, and where things land

| Press | What happens | Focus after |
|---|---|---|
| Ctrl/⌘+P on a session, cast member or encounter page | The page prints as its Print button does; everything restored after | Where it was |
| Ctrl/⌘+P on a seat's read-only sheet, or the player's sheet | That character's print | Where it was |
| Ctrl/⌘+P on a table list tab (Cast, Players…) | That page as it reads | Where it was |
| A seat button on an Exposure track | A row named for the seat at the list's foot, count 0; the button leaves the row of buttons | That row's **+** |
| Add someone | A blank row, as today | Its name field, as today |
| A Find hit on Gear | Opens the seat (as a seat hit does today) | The seat's heading |

**Phone width:** the Exposure buttons wrap as the crew's do. `npm run phone-check` must still pass.

## 10. Worked examples, as named tests

Each is written first and shown failing on `main`.
1. `N: an unnamed seat reads as its player's character`: Dead Air, `seatView(t, "TAG-S7GW-10QH-HW76")`.
   - Before: `.name === "TAG-S7GW-10QH-HW76"`.
   - After: `"Priya Raman's character"` and `named === false`.
   - `seatFor(t, "Priya Raman's character") === null`.
   - A player with no name gives `"An unnamed character"`.
2. `N: the label agrees everywhere`: that seat's card button, page `h1`, Find hit title (search "priya") and, once it's
   set active, its absence from `seatPicks` all use the label. Name its copy's character, and every one of them changes
   to the name.
3. `N: importing an unnamed file seats it under the label`: Activity reads "Seated <player>'s character".
4. `N+1: Ctrl+P on a session page prints the page`: dispatch `beforeprint` in jsdom on a session page.
   - `body.table-print` is on, and the folds are open.
   - After `afterprint`, everything is back.
   - The Print button still works, and doesn't prepare twice.
5. `N+1: Ctrl+P on a seat's sheet and on the player's sheet fills #printSheet` with that character's print.
6. `W157: a scrapped vest's seat line strikes RES`: extend `smoke-table-seat-fight`'s 257 test.
   - `.res-off` is in `.enc-seat-armor`, and the ending is still `· Scrap`.
   - The same for Compromised.
   - Print's armor row for that character carries the strike class.
7. `W175: a seat button adds an Exposure row named for it`: a place with an Exposure track on Dead Air.
   - Three active seats give three buttons.
   - Pressing Mara's adds `{ name: "Mara Okonkwo", n: 0 }`, and her button goes.
   - Focus is on the row's +.
8. `N+2: Find finds a seat by its gear`. `tableSearch(t, "kevlar")` gives one hit:
   - kind `seat`, Mara's TAG, field `Gear`.
   - A written-in weapon's name is found too.
   - A seat with no copy has no Gear fields.
9. `W169: no "slot in" a GM reads`. The voice test's list grows by the retired phrases, and the empty Threats tab's button
   says the GQ106 words.

## 11. Tests beyond the examples

- `hostile.test.mjs`: a seat's copy with gear names that are huge, markup, or not strings. Find stays total and renders as
  text.
- `engine.test.mjs:12258` and every `name === tag` reader move to `named`. A guard: no `src/` line compares a seat's name to
  its tag.
- `_rowSeat` over Dead Air's fights gives the same seats before and after (a diff, not a pin).
- **Mutation-test each new guard:** put back the TAG fallback, drop the `beforeprint` listener, drop the Gear fields, put
  back `RES +N` plain. Each must fail a test.

## 12. Steps

1. `git submodule update --init private`, then `npm run test:fast` on the fresh branch.
2. Write §10's tests; show each failing on `main`.
3. N in the engine, then its readers (§5), `test:table`.
4. W157 (seat line, print), then `test:table` and `test:sheet`.
5. N+1 (printing), then `test:table` and `test:sheet`.
6. W175, then N+2, then W169; `test:table` after each.
7. In the dev preview (`shadows-dev-preview`), open Dead Air (`CLAUDE.md`, *samples/*), and run each §9 path.
   Ctrl+P can't be driven there, so dispatch `beforeprint` from the console and screenshot the page.
8. The decisions, INDEX lines and supersession marks. The CHANGELOG lines, `npm run changelog`, `npm run bump`. Move
   W157, W165, W169, W171, W173, W175 and W179 whole to `log/wishes-granted.md`. Archive this order to
   `plans/archive/gm-loose-ends.md`. Add a `log/shipped.md` row and a `log/2026.md` entry, and rewrite STATE §3 and §5's GM
   lines.
9. `npm run verify`, then open the PR.

## 13. Stop and ask

**Not a stop:** the version literals the bump moves; `smoke-table-seat-fight`'s 257 test, which §10.6 extends; and
`engine.test.mjs:12258`, which §11 moves to `named`.

**Stop and ask the conductor:**
- Any other test that pins a seat's name as its TAG.
- A reader of `head` that needs a *name*, not a label.
- `beforeprint` firing after the page is captured in Chromium (then N+1 needs another shape).
- An Exposure row's name that no longer answers to its seat after a rename.

## 14. Close-out

**PR title:** `S32: GM mode's loose ends (W171, W157, W173, W175, W179, W169; Decisions N–N+2)`.

**PR body:** the template's sections, plus:
- **Before and after** for each of §1's six.
- **Mutation tests**: each mutant and the tests it failed.
- **The dev preview**: each §9 path and what it showed.
- **New strings**, as they render, for the voice pass.
- **Where the order didn't fit.**

**Review checklist:**
- The reviewer re-does §5's sweep itself, by grepping `head.get(`, `.name`, `seatView` and `seatPicks`.
- It runs §9 in a browser, Ctrl+P included, and prints a session page from the menu as well as the button.
- It checks a renamed unnamed seat end to end.
- It re-runs the mutation tests.

## 15. Handing it over

The traps:
1. The label is **not a name**. If you find yourself adding it to `sets`, stop: that's GQ103.
2. `beforeprint` and the Print button must not prepare twice: the button's path prints from a prepared page.
3. `printTablePage` restores on `afterprint` *or* the next touch (a phone's `print()` returns early). Keep both.
4. Gear names come from the seat's migrated copy (`seatCharacter`), never the stored object (256).
5. GM guide words live in `shadows-data.js`'s `gmGuide`. Never type them into `gm.js`.
