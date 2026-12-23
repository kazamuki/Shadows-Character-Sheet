# Audit: what the tests check, and why they take so long

**Date:** 2026-12-23 · **Measured:** `main` at `55e0247` (app `0.109.0`), before encounter mode launched
**Asked for by:** Ken: are we testing good things, is anything redundant, could one test prove several things, and what else
could be faster? **This is documentation only.** Nothing in `tests/`, `tools/`, `src/` or the workflows changed. Every
proposal waits on Ken's answers in §9.

---

## 1. The short version

- **The tests are good. The time goes into the simulated browser, not the checks.** Nearly all of it goes to
  two things inside jsdom, the simulated browser the screen tests run in: how it looks things up on the
  page, and how it reads the app's own scripts at the start of every test.
- **Both can be avoided without dropping a check.** With two prototype shortcuts in place, the same tests took **1,155
  seconds of work instead of 3,466**, two thirds less. A full local run came to 5.7 minutes, against about 15 today
  (estimated). All 3,009 tests passed, and every deliberate break I tried was caught by the same tests or more.
- **There is little redundancy worth removing.** I tested the five suspected overlaps by breaking the code. Two are
  real duplicates and three aren't. Removing the duplicates saves seconds once the shortcuts are in.
- **The biggest gap is that nothing in CI opens a real browser.** I hid every screen of the app *and* made it crash when
  opened from disk. All 3,009 tests still passed. A blank page has shipped before (v0.13.0 to v0.14.0).
- **The full suite needs to run once per pushed version, in CI.** Today the builder and sometimes the reviewer run it
  locally as well, which costs more waiting than it saves (§8). A PR that had to renumber follows the same rule.

**Recommended:** proposals 1 and 2, as two separate pieces of work, and 7 now, as a change to the
instructions only. Most of the other time-savers stop mattering after
proposal 1.

## 2. Proposals, ranked

| # | What | Saves | Risk | Tier |
|---|---|---|---|---|
| 1 | Put the two shortcuts in the test harness | Test work 3,466 → 1,155 s (measured). CI's slowest job about 9 → 2.2 min (estimated) | Low to medium: one relies on jsdom's internals (§4) | Fix |
| 2 | Open the built file in a real browser in CI | No time: adds about a minute (estimated) | Low | Fix |
| 3 | Re-time the files, and warn when one has no timing | Nothing alone today; keeps CI's four jobs even after 1 | None | Fix |
| 4 | Fix the one check that can't fail | No time | None | Fix |
| 5 | Merge the two real duplicates | About 45 s of test work today, a few seconds after 1 (estimated) | Very low | Fix |
| 6 | Don't repeat the full suite on `main` after a docs-only merge | About 10 min of CI per docs merge; nobody waits on it | Low | Rule or shape (amends Decision 321) |
| 7 | One full run per pushed version, in CI; builders and reviewers run a short list (§8) | 15 to 30 min for each local full run dropped: 3 to 7 per work order lately | Low: a failure shows about 10 min later | Rule or shape (amends Decision 321) |
| 8 | Retire the "nothing else moved" recordings when their plan closes | Upkeep, not time | Low | Fix |

**Not worth doing after 1:** splitting `smoke-sheet-play-hits`, adding CI jobs, or combining tests to share a start-up.
Combining also has a real cost: when a combined test fails, the first broken check hides the rest.

## 3. Where the time goes

**By kind of file** (measured here, each file run alone, one at a time):

| Files | Tests | Time now | Share |
|---|---:|---:|---:|
| Sheet screens | 619 | 2,079 s | 60% |
| GM table screens | 550 | 698 s | 20% |
| Wizard, roster, readout, two tabs, hostile files, voice | 338 | 644 s | 19% |
| Engine, rules, docs, build, codex pack, sample table, TAG barcode, title time zone | 1,502 | 45 s | 1% |
| **All 59** | **3,009** | **3,466 s** | |

Half the tests cost 1% of the time. `smoke-sheet-play-hits` is the slowest file at 341 s here. On CI it takes a median
of 545 s, over Decision 321's "about five minutes".

