# Work order Q12: an encounter's Delete is where you look, and a running fight opens on the fight

**Plan:** [open-playtest](../open-playtest.md), session Q12. Finding **PT31** of
[the 2026-12-07 feedback audit](../../../audits/2026-12-07_playtest-feedback-audit.md) §3 (P1, GM mode): deleting an
encounter is six screens down, and the plan worksheet opens in a running fight. It came from a GM at the 2026-12-07
playtest ("delete an encounter instead of removing everyone").

**Status:** drafted 2026-12-09 by Claude (Opus), as orchestrator (Q11's reviewer). Ken answered QQ60
and QQ61 (§4) the same day: **both Default**. **Approved by Ken 2026-12-09**, in the conductor's session ("Approve").
**Branch:** the builder's own, cut from `main`.
**Runs beside:** nothing. Q10 and Q11 have merged. If another order merges first, Q12 takes the next patch (the plan's note).
**Impeccable:** `harden` (the toggle), then `layout` (where Delete sits).
**Tier:** Fix. No decision, no flag, no game-data or schema bump.

**Carried over from Q11** (its review and fix round, PR #455):
- *The order's misses:*
  - **A focus move must be checked on a phone.** QQ56's default put focus in the search box after every pick, and on a
    phone that brings up the on-screen keyboard after each Choose. The order hadn't weighed that, and Ken changed the
    answer at review (his comment on #455). For any focus move, ask what it does on a phone. In this order, after
    Delete focus goes to the **New encounter** button, as today (§9): a button, so no keyboard rises.
  - **Read drafted player strings aloud before approval.** The order's drafted `playerNote` ("…isn't settled yet") sat
    under the "Not settled yet" label and repeated it. Q12 drafts no player string beyond a button that keeps its word
    (Delete).
  - **A test the order names can be written so it can't fail.** Example 9's wizard check was guarded by `if (wsp)` and
    matched any number, and `wsp` was read before the rank that changed it. Assert the exact value, read after the
    action it depends on.
  - **The order's twins list missed a path it ordered.** The chip press (`data-qset`) got the same fix as the stepper
    buttons but no test. Every path the order changes gets its own named test.
  - The `hostile.test.mjs` case was the order's mistake: the Boost ledger is UI, and `hostile.test.mjs` doesn't drive the
    UI. A smoke test that reaches the screen is the right home.
- *The build's misses* (the reviewer fixed them as nits): "LUCK N" in `--text`, not the stat rows' `--dim`; and Enter's
  `held` widened to read every field (right under Decision 314) with no test pinning it.
- The builder raised no stops. Ken answered the review's three items the same day (the F57 note, "Sort: Tier" /
  "Sort: Name", and focus to the search only if it held text), recorded on #455.
- From Q10, still true: **a width or theme rule fights a media rule**; measure it with `getBoundingClientRect()` at
  375px and the desktop width. **Fetch, then fast-forward, before every push.**

**Pre-flight** on `515c3e4` (`main` after #455: app **0.91.2** unreleased under `[Unreleased] — app 0.91.2`, last
decision 337, last flag F57, last question QQ59):
- **The plan's open state.** `encPlanEditHtml` (`gm.js:4448`) draws `<details class="enc-plan" data-eplan-d="<id>">`
  open when `S.encPlan[id]` says so, else when the encounter is `planned` (`gm.js:4450`). So a planned encounter opens
  on its plan, and a running one opens folded, **unless** `S.encPlan` holds the id.
- **The bug.** `bindEncounters` binds `planBox.ontoggle` (`gm.js:4890`) to write `S.encPlan[id] = planBox.open`. A
  `<details>` inserted with `open` fires `toggle` once, a tick later, with no click. So **opening a planned encounter
  records `S.encPlan[id] = true`**, and after Start the running fight draws the plan open. jsdom does the same: on a new
  planned encounter, `S.encPlan` is `null` straight after the render and `{"EN-…": true}` 50ms later.
- **The other `<details>` that remember their state** (`data-emore` `gm.js:4892`, `data-seatshut` `5143`, `data-pymore`
  `5144`, `data-condpalette` `sheet.js:4301`, `data-demands` `wizard.js:1087`) are drawn open only from their own
  record (or a pick), so the insertion's toggle writes back the value already there. Only the plan has a default the
  record overrides. They're out of scope (§7).
- **Delete** is the page's last item: `<p class="cast-delete"><button class="btn danger" data-enc-del>` (`gm.js:4543`),
  after the rows, Add, Clocks and the plan, in all three states. Its handler (`gm.js:4636`) asks (`askFirst`, with the
  clock count), removes the encounter and its clocks in one undo, and focuses `[data-enc-new]`. Every other GM page
  has the same `.cast-delete` at its end (`gm.js:1419`, `2108`, `2487`, `2964`, and Remove from the table at `4996`).
- **The title row** (`.enc-title-row`, `gm.js:4534–4536`, `shadows.css:1851`, flex, wrapping) holds: planned, the
  Name field and Print; running, the h1, Rename and Print; ended, the h1 and Print.
- **Probe on `main`, the preview, the sample table "Dead Air"** (`samples/`, seeded as `CLAUDE.md` says), `.app.table-mode`
  being the scroller:

  | Encounter | Width | The plan | Delete's top |
  |---|---|---|---|
  | Friday at the Velvet Lung, planned, 8 in it | 1280px | open (default) | **8,045px** |
  | Friday at the Velvet Lung, planned | 375px | open | **9,397px** (page 9,511) |
  | Rook's last contract, planned, opened then **Start** | 1280px | **open** (the bug) | **5,965px** |
  | the same, its plan closed by hand | 1280px | closed | 2,117px |
  | Achterberg's clinic, running, 7 in it, not opened while planned | 375px | closed | 3,086px |
  | Wharf 17, ended | 1280px | read view | 1,057px |

  So fixing the toggle alone still leaves Delete two to three screens down a running fight, and eight on a planned one.
  The audit's figures (4,610 and 5,073px) were on a smaller encounter. Delete has to move as well.
- **A prototype on `515c3e4`** (record only the GM's own toggle; Start forgets the record; Delete as a `btn sm danger`
  at the end of the title row in all three states, and the bottom one removed): in the preview at 375px, Delete's top
  is **324px** planned and **328px** running, the title row wraps (Rename, Print and Delete on one line under the h1),
  and the body's `scrollWidth` is 375. After Start the plan is folded. A click on its summary opens it and keeps it
  open through a redraw, and a second click closes it and keeps it closed. `npm run test:table`: see §13.

## 1. Goal and Done when

A GM deletes an encounter from the top of its page, planned, running or ended, and a running fight opens on the fight,
not on the plan.

**Done when:**
- On a planned encounter opened in this sitting and then started, the running page draws the plan folded (example 1).
- A GM's own open or close of the plan holds through a redraw, in either state (example 2).
- Delete is in the title row in all three states, there's one Delete on the page, and it asks, removes and undoes as
  it does today (example 3).
- At 375px and 1280px, Delete's top is within the first screen (under 800px) on the sample's largest planned and running
  encounters, and nothing is past the page's right edge (preview metrics, §12).

## 2. Tier, versions, numbers

- **Fix.** A bug (the toggle) and a control's place. No rule moves and nothing a table stores changes (`S.encPlan` is
  session state, not saved).
- **App:** a patch, `0.91.3` (`npm run bump -- 0.91.3` renames `[Unreleased] — app 0.91.2`). If another order merges
  first and takes it, the next one.
- No decision, no flag, no question beyond QQ60–QQ61. If the build finds it needs a decision, **stop** (§13).

## 3. Decisions

None. The ledger was searched for what this order touches (`Delete`, `cast-delete`, `removeEncounter`, `The plan`,
`enc-title-row`, `encounter page`, `Rename`):
- **Decision 252** (the plan is the book's worksheet; removing an encounter removes its clocks, one undo restores
  both): kept. Nothing about when the plan is open is a decision; the planned/running default is S10f's build.
- **Decision 271** (a record opens on a read view; "Delete is in Edit only"): about members, places, factions and
  sessions. An encounter has no read view or Edit, so it doesn't apply, and the other pages' Deletes don't move (§7).
- **Decision 164** (focus after a press is named, never `<body>`) and **176** (Delete asks, then focus lands on what
  follows): kept. After Delete, focus goes to `[data-enc-new]`, as today. Cancel returns focus to Delete, now at the top.
- The audit's §5 lists "take the plan off the encounter page" as settled by Decision 252: the plan stays, and PT31
  fixes only when it's open.

## 4. Questions for Ken

Each has a default; a blank is **Default**.

- **QQ60: Where Delete goes.** **Default:** the end of the encounter's title row (after Rename or the Name field, and
  Print), in all three states, as a small danger button; the bottom one goes, so the page has one Delete. It asks first
  and undoes as today. **Alternatives:** (a) a Delete on each card in the encounter list, so it's gone without opening
  it (eight danger buttons on the sample's list, and none of the GM's other lists has one); (b) both the title row and
  the bottom, which keeps the house pattern of a Delete at every page's end but puts two on one page.
- **QQ61: What Start does to the plan.** **Default:** Start forgets the GM's record for that encounter, so a fight always
  opens folded, whatever the GM did to the plan while it was planned. Once it's running, the GM's own toggle holds.
  **Alternative:** a GM who closed and reopened the plan before Start keeps it open after (the record survives Start).

**Copy, for the voice pass:** none new. Delete keeps its word and its confirm ("Delete <title>?", the clock count, the
Undo line). Its `aria-label` is "Delete <title>", since a second button named Delete would otherwise sit beside Rename
with the same name on every encounter.

## 5. The assumption sweep

| What changes | True today (where) | True after | Guards that read it · where it renders · text that points at it |
|---|---|---|---|
| The plan's `ontoggle` | Writes `S.encPlan[id] = open` on every toggle, the insertion's included (`gm.js:4890`) | Writes only a toggle the GM made: one where the box's state differs from what the render drew, or where a record already exists | **Readers of `S.encPlan`:** `encPlanEditHtml` (`gm.js:4450`), and Add an adversary, which writes `true` (`gm.js:4651`, a GM's action, kept). **Twins:** the other remembered `<details>` (pre-flight) aren't touched. **Tests:** none read `S.encPlan` today (`grep encPlan tests/`) |
| Start | Clears `S.encReset` (`gm.js:4631`) | Also forgets `S.encPlan[id]` (QQ61) | Start's other paths: none; `startEncounter` is the engine's and unchanged. The planned default (`e.status==="planned"`) is unchanged |
| Delete's place | `<p class="cast-delete">…data-enc-del` at the page's end (`gm.js:4543`) | A `btn sm danger` with `data-enc-del` and `aria-label="Delete <title>"` at the end of `.enc-title-row`, in its three branches (`gm.js:4534–4536`); the `<p>` goes | **Selectors:** tests click `[data-enc-del]` (`smoke-table-encplan:132`, `142`, `343`, `349`; `smoke-table-play:2219`), unchanged. **Print:** `print.css:251` hides `.btn` in `table-print`, so the new button doesn't print, as `.cast-delete` didn't. **CSS:** `.cast-delete{margin-top:28px}` (`shadows.css:1723`) still serves the other five pages. **Focus:** the handler's `focus("[data-enc-new]")` and `askFirst`'s return to its opener, both unchanged. **phone-check:** it measures encounter pages for sideways overflow (`tools/phone-check.mjs:228`) and holds no encounter frame in `frame-fixture.json`, so no fixture moves; run it. **Text:** no copy, help or data string names Delete's place (`grep -i "bottom\|foot of\|page's end"` over `src/data` and `gm.js`) |
| The other pages' Deletes | `.cast-delete` at the end (`gm.js:1419`, `2108`, `2487`, `2964`, `4996`) | Unchanged | `smoke-table-frame:161` pins the cast page's ("the stat block is the last block before Delete"), unchanged |

