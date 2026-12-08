# Work order Q5 — What do I roll

**Plan:** [playtest-usability](../playtest-usability.md), session Q5. Finding **PT8** of
[the 2026-12-03 audit](../../../audits/2026-12-03_playtest-usability-audit.md): on a phone Stealth is four screens down
Skills, its "1d10 + 12" is about its label's size, a spell card shows "TN 7 · TH 1" and never the dice, and a check
below zero reads "1d10 + -1".

**Status:** drafted 2026-12-05 by Claude (Opus), the conductor, with no reviewer to ask (Q4's had closed). **Approved by Ken
2026-12-06**, in the conductor's session ("Approve, all Default"): QQ29–QQ31 (§4) all **Default**, and the
correction below accepted.
**Branch:** the builder's own, cut from `main` once this order has merged.
**Runs beside:** nothing. Ken works the plan in order (QQ3). **Q6 follows on the sheet** and adds a sticky vitals strip
below 1280px; this order's sticky bar sits under the header at `--hdr-off`, and Q6 stacks its strip with it.
**Impeccable:** `typeset` and `clarify` (the plan's row), for the check's size and the spell card's line.
**Tier:** Fix (QQ1: a Fix session still gets an order, a builder and a reviewer). No decision, no flag, no schema.

**A correction to the plan, for Ken.** The plan has the spell card read "Roll 1d10 + N · TN 7 · need 1", N being the
Discipline's check. **The book doesn't roll a spell that way.** `0480_Magic.md`, *Step 2 — Assemble the Die Pool*:
a live cast rolls **d10s equal to Evocation rank**; each die at or over the TN is a Hit, a 1 is a Dud, and net Hits
are measured against the TH. The engine already counts that pool (`castingPool`, `spellcraftRules.rollNote`). So the
card reads **"Roll 3d10 · TN 7 · need 1"**, the dice being the pool. That's the plan's shape with the book's dice;
this order builds it and edits the plan's Q5 section to say so. Nothing in the ledger or the data changes.

**Carried over from Q4** (PR #438):
- *The order's misses.*
  - §13 said "a colour isn't a box", so the frame fixture shouldn't move. It moved: renaming Sanity's buttons widened
    them, and six Trackers frames differed. **Any change to a word's width or a font's size moves the fixture.** This
    order changes both on purpose, so §13 names which frames move and the builder re-records.
  - The downed character (Decision 220) wasn't thought through, and the review found "−0 HP · DOWN" in the saved log.
    **Every example here is also probed at its edge**: a check below zero, a pool with no dice left, a Discipline at 0.
  - Example 4 asserted a label that `commit` never records (a hit that changes nothing adds no action). §10's examples
    here were each run on `0debcca` through the engine, with the characters they name.
- *The build's lessons.*
  - The toast's width was a real-browser layout effect no jsdom test saw. Font sizes here are the same kind of thing:
    the review checklist measures them in the dev preview, by `getComputedStyle`, at 375px and 1280px.
  - The toast fix first reached every wrapping toast; the review narrowed it with `:has`. **A CSS rule for one surface
    is scoped to that surface** (§9).
  - Fetch and fast-forward before every push; never `git pull --rebase`; never check out a branch another worktree
    holds. `smoke-readout`'s I4 pack test flakes under load: re-run that file alone and say so.
- *Ken's answer during Q4* ("Say the past zero"): the sheet's own words beat new ones. §9's drafts reuse the book's
  TN and the plan's "need".

**Pre-flight:**
- **The commit is `0debcca`.** It is `main` after #438: app **0.87.2** under `[Unreleased]`, last decision 334, last
  question QQ28.
- **The tier stays Fix.** Every change is how a number the engine already computes is written: its size, its sign,
  and a pool the engine already counts, put on the card. One reader grows a field (§8: a book line's `roll`), from
  ranks and held dice the engine already reads; it decides nothing the book or Decision 224 doesn't. The filter is view
  state, never stored. The app bump is **minor**: a filter is a new control (`CLAUDE.md`, *Versions*; Q1 and Q2 took
  minors for theirs).
- **Probes on `0debcca`** (smokekit's `lockedCharacter()`: an Arcanist, every stat 5, Evocation 1, Enchantment 0):
  - **The Skills tab** draws 36 skills in three categories (Combat 11, Utility 9, General 16), every row, trained or
    not (Decisions 156, 284). Stealth is General's 13th: the 33rd row of 36, one column on a phone. Nothing on the tab
    filters or jumps.
  - **The check** is `checkText(l, " ")` (`sheet.js:453`): `1d10 + ${l.checkBonus}` and each kicker, in
    `td.num[data-k="Check"]`, mono at `table.ref`'s .82rem (`shadows.css:306–310`), cyan. On a phone the row is a flex
    line with the name across the top at .9rem (`shadows.css:1145–1156`): the number is smaller than the name.
    Stealth reads "1d10 + 5". Main's Combat table draws the same `skillRowPair`, so it's a twin.
  - **A check below zero.** Every stat 1, BOD 6, and Agonized, Burning, Disoriented and Shocked ticked: Pain 1, and
    Archery's `checkBonus` is **−3**. It renders "1d10 + -3". (Stats alone don't get there: a check is the stat's value
    plus rank, never its modifier.)
  - **Where a check is written with a bare `+`:** `checkText` (the Skills tab, Main's Combat table, and print's two
    skill renderers, `sheet.js:3209` and `:3379`, with `sep` ""); `maneuverLineHtml`'s `1d10 + ${m.check}`
    (`sheet.js:438`); print's attack cells, `"1d10+"+attack` (`sheet.js:3318`, `:3334`, `:3342`, `:3345`); the IP
    raise list's `check +${line.checkBonus}` (`sheet.js:3662`); the wizard's Skills step `+${line.checkBonus}`
    (`wizard.js:630`). Main's and Loadout's attacks already write the sign (`attackText`, `sheet.js:2219`). GM mode's
    NPC rows are Q7's.
  - **A spell card** (`grimoireHtml`, `sheet.js:2841`) is a `details.spell`; its summary's `.num` reads `tnth(l)`,
    "TN 7 · TH 1", plus " · no roll" at TH 0, and a "Beyond your pool" chip when the TH passes the pool. The pool is
    said once, above the cards, only while a spell is held ("Casting pool 2 · Evocation 3 · holding 1: roll 2",
    `sheet.js:2845`).
  - **What a card would say.** With Dart (Cantrip), Firebolt (Standard) and Lightning Trap (Standard, Enchantment
    only) added: `Engine.grimoire(ch)` gives `pool.rolls` 1; Dart TN 7 TH 1, live; Firebolt TN 8 TH 2, live, **beyond
    the pool**; Lightning Trap TN 8 **TH 4** (the Enchantment table's), not live, and `Engine.addSpell` takes it with
    **Enchantment at 0**. Spell Attack is 7.
  - **An inscribed-only spell has no pool today.** `castingPool` counts the live form only (Decision 136: only a live
    cast is Beyond your pool). The book's pool for one is Evocation + Enchantment (or Alchemy) ranks (`0480`, Step 2
    and *Inscribing*), and held dice are set aside from it as from any Spellcraft check (Step 2; Decision 224's "every
    Essence roll"). 17 of 125 spells are inscribed-only.
  - **The wizard already has this filter.** Its Skills step draws `jumpBarHtml(…, { sticky:true, filter })` and
    `applyPickFilter` hides rows in place (`wizard.js:639`, `:1277–1285`), matching a skill's name. Help's *Every
    word* (K2, Decision 291) filters titles first, then text when no title matches (`bindHelpList`, `shared.js:1934`).
    `phone-check` already holds any sheet tab's sticky jump bar to `BAR_MAX_SHARE` of the screen
    (`tools/phone-check.mjs:1335`).
  - **A prototype** of the sign fix, the check's markup and the card's line: one expected break, §13.
- **The ledger, searched** by name for the Skills tab, `renderShSkills`, `skillRowPair`, `checkText`, `.skill-table`,
  the check cell, `maneuverLineHtml`, `grimoireHtml`, `tnth`, `castingPool`, Beyond your pool, Spell Attack, the jump
  bar and the filter:
  - **156** and **284** (every skill listed; untrained dimmed; Main folds the plain untrained): unchanged. The filter
    hides a row only while the player has typed something that doesn't match it.
  - **285** (Pain's and a Condition's penalty said once above the table): unchanged; the filter sits above that line.
  - **233** (a kicker beside the number, never in it; Take X as its total): the kicker keeps its place after the number.
  - **232** (Expert mode's Skills bar; the filter finds names): the wizard's, unchanged; QQ29 asks whether the sheet's
    matches more.
  - **114** (jump bars) and **291** (Every word's filter, title first): reused, not changed.
  - **108**, **111**, **136**, **224** (the Grimoire, Beyond your pool, forms, held dice): the card reads the pool they
    define. 136's "only a live cast is Beyond your pool" stays: an inscribed card shows its dice and no chip.
  - **109** (Spell Attack = Evocation + REF + WILL): read, not changed (QQ31).
  - **286** (your own spells read like the book's): untouched. Their TN and TH are typed text (§7).
  - **Replaces:** nothing.

---

## 1. Goal and Done when

A player finds what to roll for a skill in two moves, reads the total before anything else on its row, and a caster
reads a spell's whole roll off its card.

**Done when:**
- The Skills tab has a filter that stays in view as the page scrolls. On a phone (375px), tapping it and typing "stea"
  leaves Stealth's row in view with its check: two moves from the Skills tab.
- Each skill row's total is the largest text on that row, on the Skills tab and Main's Combat table, at 375px and
  1280px.
- A check below zero reads "1d10 − 3" everywhere a check is written (§5's list), never "1d10 + -3".
- Each book spell's card reads "Roll Nd10 · TN 7 · need 1", N being the dice that cast rolls, with held dice set aside.
  Beyond your pool, no dice left and no roll each read as §9 says.

## 2. Tier, versions, numbers

- **Tier:** Fix.
- **App:** a **minor** bump, the next after `main`'s: 0.87.2 → **0.88.0** today (a new control). **No** character,
  table or pack schema move. **Game data:** no bump (Decision 68): no data edit, unless Ken takes QQ31's alternative.
- **Decisions:** none. **Flags:** none.
- **CHANGELOG:** under `[Unreleased]`. The release waits for the plan (QQ2).

## 3. Decisions

None. If the build finds it must change what the engine computes for a check, how a pool is counted, or anything a
character stores, that's a stop (§13).

## 4. Questions for Ken

The plan's QQ1–QQ12 are answered (QQ8: the filter is the Skills tab's only). These are new. Each has a default; a blank
is **Default**.

**Answered by Ken, 2026-12-06: all Default.**

- **QQ29: What the Skills filter matches.** **Default:** a skill's name; when no name matches, what the skill covers
  (its *Covers* list), as Every word matches titles first and then text. "lock" finds the skill that covers locks.
  **Alternative:** names only, as the wizard's Skills filter does.
- **QQ30: A spell you can only inscribe** (17 of 125: traps, wards, permanent workings). **Default:** its card says its
  pool the same way, Evocation + Enchantment (or Alchemy) dice less held dice, and the form's TH; with that Discipline
  at 0 it says "Needs Enchantment" where the dice would be. **Alternative:** it keeps "TN 8 · TH 4" and no dice, since
  inscribing is downtime work, not a roll at the table.
- **QQ31: Spell Attack.** An aimed offensive spell needs a Spell Attack after it Manifests (`0480`, Step 6), and the
  Grimoire says "Spell Attack 7" once, above the cards. **Default:** that line reads as a check, "Spell Attack 1d10 +
  7", and no card repeats it. **Alternative:** each aimed spell's card adds "then 1d10 + 7 to hit". The data has no
  field that says a spell is aimed (only `defending` text), so that needs one on about 25 spells: a game-data bump,
  and the order becomes *Content*.

## 5. The assumption sweep

| What changes | True today, where | True after | Readers that care |
|---|---|---|---|
| The Skills tab's top | `sheetHeader`, the Pain line, `conditionTotalsNote`, `checkNotesHtml`, then the columns (`renderShSkills`, `sheet.js:642`) | a sticky bar first, under the header: the filter and its count | `phone-check`'s `BAR_MAX_SHARE` (any sheet tab's `.jumpbar.sticky`, `phone-check.mjs:1335`); `jumpTo` reads `.jumpbar.sticky` for its offset (`shared.js:1362`): the tab has no chips, so nothing jumps; Q6's strip will stack with it |
| Which skill rows show | all 36, always | the rows the filter matches; a category with none shown hides its heading; none at all shows a line | the `?` description row (`skillDescRow`) follows its row; `S.openSkills` keeps what's open; the two-column split (Decision 156) is computed before filtering, so the columns don't reflow as you type |
| The check's markup | `checkText(l, " ")`, one text run in `td.num[data-k="Check"]` | the dice, then the number in its own element, then each kicker; **`textContent` unchanged** for a check at or over zero ("1d10 + 5", "1d10 + 5 + 1d4") | every test that reads `[data-k="Check"]`'s `textContent` (`smoke-sheet-skills-effects.test.mjs`, 14 reads; `smoke-wizard-steps.test.mjs:117`): they still match. Print calls it with `sep` "" and keeps plain text |
| The check's size | `table.ref td.num`, .82rem mono (`shadows.css:310`); phone name .9rem (`:1149`) | the number in `--numeric`, larger than the row's name at every width; the dice small | the Skills tab and Main's Combat table (**twins**); the GM's seat copy (same functions); `phone-check`'s frame fixture (moves, §13) |
| A check's sign | a bare `+` (§ Pre-flight's list) | `modText`'s sign everywhere a check is written: "1d10 − 3", "check −3", "−3" | `checkText` (4 callers), `maneuverLineHtml`, print's four attack cells, the IP raise list, the wizard's `.mod`; `attackText` already right |
| A book spell's roll | `.num` = `tnth(l)`, "TN 8 · TH 2" (`sheet.js:2757`, `:2856`) | `.num` = the roll line (§9), from `l.roll` | the "Beyond your pool" chip (unchanged); the picker's results (`spellResultsHtml`) keep TN and TH (§7); `smoke-sheet-skills-grid.test.mjs:72` (`/TH 4/`, an expected break) |
| `Engine.grimoire(ch).lines[i]` | no pool per line | `roll: { dice, tn, th, parts:[{ discipline, rank }], held, live, needs }` (§8) | the card only. `castingPool` and `beyondPool` unchanged |
| The Spell Attack line | "Spell Attack **7**" (`sheet.js:2846`) | QQ31's default: "Spell Attack **1d10 + 7**", the number typeset as a check | `smoke-sheet-skills-grid.test.mjs:123` (`/Spell Attack \d+/`: still matches, on the "1" of "1d10"; example 10 pins the words) |

## 6. Read first

- `CLAUDE.md`: *Hard constraints* 5 and 7, *Change tiers* (Fix), *Player-facing copy*, *Watch for mechanical drift*.
- Decisions **156**, **284**, **285** (the Skills tab and Main's table), **233** (kickers and Take X), **291** and
  **114** (the filters and jump bars this reuses), **108**, **111**, **136**, **224** (the Grimoire, the pool, forms,
  held dice), **109** (Spell Attack), **164** (a redraw keeps the keyboard's place).
- `private/crb/0480_Magic.md`: *Step 2 — Assemble the Die Pool*, *Step 3*, *Step 6*, and the Enchantment and Alchemy
  sections' pools.
- `sheet.js`: `renderShSkills`, `skillRowPair`, `checkText`, `maneuverLineHtml`, `grimoireHtml`, `tnth`, the print
  renderers that call `checkText` and write `"1d10+"`. `shared.js`: `jumpBarHtml`, `applyPickFilter`, `bindHelpList`,
  `modText`. `wizard.js:630`, `:639`, `:1277`.
- `engine.js`: `grimoire`, `castingPool`, `heldSpells`, `spellForm`, `disciplineRanks`.
- `DESIGN.md`: *Typography* (`--numeric`), the Read Rule.

## 7. Out of scope

- A filter on Main (QQ8), a keyboard key for the filter, or jump chips on the Skills tab.
- Reordering, hiding or folding skills beyond the typed filter (Decisions 156, 284).
- Your own spells' cards: their TN and TH are what the player typed (Decision 286).
- The spell pickers (the sheet's and the wizard's): a picker shows TN and TH to choose by.
- GM mode's NPC rolls (Q7), the sticky vitals (Q6), a caster's Main (PT17, held).
- The print sheet's look, beyond the minus sign its text gains.
- F43 (whether a capped Arcanist with no dice can cast): the card says "No dice left", as the pool line does today.

## 8. The shapes

- **One engine reader grows a field.** Each book line of `Engine.grimoire(ch)` gains
  `roll: { dice, tn, th, parts, held, live, needs }`:
  - `parts`: the form's Disciplines with their ranks: `[{ discipline:"Evocation", rank:3 }]` for a live cast,
    Evocation then Enchantment (or Alchemy) for an inscribed form (`0480`, Step 2).
  - `held`: the dice set aside for held spells (`heldSpells(ch).dice`), the same for every form.
  - `dice`: the sum of `parts` less `held`, never below 0. For a live line it equals `pool.rolls`.
  - `tn`, `th`: the line's own (`th` already Mastery's and the form's).
  - `live`: `form.live`. `needs`: the name of a Discipline in `parts` at rank 0 other than Evocation (QQ30's default),
    else `null`.
  - A line with no form or no ranks gets `roll: null`, never a throw (*The engine is total*).
- `castingPool`, `beyondPool` and `heldSpells` are unchanged. With QQ30's alternative, `roll` is built for live lines
  only.
- **The UI's check words** come from one place: `checkText` takes the sign from `modText`, and a second helper (or
  `checkText`'s markup form) wraps the number for the screen. Print keeps `sep` "" and plain text. Never two builders
  for the same check.
- No saved-file change. No `migrate()` step. The filter's text is view state (`S.skillQ` or the like), never stored.

## 9. The UI

**The Skills filter.** A sticky bar under the header, first on the tab: a search field and a count, as the wizard's
Skills step has (`jumpBarHtml` with `sticky` and `filter`, no chips). Drafted, for a voice pass: placeholder "Find a
skill"; the count "3 of 36" while it filters; with nothing matching, a line below the bar, "No skill matches
“lockpick”." Typing hides rows in place and never redraws the tab, so the field keeps its focus and the keyboard
stays up. QQ29's default matches names first, then *Covers* when no name matches. Each hidden row takes its
description row with it; a category with no row shown hides its heading. Escape with text in the field clears it and
stays; with the field empty it does what Escape does on the sheet today.

| What the player does | Where it lands | Focus |
|---|---|---|
| Types in the filter | matching rows show, the rest hide, the count updates | stays in the field |
| A redraw while it filters (a vital changes, a hit lands) | the tab redraws with the same text applied | stays in the field if it was there (Decision 164) |
| Opens a row's `?` while filtered | the description opens under it | on the `?` (today) |
| Leaves the tab and comes back | the text is still there and applied; the count says so | the tab's (today) |
| Opens another character | the filter is empty | — |
| Escape with text | the field empties, every row shows | stays in the field |

**The check.** "1d10 +" small and quiet, then the total large in `--numeric`, then any kicker at the dice's size: the
total is the largest text on the row at 375px and at 1280px, on the Skills tab and Main's Combat table. One CSS rule,
scoped to `.skill-table`'s check cell. Take X lines and the breakdown are as they are. Colour stays the cell's cyan
(the Read Rule: words take the `-text` tokens; check the contrast in both themes).

**The sign.** Wherever §5 lists, a check below zero reads with the minus sign `modText` already writes: "1d10 − 3".

**The spell card.** The summary's number reads the roll, from `l.roll`. Drafted, for a voice pass:

> Roll 1d10 · TN 7 · need 1

- With a TH past the dice, the line is the same and the "Beyond your pool" chip stays beside it.
- At TH 0 (a Mastered Cantrip): "No roll".
- With no dice left (every die held): "No dice left · TN 7 · need 1".
- An inscribed form (QQ30's default): "Roll 4d10 · TN 8 · need 4"; with Enchantment at 0, "Needs Enchantment · TN 8 ·
  need 4". The `.sub` already names the form and its time.
- The card's title attribute names what makes up the dice: "Evocation 3 − 1 held" (drafted).
- The line is one unbroken run on a phone, as an attack's dice are (`.atk`'s `nowrap`).

**Spell Attack** (QQ31's default): the line above the cards reads "Spell Attack **1d10 + 7**", the number typeset as a
check's, its breakdown as it is.

## 10. Worked examples, as named tests

Each fails on `main` unless it says otherwise. The character is `smokekit`'s `lockedCharacter()` unless stated. Each
was probed on `0debcca` through the engine.

In `tests/smoke-sheet-skills-effects.test.mjs`, beside the Skills tab's tests:
1. **"Q5: the Skills filter finds Stealth and keeps its focus"**: type "stea" into the Skills tab's filter. One
   `.skill-line` shows, Stealth's, with `[data-k="Check"]` reading "1d10 + 5"; the count reads "1 of 36"; the field
   still has focus; the tab wasn't redrawn (an element captured before typing is still in the document).
2. **"Q5: the filter matches what a skill covers when no name does"** (QQ29's default): pick a word from one skill's
   `covers` that no skill's name holds, read from the data in the test (never typed into it here). Exactly the skills
   whose Covers hold it show. Type a name fragment that also appears in some Covers: only the name matches show.
3. **"Q5: the filter survives a redraw and clears on Escape"**: filter "stea", then change a vital so the tab redraws:
   the text and the one row remain. Press Escape in the field: every row shows, the field is empty and focused.
4. **"Q5: no match says so, and a category with nothing shown hides its heading"**: filter "zzzz": no `.skill-line`
   shows, the line says no skill matches. Filter "stea": the Combat and Utility headings are hidden, General's shows.
5. **"Q5: a check below zero reads with a minus sign"**: every stat 1, BOD 6, and Agonized, Burning, Disoriented and
   Shocked: Archery's `checkBonus` is −3 (asserted from the engine first). Its Skills tab check reads "1d10 − 3", Main's
   Combat table the same, and no `#main` text matches `/\+ -\d/`. Print's skill cell reads "1d10−3".
6. **"Q5: the total is its own element, and the text reads as it did"**: on the Skills tab and Main's table, each
   check cell holds the total (`Math.abs(checkBonus)`) in its own element, and the cell's `textContent` is today's for
   a check at or over zero. (The text half passes on `main`.)

In `tests/smoke-sheet-skills-grid.test.mjs`, beside the Grimoire tests:
7. **"Q5: a spell card says its roll"**: Dart, Firebolt and Lightning Trap added. Dart's `.num` reads "Roll 1d10 · TN 7
   · need 1"; Firebolt's "Roll 1d10 · TN 8 · need 2" with "Beyond your pool" beside it; Lightning Trap's (QQ30's
   default) "Needs Enchantment · TN 8 · need 4". Raise Enchantment to 1: Lightning Trap reads "Roll 2d10 · TN 8 ·
   need 4".
8. **"Q5: held dice come off every card's roll"**: `holdingArcanist(3)` (the file's helper: Evocation 3 and three
   Concentration spells) with Dart added, and `trackers.heldSpells` holding one: Dart reads "Roll 2d10 · TN 7 · need 1".
   Holding all three: "No dice left · TN 7 · need 1".
9. **"Q5: a Mastered spell at TH 0 says No roll"**: Dart with `stage: "mastered"` (TH 1 less `mastery.thReduction` 1):
   its `.num` reads "No roll". (Passes in part on `main`, which says "TN 7 · TH 0 · no roll".)
10. **"Q5: Spell Attack reads as a check"** (QQ31's default): the line reads "Spell Attack 1d10 + 7".

In `tests/engine.test.mjs`:
11. **"Q5: a Grimoire line's roll counts its form's dice less held dice, and is total"**: the numbers of examples 7 and
    8 from `Engine.grimoire(ch).lines[i].roll`; a live line's `dice` equals `pool.rolls`; a row whose spell is missing,
    or a hostile `panelData`, gives `roll: null` or a line, never a throw.

In `tests/build.test.mjs`:
12. **"Q5: the Skills check's total is set larger than its row's name"**: the scoped rule for the total sets
    `font-family` to `var(--numeric)` and a `font-size` in rem larger than the phone name's .9rem and the desktop
    table's .82rem.

## 11. Tests beyond the examples

- **Mutation-test:**
  - example 1: redraw the tab on input: the focus and element-identity assertions fail;
  - example 5: put the bare `+` back in `checkText`: fails; then in `maneuverLineHtml`'s line, and in one print attack
    cell: a twin with no test is how P8b's misses happened, so example 5 reaches each (give Archery's character a
    Martial Arts style and a weapon if needed, or add an assertion per site);
  - example 8: count `parts` without subtracting `held`: fails;
  - example 7: drop `needs`: fails.
  Name each mutant and the test that killed it in the PR. Check each for a second path that already covers the line.
- **Totality:** example 11. A hostile character file's Grimoire (`hostile.test.mjs`'s pattern) renders as text.
- **Voice:** `voice.test.mjs` for the new strings.
- `npm run phone-check`: every width fits, the Skills tab's sticky bar is within `BAR_MAX_SHARE`, and the frame
  fixture moves only where §13 says.

## 12. Steps

1. `git submodule update --init private`; `npm ci`; `npm run test:fast` and `npm run test:sheet`, green.
2. Write examples 1–12 and show each failing on `main` (6's text half passes, and says why).
3. The sign: `checkText` and every site in §5. `test:fast` + `test:sheet` + `test:wizard`.
4. The check's markup and its CSS. `test:fast` + `test:sheet`.
5. The filter. `test:fast` + `test:sheet`.
6. The engine's `roll`, then the card's line and Spell Attack's. `test:fast` + `test:sheet`.
7. Mutation tests (§11). Save a fixed file and copy it back; never `git checkout` a file you just edited.
8. The dev preview, with real clicks, at 1280px and 375px, a locked character (the `preview-seed-locked-character`
   recipe, under a test id; never edit what's already in the preview's storage): Skills, tap the filter, type "stea";
   scroll and see the bar stay; Escape. The check's size against the name by `getComputedStyle`. A caster with Dart,
   Firebolt and Lightning Trap, holding a Concentration spell and not. Both themes.
9. `npm run phone-check`, then `--record-fixture` once its differences are only §13's. Close-out (§14), then the full
   `npm run verify`.
10. **Before every push:** `git fetch` and `git merge --ff-only`, then the full `npm run verify` on what you're pushing.

## 13. Stop and ask

- If the pool can't be counted without changing `castingPool`, `heldSpells` or anything the engine writes.
- If a test outside §10 and the expected breaks below breaks.
- If `phone-check`'s frame fixture differs anywhere but the Skills tab, Main (its Combat table), and Character (a
  caster's Grimoire) frames, or a box moves on a tab this order doesn't touch.
- If the voice pass changes the card line's shape (what comes first, or the separator), since examples 7–9 pin it.
- **Not a stop:**
  - the version literals the bump moves;
  - the words of §9's drafts, once the voice pass has picked them: change the examples to match, by hand;
  - **the expected breaks** (below): update each to the new words in the same commit as the change that breaks it.

**Expected breaks**, from a prototype on `0debcca` (the sign in `checkText`, `maneuverLineHtml`, the raise list and
the wizard; the check's markup; the card's line from `pool.rolls`), run with `npm test`: **2355 tests, 2354 pass, 1 fail.**
- `smoke-sheet-skills-grid.test.mjs:72`, "Grimoire: an inscribed-only spell says its form and time…": it reads `/TH 4/`
  off the card's `.num`. Update it to the new line's "need 4" (Enchantment's TH, which is what it guards).

The prototype didn't build the filter, the CSS, the engine's `roll` or Spell Attack's line, which no test reads today.
Spell Attack's test (`smoke-sheet-skills-grid.test.mjs:123`, `/Spell Attack \d+/`) still matches "Spell Attack 1d10 +
7" (on the "1"), so it isn't a break; example 10 pins the new words.

## 14. Close-out

- The `close-the-session` skill for *Fix*:
  - `PT8` closed in INDEX §2;
  - the plan's Q5 row marked built;
  - STATE's *Playtest usability* row;
  - a row in `docs/log/shipped.md`. A `docs/log/2026.md` entry only if something was learned the hard way.
- **CHANGELOG** under `[Unreleased]`, then `npm run changelog` (drafts, for the voice pass):
  - "**Find a skill as you type** on the Skills tab: the box stays at the top as you scroll."
  - "**A skill's total is the biggest thing on its row,** and a check below zero reads 1d10 − 3."
  - "**Each spell says its roll:** how many dice, the TN, and how many Hits it needs, with the dice your held spells
    take already set aside."
- `npm run bump -- 0.88.0` (or the next minor, if `main` has moved).
- **PR title:** `Q5: what do I roll (PT8)`. The template's sections, with **Where the order didn't fit**, every new
  string as it renders (for the voice pass), and the mutants.
- **Review checklist:**
  - The filter in the dev preview at 375px with real taps: two moves to Stealth's check, the bar stays as the page
    scrolls, the keyboard stays up while typing.
  - The total is the largest text in its row: `getComputedStyle` font sizes of the name, the dice and the total, at
    375px and 1280px, on the Skills tab and Main's Combat table, both themes.
  - Every site in §5's sign row, by grep for `1d10 +`, `"1d10+"`, `check +` and `+${` near a check: none left with a
    bare `+`.
  - Each card's line against the book: a live cast's dice are Evocation's less held dice; an inscribed form's are
    Evocation + its Discipline's less held dice (`0480`, Step 2).
  - Nothing stored: the filter's text isn't in the character or `localStorage`.
  - No decision was needed. If the build added one, it's Ken's.

## 15. Handing it over

The two prompts in `WORK-ORDERS.md`, with this order's path. This order's traps:
- **A spell rolls a pool, not 1d10 + N.** The plan's first wording was wrong; the book's is Step 2. The dice are
  `roll.dice`; there is no "+".
- **Keep the check's text.** Fifteen assertions read `[data-k="Check"]`'s `textContent`. Split the markup so the text is
  the same for a check at or over zero ("1d10 + 5"), and only the sign changes below zero.
- **Filter in place.** A redraw on every keystroke drops the keyboard on a phone. The wizard's and Help's filters
  hide rows and never redraw; do the same.
- **The twins.** Main's Combat table draws the same row, and print draws the same check text. The seat copy draws the
  sheet.
- **A check is a stat's value plus rank, never its modifier.** A probe that only lowers stats won't reach below zero;
  example 5's Conditions do.
- **Fetch, then fast-forward, before every push.**
