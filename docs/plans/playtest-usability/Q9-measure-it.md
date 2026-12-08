# Work order Q9 — Measure it

**Plan:** [playtest-usability](../playtest-usability.md), session Q9, the plan's last. It has three steps (QQ12): the
2026-12-07 playtest and a sheet for where people got stuck; the three critiques re-run beside their 2026-12-03
snapshots, with the playtest folded in, as a new audit; and the packaging for playtesters who have never played
Shadows, which is the release (QQ2) and the same sheet for their GMs. The plan closes on the scores, what moved, and
the release.

**Status:** drafted 2026-12-07 by Claude (Opus), Q8's reviewer, at the conductor's request. **Waits on Ken:**
QQ46–QQ50 (§4), and the sequence most of all (QQ46), because the playtest is today.
**Branch:** the session's own, cut from `main` at the commit the conductor names when it starts. A step that ships on
its own (the sheet, the release) is its own small PR (QQ46).
**Runs beside:** nothing. Q1–Q8 are merged.
**Impeccable:** `critique`, three times: the wizard, the sheet and GM mode. Each run is the audit's method,
a design review and the detector, each in its own context (§9).
**Tier:** **Docs**, and no decision. Nothing in `src/`, `tests/` or `tools/` changes. The release is the
`cut-a-release` skill's rename and regenerate (`release:prep`), and it's a release, not a code change. **Stop if** a
step seems to need code (§13): that's a new session under §6 of the plan, not this one.

