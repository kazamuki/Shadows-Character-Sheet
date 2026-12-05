> **Working note for the move. Delete before merge.** (Also delete `Q3-handoff-pr-body.draft.md` beside it.)

# Q3 builder handoff

For a fresh builder session on a new machine. Order: `Q3-no-lock-without-the-credits-roll.md` (read it and `CLAUDE.md` first). PR: https://github.com/kazamuki/Shadows-Character-Sheet/pull/435, branch `claude/beautiful-hopper-1dd3db`. Rules from the order's §13 (*Stop and ask*) still hold; anything for Ken goes to the conductor session (`local_fb8af67d-0623-438c-8961-15b692bbbc3d`), never the reviewer (`local_c69d8d0f-afc9-4ec6-9937-5c0040ac69f8`).

**The pushed head has NOT passed a full local verify.** The last green full verify (2340 tests, 0 fail, 0 todo) was on the commit before the fixture re-record and before the reviewer's push, the merge of `origin/main` (`804c4f3`, #436), the should-fix and the voice-pass edit. Three further full verifies were killed by reboots or pauses. CI is the other check.

## Setup on a new machine

```powershell
git submodule update --init private
npm ci
```
Then `npm run test:fast` (the four-file cap from #436 applies; `SHADOWS_TEST_JOBS` changes it).

## Where the build stands (order §12)

1. Submodule, baseline `test:fast`, `test:wizard`: done.
2. Examples 1–7 written, failing on `main`: done. With `main`'s `engine.js` swapped in, 5 engine tests fail (the 4 Q3 engine tests and the rewritten Q2 test); example 3 fails because `validate("review")` *throws* on `main` when a power level has no `startingCredits`. Example 7 passes on `main` by design.
3. Engine: Çredits to-do and range error; `raiseStatsToFloor` stops at a cap; new export `Engine.belowFloor`: done.
4. Stats button `disabled` (reads `belowFloor`), note and announcement: done. Copy: "Every stat is at 4, Mobility at its cap of 3 (Dwarf)."
5. Expected breaks (§13): done by hand. Q2's review test rewritten in place and renamed "Q2 review (Q3 rule): Set all to 4 stops at a stat's trait cap, …"; `smoke-sheet-archetypes-kinds` "Decision 162…" gets `rolls.credits = 7`. No other test broke.
6. Mutation tests: done except the two reported under *Left*. See the table.
7. Dev preview with real clicks: done (Dwarf Set all to 4; Review blank and 13). 7 and cleared were only covered by the smoke test.
8. Close-out docs: done (Decision 334 in SCHEMA and INDEX, 162's marks, PT5 closed, plan row, STATE, shipped row #435 above #436's, log, CHANGELOG, bump 0.87.1). Full verify: **not done on the pushed head.**
9. Fixture: done, last. Recorded after the other changes; the regex also takes "imported"; two later `npm run phone-check` runs read "no difference" and "Every width fits."
10. Pull before every push: yes.

**Review (round 1, `Q3 review`):** must-fix none; nit fixed by the reviewer (`60882c8`, totality test for a hostile Çredits roll in `hostile.test.mjs`): in the branch. **Should-fix 1: done** (spent-character lock test, below). Not yet told to the reviewer: it needs a message once the push is verified.

**Ken's voice pass** (PR comment https://github.com/kazamuki/Shadows-Character-Sheet/pull/435#issuecomment-7430372206): keep the Stats note as built; both CHANGELOG lines ship, the second reading "a Dwarf's Mobility at 3". **Done** (CHANGELOG edited, `npm run changelog` rerun, committed).

## Committed but not verified

- The merge of `origin/main` at `804c4f3` into this branch (commit `a9ecb2a`; the only conflict was `docs/log/shipped.md`, resolved by keeping both rows, #436's first).
- The should-fix commit, the log line, the changelog regeneration.
- Everything after the last green verify: the fixture and regex commit, the reviewer's hostile test, the above.

## The should-fix, as built

The order's example 6 (lock enabled only at 7) couldn't use `smokekit`'s `named()` (five other Review errors). Both `engine.test.mjs` and `smoke-wizard-expert.test.mjs` now build their own helper `spentOnlyCredits()`: a Street Level Professional, specialization `focused-skills`, natural advantages `[{id:"danger-sense", rank:2}]`, stats and skills stepped round-robin while the pool pays and the cap allows, advantages bought while CP last. `validate("review")` then has exactly one error, the Çredits to-do. The smoke test: blank → disabled and "1 left to do"; 7 → enabled, no `.wiznav-why`; 13 → disabled, "1 to fix first"; cleared → "1 left to do". `smokekit.mjs` is untouched (§13).

## Mutation results

| Mutant | File | Killed by |
|---|---|---|
| blank roll `T` → `W` | `engine.js` | engine "Q3: a blank Çredits roll is a to-do that holds the lock" |
| range check dropped (`else if (false)`) | `engine.js` | engine "Q3: a Çredits roll its dice can't make is wrong" |
| `raiseBases(…, false)` in `raiseStatsToFloor` | `engine.js` | engine "Q3: Set all to 4 stops a stat at its trait's cap" and "Q2 review (Q3 rule): …" |
| button `disabled` back to `D.stats.some(base<floor)` | `wizard.js` | `smoke-wizard-steps` "Q3: Set all to 4 with a Dwarf greys out once MOB is at its cap" |
| `blocked` ignores to-do errors (`&& !i.todo`) | `wizard.js` | `smoke-wizard-expert` "Q3: Lock & Export waits for the Çredits roll" |
| `refreshNav`'s `lock.disabled=errors>=0` | `wizard.js` | **survives.** `refreshNav()` has callers only at `wizard.js` ~1116, 1130, 1295 and 1324 (option text, selects, identity inputs, write-in), none of which `renderReview` draws (`sed -n '/^function renderReview/,/^function /p' src/ui/wizard.js \| grep -c 'data-id=\|data-sel=\|data-opttext'` gives 0). Typing the roll redraws through `renderReview`'s `blocked`. Report it as a surviving mutant on a line Review's inputs don't reach. |

To redo a mutant: save the fixed file, mutate with `sed`, run the one file (`node --test tests/smoke-wizard-expert.test.mjs`, about 5 minutes here), copy the saved file back. Never `git checkout` a file you just edited.

## Left, in order

1. `git fetch`; check `git status` is clean and `git log` shows this note's commit.
2. Full verify, in the background: `npm run verify > verify.txt 2>&1`. If a test fails, re-run its file alone before calling it real. `smoke-readout`'s "I4: a pack reads in…" is a known timing flake under load: re-run it alone, and say so in the PR if it fires.
3. Update the PR body. `Q3-handoff-pr-body.draft.md` is the current body with the should-fix and review-round notes already written in; apply it with `gh pr edit 435 --body-file <that file>` after checking the numbers (test count) against step 2, then delete the draft file.
4. Delete this note and the draft (and, once it exists, leave the reviewer's `Q3-handoff-review.md` to the reviewer).
5. `git pull --rebase` (§12; your branch has a merge commit, so tell the conductor before rebasing over it if the remote moved), then push.
6. Message the reviewer: what changed since `60882c8` (merge of `804c4f3`, should-fix, Ken's voice pass, the surviving `refreshNav` mutant with its evidence) and the verify result. Say Ken's voice answers are folded in.
7. `mcp__ccd_pr__get_status`; watch CI. Don't merge.

## Learned the hard way

- `git pull --rebase` once left a staged deletion of the reviewer's new test in `tests/hostile.test.mjs` when it errored on a dirty tree: check `git status` and `git restore --staged --worktree <file>` rather than committing blindly.
- The shell here is old bash and refuses backticks and arrays; write scripts to a file and run them.
- `named()`'s character has five Review errors (stat, skill and CP points, Aberration, Focus roll), so no `named()` test can reach "1 left".
- The preview pane throttles timers: the announcer's text lands about 1.5 s late; a quick `javascript_tool` read sees it empty.
- Each smoke file takes about 5 minutes under load; run them in the background and wait for the notification rather than polling.
- Edit docs with a Python script that preserves the file's newline style (`newline=''`); `docs/log/2026.md` contains non-ASCII and `grep` calls it binary (use `grep -a`).
- INDEX's 162 line gets its mark as ` → **superseded in part by 334**` at the end of the line; SCHEMA's mark goes after the entry's last bullet (`docs.test.mjs` rejects a line under the title that isn't the date line).
