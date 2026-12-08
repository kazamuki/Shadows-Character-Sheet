# Work order Q1 — The wizard's numbers take what you type

**Plan:** [playtest-usability](../playtest-usability.md), session Q1. Findings **PT1** and **PT3** of
[the 2026-12-03 audit](../../../audits/2026-12-03_playtest-usability-audit.md): a number field that appends what you
type, and no fast path for the veteran.

**Status:** drafted 2026-12-03 by Claude (Opus), the conductor, from the plan Ken answered the same day (QQ4 and QQ5:
Default). Ken answered QQ13–QQ16 (§4) the same day: **all Default**. **Approved by Ken 2026-12-03**, in the
conductor's session ("Let's take all defaults"); the plan and this order merge together in #430.
**Branch:** the builder's own, cut from `main` once #430 has merged.
**Runs beside:** nothing. Ken works the plan in order (QQ3); Q2 comes after this one.
**Impeccable:** `/impeccable harden the character creation wizard's number entry, for the veteran's fastest path`.
The pre-flight below is that pass's analysis; the builder doesn't run it again.

**Pre-flight:**
- **The commit is `e8eded9`**: `main` after #429, app 0.85.0 under `[Unreleased]`, last decision 331, last QQ12.
- **The tier moved from the plan's Fix to Rule or shape.** Enter that continues a step and quick-set chips are
  player-facing behaviours someone could have chosen otherwise (CLAUDE.md, *Change tiers*), so this order numbers a
  decision. The plan's row is corrected in the same PR.
- **Decision 314 settles half of PT1.** J3 built the typed stepper and **rejected "an error past a cap (the buttons
  already stop at the cap)"**. The audit's "Max is 10" line would reopen it, and the critique brought nothing 314
  didn't weigh: the 71 came from typing *appending* to a field that didn't select, which this order fixes at the
  root. So the line is QQ13, defaulted to no, and not built.