**The shape, in five lines, for Ken.**
1. **Release 0.91.0 first** (QQ46's default). GM mode's surface is finished, and QQ2 allows a release per surface. The
   playtest, the critiques and the new playtesters then all see one build: the live site.
2. **The stuck-sheet**, one printable page (draft in §9): the yardstick's jobs as prompts, plus blank rows. It's ready
   before the playtest, as its own docs PR.
3. **After the playtest**, the three critiques are re-run against the same yardstick and compared with their
   2026-12-03 scores and tap counts. Ken's and Deighton's sheets are folded in, and the result goes in **a new audit**.
   It re-ranks PT14–PT21 and the two notes from Q8's review. New findings take the next free PT ids.
4. **Packaging:** the same sheet with a short "getting started" header for the GMs of new playtesters, and the live
   site's link.
5. **The plan closes:** each surface's score before and after, what moved, and the release.

**Carried over from Q8** (PR #447):
- *The order's misses.*
  - **A reader the sweep didn't list.** A Codex copy's source tag (`data-eopenentry`, `gm.js:4182`) opens the pack's
    printed entry. After quick stats it disagrees with the row it sits on: for example, BOD 8 on the row and BOD 3 on
    the entry. That's consistent with Decision 188 (a copy owns its block), but before Q8 nothing edited a copy, so
    the two never differed. **Into the new audit** as a candidate finding (§9, step 2).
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
- **The release is the `cut-a-release` skill as written:** `release:prep` dates the heading as `v0.91.0 — <date>`
  and regenerates What's new, then `verify`, then `release:check`. A PR follows, then the **release** workflow from
  `main`, and finally the footer on charactersheet.shadowsrpg.com reads 0.91.0. STATE §5's "live site" sentence is
  the only STATE edit a release makes. **The release notes are player-facing**, and the section carries Q7's and Q8's
  lines as written (no ids): a release made now is GM mode's.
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
- **What the playtest leaves behind, besides the sheets.** A table file keeps its last 500 actions in `audit`
  (`TABLE_AUDIT_MAX`, `engine.js:7668`), and a character file keeps its own `audit` (`engine.js:156`). Each entry is
  timestamped. **Exporting the table and each character after play** records what was done and when, which shows
  where time went beside the sheet's "where we stopped". These files carry people's characters, so they go to Ken's
  private repo or nowhere, never into this public one (QQ48).
- **No sheet exists yet.** The only mentions are the plan's §3 and the audit's §5 ("a one-page sheet for where
  players got stuck; that sheet is the next audit's input"). Nothing under `docs/` is printable for a player or GM
  today.
- **How a first-time GM starts** (for the packaging header): Home → **Run a table** (`gm.js:298`), in the "Running the
  game?" line at the bottom of Home. GM mode is on for everyone (`FEATURES.gm`). There's no Threats pack by default, so
  a GM builds NPCs with Q8's quick stats or on Cast.
- **Where the next ids come from.** PT1–PT21 are registered in `INDEX.md` §2, and the last question is QQ45 (Q8).
  This order takes **QQ46–QQ50**. The new audit takes **the next free PT number** at the time it's written, not a
  reserved one.

---

## 1. Goal and Done when

The plan ends knowing, by measurement, what the eight sessions moved on each surface against Ken's yardstick, and
what's next. New playtesters get the build that was measured, and their GMs get a sheet that brings back what they
saw.

**Done when:**
- The stuck-sheet is merged (as `docs/playtest/stuck-sheet.md`, QQ47) before the playtest starts, or as soon after
  as Ken says.
- The live site's footer reads **app 0.91.0**, and a GitHub Release `v0.91.0` exists with both HTML files attached
  (if QQ46 is Default, before the playtest).
- Three new snapshots are in `.impeccable/critique/`, one per surface, each with its score, its P-counts and the same
  Tasks as its 2026-12-04 snapshot, timed again.
- A new audit, `docs/audits/<date>_playtest-feedback-audit.md`, has:
  - a table per surface with the score and the tap counts before and after;
  - the playtest's stuck points, each with the surface and the yardstick job it fails;
  - PT14–PT21 and Q8's two notes re-ranked: before the open playtest, after it, or dropped;
  - new findings with the next free PT ids, registered in INDEX §2.
- The plan's §3 has its next session(s) for whatever the audit puts before the open playtest, or says there are none.
- The packaging page, the sheet with its "getting started" header, is merged, and it names the live site.
- The plan is closed: its Q9 row built, the scores in its close, STATE's row rewritten, a `shipped.md` row, a log
  entry, and the plan moved to `plans/archive/` as finished plans are.

## 2. Tier, versions, numbers

- **Tier:** Docs. No decision, and no flag.
- **App:** none. The release ships 0.91.0 as it stands. If the new audit's fixes come later, they're a new session's
  bump.
- **Game data, schema:** none.
- **Ids:** QQ46–QQ50 here. The new audit's findings take the next free PT number (`PT22` on `e9d3ffe`) when they're
  written.

## 3. Decisions

None. A Docs session makes no choice that the ledger records. If the audit proposes one, it's a proposal for a new
session, numbered when that session builds it (`CLAUDE.md`, *Decisions*).

## 4. Questions for Ken

Each has a default. A blank is **Default**.

- **QQ46: The sequence, and when the release happens.** **Default: the release first, then the sheet, then the
  playtest, then the critiques and the new audit, then the packaging and the plan's close.** GM mode's surface (Q7,
  Q8) is finished, and QQ2 allows a release per surface, as 0.89.0 was for the wizard and the sheet. So **0.91.0 goes
  live today, before the playtest**, and the playtest, the critiques and the new playtesters all measure the build
  that's live. **Alternative A:** release last, at the plan's close. The playtest runs on a build of `main`
  (`dist/shadows-character-sheet.html`), and the live site stays on 0.89.0 until then, so Ken's GM mode shows Q7 and
  Q8 and a new playtester's doesn't. **Alternative B:** the sheet first and the release right after the playtest,
  if Ken would rather not release on playtest day.
- **QQ47: What the stuck-sheet is, and where it lives.** **Default: one printable Markdown page,
  `docs/playtest/stuck-sheet.md`** (draft in §9). It's by surface, with the yardstick's jobs as prompts and blank rows
  for "where we stopped". Print it from GitHub. The same page, with a getting-started header, is the packaging for new
  playtesters' GMs. **Alternative:** a printable HTML page attached to the Release as a third file. That changes the
  release workflow, so it's a Fix-tier session of its own.
- **QQ48: Where the playtest's evidence goes.** **Default: Ken's private repo, in `private/playtest/2026-12-07/`**: the
  filled sheets (typed or photographed) and the table and character files exported after play (their `audit` logs
  time every action). The new audit cites what it found there, but never copies a player's name or character into
  this public repo. **Alternative:** only the sheets, transcribed into the new audit, with no files kept.
- **QQ49: How the new audit numbers what it finds.** **Default: a new audit file that continues the PT ids**
  (the next free, `PT22` today) in INDEX §2's PT block. It's the same kind of finding against the same yardstick.
  PT14–PT21 keep their ids and get a new rank. **Alternative:** a new prefix for the open-playtest round.
- **QQ50: Who runs Q9.** **Default: one Opus session, no builder and no reviewer.** Q9 is Docs (`WORK-ORDERS.md`,
  *Which work goes through it*). Its judgment is the critiques', and each critique already runs as two isolated
  assessments. The conductor reads the audit before Ken, and Ken approves its rankings like a plan's questions.
  **Alternative:** a fresh Opus reader of the new audit before it goes to Ken, the way a reviewer reads a PR.

*Cross-read:* QQ46 sets when step 3's release happens: under the default it's already done, and step 3 is the page
and the close. QQ47's alternative would make the sheet a Fix session, and QQ46's order would still hold. QQ48 and
QQ49 are independent.

## 5. The assumption sweep

Q9 changes no code. Its rows are the documents it writes and what reads them.

| What changes | True today, where | True after | What reads it |
|---|---|---|---|
| The live site | v0.89.0 (STATE §5) | v0.91.0, if QQ46 is Default | STATE §5's live-site sentence; the playtesters; CHANGELOG's dated heading; What's new (`shadows-changelog.js`, regenerated by `release:prep`); `docs.test.mjs` (versions agree) |
| CHANGELOG's heading | `## [Unreleased] — app 0.91.0` | `## v0.91.0 — <date>` | `release:check`; the release workflow's notes; `npm run changelog`; the next session's bump, which opens a new `[Unreleased]` |
| `docs/playtest/` | doesn't exist | the stuck-sheet page | INDEX §1 (what's in each folder under `docs/`): **add the folder there**. the new row goes in INDEX §1's table |
| `.impeccable/critique/` | three 2026-12-04 snapshots for these targets | three more | the new audit, which cites each by file name; Impeccable's own history (the path trap above) |
| A new audit | the last is `2026-12-03_playtest-usability-audit.md` | `<date>_playtest-feedback-audit.md` | INDEX §1 and §2 (the new PT ids); the plan's §3 and §6; STATE's row |
| PT14–PT21's status | **held** in INDEX §2, "after the playtest" | re-ranked: before the open playtest, after it, or dropped | INDEX §2 (each line's status); the plan's §4 |
| The plan | open, Q9 unbuilt | closed, in `plans/archive/` | STATE §3's row; INDEX §1's plan list; every Q order's `../playtest-usability.md` link, which moves with the folder: **check each order's relative links after the move** |

**What text points at what this changes.** Grep for "Q9", "Measure it", "one-page sheet", "stuck" and "live site is"
in `docs/`, and give each hit its update: the plan's §3 row and section, the audit's §5, STATE §3 and §5, and INDEX.

## 6. Read first

- `CLAUDE.md`: *Change tiers* (Docs), *Versions*, *Working rhythm* (releasing).
- `docs/plans/playtest-usability.md`, all of it; the audit `docs/audits/2026-12-03_playtest-usability-audit.md`, §0
  and §3; `PRODUCT.md`, *The usability yardstick*.
- The three 2026-12-04 snapshots, named above.
- The skills `cut-a-release` and `close-the-session`.

## 7. Out of scope

- **Any fix the critiques or the playtest find.** They go to the new audit and then to a new session (plan §6), even
  a one-line CSS fix. The release ships what's measured.
- Any app, data, test or tool change, including a third Release asset (QQ47's alternative).
- PT14–PT21 themselves: Q9 ranks them and doesn't build them.
- Anything in `private/` beyond QQ48's folder.

## 8. The shapes

No data keys, saved-file fields, or engine functions. The files:
- `docs/playtest/stuck-sheet.md`: the sheet (§9), and its getting-started header for packaging.
- `.impeccable/critique/<timestamp>__src-ui-{wizard,sheet,gm}-js.md`: Impeccable's own format, as the 2026-12-04 files
  have it.
- `docs/audits/<date>_playtest-feedback-audit.md`: in the 2026-12-03 audit's shape (§0 How to read this, then a
  section per rank, then Raised and already settled, then How to run it), with a *Before and after* table first.

## 9. The steps' content

**Step 1: the stuck-sheet.** A draft follows. Its words are for Ken's pass. It fits one printed page, so each surface
gets three or four jobs and four blank rows.

> **Shadows playtest: where did you get stuck?**
> Fill in one row each time you stopped to look for something, asked someone, or gave up. A few words are plenty.
> Mark the time if you can. You don't need to note anything that went smoothly.
>
> **Making a character.** *Was each choice clear? Did you have to go back for anything?*
> - Picking an archetype and what it needs (its minimum stats)
> - Spending stats and skills
> - The Çredits roll and the lock
>
> **Playing.** *Each should take a glance, or one tap at most.*
> - How much HP do I have, and what Pain Level am I at?
> - How much damage did I just take, and what did it do to me?
> - What skill do I use here, and what do I roll?
>
> **Running the table** (GM). *With the players waiting.*
> - Putting an NPC into a fight, and giving it stats
> - What does this NPC roll? How hurt is it?
> - Finding a person, place or note mid-scene
>
> | Time | Making / Playing / Running | What I was trying to do | Where I stopped | What I did instead |
> |---|---|---|---|---|
> | | | | | |
> | | | | | |
> | | | | | |
> | | | | | |
>
> *After the game: GM, please press **Export the table**, and ask each player to use Export on their character. The files
> record what was done and when.*

**Step 2: the critiques and the new audit.** Run each surface's critique against the yardstick in `PRODUCT.md`, as
in the 2026-12-03 run: a design review that drives the live app on its own throwaway characters and table, at
1280px and 375px, counting taps, and the detector in its own context. **Time the same tasks as the 2026-12-04
snapshot**, and add the playtest's stuck points as tasks of their own. Then the audit:
- *Before and after*, per surface: the score, the P1s, and each task's taps or result, from both runs.
- *The playtest*: each stuck point with its surface and the yardstick job it fails, cited by the sheet's row, not by
  anyone's name.
- *Re-ranked*: PT14–PT21, Q8's two notes (the Codex copy's tag, the toast over the form), and anything new. Each one
  goes **before the open playtest**, **after it**, or is **dropped**, with a line of why, and a tier as the 2026-12-03
  audit gives one.
