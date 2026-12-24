# Work order WZ4: Ranks in two taps

**Plan:** [`../wizard-motion.md`](../wizard-motion.md) §4, §5 row WZ4 and its pre-flight bullets; §6 (WZQ1–WZQ6, all Default,
WZQ1–WZQ4 above all).
**Built on:** Decisions 314 (a typed number goes through the buttons' presses), 332 (select on focus, the quick-set chips),
164 (focus keeps its place), 279 and 276 (the fold, and browser state dropped when a step is left), 307 (the page's scroll).

**Status:** drafted 2026-12-23 by Claude (Opus). **Approved by Ken 2026-12-23** ("Approve with the hint"),
so WZQ7 is its default: yes (§4).
**Branch:** cut from `origin/main`. PR to `main`. Ships on.
**Built** as Decision 378, app 0.113.0.
**Cadence:** the three-session loop in [`../../WORK-ORDERS.md`](../../../WORK-ORDERS.md): **WZ4 build** (Sonnet), then a fresh
**WZ4 review** (Opus).
**Beside TM3:** they share no code but `shadows.css` and `phone-check.mjs`. Both take the next minor version and the next
decision number, and both edit the changelog. Build one, merge it, then build the other, in either order.

**When sections disagree,** Ken's answers in §4 win, then *Done when* in §1.

**Pre-flight:** 2026-12-23 at `b7c90642` (app 0.112.0), read against the code. §8 and §9 were built as a throwaway prototype,
run in Chromium with touch, then removed.

1. **It fits.** At 360, 375, 390 and 430px, six ranks take one line (48px with its gap) and twelve take two (98px), each
   target 44×44, nothing past the edge. At 639px twelve take one line.
2. **Two taps hold up.** 57 Skill Points went in 30 taps at rank 4 a skill, down from 57.
3. **Switching strips moved the page.** Opening a strip while one above it closes pulls the tapped number up by 56px. Scrolling
   by the difference puts it back exactly, both ways.
4. **A strip at the foot of the screen opened under Continue.** Scrolling just enough to clear the bar fixes it.
5. **A second tap is harmless.** After a pick closes the strip, what lands under the finger is text or empty space, never a
   button (checked for ranks 0–5 on one row at 375px).
6. **It's quick enough.** On a CPU slowed four times, 0 to 4 takes 164ms and 0 to 11 takes 287ms, a redraw a rank. No bulk
   apply is needed (314's *Revisit if*).
7. **One test breaks,** as expected: `Q1: a chip isn't a Tab stop` (§11). The other 1,697 in `test:wizard` pass.
8. **Found on the way, already on `main`:** a trained Martial Arts row tells the player "More may be trained later in play
   (Decision 56)." That breaks hard constraint 9. No test saw it, because the voice check never draws a trained Martial Arts
   row. Fixed here (§8).
9. At 320px the wizard already scrolls sideways by 16px, on `main` too. Not this order's.

## 1. Goal

On a phone, a skill's rank is set in two taps: its number, then the rank.

**Done when,** below 640px:

- Tapping a skill's number opens a strip of every rank from 0 to its cap, under that row. The keyboard doesn't open.
- Tapping a rank sets it, closes the strip, and leaves the row where it was.
- The strip never spends past the pool. A rank out of reach is dimmed, and a screen reader hears how many points short it is.
- One strip is open at a time, and opening it never moves the number you tapped, except to bring the strip above Continue.
- From 640px up, the step looks and works as it does today.

**Tier:** Rule or shape: a player-facing behaviour that replaces part of 332. No engine, saved file or game-data move.

## 2. Versions

- **App:** the next minor (0.113.0 today, or one later if TM3 merges first).
- Game data, character, table, pack and ruleset: none. The note in §8 changes words, not a choice or a number (Decision 68).
- **Decision N**, the next free number when it's built.

## 3. The decision, drafted in full

```
N. **On a phone, tapping a skill's number opens its ranks, and one more tap sets it.**
     *2026-12-23 · Ken + Claude · Touches: renderSkills, stepper(), rankbtn, rankStrip, data-ranks, data-rankset, S.rankOpen, stepTo (314), quick-set chips (332), keepPlace (164), PT1, PT3*
     - **Decided:** below 640px a skill's number is a button. It opens a strip under the row with every rank from 0 to the
       row's cap. A rank steps the row there through the buttons' own presses, and closes the strip. A rank the pool can't
       reach is disabled and named as short by N. One strip is open at a time; the number tapped stays where it is on the
       screen. − and + stay. From 640px the field and the quick-set chips are as they were.
     - **Why:** Ken: "the skill points still takes a lot of clicks". A Heroic character has at least 47 points to spend, a tap
       each on a phone. Two taps a skill makes that about 24.
     - **Rejected:**
       - Chips on every row (332): four 44px targets on 36 rows. The strip draws one row's at a time.
       - Keeping the keyboard: it covers half the screen for one digit, and every rank is in the strip.
       - Holding + to repeat: easy to overshoot, and each rank costs a point.
       - The strip on a desktop too: the chips are already one click.
       - A bulk apply: 0 to 11 takes under a third of a second on a slowed phone.
     - **Replaces:** Decision 332 in part: on a phone a skill's number opens its ranks and takes no typing.
     - **Revisit if:** players miss typing a rank on a phone, or want the strip on Stats (WZQ4).
     - **Built:** app X.Y.Z, PR, log entry.
```

Mark 332 `→ **Superseded in part by Decision N**` (on a phone, a skill's number opens its ranks) and its INDEX line to match.
314 stands: every rank still goes through the presses.

## 4. Questions for Ken, answered 2026-12-23

WZQ7: **yes, with the hint.**

WZQ1–WZQ4 were answered with the plan: every rank shows, on two lines if needed; phones only; no keyboard; not on Stats yet.

| # | Question | Default |
|---|---|---|
| **WZQ7** | Nothing on a phone says the number can be tapped. Should the step say so once, at the top? | **Yes, on phones only:** "Tap a skill's number to pick its rank." The number is also cyan with a dotted underline |

## 5. The assumption sweep

Every reader of `stepper(`, `data-val`, `data-qset`, `.val` and `.alloc-row`, by grep over `src`, `tests` and `tools`.

| What | Where | Today | After |
|---|---|---|---|
| `stepper()` | `wizard.js:143`, and its callers on five steps | −, the field, + | A skill's also holds the rank button. Every other caller's markup is unchanged |
| The field | `wizard.js:147`; `stepTo`, `pressKey`, `announceField` read `data-val` | Shown at every width | Always in the page: those three read it. Hidden by CSS on Skills below 640px |
| `dirtyField()` | `wizard.js:1192` | Finds a field holding a typed value | A field hidden by turning the phone mid-type can hold one. The strip's presses commit it first, as a chip's do |
| The chips | `quickSet`, `.qset` | From 640px | Unchanged |
| `keepPlace` | `shared.js:376` | Finds a control's twin by its `data-*` | The number's twin is `data-ranks`. After a pick the rank is gone, so the handler puts focus on the number itself |
| `takeFocus` | `shared.js` | Focuses a `display:contents` row's first child | The strip goes last in the row, so the name stays first |
| The filter | `applyPickFilter`, `shared.js:1446` | Hides an `.alloc-row` and the `.picks` after it; reads `.name` | The strip is inside the row, so it hides with it. The picks still follow the row |
| Browser state | `app.js:289` | `cpAll` and three more, cleared when the step is left | `S.rankOpen` joins them. It is never saved |
| The page's scroll | `shared.js`, `pageScrollBy`; the guard in `build.test.mjs` | The only code that scrolls | Used as it is |
| Continue's bar | `.wiznav`, sticky; static while a text field has focus (`shadows.css:1648`) | — | A button isn't a text field, so the bar stays |
| Lowering a rank | `applyStep`; at 0 the skill's entry goes, with any Martial Arts styles | −, a chip, a typed 0 | The strip's 0 does the same |
| `phone-check` | the wizard pass, "skills, Expert mode" | Measures the step closed | Also with a strip open (§11) |
| Martial Arts' note | `shadows-data.js:610` | Ends "(Decision 56)." | Ends "later in play." |

## 6. In scope

The strip, its button, the hint, `S.rankOpen`, the note's fix, tests, `phone-check`, docs.

## 7. Out of scope

- Stats, Character Points and every other stepper.
- A pool that counts down, or any other motion (WZ3).
- The sheet's own Raise and Train.
- The 320px overflow.

## 8. The shapes

No engine or saved change. In `wizard.js`:

- **`stepper(…, mid = "")`**: one more optional argument, drawn between the field and +.
- **`rankButton(key, name, rank)`**: `data-ranks="skill|<id>"`, `aria-expanded`, its text the rank.
- **`rankStrip(key, name, rank, cap, left)`**: `""` unless `S.rankOpen===key` and there's a cap. Ranks 0 to `cap`, each
  `data-rankset="skill|<id>|<rank>"`. A rank is out of reach when it's above the current rank and above `rank + max(0, left)`.
  It never throws on a rank already over the cap (a Power Level lowered after spending): 0 to the cap show, none is pressed, and
  each works.
- **`S.rankOpen`**: the open row's key or `null`. Cleared with `cpAll` in `renderMain`.

In `shadows-data.js`, Martial Arts' note becomes "Up to two at creation. More may be trained later in play."

## 9. The UI

**Below 640px.** The number is a 44×44 button between − and +, cyan with a dotted underline (6.3:1 in the dark theme, 8.6:1 in the light);
open, it's filled. The strip spans the row, right-aligned under the stepper, 44×44 a rank with 6px gaps, and wraps. The current
rank is outlined in cyan. It sits above a Martial Arts row's style choices. The hint (WZQ7) is a line in the box at the top of
the step.

**Words**

| Where | Text |
|---|---|
| The hint | Tap a skill's number to pick its rank. |
| The number, to a screen reader | Stealth, rank 3. Pick a rank |
| The strip | Stealth: pick a rank |
| A rank | Set Stealth to 4 |
| The current rank | Stealth is at 3 |
| A rank out of reach | Stealth to 5: 2 more Skill Points needed (1: "1 more Skill Point needed") |
| After a pick | "Stealth 4", once, by `announceField` |

**Where things land**

| Press | What happens | Focus | The page |
|---|---|---|---|
| A closed row's number | Its strip opens; any other closes | The number | The number stays where it was. If the strip's foot is under Continue's bar, scroll just enough to show it, 8px clear |
| The open row's number | The strip closes | The number | Stays |
| A rank | The row steps there; the strip closes | The number | Stays |
| The current rank | The strip closes, nothing spent | The number | Stays |
| A rank out of reach | Nothing: it's disabled | — | Stays |
| − or + with the strip open | The rank changes; the strip stays and shows it | As today | Stays |
| Escape, on the number or in the strip | The strip closes | The number | Stays |
| A filter that hides the row | The strip hides with it, and is back when the row is | The filter | Stays |
| Leaving the step | The strip is gone on return | As today | As today |

Nothing animates.

## 10. Steps

1. §8's functions and the note, with their tests.
2. The CSS, then the presses, focus and scroll of §9.
3. `phone-check`'s two measurements.
4. Docs (§14), then the checks `CLAUDE.md` asks for before a push. `test:wizard` is the area run.

## 11. Tests

In `smoke-wizard-expert.test.mjs`, beside Q1's. jsdom has no media queries, so both the field and the button are there; name
which one a test means.

- A number opens a strip of 0 to the row's cap: 6 at Heroic, 12 for a Professional's Focused Skill at World Coming Down.
- A rank sets the skill, closes the strip, focuses the number and announces once. The result equals the same rank by presses.
- With 2 points left at rank 1, ranks 4 and up are disabled and say how short they are; 2 and 3 aren't. With the pool overspent,
  every rank above the current one is disabled and every one below works.
- The current rank closes the strip and leaves `S.ch` as it was.
- A second number closes the first strip. Escape closes, and focuses the number.
- A typed value left in another field is committed before the rank is set.
- Leaving the step and coming back shows no strip, and `S.rankOpen` isn't in the saved character.
- A rank over the cap draws 0 to the cap and throws nothing.
- Other steppers have no `data-ranks`.
- **`voice.test.mjs`:** draw the Skills step with Martial Arts trained, and a skill's strip open. It must fail on `main`'s note.

**Changed on purpose:** `Q1: a chip isn't a Tab stop` counts every enabled button, so it now meets the number. Leave `.rankbtn`
out of its list, with a comment that CSS shows one or the other.

**`phone-check`,** in the wizard's pass at each phone width: a strip open on Skills, for a Focused Skill at World Coming Down.
Every rank is at least 44×44 and inside the page; the strip is clear of Continue's bar for the lowest row on the screen; and
opening one strip below another leaves the tapped number within 1px.

**Mutation-test** the reach rule (`left` ignored), the clear on leaving the step, the scroll correction and the committed typed value.

## 12. Stop and ask

- The strip needs an engine change, or a second way to spend.
- A stepper other than a skill's changes.
- At 360px or wider a rank is under 44px or the page scrolls sideways.
- Any wizard test but the one in §11 breaks.

**Not a stop:** the version literals the bump moves.

## 13. Player-facing copy

§9's words, and §14's two changelog lines. Paste both into the PR as they render.

## 14. Docs, the PR and the review

- Decision N, 332's marks, INDEX §3; STATE's *Wizard motion* row; the plan's §5 row; a log entry; `shipped.md`.
- `CHANGELOG.md`, under *Character Creation*:
  - *Improved:* **Set a skill's rank in two taps on a phone.** Tap its number, then the rank you want.
  - *Fixed:* Martial Arts' note about styles no longer ends with a stray reference.
- The PR says what every order's PR says, with **Where the order didn't fit**.

**Review checklist**

- [ ] §9's table, press by press, with touch at 375px and with a keyboard in a 375px window.
- [ ] The strip can't spend past the pool or the cap, at each Power Level and for a Focused Skill.
- [ ] At 640px and up, the step's markup differs only by the hidden button, and nothing looks or tabs differently.
- [ ] A hidden control can't be reached: below 640px the field takes no Tab, and above it the number doesn't.
- [ ] Martial Arts with two styles chosen: 2 to 1 and 2 to 0 do what − does.
- [ ] The voice test fails on `main`'s note.

## 15. Handing it over

The prompts are in [`../../WORK-ORDERS.md`](../../../WORK-ORDERS.md), with this file's path. This order's own traps:

- Hide with CSS `display:none`, not by leaving the field out: `stepTo` reads it.
- Clear `S.rankOpen` before `stepTo`, or the strip redraws at every rank.
- Measure the number's place before the redraw and again after, and scroll through `pageScrollBy`. A direct `window.scroll…`
  fails a build guard.
- Playwright's own `tap()` scrolls the page first, which hides a jump. Measure with a click inside the page, or tap by point.
