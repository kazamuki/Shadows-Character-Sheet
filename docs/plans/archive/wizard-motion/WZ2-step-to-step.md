# Work order WZ2: Step to step

**Plan:** [`../wizard-motion.md`](../wizard-motion.md) §2 (ideas 1, 2 and 5, and the bar from 3), §3's rows for a step change, the
next thing to do, nothing left to do, and Review; §5 row WZ2 and its pre-flight bullets; WZQ5 (Default: Review prints only from
Continue).
**Built on:** Decisions 274 (to-dos and errors), 161 (the sticky bar and the step strip), 162 (points spent before the lock), 164
(focus keeps its place), 316 and 317 (the beats' rules, and Lock's ring), 378 (the rank strip and Continue's bar).

**Status:** drafted 2026-12-23 by Claude (Opus). **Approved by Ken 2026-12-23** ("Approve, all
defaults"), so WZQ8 and WZQ9 are their defaults (§4).
**Branch:** cut from `origin/main` **after TM3 merges.** PR to `main`. Ships on.
**Cadence:** the three-session loop in [`../../WORK-ORDERS.md`](../../../WORK-ORDERS.md): **WZ2 build** (Sonnet), then a fresh
**WZ2 review** (Opus).
**Beside TM3 and the release:** TM3 shares `shadows.css`, `phone-check.mjs`, the changelog, the next minor version and the next
decision number. The release after TM3 doesn't wait for this order.

**When sections disagree,** Ken's answers in §4 win, then *Done when* in §1.

**Pre-flight:** 2026-12-23 at `b1f30ce6` (app 0.113.0), read against the code. The glide, the marker, the strip's slide and the
bar's layout were tried as a throwaway prototype in Chromium, then removed. Review's print and the pulse were not.

1. **The bar can hold still.** Animate each child of `#main` except `.wiznav`, not `#main` itself. Over 40 to 56 frames a step, on
   every step before Review, the bar didn't move a pixel at 375 or 1300px. No wrapper is needed, so the page's markup stays.
2. **The plan was wrong that a transform breaks sticky** here: the Skills jump bar, which does glide, sat at the same place during
   and after.
3. **The page doesn't widen** while it glides, at 375 or 1300px, with no new clipping.
4. **Five fast presses** left one page, five steps on, with nothing moving half a second later.
5. **It's quick enough.** On a CPU slowed four times, frames after the first two stayed at 4 to 7ms on Archetype, Skills and
   Character Points, about what they are without the glide.
6. **The bar's words need two lines on a phone.** Left as the bar is today, most of them drop to a row of their own and it
   grows from 100px to 132px. Sharing the buttons' row on up to two lines, it stays 100px. Adding "· 3 left" makes some of them
   three lines at 375px (WZQ8).
7. **`validate()`'s first to-do isn't the first on the page.** An Arcanist's Aberrations are listed before the Origin, which is drawn
   about 2,700px above them. The bar has to go by the page's order.
8. **At Review a to-do usually belongs to an earlier step,** so there's nothing below to point at (WZQ9).
9. **Typing a dice roll redraws the whole page** (`rerenderKeepFocus`), not just the bar. "Nothing plays on typing" has to be
   checked there as well as in `refreshNav`.

## 1. Goal

Moving between steps shows which way you went, and the bar at the bottom always says what to do next.

**Done when:**

- Continue, Back, Enter and the step list each glide the new page in from the way you went. The bar at the bottom doesn't move.
- The step list's cyan marker slides to your step, a new ✓ or ! stamps, and on a phone the strip slides to your step.
- With something left to do, the bar names the first thing on the page. Tapping it goes there. **The page never scrolls by itself.**
- When the last thing is done by a press, Continue pulses once.
- Review, reached by Continue, prints in. Reached any other way, it's just there.
- Typing, a plain redraw, opening a character, and reduced motion play nothing. Every word and state is still there.

**Tier:** Rule or shape: player-facing behaviour that replaces parts of 316 and 274. No rule, saved file or game-data move.

## 2. Versions

- **App:** the next minor.
- Game data, character, table, pack and ruleset: none.
- **Decisions N and N+1,** the next free numbers when it's built.

## 3. The decisions, drafted in full

```
N. **The wizard moves the way you went: the new step glides in, the step list's marker slides, and Review prints in.**
     *2026-12-23 · Ken + Claude · Touches: goStep, renderMain, renderLedger, showActiveStep, ledger-mark, step-row, wiznav, Continue, Review, review-block, calm, prefers-reduced-motion, Lock's ring (317)*
     - **Decided:** a step change glides the new page in 28px from the way you went (.22s); the bar at the bottom stays still. The
       marker slides (.3s), a new ✓ or ! stamps, and a phone's strip slides to your step (.32s). Continue pulses once when a press
       clears the last thing left. Review prints line by line, only from Continue. Nothing plays on typing, a plain redraw, an
       opened character or reduced motion. What the beats remember is in the module, never saved.
     - **Why:** Ken: "smoothly taking a user from one step to the next". The page was swapped whole, so a step change and a redraw
       looked alike.
     - **Rejected:**
       - A full slide: two pages at once. Ken chose the glide in the lab.
       - Moving `#main` whole: the bar would move with it.
       - The browser's smooth scroll for the strip: it began about 900ms late in the GM lab.
       - Review printing every time: a step back to check something would replay it.
     - **Replaces:** Decision 316 in part: the wizard has beats of its own, outside `commit()`.
     - **Revisit if:** players find the glide slow, or WZ3 needs the wizard's beats to run through one hook.
     - **Built:** app X.Y.Z, PR, log entry.

N+1. **The wizard's bar names the first thing left to do, and tapping it goes there.**
     *2026-12-23 · Ken + Claude · Touches: validate, todo, at, short, step, data-todo, wizWhyHtml, wiznav-why, refreshNav, jumpTo, appCopy.leftToDo, appCopy.toFix, Decision 162, Decision 274*
     - **Decided:** each to-do from `validate()` carries a short form and the name of its place. The bar shows the first one in the
       page's order. A tap puts that place under the header and the keyboard on its control; at Review it goes to the step first.
       From 640px it also counts when more than one is left; a screen reader always hears the count. Once anything entered is
       wrong, the bar says "N to fix first" and links to the list, as before.
     - **Why:** picking an Archetype on a phone adds pages of choices below the screen, and "2 left to do" didn't say what or where.
     - **Rejected:**
       - Scrolling there by itself: it pulls a player away while they compare.
       - The list's full sentences: too long for a phone's bar.
       - A list of selectors in the bar's code: a new choice would need an app change. The place is marked where it's drawn.
     - **Replaces:** Decision 274 in part: the bar names a to-do instead of only counting them.
     - **Revisit if:** a step gets a to-do with no place on a page.
     - **Built:** app X.Y.Z, PR, log entry.
```

Mark 316 and 274 `→ **Superseded in part by Decision …**` with those clauses, and their INDEX lines to match.

## 4. Questions for Ken, answered 2026-12-23

Both **Default**. WZQ5 was answered with the plan.

| # | Question | Default |
|---|---|---|
| **WZQ8** | On a phone, does the bar also show how many things are left? | **No, only from 640px.** It pushes some names to a third line. The full list is above the bar, and a screen reader still hears the count |
| **WZQ9** | At Review, what does tapping "Spend your Skill Points" do? | **It takes you to the Skills step.** Today it only scrolls to the list |

## 5. The assumption sweep

Every reader of `goStep`, `renderLedger`, `wizWhyHtml`, `wiznav`, `todo` and `validate(`, by grep over `src`, `tests` and `tools`.

| What | Where | Today | After |
|---|---|---|---|
| `goStep(i)` | `wizard.js:8`; the list, its callout, Continue, Back, Enter | Sets the step, redraws, focuses the title | Also notes the move and whether it was Continue |
| Code that sets `S.step` itself | Resume, Import, New character; `phone-check` | Redraws | Plays nothing: only `goStep` notes a move |
| `renderMain` | `app.js:280` | Swaps the page | After the swap, takes the move once and marks the children to glide |
| `renderLedger` | `wizard.js:31`, on every `update()` | Rebuilds the list | Also draws the marker; compares with what it last drew |
| `showActiveStep` | `wizard.js:18` | Sets the strip's scroll at once | Slides it after a move. Sets it at once on opening and under reduced motion |
| `T()` | `engine.js:9792` and its callers | `{level, msg, todo}` | Also `at` and `short` |
| Review's loop | `engine.js`, the `review` step | Repeats the other steps' issues; turns unspent pools into to-dos | Adds `step` to each it repeats |
| `wizIssuesHtml`, `issuesHtml` | `wizard.js`, `shared.js:1746` | Print `msg` | Unchanged. The list keeps its full sentences |
| `wizWhyHtml` | `wizNav`, `renderReview`, `refreshNav` | "N left to do" or "N to fix first" | The name for to-dos; the second is unchanged |
| `refreshNav` | `wizard.js:1529`, while typing | Redraws the list and the bar in place | Names the next thing too, with no beat |
| `rerenderKeepFocus` | `wizard.js`, dice rolls | A full `update()` on each key | The same, with no beat |
| `jumpTo` | `shared.js:1424` | Allows for the header and a sticky jump bar | Its offset also has to count the phone's line of points (`--strip-off`), as `#wiz-issues` does in CSS |
| The filter on Skills | `applyPickFilter` | Can hide a Martial Arts row's choices | A tap in the bar clears it first |
| Lock's ring | `lockRingCls` | Rings once a character | Unchanged |
| `tools/outputs.mjs` | line 86 | Prints `validate()`'s objects | They gain fields. `level` and `msg` must be identical |

## 6. In scope

The glide, the marker, the stamps, the strip's slide, the bar's name and its tap, the pulse, Review's print, tests, `phone-check`, docs.

## 7. Out of scope

- Anything a pick or a point plays beyond the bar (WZ3): card flashes, choices rising, pools counting, Vitals.
- `gm.js`. TM1's `stripSlide` is the pattern to copy, not to move.
- The wording of the issue list, and when Continue is allowed.

## 8. The shapes

No saved change. **In `engine.js`,** `T(msg, at, short)`:

| To-do | `at` | `short` |
|---|---|---|
| No Power Level, on step 1 | `power-level` | Choose a Power Level |
| No Power Level, on a later step | `power-level`, with `step:"power-level"` | Choose a Power Level |
| No name | `name` | Name your character |
| Stat Point roll | `stat-roll` | Enter your Stat Point roll |
| No Archetype | `archetype` | Choose an Archetype |
| Custom's name; its classification | `writein-name`; `writein-class` | Name your archetype; Choose a classification |
| Specialization, one | `spec` | Choose your Bloodline (its label) |
| Specialization, several | `spec` | Choose 2 Aberrations, then Choose 1 more Aberration |
| Origin | `origin` | Choose your Origin (its label) |
| Focus Stat bonus roll; Stat Bonus roll | `focus-roll`; `stat-bonus-roll` | Enter your Focus Stat roll; Enter your Stat Bonus roll |
| Focused Skills | `focused` | Choose 2 Focused Skills, then Choose 1 more Focused Skill |
| An option's own choice | `choice\|<id>` | Choose your Ancient Weapon (its name, without a leading "The ") |
| Natural Advantage ranks | `natural` | Place 3 free ranks, then Place 1 more free rank |
| A held trait's or skill's choice | `pick\|<kind>\|<id>` | Finish Martial Arts (its name) |
| Çredits roll | `credits` | Enter your Çredits roll |
| Points unspent, at Review | `pool\|<pool>`, with `step` | Spend your Stat Points, Skill Points, Character Points, Focus Stat points, Stat Bonus points, or Place your Base Powers |

**In `wizard.js`:**

- **`data-todo="<at>"`** on the heading, field or block each to-do points at, put there by the renderer that draws it. Nothing in
  the bar's code names an archetype, a trait or a selector.
- **`nextTodo(issues)`** → the first to-do whose place is on the page, in the page's order. If none is, the first in the list that
  has a `step`. If neither, the bar counts as it does today. Never throws.
- **`wizMove`**, `{ from, to, cont }`, set by `goStep` and taken once by the next render; and **`wizWas`**, what the last draw
  showed: the character, the step, each row's state, the bar's words, whether Continue was held. Both live in the module. Both are
  dropped when the screen isn't the wizard or the character changes, so an opened character plays nothing.
- **Typing** is a redraw that starts with focus in a text field in `#main`. It plays nothing, unless the step changed (Enter).

## 9. The UI

| When | What plays | How |
|---|---|---|
| A step changes | Every child of `#main` but `.wiznav` goes from 28px and clear to its place, .22s | From the right going forward, the left going back. A press on the step you're on: nothing |
| | The marker slides, .3s | A bar inside the active row (`.ledger-mark`), always drawn, replacing the row's coloured border. Down the list from 1061px, along it below. It starts from the row it last sat on |
| | The strip slides, .32s, below 1061px | Timed by the app. A finger, wheel or pointer on the strip ends it |
| A passed step's mark changes, by a press | The new ✓ or ! stamps, .32s | `nightStamp` |
| The bar's words change, on the same step, by a press | They print, .28s | `tagPrint` |
| The last to-do goes, by a press | Continue pulses once, .42s | Continue only. Lock has its ring |
| Review, by Continue or Enter | The name and barcode print, .42s, then each of the eight lines, 70ms apart | The rest of the page glides as usual; the character block prints instead. About 1.2s in all |

A redraw in the middle of a beat ends it at its last frame. Nothing waits for one.

**The bar.** The words share the buttons' row, on up to two lines, in a target at least 44px tall below 1061px. The bar is as tall
with them as without, at 360px and up. Review's bar has three buttons, so its words keep a row of their own.

**The arrow** is ↓, or ↑ when the place is above what's on the screen, or ← for an earlier step. It follows the page's scroll, never
moves by itself, and is hidden from a screen reader.

**A tap on the name:**

| Where | The page | Focus |
|---|---|---|
| The place is on this step | It scrolls to just under everything pinned at the top; at once under reduced motion | The first usable control at or after the mark. A field opens the keyboard, since the player asked to fill it |
| It's hidden by the Skills filter | The filter clears, then the same | The same |
| It's on another step (Review) | `goStep` there, then the same if the place is marked, else the step's title | The same |
| "N to fix first" | To the list, as today | As today |

## 10. Steps

1. `at`, `short` and `step` in the engine, with their tests. `tools/outputs.mjs` shows `level` and `msg` unmoved.
2. `data-todo`, `nextTodo`, the bar's words and layout, and the tap.
3. `wizMove`, `wizWas`, the glide, the marker, the stamps and the strip.
4. The bar's print, the pulse, and Review.
5. `phone-check`, docs (§14), then the checks `CLAUDE.md` asks for before a push. `test:wizard` is the area run.

## 11. Tests

**In `engine.test.mjs`:** every to-do has an `at` and a `short`; no error or warning does; Review's repeats carry their `step`.

**In `smoke-wizard-steps.test.mjs`,** beside WZ1's:

- **Every to-do has one place.** For every Archetype, specialization, classification and trait with a choice of its own, each to-do
  `validate()` gives finds exactly one `[data-todo]` on its step. This is the guard for new data.
- The bar names the first thing in the page's order: an Arcanist's Origin before its Aberrations.
- Each of the five ways to change step marks the children to glide, the right way, and never `.wiznav`. A stat press, a typed name, a
  typed roll, Resume, Import and a press on the current step mark nothing.
- The marker and the stamps play on a move, and not on the redraw after it.
- A press that changes the bar's words prints them; typing the same change doesn't. Continue pulses once.
- A tap goes to the place and its control; at Review it goes to the step; a filter that hides it is cleared.
- Review prints from Continue and Enter, and not from the step list or a change made on it.
- Under reduced motion no beat's class is set, and the strip is in place at once.
- Neither `wizMove` nor `wizWas` is in the saved character.

**Changed on purpose:**

- `left to do`, in `smoke-wizard-expert` (Decision 274's test, Raise to meet the minimums' and the Çredits roll's),
  `smoke-wizard-steps` (the sticky bar's) and `smoke-sheet-archetypes-kinds` (one line): the bar's name now, with the count read from
  the accessible name.
- WZ1's test of the sideways strip: the strip arrives after its slide, so it waits for it.

**`phone-check`:** the wizard's pass presses Continue and measures at once, so let the glide finish first. Add, at each phone
width: the bar is the same height with and without the longest name each Archetype gives; the bar's top doesn't change through a
glide; a tap on the name leaves its place clear of the header and the line of points; and five fast presses leave nothing moving
after half a second. If `frames` differs only by the marker or the bar's words, record it again and say so.

**Mutation-test** the page's order, the typing rule, the take-once move, `.wiznav` left out of the glide, and the pinned line's
height in the tap.

## 12. Stop and ask

- A to-do has no sensible place on its step.
- `level` or `msg` changes for any issue, or Continue is allowed or held differently.
- The bar moves, or changes height at 360px or wider on a step before Review.
- The page scrolls without a press.
- `gm.js` or a sheet beat has to change.
- Any wizard test but those in §11 breaks.

**Not a stop:** the version literals the bump moves. The half-second rule doesn't cover Review's own print, which is longer.

## 13. Player-facing copy

§8's `short` column, and:

| Where | Text |
|---|---|
| The bar, one thing left | Choose your Bloodline ↓ |
| The bar, more than one, from 640px | Choose your Bloodline ↓ · 2 left |
| To a screen reader, more than one | Choose your Bloodline. 2 left to do |

Paste the bar's words for every Archetype into the PR as they render.

## 14. Docs, the PR and the review

- Decisions N and N+1, the marks on 316 and 274, INDEX §3; STATE's *Wizard motion* row; the plan's §5 row; a log entry; `shipped.md`.
- `CHANGELOG.md`, under *Character Creation*:
  - *Improved:* **The bar at the bottom names what to do next.** Tap it to go there.
  - *Look and feel:* **Each step glides in the way you went.** The step list follows you, and Review prints your character line by
    line.
- The PR says what every order's PR says, with **Where the order didn't fit**.

**Review checklist**

- [ ] §9's tables, press by press, with touch at 375px, with a mouse at 1300px, and with a keyboard.
- [ ] Every Archetype to a finished step by the bar alone, never scrolling.
- [ ] Continue pressed as fast as you can, then Back the same.
- [ ] Nothing moves while typing a name, a roll or a stat, or on Resume.
- [ ] Reduced motion: the same words and states, and nothing moves.
- [ ] A new choice added to the data shows in the bar with no change to `wizard.js`'s bar code.

## 15. Handing it over

The prompts are in [`../../WORK-ORDERS.md`](../../../WORK-ORDERS.md), with this file's path. This order's own traps:

- `innerHTML` is replaced on every press, so set a beat's class after the swap, and never in the HTML a renderer returns.
- `renderLedger` runs after `renderMain` in the same `update()`. Don't clear the move until both have read it.
- `jumpTo` doesn't allow for the phone's pinned line of points. Copying it as it is lands the place underneath.
- Scroll the page only through `shared.js`'s functions. A direct `window.scroll…` fails a build guard.
- Every new animation needs its line in a reduced-motion block, or W43's guard fails.
- Review's print and the pulse weren't prototyped. Look at both in a browser before writing their tests.