- *Raised and already settled*: anything a critique repeats that the ledger settled (Decision 130), as the last
  audit's §4 does.
- *How to run it*: the next session(s) for the "before" list, sketched for the plan's §3.

**Step 3: packaging.** The sheet's page gains a header for a GM whose players have never played Shadows. It gives:
- the live site's address (`charactersheet.shadowsrpg.com`) and that it runs in the browser with nothing installed;
- that the app also works offline as one downloaded file (the Release's `shadows-character-sheet.html`);
- for the GM: Home → **Run a table**, then Encounters, where **From the cast** makes an NPC and Quick stats gives it
  HP and an attack;
- "please send this page back".

Then the plan closes (§14).

## 10. Worked examples

Q9 has no tests to write. Its checks are things done and seen:
1. **The release:** charactersheet.shadowsrpg.com's footer reads app 0.91.0, and the GitHub Release `v0.91.0` has
   both files.
2. **The sheet:** printed from GitHub at A4 and US Letter, it fits one page.
3. **The comparison:** each new snapshot names its 2026-12-04 counterpart, and the audit's *Before and after* table
   reads both.
4. **No names:** the new audit and the public repo hold no playtester's name or character (grep the audit for the
   names on the sheets).

## 11. Tests beyond the examples

`npm run verify:docs` on every PR that touches only `docs/` and `.impeccable/` (Decision 321). The snapshots are
`.md` files, and `tools/test-run.mjs` (`isDocsOnly`, `:90`) counts any `.md` as docs. The release PR touches
`CHANGELOG.md` and `src/data/shadows-changelog.js`, so it runs the full `npm run verify` and `release:check`, as the
skill says.

