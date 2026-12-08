# Work order Q9 — Measure it

**Plan:** [playtest-usability](../playtest-usability.md), session Q9, the plan's last. **The 2026-12-07 playtest has
happened:** Ken and Deighton played on it, and Ken says it went well. Q9 closes the plan, with no deadline. It takes
the playtest as input and re-runs the three critiques beside their 2026-12-03 snapshots, which gives a new audit. It
then packages the app for playtesters who have never played Shadows: a one-page sheet for their GMs and the release
(QQ2). The plan closes on the scores, what moved, and the release.

**Status:** **built 2026-12-07** (#449 the audit, #450 the release, the close in the plan's §7). Drafted 2026-12-07 by Claude (Opus), Q8's reviewer, at the conductor's request. It was **revised the same
day** after Ken's answers, which the conductor relayed: the playtest is done, and there's no timeline. QQ47–QQ50 are
answered (§4). **Approved by Ken 2026-12-07**, in the conductor's session: the revised shape and QQ46 **Default**
("Approve, release after audit").
**Branch:** the session's own, cut from `main` at the commit the conductor names when it starts.
**Runs beside:** nothing. Q1–Q8 are merged.
**Impeccable:** `critique`, three times: the wizard, the sheet and GM mode. Each run is the audit's method,
a design review and the detector, each in its own context (§9).
**Tier:** **Docs**, and no decision. Nothing in `src/`, `tests/` or `tools/` changes. The release is the
`cut-a-release` skill's rename and regenerate (`release:prep`), and it's a release, not a code change. **Stop if** a
step seems to need code (§13): that's a new session under §6 of the plan, not this one.

**The shape, for Ken** (the sequence is QQ46's default).
1. **Ken's playtest notes first.** The session asks Ken what he and Deighton hit, and carries on with whatever he
   gives, even a few lines. Any files go to `private/playtest/2026-12-07/` (QQ48).
2. **The three critiques, re-run** against the same yardstick, timing the same tasks as their 2026-12-04 snapshots,
   with the playtest's stuck points added as tasks.
3. **A new audit:** the scores before and after, the playtest's findings, and PT14–PT21 and Q8's two review notes
   re-ranked. New findings start at PT22 (QQ49). The conductor brings its rankings to Ken.
4. **Release 0.91.0**, or whatever version `main` holds by then.
5. **The packaging sheet**, one printable page for new playtesters' GMs, written against the build that's live.
6. **The plan closes:** each surface's score before and after, what moved, and the release.

**Carried over from Q8** (PR #447):
- *The order's misses.*
  - **A reader the sweep didn't list.** A Codex copy's source tag (`data-eopenentry`, `gm.js:4182`) opens the pack's
    printed entry. After quick stats it disagrees with the row it sits on: for example, BOD 8 on the row and BOD 3 on
    the entry. That's consistent with Decision 188 (a copy owns its block), but before Q8 nothing edited a copy, so
    the two never differed. **Into the new audit** as a candidate finding (§9, step 3).
  - **The New NPC toast covers the new form at 375px.** The "New NPC: Ganger / Undo" toast sits over the quick stats
    form's Weapon field and Save while it shows. That's the general toast rule, not something Q8 added. **Into the
    new audit** too, beside PT19 and PT21.
- *The review's lessons* (for whoever builds from the new audit; Q9 builds nothing):
  - **A form that redraws needs its draft in `S`**, as `S.encCond` and `S.encHit` keep theirs. Q8's quick stats lost
    what the GM typed on Next until review.
  - **"None" should mean what its label says.** "None from the catalog" deleted every armor line, including the GM's
    own, until review.
  - **"What changed" means "what changed from what the form opened with"**, not from a fresh read of the record
    (Q8's BOD 0).

**Pre-flight**, on `main` at `e9d3ffe` (after #447):
- **Versions.** The app is **0.91.0**. `CHANGELOG.md` has `## [Unreleased] — app 0.91.0`, with Q7's and Q8's GM mode
  lines (Q7's 0.90.0 was never released alone). **The live site is v0.89.0**, released 2026-12-07 with Q1–Q6 (STATE
  §5). `FEATURES` is `{ gm:true, crank:true }` (`shared.js:125`), so neither feature launches here, and the release
  needs no switch.
- **The release is the `cut-a-release` skill as written:** `release:prep` dates the heading as `v<X> — <date>` and
  regenerates What's new, then `verify`, then `release:check`. A PR follows, then the **release** workflow from
  `main`, and finally the footer on charactersheet.shadowsrpg.com reads the new version. STATE §5's "live site"
  sentence is the only STATE edit a release makes. **The release notes are player-facing.** If other sessions merge
  before Q9's release, it ships their lines too, and the version is whatever `main`'s `[Unreleased]` heading says.
- **The snapshots** the critiques compare against are in `.impeccable/critique/`, committed:
  `2026-12-04T00-10-20Z__src-ui-wizard-js.md` (25/40), `2026-12-04T02-26-59Z__src-ui-sheet-js.md` (24/40), and
  `2026-12-04T03-00-37Z__src-ui-gm-js.md` (26/40). Each has a **Tasks** list with tap counts, for example GM mode's
  "First-time GM: ~14 taps + typing + OS file dialog". The re-run times **the same tasks**, so the numbers compare.
- **A trap in the snapshots' history.** Each snapshot keys its target by an absolute path (`target_identity:
  "file:C:\\Users\\kazam\\Github\\Shadows-Character-Sheet\\src\\ui\\gm.js"`). A session in a worktree has another
  path, so the tool may call its run a "first run for this target" and draw no trend. **Compare against the named
  2026-12-04 file by hand, whatever the tool says.**
- **The yardstick** is `PRODUCT.md`, *The usability yardstick* (Ken, 2026-12-03). The audit's §0 has the jobs per
  surface: the sheet's three glance questions, the wizard's learner and veteran, and GM mode's "play first" with the
  first-time GM.
- **What the playtest may have left behind.** Don't assume filled sheets exist: nothing was handed out before the
  game. A table file keeps its last 500 actions in `audit` (`TABLE_AUDIT_MAX`, `engine.js:7668`), and a character file
  keeps its own `audit` (`engine.js:156`), each entry timestamped. **If Ken still has the table and characters from
  the game in his browser, exporting them shows what was done and when**, which helps alongside his account. These
  files carry people's characters, so they go to `private/playtest/2026-12-07/` and never into this public repo
  (QQ48).
- **No sheet exists yet.** The only mentions are the plan's §3 and the audit's §5 ("a one-page sheet for where
  players got stuck; that sheet is the next audit's input"). Nothing under `docs/` is printable for a player or GM
  today.
- **How a first-time GM starts** (for the packaging header): Home → **Run a table** (`gm.js:298`), in the "Running the
  game?" line at the bottom of Home. GM mode is on for everyone (`FEATURES.gm`). There's no Threats pack by default, so
  a GM builds NPCs with Q8's quick stats or on Cast.
- **Where the next ids come from.** PT1–PT21 are registered in `INDEX.md` §2, and the last question is QQ45 (Q8).
  This order takes **QQ46–QQ50**. The new audit takes **the next free PT number** at the time it's written (`PT22`
  on `e9d3ffe`, QQ49).

---

## 1. Goal and Done when

The plan ends knowing, by measurement and from the playtest, what the eight sessions moved on each surface against
Ken's yardstick, and what's next. New playtesters get the build that was measured, and their GMs get a sheet that
brings back what they saw.

**Done when:**
- Ken's playtest account is recorded: in the new audit as findings (by surface, with no one's name), and in
  `private/playtest/2026-12-07/` if he gave files or a written account.
- Three new snapshots are in `.impeccable/critique/`, one per surface, each with its score, its P-counts and the same
  Tasks as its 2026-12-04 snapshot, timed again.
- A new audit, `docs/audits/<date>_playtest-feedback-audit.md`, has:
  - a table per surface with the score and the tap counts before and after;
  - the playtest's stuck points, each with the surface and the yardstick job it fails;
  - PT14–PT21 and Q8's two notes re-ranked: before the open playtest, after it, or dropped;
  - new findings from PT22, registered in INDEX §2.
- The plan's §3 or a new plan has the next session(s) for whatever the audit puts before the open playtest, or says
  there are none.
- The live site's footer reads the released version, and the GitHub Release has both HTML files attached.
- The packaging sheet, `docs/playtest/stuck-sheet.md`, is merged, and it names the live site.
- The plan is closed: its Q9 row built, the scores in its close, STATE's row rewritten, a `shipped.md` row, a log
  entry, and the plan moved to `plans/archive/` as finished plans are.

## 2. Tier, versions, numbers

- **Tier:** Docs. No decision, and no flag.
- **App:** none. The release ships `main`'s `[Unreleased]` version as it stands (0.91.0 today). If the new audit's
  fixes come later, they're a new session's bump.
- **Game data, schema:** none.
- **Ids:** QQ46–QQ50 here. The new audit's findings start at PT22 (QQ49).

## 3. Decisions

None. A Docs session makes no choice that the ledger records. If the audit proposes one, it's a proposal for a new
session, numbered when that session builds it (`CLAUDE.md`, *Decisions*).

## 4. Questions for Ken

Each has a default. A blank is **Default**.

**Answered by Ken on 2026-12-07, as the conductor relayed them:** QQ47–QQ50, all **Default**. On QQ46 Ken said:
"We did the playtest today, which went well! So we are not on any timeline now, I am just looking to close out the
plan now!" The first draft's QQ46 (release before the playtest) no longer applies, and **QQ46 is open again with a
new default.** **Answered by Ken, 2026-12-07: QQ46 Default** ("Approve, release after audit"), in the conductor's session.

- **QQ46: The order of the close-out.** **Default:**
  1. Ken's playtest notes;
  2. the three critiques;
  3. the new audit, with Ken's rankings;
  4. the release;
  5. the packaging sheet;
  6. the plan's close.

  The release comes **after the audit**, so the audit can say if anything must ship first. It also comes **before the
  sheet**, so the sheet describes the build its readers get, and its "getting started" names what's live. The plan
  closes **without waiting** for the sessions the audit raises: they're new work under the plan's §6 or a new plan,
  and they ship in their own release.
  - **Alternative A:** the sheet, then the release, as the conductor sketched it. That works too, but the sheet would
    be written against `main` rather than the live build.
  - **Alternative B:** hold the release until the audit's "before the open playtest" sessions are built, so new
    playtesters get those fixes in their first build. The plan then stays open until they land.
  - *Recommendation: the default.* QQ2's rule is that a release waits for the plan, and the plan's own sessions are
    done. Holding it for work the audit hasn't found yet turns a close into an open-ended wait.
- **QQ47: What the packaging sheet is, and where it lives.** **Default: one printable Markdown page,
  `docs/playtest/stuck-sheet.md`** (draft in §9), printed from GitHub. **Answered: Default.** Ken's words: "Markdown
  sheet; evidence in private/ (Recommended)". The alternative was a printable HTML page attached to the Release, a
  Fix-tier change to the release workflow.
- **QQ48: Where the playtest's evidence goes.** **Default: Ken's private repo, in `private/playtest/2026-12-07/`**:
  his account and any files from the game. The new audit cites what it found there, but never copies a player's name
  or character into this public repo. **Answered: Default**, with the same answer as QQ47.
- **QQ49: How the new audit numbers what it finds.** **Default: a new audit file that continues the PT ids**, from
  `PT22`, in INDEX §2's PT block. PT14–PT21 keep their ids and get a new rank. **Answered: Default.** Ken's words:
  "PT22 next; one Opus session (Recommended)".
- **QQ50: Who runs Q9.** **Default: one Opus session, with no builder and no reviewer.** Q9 is Docs (`WORK-ORDERS.md`,
  *Which work goes through it*). Its judgment is the critiques', each already two isolated assessments. The conductor
  reads the audit before Ken, and Ken approves its rankings like a plan's questions. **Answered: Default**, with the
  same answer as QQ49.

## 5. The assumption sweep

Q9 changes no code. Its rows are the documents it writes and what reads them.

| What changes | True today, where | True after | What reads it |
|---|---|---|---|
| `private/playtest/2026-12-07/` | doesn't exist | Ken's account and any files | the new audit (by surface, with no names); nothing in this repo links into it by file name |
| `.impeccable/critique/` | three 2026-12-04 snapshots for these targets | three more | the new audit, which cites each by file name; Impeccable's own history (the path trap above) |
| A new audit | the last is `2026-12-03_playtest-usability-audit.md` | `<date>_playtest-feedback-audit.md` | INDEX §1 and §2 (the new PT ids); the plan's §3 and §6; STATE's row |
| PT14–PT21's status | **held** in INDEX §2, "after the playtest" | re-ranked: before the open playtest, after it, or dropped | INDEX §2 (each line's status); the plan's §4 |
| The live site | v0.89.0 (STATE §5) | the released version | STATE §5's live-site sentence; CHANGELOG's dated heading; What's new (`shadows-changelog.js`, regenerated by `release:prep`); `docs.test.mjs` (versions agree) |
| CHANGELOG's heading | `## [Unreleased] — app 0.91.0` | `## v0.91.0 — <date>` (or `main`'s version then) | `release:check`; the release workflow's notes; `npm run changelog`; the next session's bump, which opens a new `[Unreleased]` |
| `docs/playtest/` | doesn't exist | the packaging sheet | INDEX §1 (what's in each folder under `docs/`): the new row goes in its table |
| The plan | open, Q9 unbuilt | closed, in `plans/archive/` | STATE §3's row; INDEX §1's plan list; every Q order's `../playtest-usability.md` link, which moves with the folder: **check each order's relative links after the move** |

**What text points at what this changes.** Grep for "Q9", "Measure it", "one-page sheet", "stuck" and "live site is"
in `docs/`, and give each hit its update: the plan's §3 row and section, the audit's §5, STATE §3 and §5, and INDEX.
The plan's §3 still describes Q9's step 1 as a pre-playtest sheet: rewrite that paragraph to match what happened.

## 6. Read first

- `CLAUDE.md`: *Change tiers* (Docs), *Versions*, *Working rhythm* (releasing).
- `docs/plans/playtest-usability.md`, all of it; the audit `docs/audits/2026-12-03_playtest-usability-audit.md`, §0
  and §3; `PRODUCT.md`, *The usability yardstick*.
- The three 2026-12-04 snapshots, named above.
- The skills `cut-a-release` and `close-the-session`.

## 7. Out of scope

- **Any fix the critiques or the playtest find.** They go to the new audit and then to a new session (plan §6), even
  a one-line CSS fix.
- Any app, data, test or tool change, including a third Release asset (QQ47's alternative).
- PT14–PT21 themselves: Q9 ranks them and doesn't build them.
- Anything in `private/` beyond `private/playtest/2026-12-07/`.

## 8. The shapes

No data keys, saved-file fields, or engine functions. The files:
- `private/playtest/2026-12-07/notes.md`, Ken's account as he gave it, plus any exports he adds.
- `.impeccable/critique/<timestamp>__src-ui-{wizard,sheet,gm}-js.md`: Impeccable's own format, as the 2026-12-04 files
  have it.
- `docs/audits/<date>_playtest-feedback-audit.md`: in the 2026-12-03 audit's shape (§0 How to read this, then a
  section per rank, then Raised and already settled, then How to run it), with a *Before and after* table first.
- `docs/playtest/stuck-sheet.md`: the packaging sheet (§9).

## 9. The steps' content

**Step 1: Ken's playtest notes.** The session's first message asks Ken, in one short question, what he and Deighton
hit at the playtest. It asks for anything that slowed them, anything they had to look for, and anything that worked
better than expected, per surface (making a character, playing, running the table), and for any exports or photos
he kept. **It carries on with whatever he gives**, even a few lines. A short account is still the playtest's
evidence, and the critiques fill in the rest. It writes his words to `private/playtest/2026-12-07/notes.md` as he
gave them, and commits that in the private repo.

**Step 2: the critiques.** Run each surface's critique against the yardstick in `PRODUCT.md`, as in the 2026-12-03
run: a design review that drives the app (the dev preview at `main`) on its own throwaway characters and table, at
1280px and 375px, counting taps, and the detector in its own context. **Time the same tasks as the 2026-12-04
snapshot**, and add the playtest's stuck points as tasks of their own.

**Step 3: the new audit.**
- *Before and after*, per surface: the score, the P1s, and each task's taps or result, from both runs.
- *The playtest*: each point from Ken's account, with its surface and the yardstick job it touches. A point that
  worked goes in too, as what moved.
- *Re-ranked*: PT14–PT21, Q8's two notes (the Codex copy's tag, the toast over the form), and anything new from PT22.
  Each one goes **before the open playtest**, **after it**, or is **dropped**, with a line of why, and a tier as the
  2026-12-03 audit gives one.
- *Raised and already settled*: anything a critique repeats that the ledger settled (Decision 130), as the last
  audit's §4 does.
- *How to run it*: the next session(s) for the "before" list, sketched for the plan's §6 or a new plan.

**Step 4: the release.** The `cut-a-release` skill, from `main`.

**Step 5: the packaging sheet.** It's one printed page for a GM whose players have never played Shadows, and its
words are for Ken's pass. A draft:

> **Shadows playtest: getting started, and where did you get stuck?**
>
> **The app** runs in your browser at **charactersheet.shadowsrpg.com**, with nothing to install. It also works offline
> as one file: download `shadows-character-sheet.html` from the latest release and open it.
> **Players:** New character, and the wizard walks you through it. **GM:** on Home, **Run a table**. In a fight,
> Encounters → **From the cast** makes an NPC, and **Stats** gives it HP, armor and an attack.
>
> Fill in a row each time someone stopped to look for something, asked, or gave up. A few words are plenty. You don't
> need to note anything that went smoothly.
>
> **Making a character.** Picking an archetype and what it needs · spending stats and skills · the Çredits roll and
> the lock.
> **Playing** (each should take a glance, or one tap at most). How much HP do I have, and what Pain Level am I at? ·
> How much damage did I just take, and what did it do? · What skill do I use, and what do I roll?
> **Running the table** (with the players waiting). Putting an NPC into a fight and giving it stats · what does this
> NPC roll, and how hurt is it? · finding a person, place or note mid-scene.
>
> | Making / Playing / Running | What they were trying to do | Where they stopped | What they did instead |
> |---|---|---|---|
> | | | | |
> | | | | |
> | | | | |
> | | | | |
>
> *After the game, please press **Export the table**, ask each player to Export their character, and send this page
> and the files back.*

**Step 6: the close** (§14).

## 10. Worked examples

Q9 has no tests to write. Its checks are things done and seen:
1. **The playtest is in:** the audit's *The playtest* section has a line for each point in Ken's notes.
2. **The comparison:** each new snapshot names its 2026-12-04 counterpart, and the audit's *Before and after* table
   reads both.
3. **The release:** charactersheet.shadowsrpg.com's footer reads the released version, and the GitHub Release has both
   files.
4. **The sheet:** printed from GitHub at A4 and US Letter, it fits one page.
5. **No names:** the new audit and the public repo hold no playtester's name or character (grep the audit for the
   names in Ken's notes).

## 11. Tests beyond the examples

`npm run verify:docs` on every PR that touches only `docs/` and `.impeccable/` (Decision 321). The snapshots are
`.md` files, and `tools/test-run.mjs` (`isDocsOnly`, `:90`) counts any `.md` as docs. The release PR touches
`CHANGELOG.md` and `src/data/shadows-changelog.js`, so it runs the full `npm run verify` and `release:check`, as the
skill says.

## 12. Steps

Under QQ46's default:
1. **Ken's notes.** Ask Ken (§9, step 1), then write `private/playtest/2026-12-07/notes.md`. Run
   `git submodule update --init private` first.
2. **The critiques.** One per surface, each as two isolated subagents (design review, then the detector), against
   the dev preview at `main`. Commit the three snapshots.
3. **The new audit**, from the snapshots and Ken's notes, with the INDEX §2 lines for the new ids and PT14–PT21's
   statuses updated. Run `verify:docs`, then open a PR. **The conductor brings its rankings to Ken**, and the PR
   merges with his answers.
4. **The release.** The `cut-a-release` skill on a branch from `main`: `release:prep`, read the notes, STATE §5's
   sentence, `verify`, `release:check`, then a PR. Once Ken merges it, run the workflow from `main` with the version,
   and confirm the footer.
5. **The packaging sheet.** `docs/playtest/stuck-sheet.md` from §9's draft, with INDEX §1's row for `docs/playtest/`.
6. **The close** (§14), in the same PR as step 5. Run `verify:docs`.

## 13. Stop and ask

- If a step needs code, data, tests or tools (even a link in the app to the sheet).
- If Ken's notes name something broken, not merely slow: report it to the conductor before the critiques, because it
  may be a fix that should ship in the release.
- If a critique's score drops on a surface the plan touched. Report it before the audit ranks anything.
- If the release's `release:check` refuses for anything but the heading (for example a feature switch, or a version
  mismatch).
- If the live site's footer doesn't read the released version after the workflow.

## 14. Close-out

- The `close-the-session` skill, for *Docs*, plus the plan's close:
  - the plan's Q9 row marked built, and a closing paragraph with the scores before and after and what the release
    shipped;
  - STATE's *Playtest usability* row rewritten as done, pointing at the new audit and its next session(s);
  - a `docs/log/shipped.md` row, and a `docs/log/2026.md` entry;
  - the plan and its `playtest-usability/` folder moved to `plans/archive/`, with every relative link inside them
    checked.
- **PR titles:** `docs(audits): the playtest's feedback (Q9)`, `docs(changelog): <version>'s section takes its tag's
  name`, and `docs(plans): Q9, the packaging sheet and the playtest-usability plan's close`.
- **Before Ken sees the audit:** the conductor reads it (QQ50).

## 15. Handing it over

One Opus session (QQ50), with this order's path and the conductor's note of Ken's answers. This order's traps:
- **Ask Ken first, then carry on with what he gives.** Don't wait for filled sheets: none were handed out.
- **Nothing gets fixed here.** A finding goes to the audit, even one line.
- **Compare against the named 2026-12-04 snapshots by hand.** The tool's history keys by path, and a worktree's
  path differs.
- **No playtester's name or character goes in the public repo** (QQ48).
- **The release notes are what players read:** the `[Unreleased]` lines as written, in player voice.
- **Fetch, then fast-forward, before every push**, and check that CI ran on each PR's head.
