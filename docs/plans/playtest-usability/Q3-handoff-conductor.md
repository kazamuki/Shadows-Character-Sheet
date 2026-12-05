# Q3 handoff: the conductor

**Working note for the move. Delete before merge.** Written 2026-12-04 by the Q3 conductor (Opus) so Q3 can carry on from another workstation. The builder's side is in `Q3-handoff-build.md` and the reviewer's in `Q3-handoff-review.md`, beside this file.

## Where Q3 stands

- **Order:** `docs/plans/playtest-usability/Q3-no-lock-without-the-credits-roll.md`. Approved by Ken 2026-12-04; QQ21–QQ25 all Default.
- **PR #435**, branch `claude/beautiful-hopper-1dd3db`. Decision 334, app 0.87.1.
- **Review:** posted, with no must-fix and one should-fix (example 6: build a fully spent character in the test file, not in `smokekit.mjs`; assert Lock is enabled at 7; make engine example 1 check for exactly one error; mutant `refreshNav`'s `lock.disabled` to `errors>=0`). The reviewer fixed one nit itself in `60882c8` (a hostile-file Çredits test).
- **Ken's voice pass**, recorded on the PR (https://github.com/kazamuki/Shadows-Character-Sheet/pull/435#issuecomment-7430372206): keep "Every stat is at 4, Mobility at its cap of 3 (Dwarf)."; ship both CHANGELOG drafts, with the second's "MOB" changed to "Mobility"; re-run `npm run changelog`.
- **`main` moved** to `804c4f3` (#436, which caps local test runs at four files at once). The builder merged it into the branch (a merge, not a rebase, so the reviewer's nit commit stays), keeping both `docs/log/shipped.md` rows.
- **Pushed:** the should-fix (`a928041`), the merge (`a9ecb2a`), What's new for "Mobility" (`5bdac68`) and the builder's handoff (`afbf755`), plus `Q3-handoff-pr-body.draft.md`, the updated PR body the builder hasn't applied yet.
- **What's not done:** a full local verify on the latest head (two reboots killed it; the last green run was before the fixture commit), updating the PR body from the draft, the reviewer's narrow re-review (from `60882c8` to the head), "Ready to merge", and Ken's merge.
- **Don't `git pull --rebase` on this branch:** it replays the merge commit and conflicts. Use `git fetch` + `git merge --ff-only`.

## Restarting the loop on the new workstation

1. Check out the branch: `git fetch origin`, `git switch claude/beautiful-hopper-1dd3db`, `git submodule update --init private`, `npm ci`.
2. Start a **builder** session (Sonnet, the branch above, not a fresh cut from `main`) with the building prompt from `docs/WORK-ORDERS.md`, the order's path, and "read `docs/plans/playtest-usability/Q3-handoff-build.md` first and carry on from it".
3. Once the builder has pushed a verified head, start a **reviewer** (Opus) with the reviewing prompt, PR #435, and "read `Q3-handoff-review.md`; this is a narrow re-review, not a fresh review". Give each the other's session id.
4. The conductor (the session Ken talks to) runs the `run-a-work-order` skill from §5 onward: verify the reviewer's "Ready to merge" with `gh pr view 435 --json headRefOid,mergeable` and `gh pr checks 435`, then tell Ken.
5. **Before merge:** delete all four handoff files (`Q3-handoff-*.md`, the PR-body draft included) in one commit on the branch, and run `npm run verify` again.

## Things learned the hard way

- A reboot kills background verifies with no notification. After one, check the branch, commit WIP, and re-run.
- An `npm run verify` (PID 20144) ran under PowerShell from an Opus Claude session outside this order: neither the builder nor the reviewer started it. The conductor's attempt to kill it was refused. Stop such a run yourself if it's in the way.
- Never check out the builder's branch by name in a second worktree (`git checkout -B <branch>`): the two worktrees then share it, and the builder's commits move HEAD under the other one's files. Work on a detached HEAD and push with `git push origin HEAD:claude/beautiful-hopper-1dd3db`.
- After a reboot, the reviewer's dev server on :8420 is down; restart it with `node tools/devserver.mjs`.
- `smoke-readout`'s I4 pack test is a known timing flake under load: re-run it alone before calling it real.

## Next, after Q3 merges

The plan's Q4 (on the sheet), drafted from `main` by the Q3 reviewer (WORK-ORDERS step 7), with a *Carried over* note: the order's miss (example 6 said no character could reach "1 left to do"; one can be built in the test file) and the build's (the reboots and the stray verify).
