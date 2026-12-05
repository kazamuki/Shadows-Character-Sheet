# Q3 — reviewer's handoff (PR #435)

> **Working note for the move. Delete before merge.**

Written 2026-12-04 by the Q3 reviewer (Opus) for a fresh reviewer session on another workstation. The order is
[`Q3-no-lock-without-the-credits-roll.md`](Q3-no-lock-without-the-credits-roll.md). The review on GitHub is
[pullrequestreview-6199821384](https://github.com/kazamuki/Shadows-Character-Sheet/pull/435#pullrequestreview-6199821384).
Ken's voice-pass answer is
[issuecomment-7430372206](https://github.com/kazamuki/Shadows-Character-Sheet/pull/435#issuecomment-7430372206).
Anything for Ken goes to the conductor, not the builder. You don't merge: when nothing must-fix or should-fix is left,
say "Ready to merge" to the conductor.

## Where the review stands

- **Reviewed at** `836f98d` (the builder's head at handover), against the order, not only the diff.
- **Must-fix:** none. **Should-fix:** one (below). **Nit:** one, fixed by me in `60882c8` (below).
- **Waiting on:** the builder's fix commits. A narrow re-review follows (below). Don't re-review the whole PR.

## What I ran, and what it showed

- **Full `npm run verify` on `836f98d`:** 2340 pass, 0 fail, 0 todo (STATE expects 0 todo). That was before #436's
  four-file cap, which `main` has had since `804c4f3`.
- **`npm run phone-check` on the PR:** the frame fixture row reads "no difference", and the run ends "Every width
  fits.". The builder's per-frame diff in the PR body fits §9's drift shape: 24 wizard frames on Stats, Archetype,
  Skills and Review; header and vitals unmoved; `main` and the rail changed in height only; no sheet or Home frame.
- **The "before" on `main` (`9f051f4`)**, in a scratch worktree with its own `npm ci`: a fully spent Street Cyborg with
  the roll blank has only a *warning* on Review, so Lock is open. That reproduces PT5. On the PR it is one to-do error.
- **The re-done sweep.** The UI has four callers of `validate(`: the rail (`wizard.js:18`, error or warn, unchanged),
  `wizNav`, `renderReview` and `refreshNav`. The lock has one writer (`wizard.js:1305`). `tools/outputs.mjs`,
  `phone-check` and `sample-table` set `locked` directly, as tooling. `raiseBases(…, true)` only changes behaviour for a
  stat a trait caps: a stat with no trait never reaches its human max under the floor. `belowFloor` and `statAtCap`
  read `statValue`, so a Focus point already on a capped stat counts, as with the steppers. Nothing the order missed
  turned up in code.
- **Docs:** Decision 334 is under the cap. 162 carries its supersession mark in SCHEMA and INDEX, and PT5 is closed.
  The P4 tests are unedited. Q2's review test is rewritten in place, not deleted.

### The dev preview, with real clicks

The character was built in the page with engine calls (the recipe below) and seeded as `shadows.draft.v1` at step 7.
Then **Resume draft**:

| Action | Lock & Export | Nav | Other |
|---|---|---|---|
| roll blank | disabled | "1 left to do" | "Enter your starting Çredits roll (3d4 × 100)." |
| type 7 | **enabled** | (none) | "Starting Ç 700"; focus stays in the field |
| clear, type 13 | disabled | "1 to fix first" | "A 3d4 roll is 3 to 12. Enter what you rolled." |
| clear | disabled | "1 left to do" | |

**Dwarf on Stats** (a Street Cyborg with the Dwarf disadvantage, every stat at 1, seeded at step 2), then a click on
**Set all to 4**: MOB 3, the other seven at 4, the button disabled, focus on the pool line. The note reads "Every stat is
at 4, Mobility at its cap of 3 (Dwarf)." and the announcer adds "22 Stat Points left.". Stats has no over-cap issue.

## The should-fix (posted inline on `tests/smoke-wizard-expert.test.mjs:1569`)

§10 example 6 and the checklist's "Lock enabled only at 7" can be reached without touching `smokekit.mjs`. The PR's
*Where the order didn't fit* says they can't, because `named()` has five other unspent-point errors. That's true of
`named()`, but a test can build its own fully spent character in the test file from engine calls:

```js
const ch = Engine.newCharacter(); ch.identity.name = "Spent"; ch.identity.archetype = "cyborg"; ch.creation.powerLevel = "street";
const pool = Engine.statPool(ch); let moved = true;
while (moved) { moved = false; for (const s of D.stats) { if (!Engine.statAtCap(ch, s.id) && Engine.nextStatCost(ch, s.id) <= pool.total - Engine.statSpent(ch)) { ch.stats[s.id].base++; moved = true; } } }
const sp = Engine.skillPool(ch).total; moved = true;
while (moved) { moved = false; for (const s of D.skills) { const cur = ch.skills[s.id] ? ch.skills[s.id].rank : 0; if (cur >= Engine.skillRankCap(ch, s.id)) continue;
  const keep = ch.skills[s.id] ? { ...ch.skills[s.id] } : null; ch.skills[s.id] = { rank: cur + 1, ipe: 0 };
  if (Engine.skillSpent(ch) > sp) { if (keep) ch.skills[s.id] = keep; else delete ch.skills[s.id]; } else moved = true; } }
for (const a of D.advantages) { if (Engine.cp(ch).left <= 0) break; if (!Engine.canBuyAdvantage(ch, a)) continue;
  ch.advantages.push({ id: a.id, rank: 1, notes: "" });
  if (Engine.cp(ch).left < 0 || Engine.validate("character-points", ch).some(i => i.level === "error" && !i.todo)) ch.advantages.pop(); }
```

LUCK can't take the CP: Street's Boost cap is 2. This leaves `validate("review")` with **exactly one error**, the Çredits
to-do. The other issues are warnings: one Stat Point left that buys nothing, and Cyborg's rules not being finished.

The builder was asked to:
- (a) make example 6 type and assert: blank → disabled, "1 left to do"; 7 → **enabled**, no `.wiznav-why`; 13 →
  disabled, "1 to fix first"; cleared → "1 left to do";
- (b) make engine example 1 (`engine.test.mjs`, "Q3: a blank Çredits roll is a to-do…") assert exactly one Review error
  on that character. Today it filters by regex on a bare `newCharacter()`;
- (c) mutation-test (a), e.g. `refreshNav`'s `lock.disabled` reading `errors>=0`;
- (d) fix the log's *Worth knowing* line (`docs/log/2026.md`, the Q3 entry) and the PR's *Where the order didn't fit*,
  which both say this can't be done;
- not add the helper to `smokekit.mjs` (§13).

Why it matters: without it, nothing catches the lock staying disabled at 7, for example `refreshNav` and `renderReview`
disagreeing after `rerenderKeepFocus` (the order's §15 trap).

## My nit, fixed: `60882c8`

`tests/hostile.test.mjs`, "Q3: a hostile Çredits roll comes out of migrate a number or blank, and Review holds the lock
for anything its dice can't make". It is §11's totality case, which the PR lacked. It covers `rolls` missing, `rolls` a
string, credits `"seven"`, `{}`, `""`, an out-of-range string, -5, 1e9 and an in-range string. Mutation-tested: drop
`migrate()`'s `fixNull(c.creation.rolls)` and `"seven"` stays a string. The range check compares it false both ways, so
a file would lock with no roll, and the test fails.

## The narrow re-review: what to check

**It starts at `afbf755`, against `60882c8`:** `git diff 60882c8 afbf755`, less #436's own files. The builder's
commits in that range are the should-fix (`a928041`), the merge of `origin/main` (`a9ecb2a`), What's new regenerated for
"Mobility" (`5bdac68`), and its handoff files (`afbf755`). **`afbf755` has not passed a full local verify.** Only those
commits, plus whether any of them touched anything else. Don't `git pull --rebase` this branch: it replays the merge and
conflicts. Use `git fetch` and `git merge --ff-only`, or check out `origin/<branch>` detached.

1. **The should-fix:**
   - the fully spent character is built in the test file, not in `smokekit.mjs`;
   - example 6 shows Lock **enabled at 7** and "1 left to do" / "1 to fix first";
   - example 1 asserts **exactly one** Review error;
   - the PR names the `refreshNav` mutant (or an equivalent) and the test that killed it. Re-run that mutant yourself:
     save the fixed file, mutate, run, copy the saved file back. Never `git checkout` a file you just edited;
   - the log line and the PR body no longer say it can't be done.
2. **Ken's voice pass** (issuecomment-7430372206):
   - the Dwarf note keeps "Mobility";
   - both CHANGELOG drafts ship, the second reading "Mobility" where the draft said "MOB";
   - `npm run changelog` was re-run, so `src/data/shadows-changelog.js` matches (`docs.test.mjs` fails if not).
3. **The `origin/main` merge** (`804c4f3`, #436, the four-file cap):
   - it is a merge, so `60882c8` is still in history;
   - `docs/log/shipped.md` keeps **both** rows, #436's and Q3's;
   - `CLAUDE.md`, `tools/test-run.mjs`, `package.json` and `tests/docs.test.mjs` are as `main` has them.
4. The full `npm run verify` on the final head, green, with 0 todo (it runs four files at once now).

When all four hold: "Ready to merge", to the conductor.

## Learned the hard way

- **Don't check out the PR's branch by name in a second worktree.** I ran `git checkout -B claude/beautiful-hopper-1dd3db`
  in my review worktree, which already had that branch in the builder's worktree. The builder's commits then moved HEAD
  under my files, which showed up as staged reverse changes. Nothing was committed and I detached cleanly, but it could
  have been. Review from a detached HEAD, `git checkout --detach origin/<branch>`, and push with
  `git push origin HEAD:<branch>`.
- **PID 20144 wasn't mine.** It was the `npm run verify` under PowerShell that was running when Ken paused both sessions.
  My only full verify ran through a Haiku subagent in Bash and had finished before the pause.
- **`main` is checked out in the main checkout,** so `git worktree add <dir> main` fails. Use
  `git worktree add --detach <dir> <sha>`, and give it its own `npm ci`. Never link `node_modules`: removing the worktree
  deletes through the link.
- **The preview pane throttles timers.** Wait about 2 s before reading `#announcer`.
- **A `tasklist | grep node` wait never fires** here: the dev server and other sessions run node too. Wait on the task's
  own notification instead.

## Setup on a new machine

```powershell
git fetch origin
git worktree add --detach ..\q3-review origin/claude/beautiful-hopper-1dd3db
cd ..\q3-review
git submodule update --init private
npm ci
npm run test:fast
node tools/devserver.mjs
```

`git submodule update --init private` mounts the CRB mirror: without it about 40 CRB-mirror tests fail, for reasons
nothing to do with the PR. Never junction `private/`. The dev server is `http://localhost:8420` (`.claude/launch.json`
names it `shadows-dev-preview`). To seed a character in the preview:
1. Open the app and build the character in the page with `Engine` (the recipe above).
2. `localStorage.setItem("shadows.draft.v1", JSON.stringify({ ch, step: 7, maxReached: 7 }))`, then reload.
3. Click **Resume draft**. Use step 2 for Stats.