## 6. Read first

- `CLAUDE.md`: *Change tiers* (Fix), constraint 7 (`S.encPlan` is session state, never written into the table).
- `src/ui/gm.js`: `encPlanEditHtml` (4448), `encPageHtml`'s title row and Delete (4520–4544), `bindEncounters`'s
  `data-enc-start` and `data-enc-del` (4631, 4636), the plan's `ontoggle` (4889–4890).
- `src/styles/shadows.css`: `.enc-title-row` (1851), `.cast-delete` (1723). `src/styles/print.css:248–256`.
- `tests/smoke-table-encplan.test.mjs`: `encApp`, `fightApp`, and the 252 tests that delete.
- `tests/smokekit.mjs`: `later(app)` (a 60ms wait), which a test of the toggle needs, since `toggle` fires a tick late.

## 7. Out of scope

- The other GM pages' Deletes (Decision 271's records and the seat's Remove): they stay at the page's end.
- The other remembered `<details>` (`data-emore`, `data-seatshut`, `data-pymore`, and the sheet's and wizard's): they
  have no default to override.
- PT20 (the plan on a running fight's page as a question of whether it belongs there): Decision 252 keeps it, and this
  order only fixes when it's open.
- A Delete on the encounter list's cards, unless QQ60 picks it.
- Anything in `sheet.js` or `wizard.js`.

## 8. The shapes

No data, no saved field, no engine change. `S.encPlan` stays `{ [encounterId]: boolean }`, in memory only. The toggle
reads the state the render drew from the element itself (e.g. `const drawn = planBox.open` when it binds), not a
`data-` attribute, so `keepPlace` doesn't match on it.

## 9. The UI

| Press | What happens | Focus goes to |
|---|---|---|
| Open a planned encounter | The plan is open (the default); nothing is recorded | The Name field, as today |
| Start | The fight runs; the plan is folded (QQ61) | Next, as today |
| The plan's summary, open or close | Recorded for this encounter; a redraw keeps it | The summary, as today |
| Delete (title row) | Asks, as today | The confirm's Delete |
| Delete → Delete | Removed with its clocks; the toast's Undo | New encounter (`[data-enc-new]`), as today: a button, so no phone keyboard rises |
| Delete → Cancel | Nothing | Delete, at the top |

- **Delete** is the title row's last button: `btn sm danger`, "Delete", `aria-label="Delete <title>"`. It wraps with the
  row at 375px (the row is `flex-wrap`).
- No new copy (§4).

## 10. Worked examples, as named tests

All in `tests/smoke-table-encplan.test.mjs`. Write each first and show it failing on `main`, or say why it passes.

1. **"Q12 (PT31): a planned encounter opened and then started opens its fight with the plan folded"**. New encounter
   (planned, plan open), one row so it can start, `await later(app)`, then Start: `[data-eplan-d]` isn't `open`. On
   `main` it is, since the insertion's toggle recorded `true`. Also: `S.encPlan` is still `null` (or lacks the id) after
   the wait, before Start.
2. **"Q12 (PT31): the GM's own open or close of the plan holds through a redraw"**. Running: click the summary (open),
   `await later(app)`, redraw: open. Then open and close it **with no redraw between** (open, wait, close, wait), and
   redraw: closed. Planned: close it, wait, redraw: closed. On `main` it passes, since `main` records every toggle; say
   so. It's the guard against the fix over-reaching (§11).
3. **"Q12 (PT31): Delete is in the title row, planned, running and ended, and there's one"**. In each state: one
   `[data-enc-del]`, inside `.enc-title-row`, `aria-label` "Delete <title>", and no `.cast-delete` on the page. A press
   asks with the clock count (Decision 252's test still holds), Cancel returns focus to it, and Delete leaves focus on
   `[data-enc-new]`.

## 11. Tests beyond the examples

- The existing 252 deletion tests pass unchanged (they click `[data-enc-del]`).
- **Mutation tests**, against the fixed code, by saving the file and copying it back (never `git checkout`):
  - the `ontoggle` back to writing every toggle → example 1 fails;
  - the `ontoggle` ignoring every toggle that matches what was drawn, with no "a record already exists" clause → example
    2's open-then-close with no redraw between fails (the close matches the drawn state and is dropped, so the plan
    redraws open): check this one, since it's the subtle case;
  - Start not forgetting the record → example 1 still passes (the toggle fix alone covers it), so add a case to example 1:
    a GM who closes and reopens the plan while planned, then starts, gets it folded (QQ61 Default). That case fails the
    mutant.
- No voice, hostile or engine test moves: no string, no file and no engine function changes.

## 12. Steps

1. `git submodule update --init private`; `npm ci`; `npm run test:fast` and `npm run test:table`, green.
2. Write examples 1–3, and show each failing on `main` (or why one passes).
3. The toggle and Start. `test:fast` + `test:table`.
4. Delete's place. `test:fast` + `test:table`.
5. Mutation tests (§11).
6. **The dev preview**, the sample table "Dead Air" (`CLAUDE.md`, *Where things live*: seed
   `shadows.table.v1.<meta.id>` from `samples/dead-air.shadows-table.json` and press Open), at 1280px and 375px, with
   real clicks:
   - Friday at the Velvet Lung (planned): the plan is open; Delete's top, measured in `.app.table-mode`'s scroll, under
     800px. Close the plan, redraw (switch tabs and back): closed.
   - End Achterberg's clinic (only one fight runs at once), open Rook's last contract, wait, Start: the plan is folded,
     Delete's top under 800px.
   - At 375px: the title row wraps with nothing past the edge (body `scrollWidth` equals `clientWidth`), and Delete is
     inside the screen.
   - Delete → Cancel: focus on Delete. Delete → Delete: the toast, Undo brings it back with its clocks.
7. `npm run phone-check`. Close-out (§14), then the full `npm run verify`.
8. **Before every push:** `git fetch` and `git merge --ff-only`, then the full `npm run verify` on what you're pushing.

## 13. Stop and ask

- If any of it needs an engine change, a saved field, or a decision.
- If another page's Delete moves, or the cast page's test (`smoke-table-frame:161`) breaks.
- If a test outside §10–§11 breaks, other than those below.
- **Not a stop:** the version literals the bump moves.

**Expected breaks: none.** The prototype on `515c3e4` (the three changes together) passes `npm run test:table`, 1700 of
1700: the deletion tests click `[data-enc-del]`, which keeps its selector, and nothing reads the plan's open state or
`.cast-delete` on an encounter page. So any break in this build is outside what the pre-flight saw: stop on it.

## 14. Close-out

- The `close-the-session` skill for *Fix*: PT31 **closed** in INDEX §2; the plan's Q12 row marked built; STATE's
  *Playtest usability* row; a row in `docs/log/shipped.md`.
- **CHANGELOG**, under `[Unreleased]`, then `npm run changelog` (a draft, for the voice pass):
  - "**An encounter's Delete is at the top,** beside Print, planned, running or ended. A fight you start opens on the
    fight, with its plan folded until you open it."
- `npm run bump -- 0.91.3`, or the next patch.
- **PR title:** `Q12: an encounter's Delete is where you look, and a fight opens on the fight (PT31)`. The template's
  sections, with **Where the order didn't fit**, the mutants, and the preview's metrics (Delete's top in each case of
  §12, before and after).
- **Review checklist:**
  - The preview, at 375px and 1280px: Delete's top in each case of §12, the title row's wrap, nothing past the edge.
  - Start after opening a planned encounter: the plan is folded. The GM's own toggle holds through a redraw, in both
    states.
  - One Delete per encounter page; the other GM pages' Deletes haven't moved.
  - Cancel's and Delete's focus; Undo restores the clocks.
  - Print an encounter: no Delete in it.
  - No decision was needed. If the build added one, it's Ken's.

## 15. Handing it over

The two prompts in `WORK-ORDERS.md`, with this order's path. This order's traps:
- **`toggle` fires a tick after the render, with no click.** A test that reads `S.encPlan` straight after a click sees
  the bug's absence by accident; `await later(app)` before reading it.
- **The toggle that matches what was drawn isn't always the insertion's.** A GM who opens a folded plan and closes it
  again, with no redraw between, makes a toggle that matches the drawn state. Ignoring it would keep their "open". Ignore
  a matching toggle only while no record exists.
- **Every GM page has a Delete at its end.** Only the encounter's moves.
- **Measure Delete's place in the scroller,** `.app.table-mode`, not the document: the document is the viewport's height.
- **Fetch, then fast-forward, before every push.**
