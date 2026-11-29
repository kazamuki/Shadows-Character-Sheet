# Work order T2: An old file keeps one TAG

**Plan:** [`../two-tabs-one-character.md`](../two-tabs-one-character.md), session T2 (§3b). **The ask:** W147 (Claude, from the
sheet critique with the TestCharacters). TQ5 was answered on its default, 2026-11-27: "TAG from its created date".
**Status:** **drafted 2026-11-28** by Claude (Opus, T1's reviewer), at Ken's request through the conductor. **Approved by Ken 2026-11-28**, in the conductor session ("Approve,
defaults"): TQ10 (a) the TAG from `created` and the trimmed name; TQ11 (a) a file with a valid `created` is seated; TQ12 (a)
the lookup by `created` and name. **TQ10 changes how TQ5's answer is built**: the pre-flight shows that the plan's rule as
written loses a character (below).
**Branch:** from `main`; PR to `main`. Nothing ships switched off.
**Runs beside:** nothing. T3 (Copy) follows.

**Pre-flight** at `f6179eb` (`main`, after #418, T1). Probed in jsdom through `tests/harness.mjs` with Ken's pre-refresh test
characters (`tests/TestCharacters/_pre-refresh-2026-11-11/` in his main checkout, gitignored). They are four id-less files at
schema 0.8 and Sigrun's 0.19 file with a TAG. Home's Import is `smokekit`'s `importFile`.
- **The bug is real.** On `main`, importing Dax's old file twice gives two Dax Harlans on Home, with no ask.
- **The plan's rule as written loses a character.** Dax, Juno and Wren were made by one script, and all three have the same
  `meta.created`, `2026-09-23T03:05:27.428Z`, to the millisecond. Kade's is `…27.426Z`. In a scratch worktree, the backfill
  was swapped for a hash of `created` alone, and the four files were imported in turn on an empty Home. Results:
  - **Juno silently replaced Dax.** They got the same TAG, and Juno's `updated` (`…27.471Z`) is later than Dax's (`…27.469Z`),
    so `supersedes` (`shared.js` ~1403) let it through.
  - Wren then asked *"Open an older copy of Juno Reyes?"*.
  - Home ended with two characters out of four.
  - With the hash taken over `created` **and the trimmed name**, the same run left four characters, no ask, and Dax imported
    twice left one. That is §8's rule and TQ10's default.
- **The plan's premise needs a correction.** It says "two different characters differ in `created` by at least a millisecond".
  That is true of characters made in the app, but not of files a script or a hand made. W147's own test files are the
  counter-example.
- **The refreshed test files are a second case the plan doesn't name.** Ken's current `tests/TestCharacters/` has the same
  four characters, re-exported 2026-11-12. Each has a random TAG (Dax is `TAG-SERS-5VDS-4TQR`) and the same `created` and name
  as its old id-less file. A player who opened their old file once has the same thing on Home: an entry under a random TAG.
  A derived TAG can never equal that random one, so the next import of the old file still adds a second Dax. TQ12 asks
  whether to match it.
- **A third reader refuses these files today.** `importSeat` (`engine.js` ~9042–9044, Decision 255) refuses a file with no
  TAG: *"Vex has no TAG yet. Open the file on Home, then export it again."* Its comment gives the reason: "A file with no TAG
  would be given a new one on every import, and seat twice." With a derived TAG that reason is gone for a file with a
  `created`. TQ11 asks whether to lift the refusal.
- **`meta.created` isn't checked by `migrate()`.** `_fillDefaults` runs without `meta` (`shape.meta` is deleted, ~5878), and
  nothing reads `created` after that. Whatever string the file holds stays: a junk one, a number, or nothing. The rule must
  check `created` itself (§8).
- **The derivation must never change once shipped.** A derived TAG is written into the roster key and into every later
  export. A different hash in a later version would make the same old file a different character again. The worked
  examples pin its output (§10.1).
- **Prototyped**, the name variant (`patch-t2.mjs`, in the reviewer's scratchpad), with the whole `npm test` run in a scratch
  worktree. §13 lists the breaks that run found.

### Carried over from T1 (PR #418)

**The order's misses**, and what T2 does about each:
- **Its sweep didn't grep the tests for direct calls** of the function it changed. `smoke-sheet-skills-effects` called
  `openEntry` twice with a hand-built entry, and the builder had to change both. **T2:** the sweep below greps `tests/` for
  every direct call of `migrate`, `importSeat`, `supersedes` and `guardReplace`, and for every `delete …meta.id`.
- **It missed the table Open twin**: Open on a table read the roster's copy as well. **T2:** every reader of an id-less file
  has a row of its own. That is Home's Import, a seat's import, the 0.27 slots, the copies gate and the replace guard.
- **It left `smoke-two-tabs` out of the area-run list.** **T2:** T2 adds no test file. Its tests go into `engine.test.mjs`
  (the `test:fast` run), `smoke-roster` (the `wizard` run), `smoke-table-seats` (the `table` run) and `hostile.test.mjs`.
  The PR names which run runs each.

**The build's misses** (M1: a failed first write read as *removed*; M2: the lost-change count froze; S1: the stale reason
was never re-read; S2: the caret reset to 0) were all fixed in #418. **T2 inherits none of them.** The lesson carried is
M1's: probe the failure path, not just the happy one. Here that means a file with no `created`, a junk `created`, and a
`created` with no name. §10 has a test for each.

**Both still to do:**
- **`npm run test:time` never ran**, so `tests/timings.json` has no entry for `smoke-two-tabs`, and CI weighs it as 60 s.
  **T2 takes it on.** It runs `npm run test:time` once at close-out and commits the new `timings.json`. Cost: one run in the
  background. Without it, shard balance drifts with every new file.
- **The `smoke-readout` I4 flake** under load fails on `main` too, and it has nothing to do with T2's area. **T2 leaves it.**
  It's a Fix of its own: a named finding, done by whoever picks it up. If it fails in T2's verify, re-run it alone and note
  it in the PR, as T1's review did.

## 1. Goal and Done when

**Goal.** The same old file always opens as the same character, so importing it again updates the copy you have instead of
adding another. Two different old characters never merge, even when a script made them in the same millisecond.

**Done when** (Ken's pre-refresh test files are the examples; the tests build equivalent files and don't read his):
1. Dax's id-less file, migrated twice, gives the same TAG both times: **`TAG-YJ2C-K2VJ-5CCR`** (§10.1).
2. On Home, importing Dax's old file twice leaves one Dax, with no ask.
3. Dax, Juno and Wren (one `created`) and Kade imported in turn leave four characters, with no ask.
4. A file whose `created` is missing, junk, or not the app's own ISO shape still gets a random TAG each time, as today.
5. *(TQ11)* A GM imports Dax's old file onto a player: it's seated. Importing it again says it's the same copy.
6. *(TQ12)* With the refreshed Dax (a random TAG) on Home, importing his old id-less file asks *"Open an older copy of Dax
   Harlan?"*, and no second Dax is added. On a table, the same file onto a player who has the refreshed Dax seated gets the
   seat's older-copy ask, and no second seat.
7. Hostile `created` and `name` values never throw, and never produce anything but a valid TAG.

## 2. Tier, versions, numbers

**Rule or shape** (the plan's T2 row): `migrate()`'s backfill rule changes. That rule is in Decision 133, and someone could
reasonably have chosen otherwise (§4 of the plan).
- **App:** a **patch**: a player can see the difference (no more doubles), and nothing is a new capability. `main` is
  `0.82.0` under `[Unreleased]`, so `npm run bump -- 0.82.1` renames the heading, as of this draft. Take the number from
  `origin/main` at build.
- **Character schema:** **none**. The saved shape doesn't move. A derived TAG is an ordinary TAG in the same field, and the
  backfill is already unconditional (it isn't gated on `_schemaBefore`), so no migrate step is added.
- **Game data, table schema, pack schema:** none.
- **Decisions:** one, **N** (the next free number on `origin/main` when built; 326 as of this draft). §3.
- **Flags:** none.

## 3. The decision, drafted

Paste it as it is, filling in **N** and *Built*, then add the supersession marks below it. The bracketed clauses go in only if
Ken takes TQ11's or TQ12's default. Without them, cut the clause and its *Touches* names.

```
N. **A character file with no TAG gets one derived from when it was made and its name, so the same old file is always the same character.**
   *<build date> · Ken + Claude · Touches: meta.id, meta.created, identity.name, migrate, newIntakeId, TAG, importSeat, Import, Home, roster, supersedes, guardReplace, untaggedMatch, W147, TQ5, TQ10, TQ11, TQ12*
   - **Decided:** When a file's `meta.id` is neither a TAG nor an `NCR-` number, and its `meta.created` is an ISO time in the app's own shape, `migrate()` gives it the TAG hashed from that time and its trimmed name. It's an ordinary TAG from then on. Any other file still gets a random TAG. [A seat's import takes such a file instead of refusing it.] [An untagged file whose `created` and name match a character already on Home, or already seated, is read as that character, so the older-copy ask decides.]
   - **Why:** a file from before TAGs got a new random TAG on every load, so importing it twice made two characters (W147). The time alone isn't enough: a script made three of the test characters in one millisecond, and a hash of the time alone silently replaced one with another. The name tells them apart. A rename can't break the match, because the old file never changes again.
   - **Rejected:**
     - The time alone (the plan's sketch): one character silently replaced another (the T2 pre-flight).
     - Asking on import whenever a name and a time match (W147's sketch, TQ5 (b)): it asks a question the data can answer.
     - Matching by name alone (128's rejection): two players can share a name. A match to the millisecond can't be shared.
     - Leaving it: the files affected are the playtesters' own.
   - **Replaces:** Decision 133 in part ("anything else invalid still gets a fresh TAG": not when it has a `created`) [and 255 in part (a file with no TAG is seated, not refused)].
   - **Revisit if:** two different characters are found with one name and one `created`, or the hash has to change (it can't without making old files new characters again).
   - **Built:** app <version>, no schema move, PR #<n>, log <date> (T2).
```

**Supersession marks** (`CLAUDE.md`, *Decisions*):
- Decision **133**: `→ **Superseded in part by Decision N** — a file with no TAG and a valid created gets a TAG derived from it and its name, not a random one.`
  Its INDEX §3 line (under *Character file & migration*) gains `→ **superseded in part by N**`.
- Decision **255** *(only if TQ11 (a))*: `→ **Superseded in part by Decision N** — a file with no TAG but a valid created is seated, not refused.`
  Its INDEX line likewise.
- Decision **128**: **not** superseded. Its *Rejected* name match is answered, not reopened. A match here needs the
  millisecond too, so two players' Maras never meet, and N's *Rejected* says so. (Search before you propose: 128 is cited,
  not reopened.)
- Decision **63** ("`migrate()` invents no timestamps"): not touched. `created` is read, never written.
- INDEX §3: N's own line, under *Character file & migration*, beside 133.

## 4. Questions for Ken

TQ5 is answered: "TAG from its created date". The pre-flight raises three more:

| Id | Question | Default |
|---|---|---|
| **TQ10** | **What the TAG is derived from.** (a) `created` and the trimmed name. (b) `created` alone, as TQ5 is worded | **(a).** (b) silently replaced Dax with Juno in the prototype: three of the test characters share one `created`. With the name added, the same file still always gets the same TAG, and the old file never changes, so a rename can't break the match. Every collision under (a) is also one under (b), so (a) only removes failures |
| **TQ11** | **A seat's import of an old file.** (a) A file with no TAG and a valid `created` is seated with its derived TAG; a file with neither is still refused, with today's line. (b) Keep refusing every file with no TAG | **(a).** The refusal's own reason ("a new one on every import, and seat twice") is gone. The GM's seat and the player's Home then agree on one TAG for the same old file, so a later export from either updates the other |
| **TQ12** | **An old file whose character is already in the browser under another TAG** (opened before T2, or re-exported since, like the refreshed test files). (a) Import looks for a character on Home, or a seat's copy on the table, with the same `created` and name, and reads the file as that one, so the older-copy ask decides. The most recently changed wins if there are two. (b) No lookup: the derived TAG is new, so the player gets one more copy, and Remove clears it | **(a).** Without it, every playtester who opened their old file before T2 gets one more double on the next import, and that is the case W147 is about. One engine helper serves both Home and the seat, and the ask (Decision 141) protects the play in the newer copy |

## 5. The assumption sweep

Every row was found by grepping its readers at `f6179eb`. The greps were `meta\.id`, `isIntakeId`, `newIntakeId`,
`OLD_INTAKE_RE`, `meta\.created`, `importSeat(`, `supersedes(`, `guardReplace(` and `migrate(` over `src/`, and
`delete .*meta\.id`, `no TAG yet`, `importSeat(` and `openEntry(` over `tests/`.

| What | Today (where) | After |
|---|---|---|
| The backfill (`engine.js` ~6172–6174) | an `NCR-` number keeps its twelve characters; anything else that isn't a TAG gets `newIntakeId()` | the `NCR-` step is unchanged. Not a TAG: if `meta.created` passes §8's check, the TAG comes from `tagFromMade(created, name)`; else `newIntakeId()` as today |
| `newIntakeId()` / `randomChars` (~27–36) | the only source of a TAG | unchanged; still used by `newCharacter()` and the fallback |
| `newCharacter()` (~40) | stamps a random TAG and `created` | unchanged. A new character never takes a derived TAG |
| `meta.created` | stored by `newCharacter()`, never checked by `migrate()` (`_fillDefaults` skips `meta`) | still never written by `migrate()` (Decision 63). **Read** by the backfill, by its own check (§8) |
| `identity.name` | any value after `_fillDefaults` | read as the trimmed string when it's a string, else `""`. Not written |
| Home's Import (`wizard.js` ~952–985) | `migrate(raw)`, then `savedChar(id)` and `guardReplace` | the same, so a re-import finds its derived entry. *(TQ12)* If the file had no TAG and nothing is stored under its derived TAG, `untaggedMatch(raw, roster)` looks for a stored character first; a hit sets `c.meta.id` to that TAG before `savedChar` |
| `supersedes` (`shared.js` ~1403) / `guardReplace` (~1411) | same TAG and `updated` not older → no ask | unchanged. **Read:** this is what makes a re-import silent, and what made the time-alone hash lose Dax. A derived match goes through it like any other |
| `migrateLegacySlots` (`shared.js` ~313) | a 0.27 slot's character, migrated, keyed by its TAG | unchanged. An id-less character in an old slot now gets its derived TAG instead of a random one. Both happen once, since the slot is removed after the write |
| `rosterEntries`, `readEntry`, `savedChar` | keyed by TAG; every stored entry has one | unchanged. A stored entry never reaches the backfill, because its id is valid |
| `importSeat` (`engine.js` ~9030–9046, Decision 255) | refuses a file whose raw `meta.id` is neither TAG nor `NCR-` | *(TQ11)* the refusal is kept only for a file with no valid `created`, using the same check as the backfill (one predicate, not a copy). *(TQ12)* a file with no TAG, nothing seated under its derived TAG, and a seat's copy matching its `created` and name, is read as that seat's TAG |
| Home's Import of a seat (`gm.js` ~4959–4975) | calls `importSeat`, writes its notice | unchanged: the engine decides |
| The copies gate `_copies` (`engine.js` ~8955–8965) | `migrate(x.character)`; a copy whose TAG isn't the key it's under is dropped | unchanged. **Read:** a stored copy always has its TAG, so it never reaches the backfill. A hostile copy with no id and a key equal to its derived TAG is now kept, but a hostile file can already write the TAG itself, so nothing new is opened (§11) |
| `buildExport`, `exportCharacter` | write `meta.id` as it is | unchanged. A derived TAG is exported like any other |
| The TAG's display (`tagNumber`, `tagBars`, `intakeBarsSvg`) | read a TAG | unchanged. A derived TAG is in the same alphabet and shape, and `tagBars` takes any TAG |
| Copy that names the rule | engine comment ~6165–6171 ("Anything else in the field … is replaced, not trusted"); `importSeat`'s comment ~9042 and its refusal line | the backfill's comment says what's derived and why. *(TQ11)* `importSeat`'s comment says the refusal is for a file with no `created`. The refusal line itself is unchanged, since it still shows for that file |
| `tests/engine.test.mjs` *"B18: migrate() gives an older file a TAG…"* (~2631) | `delete old.meta.id`; a junk-id loop asserts only `isIntakeId` | passes as it is (the prototype). It gains no assertion; §10's tests are new |
| `tests/engine.test.mjs` *"B18: every character has a TAG… no two match"* (~2623) | 2000 `newCharacter()` TAGs, all different | passes: `newCharacter()` is unchanged |
| `tests/engine.test.mjs` *"255: a file with no TAG is refused…"* (~11816) | `seatFile` with `meta.id` deleted, refused | *(TQ11)* **breaks, as expected**: `seatFile` has a valid `created`. It's rewritten to assert the file is seated (and the same file again is *same*), and a second file with `created` deleted is still refused with today's line |
| `tests/smoke-table-seats.test.mjs` *"255: a batch that seats two…"* (~337) | `charFile` with `meta.id` deleted, *"Vex has no TAG yet"* in the toast | *(TQ11)* **breaks, as expected**: Vex is seated, so the batch seats three. Rewritten so its `noTag` file also loses its `created`, which keeps the refused-by-name line under test |
| `tests/smoke-roster.test.mjs` *"R10: a 0.27 browser's saved sheet and draft…"* (~305) | Half-Built, a draft with `meta.id` deleted | passes (the prototype): one character, so a stable TAG changes nothing |
| `tests/hostile.test.mjs` (~135) | `meta.created` is a payload string | passes: a payload isn't an ISO time, so the TAG is random as today. §11 adds the cases that do reach the hash |
| Direct calls in tests | `openEntry(` once (`smoke-sheet-skills-effects` ~337, T1's); `importSeat(` in `engine.test.mjs` only | none passes a hand-built id-less character that this changes, apart from the rows above |
| `docs/` | SCHEMA 133's *Decided*; the plan's §3b ("differ in `created` by at least a millisecond") | 133 marked (§3). The plan's §3b gains one line on the name and the pre-flight's finding, and its T2 row reads built at close-out |

## 6. Read first

`CLAUDE.md`: constraints 6, 7, 8 and 10; *Decisions*; the change tiers. SCHEMA §4: **128** (the intake number, and its
rejected name match), **133** (the TAG and the backfill), **141** (the roster and the older-copy rule), **255** (a seat's
import), **63** (`migrate()` invents no timestamps), **124** (a file is untrusted). The plan, §2, §3b and §4.
`engine.js`: the TAG block (~13–36), `migrate()`'s end (~6160–6176), `importSeat` (~9030–9070), `_copies` (~8955).
`shared.js`: `supersedes` and `guardReplace` (~1403–1428), `migrateLegacySlots` (~313). `wizard.js`: Home's Import
(~952–985). `gm.js`: the seat import (~4959–4980). Tests: `engine.test.mjs` B18 (~2623–2655) and the 255 block (~11585,
~11616, ~11816), `smoke-roster.test.mjs` (`importFile`, `charKeys`, `card`), `smoke-table-seats.test.mjs` (`charFile`, ~22;
~337).

## 7. Out of scope

- **T3** (Copy). Nothing here makes a new character from an old one.
- **Merging characters already doubled.** Two random TAGs from before stay two entries, and Remove clears one (TQ5). With
  TQ12 (a), a further import of the file joins the newest of them; it doesn't merge the two.
- **A new `created` for a file that lacks one.** Inventing a time is Decision 63's line, so such a file stays random.
- **Tables' and packs' ids.** `migrateTable` and `migratePack` backfill their own ids. Every table and pack was made after
  ids existed, and nothing reports a doubled one.
- **The `smoke-readout` I4 flake** (*Carried over*).
- **Any new string.** If TQ11 (b) is chosen, the refusal line stays as it is.

## 8. The shapes

Nothing stored changes shape. All of this lives in `engine.js`, beside `newIntakeId()`. The names are suggestions.

**The check on `created`.** It must be a string in exactly the shape `toISOString()` writes, and a real time:
```js
const MADE_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const madeAt = v => typeof v==="string" && MADE_RE.test(v) && Number.isFinite(Date.parse(v)) ? v : null;
```
Only the app's own shape counts, because a hand-made `"2026"` or `"2026-01-01"` isn't unique to a character. Two such files
with one name would merge.

**The derivation. Pinned: it may never change once shipped** (§10.1 pins its output):
```js
// FNV-1a, 32 bits, over UTF-16 code units, from the standard offset basis.
function fnv32(s){ let h=0x811c9dc5; for (let i=0;i<s.length;i++) h=Math.imul(h ^ s.charCodeAt(i), 16777619)>>>0; return h; }
const six = h => Array.from({length:6}, (_, i)=>INTAKE_ALPHABET[(h >>> (5*i)) & 31]).join("");
// The TAG an untagged file is always given: 60 bits from two passes over `${created}|${trimmed name}`.
function tagFromMade(created, name){
  const input = `${created}|${typeof name==="string" ? name.trim() : ""}`;
  const s = six(fnv32("A|"+input)) + six(fnv32("B|"+input));
  return `TAG-${s.slice(0,4)}-${s.slice(4,8)}-${s.slice(8,12)}`;
}
```
`crypto.subtle` isn't used because it's async, and `migrate()` isn't. FNV-1a isn't a secure hash, and doesn't need to be: a
hostile file can already write any TAG it likes into `meta.id` (§11). 200,000 inputs a millisecond apart, under two names,
gave 200,000 different TAGs (the pre-flight's `tagfrom.mjs`).

**The backfill** (~6174) becomes:
```js
if (!isIntakeId(c.meta.id)){
  const made = madeAt(c.meta.created);
  c.meta.id = made ? tagFromMade(made, c.identity && c.identity.name) : newIntakeId();
}
```
It runs after the `NCR-` step, so an `NCR-` number keeps its twelve characters (133). It runs after `_fillDefaults`, so
`c.identity` is an object.

**One predicate for "this file brought no TAG"**, used by `importSeat` and by Home's Import (no second copy, T1's lesson):
```js
// A raw file's own TAG, as migrate() will keep it (a TAG, or an NCR- number's carry-over); null when migrate() makes one up.
function fileTag(raw)
```

**`untaggedMatch(raw, chars)`** *(TQ12)*, a pure helper. `chars` is a list of migrated characters, either Home's roster or a
table's copies. It returns the TAG of the most recently changed one (`meta.updated`, then list order) whose `meta.created`
equals `madeAt(raw.meta.created)` and whose trimmed name equals the file's. Otherwise it returns `null`. It returns `null` at
once when `fileTag(raw)` isn't `null`, or `madeAt` fails. It's total: junk lists and entries are skipped.

**Callers:**
- **Home's Import** (`wizard.js` ~965–970): after `migrate(raw)`, if `!savedChar(id)` and `fileTag(raw)===null`, call
  `untaggedMatch(raw, rosterEntries().map(e=>Engine.migrate(clone(e.ch))))`. On a hit, set `c.meta.id` to it, then go on.
- **`importSeat`** *(TQ11)*: the refusal becomes `if (fileTag(raw)===null && !madeAt(raw.meta && raw.meta.created)) return { ok:false, why:…today's line… }`.
  *(TQ12)* If `!_findSeat(t, tag)`, call `untaggedMatch(raw, copies' characters)`; on a hit, use it as `tag` (and `ch.meta.id`).

**Totality.** `madeAt`, `tagFromMade`, `fileTag` and `untaggedMatch` return a value for any input, and never throw. The engine
is still DOM-free (constraint 5).

## 9. The UI

**No new control and no new string.** What a player sees:
- **Home:** an old file imported again updates its entry instead of adding one, silently when the file is the same or newer,
  through the older-copy ask when it's older (Decision 141). *(TQ12)* An old file whose character is already on Home, under
  any TAG, gets the same treatment.
- **A table** *(TQ11)*: an old file onto a player is seated, and a second import says it's the same copy. A file with no
  `created` is still refused, with today's line.

**Where things land:**

| Press | Stored after | Page after | Focus after |
|---|---|---|---|
| Import an old file, first time | a new entry under its derived TAG | the sheet or wizard, as today | as today |
| Import the same old file again, unplayed | the same entry, rewritten with the same content | as today, no ask | as today |
| Import it again after play in the app | unchanged until the player answers | the older-copy ask (`guardReplace`) | the ask, as today |
| *(TQ12)* Import an old file whose character is on Home under another TAG | as the two rows above, against that entry | as above | as above |
| *(TQ11)* Import an old file onto a player | a seat and copy under the derived TAG | the Players tab, the notice *Seated …* | as today |
| A file with no valid `created` | a new random TAG each time, as today | as today | as today |

## 10. Worked examples, as named tests

Each test fails on `main` unless it says otherwise. The builder writes them first, and shows them failing. The test files are
built from `Engine.newCharacter()` with `meta.id` deleted and `created` and the name set. Ken's own files aren't read: they're
gitignored.

In **`tests/engine.test.mjs`** (`test:fast`), beside B18:
1. **"N: an untagged file's TAG comes from when it was made and its name, the same every time"**: pins
   `created "2026-09-23T03:05:27.428Z"` with `"Dax Harlan"` → **`TAG-YJ2C-K2VJ-5CCR`**, `"Juno Reyes"` →
   **`TAG-SPB4-6FMR-SC3R`**, `"Wren Calloway"` → **`TAG-QCET-JSGB-BD8D`**, and `"…27.426Z"` with `"Kade Mercer"` →
   **`TAG-G8KD-7DKB-JH27`**. Also `"  Dax Harlan  "` → Dax's TAG (trimmed), and `""` → **`TAG-FN35-5RE8-EPBF`**. Migrating each
   result again keeps its TAG. *Fails on `main`: the TAG is random.*
2. **"N: two characters made in one millisecond keep two TAGs"**: Dax, Juno and Wren as above give three different TAGs. *On
   `main`: three random TAGs, so the different-TAGs assertion passes, and the test fails only on its `=== the pinned TAG`
   line. Say so in the PR.*
3. **"N: a file with no usable created still gets a random TAG"**: `created` deleted, `""`, `"2026"`, `"2026-09-23"`,
   `"2026-13-40T99:99:99.999Z"`, `42`, `null` and `{}`. Migrated twice, each gives two different valid TAGs. *Passes on `main`;
   it's the guard on `madeAt`, so it's mutation-tested.*
4. **"N: an NCR- number and a real TAG are kept, whatever created says"**: 133's carry-over is unchanged, and a valid TAG
   isn't replaced by a derived one. *Passes on `main`; it guards the order of the steps.*
5. *(TQ11)* **"N: importSeat seats an untagged file with a created, and the same file again is the same copy"**: rewrites
   the 255 refusal test (§5). A second part: the same file with `created` deleted is refused with today's line.
6. *(TQ12)* **"N: importSeat reads an untagged file as the seat whose copy has its created and name"**: a seat holding Dax
   under `TAG-SERS-5VDS-4TQR` (Dax's refreshed TAG; any valid TAG will do), plus Dax's untagged file, `updated` older. The
   result is `older:true` with that TAG, and nothing is written.

In **`tests/smoke-roster.test.mjs`** (`test:wizard`):

7. **"N: an old file imported twice is one character"**: `importFile` twice, then `goHome()`. One card, no modal.
8. **"N: three old files from one millisecond are three characters"**: Dax, Juno and Wren, then Kade. Four cards, no modal,
   and each name stored under its pinned TAG. *On `main`: four cards, so it fails only on the TAG assertion. Mutation:
   the time-alone hash leaves two cards (the pre-flight).*
9. *(TQ12)* **"N: an old file whose character is already on Home under another TAG asks before it replaces"**: Home holds
   Dax under a random TAG, played (`updated` later). Importing Dax's untagged file opens *"Open an older copy of Dax
   Harlan?"*. Cancel leaves one card and Dax's play intact. On `main`: no modal, and two cards.

In **`tests/smoke-table-seats.test.mjs`** (`test:table`):

10. *(TQ11)* **"N: an old file onto a player is seated, and a file with no created is still refused by name"**: rewrites the
    255 batch test (§5) so its `noTag` file loses `created` too. Then a separate untagged file with a `created` is seated.

## 11. Tests beyond the examples

- **Mutation-test** (`CLAUDE.md`, *Verify*). Save each mutant, copy it in, and copy the fix back; never `git checkout` an
  edited file. Check each for a second path that already covers the line:
  - hash `created` alone → 2 and 8 fail;
  - drop the trim → 1's padded-name line fails;
  - loosen `madeAt` to `Date.parse` alone → 3 fails (`"2026"` and `"2026-09-23"` parse);
  - run the derivation before the `NCR-` step, or on a valid TAG → 4 fails;
  - *(TQ11)* put the old refusal back → 5 and 10 fail;
  - *(TQ12)* drop the lookup on Home → 9 fails; drop it in `importSeat` → 6 fails.
- **Hostile** (`hostile.test.mjs`): an untagged character with a valid `created` and these names:
  - `"<img src=x onerror=…>"`;
  - a 100,000-character string;
  - `{ toString: … }`;
  - an array;
  - `"__proto__"`.

  Each migrates to a valid TAG, renders as text on Home and the sheet, and leaves `app.errors` empty. Plus a table whose
  `copies` holds an untagged character keyed under its own derived TAG: the copy is kept, and is the same as a file that
  carried that TAG. Pin it, and say in the PR that this opens nothing new.
- **Totality** (`engine.test.mjs`'s existing sweep over `migrate()`): unchanged, and it must still pass. `madeAt`,
  `tagFromMade`, `fileTag` and `untaggedMatch` each get a junk-input row: `null`, `5`, `"x"`, `[]`, `{}`, and
  `{ meta: "x" }`.
- **Voice:** no new strings. `voice.test.mjs` must still pass.

## 12. Steps

1. Baseline: `git submodule update --init private`, `npm ci` if needed, and `npm run test:fast`.
2. Write §10's tests. Run them on `main`'s code, and record which fail and which pass for the reasons §10 gives.
3. `madeAt`, `tagFromMade` and the backfill. Run `npm run test:fast` and `npm run test:wizard`.
4. `fileTag`, and *(TQ11)* `importSeat`'s refusal. Run `npm run test:table`, and rewrite the two 255 tests (§5).
5. *(TQ12)* `untaggedMatch`; Home's Import and `importSeat` call it. Run all three area runs.
6. The hostile rows; the mutation tests (§11).
7. The dev preview (`shadows-dev-preview`):
   - Copy Ken's pre-refresh test files into the worktree's gitignored `tests/TestCharacters/` and import them on Home:
     Dax twice, then Juno, Wren and Kade. Four cards. Don't commit them.
   - With GM mode on (`?gm=on`), import Dax's old file onto a player twice.
   - *(TQ12)* Import the refreshed Dax, then his old file: the older-copy ask.
8. Close-out (§14). `npm run test:time` in the background, committing `tests/timings.json` (*Carried over*). Then the full
   `npm run verify`, with its output to a file and the exit code recorded.

## 13. Stop and ask

- **Stop** if:
  - the rule needs a field written into the character beyond `meta.id`, or a schema bump;
  - any of §10.1's pinned TAGs comes out differently: the derivation in §8 is exact, and a different output means a different
    rule. Don't re-pin; ask;
  - two of the pinned inputs give the same TAG;
  - an existing test fails that isn't in the list below.
- **Expected, not stops:**
  - the version literals and the CHANGELOG heading that the patch bump moves (`docs.test.mjs` checks them);
  - the ledger's and INDEX's new lines and marks;
  - `tests/timings.json`;
  - *(TQ11 (a))* the two 255 tests in §5, rewritten as §10.5 and §10.10 say.

  The prototype's full `npm test` (the name variant, without TQ11 or TQ12) is in the PR body's *Where the order didn't fit*
  if it differs.

## 14. Close-out

The `close-the-session` skill for **Rule or shape**:
- `CHANGELOG.md` under the renamed `## [Unreleased] — app 0.82.1` (or the open heading), under *Character sheet*:
  "**An old character file opens as the same character every time.** Importing a file from before characters had a TAG used
  to add a second copy each time; now it updates the one you have." *(TQ11)* Under *GM mode*: "**An old file can be seated
  at a table** instead of being turned away." This is drafted for the voice pass. Then run `npm run changelog`.
- Decision **N** with its INDEX line, and the marks on 133 (and on 255 for TQ11). A log entry in `docs/log/2026.md`, with
  the pre-flight's time-alone probe as the "before", and a row in `docs/log/shipped.md`.
- **W147** moves to `log/wishes-granted.md`. The plan's T2 row reads built, and its §3b gets the one line on the name.
  STATE §5 names T3 as next (TQ6 and TQ7 were answered on their defaults).
- `tests/timings.json`, re-timed (*Carried over*).

**PR title:** `T2: an old file keeps one TAG (W147; Decision N)`. **PR body:** the template's sections, plus
**Before and after** (the pre-flight's two probes, run on `main` and on the PR), **Mutation tests** (each mutant and the
tests it failed), and **Where the order didn't fit**.

**Review checklist:**
- §10.1's pinned TAGs, computed independently: re-derive one by hand from §8, not from the build's code.
- The rule runs only on a file without a TAG: a TAG'd file's id never moves (`grep` the backfill; test 4).
- `madeAt` takes only the app's own shape. Try a `created` that `Date.parse` takes and the regex doesn't.
- One predicate, `fileTag`: `importSeat` and Home's Import call it, and neither has a copy of the check.
- *(TQ12)* The lookup can't adopt a TAG from a character with a different name or `created`, and with two matches it takes
  the newest.
- Ken's test files in the dev preview, as step 7.
- `timings.json` has an entry for `smoke-two-tabs` (*Carried over*).
- The changelog lines' voice.

## 15. Handing it over

The builder and reviewer prompts are in `WORK-ORDERS.md`, with this order's path. Its own traps:
- **The time alone isn't unique.** Three of W147's own files share one `created`. The name is in the hash for that reason; a
  "simpler" hash of `created` loses a character silently, with no ask.
- **The derivation is forever.** Once a derived TAG is exported, changing `tagFromMade` makes old files new characters again.
  Build §8 exactly, pin §10.1, and never re-pin.
- **Only the app's own `created` shape counts.** `Date.parse` takes `"2026"`. Two hand-made files called Mara would merge.
- **`migrate()` still invents no time** (Decision 63). A file with no `created` stays random.
- **`supersedes` is what makes a match silent.** Same TAG and a newer or equal `updated` replaces without asking. Every way a
  TAG can be matched (the hash, and TQ12's lookup) goes through it, so a wrong match is a silent loss. Test the different
  characters as hard as the same ones.
- **One predicate, two callers** (T1's lesson): `fileTag` and `untaggedMatch` live in the engine. Home and `importSeat` call
  them.
- **Take the app version and N at build** from `origin/main`.
