# Work order T3: Make a copy

**Plan:** [`../two-tabs-one-character.md`](../two-tabs-one-character.md), session T3 (§3c). **The ask:** W122 (Claude, from
P13). TQ6 was answered on its default, 2026-11-27: "Exact copy, draft later" (the draft copy is W181). TQ7 was answered
on its default: no Copy on a table.
**Status:** **drafted 2026-11-30** by Claude (Opus, T2's reviewer), at Ken's request through the conductor. **Approved by Ken
2026-11-30**, in the conductor session ("Approve"): TQ13 (a) "<name> (copy)"; TQ14 (a) "Opens the copy".
**Branch:** from `main`; PR to `main`. Nothing ships switched off.
**Runs beside:** nothing. It is the plan's last session.

**Pre-flight** at `ae57322` (`main`, after #420, T2). Probed in jsdom and through `loadEngine()` with Ken's refreshed test
characters (`tests/TestCharacters/`, gitignored: five locked characters, four with audit trails of 2–14 entries) and Dead
Air's five seated characters (`samples/dead-air.shadows-table.json`).
- **Home's row today** is Open sheet (or Resume draft), Export and Remove (`wizard.js` ~865–880). No test counts its
  buttons: the readers are `[data-open]`, `[data-exportchar]`, `[data-remove]` and `.roster-name` by selector. `.roster-actions`
  wraps (`shadows.css` ~1517), so a fourth button wraps at phone width rather than overflowing.
- **The audit trail lives in the character** (`ch.audit`). No computed value reads it: only undo (`undoLastAction`, engine
  ~5770), the Activity log (`sheet.js` ~2123), the undo toast and T1's lost-change count do. Admin already offers *Clear the
  activity log*, which empties it and promises "No character values change" (`sheet.js` ~4321). So a character with an
  empty trail is a state the app already makes.
- **A copy changes nothing but its identity.** In a scratch tree, each of the ten characters was copied as §8 says (a new
  TAG, `created` and `updated`, `audit: []`), and every one-argument engine reader (142) was run on the original and on the
  copy, with the name held the same. The only readers that moved read the TAG, the audit trail or a fresh random id:
  `fileTag`, `migrate` (its output carries the TAG), `undoLastAction`, `newPoolId`, `newTable`, `migratePack`. The other 136
  gave identical output on all ten.
- **T2's lookup never adopts a copy.** For all ten, `untaggedMatch(the original with its id deleted, [the copy])` is
  `null`. Two things keep it out: the copy's `created` is new, and its name has " (copy)". Either one alone is enough.
  §10.6 tests the `created` part alone by renaming the copy back, so the name can't mask it.
- **Nothing else in storage is keyed by a character's TAG.** The only keys under a TAG are `shadows.char.v1.<TAG>` itself.
  Seats (`t.players[].seats[].tag`) and copies (`t.copies`) are in the table's own entry, and T1's stale state is page
  state. A copy's new key touches none of them.
- **Home draws a copy of the entry, not the stored one.** `renderHome`'s `byId` hands each button the entry Home read
  when it drew. T1 (Decision 325) made Open read the stored entry instead (`openEntry`, ~883). Copy must do the same, or
  a copy made after another tab played would leave that play out (§8, §10.5).
- **Export's file name** is the name with every character but letters, digits, `-` and spaces dropped, and spaces turned
  to `_` (`app.js` ~248). "Mara Vance (copy)" exports as `Mara_Vance_copy.shadows.json`, so it doesn't overwrite the
  original's file in the downloads folder.
- **"Copy" already means something in GM mode**: a seat's copy, the last file imported for a seat (Decision 254). The
  older-copy ask uses the word too ("Open an older copy of…"). TQ13 weighs the name with that in mind.

### Carried over from T2 (PR #420)

**The order's misses**, and what T3 does about each:
- **It didn't cover the mirror of its own TQ12**: an old file imported first, then a pre-T2 re-export with its own TAG,
  makes two copies with no ask. Ken: "Wishlist it". It's **W182**, and not T3's. In T3's area, the pre-flight confirms
  that Copy's fresh `created` keeps a copy out of `untaggedMatch` (above). §10.6 pins it with the name the same, so the name
  can't be the only thing keeping it out.
- **Its decision draft ran over the ledger's 350-word cap** (`docs.test.mjs`, `decisionWords`). One *Rejected* bullet was
  cut at build. **T3's draft (§3) was measured with the same function: 298 words**, so the builder pastes it whole.
- **Its code sketch called a predicate after the call that changes its input.** §8 had Home's Import read
  `fileTag(raw)` after `migrate(raw)` had already written the TAG into `raw`. The builder caught it and read a copy taken
  first (`asRead`). **T3:** §8's sketch reads the stored entry before anything writes, and copies it with `clone()` before
  `copyCharacter` touches it.

**The build's misses:**
- **The GM half of the dev preview was skipped** until the conductor sent it back. **T3:** §12.7 names every path the
  review checklist expects, including the GM one. The PR lists each path with what it showed.
- **Home's Import copied with `JSON.parse(JSON.stringify(…))`** where `shared.js` already has `clone()`. It was fixed in
  review (`ae3f5e5`). **T3:** use `clone()` for every copy in the UI.

**Both:**
- **`tests/timings.json` covers `smoke-two-tabs`** (83.3 s), re-timed in T2. T3 adds no test file, so there is nothing to
  re-time unless a run's shard balance moves.
- **The `smoke-readout` I4 flake** didn't show in T2's review: its full `npm run verify` on `d82b7b8` passed all 2252.
  If it fails in T3's verify, re-run it alone and say so in the PR.

## 1. Goal and Done when

**Goal.** A player can make a second character from one they have, play and all, in one press. The copy is a new
character with its own TAG and no history, and the original is untouched.

**Done when** (Ken's refreshed Dax is the example; the tests build their own characters):
1. Home's card for Dax has **Copy**. Pressing it opens *Dax Harlan (copy)* on the sheet, on the tab Dax's entry was on,
   and Home then lists two characters.
2. The copy's TAG is new and valid, its `created` and `updated` are now, its audit trail is empty, and its sheet otherwise
   reads exactly as Dax's: stats, damage, LUCK, Çredits, IP, Milestones, notes, loadout and session log.
3. Undo in the copy says there's nothing to undo, and nothing done in the copy reaches Dax's entry. Remove on either one
   leaves the other.
4. A draft copies as a draft, and opens on the same wizard step.
5. Copy reads the stored entry: play another tab saved after Home was drawn is in the copy.
6. A browser that can't save the copy says so, and stays on Home with nothing added.
7. Dax's old id-less file, imported again after Dax was removed, is never read as the copy, even with the copy renamed
   back to "Dax Harlan".

## 2. Tier, versions, numbers

**Rule or shape** (the plan's T3 row): Home gains a control, and what a copy keeps and drops is a choice someone could
have made otherwise (W122 says so).
- **App:** a **minor**: a new capability. `main` is `0.82.1` under `[Unreleased]`, so `npm run bump -- 0.83.0` renames
  the heading, as of this draft. Take the number from `origin/main` at build.
- **Character schema:** **none**. A copy is an ordinary character in an ordinary entry.
- **Game data, table schema, pack schema:** none.
- **Decisions:** one, **N** (the next free number on `origin/main` when built; 327 as of this draft). §3.
- **Flags:** none.

## 3. The decision, drafted

Paste it as it is, filling in **N** and *Built*. The bracketed name and landing follow TQ13 and TQ14. If Ken picks
another option, replace the bracket's words with that option's and re-measure the entry. It is 298 words by
`docs.test.mjs`'s `decisionWords` with the defaults, under the cap of 350.

```
N. **Home's Copy makes a new character from one you have: the same sheet and play, with a new TAG, a new created and no history.**
   *<build date> · Ken + Claude · Touches: Copy, Home, roster, rosterCardHtml, copyEntry, copyCharacter, meta.id, meta.created, meta.updated, audit, undo, identity.name, untaggedMatch, W122, W181, TQ6, TQ7, TQ13, TQ14*
   - **Decided:** Every character on Home has Copy. It reads the stored entry, and `Engine.copyCharacter` gives the same character with a new TAG, `created` and `updated` of now, an empty audit trail, and [the name "<name> (copy)"]. It is saved at once as its own entry, never exported, at the original's step or tab, and [opens]. The original isn't touched, and a seat that names it still does.
   - **Why:** a second Werewolf, or a variant of one, started from nothing (W122). The TAG is new because a TAG is issued once (128). The trail is empty so that the copy's Activity log and undo hold only what happened to the copy. The `created` is new so that 326's lookup by `created` and name never reads an old file as the copy.
   - **Rejected:**
     - A draft copy from the creation choices (TQ6 (c)): the sheet keeps no creation snapshot apart from play. It's W181.
     - Keeping the original's `created`: rename the copy back, and an old file's lookup could read it as the original.
     - Keeping the audit trail: undo in the copy would reach play from before the copy existed.
     - Copy on a table (TQ7): a table's sessions belong to one group.
   - **Replaces:** Decision 141 in part (Home's row is Open, Export, Copy and Remove).
   - **Revisit if:** W181 is built, or a GM asks to copy a table.
   - **Built:** app <version>, no schema move, PR #<n>, log <date> (T3).
```

**Supersession marks** (`CLAUDE.md`, *Decisions*):
- Decision **141**: `→ **Superseded in part by Decision N** — Home's row gains Copy, which adds an entry with a new TAG.`
  Its INDEX §3 line (under *Character file & migration*) gains `→ **superseded in part by N**`.
- Decision **128**: **not** superseded. "Never reissued" is what the copy's new TAG obeys; N cites it.
- Decision **124**: not touched. The copy's trail is empty, so there is nothing for undo's gate to read.
- Decision **326**: not touched. N cites it, because the copy's new `created` is what keeps the lookup off it.
- Decision **325**: not touched. Copy writes a new key, so no tab holds it yet. The open runs through `openEntry`, which
  takes T1's baseline as Open does.
- Decision **63** ("`migrate()` invents no timestamps"): not touched. `copyCharacter` stamps the time, as `newCharacter()`
  does, and `migrate()` still writes none.
- INDEX §3: N's own line, under *Character file & migration*, beside 141.

## 4. Questions for Ken

TQ6 and TQ7 are answered. The pre-flight raises two more:

| Id | Question | Default |
|---|---|---|
| **TQ13** | **The copy's name.** (a) "<name> (copy)". Copying a copy appends it again ("Mara (copy) (copy)"), and an unnamed character stays unnamed. (b) A number when the name is taken: "Mara (copy 2)". (c) The same name: the TAG tells the two apart | **(a).** It's what the plan drafted, and it's obvious on Home and in the export's file name (`Mara_copy.shadows.json`, so the original's file isn't overwritten). (b) is more code for a rare case, since the player renames a copy anyway. (c) leaves two identical cards, and exports to the same file name. One caution: in GM mode "copy" also means a seat's last-imported file. A copy imported onto a table shows on its card as "Mara (copy)" until the player renames it |
| **TQ14** | **Where Copy lands.** (a) It opens the copy where the original's entry was (the sheet tab, or the wizard step), and the toast says it's the copy. (b) It stays on Home, with the copy's card first and focused | **(a).** The plan's §3c: "Copy opens the new character, so the player sees which one they're in". The name in the header and the toast both say it. (b) is one more press to the thing the player made the copy for |

## 5. The assumption sweep

Every row was found by grepping its readers at `ae57322`. The greps were `roster-actions`, `data-remove`,
`data-exportchar`, `rosterCardHtml`, `openEntry(`, `byId`, `writeEntry(`, `savedChar(`, `\.audit\b`, `meta\.created`,
`meta\.updated`, `newIntakeId`, `untaggedMatch`, `localStorage\.setItem(` and `(copy)` over `src/`, and `roster-card`,
`data-remove`, `openEntry(` and `(copy)` over `tests/`.

| What | Today (where) | After |
|---|---|---|
| Home's card (`rosterCardHtml`, `wizard.js` ~865–880) | Open sheet / Resume draft, Export, Remove | **Copy** between Export and Remove, as `data-copychar="<TAG>"`. The card's tap still ignores its buttons (~946) |
| Home's binds (`renderHome`, ~942–946) | `byId` hands each button the entry Home drew | Copy is bound the same way, and **reads `savedChar(id)` again** (§8), as `openEntry` does since T1 |
| `openEntry` (~883–893) | reads the stored entry, migrates it, clears `lastSaved`, `untouched` and `stale`, and opens it | unchanged. Copy calls it with the new TAG once the entry is written. `section` is the original's, carried in the written entry |
| `writeEntry` (`shared.js` ~168) | `localStorage.setItem` the entry; throws when storage refuses | unchanged. Copy calls it with `changed` = the copy's `updated` and `exported` = `null`, inside `try` |
| `saveChar`, T1's `baselineOf` / `mayWrite` (`shared.js` ~182–278) | the first save after an open takes the stored entry as its baseline | unchanged. `openEntry` sets `lastSaved=null`, so the copy's first save baselines on the entry Copy just wrote |
| The `storage` listener (`onOtherTab`, `shared.js` ~1559) | another tab's Home redraws on a new key | unchanged. The copy appears on another tab's Home |
| `newIntakeId` / `newCharacter` (engine ~32, ~86) | the only sources of a random TAG and of a now `created` | unchanged. `copyCharacter` calls `newIntakeId()` |
| `ch.audit` readers: `undoLastAction` (~5770), the Activity log (`sheet.js` ~2123), the undo toast (`shared.js` ~431), T1's lost count (~219) | read the trail | unchanged. On a copy the trail is `[]`: *Undo* says there's nothing to undo, and the log is empty, as after *Clear the activity log* |
| `meta.created` readers (`untaggedMatch`, engine ~67; the T2 backfill ~6226) | match an old file by `created` and name | unchanged. **Read:** the copy's `created` is new, so it never matches (pre-flight) |
| `meta.updated` readers (`supersedes`, `_copyMs`, the older-copy ask) | compare copies of one TAG | unchanged. A copy shares no TAG with anything |
| `exportCharacter` (`app.js` ~245) | the file is named from the character's name | unchanged. "Mara (copy)" → `Mara_copy.shadows.json` |
| `askRemove` (`wizard.js` ~896) | `exported` null → "This browser holds the only copy of Mara" | unchanged. **Read:** a copy is never exported, so removing it warns that way. That's right: until it's exported, it is the only copy |
| `unexported` (`shared.js` ~309) | `!e.exported` → "Changes not exported yet" on the card | unchanged. The copy's card shows it at once |
| Seats and table copies (`t.players[].seats[].tag`, `t.copies`) | name a TAG | unchanged. Copy touches no table. A seat naming the original still names it (254) |
| `tests/` | nothing counts Home's buttons; `smoke-roster` reads them by selector; `smoke-table-frame` ~35 clicks the first `[data-remove]` | all pass as they are. `[data-copychar]` is a new selector |
| `docs/` | 141's *Decided* lists Open, Export and Remove; the plan's §3c; W122 | 141 marked (§3). W122 moves to `log/wishes-granted.md` at close-out. The plan's T3 row reads built |
| Player copy that names Home's row | none outside the changelog's history (`grep "Open, Export"` over `src/`, `README.md`, `ACCESSIBILITY.md`) | the new changelog line only |

## 6. Read first

`CLAUDE.md`: constraints 5, 6, 7 and 8; *Decisions*; the change tiers. SCHEMA §4: **141** (the roster), **128** (a TAG is
issued once), **124** (undo), **325** (two tabs: Open reads the stored entry), **326** (the lookup by `created` and name),
**254** (seats and a seat's copy). The plan, §3c and §5 (TQ6, TQ7).
`engine.js`: the TAG block (~13–86: `newIntakeId`, `untaggedMatch`, `newCharacter`), `undoLastAction` (~5770).
`shared.js`: the roster (~144–320: `readEntry`, `savedChar`, `writeEntry`, `saveChar`, `removeChar`, `rosterEntries`),
`clone` (~406), `notice`. `wizard.js`: `rosterCardHtml`, `openEntry`, `askRemove`, `renderHome`'s binds (~865–946).
Tests: `smoke-roster.test.mjs` (`card`, `entryOf`, `sheetHome`, `charKeys`), `smoke-two-tabs.test.mjs` (`otherTab`, for
writing "the other tab's" entry), `hostile.test.mjs` (`hostileCharacter`, `injected`).

## 7. Out of scope

- **A draft copy** from the creation choices: W181.
- **Copy on a table** (TQ7), and **Copy anywhere but Home**: not on the sheet's menu, and not on a seat's card.
- **Any change to the original**: nothing is written to its entry, and its `exported` doesn't move.
- **T2's mirror case** (W182).
- **Undoing a Copy.** It isn't in either character's trail. Remove clears a copy, and asks first, as for any character.

## 8. The shapes

Nothing stored changes shape.

**The engine** (`engine.js`, beside `newCharacter()`), exported:
```js
// Decision N: a copy of a character, the same sheet and play with a new identity. A new TAG (128: never reissued), a
// created and updated of now, and an empty trail (undo in the copy holds only the copy's own play). Total: any input is
// read through migrate() first.
function copyCharacter(ch){
  const c = migrate(JSON.parse(JSON.stringify(_isObj(ch) ? ch : {})));
  const now = new Date().toISOString();
  c.meta.id = newIntakeId(); c.meta.created = now; c.meta.updated = now;
  c.audit = [];
  const name = typeof c.identity.name==="string" ? c.identity.name.trim() : "";
  c.identity.name = name ? `${name} (copy)` : "";          // TQ13 (a)
  return c;
}
```
`_isObj` is the engine's own helper (check its name at build). `migrate()` throws on nothing it is given (constraint 8),
so `copyCharacter` doesn't either. Its result passes `migrate()` unchanged, apart from `schemaVersion`, which is already
current.

**The UI** (`wizard.js`, beside `openEntry`). It reads first and writes second, on a `clone()`:
```js
// Decision N: Copy reads what's stored now, not the copy Home drew (Decision 325), and opens the new character.
function copyEntry(drawn){
  const e=savedChar(drawn.id);
  if (!e){ notice("That character isn't in this browser any more."); renderHome(); return; }
  const c=Engine.copyCharacter(clone(e.ch)), id=c.meta.id;
  try{ writeEntry(id, c, e, c.meta.updated, null); }
  catch(err){ notice(COPY_FAILED); renderHome(); return; }      // nothing was written: Home as it was
  openEntry({ id }, e.section);                                    // TQ14 (a)
  notice(copied(c));
}
```
`writeEntry`'s `view` takes the original entry's `step`, `maxReached` and `section`, so a draft opens on its step and a
sheet on its tab. `openEntry` already reads the stored entry, migrates it, and resets `lastSaved`, `untouched` and `stale`.

## 9. The UI

**Home's card** gains one button, **Copy**, between Export and Remove, `btn sm` like its neighbours. There's no ask:
copying loses nothing.

**The two new strings** (tool voice, `VOICE-APP.md`; marked for the voice pass):
- After a copy, in the toast: *"This is Dax Harlan (copy). The original is still on Home."* An unnamed one: *"This is a
  copy. The original is still on Home."*
- When storage refuses it (`COPY_FAILED`): *"This browser couldn't save a copy. Export or remove a character to make
  room, then try again."* It matches the save-failure line's opening ("This browser couldn't save your last change").

**Where things land:**

| Press | Stored after | Page after | Focus after |
|---|---|---|---|
| Copy on a locked character | a new entry under a new TAG; the original's untouched | the copy's sheet, on the original's tab; the toast line | as Open sheet leaves it |
| Copy on a draft | a new draft entry | the wizard on the original's step | as Resume draft leaves it |
| Copy after the character was removed in another tab | nothing | Home, redrawn; *"That character isn't in this browser any more."* | as that line leaves it today |
| Copy when storage refuses the write | nothing | Home, redrawn; `COPY_FAILED` in the toast | the toast, as a refused save leaves it |
| Undo in the copy | nothing | the toast: nothing to undo | as today |
| Remove the copy | the copy's entry gone; the original's untouched | Home | as Remove leaves it |

**Phone width:** the four buttons wrap (`.roster-actions` is `flex-wrap`). `npm run phone-check` must still pass, and
the card's buttons must not run past the viewport (metrics, as `WORK-ORDERS.md` says, if the screenshot times out).

## 10. Worked examples, as named tests

Each test fails on `main`, because there is no Copy. The builder writes them first and shows them failing. Characters
are built from `named()` / `Engine.newCharacter()`, not Ken's files.

In **`tests/engine.test.mjs`** (`test:fast`):
1. **"N: copyCharacter gives a new TAG, created and updated, an empty trail and the name with (copy)"**: a locked
   character with play (damage, LUCK spent, notes, three audit entries). The copy's `meta.id` is a valid TAG and isn't
   the original's; `created` and `updated` are within the test's clock and differ from the original's; `audit` is `[]`;
   the name is `"Mara Vance (copy)"`. The original passed in is unchanged (`deepEqual` to a clone taken before).
2. **"N: a copy reads the same as its original"**: for a locked character and a draft, every reader the pre-flight
   compared (each one-argument engine export except those that read the TAG, the trail or make a random id) gives
   identical output for the original and for the copy with its name set back. *Builder: compute the list from `Engine`'s
   keys as the pre-flight did, and don't type it out (`WORK-ORDERS.md`: "a list the order writes by hand is a
   convenience").*
3. **"N: copyCharacter is total, and an unnamed character's copy stays unnamed"**: `null`, `5`, `"x"`, `[]`, `{}`,
   `{ meta:"x" }` each give a valid character with a valid TAG; `""` and `"   "` names stay `""`.

In **`tests/smoke-roster.test.mjs`** (`test:wizard`):

4. **"N: Copy on Home opens the copy, and Home lists both"**: Mara, locked, on Home with her entry's `section` at
   `"loadout"`. Press Copy. The sheet shows *Mara Vance (copy)* on Loadout, and the toast's line says it's the copy. Home
   then has two cards, Mara and Mara (copy), with the copy's marked *Changes not exported yet*. Mara's entry is unchanged,
   byte for byte. `app.errors` is empty.
5. **"N: Copy reads the stored entry, not the one Home drew"**: Home drawn with Mara, then her stored entry rewritten as
   another tab would (`otherTab`'s pattern, no event: a throttled tab), with new notes. Copy. The copy has the new notes.
   *Mutation: copy from `drawn.ch` → fails.*
6. **"N: an old file is never read as a copy, even one renamed back"**: Dax's id-less old file imported (stored under
   his derived TAG). Copy. Rename the copy to "Dax Harlan". Remove the original. Import the old file again: no ask, and
   Home has two cards, the copy untouched. *Mutation: keep the original's `created` in `copyCharacter` → the import is read
   as the copy (an ask or a silent replace) → fails.*
7. **"N: undo in a copy never reaches the original, and Remove of one leaves the other"**: copy Mara and take a hit in
   the copy. Undo twice: the hit goes, then the toast says there's nothing to undo. Mara's entry is unchanged. Remove the
   copy: Mara stays. Copy again, remove Mara: the copy stays.
8. **"N: a draft copies as a draft, on its step"**: a draft at the Skills step. Copy opens the wizard on Skills, named
   "<name> (copy)", and Home shows two drafts.
9. **"N: a copy the browser can't save adds nothing and says so"**: `localStorage.setItem` throws for the new key only.
   Copy: Home is redrawn with one card, and the toast holds `COPY_FAILED`. M1's lesson from T1: probe the failure path.

## 11. Tests beyond the examples

- **Mutation-test** (`CLAUDE.md`, *Verify*). Save each mutant, copy it in, then copy the fix back; never `git checkout`
  an edited file. Check each mutant for a second path that already covers its line:
  - reuse the original's TAG → 1 and 4 fail;
  - keep the trail → 1 and 7 fail;
  - keep `created` → 1 and 6 fail. Test 6 renames the copy back, so the name can't cover it;
  - copy from the drawn entry → 5 fails;
  - drop the `try` around `writeEntry` → 9 fails;
  - open the original, not the copy → 4 fails.
- **Hostile** (`hostile.test.mjs`): `hostileCharacter()` on Home, copied. The copy's name (payload + " (copy)") renders
  as text on Home, on the sheet and in the toast (`injected(app, …)` empty), and `app.errors` is empty. A 100,000-character
  name copies without a throw.
- **Totality:** test 3, and the engine's existing sweep over `migrate()` must still pass.
- **Voice:** two new strings. `voice.test.mjs` must still pass. They go to the voice pass (§14).

## 12. Steps

1. Baseline: `git submodule update --init private`, `npm ci` if needed, and `npm run test:fast`.
2. Write §10's tests. Run them on `main`'s code, and record that each fails for want of Copy.
3. `copyCharacter` in the engine. Run `npm run test:fast`.
4. `copyEntry`, Copy on Home's card, the two strings. Run `npm run test:wizard`.
5. The hostile row and the mutation tests (§11). Run `npm run test:fast` and `npm run test:wizard`.
6. `npm run phone-check`.
7. **The dev preview** (`shadows-dev-preview`). Copy Ken's refreshed test files into the worktree's gitignored
   `tests/TestCharacters/` (from `tests/TestCharacters/` in his main checkout), and don't commit them. Run **every** path
   below, and list each in the PR with what it showed:
   - **Home, a sheet:** import the refreshed Dax and open him on Loadout, then Home, then Copy. The copy opens on Loadout
     with the toast's line. Home has two cards. Take a hit in the copy and undo twice. Remove the copy: Dax stays.
   - **Home, a draft:** New character, go to the Skills step, then Home, then Copy. The wizard opens on Skills.
   - **Home, two tabs:** with Home open in a second tab of the preview, Copy in the first. The second tab's Home shows
     the copy without a reload (T1's listener).
   - **GM** (`?gm=on`): make a table, add a player, and seat the refreshed Dax. Then, on Home, Copy Dax. Open the table:
     the seat still reads Dax Harlan, with his TAG, and there's still one card. Home's table cards have no Copy.
   - **Phone width:** at 375 px, a card's four buttons wrap and nothing runs past the viewport.
8. Close-out (§14). Then the full `npm run verify`, with its output to a file and the exit code recorded.

## 13. Stop and ask

- **Stop** if:
  - a copy needs a field written into the character beyond `meta.id`, `meta.created`, `meta.updated`, `audit` and
    `identity.name`, or a schema bump;
  - any reader beyond the pre-flight's six moves between a character and its copy (test 2);
  - the original's entry changes in any way when it's copied;
  - an existing test fails that isn't in the list below.
- **Expected, not stops:**
  - the version literals and the CHANGELOG heading that the minor bump moves (`docs.test.mjs` checks them);
  - the ledger's and INDEX's new lines and the mark on 141.

## 14. Close-out

The `close-the-session` skill for **Rule or shape**:
- `CHANGELOG.md` under the renamed `## [Unreleased] — app 0.83.0` (or the open heading), under *Character sheet*:
  "**Copy a character.** Home's Copy makes a second character from one you have, play and all, with its own TAG. Nothing
  you do in the copy touches the original." Drafted for the voice pass. Then run `npm run changelog`.
- Decision **N** with its INDEX line, and the mark on 141. A log entry in `docs/log/2026.md`, and a row in
  `docs/log/shipped.md`.
- **W122** moves to `log/wishes-granted.md`. W181's *Goes with* still names W122, so that line stays. The plan's T3 row
  reads built, and the plan's status line says all three sessions are built. STATE §5 drops the plan from *Ken alone*.

**PR title:** `T3: Copy a character from Home (W122; Decision N)`. **PR body:** the template's sections, plus
**Before and after** (Home's row on `main` and on the PR), **Mutation tests** (each mutant and the tests it failed),
**The dev preview** (each path in §12.7 with what it showed), and **Where the order didn't fit**.

**Review checklist:**
- Copy reads the stored entry (`savedChar`), never the one Home drew. Test 5 covers it, so mutate it.
- The original's entry is byte-for-byte unchanged by a copy: read the raw string before and after, in the browser too.
- `copyCharacter` is the one place a copy is made. The UI doesn't set the TAG, the times or the trail itself.
- The copy's `created` is new. Test 6 renames the copy back, so the name can't be what keeps the lookup off it.
- The refused write leaves nothing behind and says so (test 9). Try it in the browser, by filling storage, if the
  harness can't.
- Every path in §12.7, the GM one included, run yourself.
- Both new strings and the changelog line, side by side with a rewrite for Ken, through the conductor.

## 15. Handing it over

The builder and reviewer prompts are in `WORK-ORDERS.md`, with this order's path. Its own traps:
- **Home's buttons get the drawn entry.** `byId` returns what Home read when it drew. Copy must call `savedChar` again,
  as `openEntry` does since T1, or another tab's play is left out of the copy.
- **Read, then write, on a clone.** Take the stored entry, `clone()` it, then copy. Never pass the stored object into
  anything that writes it (T2's `asRead` lesson).
- **`created` is new for a reason.** Keeping it looks harmless, since the name differs. But a player who renames the copy
  back gives T2's lookup two characters with one `created` and one name. Test 6 renames on purpose.
- **The failure path is a path.** `writeEntry` throws when storage is full. Copy must leave Home as it was and say so,
  not open "That character isn't in this browser any more." from `openEntry`.
- **Run the GM half of the preview** without being asked: a seat naming the original must still name it.
- **Take the app version and N at build** from `origin/main`.