- **Probes on `main`** (the worked examples' "before"):
  - `stepper()` (`wizard.js:122`) renders `<input class="val" type="text" … data-val>`; **nothing selects it on
    focus**: there is no `.select()` in `wizard.js` or `shared.js` (`grep -n "\.select()" src/ui/wizard.js
    src/ui/shared.js` returns nothing). A click puts the caret where the click landed, so clicking after a "1" and
    typing 7 reads "17"; the critique's 71 came from a caret before it. Either way `typedCommit` (`wizard.js:1451`)
    steps toward the number one press at a time and stops where the + greys out: 10 for a stat, 13 points spent.
  - **Enter on a stepper's field commits** (`wizard.js:1139`, Decision 314) and stays. **Enter anywhere else on a
    step does nothing**: no form wraps the step, and `bindMain` sets no keydown on `#main`. `app.js:187` clears
    `main.onkeydown` on every screen change, so a handler set in `bindMain` is the wizard's alone.
  - **Continue** is `[data-nav="1"]`, disabled while `Engine.validate(step)` returns an error (`wizNav`,
    `refreshNav`, `wizard.js:182` and `1320`). Steps only warn on pools (Decision 162), so "nothing to fix" is
    exactly "Continue is enabled".
  - **Tab order** on a stepper is − · field · +, so Tab from one field to the next takes two presses.
  - **Skills** renders one stepper per skill (`renderSkills`, `wizard.js:575`), capped by
    `Engine.skillRankCap(ch, id)` (4 at Street Level; a Focused Skill's cap is higher, shown as "Focused N").
  - **The fast-typing loss** the critique saw (values lost when digit · Tab · digit ran at near-zero delay) is
    **not reproduced yet**. The likely path: `onchange` defers `typedCommit` a tick (`wizard.js:1137`), and its redraw
    replaces the next field while it holds keystrokes. Step 2 reproduces it before anything is fixed.

---

## 1. Goal and Done when

A veteran who knows the build types it: every number field replaces what it holds, Enter moves on, and a skill takes
one press to set. A learner loses nothing: the buttons, the arrows and every gate behave as they do now.

**Done when:**
- Focusing a stepper's field, by Tab or by a click, selects its value, so typing replaces it.
- Enter continues to the next step from a single-line field when Continue is enabled, under §9's rules; it never
  continues from a textarea, a dialog, the spell picker or Review.
- From 640px every skill row has quick-set chips (QQ5: 0 · 2 · 4 · the cap), each taking the row to its value
  through the buttons' own presses (Decision 314), so the pool and caps hold.
- The critique's fast-typing loss is reproduced in a test and fixed, or shown not to happen (§13).
- The PR states the Professional/Mercenary build's count, before and after, measured in the dev preview the way the
  critique measured it (~39 clicks, ~67 keys before).

## 2. Tier, versions, numbers

- **Tier:** Rule or shape (light).
- **App:** a minor bump, the next one after whatever `main` holds when this is built (0.85.0 → 0.86.0 today): a new
  capability. **No** game data, character schema, table or pack schema move: nothing stored changes.
- **Decision:** one, **N**, the next free number on `main` when it's built (§3).
- **CHANGELOG:** under `[Unreleased]`; the release waits for the plan (QQ2).

## 3. Decisions

N. **A wizard stepper's field selects its value when it takes focus; Enter continues a step with nothing to fix;
Skills has quick-set chips from 640px.**
     *<date> · Ken + Claude · Touches: stepper(), the [data-val] binders, typedCommit, Continue, data-nav, wiznav,
     bindMain's keydown, renderSkills, skill quick-set chips, Engine.skillRankCap, keepPlace (164), Decision 314,
     PT1, PT3*
     - **Decided:** focusing a stepper's field, by Tab or by a click, selects its value, so a typed number replaces
       it. Enter in a single-line field continues to the next step when Continue is enabled: from a stepper's field
       only when it holds no change (an Enter with a change commits it, as 314 has it), and never from a textarea, a
       dialog, the spell picker, the custom-power form or Review. From 640px each skill row has chips for 0, 2, 4 and
       the row's cap, each value once and only those the row can be set to; a chip steps the row through the
       buttons' presses, as a typed number does.
     - **Why:** the 2026-12-03 critique timed a veteran's Professional build at ~39 clicks and ~67 keys, two thirds
       of them on Stats and Skills, and found a field that appended what was typed (a 1 became 71, then 10, spending
       13 points with no word). Selecting on focus removes the trap at its root, which 314's no-error rule assumed.
     - **Rejected:**
       - A line when a typed value stops short ("Max is 10"): 314 rejected an error past a cap, and with the field
         selected the overshoot was the append, not the player (QQ13).
       - Enter from any field, a stepper with a change included: it would skip the commit 314 gives Enter.
       - Taking − and + out of the Tab order: it halves the Tabs, but the buttons are the keyboard user's visible
         path and the accessibility floor is WCAG 2.2 AA (QQ15).
       - Chips on a phone: four 44px targets on 31 rows; a phone's player types, and the field now selects (QQ16).
       - A bulk apply for the chips: 314's *Revisit if* makes that its own decision if stepping proves slow.
     - **Replaces:** nothing. Extends 314 (what focus and Enter do in its field).
     - **Revisit if:** a player loses a step to an Enter they didn't mean; or the chips' values don't match how
       players build at a real table.
     - **Built:** app <version>, PR <n>, log entry <date>.

## 4. Questions for Ken

The plan's QQ4 (Enter) and QQ5 (the chips' values) are answered: Default. These four are new, from the pre-flight.
**Answered by Ken, 2026-12-03: all four Default.**

- **QQ13: A line when a typed value stops short?** Decision 314 rejected an error past a cap. **Default: no**;
  selecting on focus removes the case the critique hit. Alternative: a quiet line under the stepper for a few
  seconds ("Stopped at 10: the most a stat can be"), which reopens 314 in part.
- **QQ14: Enter in a stepper's field that holds no change.** **Default: it continues** (when Continue is enabled), so
  a veteran types a value, Enter commits it, and a second Enter moves on. Alternative: Enter in a stepper only ever
  commits, and Enter continues only from text fields like Name.
- **QQ15: − and + in the Tab order.** **Default: they stay**, two Tabs from one field to the next. Alternative: they
  leave the Tab order (the arrows on the field do the same), one Tab per field.
- **QQ16: Chips on a phone.** **Default: from 640px only**; under it, the row is as today. Alternative: chips at
  every width, wrapping under the stepper.

## 5. The assumption sweep

| What changes | True today, where | True after | Readers that care |
|---|---|---|---|
| A stepper field's focus | the caret lands where focus put it; nothing selects (`stepper()`, `wizard.js:122`; binders `1136`) | focus selects the whole value; a click's mouseup doesn't clear it | `dirtyField` (`1110`) compares `value` to `defaultValue`: selecting changes neither. `keepPlace` (Decision 164, `shared.js`) refocuses a pressed control's twin after a redraw, so a refocused field selects again; arrows (`pressOne`) still work on a selected value. W59's announcement (`shared.js:114`) reads the value, unchanged |
| Enter in a stepper field | commits (`1139`) and stays | commits a change and stays; with no change, continues if Continue is enabled (QQ14) | `typedCommit` returns early on no change (`1455`): it reports whether it committed, so the keydown can tell. The J3 tests (`smoke-wizard-expert.test.mjs:969–1052`) still pass |
| Enter elsewhere on a step | nothing | continues from a single-line text field (Name, roll fields, write-in names) when Continue is enabled; never from a textarea, a `dialog`, the spell picker, `[data-pwcustom]`, or the last step | the step's own handlers: `[data-id]` and `[data-roll]` and `[data-archroll]` use `oninput` (`1166`, `1172`, `1196`), so their value is already stored when Enter lands; a `button` keeps its own Enter (the handler acts only on `input[type=text]`). `app.js:187` clears `main.onkeydown`, so the handler lives in `bindMain` |
| Continue | a click (`1020`) | a click, or Enter: the same handler, scrolled to the top, focus where a click leaves it | `refreshNav` (`1320`) keeps `disabled` current without a redraw, and the Enter path reads `disabled`, never re-validates on its own |
| Skill rows | a stepper and a "+N" check bonus | from 640px, chips beside the stepper | `renderSkills`'s row (`575–600`); the Expert-mode fold (`foldBtn`, `foldAttr`); `phone-check` (chips hidden under 640px, so nothing to measure there); `skillRankCap` gives the cap, a Focused Skill's included |
| A chip press | none | `stepTo(key, value)`, then the announcement, as a typed commit | `stepTo` (`1427`) stops where a button greys out, so a chip past the pool stops short, like typing (Decision 314) |
| Copy | none | the chips' accessible names ("Set Stealth to 4"); Continue's `aria-keyshortcuts="Enter"` | `voice.test.mjs` reads visible text; the chips' text is digits |

## 6. Read first

- `CLAUDE.md`: *Hard constraints* (no DOM in the engine; nothing derived stored), *Change tiers*, *Decisions*.
- **Decisions 314** (the typed stepper, and its *Rejected*), **164** (a redraw keeps the keyboard's place), **279**
  (a fold that takes the stepper re-focuses its list), **161** and **274** (the nav and its "N left to do"), **162**
  (steps warn, Continue doesn't wait on a pool), **232** and **234** (Expert mode's folds).
- `wizard.js`: `stepper`, `wizNav`, `bindMain`'s navigation and `[data-step]`/`[data-val]` binders, `pressKey`,
  `stepTo`, `typedCommit`, `refreshNav`, `renderSkills`. `shared.js`: `keepPlace`, `announceStep`.
- `tests/smoke-wizard-expert.test.mjs`'s J3 tests: the harness for typing into a stepper.
- The critique snapshot `.impeccable/critique/2026-12-04T00-10-20Z__src-ui-wizard-js.md` (the veteran's count).

## 7. Out of scope

- The archetype's minimums on Stats, the fix-it and the wizard's minors: **Q2**.
- The Çredits roll: **Q3**.
- Chips anywhere but Skills (stats, CP boosts, Advantages).
- Any new message when a typed value stops short (QQ13), unless Ken answers otherwise.
- A step strip that jumps forward; Expert mode's folds (PT15, held).

## 8. The shapes

No data, engine or saved-file shape moves. `typedCommit(f)` returns `true` when it committed a change and `false`
otherwise (today it returns nothing); nothing else calls it for a value.

## 9. The UI

**Select on focus.** A stepper's field selects its whole value whenever it takes focus. A click into it must leave
it selected: the browser's mouseup otherwise moves the caret, so the selection is made after the click settles (or
the first mouseup after a focus is ignored). A second click into an already-focused field places the caret
normally, so a player can still edit one digit.

**Enter.** One keydown handler on the wizard's `#main`, in `bindMain`:

| Focus is in | Enter does |
|---|---|
| A stepper's field holding a change | commits it (Decision 314), stays |
| A stepper's field holding no change | continues, if Continue is enabled (QQ14) |
| Any other `input[type=text]` on the step | continues, if Continue is enabled |
| A textarea, a `dialog`, the spell picker, `[data-pwcustom]` | its own behaviour; never continues |
| A button, a select, a checkbox | its own behaviour |
| Anything on the last step (Review) | never continues or locks: Lock stays a press |

Continuing by Enter is the same as pressing Continue: the step advances, the page scrolls to the top, and focus goes
where Continue's click leaves it. With Continue disabled, Enter in a text field does nothing new: the "N to fix
first" link already says why. Continue carries `aria-keyshortcuts="Enter"` and a `title` of "Continue (Enter)".

**Quick-set chips (from 640px).** Beside each skill's stepper, a small group of buttons labelled with the values
0, 2, 4 and the row's cap (`Engine.skillRankCap`), in that order, each value once, and only those at or below the
cap: at Street Level (cap 4) that is 0 · 2 · 4; a Focused Skill capped at 5 shows 0 · 2 · 4 · 5. The chip for the
row's current value is pressed (`aria-pressed="true"`) and does nothing. Each chip's accessible name is "Set
<skill> to <n>". A press runs `stepTo` for that row and announces as a typed commit does; it stops short where the
pool or a gate stops the + button, and the stepper shows where it stopped. Under 640px the chips aren't drawn
(QQ16). Expert mode's fold doesn't touch them. The chips use the existing small-button styles; Gold is spend, so a
pressed chip takes the stepper's own focus and selected treatment, not a new colour.

## 10. Worked examples, as named tests

In `tests/smoke-wizard-expert.test.mjs`, beside J3's. Each fails on `main` except where it says.

1. **"Q1: a stepper's field selects its value when it takes focus, so a typed 7 replaces a 1"**: on Stats, focus
   Body's field (value 1); its selection spans the whole value; set the value as typing over a selection would
   ("7"), Enter; Body is 7 and the pool shows 7's cost. On `main` the selection is empty.
2. **"Q1: Enter with a change commits it and stays on the step"**: passes on `main` (314); pins the step index after.
3. **"Q1: Enter in a stepper's field with no change continues a step with nothing to fix"**: Concept with a Name,
   then Stats complete; Enter in a field holding its committed value moves to the next step.
4. **"Q1: Enter in Name continues; with Continue disabled it doesn't"**: Concept with an empty Name stays; with a
   Name, advances.
5. **"Q1: Enter never continues from a textarea, the custom power form, a dialog or Review"**: one case each.
6. **"Q1: a skill row's chips are 0, 2, 4 and its cap, each once and none above it"**: Street Level shows 0 · 2 · 4;
   a Focused Skill shows its higher cap too.
7. **"Q1: a chip sets the row through the buttons' presses and stops where the pool runs out"**: with 3 points
   left, the 4 chip on a rank-0 skill stops at 3.
8. **"Q1: the fast-typing loss"**: named for what Step 2 reproduces (for example "Q1: a value typed into the next
   field before the last commit lands is kept"), or left out with Step 2's evidence that it doesn't happen.

## 11. Tests beyond the examples

- **Mutation-test** example 1 (remove the select), 3 (drop the no-change check, so Enter with a change continues,
  and the test of example 2 must fail), 5 (drop the textarea exclusion) and 7 (set the rank directly, skipping
  `stepTo`). Name each mutant and the test that killed it in the PR.
- The whole wizard area run; `voice.test.mjs` (the chips' and title's text).
- `npm run phone-check`: unchanged, since the chips aren't drawn under 640px.

## 12. Steps

1. `git submodule update --init private`; `npm run test:fast` and `npm run test:wizard` on the branch, green.
2. **Reproduce the fast-typing loss** in a smoke test: commit one field by `change`, put a value in the next field
   before the deferred tick runs, then run the tick. If the next field's value is lost, that is example 8, failing;
   if it isn't, try the critique's exact path in the dev preview (digit · Tab · Tab · digit, no delay). If neither
   loses a value, write that in the PR with the evidence and skip example 8.
3. Write examples 1–7 (and 8, if Step 2 found it) and show them failing on `main`, except example 2.
4. Select on focus. `test:fast` + `test:wizard`.
5. Enter: `typedCommit`'s return value, the keydown handler, Continue's `aria-keyshortcuts` and title.
   `test:fast` + `test:wizard`.
6. The chips. `test:fast` + `test:wizard`.
7. The fast-typing fix, if Step 2 found it.
8. Mutation tests (§11).
9. In the dev preview at 1280px and 375px: build the critique's Professional/Mercenary character and count the
   clicks and keys; tab through Stats; Enter through Concept → Review; check the chips' placement and that none show
   at 375px (`scrollWidth` against `clientWidth`, and no element past the right edge).
10. Close-out (§14), then the full `npm run verify`.

## 13. Stop and ask

- If selecting on focus breaks `keepPlace`'s refocus after an arrow press (the next arrow press stops working, or
  focus lands on `<body>`).
- If Enter's handler would need to run on the sheet or on Home.
- If a chip can't go through `stepTo` without a change to `pressKey` or `applyStep`.
- If the fast-typing loss comes from somewhere other than the deferred commit.
- **Not a stop:** the version literals the bump moves; a J3 test that pins the caret's position after focus (update
  it to the selection, and list it in the PR).

## 14. Close-out

- The `close-the-session` skill for *Rule or shape*: the decision pasted from §3 with its number, date and *Built*;
  its line in `INDEX.md` §3 under the wizard's topic; `PT1` and `PT3` closed in INDEX §2; the plan's Q1 row marked
  built, and its tier corrected to Rule or shape; STATE's *Playtest usability* row; a row in `docs/log/shipped.md`;
  a `docs/log/2026.md` entry.
- **CHANGELOG** under `[Unreleased]`, then `npm run changelog` (drafts, for the voice pass):
  - "Click into a stat or skill number and type: what you type replaces it, instead of adding to the end."
  - "Press Enter to move to the next step of character creation when nothing on it needs fixing."
  - "On a wider screen, each skill has quick-set buttons for 0, 2, 4 and its maximum."
- `npm run bump` to the next minor.
- **PR title:** `Q1: the wizard's numbers take what you type (PT1, PT3; Decision N)`. The template's sections, with
  **Where the order didn't fit**, and the before/after count under *Evidence*.
- **Review checklist:**
  - Every Enter row in §9's table, tried in the dev preview, not only in jsdom.
  - A click into a field leaves it selected in a real browser (jsdom can't show the mouseup).
  - A chip past the pool stops short and the stepper shows where; no chip above the cap; none at 375px.
  - Example 3's mutant (Enter with a change continues) is killed.
  - Nothing outside the wizard moved: the sheet's own fields don't select on focus because of this change.
  - The count before and after is in the PR, measured, not estimated.

## 15. Handing it over

The two prompts in `WORK-ORDERS.md`, with this order's path. This order's traps:
- **Decision 314 is the rule this extends.** Enter with a change commits; never let Enter skip that commit. A
  typed number and a chip both go through `stepTo`, never a direct write.
- **jsdom can't show a mouseup clearing a selection.** Prove the click case in the dev preview.
- **`app.js:187` clears `main.onkeydown`** on every screen change: set the handler in `bindMain`, or it leaks to
  the sheet or vanishes.
- **Step 2 first.** Don't fix a fast-typing loss nobody has reproduced.
