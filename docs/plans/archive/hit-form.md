# Work order HF1: The GM's hit form, top to bottom

**Plan:** none. This is a one-session order that stands on its own (HF for hit form). It isn't in
[`gm-motion.md`](../gm-motion.md): that plan is about motion, it lists the Hit panel under *Left alone*, and nothing here
animates. It is built between TM2 and TM3.
**Source:** Ken, playtesting TM2 on 2026-12-22: "entering in damage, then needing to enter in the type/kind/where/prot,
THEN having to go back up and hit apply feels wrong. Also the line to summarize the damage + protection pops into
existence which moves the whole form. The kinds selector looks odd too, since it is a list of 3 options, but in a box".

**Built on:** Decisions 191, 192, 257, 267 (what a hit asks and does), 269 and 270 (this form's order), 371 (TM2, merged in
[PR #516](https://github.com/Kazamuki/Shadows-Character-Sheet/pull/516)).

**Status:** drafted 2026-12-22 by Claude (Opus). **Approved by Ken 2026-12-22** ("Approve"), with
HFQ1–HFQ6 answered (§4). **Ready to build:** TM2 has merged and the pre-flight was re-run on `main`.
**Branch:** cut from `origin/main`. PR to `main`. Ships on, as GM mode is.
**Cadence:** the three-session loop in [`../../WORK-ORDERS.md`](../../WORK-ORDERS.md): **HF1 build** (Sonnet), then a fresh
**HF1 review** (Opus).
**Beside other work:** not beside TM3, which edits the same functions. EN5 ([PR
#519](https://github.com/Kazamuki/Shadows-Character-Sheet/pull/519), open at the re-check) doesn't touch `gm.js`, the hit's
engine functions or any test this order names. It does share four files:
- `shadows.css`: its lines sit near 1,225, and one raises the undo toast inside its own window. Neither is this order's.
- `phone-check.mjs`: it adds a pass of its own.
- `engine.js` and `sheet.js`: this order only reads them, but the line numbers it cites there move if EN5 merges first.

Whichever merges second re-runs `npm run verify`.

**Pre-flight:** first at `19defc7`, #516's head; **re-run 2026-12-22 at `bc89b57`, `main` with TM2 and this order merged**.
Everything was measured in Chromium on the Dead Air clinic fight, `main` and a prototype of §9 alike.

**What the re-run found:** nothing that changes the design or Ken's answers.
- The only code that moved is the encounter bar's fix, in `shadows.css` and `phone-check.mjs`. Line numbers in those two are
  corrected below. `gm.js`, `engine.js`, `sheet.js` and the tests are the same, so theirs stand.
- A running fight's bar now rests where it sticks, so its foot is at the same height at the top of the page as further
  down: 196px at 1940, 207px on a tablet or an upright phone, 113px on a phone on its side.
- The prototype again moved nothing and hid no field at all five sizes. It kept the HP line in view after
  Apply at the three it was checked at.
- `shadows.css` is the only file that `test:table` reads and that changed in a way a test can see, so only the test files
  that read it were run again on the prototype (`build`, and `smoke-table-play`, `-cast`, `-frame`, `-help`, `-hits`,
  `-seats`, `-sheet` and `-strip`: 461 tests).
  The same three fail and nothing else does. The first run stands for the rest.
- **Not this order's:** at 844×390, *Finish the round* leaves the top 78px of the acting row under the bar, on `main` too.
  That is TM4's. None of these measurements press it, so none of them count it.

1. **The form is longer than Ken's report.** For a player's seat on a 390px phone, PROT roll sits 484px below Apply when
   the form opens, and 529px once the preview wraps.
2. **What moves today:** once a hit counts, Type and everything under it drops by up to 134px on a desktop, 151px on a
   tablet, 174px on a phone on its side and 197px on an upright one. The preview's own wrapping adds up to 67px more on a phone.
3. **The Kind box** is 86px tall at 1940px and 134px on a tablet: two and three lines of buttons. On a phone it is already
   one row. It isn't a list; its grid column is 181–187px wide, and one row needs 250–325px.
4. **The Conditions a hit can cause don't depend on the damage.** They come from Type and Kind (`hitPrompts`), so they can
   be drawn when the form opens instead of popping in.
5. **Shock and At zero never show together.** Shock needs the row still up, and At zero needs it down. So one reserved
   place holds either.
6. **The prototype moved nothing:** 0px for every field and for Apply. That is 7 rows, 9 types, 3 kinds, 5 damages, PROT
   empty or filled, at the top and the end of the form, at five screen sizes. With the reserved room taken out, the same
   script finds 75px at 1940 and 159px at 390, so it can fail.
7. **A pinned foot can hide the question it raises.** On a phone, 25 damage on a cleaner reads "Down" in the foot while the
   At zero question is out of sight below it. Today that question opens right under Apply. §9's cue answers this; without
   it this order would make things worse.
8. **Enter does nothing in PROT roll today.** It applies only from Damage and From (`main.onkeydown`).
9. **Three tests break, all expected** (of 2,023 in `test:table`): §13 names them.

**Carried over** (TM2's review): anything measured after Apply runs after focus, which scrolls the page itself. The
page's floor is the undo toast, not the window.

---

## 1. Goal and Done when

**Goal.** A GM fills in a hit from top to bottom, sees what it does, and applies it without going back up. Nothing moves
under their hands on the way.

**Done when**, for a stat-blocked row, a player's seat and a typed PC, in a running or planned fight:
- The fields come first, then what the hit can cause, then the result with **Cancel** and **Apply**.
- While any part of the form's lower half is off the screen, the result and Apply stay pinned at the bottom of the screen.
- Typing in Damage, PROT roll or From moves no field and doesn't move Apply, at any width.
- A Shock or At zero question that opens out of sight is announced beside Apply, one press away.
- Kind is one row of buttons at every width from 375px.
- Enter applies from Damage, PROT roll and From.
- No focused field sits under the encounter's bar or the pinned foot, and the undo toast doesn't cover the foot.

## 2. Tier, versions, numbers

- **Tier:** *Rule or shape*: it changes behaviour two decisions chose.
- **App:** minor, the next one free after TM2's 0.109.0.
- **Game data, character, table and pack schemas, ruleset:** none. The engine doesn't change.
- **Decision:** one, **N**. **Flags:** none.

## 3. The decision, drafted

**This reopens Decision 270, on purpose.** 270 put Damage, Apply, Cancel and the preview first so that a plain hit is
quick and Apply never moves while the form changes (UQ24, U1's rule). Ken kept that on 2026-11-18 (GQ62) because "nothing
new has come up". His playtest is what's new: most hits aren't plain, so Apply at the top means going back up. 270's own
*Revisit if* hasn't happened.

**270's purpose is kept.** U1 moved Apply off the bottom because it slid as the preview grew. Here it is back at the
bottom, and it doesn't slide: the room is reserved and the foot is pinned.

```
N. **The GM's hit form reads top to bottom: fields, what it can cause, then the result and Apply in a foot pinned to the screen; typing moves nothing.**
     *2026-12-NN · Ken + Claude · Touches: Hit panel, Hit panel order, encHitHtml, encHitLiveHtml, encHitExtraHtml, encHitBtnsHtml, encPromptHtml, encSeatAsksHtml, hitLive, enc-hit, enc-hit-foot, Apply, Cancel, preview, Kind, AP, PROT roll, Where, From, Shock, At Zero, Death Marks, Conditions a hit can cause, Enter, undo toast, scroll-margin, phone-check, Decision 191, Decision 192, Decision 257, Decision 269, Decision 270*
     - **Decided:** The form runs Damage, Type, Kind, Where, AP, a seat's armor asks and PROT roll, From; then the Conditions this hit can cause and its check; then a foot with the result, Cancel and Apply. The foot is pinned to the bottom of the screen while the form runs past it. Conditions are drawn from the start, since Type and Kind decide them. The check and the result have room kept for them, so typing moves neither a field nor Apply. A check waiting out of sight is a button in the foot. Enter applies from Damage, PROT roll and From. Kind is one row.
     - **Why:** Most hits need more than a number, and Apply at the top sent the GM back up over 400px on a phone; the questions opening pushed every field down (Ken, playtest, 2026-12-22).
     - **Rejected:**
       - Apply left at the top with a second one at the bottom: two of one button, and the form still jumps.
       - Apply last with nothing pinned or reserved: it slides as the result grows, which is why U1 moved it.
       - Questions below Apply: answering one means going back up again.
       - Shock and At zero asked after Apply: a second step on the hits that matter most.
       - Kind as a drop-down, as on the player's sheet: two presses where one does, and it hides the other two.
     - **Replaces:** Decision 270 in part (the Hit panel leads with Apply) and 269 in part (Apply above its preview).
     - **Revisit if:** the book adds a fourth Kind, or GMs miss a check that the foot announced.
     - **Built:** app 0.NN.0, PR (this one), log entry 2026-12-NN.
```

If Ken changes HFQ1–HFQ6, rewrite the entry before pasting it. Search §4's Touches again first.

## 4. Questions for Ken

One left blank is answered "Default".

| # | Question | Default |
|---|---|---|
| **HFQ1** | Fields first, then the result and Apply pinned to the bottom of the screen. Is that the order? | **Yes.** It's also the order the player's own Take a hit has |
| **HFQ2** | With a phone's keyboard open, the pinned foot is behind it. Enter applies where the number pad has the key. An iPhone's number pad doesn't, so a plain hit there is number, **Done**, **Apply**: one tap more than today when Apply shows above the keyboard. Is that all right? | **Yes.** Lifting the foot over the keyboard would leave almost no room for the field, under a bar that is already 207px deep |
| **HFQ3** | Kind: one row of three buttons, or a drop-down? | **One row.** All three show, and it's one press. If the book adds a kind that doesn't fit, it becomes a drop-down then |
| **HFQ4** | The check's room is kept even when there is no check: about 130px, most noticeable on a phone. It says **No check to make.** All right? | **Yes.** The other way is Apply dropping by that much as you type, when the form's end is on screen |
| **HFQ5** | **Cancel** on the left and **Apply** on the right, as in the player's Take a hit? GM mode's other small forms put the main button first | **Yes.** Right is under the thumb, and the two hit forms then agree |
| **HFQ6** | Does the player's Take a hit change too? | **No.** It already has this order, with Apply in the window's fixed footer. Its Kind stays a drop-down, as its other fields are |

**Answered 2026-12-22, each at its default,** recorded by the conductor. HFQ2: "Yes, accept it". HFQ4: "Yes, keep the
space". HFQ1, HFQ3 and HFQ6 were put in the approval question, and HFQ5 only in the picture shown with it: "Approve".

## 5. The assumption sweep

`gm.js` unless another file is named; lines as of the pre-flight's commit.

| What | True today | Where | After |
|---|---|---|---|
| The form's order | Damage, Apply and Cancel, live block, fields | `encHitHtml` 4272 | §9's order. Its comment citing 270 and U1 is rewritten |
| The live block | Preview, prompts and error in one `[data-ehit-live]` | `encHitLiveHtml` 4268; `hitLive` 4911 reads all three inside it | Split: the questions above, result and error in the foot. `hitLive` finds each by its own attribute. The foot must be a child of `.enc-hit`, or it doesn't pin (the prototype's first try) |
| The preview node | One node, polite, text changed in place | `hitLive`; `smoke-table-play` 2455 | Unchanged |
| Conditions offered | Drawn only once damage gets through | `encHitExtraHtml` 4258; `encPromptHtml` 4232 | Drawn on opening (§8) |
| Ticks | `d.conds`, cleared by Type and Kind; `encHitTicked` keeps only what the real hit offers | 4188, 5031, 5146 | Unchanged, so a tick on a hit that armor stops still adds nothing |
| Enemy armor's note, a type's `playerNote` | Drawn once the hit counts | `encHitExtraHtml` | Drawn on opening, above the Conditions |
| Shock, At zero | Drawn when raised; unanswered is allowed (192) | `encPromptHtml` | In the reserved place; still allowed unanswered |
| Death Mark line | Drawn once the hit counts | `encPromptHtml` | Drawn on opening, with the Conditions: the row is already Dying |
| AP | Gone for a typed PC, and for a seat under Massive | 4284; `-play` 431 pins the PC | Still gone for a PC. Under Massive it is **disabled**, so nothing shifts |
| PROT roll | Swapped in and out by immunity, Where and Kind | `encSeatProtHtml` 4291; `hitLive`; `-seat-fight` 185, 188 | The same, and its slot keeps its size while the seat wears armor |
| Enter | Damage and From | `main.onkeydown` | PROT roll too |
| The big-hit ask | Cancel lands back in Damage with its number | `data-ehit-apply`; `-play` 2409–2421 | Unchanged |
| A refusal | `d.err`, under the prompts | `encHitErrHtml` | In the result's place, until the next edit |
| After Apply | Focus on Hit, then `showNums` | `applyHitNow` 4925; `showNums` 4879 | Unchanged. Applying from the form's end left the HP line in view for all six rows at 1024×768, 844×390 and 390×844 |
| The encounter's bar | Rests where it sticks, in a running fight; a planned fight's keeps its place in the page | `shadows.css` 1973–1976; `phone-check`'s `bar` pass | Unchanged. The scroll margin above a field clears its stuck height |
| Undo toast | Fixed, 44px from the bottom | `shadows.css` 1498 | Above the foot while the form is open |
| Fixed page footer | `--ftr-live` | `shadows.css` 351 (`.wiznav` does this) | The foot pads itself by it, as `.wiznav` does |
| Field widths in GM mode | `.enc-hit *` is exempt from the table field cap | `shadows.css` 1647 | Unchanged |
| `phone-check` | Opens the form for a typed PC; TM2's pass fills and applies | `phone-check.mjs` 373, 1605–1610 | Same selectors, plus §11's pass |
| Text that says where Apply is | `DESIGN.md` 398 | grep of `src/data`, `DESIGN.md`, `VOICE-APP.md` | Rewritten. Nothing in Help, Guide lines or What's new names its place |

**Which guards read a changed value:** none; no value changes. **Twins:** the player's `hitModalParts` (`sheet.js` 1548)
draws the same hit and stays as it is (HFQ6).

## 6. Read first

- `CLAUDE.md` constraints 1–5. `SCHEMA.md` §1 *Conventions* (focus and redraws); §4: 191, 192, 257, 267, 269, 270, 371.
- `gm.js` 4180–4315, 4860–4935, 5025–5045, 5140–5170, 5200–5206. `engine.js` 2028–2044 and 13845–13872.
- `shadows.css` 344–353 (`.wiznav`), 1495–1510, 2034–2036, 2068–2096.
- `tests/smoke-table-play.test.mjs` 318–480 and 2405–2475, `smoke-table-seat-fight.test.mjs` 40–195.

## 7. Out of scope

- The player's Take a hit (HFQ6). What a hit does, the engine, the result's wording.
- Hurt, Heal, Add a Condition, Quick stats and Delay, and the order of their buttons.
- Requiring an answer to Shock or At zero (192 allows none).
- Any motion, and TM3's side cards.

## 8. The shapes

No data, engine or saved change. In `gm.js`, one new helper:

**`encHitAhead(d, r)`** → what this hit could ask before its damage is known: `{ conditions, always, notes, deathMark }`.
It asks `Engine.resolveEncounterHit` with the same input, but a damage big enough to get through and a PROT roll of 1, and
reads the answer's `prompts` and `notes`. A refusal returns empty lists. It never reads `inflicts` itself: the engine owns
that rule.

- The form draws its Conditions, notes and Death Mark line from this. Shock, At zero and the result come from the real hit.
- A Condition is **disabled** only when the real hit resolves and doesn't offer it (armor stopped everything). Its tick is
  kept.
- A type that can cause nothing (Elemental, Spirit, Aether: F52–F54) draws its note and no list. The app doesn't say the
  hit "can't cause a Condition", because the book hasn't.

## 9. The UI

**On a desktop or tablet** (a row up to 1,022px wide):

```
┌ Dex Villanueva  PC ─ HP 39 / 50 ─ … ───────────────────────────────────────┐
│ DAMAGE     TYPE         KIND                             WHERE       ARMOR │
│ [ 25   ]   [ Blade ▾ ]  [Regular | Withering | Massive]  [ Torso ▾ ] [AP]  │
│ Heavy Denim Vest · PROT 1d4 · RES +6 · INT 10/10                           │
│ PROT ROLL  FROM                                                            │
│ [ 3    ]   [ Rook's SMG             ]                                      │
│                                                                            │
│ This hit can cause:                Shock: they make a BOD Essence Check    │
│ [ ] Bleeding ?                     TN 8 TH 2 on their sheet. Failed: …     │
│                                    [ Passed | Failed ]                     │
├──────────────────────────────────────────── pinned while the form runs on ─┤
│ Heavy Denim Vest stops 9 (PROT 3 + RES 6) ·    [Shock check] [Cancel]      │
│ 16 through · 3 Health Levels                                 [ APPLY ]     │
└────────────────────────────────────────────────────────────────────────────┘
```

**On a phone** (390×844), with the page part-way down the form:

```
┌ Back   ROUND 2          Next ┐
│ MO │ Reclaim dr… │ Juno …    │  the bar and strip
├──────────────────────────────┤
│ DAMAGE         TYPE          │
│ [ 25       ]   [ Blade    ▾ ]│
│ KIND                         │
│ [Regular|Withering|Massive]  │
│ WHERE                  ARMOR │
│ [ Torso          ▾ ]   [AP]  │
│ Heavy Denim Vest · PROT 1d4 …│
│ PROT ROLL                    │   then, further down:
│ [ 3        ]                 │   FROM
├──────────────────── pinned ──┤   This hit can cause: …
│ Heavy Denim Vest stops 9     │   Shock: … [Passed|Failed]
│ (PROT 3 + RES 6) · 16        │
│ through · 3 Health Levels    │
│ [Shock check] [Cancel][APPLY]│
└──────────────────────────────┘
```

The markup is the builder's. What each part must do:

- **The fields** wrap by the row's own width, not the window's: Help's pinned column narrows it. Labels line up across a
  line, and so do the controls under them; the prototype's Kind and AP sat 11px high beside the inputs.
- **Kind** never wraps inside its box. When it doesn't fit beside its neighbours, it takes a line of its own.
- **The questions** are two parts, side by side where each has 280px and stacked where not. The Conditions part takes the
  height it needs, and changes only when Type, Kind or Where does. The check's part is always as tall as the tallest check
  at that width: 132px at 375–844px, 117px where the buttons are smaller. Empty, it reads **No check to make.**
- **The foot** is sticky, inside the form, above the page's fixed footer, on the row's own ground (the acting row's is
  different), with a rule along its top. It sits under the encounter's bar and over the row. It keeps room for the longest
  result: two lines from 640px of row, three from 420px, four below that. Measured: 40, 60 and 81px.
- **The cue.** When the hit raises a check that nobody has answered, the foot shows a small button: **Shock check** or
  **At zero**. A press brings the question into view between the bar and the foot, and puts focus on **Passed** (for a
  typed PC, which has nothing to press, on the question itself). It goes when the check is answered. Its place is kept,
  so Cancel and Apply don't move.
- **Room for focus.** Each control's scroll margin clears the bar above and the foot and page footer below, so that
  opening the form or tabbing through it never leaves a field covered. The foot's height is fixed per width, so CSS can do
  it; 204px below was enough at 375 and 390px, and 176px wasn't.

**Where focus and the page go**

| Press | Focus | The page |
|---|---|---|
| Hit | Damage, as today | Only as far as Damage needs to clear the bar and the foot |
| Typing in Damage, PROT roll, From | Stays | Nothing moves |
| Type, Kind, AP, Where, a tick | Stays on it, as today | Nothing above it moves. What's below may, but not Apply while pinned |
| The cue | **Passed** | The question comes into view |
| Passed, Failed | Stays on it | Nothing moves |
| Enter in Damage, PROT roll, From | As Apply | As Apply. With Apply disabled, nothing: the foot says why |
| Apply | The row's Hit, as today | `showNums`, as today |
| Apply, refused | Apply, as today | Nothing: the reason takes the result's place |
| Cancel | The row's Hit, as today | As today |

**New words, for a voice check:** "No check to make.", "Shock check", "At zero".

## 10. Worked examples, as named tests

In a new `tests/smoke-table-hitform.test.mjs`. All but 7 fail on `main`.

1. **"HF1: the form reads fields, what it can cause, then the result and Apply"**: document order for an NPC, a seat and a
   typed PC: Damage, Type, Kind, Where, AP, PROT roll, From, the Conditions, the check, the preview, Cancel, Apply, leaving
   out what a row doesn't have.
2. **"HF1: the Conditions a hit can cause are there before the damage"**: Dez, Ballistic, nothing typed: Bleeding is
   offered. Blunt offers Stunned, Disoriented and Unconscious, and Massive adds Injured and Maimed. The test reads the
   lists from the data. Elemental shows its note and no list.
3. **"HF1: a tick made before the damage lands with the hit, and not on one that armor stops"**: with Bleeding ticked, 12
   Ballistic on Dez adds it. 5 (the jacket stops 5) disables the box and adds nothing. Back to 12, it's still ticked.
4. **"HF1: a check has one place, and the foot says when one is waiting"**: Shock, then At zero, then neither, all in the
   same node. The cue names it, focuses **Passed**, and goes once it's answered. A typed PC's cue goes to the question.
5. **"HF1: Enter in PROT roll applies the hit"**, and does nothing while Apply is disabled.
6. **"HF1: Massive leaves AP in its place, disabled"** for a seat. A typed PC still has none.
7. **"HF1: typing doesn't recreate the preview, Apply or Cancel"**, and a refusal shows in the result's place until the
   next edit.

## 11. Tests beyond the examples

- **`phone-check`, a new pass, `hitform`**, because jsdom can't see a pixel move. At 1940×1000, 1024×768, 844×390, 390×844
  and 375×667, on every row of the clinic fight and a typed PC:
  - For every type and kind, type the damages "", 7, 20, 27 and 300, with PROT empty and 3, at the form's top and at its
    end: no field and no Apply moves by more than 1px.
  - After Hit, and after each Tab, the focused field is clear of the bar and the foot.
  - Kind is one line high. Nothing scrolls sideways. An undo toast doesn't overlap the foot.
  - After Apply from the form's end, the HP line is in view.
  - A raised check is on screen, or the cue is.
- **Totality:** the form opens and types cleanly on a row whose cast member is gone, a seat with no copy, and a row with
  junk numbers.
- **Contrast**, in both themes: the foot's text and its cue on both row grounds.
- **Mutation-test,** each caught by a named test or by `hitform`: the check's reserved height removed; the result's
  removed; the foot put back inside the live block; the scroll margin cut to 100px; PROT roll dropped from Enter; the cue
  removed; the Conditions drawn from the real hit.

## 12. Steps

1. `git submodule update --init private`, then `npm run test:fast` on the fresh branch.
2. Write §10's tests and show them failing.
3. `encHitAhead`, then the new order, split live parts and `hitLive`. `test:fast` and `test:table`.
4. The styles: fields, Kind, the reserved places, the foot, the toast. Then `hitform` in `phone-check`.
5. The cue, Enter, AP under Massive, and the refusal's place.
6. §11's rest, and the mutations.
7. **The walk**, in `shadows-dev-preview` with Dead Air seeded, at 1940×1000, 1024×768 and 390×844, both themes, and with
   Help pinned: a plain hit by Enter; a seat's hit with PROT; one that raises Shock, answered from the cue; one that
   drops an NPC; Massive; a hit past twice the HP, cancelled and then applied; a Condition's **?** opened just above the
   foot; a second hit while the first one's toast is up; a planned fight and waves.
8. Docs and versions (§14), then `npm run verify` and `npm run phone-check`.

## 13. Stop and ask

- Something moves while typing and can't be reserved for. One case is known and may grow the form: a Dying row that is
  hit hard enough for Shock.
- The cue doesn't fit beside Cancel and Apply at 375px.
- A test outside the list below fails for a reason other than a version number.
- It needs an engine, data or saved change.

**Not stops:**
- These tests encode the order this one replaces, so update them:
  - `U1: Apply sits above the preview and the preview updates in place` (keep its half about nodes staying the same)
  - `U2: the Hit panel puts damage, Apply and the preview first`
- `Decision 191: the armor line…` failed on the prototype only because that left out "Enemy armor is static and doesn't
  roll." The build keeps the sentence, so this test must pass **unchanged**.
- `docs.test` failing until N's INDEX line is in.

## 14. Close-out

`close-the-session`, *Rule or shape*:
- Decision **N**, its INDEX line under *GM mode*, and the supersession marks on 269 and 270 in both files.
- `npm run bump`, `CHANGELOG.md`, `npm run changelog`:
  - *Hitting someone in a fight reads top to bottom: fill in the hit, see what it does, then Apply. Apply stays on screen, and nothing jumps while you type.*
  - *Enter applies a hit from PROT roll too.*
- `DESIGN.md` 398. This file moves to `plans/archive/`, with INDEX §1 and §2 and STATE's row. The log, and
  `log/shipped.md`.
- **PR title:** `feat(gm): the hit form reads top to bottom (Decision N, HF1)`. The body adds: *Where the order didn't
  fit*; the tests failing on `main`; each mutation and what caught it; `phone-check`'s output; the walk; the new words.
  Under *Not checked*: a real phone's keyboard, unless Ken has tried it (HFQ2).

**Review checklist**
- Redo §5 by grep: every reader of `data-ehit-live`, `data-ehit-extra`, `data-ehit-err`, `.enc-hit-btns`, `.enc-preview`.
- Take away the reserved room yourself and see `hitform` fail.
- On a phone's width, raise At zero with the question off the screen. Can you tell without scrolling?
- Put a seat's hit in with the keyboard alone, start to finish.
- Open Hit on the last row, on a row half under the bar, and with the undo toast up.
- Compare the tick rules with `main`: the same presses must add the same Conditions.
- Both themes, the acting row and another, Help pinned.

## 15. Handing it over

Use the two prompts in `WORK-ORDERS.md` with this path, `docs/plans/hit-form.md`. This order's traps:

- **A sticky foot pins only inside its parent.** Inside `[data-ehit-live]` it didn't pin at all, and nothing failed.
- **The scroll margin counts from the window's edge,** so it is the foot plus the page's footer, not the foot alone.
- **`hitLive` rewrites the questions on every key.** Focus on a tick or on **Passed** survives only because typing is
  elsewhere; check it after the cue moves focus there.
- **The question must be findable on a phone** (finding 7). It is the one thing this layout makes worse on its own.
- **Kind and AP redraw all of `main`.** The foot, the cue and the ticks must come back the same.
- **The preview is a live region.** Don't make the foot around it one too, or each key is read twice.
