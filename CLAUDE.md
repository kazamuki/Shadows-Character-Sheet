# CLAUDE.md

Standing instructions for this repository. Read this first, every session.

This file holds what is true across *all* sessions. It deliberately carries **no
counts** — no test totals, no decision numbers, no line counts — because those
drifted here three times and a cold session read them as current. Live numbers
are in `docs/STATE.md`. Each procedure below is stated here and nowhere else;
other documents point at it.

## Orientation — three documents, in order

1. **This file** — the hard constraints, and how we work.
2. **`docs/STATE.md`** — where the build stands and what's next, grouped by area
   with its status and who it waits on. Short by design. Read it whole.
3. **`docs/INDEX.md`** — the map. Where each kind of thing is written down, what
   every id (`A1`, `B7`, `F8`, `W12`, `AQ3`) means and whether it's closed, and
   every decision grouped by topic. Use it instead of grepping; it is checked
   against the ledger.

**`docs/SCHEMA.md`** is the authority — architecture (§1), both schemas (§2, §3),
the decision ledger (§4), the open flags (§5) — and is **never read front to
back**. INDEX says which section to open. If SCHEMA and this file disagree,
SCHEMA wins and this file needs fixing.

Do not start editing before reading STATE and the SCHEMA sections your work
touches. Most mistakes on this project are made by someone who had the local
picture but not the design picture.

## The project in one paragraph

A browser character creator and live play sheet for **Shadows**, a cyberpunk-noir
urban fantasy RPG running on the **Synergy** system (Get Dangerous Games).
Eight-step intake wizard → lock → a seven-tab running sheet with damage and Pain
Levels, Sanity, Luck, Çredits, IP and Milestones, session log, loadout, and an
undo-able audit trail. Deighton is the lead designer and holds all rules
authority. Scott works on the GM toolkit and magic system. Ken writes and
maintains the CRB and builds this app.

## Commands

```bash
npm run verify     # build check + full test suite: what CI runs on every code push. Run it here only when CI can't
npm test           # engine units, CRB conformance, hostile files, voice, jsdom smoke, architecture guards
npm run test:fast  # engine, rules, docs and build only: after every step. CI's full run still gates
npm run test:sheet # test:fast's four plus the sheet's files (also test:table, test:wizard): once before a push
npm run verify:docs    # build check + docs.test + build.test: all a docs-only change needs (Decision 321)
npm run test:time  # re-time every test file alone and rewrite tests/timings.json, which balances CI's four jobs
npm run build      # → dist/shadows-character-sheet.html (the file players get) and the blank sheet
npm run changelog  # CHANGELOG.md → src/data/shadows-changelog.js (the app's What's new)
npm run bump -- X.Y.Z  # the app version, everywhere it's written, plus CHANGELOG's [Unreleased] heading
npm run release:check  # is this commit ready to tag? (release:prep dates the heading first)
npm run browser-check  # opens the app from disk in real Chromium and looks at four screens: about 2 seconds. CI runs it on every code change
npm run phone-check    # layout and motion at phone to desktop widths, in real Chromium: about 2 minutes, 8 passes at once
                       # (PHONE_CHECK_JOBS changes that)
node tools/phone-check.mjs --only=hitForm,stripTurns  # those passes only; --list names them. Not through npm: an older one loses the option in PowerShell
npm run codex-pack     # the GM's pack, built from private/
npm run fonts          # regenerate src/styles/fonts.css from the font packages (rarely)
```