## 12. Steps

Under QQ46's default:
1. **The release, today.** The `cut-a-release` skill on a branch from `main`: `release:prep`, read the notes, STATE
   §5's sentence, `verify`, `release:check`, then a PR. Once Ken merges it, the workflow runs from `main` with
   `0.91.0`. Confirm the footer.
2. **The sheet, today.** `docs/playtest/stuck-sheet.md` from §9's draft, with INDEX §1's line for `docs/playtest/`.
   `verify:docs`, then a PR. Ken prints it.
3. *(The playtest. Ken and Deighton.)* Afterwards, the sheets and exports go where QQ48 says.
4. **The critiques.** One per surface, each as two isolated subagents (design review, then the detector), against
   the live site or the dev preview at `main`. The three snapshots are committed.
5. **The new audit**, from the snapshots and the sheets: the INDEX §2 lines for the new ids, and PT14–PT21's statuses
   updated. Then a PR. **The conductor brings its rankings to Ken.**
6. **Packaging**: the sheet's getting-started header, then a PR.
7. **The close** (§14), in the PR of step 6 or its own.

## 13. Stop and ask

- If a step needs code, data, tests or tools (even a link in the app's footer to the sheet).
- If the release's `release:check` refuses for anything but the heading (for example a feature switch, or a version
  mismatch).
