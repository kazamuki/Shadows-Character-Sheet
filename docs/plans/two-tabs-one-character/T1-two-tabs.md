# Work order T1: Two tabs

**Plan:** [`../two-tabs-one-character.md`](../two-tabs-one-character.md), session T1 (§3a). **The ask:** W38 (Claude, raised in
S6c), widened to tables by TQ4. It meets Decision 141's **Revisit if** ("a player loses play to two tabs on one character
(W38)") and Decision 212's ("W38's two tabs reach tables").
**Status:** **drafted 2026-11-28** by Claude (Opus), at Ken's request. **Approved by Ken 2026-11-28**, in the drafting
session ("Approve, defaults"): TQ8 (a) the menu's Export, nothing marked, two buttons; TQ9 (a) the banner at once, focus kept.
The plan's TQ1–TQ4 were answered 2026-11-27, all on their defaults.
**Branch:** from `main`; PR to `main`. Nothing ships switched off.
**Runs beside:** nothing. T2 and T3 follow, one at a time.

**Pre-flight** at `bb4c8dd` (`main`, after #416, the plan). Probed in jsdom through `tests/harness.mjs`: Mara open on her sheet,
another tab's write simulated by writing the same `localStorage` key from the test.
- **The loss is real, and it's silent.** Tab A writes Mara with `notes: "tab A played this"` and a `changed` a minute later.
  This tab then commits one change. The stored entry's notes come back `""`, the name is this tab's, and `changed` moved on
  from A's. Nothing on the page says so. `app.errors` is empty.
- **A Remove in another tab is undone silently.** With the key removed, this tab's next commit writes the entry back.
- **Export from a stale tab marks the other tab's play exported.** `markExported(id)` (`shared.js` ~196) reads the stored
  entry and sets `exported = changed`, whatever this tab's copy holds. After the other tab writes, this tab's Export makes
  Home stop saying *Changes not exported yet* about play that is in no file. Its twin `markTableExported` (`gm.js` ~50) does
  the same.
- **`saveChar` writes on every `update()`, changed or not** (`shared.js` ~173–194): the `try` always calls `writeEntry`, so a
  move to another tab rewrites the entry's `section` with the same `changed`. **So the stored string changes without the
  character changing.** That's why the check compares `changed`, never the raw string (the plan's §3a.4).
- **The baseline is taken lazily.** `lastSaved` is `null` after `openEntry`, an import and New (`wizard.js` ~883, ~936, ~970),
  and `saveChar` fills it from storage on the first save. `openEntry` calls `update()` at once, so for Open the baseline is
  the entry as opened. **But `openEntry(e)` opens `e.ch` from the roster as Home drew it**, not as stored now: open Home in
  tab B, play in tab A, press Open in B, and B's first save writes Home's old copy over A's, and sets its baseline from A's.
  §8 closes it.
- **No storage listener exists** (`grep -n '"storage"' src/ui/*.js` finds none).
- **jsdom windows don't share storage, and a test can dispatch the event.** Two `new JSDOM` at one URL: a `setItem` in one
  isn't seen by the other and fires no event; `new window.StorageEvent("storage", { key, newValue, oldValue })` dispatched by
  hand reaches the listener. So the smoke tests simulate the other tab by writing this window's storage from the test, and
  dispatch the event themselves (§10).
- **`phone-check` already drives real Chromium from `file://`** (`tools/phone-check.mjs` ~45–46, `playwright-core`), which is
  the one place a real `storage` event between two pages can be checked under constraint 1.
