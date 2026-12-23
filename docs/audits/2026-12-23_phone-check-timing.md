# Audit: why phone-check is slow, and how to make it faster

**Date:** 2026-12-23 · **Measured:** `tools/phone-check.mjs` at `2dc6b8e` (HF1's branch, PR #521), so `hitForm` is included
**Asked for by:** Ken. **This is documentation only.** Nothing in `tools/`, `src/` or `tests/` changed.
**Answered 2026-12-23** (Ken, on PR #523): the default on all four questions in §6. Proposals 1, 2 and 3 were built the
same day; the log entry has the times measured on the real command. The rest of this page is as it was written.

---

## 1. The short version

- An ordinary run takes **14.4 minutes**, and **79% of it is fixed waits**: the script pausing while an animation plays.
  The computer is about 4% busy.
- **Three passes take 79% of the time.** `hitFloors` (TM2) is half the run by itself, then `hitForm` (HF1) and
  `stripFloors` (TM1). The other 22 passes together take about three minutes.
- **Running passes side by side fixes most of it, with no check dropped.** Eight at once took **2.1 minutes**; four at
  once took **3.9**. All 22 side-by-side trials gave the same rows, verdicts and measured numbers as the ordinary run,
  including six beside running test suites.
- **Swapping the longest waits for a wait on the real condition saved nothing.** Those waits are already about as long
  as the animations.

**Recommended:** proposals 1 and 2, built together as one small change to the script.

## 2. Where the time goes

Two ordinary runs, one pass after another, on a quiet machine. The runs agreed to within 0.4 seconds on every pass, and
all 561 rows passed in both.

| Pass | Run 1 (s) | Run 2 (s) | Fixed waits (s) | Share of the run | Rows |
|---|---:|---:|---:|---:|---:|
| `hitFloors` | 439.1 | 439.1 | 413.1 | 50.8% | 10 |
| `hitForm` | 139.0 | 139.3 | 100.8 | 16.1% | 5 |
| `stripFloors` | 100.8 | 100.8 | 82.2 | 11.7% | 27 |
| `readoutFloors` | 29.8 | 29.8 | 23.5 | 3.4% | 6 |
| `tagScanFloors` | 21.0 | 20.9 | 17.7 | 2.4% | 10 |
| frame fixture | 18.1 | 18.0 | 11.9 | 2.1% | 1 |
| `tableBeatFloors` | 17.9 | 17.9 | 11.1 | 2.1% | 6 |
| `stripTurns` | 14.6 | 14.5 | 13.4 | 1.7% | 1 |
| Character tab layout | 12.8 | 12.8 | 0 | 1.5% | 44 |
| every tab and the wizard, by width | 11.3 | 11.7 | 0 | 1.3% | 147 |
| `barRests` | 8.8 | 8.8 | 6.7 | 1.0% | 3 |
| `tableScreens` | 8.4 | 8.4 | 0 | 1.0% | 168 |
| `nightFloors` | 7.7 | 7.8 | 3.2 | 0.9% | 12 |
| `sheetHelp` | 6.7 | 6.8 | 0 | 0.8% | 14 |
| `encounterFloors` | 5.5 | 5.4 | 0.6 | 0.6% | 10 |
| `encounterEndFloors` | 5.1 | 5.1 | 0 | 0.6% | 20 |
| `tableExtras` | 3.4 | 3.4 | 0 | 0.4% | 5 |
| `printFloors` | 3.1 | 3.2 | 0 | 0.4% | 9 |
| `weaponFloors` | 2.4 | 2.4 | 0 | 0.3% | 16 |
| `encounterTimerFloors` | 2.1 | 2.1 | 0 | 0.2% | 10 |
| `tableKeys` | 1.9 | 1.9 | 0 | 0.2% | 5 |
| `encounterUseFloors` | 1.7 | 1.7 | 0 | 0.2% | 10 |
| `tableHelp` | 1.4 | 1.4 | 0 | 0.2% | 18 |
| `phoneFloors` | 1.2 | 1.1 | 0 | 0.1% | 3 |
| `twoTabsCheck` | 0.5 | 0.5 | 0 | 0.1% | 1 |
| **All passes** | **864** | **865** | **684** | | **561** |

Building the file takes 0.1 seconds and starting the browser 0.2, so neither matters.

**Why the top three are slow**

- **`hitFloors`** makes three presses on every row of a fight and waits 1.1 seconds after each for the hit's
  animation to finish. It does that for 7-row and 13-row fights at five screen sizes, or 100 rows in all.
- **`hitForm`** waits about 0.9 seconds a form for two undo toasts, then 1.1 to 1.6 seconds around each Apply. Trying
  every type, kind, damage and PROT roll, which looked like the likely cost, is at most 28 seconds of it.
- **`stripFloors`** runs three fights at nine screen sizes, each with several 0.7-second waits after Next.

## 3. What was tried

A scratch copy ran the same pass code in different arrangements. "Split" means a big pass is divided by screen size, and
`hitFloors` also by 7 or 13 rows, so the parts can run at the same time. Each result was compared with ordinary run 1 on
every row's text, its verdict and the numbers printed at the end.

| Arrangement | Time (s) | CPU | Trials | Same as the ordinary run? |
|---|---:|---:|---:|---|
| Ordinary | 864, 865 | 4–5% | 2 | yes |
| 4 at once, passes whole | 443 | 8% | 1 | yes |
| **4 at once, split** | 231, 231, 231 | 15% | 3 | yes |
| 4 at once, split, a browser each | 227 | 16% | 1 | yes |
| **8 at once, split** | 125, 125, 125 | 29–30% | 3 | yes |
| 8 at once, split, a browser each | 120, 120 | 33% | 2 | yes |
| 12 at once, split | 92, 92 | 39–40% | 2 | yes |
| 4 at once, split, condition waits | 230, 231 | 15–16% | 2 | yes |
| 8 at once, split, condition waits | 124, 125 | 29% | 2 | yes |

**On a busy machine.** These ran beside the full test suite, as they would beside a builder or a reviewer.

| Arrangement | Beside | Time (s) | CPU, everything | Same as the ordinary run? |
|---|---|---:|---:|---|
| 4 at once, split | one suite | 239, 239 | 41–42% | yes, both |
| 8 at once, split | one suite | 130, 130 | 55% | yes, both |
| 4 at once, split | two suites | 246 | 68% | yes |
| 8 at once, split | two suites | 136 | 78% | yes |

Six of the timing passes, run one after another beside two suites, also passed (243 seconds against 218 quiet).

**On a broken build.** Five CSS faults were put into a scratch build, aimed at five passes: `nightFloors`,
`stripFloors`, the Character tab layout, the frame fixture and `hitForm`. One after another (280 seconds) and eight at
once (43 seconds) failed the same rows, with the same text and the same 90 frames. So running side by side didn't hide a
fault in any of the five. The other passes weren't tested this way.

**The timing passes held up side by side.** The brief expected `nightFloors`, `tableBeatFloors`, `readoutFloors`,
`hitFloors` and the strip passes might need to run alone. All of them ran beside other passes in all 22
trials (16 quiet, 6 beside suites), and no row ever differed. Keeping them alone would
leave the run at 10 to 11 minutes (estimated), because they are most of the waiting.

## 4. Proposals, best first

### 1. Run the passes side by side, big ones split by screen size

- **Saves:** 14.4 minutes down to 2.1 at eight at once, or 3.9 at four (measured).
- **Coverage lost:** none. The same checks run, in fresh browser contexts as now.
- **Risk:** low. A slower computer could make a timing pass miss its moment, and only this one (16 threads, 32 GB) was
  measured. A setting, `PHONE_CHECK_JOBS`, would lower the cap, and 1 would run it as today.
- **Must be built in:** rows print in today's order whatever finishes first. A pass that throws is a failed row, the
  rest still run, and the exit code is 1. Recording the fixture gives the same file.
- **Splitting matters.** Without it, `hitFloors` alone keeps the run at 7.4 minutes. With it, the longest part is about
  60 seconds, which is the limit however many run at once.
- **One browser is enough.** A browser each saved 2 to 4%.

### 2. Run a pass by name

- **What:** `npm run phone-check -- --only=hitForm,stripTurns`, plus `--list` for the names. It would replace
  `--readout`, `--two-tabs` and `--table-beats`, which each do this their own way.
- **Saves:** in the inner loop, most passes finish in under 15 seconds alone. `hitForm` would take about 30 seconds
  instead of 139, since its five sizes run together (each size took 28 to 30 seconds, measured four at once).
- **Coverage lost:** none, if the full run stays the check before a PR. A partial run should end by saying it was
  partial and which passes ran, and an unknown name should fail rather than run nothing.
- **Risk:** low.

### 3. Print each pass as it finishes

- **What:** one line a pass, with its time. Today the script prints almost nothing until the end, so a slow run looks
  like a stuck one, and nobody sees a new pass get expensive.
- **Saves:** no time itself. **Risk:** none.

### 4. Drop repeated combinations: possible, not recommended

These look like repeats. After proposal 1 they'd save very little, so the coverage is worth more.

| Repeat | Costs today | Would save at eight at once (estimated) | What would be lost |
|---|---:|---:|---|
| `hitFloors`' 7-row fight: the 13-row fight has the same first seven rows | 153 s | about 19 s | the short fight, where fewer chips are off the strip |
| `stripFloors` at both 375 and 390 | about 12 s a size | 1–2 s | one of two real phone widths |
| `hitForm` at both 375×667 and 390×844 | about 29 s a size | 3–4 s | the short phone or the tall one |

### 5. Wait on the condition instead of the clock: not recommended

`hitFloors`' 1.1-second waits were replaced with a wait for the app's own animation run to end. The total didn't change.
At 375 and 390 wide the 13-row fights got **slower**, 71 seconds against 59, because the strip slides to the chip and
back and that outlasts 1.1 seconds. So today's check sometimes presses again while the strip is still travelling. That's
something a real GM does, and it passes. The shorter waits elsewhere weren't tried: they add up to less, and proposal 1
already hides most of their cost.

**What's left of the waiting after proposal 1.** The waits still add up to 684 seconds, but at eight at once they overlap,
so a second cut from one saves about an eighth of a second. Removing every wait outside `hitFloors` (271 seconds) would
save about 34 seconds of the 125 (estimated), and no safe change removes them all. The longest single part, a 13-row
`hitFloors` fight, is 59 seconds, 54 of them waits. That isn't worth making a motion check less certain, so the waits
should stay as they are.

## 5. Should CI run it?

**Not as a required check yet.** After proposal 1 it would be short enough, but two things are unknown:

- **The frame fixture was recorded on Windows.** Linux may draw text a fraction of a pixel differently, and the fixture
  compares positions to a tenth of a pixel. It might fail on CI with nothing wrong.
- **CI's machines are smaller than this one,** so the timing passes could behave differently there.

The next step, if Ken wants it, is a job that's started by hand and blocks nothing, run about ten times after proposal 1
merges. If it's steady, it can become a real check, perhaps without the frame fixture. Today nothing enforces
phone-check, so it only runs when a builder or reviewer remembers to.

## 6. Questions for Ken

Each has a default, which is what happens if it's left blank.

1. **Build proposals 1, 2 and 3 together, after HF1 merges?** Default: **yes**, as one PR.
2. **How many at once, unless `PHONE_CHECK_JOBS` says otherwise?** Default: **8**. It takes 2.1 minutes and used 30% of
   this computer, or 55% with a full test suite running beside it,
   where it took 130 seconds and nothing failed. Four takes 3.9 minutes and uses 15%.
3. **Drop any of the repeats in proposal 4?** Default: **no**, keep them all.
4. **Try it in CI?** Default: **not now**. Come back to it once the faster version has been in use for a while.

## 7. How it was measured, and what wasn't

- **Machine:** Ryzen 7 5800X3D (16 threads), 32 GB, Windows 11, Chromium 159, 01:57 to 03:45 on 2026-12-23.
- **The scratch copy, not the shipped command.** The pass code was the same, wrapped so each pass could be timed. The
  unmodified `npm run phone-check` wasn't timed separately. The ordinary times leave out a 1.5-second pause the copy
  took after each pass.
- **Overlap:** other processes were logged every 5 seconds. Nothing test-like ran during the ordinary runs. A background
  `git fetch` from GitHub Desktop overlapped three trials briefly and changed nothing, so they were kept. CPU was read
  across each pass, and the idle reading after each was at most 10%.
- **Trials:** the 22 are 16 quiet and 6 beside suites. No trial was thrown out. One early start was stopped and
  restarted because the scratch copy couldn't find the sample table.
- **Not tested:** two phone-checks at once, memory use, any other computer, Linux, or faults aimed at the other 20 passes.
- **Noticed in passing:** the script's opening comment still says the phone width fails by design (B19). Every row
  passes, so the comment is out of date and can go with proposal 1.