- If the live site's footer doesn't read 0.91.0 after the workflow.
- If a critique's score drops on a surface the plan touched. Report it before the audit ranks anything.
- If the playtest's sheets aren't in yet when step 4 is ready: run the critiques, and wait on the audit.

## 14. Close-out

- The `close-the-session` skill, for *Docs*, plus the plan's close:
  - the plan's Q9 row marked built, and a closing paragraph with the scores before and after and what the release
    shipped;
  - STATE's *Playtest usability* row rewritten as done, pointing at the new audit and its next session(s);
  - a `docs/log/shipped.md` row, and a `docs/log/2026.md` entry;
  - the plan and its `playtest-usability/` folder moved to `plans/archive/`, with every relative link inside them
    checked.
- **PR titles:** `docs(release): 0.91.0's section takes its tag's name`, `docs(playtest): the stuck-sheet`,
  `docs(audits): the playtest's feedback (Q9)`, and `docs(plans): Q9, the playtest-usability plan closes`.
- **Before Ken sees the audit:** the conductor reads it (QQ50).

## 15. Handing it over

One Opus session (QQ50), with this order's path and the conductor's note of Ken's answers. This order's traps:
- **Nothing gets fixed here.** A finding goes to the audit, even one line.
- **Compare against the named 2026-12-04 snapshots by hand.** The tool's history keys by path, and a worktree's
  path differs.
- **No playtester's name or character goes in the public repo** (QQ48).
- **The release notes are what players read:** Q7's and Q8's lines as written, in player voice.
- **Fetch, then fast-forward, before every push**, and check that CI ran on each PR's head.