- **`saveFailed` is shared** by `saveChar` and `saveTable`, drawn by `importIssuesHtml()` (`shared.js` ~1397; the sheet's
  `sheetHeader`, `sheet.js` ~156, and the wizard's step, `wizard.js` ~201) and by `renderTable`'s own line (`gm.js` ~699).
  `drawReadOnly` (`gm.js` ~4876) swaps it out while it draws a seat's copy through the sheet's renderers.
- **Not prototyped.** The rule is small, but it spans two files' save paths, the banner and a listener; the expected breaks
  in §13 are from grep, not a run.

### Carried over (S29's review, and the plan)

- **Every door into a screen and every door out is a row** (S29). Here the doors are the ways a tab gets or loses its
  baseline: Open, Resume, Import, New, Lock, Load the newer copy, Keep this tab's copy, Save it again, Home. §9's table has
  them all.
- **When a sweep row says a generic mechanism covers something, read it** (S30). Here: `keepPlace` keeps focus through the
  stale redraw, and `update(false)` skips `renderMain()`. Both are read and quoted in §5.
- **Twins count.** Every function below has a table twin in `gm.js`. Each twin is a row.

## 1. Goal and Done when

**Goal.** A tab that isn't holding the newest copy of its character or table stops saving and says so, with a way to load the
newer copy or keep its own. Nothing a player or GM did in another tab is overwritten without their say.

**Done when:**
1. With Mara open in two tabs, play in tab A, then any press in tab B: the stored Mara is tab A's, and tab B shows the banner
   (§9) above its page.
2. The banner shows the moment tab A writes, before tab B is touched, wherever the browser fires a `storage` event (jsdom by
   hand; real Chromium from `file://` in `phone-check`).
3. **Load the newer copy** opens tab A's Mara in tab B, on the tab B was on. **Keep this tab's copy** asks first, then writes
   B's Mara with a `changed` later than A's.
4. Exporting in tab A, or moving to another tab of the sheet in tab A, does **not** stale tab B.
5. A Remove in tab A shows tab B its own line, with **Save it again** and **Go home**, and nothing writes the entry back unasked.
6. Export from a stale tab downloads its copy and leaves the stored entry's `exported` as it was.
7. 1–6 hold for a GM's table, with the table's wording.
8. Home, open in a tab, redraws its lists when a character, table or pack is added or removed in another.
9. With storage that throws, nothing is ever called stale or removed.

## 2. Tier, versions, numbers

**Rule or shape** (the plan's T1 row): a player-facing behaviour someone could have chosen otherwise (merge, lock, warn only,
all rejected in the plan's §4).
- **App:** a **minor**: a new capability. `main` is 0.81.1 under `[Unreleased]`, so `npm run bump -- 0.82.0` renames the
  heading, as of this draft. Take the number from `origin/main` at build.
- **Game data, character schema, table schema, pack schema:** none. Nothing stored moves: staleness is page state.
- **Decisions:** one, **N** (the next free number on `origin/main` when built; 325 as of this draft). §3.
- **Flags:** none.

## 3. The decision, drafted

Paste as is, filling **N** and *Built*. Then the supersession marks below it.

```
N. **A tab that isn't holding the newest copy of its character or table stops saving and says so, until the player loads the newer copy or keeps their own.**
   *<build date> · Ken + Claude · Touches: saveChar, saveTable, lastSaved, lastTableSaved, markExported, markTableExported, openEntry, storage event, stale banner, Load the newer copy, Keep this tab's copy, Save it again, Home, roster, shadows.char.v1, shadows.table.v1, importIssuesHtml, renderTable, W38, TQ1, TQ2, TQ4*
   - **Decided:** Before every write, `saveChar` and `saveTable` read the stored entry. If its `changed` is later than the one this tab last wrote and its character or table differs, or it's gone, this tab is stale: it writes nothing, and a banner above every page says so. **Load the newer copy** (primary) reopens what's stored; **Keep this tab's copy** asks, then writes over it with a later `changed`. A removed entry offers **Save it again** or **Go home**. A `storage` event raises the same state early, and redraws Home's lists. An export or a view change elsewhere moves no `changed` and stales nothing. Drafts get the same guard. Export from a stale tab marks nothing exported.
   - **Why:** the last writer won outright, so a second tab silently overwrote play the first had made, and undo couldn't help: the lost actions were never in this tab's trail (W38). The save-time check holds even where no event arrives; the event is only early warning.
   - **Rejected:**
     - Merging the two tabs' changes: the trail is per tab, and two patches to one array don't compose. Right mostly and silently wrong sometimes is worse than a stop.
     - Locking a character to the first tab (a heartbeat key): timers, stale-lock recovery after a crash, and it blocks reading in a second tab.
     - `BroadcastChannel`: no better; the stored entry is the truth and the save-time check covers a missed message.
     - Warning and still saving: the warning arrives after the loss.
     - Characters only: the same code twice, the table's copy written once a GM loses a session (TQ4).
     - Comparing the raw stored string: a view change or an export rewrites it with no play in it.
   - **Replaces:** Decision 141 in part (a save no longer always wins: a stale tab doesn't write) and 171 in part (a table, by the roster's rules, gets the same guard). Meets 141's and 212's *Revisit if* (W38).
   - **Revisit if:** a player asks to keep playing in two tabs at once (a merge), or a browser is found that throttles the save itself.
   - **Built:** app <version>, PR #<n>, log <date> (T1).
```

**Supersession marks** (`CLAUDE.md`, *Decisions*):
- Decision **141**: `→ **Superseded in part by Decision N** — a tab holding an older copy than the one stored stops saving and says so.`
  Its INDEX §3 line gains `→ **superseded in part by N**`.
- Decision **171**: the same mark, "— the same guard on a table". Its INDEX line likewise.
- Decision **212**: **not** superseded. Its *Revisit if* happened, and nothing it decided changes (undo still walks this tab's
  trail). The log entry says so.
- INDEX §3: N's own line, under the topic that holds 141 and 171 (the roster and the save).

## 4. Questions for Ken

TQ1–TQ4 are answered (the plan's header). Two more, from the pre-flight:

| Id | Question | Default |
|---|---|---|
| **TQ8** | **Export from a stale tab.** (a) The menu's Export works as now and downloads this tab's copy, but marks nothing exported (§8); the banner has only the plan's two buttons. (b) The banner gains a third, quiet button, *Export this tab's copy* | **(a).** The menu's Export is already a press away, and three buttons on a banner that must be read in a hurry is one too many. Keep's ask already offers an export (of the other copy) |
| **TQ9** | **A banner raised by the event, while the player is typing in a field.** (a) The page redraws at once through `keepPlace`, so focus stays in the field, and the banner appears above. (b) Wait until the field loses focus | **(a).** Nothing typed after it goes stale is saved anyway, so the sooner it shows the less is lost. `keepPlace` already keeps focus through a redraw |

## 5. The assumption sweep

Every row was found by grepping its readers at `bb4c8dd`.

| What | Today (where) | After |
|---|---|---|
| `saveChar()` (`shared.js` ~173) | fills `lastSaved` lazily, then always writes | if `lastSaved` is set for this id, reads the entry first (`freshness`, §8); stale or removed → no write, `markStale(…)`; same `ch` with a later `changed` → adopts the stored `changed`/`exported` into `lastSaved` and writes forward from it (141: `changed` only moves forward) |
| `saveTable()` (`gm.js` ~32) | its twin, same shape | the same call into the one helper (plan §3a.6). **No copy of the check in `gm.js`** |
| `lastSaved` / `lastTableSaved` | `{ id, json, changed, exported }` | gains `raw`, the exact string last written or read, so the common case (`stored === raw`) needs no parse (§8, performance), and `auditLen`, the trail's length at that write (the banner's count) |
| `openEntry(e)` (`wizard.js` ~881) | opens `e.ch`, the roster as Home drew it | opens `savedChar(e.id)` read now; if it's gone, Home redraws and says *"That character isn't in this browser any more."* (`notice`) |
| Import of a character / a table (`wizard.js` ~967, `gm.js` ~258) | `lastSaved=null`, then `update()` writes the file over the entry | unchanged. A replace is meant: the baseline is taken after the guard, so the first write isn't refused |
| New character (`wizard.js` ~933) | `untouched`, then the first change writes | unchanged: no entry exists for another tab to hold |
| Lock (`wizard.js` ~1183) | `update()` then `exportChar()` | stale → the lock's write is refused, the banner shows; **the export still downloads** (the click's download permission, W46), and `markExported` skips (§8) |
| `markExported(id)` (`shared.js` ~196) | marks the stored entry exported | skips when this tab is stale on `id` and the export is the open character's (`exportChar`). `guardReplace`'s *Export first* exports the **stored** copy, so it still marks |
| `markTableExported(id)` (`gm.js` ~50) | its twin | the same rule. `exportTable(S.table)` (the menu, `gm.js` ~682) skips when stale; `guardReplaceTable`'s and `askRemoveTable`'s exports still mark |
| `markExported` writing the entry | rewrites with `exported` moved, `changed` kept | unchanged. **Reader:** the other tab's listener sees the same `changed` and does nothing. Test §10.4 |
| `removeChar` / `removeTable` (`shared.js` ~202, `gm.js` ~57) | remove the key; `lastSaved=null` if open here | unchanged. The other tab's next check finds no entry: *removed* |
| `saveFailed` (`shared.js` ~160) | set on a write that throws; drawn by `importIssuesHtml` and `renderTable` | unchanged. A stale tab doesn't write, so it can't fail; the stale banner replaces the failed one while it shows (one alert, not two) |
| `importIssuesHtml()` (`shared.js` ~1397) | the failed-save line, then load issues | the stale banner first, when the stale state is the open character's (by id) |
| `renderTable`'s failed line (`gm.js` ~699) | its own copy of the failed line | the same banner, from the shared helper, for the open table (by id) |
| `drawReadOnly` (`gm.js` ~4876) | swaps `S.ch` and `saveFailed` while drawing a seat's copy | **Read:** the stale state is keyed by id, and a seat's copy has its own TAG, so `importIssuesHtml` inside it draws no character banner. No swap needed; §10.9 pins it |
| `update(false)` (`shared.js` ~302; Notes typing, `sheet.js` ~5059; a table's typing) | saves, skips `renderMain()` | a save that **finds** the tab stale calls `renderMain()` once, so the banner shows at the moment it's found, not on the next full draw |
| `keepPlace` (`shared.js` ~282) | `renderMain()`'s `fill` uses it when `sameView()` | **Read:** it restores focus to the same `data-` keyed control, or its card, after a redraw. TQ9's default relies on it |
| The undo toast (`showUndoToast`) | Undo commits, which saves | unchanged: an undo in a stale tab is refused like any change, and counted |
| `goHome()` (`shared.js` ~94), `openTable`, `openEntry`, New, Import | — | each clears the stale state. It's page state, never stored (constraint 7) |
| A `storage` listener | none | one, in `app.js`'s `boot()`, calling the shared helper (§8) |
| Home (`renderHome`, `wizard.js` ~909; `gmTablesHtml`, `gm.js` ~295) | drawn on entry only | redrawn by the listener when a `shadows.char.v1.`, `shadows.table.v1.` or `shadows.pack.v1.` key changes, through `keepPlace` |
| Packs (`gm.js` ~3527) | written once on import, never autosaved | nothing more than Home's redraw (the plan's §2). A table open while its pack is removed elsewhere keeps what it already used (181); `packsNow()` reads afresh on the next full draw |
| Copy that names a save | *"This browser couldn't save your last change…"* ×2; Home's *"Characters stay in this browser…"* | unchanged. `grep -n -i "another tab\|other tab" src/` finds nothing today, so the new strings collide with none |
| `tests/smoke-roster.test.mjs` *Decision 141: a save the browser refuses…* (~335) | pins the failed line | unchanged: a quota failure isn't staleness. Must still pass |
| `tests/hostile.test.mjs` | hostile files through `migrate()` | a row for a hostile entry **in storage**: `changed` junk, `ch` not an object. The check reports, never throws (§11) |
| Decision 141's *Rejected* "Comparing export and change by clock" | `changed` and `exported` compared as strings | **Read:** this order compares `changed` by `Date.parse` only to order two of them; the unexported marker still compares strings. Not touched |

## 6. Read first

`CLAUDE.md` (constraints 1, 5, 7, 10; *Decisions*; the change tiers). SCHEMA §4: **141** (the roster), **171** (tables by its
rules), **212** (the table's trail), **128** (the replace guard), **124** (undo writes only inside the character), **163**
(Lock's export in the click). The plan, §2–§4. `shared.js`: the roster block (~144–233), `update` (~302), `keepPlace` (~282),
`askFirst` (~1076), `guardReplace` (~1319), `importIssuesHtml` (~1397). `gm.js`: ~19–75 (the table's twins), `openTable`
(~206), `exportTable` (~215), `guardReplaceTable` (~236), `renderTable` (~693), `drawReadOnly` (~4876). `wizard.js`:
`openEntry` (~881), `renderHome` (~909), Lock (~1183). `app.js`: `exportCharacter` (~243), `boot` (~395–433). Tests:
`harness.mjs`'s `boot`, `smoke-roster.test.mjs` (`card`, `entryOf`).

## 7. Out of scope

- **T2** (an old file's TAG from `created`) and **T3** (Copy). Not here, even though `openEntry` and Home are open in this diff.
- **Merging** two tabs' changes, or any lock across tabs (rejected, §3).
- **Packs' own staleness.** A pack isn't autosaved (above).
- **Undo across tabs.** Undo still walks this tab's trail only (124).
- **A What's new line warning players off two tabs** (TQ3: No).
- **`BroadcastChannel`**, timers, polling.
- **`index.html`.** The banner is drawn into `main` like the failed line (constraint 3).

## 8. The shapes

Nothing stored changes. All of this is page state in `shared.js`, which `gm.js` calls (`shared` loads first).

**The stale state.** One variable, never in a character or table:
```js
let stale = null;   // { kind:"char"|"table", id, why:"changed"|"removed", lost } while this tab mustn't save
```
`lost` is counted when the state is raised: the number of trail entries this tab made since its last write
(`S.ch.audit.length - lastSaved.auditLen`, or the table's, floored at 0); `null` when this tab's copy is unchanged since
(`JSON.stringify(current) === lastSaved.json`).

**One helper for the check** (names are suggestions; one function serves both kinds):
```js
// Read the stored entry for `kind`/`id` against this tab's last write `last`.
// → "fresh" | "moved" (same content, later changed: adopt it) | "changed" | "removed" | "unknown" (storage threw)
function freshness(kind, id, last)
```
- `last` null, or `last.id !== id` → `"fresh"` (no baseline yet: the first write takes it, as today).
- **Reading throws** → `"unknown"`, which saves as today. **Never** `"removed"`: `readEntry` returns `null` for both a missing
  key and a throw, so the helper reads with its own guarded `getItem` that tells them apart. Done-when 9.
- The stored string `=== last.raw` → `"fresh"`, with no parse. This is the common case on every keystroke.
- Missing key → `"removed"`.
- Parse it (a junk entry, or `ch`/`table` not an object → `"unknown"`: the next write replaces it, as today).
  Stored `changed` not later than `last.changed` (by `Date.parse`; a junk or missing one counts as not later) → `"fresh"`.
  Later, and its `ch` (`table`) serialises to `last.json` → `"moved"`. Later and different → `"changed"`.

`saveChar` / `saveTable`: if `stale` is set for this id, return. Else `freshness(…)`: `"changed"` or `"removed"` →
`markStale(kind, id, why)` and return; `"moved"` → copy the stored `changed`, `exported` and `raw` into `last`, then go on;
otherwise go on as today, setting `last.raw` and `last.auditLen` on a write that goes through.

**`markStale(kind, id, why)`** sets `stale`, counts `lost`, and calls `renderMain()` once (through `keepPlace`, so TQ9's focus
holds). Raising it twice is a no-op.

**The listener**, in `boot()`:
```js
window.addEventListener("storage", ev => onOtherTab(ev));   // guarded: never throws
```
`onOtherTab(ev)`: on Home, a key under the three prefixes, or `ev.key === null` (another tab cleared storage) → redraw Home.
On a sheet or wizard whose open id's key it is (or `ev.key === null`) → run `freshness` and `markStale` as a save would. On a
table, the same for the table's key. Anything else: nothing. **The event decides nothing on its own**: it re-reads storage, so
a missed or reordered event changes nothing the next save won't find.

**The exits**, each clearing `stale`:
- **Load the newer copy:** read the entry now; a character reopens as `openEntry` does, **on this tab's `S.section`** (a sheet)
  or the stored step (a draft; a draft the other tab locked opens as a sheet); a table through `openTable(t, S.tsection)`.
  `migrate()` / `migrateTable()` run, as on every load path. The undo toast goes.
- **Keep this tab's copy:** `askFirst` (§9). On yes: re-read the stored entry, set `last` from it (`json`, `changed`,
  `exported`, `raw`), clear `stale`, and save. The write's `changed` is later than the stored one (141). `exported` stays the
  stored one's, so Home says *Changes not exported yet*.
- **Save it again** (removed): `last = null`, clear `stale`, save. The entry comes back with `exported: null`.
- **Go home:** `goHome()`.
- Any other way off the page (Home, Open, Import, New, Run a table) clears it too.

**`markExported(id)` / `markTableExported(id)`** gain one guard: if `stale` is on this kind and `id`, and the export is the open
one, do nothing. The callers say which: `exportChar()` and the table menu's Export pass that it's the open copy; the replace and
remove guards' exports don't.

**`openEntry(e)`** opens what `savedChar(e.id)` holds now, not `e.ch`. Gone → `notice(…)`, `renderHome()`.

**Totality.** The engine isn't touched (constraint 5). Every storage read is in a `try`; a hostile entry in storage makes the
helper return `"unknown"` and the save goes on, so a junk key is replaced, as today, never thrown on.

## 9. The UI

**The banner.** Drawn where the failed-save line is drawn (`importIssuesHtml` for a sheet and a draft, `renderTable` for a
table), above everything else on the page, on every tab and step, until an exit. `role="alert"`, so a screen reader hears it
once when it appears. It reuses the `.import-issues` box and the `.btn` classes; markup is the builder's.

Copy, **tool voice** (the player is stuck), drafted, **for the voice pass**:

| State | Line | Buttons |
|---|---|---|
| Character, changed | **This character changed in another tab. Nothing here is being saved.** Then one of: *Loading it drops your last {n} changes here.* / *Loading it drops your changes here.* / *Nothing here has changed since, so loading it loses nothing.* | **Load the newer copy** (primary) · **Keep this tab's copy** |
| Table, changed | **This table changed in another tab. Nothing here is being saved.** Then the same second line | the same |
| Character, removed | **This character was removed in another tab. Nothing here is being saved.** | **Save it again** (primary) · **Go home** |
| Table, removed | **This table was removed in another tab. Nothing here is being saved.** | the same |

`{n}` is `lost`, with *change* for 1. The second line picks: `lost > 0` → the count; `lost === 0` and the copy differs →
*your changes here*; `lost === null` → *loses nothing*.

**Keep's ask** (`askFirst`, danger): title **Keep this tab's copy?**, text **The other tab's changes will be lost. Export them
first?** The plan's sketch has Export in the same box; `askFirst` has two buttons, so this is `guardReplace`'s pattern
(Decision 128): **Export the other copy first** · **Keep this tab's copy** (danger) · **Cancel**. *Export the other copy
first* exports what's stored, marks it exported, then keeps.

**Where things land.** Nothing a press does is stored except the write it allows.

| Press or event | Stored after | Page after | Focus after |
|---|---|---|---|
| Another tab writes (event or found at a save) | unchanged | this page, banner above | where it was (`keepPlace`) |
| Any press while stale | unchanged | this page, banner still there, `lost` recounted on the next draw | where the press leaves it, as today |
| **Load the newer copy** | unchanged | the stored copy, same tab of the sheet (a draft: its stored step) | the page's `h1` |
| **Keep this tab's copy** → Keep | this tab's copy, `changed` later | this page, no banner | the page's `h1` |
| Keep → **Export the other copy first** | the stored copy marked exported, then this tab's copy over it | as Keep, and a download | the page's `h1` |
| Keep → **Cancel** | unchanged | banner still there | **Keep this tab's copy** (the modal's opener) |
| **Save it again** | this tab's copy, `exported: null` | this page, no banner | the page's `h1` |
| **Go home** | unchanged | Home | as Home today |
| Menu **Export** while stale (TQ8 (a)) | unchanged (no `exported` move) | this page, banner still there, a download | as today |
| On Home, another tab adds or removes a character, table or pack | — | Home, redrawn | the same control if it's still there (`keepPlace`), else as Home today |
| Open on a card whose character was removed since Home drew | — | Home, redrawn, *"That character isn't in this browser any more."* | as Home today |

## 10. Worked examples, as named tests

In a new file, **`tests/smoke-two-tabs.test.mjs`**. **No area run picks it up by its name**: `tools/test-run.mjs` ~32–34 lists
`smoke-sheet-*`, `smoke-table-*` and `smoke-wizard*`, `smoke-roster`, `smoke-readout`. Add `"smoke-two-tabs"` to `wizard`'s list,
beside `smoke-roster` (the roster's other tests), and run `npm run test:time` once it's written so CI's shards count it. A helper there, `otherTab(app, key, edit)`, plays the
other tab: reads the entry from this window's storage, applies `edit`, moves `changed` a minute on, writes it back, and returns
the string; `otherTab.event(app, key, oldValue, newValue)` dispatches the `StorageEvent`. Each fails on `main` (the pre-flight's
probes are 1, 3 and 6) unless it says otherwise.

1. **"T1: a press in a tab holding an older copy writes nothing, and says so"**: Mara open; `otherTab` sets `notes`; this tab
   commits one change. The stored notes are the other tab's; `#main` shows *changed in another tab*; `app.errors` is empty.
2. **"T1: the event raises the banner before anything is pressed"**: as 1, with `otherTab.event` instead of a commit. The banner
   is there and nothing was written. *Passes on `main` only in that nothing writes; the banner assertion fails.*
3. **"T1: Load the newer copy opens the other tab's character on the same tab"**: stale on Skills; Load. The page is Skills,
   `S.ch.notes` is the other tab's, no banner, focus on the `h1`, and a commit now saves.
4. **"T1: an export or a tab change in the other tab stales nothing"**: `otherTab` moves only `exported`, then only `section`
   (both with `changed` unchanged, so the helper takes an option not to move it); events dispatched; then a commit here saves
   and no banner. *Passes on `main` (nothing stales there); it's the guard against the raw-string compare, so it's mutation-tested.*
5. **"T1: Keep this tab's copy asks, then writes over the other with a later changed"**: Keep, Cancel → banner stays, focus on
   Keep; Keep, Keep → stored is this tab's, its `changed` later than the other's, Home shows *Changes not exported yet*.
6. **"T1: Remove in another tab isn't undone by a press here"**: key removed, commit here: the key is still gone, the removed
   banner shows; **Save it again** writes it back with `exported: null`; on a second run, **Go home** leaves it gone.
7. **"T1: Export from a stale tab downloads, and marks nothing exported"**: stale; the menu's Export (with `withDownloads`). A
   download happened; the stored `exported` is what it was.
8. **"T1: a table gets the same guard"**: 1, 3 and 6 on a table (`saveTable`), with the table's wording.
9. **"T1: a seat's copy on a table draws no character banner"**: a table with a seat, and a stale state raised on the open
   table; the read-only seat page shows the table's banner once and no character banner. *May pass on `main`; it pins the
   id-keying.*
10. **"T1: Home redraws when another tab adds or removes a character, a table or a pack"**: Home open; write a character key,
    dispatch: the card shows. Remove it, dispatch: it goes. The same for a table and a pack.
11. **"T1: Open on a card removed since Home drew says so"**: Home drawn, key removed with no event, Open: Home again, the notice.
12. **"T1: a draft gets the same guard"** (TQ2): a draft in the wizard, `otherTab` changes its name, a step's change here: no
    write, the banner on the step.
13. **"T1: with storage that throws, nothing is stale or removed"**: `Storage.prototype.getItem` throws (as the failed-save test
    stubs `setItem`); a commit and a dispatched event raise no banner; the failed-save line shows as today.
14. **"T1: a draft locked in another tab loads as a sheet"**: a draft; `otherTab` locks it (`creation.locked`); Load: the sheet.

**Real Chromium** (in `phone-check`, not in `verify`; run by hand and by the review): one context, two pages on the built file
from `file://`, both on Mara's sheet. Commit in page A (through `page.evaluate`): page B shows the banner **without** a press.
Then a press in B: A's entry unchanged. Print one line, *Two tabs: the other tab is told*, or fail the run.

## 11. Tests beyond the examples

- **Mutation-test** (`CLAUDE.md`, *Verify*), each against the built fix, and check for a second path that already covers the line:
  - drop the save-time check, keep the listener → 1 fails (the event alone mustn't be the guarantee);
  - compare the stored raw string instead of `changed` → 4 fails;
  - drop the `"moved"` branch → a test where the other tab writes the same `ch` with a later `changed` and this tab then saves:
    its `changed` must be later than the other's (141: forward only). Add it to 4 as a second part;
  - make a throwing read return `"removed"` → 13 fails;
  - drop the `markExported` guard → 7 fails;
  - drop the `renderMain()` in `markStale` → a variant of 1 through `update(false)` (Notes typing) fails: the banner must show
    without a further press. Add it to 1.
  - `openEntry` back to `e.ch` → 11 fails, and a variant: Home drawn, `otherTab` writes with no event, Open → the page holds the
    other tab's copy.
- **Hostile** (`hostile.test.mjs`): an entry in storage with `changed: {"x":1}`, `ch: "junk"`, and a key whose value isn't
  JSON, each for a character and a table, with the tab open on that id. A commit and an event: no throw, `app.errors` empty.
- **Voice** (`voice.test.mjs`): the new strings are in `src/ui/`, so its existing scans read them. Nothing new to add unless it
  flags one.
- **Engine:** untouched; `engine.test.mjs`'s guards must still pass.

## 12. Steps

1. Baseline: `git submodule update --init private`, `npm ci` if needed, `npm run test:fast`.
2. Write §10's tests and the `otherTab` helper, and add the file to `test-run.mjs`'s `wizard` list; run them on `main`'s code
   and record which fail (all but 4 and 9; 2 in part).
3. `freshness`, `stale`, `markStale` and the guarded read in `shared.js`; `saveChar` calls them. `npm run test:fast`,
   `npm run test:sheet`, `npm run test:wizard`.
4. `saveTable` through the same helper. `npm run test:table`.
5. The banner in `importIssuesHtml` and `renderTable`; the exits; Keep's ask. `test:sheet`, `test:table`.
6. The listener in `boot()`; Home's redraw; `openEntry`'s fresh read; the `markExported` guards. All three area runs.
7. The hostile rows; the mutation tests (§11), each mutant saved and copied back, never `git checkout` on an edited file.
8. The Chromium check in `phone-check`; `npm run phone-check` prints *Every width fits* and the two-tabs line.
9. The dev preview (`shadows-dev-preview`): two tabs of the preview on one character (seed one per `CLAUDE.md`'s samples line,
   or make one), play in one, look at the other; Load; Keep; Remove in one. Then the same on *Dead Air*.
10. Close-out (§14). Full `npm run verify`, its output to a file, and the exit code recorded.

## 13. Stop and ask

- **Stop** if:
  - the check needs a field written into a character or a table (constraint 7), or a schema bump;
  - Chromium from `file://` doesn't fire `storage` between two pages. The save-time check still holds, so it isn't a failure of
    the order, but the plan's early warning claim needs Ken's word;
  - `saveChar` on *Dead Air*'s biggest table, timed before and after (`performance.now()` around 50 saves in the preview), is
    more than about twice as slow on the common path. The `raw` compare is meant to make it free;
  - `keepPlace` loses focus from a field on the stale redraw (TQ9's default rests on it);
  - any existing test fails that isn't in the list below.
- **Expected, not stops:** the CHANGELOG and version literals the minor bump moves (`docs.test.mjs` checks them); the ledger's
  and INDEX's new lines and marks; `tests/timings.json` and `tools/test-run.mjs`'s `wizard` list taking the new file.
  **No existing test is expected to break**: none writes the same entry from outside a tab (`grep -n "setItem" tests/smoke-*.mjs`
  finds only seeding before boot and the failed-save stub). If one does, it's a stop.

## 14. Close-out

The `close-the-session` skill for **Rule or shape**:
- `CHANGELOG.md` under the renamed `## [Unreleased] — app 0.82.0` (or the open heading), *Character sheet*: "**Two tabs on one
  character no longer overwrite each other.** If a character changes in another tab, this one stops saving and tells you, with a
  button to load the newer copy or keep the one you're looking at." And under *GM mode*: "**The same goes for a table** open in
  two tabs." Drafted for the voice pass (TQ3: no warning line). Then `npm run changelog`.
- Decision **N** with its INDEX line and the marks on 141 and 171 (§3). A log entry in `docs/log/2026.md` (141's and 212's
  *Revisit if* met; the pre-flight's three probes as the "before"). A row in `docs/log/shipped.md`.
- **W38** moves to `log/wishes-granted.md`; the plan's T1 row reads built; STATE §5 loses the plan's TQ1–TQ7 from *Ken alone*
  and names T2 as next.
- `CLAUDE.md`'s *Where things live* gains nothing (no new tool file: the Chromium check is in `phone-check`).

**PR title:** `T1: two tabs on one character or table stop saving and say so (W38; Decision N)`. **PR body:** the template's
sections, plus **New strings** (each as it renders, for the voice pass), **phone-check** (its last lines), **Timing** (the
before/after of step 13's probe), and **Where the order didn't fit**.

**Review checklist:**
- §1's checks, in the dev preview with two real tabs on one character and on *Dead Air*: play in one, the other's banner, both
  exits, Remove, Export from the stale tab and Home's *Changes not exported yet* after it.
- Done-when 4 in real tabs: export, and move between sheet tabs, in A; B never stales.
- The save-time check is the guarantee: with the listener commented out, 1, 3, 5, 6 still pass (only 2 and 10 fail).
- No copy of the check in `gm.js` (`grep -n "freshness\|markStale" src/ui/gm.js` shows calls only).
- `stale` is never written into a character or table (`grep` the writers; `writtenInCharacter()` in smokekit).
- Storage that throws: the app behaves as on `main`.
- The focus column of §9's table, pressed.
- `npm run phone-check`'s two-tabs line, run from `file://`.
- The changelog lines' and the banner's voice.

## 15. Handing it over

The builder and reviewer prompts are in `WORK-ORDERS.md`, with this order's path. Its own traps:
- **The save-time check is the guarantee; the event is only early.** Build and test the check first, with no listener. A tab
  the browser throttled never hears the event.
- **Compare `changed`, never the stored string.** Every `update()` rewrites the entry's `section`, and an export rewrites
  `exported`, with no play in either. The raw string is only a fast "nothing moved" check.
- **A throwing read is "unknown", never "removed".** `readEntry` returns `null` for both; a helper that reuses it tells a
  player with blocked storage that their character was removed.
- **The baseline must be the copy the tab opened.** `openEntry` opens Home's drawn copy today; read the entry fresh.
- **A refused save must still draw the banner on `update(false)`.** Typing in Notes skips `renderMain()`.
- **`markExported` is a reader too.** A stale tab's export must not mark the other tab's play exported.
- **One helper, two callers.** `gm.js` calls into `shared.js`; it doesn't get its own copy.
- **Take the app version and N at build** from `origin/main`.