`npm test`, `test:fast` and the area runs go through `tools/test-run.mjs`, which runs
at most four test files at once so a verify (or two sessions' verifies) doesn't
swamp the machine. Set `SHADOWS_TEST_JOBS` to change it: lower to keep the machine
quiet, higher to go faster. CI's four jobs aren't affected.

`npm install` first — `node_modules` is not committed. Claude Code's
`SessionStart` hook (`.claude/settings.json`) runs `npm ci` when it's missing
or stale.

The tests and the build need Node 22.22.2 or later, because jsdom does.
`SHADOWS_ORDINARY_BOOT=1` turns off the test harness's quick start: run the full
suite with it before a jsdom update merges.

**Procedures as skills.** `.claude/skills/` holds the runbooks for closing a
session, numbering a decision, opening or closing a flag, cutting a
release, and conducting a work order. They carry the steps and commands; the rules they follow are stated
here, and only here.

**The baseline before a change.** On a branch freshly cut from `origin/main`,
`npm run test:fast` is enough: CI keeps `main` green, so the full suite there
has already passed. On a stale or inherited branch, run the full `npm run verify`
first, so a failure you didn't cause is caught before you start.

**What to run, and when** (Decisions 321 and 376). The full suite runs once for each
pushed version, and CI does it. A work order that still asks for a full local run
is out of date: this rule wins.

- **After each step:** `test:fast`, plus the test files for what the step touched.
- **Before every push**, review fixes and a merge of `main` included: `test:fast`,
  `tests/sample-table.test.mjs` and `tests/codexpack.test.mjs`, every test file the
  PR changes, and the area run for the screens the work is on. A change to
  `shared.js` doesn't mean all three areas: CI covers the rest. After merging
  `main`, add the test files its new PRs changed.
- **A docs-only change** (every path under `docs/` or a `.md` file, except
  `CHANGELOG.md` and `docs/plans/crb-catch-up.md`, which tests read):
  `npm run verify:docs`. CI runs only that too, on the PR and on `main`, and says it
  skipped the rest.
- **`phone-check`** isn't in CI. Run it once before the PR when `src/ui/`,
  `src/styles/`, `index.html` or the script itself changed, and again after a fix or
  a merge that touches them.
- **`browser-check`** is in CI on every code change. Run it before a push too when
  `index.html`, the build or how the app starts changed.
- **A reviewer** runs no full suite: they cite CI's result for the commit they
  reviewed.
- **Ready to merge** means CI is green on the exact commit the reviewer cleared, and
  `main` hasn't moved since. If `main` gained only docs, a trial merge that passes
  `verify:docs` is enough.
- **When CI can't run** (it's down, or the private files won't fetch), run the full
  `npm run verify` and say so in the PR. GitHub still blocks the merge without
  `ci-passed`, so Ken sets the ruleset on `main` to Disabled, merges, and sets it back
  to Active.

`main` is always openable and always passes the full suite.

`docs/STATE.md` says how many `todo` tests to expect. Any `todo` tests are **confirmed
defects written as failing assertions on purpose** — they flip green when fixed.
Do not delete one to make the output cleaner.

If a test fails, fix the code, not the test. The exception: a test
encoding an outdated decision, in which case update `docs/SCHEMA.md` in the same
change.

**Seeing a UI change run, not just pass tests:** opening `index.html` straight
from `file://` renders inert in some embedded/automated browsers — the markup
shows but no script executes, so nothing is clickable. `tools/devserver.mjs` is
a zero-dependency static file server (not shipped, not part of the app or its
build) that serves the repo over plain HTTP so a browser tool can actually run
it: `node tools/devserver.mjs` → `http://localhost:8420`, loopback only, and
nothing outside the repo. `.claude/launch.json`
wires it up as `shadows-dev-preview` for Claude Code's browser tool to start on
its own. Check before reaching for a different one or building it again.

## Hard constraints — breaking any of these breaks the app for players

1. **The app runs from `file://` with no server and no build step.** A GM hands a
   player a folder and it works. This is load-bearing, not a preference. It
   makes no network request either: even the fonts are embedded (Decision 137).
2. **No ES `import`/`export` anywhere in `src/`.** CORS blocks modules from disk.
   Everything is a classic script sharing script scope.
3. **`index.html` stays a shell** — markup and `<script src>` tags only. No inline
   styles, no inline logic.
4. **Script order is fixed:** theme-init → data (then the generated release notes)
   → icons → engine → ui.
5. **The engine never touches the DOM.** `src/engine/engine.js` and
   `src/engine/skims.js` read `window.SHADOWS_DATA` and return values. Tests load
   them with no DOM present.
6. **IDs are immutable.** Every id in `shadows-data.js` may be referenced by a
   saved `.shadows.json` character file. Display `name` changes freely; `id`
   never does. If an id truly must change, it needs a `migrate()` step and a
   schema bump.
7. **Store inputs, compute everything else.** A character stores `BOD = 7` —
   never the modifier, the Health Levels, or the HP. Never write a derived value
   into the character object. This is why audit/undo could be a generic
   structural diff instead of per-action inverse handlers.
8. **The engine is total.** Every exported reader returns something for any
   character `migrate()` can produce — it reports a problem, it never throws.
   `migrate()`'s completeness *is* the migration guarantee: a field added to
   `newCharacter()` must survive a round trip through it.
9. **Maintainer content never renders.** `flagNote` is for Ken and Deighton;
   `playerNote` and `appCopy` are what a player sees. The app does not narrate
   its own build state — no phases, no "TBD", no flag ids, no "confirm with D".
10. **A character file is untrusted input.** Files are made to be shared, so
    `migrate()` is the gate: every stored number comes out a number, and undo
    only writes inside the character (Decision 124).

Constraint 1's no-network half and 2–5 are enforced by `tests/build.test.mjs` and `tests/engine.test.mjs`;
8 by `tests/engine.test.mjs`; 9 by `tests/voice.test.mjs`; 10 by
`tests/hostile.test.mjs`. If a test fails on one of them, the test is right.

## Where things live

```
index.html              Shell: markup and script/link tags, nothing else.
src/data/               Game content + icons. Designers edit these. Also the
                        release notes, generated from CHANGELOG.md — never
                        edited by hand (Decision 123).
src/engine/engine.js    Pure rules engine. No DOM.
src/engine/skims.js     The CRANK skims' rules, pure too (Decision 410).
src/ui/                 Wizard + sheet + GM mode, as five classic scripts sharing
                        one global scope (shared, wizard, sheet, gm, then app
                        for chrome/boot) — no namespace object, see Decisions
                        86 and 172. The CRANK skims' words, drawings, motion and
                        dialog are four more (skims-words, skims-art,
                        skims-motion, skims), between gm and app (Decisions 412
                        and 413).
src/styles/             shadows.css (brand tokens + screen), print.css, and
                        fonts.css, generated, with its licences in fonts/.
tests/                  Engine units, CRB conformance, hostile files, voice, guards, and
                        the jsdom smoke tests: smoke-<area>.test.mjs, split so they
                        run in parallel, sharing helpers from smokekit.mjs.
tools/                  build.mjs (inlines everything into dist/), changelog.mjs,
                        release.mjs (bump, prep, check), fonts.mjs, outputs.mjs,
                        phone-check.mjs (its passes run through phone-run.mjs), devserver.mjs, session-start.mjs,
                        sample-table.mjs (builds samples/), test-run.mjs (the
                        area runs, CI's four shards, the docs-only rule, timings), and
                        skim-lab/ (the CRANK skims lab, not in the app; it runs on src/engine/skims.js).
samples/                A lived-in GM table, "Dead Air" (mid-session, every part of a table
                        filled, players and their characters included), built by
                        tools/sample-table.mjs and checked by tests/sample-table.test.mjs.
                        To see it: with the dev server up, open the app with ?gm=on, seed
                        shadows.table.v1.<meta.id> = { table, section, changed, exported }
                        in localStorage from the file, reload and press Open.
.claude/                settings.json (the SessionStart hook), launch.json (the
                        dev server), skills/ (the procedures as runbooks).
docs/                   STATE, INDEX, SCHEMA, VOICE-APP, WISHLIST, WORK-ORDERS, and audits/,
                        plans/, log/, reference/ — INDEX §1 says what's in each.
private/                The CRB mirror and the Threat Codex: a private repo,
                        mounted as a submodule (Decision 167). Never public.
```

Adding a stat, skill, advantage, archetype, or panel should require **zero** app
changes. If it doesn't, that's a bug in the app — not a reason to special-case
the data. The other direction holds too: a data field is read by code or named
as text (`…Text`, `…Note`, `description`), never a setting the code ignores.
`tests/engine.test.mjs` fails on an archetype id in code and on a data key
nothing reads (Decision 135).

## Versions — six of them, six different triggers

Six numbers move independently. Bumping the wrong one, or none, is how a
session ends up debugging a build the other person isn't looking at. Current
values are in `docs/STATE.md`; the app renders its own in the footer, so **the
first move when something looks wrong is to compare the footer against STATE**.

| Version | Lives in | Bump it when |
|---|---|---|
| **App** | `APP_VERSION` at the top of `src/ui/app.js`, mirrored in `package.json` | **A player can see a difference.** patch = visible fix · minor = new capability · major = existing character files or the workflow break |
| **Game data** | `meta.gamedataVersion` in `shadows-data.js` | **A character's computed values or available choices can change** — content added or removed, a cost or cap altered, an id retired. *Never* for a change no character can observe (Decision 68) |
| **Character schema** | `meta.schemaVersion` on the character, stamped by `newCharacter()` and `migrate()` | **The shape of a saved `.shadows.json` changes.** Always needs a `migrate()` step in the same commit |
| **Table schema** | `meta.tableSchemaVersion` on a GM's table, stamped by `newTable()` and `migrateTable()` | **The shape of a saved `.shadows-table.json` changes.** Always needs a `migrateTable()` step in the same commit, switched on or not (Decision 170) |
| **Ruleset** | `meta.rulesetVersion` in `shadows-data.js` | The CRB moves. Not ours to bump on a whim — it tracks Ken's document |
| **Pack schema** | `meta.packSchemaVersion` on a pack, stamped by `migratePack()` | **The shape of a saved `.shadows-pack.json` changes.** Always needs a `migratePack()` step in the same commit, switched on or not (Decision 180) |

Two traps worth knowing:

- **Don't bump on a no-op.** Batch 1 removed a data field and added four, and
  bumped nothing: sixty computed outputs were diffed before and after and every
  one was identical. A version that cries wolf stops being read.
- **`schemaVersion` used to mean two different things** — the data file's own
  content version *and* the character file's schema version. The data key was
  renamed to `gamedataVersion` (Decision 75) to match the field it stamps onto
  characters. If you see `meta.schemaVersion`, you are looking at a character.

`tests/docs.test.mjs` fails the build if `APP_VERSION`, `package.json`,
`package-lock.json`, `README.md` and `STATE.md` disagree. **The numbers
themselves are deliberately absent from this file**; `docs/STATE.md` is the
only place they live.

## Change tiers — what a change must touch

Name the tier before you start; each includes everything in the one above it
(Decision 131). The point is that a typo doesn't pay for a rules change's
paperwork, and a rules change doesn't skip any of it.

| Tier | What it is | It must touch | It skips |
|---|---|---|---|
| **Docs** | Docs, plans, the wishlist, process. No code, no data | The doc itself. A line in `docs/log/2026.md` only if it changes how we work | STATE, unless its §3–§5 is now wrong. Versions |
| **Fix** | A bug, copy, a named finding, a test. No rule or shape moves | Tests, and any new guard mutation-tested. **If a player can see it:** a `CHANGELOG.md` line, `npm run changelog`, and an app patch bump. The finding's status in INDEX §2 | A decision. STATE, unless what's next changed. The log, unless something was learned the hard way |
| **Content** | Data a character can observe: content added or removed, a cost, a flag closed | Everything in Fix, plus `gamedataVersion` per Decision 68, a log entry, and a closed flag's three edits (see *Flags*) | — |
| **Rule or shape** | Engine behaviour, a data or save-file shape, architecture, or a player-facing behaviour someone could reasonably have chosen otherwise | Everything in Content, plus: **propose before building**; a numbered decision with its INDEX line and supersession marks (see *Decisions*); a schema bump and a `migrate()` step if the save file's shape moves; STATE rewritten | — |

**When a batch merges,** it gets one row in `docs/log/shipped.md`, added in the
PR itself. **STATE is rewritten, never appended; the log is appended, never
revised** — its figures are true as of that entry. Both change in the same
commit as the work they describe.

**The changelog, in detail.** Lines go under `## [Unreleased] — app X.Y.Z` in
`CHANGELOG.md`, in player voice: no decision numbers, audit ids, document
numbers, or who ruled what. Each line goes under its area (`### The Sheet`, `### Character Creation`,
`### GM Mode`, `### Shadows Character App`) and its type (`#### New`, `#### Improved`, `#### Look and feel`,
`#### Fixed`), in those orders, in one or two sentences (Decision 377). **New** is something the app couldn't do;
**Improved**, something it now does better; **Look and feel**, how it looks or moves; **Fixed**, something that was
wrong. `npm run changelog` regenerates
`src/data/shadows-changelog.js`, the app's **What's new** window, which players
read (Decision 123). Never edit the generated file by hand. `docs.test.mjs`
fails if it lags the markdown, but no test can tell when a visible change never
got a line. That part is on you.

## Decisions

**A decision isn't made until it's numbered** in `SCHEMA.md` §4, in the same
change as the code it describes, with a one-line summary under its topic in
`INDEX.md` §3. Only choices get numbered: a rule, a data shape, an architectural
rule, or a player-facing behaviour someone could have chosen otherwise. A no-op
version check or a routine fix is a log line, not a decision.

**A number is taken when the work is built, never reserved ahead.** A work
order says "the next free number" for its decisions and flags, and writes
**N** (N+1, …) wherever its draft cites one: the entry, the supersession marks,
the code comments and the tests. The building session takes the lowest free
number on `origin/main` when it writes the entry, and puts it everywhere the
order says N. Two branches open at once can still pick the same number; the
one that merges second renumbers its own uses only. Why: a reserved number
goes stale as soon as another order lands first, and the ledger refuses a gap
(`docs.test.mjs`), so P1 had to renumber S16's order, and P2 would have had to
do it again (2026-10-10).

**Search before you propose.** Before proposing any change, search §4's
**Touches** lines (and the ledger's text) for the stat, field, rule or UI
element it touches — by name, not just by topic. If a decision covers it, cite
it. Propose reopening it only when its **Revisit if** has happened, or when
something new has come up that its **Rejected** list didn't weigh, and say
which. Re-raising a rejected option with nothing new is how settled questions
get relitigated (Decision 130).

**An entry is a short record** — `docs.test.mjs` checks the shape:

```
130. **<The decision, in one line.>**
     *2026-09-24 · Ken + Claude · Touches: <the things it governs, by name>*
     - **Decided:** what is now true, in one to three sentences.
     - **Why:** the reason that won.
     - **Rejected:** each alternative seriously considered, and why it lost.
     - **Replaces:** Decision N (in part: what changed), or "nothing".
     - **Revisit if:** the condition that would make this worth reopening.
     - **Built:** app/data/schema version, PR, log entry. Detail lives there.
```

About 25 lines at most. Build detail, test names and review notes go in the log
or the PR, not the ledger.

**Mark what it replaces.** A note buried in an unrelated entry counts: Deighton's
TOL ruling reversed a formula confirmed inside Decision 93, a data-merge
decision nobody would have filed under "stats". For every earlier decision the
new one overrides:

- mark the old entry `→ **Superseded by Decision N**` (or `in part`) with a
  clause saying what changed;
- mark its `INDEX.md` line `→ **superseded [in part] by N**`, struck through
  when wholly replaced;
- say so in the new decision's **Replaces**.

Never delete or renumber an entry; numbers are cited from code and tests.
`tests/docs.test.mjs` fails if the ledger and the index disagree, but only you
can find a replacement nobody marked (Decision 102).

## Flags — rules questions the app must not answer

**Never resolve a rules question in code.** Design questions go to Deighton.
Stub the behaviour, mark the data entry `flagged: true` with a `flagNote` that
names its F-number, add a row to the flag table in `SCHEMA.md` §5 and a line in
`INDEX.md` §2, and surface the uncertainty in the app (a `playerNote`) rather
than hiding a guess. **Closing a flag is three edits:** its §5 row, `flagged`
in the data, and its INDEX §2 line. `tests/docs.test.mjs` fails on a flag with
no open F-number. One philosophical ruling usually clears several flags at once,
so group related flags rather than pressing them one at a time.

## How Ken and Claude work together

**Propose before you build** anything in the *Rule or shape* tier. Ken wants the
shape of the change and its consequences first, not a finished diff to review
backwards. *Fix* and *Docs* work in scope — a typo, a named audit finding, a
test — can just be done.

**Planned work runs as a work order and three sessions.** For *Rule or shape*
work, and *Content* that's more than a data edit, the proposal is a **work
order**: drafted and pre-flighted against the code, then approved by Ken. A
**conductor** (Opus, the session Ken talks to) starts a **builder** (Sonnet,
its own worktree), and then a fresh **reviewer** (Opus) once the PR is open.
The builder and reviewer message each other directly. Anything for Ken goes
through the conductor, with a recommendation, and Ken merges. The loop, the
pre-flight and both prompts are in `docs/WORK-ORDERS.md`. The conductor's steps
are the `run-a-work-order` skill. No reviewed session has come back clean, so
don't skip the reviewer to save a round.

**Give the 50,000-foot view first.** Macro-level pattern mismatches before
line-level notes. If something is wrong at the architecture level, say that
before listing the small stuff.

**Frank pushback is the standing expectation**, especially on UX. If an approach
is worse than an alternative, say so plainly and say why. Agreeing to be
agreeable wastes Ken's time.

**Suggestions are inspiration, not directives.** Ken often writes his own version
of a proposal and has it audited afterward. Offer the reasoning, not just the
artifact.

**Verify, don't assert.** Run the thing. Three findings on this project were
worse than two rounds of documentation recorded, and each was only caught by
executing the code rather than reading it. When you add a guard, **mutation-test
it** against the pre-fix code — a guard that passes before and after is
decoration.

**Player-facing copy follows `docs/VOICE-APP.md`.** The app speaks as NYTE City —
except where the player is stuck, which is tool voice: clear, short, out of the
way. Three places generate player copy and one of them surprises people:
`src/ui/` (the renderers, split across `shared.js`/`wizard.js`/`sheet.js`/
`app.js` — Decision 86), **`src/engine/engine.js` (`validate()` writes every
wizard error and warning)**, and the data. When a string is doing real narrative
work, flag it for a voice pass rather than shipping a guess.

**Watch for mechanical drift.** Rewording an entry can quietly change what it
does — an absolute floor becoming a relative modifier, a cost shifting, a
stacking rule inverting. Any edit that touches rules text gets cross-checked
against the CRB (mirrored in `private/crb/`, never edited here) before it
lands, and if the CRB states a worked example, pin it in `tests/rules.test.mjs`.

**Ideas for later go to `docs/WISHLIST.md`** as `W` ids, rather than being done
unasked.

## Working rhythm

- **One branch per batch.** Whatever the app or cloud session names it
  (`claude/…` is normal) is fine; the finding or decision is carried in the
  commit subjects and the PR title, where it gets searched.
- **Commit subjects in the imperative, naming the finding or decision:**
  `fix(ui): render aberrations once (A1)`.
- **`main` is always openable and always passes `npm run verify`.**
- **Releasing is a rename, a regenerate, then the release workflow**
  (Decision 138). `npm run release:prep` renames the `[Unreleased]` heading to
  `vX.Y.Z — <date>` and regenerates What's new; commit and merge. Then run the
  **release** workflow from `main` with the version. It checks, builds once,
  creates the tag and the Release (its notes are that CHANGELOG section, both
  files attached) and deploys the live site (`charactersheet.shadowsrpg.com`).
  A cloud session can do all of it. Check a deploy by loading the page and
  reading its footer. The `cut-a-release` skill walks it. An unfinished feature
  ships switched off (`FEATURES`, Decision 173); a release never turns one on
  except as that feature's launch.

## What's next

`docs/STATE.md` §3 is the only source for this — grouped by area, with a
status and what's blocked on whom, since those change every session and
different areas resolve in whatever order the people they wait on answer, not
in a fixed sequence. This section stays generic rather than naming an area,
because naming one is exactly how the last version of this section went
stale twice in a row.