**Setup against checking** (measured, one Professional's sheet):

| Step | Now | With both shortcuts' effect |
|---|---:|---:|
| Start the app | 525 ms | 90 ms |
| Redraw the sheet on Main | 569 ms | 43 ms |
| Open the Skills tab | 1,161 ms | 71 ms |
| One press of a Hurt button | 584 ms | 53 ms |

The app's own code is 0.7% of the time in a sheet test's profile. The checks themselves barely register.

1. **Looking things up.** After every redraw the sheet connects its buttons with about 240 lookups such as
   `[data-undolast]`. A real browser answers each almost instantly. jsdom's lookup engine takes milliseconds, and it was
   53% of the profiled time. This answers wishlist item W178, *Why the sheet tests are slow*.
2. **Starting up.** The suite starts the app 2,131 times. About 435 ms of each start is jsdom reading 3 MB of script
   text out of the page. The embedded fonts are not the problem: removing them saved 21 ms.

Leftover simulated windows aren't a cost either: light tests don't slow down later in a file.

## 4. Proposal 1: the two shortcuts

**What they are**

- **Quick lookup.** The harness answers simple lookups (a tag, an id, a class, a `data-` attribute, and combinations)
  by walking the page itself. Anything more complicated still goes to jsdom.
- **Quick start.** The harness takes the scripts out of the built page, compiles them once per test file, and runs them
  in the same order in each new window. jsdom's public functions cover this.

**How hard they were tested**

| Check | Result |
|---|---|
| Every file, with and without quick lookup, one at a time | Same test counts in all 59 files, no failures; 3,466 s → 2,049 s |
| Every lookup in the suite answered both ways and compared | 1,565,369 quick answers, **0 different**; 43,888 (3%) went to jsdom |
| Every file with both shortcuts, one at a time | Same test counts in all 59 files, no failures; 3,466 s → 1,155 s |
| Whole suite with both shortcuts, four files at a time | 3,009 of 3,009 pass, in 5.7 minutes |
| Twelve deliberate breaks, quick lookup only | Exactly the same tests failed as without it |
| The same twelve breaks, both shortcuts | The same tests failed, **plus one more** (see below) |

The extra catch is the check that can't fail (proposal 4). It can only pass by finding its sentence in the app's own
source, and quick start removes that source from the page.

**Two slow files, before and after** (measured, alone):

| File | Now | Quick lookup | Quick start | Both |
|---|---:|---:|---:|---:|
| `smoke-sheet-play-hits` | 341 s | 154 s | 252 s | 60 s |
| `smoke-table-play` | 134 s | 117 s | 80 s\* | 45 s |

\* Timed while another session was testing, so a quiet run would be a little faster.

The two help different files: lookup is most of the sheet's cost, and start-up is most of the GM table's. By group, with
both: sheet files 2,079 → 496 s, GM table 698 → 418 s, wizard and the rest 644 → 186 s.

**What could break them later**

- **No new dependency** is needed for either.
- **Quick lookup uses parts of jsdom that aren't public**: its internal page tree, its list type and how it stores
  attributes. A jsdom update can rename or move them without notice. Most such changes would stop every screen test at
  once, which is loud. The quiet danger is a changed meaning, giving a wrong answer.
- **An update to the lookup engine alone** can't break quick lookup, which doesn't use it for simple lookups. An update
  could also make that engine fast enough that the shortcut isn't needed. We have jsdom 30.0.1; 31.3.0 is the newest.
  **I didn't test a newer version.** That should be the builder's first step, since an ordinary update is better than
  a shortcut.
- **Quick start uses only documented functions**, so it should survive updates. It does change one thing: every script
  runs after the whole page exists. In a browser the theme script runs before the body does. A mistake in script order
  could be hidden.

**What the order should require**

1. Fall back to jsdom's own lookup if the internals aren't there, and say so in the output.
2. One test that compares quick and ordinary lookups on a full sheet, a wizard step and a GM table.
3. A few tests that still start the app the ordinary way, one for each of Home, the wizard, the sheet and GM mode.
4. A switch that turns both off, and the full suite run that way before any jsdom update merges.

## 5. Is it testing good things?

**What each group protects**

| Group | Protects | Verdict |
|---|---|---|
| `engine`, `rules` (1,373 tests) | Constraints 5, 7 and 8, and the rulebook's worked examples | The best value here: about 22 s for both |
| `hostile` | Constraint 10: a shared file can't damage the app | Keep. No other file does this job |
| `build` | Constraints 1 to 4, contrast, reduced motion, no blocking dialogs | Keep, with a note on the stylesheet tests below |
| `voice` | Constraint 9: maintainers' notes never reach a player | Keep |
| `docs` | Decision, flag and version bookkeeping | Keep: 2 s |
| Sheet, wizard and roster screens | What a player presses, sees and can undo | Keep. This is where most player-visible mistakes would land |
| GM table screens | Running a table, fights, notes, import and export | Keep |
| `sample-table`, `codexpack`, `tagbars` | Generated files, and the TAG barcode | Keep: 8 s together |

**Sensitive where it matters.** Making the app's messages draw nothing failed 50 tests. Disconnecting Undo last action,
or drawing an archetype's panel twice, was caught by the file you would expect.

**A check that can't fail.** `CH4 19` (`tests/smoke-sheet-chrome-fail.test.mjs:54`) checks for "Mark the BOD check as
passed or failed first." If it finds no message it searches the whole page, which includes the app's source, where that
sentence is written. With messages switched off it still passes. Other tests do notice missing messages in general, but
none proves this one appears.

**Tests that restate the code.** `build.test` has about 20 tests that pin an exact line of the stylesheet (`E4`, `E6`,
`E7`, `Z1 10` and some `Q` tests). They catch an accidental revert of a fixed defect, and they are nearly free. They
don't prove the screen looks right: hiding every screen passed all of them. Keep them, but put new layout checks in
`phone-check`, which measures the real result.

**Recordings of old behaviour.** Seven recorded files (about 1 MB, from AE2, AE4, AE5, AE8 and EN3 to EN5) prove that
a change moved nothing else. That is valuable while the change is in review. Afterwards they hold old output in place,
so a deliberate change has to re-record them. Each has been committed once and never needed re-recording yet.

**Wording nobody chose.** I didn't check this systematically. The wording I saw pinned came from the data or from a decision.

## 6. Redundancy, tested by breaking the code

| Suspected pair | What I broke | Caught by | Verdict |
|---|---|---|---|
| `P13 6` and `P19 9`: the Expert toggle is on every wizard step | Removed it from Review, then from Concept | Both, both times | **Duplicate** in the walk. `P19 9` checks more. Keep `P13 6`'s focus check and drop its walk |
| `W152` in `voice` and in `smoke-wizard-expert`: a true minus sign | Wrote a hyphen instead | Both | **Duplicate.** Keep `voice`'s |
| `K1` and `K3`: guide lines off | One tab's intro ignored the switch | Both | **Not duplicates**: see the next row |
| | One line, not an intro, ignored the switch | `K3` only | `K3` is the slowest test in the suite, and it earns it |
| `P16 1` and `P16 2`: archetype cards | Marked every card as alone; then moved a heading | One each, a different one each time | **Not duplicates.** They could share a start-up, but proposal 1 makes that pointless |
| Five "switched off" encounter tests | Showed Start with the switch off | 2 of 5 | **Not duplicates**: each covers its own part |

**Encounter mode's switched-off tests** cost about 80 s of CI work. PR #522 launches the mode and keeps them on purpose.

**Repeated runs of the same code**

- **`main` re-tests what its PR just passed.** Of 50 recent merges, 43 produced exactly the files the PR had already
  passed with. 19 were docs-only, and each ran the full suite (median 9.7 min).
- **One of those 50 runs failed**, from a random TAG that looked like a flag number. That is since fixed.
- **Code PRs ran the full CI suite a median of 3 times** (31 branches, 7 at most), on top of the builder's and
  reviewer's own runs. §8 has the counts and a proposal.

## 7. CI, and what no test sees

**CI times** (measured over the last 152 full runs, 2026-12-11 to 23): median 9.6 minutes, one in ten over 13.1,
longest 16.0.

**`timings.json` is stale.** 17 of 59 files have no entry, so each is dealt out as if it took 60 seconds. It lists
`play-hits` at 246 s, against a CI median of 545 s.

| Change (all estimated) | Slowest CI job |
|---|---:|
| Today | 9.1 min |
| Re-time only | 9.1 min |
| Re-time and split `play-hits` | 7.2 min |
| The same, six jobs, with `play-loadout` split too | 4.9 min |
| Quick lookup, re-timed, four jobs | 3.9 min |
| **Both shortcuts, re-timed, four jobs** | **2.2 min** |

These use CI's own time for each test, dealt out the way `tools/test-run.mjs` does. The shortcut rows scale that by
the saving measured on this machine. They leave out about a minute of checkout and install.

**What only a real browser sees.** `npm run phone-check` opens the built file from disk in real Chromium and checks
layout, print and touch sizes. CI doesn't run it. It overlaps the suite very little:

| | The suite | `phone-check` |
|---|---|---|
| Rules, undo, saved files, refusals | Yes | No |
| Which controls exist and what they do | Yes | A little |
| Anything visible: blank page, overflow, sizes, overlaps | **No** | Yes |
| Opening from disk (constraint 1) | Only that nothing loads from the network | Yes |
| Runs on every PR | Yes | **No** |

It has already cost something: its recorded frames went stale at PR #463 and `phone-check` failed on `main` until
someone ran it by hand. [`2026-12-23_phone-check-timing.md`](2026-12-23_phone-check-timing.md) (PR #523) shows how to
cut it from 14.4 minutes to between 2 and 4. After that it could run in CI too.

**Proposal 2** is smaller and needn't wait for that. One script opens `dist/` from disk in Chromium, checks that Home,
a wizard step, a sheet and a GM table are visibly drawn, and fails on any page error. `playwright-core` is already
installed for `phone-check`. It would have caught both breaks in §1.

## 8. When the full suite should run

Ken asked two things that share an answer: who runs the full suite during a work order, and whether a PR that only had
to renumber needs all of it again.

### The rule

**One full run for each pushed version, and CI does it.**

| Who | Runs |
|---|---|
| **Builder, after each step** | `test:fast`, plus the test files for what the step touched |
| **Builder, before every push** (first PR, review fixes, or after merging `main`) | `test:fast`, `sample-table` and `codexpack`, every test file the PR changes, and the area run for the screens it changes |
| **CI, on every push** | The build check and the whole suite |
| **Reviewer** | No full run. Reads CI's result for the commit, breaks each new guard to see it fail, runs targeted files, and uses a real browser |
| **`phone-check`** | Locally, once before the PR when `src/ui/`, `src/styles/`, `index.html` or the script itself changed, and again after a fix that touches them |
| **Ready to merge** | CI is green on the exact commit the reviewer cleared, and `main` hasn't moved since. If `main` gained only docs, a trial merge and `verify:docs` is enough |

**This is the conductor's plan, with three changes:**

1. **Add `sample-table` and `codexpack` to the short list.** They take 6 seconds together, and `sample-table` is the
   most common failure the fast tests miss (below).
2. **Run the area tests once before a push, not after every step.** The sheet area alone is about 9 minutes today
   (estimated), so a five-step build spends most of an hour on it.
3. **When `shared.js` changes, don't run all three areas.** That is 95% of the full suite. Run the area the work is
   for and leave the rest to CI.

### Is CI's run really the same?

Yes, for the tests. I checked the four shards: together they hold all 59 files, each exactly once. No test is marked
to skip, and none was skipped in the 8 CI runs I read. The build check runs in the first shard, and the private files
are fetched for all four. CI doesn't run `phone-check`, and it runs Linux.

**What's lost with no full run on Windows:** very little. The app runs in a browser, not in Node. The Windows risks are
line endings and the build scripts. Git forces one line ending, and `build.test` and `codexpack` cover the
scripts, both in the short list. The new real-browser check (proposal 2) adds more than this loses.

### What local full runs have caught

I read the test output recorded in this project's past sessions, 2026-11-19 to 12-23: **266 full local runs, 41 of
which failed.** Some of those were part-way through a build, and a few sessions copy another's record, so treat these
as rough.

| What failed | Runs | Would the short list catch it? |
|---|---:|---|
| Only engine, rules, docs or build tests | 9 | Yes |
| Nothing beyond those but `sample-table` or `voice` | 7 | `sample-table` yes; `voice` (once) no |
| At least one screen test | 18 | Mostly, through the area run or changed files. I can't tell for each |
| Not named in the record | 7 | Unknown |

At least two of the screen failures came back in unrelated sessions, which looks like tests that fail on a busy
machine: a speed check (`208: a search over 200 members…`) and `I4: a pack reads in from Home…`. Fewer full runs at
once would mean fewer of those.

**CI almost never fails after all that:** 8 of 745 PR runs since 2026-10-29. Of the seven whose log still names a test, three
were the shape of a decision entry, two were `sample-table`, one was the rulebook mirror and one was `hostile`.
**The short list would have caught six of those seven.**

### What waiting costs

- **CI's full run is faster than a local one**: a median of 9.6 minutes against about 15 here on a quiet machine
  (estimated), and 22.8 when I ran one beside another session. PR #522's took over 30, by its conductor's account.
- **A CI failure costs about 10 minutes** to see and about 10 more after the fix. A local full run costs its 15 to 30
  minutes *every* time, pass or fail.
- Even if one push in ten failed on CI, that averages about 2 minutes a push, to save at least 15.

### What TM1, TM2 and HF1 did

| | Builder's full local runs | Reviewer's full local runs | CI's |
|---|---:|---:|---:|
| TM1 (PR #511) | 4 | 1 | 5 |
| TM2 (PR #516) | 4 | 3 | 4 |
| HF1 (PR #521) | 3 | 0 | 4 |

The local counts come from the session records, so a run whose output wasn't kept is missing. **HF1's reviewer already
worked the way this rule describes**: they cited CI and the builder's run, ran only `phone-check`'s `hitform` pass,
and still found three problems. In all three reviews the findings came from using the app, reading it against the
order, or breaking the guards. None reports a problem found by its own full `verify`.

**`phone-check` is different.** Whole runs by TM1's and TM2's reviewers did turn things up: frames that had been stale
on `main` since #463, and a result that changed with the clock. Nothing else runs it, which is the case for putting it
in CI once it's fast.

### When only decision numbers changed

Ken's example is PR #522. It was finished, #521 merged first and took Decision 374, so #522 has to renumber.
`verify:docs` won't accept that, because a renumber touches `CHANGELOG.md`, the version, the generated release notes,
and comments and tests that cite the decision.

**#522 isn't a pure renumber.** Decision numbers can't have gaps, so a branch normally renumbers *because* `main`
moved, and has to merge `main` too. #521 and #522 both change `app.js`, `shared.js`, `shadows.css` and `phone-check.mjs`, and
that combination has never been tested.

- **B, the usual case: `main` was merged in.** The rule above already covers it. Run the short list, adding the test
  files the *other* PR changed, then `phone-check` if either side touched the screens, then push. About 2.5 minutes of
  tests instead of a full run (estimated for #522); running the whole sheet area too would add about 9. It can't miss
  anything the suite covers by the time it merges, because CI tests the combined code.
- **A, rarer: only numbers, versions and release notes moved.** A command could prove it, by comparing with the last
  commit CI passed, ignoring the digits after "Decision" and the app version, and refusing if anything else differs. I
  tried this with a throwaway script. It accepted a real renumber (`fe7c3069`, seven code files) and refused three
  merges of `main`. It would then run the engine, rules, docs, build, voice and roster tests, about 1.5 minutes
  (estimated), and skip `phone-check` if it passed on the earlier commit. It could miss a decision number inside text
  the app shows; CI would still run. **I'd not build it**: the short list costs about the same and needs no new tool.

### After the merge

If `main` hasn't moved since CI passed, its own full run repeats the same files: 43 of 50 did. I'd still keep it for
code merges. Nobody waits for it, and nothing on GitHub enforces "hasn't moved": `main` has no branch protection. For
a docs-only merge, run the docs checks instead (proposal 6).

### The lines that would change

This amends Decision 321, so it needs a numbered decision. Line numbers are `main` at `55e0247`.

| Where | Now | Would say |
|---|---|---|
| `CLAUDE.md:43` | `verify`: "before a PR and after review fixes" | "what CI runs on every push; run it yourself when CI can't" |
| `CLAUDE.md:45` | `test:fast`: "verify still gates" | "CI's full run still gates" |
| `CLAUDE.md:46` | Area runs: "the check after each step" | "once before each push" |
| `CLAUDE.md:75–79` | Area run after each step; "Before the PR, and again after review fixes, the full `npm run verify`" | The builder's two rows from the rule above, and "CI's run on the pushed commit is the full run" |
| `docs/WORK-ORDERS.md:373–375` | "an area run after each … and the full `npm run verify` at the end" | "`test:fast` and the step's own test files after each; the pre-push list at the end; CI runs the full suite" |
| `docs/WORK-ORDERS.md`, loop step 5 and the reviewer's prompt | Doesn't say who runs the full suite | "Don't run the full suite: cite CI's result for the commit" |
| `docs/WORK-ORDERS.md:84–87` | "Ready to merge" when nothing must-fix or should-fix is left | Add: "and CI is green on that commit, with `main` not moved since" |
| `close-the-session/SKILL.md:14` | "`npm run verify` passes" | "The pre-push list passes, and CI is green on the pushed commit" |
| `run-a-work-order/SKILL.md:73–75` | "the verify result, and whether CI is green" | "CI's result on that commit, and that `main` hasn't moved since" |
| `cut-a-release/SKILL.md:33` | `npm run verify` | `npm run test:fast`: a release PR changes only notes and versions, and CI runs the rest |
| `.github/pull_request_template.md:27–30, 58` | "`npm run verify`: N tests, 0 fail" | "The pre-push list, by name, and a link to CI's run" |

`CLAUDE.md:73–75` (a full run first on a stale or inherited branch) stays, unless CI already passed on that commit.

## 9. Order of work, and questions for Ken

1. **The shortcuts** (proposal 1), with 3 and 4 in the same PR. Try a newer jsdom first.
2. **The real-browser check** (proposal 2), its own small PR.
3. **`phone-check` in CI**, once the timing audit's proposals are built.
4. **One full run per push** (proposal 7) can go in any time: it's instructions only.
5. **Tidying** (5, 6 and 8), whenever a session is nearby.

| Question | Default |
|---|---|
| 1. Build the shortcuts, accepting that one relies on jsdom's internals, with the four safeguards in §4? | Yes |
| 2. If quick lookup worries you, take quick start alone? It uses only documented functions and helps the GM table most | Take both |
| 3. Add the real-browser check to every code PR? | Yes |
| 4. Once `phone-check` is fast, run it in CI on every code PR, or only before a release? | Every code PR |
| 5. Run only the docs checks on `main` after a docs-only merge? This amends Decision 321 | Yes |
| 6. One full run per pushed version, in CI, with the short lists in §8? | Yes, now |
| 7. Build the command that proves only numbers moved? | No: the short list costs about the same |
| 8. Drop the two duplicates in §6? | Yes |
| 9. Retire a plan's recordings when the plan closes? | Yes |

## 10. How this was done, and its limits

- **Local times** are one run per file on Ken's Windows machine with Node 22, with no other test run detected beside
  them, so read small differences as noise. The 15-minute figure for a full run today is worked out from those times.
- **CI times** are medians over 8 passing runs from 2026-12-22 and 23.
- **The breaks** were made in this worktree one at a time and undone, with each file compared byte for byte afterwards.
  The no-browser result ran both breaks together, with quick lookup on.
- **The shortcuts are prototypes**, loaded from outside the repo. They aren't in this PR.
- **Past sessions** were read from their saved records on this machine, by searching for test summaries.
- **Not tested:** a newer jsdom, either shortcut on CI's Linux machines, a real-browser check in CI, and overlaps
  beyond the ones in §6. Those came from reading the tests, so there may be others.
