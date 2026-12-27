# Work order SM3: Change your mind

**Plan:** [`../smoother-for-players.md`](../smoother-for-players.md), session SM3. It closes PT25 and PT51.
**Status:** drafted 2026-12-25 by Claude (Opus). **Approved by Ken 2026-12-25** ("Approve, defaults"), with SM3Q1–SM3Q4 all Default (§4). Ready to build.
**Branch:** the builder's own, cut from `main`. **Beside other work:** nothing that edits `wizard.js` (SM4, SM6).
**Cadence:** [`../../../WORK-ORDERS.md`](../../../WORK-ORDERS.md): **SM3 build** (Sonnet), then a fresh **SM3 review** (Opus).

**In one paragraph.** Changing archetype still clears the old one's picks, but the app now says what went and gives it all back in one
tap. The step list marks every step you've reached, ahead of you as well as behind. A press that reopens a finished step says so.
Points you haven't spent say you need to spend them before you lock.

**Already settled:** SMQ5 (a toast with Undo, no question first) and Decision 111 (the clear stays).

**Pre-flight** on `92486f8b` (app 0.121.0, game data 0.76, last decision 390):

- **What a change clears on `main`**, from comparing the whole character before and after, on a filled-in draft of each archetype:

  | The change | What goes |
  |---|---|
  | **Archetype** | Everything in `archetypeChoices`: Subtype or Aberrations, Origin, every roll, Focus and Stat Bonus points, Base Powers, bought power and Discipline ranks, free ranks, Focused Skills, a Bloodline's choices, all of Custom's writing. Also `powers`, `panelData` (starting spells), free Advantages, and **bought** Advantages the new archetype can't have |
  | **Subtype** (the first pick) | Focused Skills, free ranks and their Advantages, a Bloodline's choices, and Base Powers and bought ranks outside the new pool |
  | **Custom's Classification** | Bought Advantages the new one can't have. **The plan missed this one** |
  | Aberration, Origin, Power Level, flat or rolled Stat Points | Nothing else |

- **Tapping the old archetype again brings nothing back.** 4 to 10 fields still differed.
- **A throwaway prototype** put the whole character back exactly in all **51** cases that cleared something: every archetype to every other, by
  the toast and by the line (40, checked in the browser's storage too), and 11 Subtype changes. The 9 Subtype taps that cleared nothing stayed quiet.
- **In Chromium** at 360×640, 390×844, 768×1024 and 1280×900: the tapped card didn't move, nothing scrolled sideways, and the toast sat 20px
  above the bar once lifted. Without the lift it would cover Back and Continue.
- **The tests with the prototype in:** `test:wizard` failed 2 of 1,776 and `test:fast` 2 of 1,481, the same two (§13). `phone-check`'s
  `wizardSteps`, `wizardPicks` and `barRests` passed. `test:sheet` and the other passes weren't run on it.
- **Nothing needs saving,** so no schema moves.
- **PT25's "Skills at −20 with no fix"** is real: leaving a Professional takes free Educated ranks, and Skills goes over (by 1 on the probe's draft). The fix is Undo, or
  taking ranks back. What was missing is any sign of it, which §8.3 and §8.4 add.

**Carried over from SM2.**
- *The order's misses:* nobody searched the book for the 10-dice limit; the same words were asked for in two places; a held key was traced on
  one path only; a line could be read two ways.
- *The build's:* a toast covered the foot; a row could lose its line with every test passing; a new data key landed between a comment and
  the thing it describes.
- *The review's:* removing one line of the build (`body.scrollTop=at`) failed no test, in jsdom or `phone-check`. Mutate each line that's there for layout.

---

## 1. Goal and Done when

A player tries another archetype without fear, and is never surprised at Review.

- After any change that clears a pick, a toast names what went, with **Undo**. Undo makes the character exactly what it was.
- When the toast has gone, the Archetype step still offers the way back, until something on another step changes.
- Every step you've reached shows ✓ or !, except the one you're on and Review.
- A press that turns another step's ✓ into ! says which step and why.
- "5 Stat Points unspent" says to spend them before you lock.
- A change that clears nothing is as quiet as it is today.

## 2. Tier, versions, numbers

*Rule or shape.* App: a minor bump (0.122.0 if nothing lands first). **No game-data bump:** no computed value or choice moves
(Decision 68). No schema moves. Decisions **N** and **N+1**, the next free numbers when built. No flag.

## 3. Decisions, drafted in full

```
N. **A change in the wizard that clears picks says what went, and one tap puts the whole character back.**
     *<date> · Ken + Claude · Touches: data-arch, data-spec, data-wicls, resetArchetypeChoices, archetypeChoices, panelData, natural advantages, wizChange, wizBacks, undotoast, notice, Undo, Archetype step, PT25, Decisions 49, 81, 111, 152, 200*
     - **Decided:** Changing Archetype, Subtype or a Custom archetype's Classification keeps the whole character as it was, in the page only.
       If the change cleared anything, a toast names up to three things and offers Undo. The Archetype step offers it too, until something
       outside the archetype's own choices changes. Undo is last in, first out, and puts back the whole character. A change that clears
       nothing leaves an earlier way back standing. A reload, Home or another character ends it.
     - **Why:** one tap could take up to 14 spells, two rolls and an Origin without a word (PT25), and six seconds isn't long enough to
       read a new archetype and decide against it.
     - **Rejected:**
       - Asking first: it slows everyone who meant it (SMQ5).
       - Tapping the old archetype's card to bring its picks back: a fresh start is what that tap means (Decision 111).
       - Putting back only the archetype's fields after other edits: the result is a character nobody made, and can't be proved right.
       - Saving the way back in the character file: a schema move for something only the open page needs.
     - **Replaces:** Decision 111 in part (an old Arcanist's picks can now come back, by Undo only).
     - **Revisit if:** players lose picks because an edit on another step ended the way back.
     - **Built:** …

N+1. **The step list marks every step you've reached, a press that reopens one says so, and unspent points say they hold the lock.**
     *<date> · Ken + Claude · Touches: renderLedger, step-row, attn, ledger-callout, maxReached, validate, pool, spendable, unspent, unallocated, unplaced, notice, Character Points boosts, PT51, Decisions 83, 162, 381*
     - **Decided:** Each step up to the furthest reached shows ✓ or !, except the current one and Review. When a press turns another step's ✓
       to !, a note names the step and its first problem, with a button that goes there; several steps are named together. A step's line about
       points left ends as Review's does: "Spend them before you lock.", or "and nothing left they can buy."
     - **Why:** a step broken from behind looked untouched, a boost to INT reopened Skills in silence, and the lock's rule showed only at the
       end (PT51).
     - **Rejected:**
       - Marking only what the last change broke: the mark would need a memory, and would go out while the problem stayed.
       - Marking Review: it repeats every other step's problems.
       - Holding Continue on unspent points: Decision 162 settled it.
     - **Replaces:** Decision 83 in part (marks reach steps ahead); Decision 162 in part (the step's words; what blocks is unchanged).
     - **Revisit if:** the notes nag while players tune stats.
     - **Built:** …
```

## 4. Questions for Ken

Ken answered all four on 2026-12-25: "Approve, defaults".

| # | Question | Default, and my recommendation | Ken |
|---|---|---|---|
| **SM3Q1** | You try Vampire, read for a minute, and want your Arcanist back. The toast went after six seconds. Is there still a way? | **Yes.** A line under the archetype cards keeps an Undo button until you change something on another step. The other choice is the toast alone, which is simpler but asks for a decision in six seconds | **Default** |
| **SM3Q2** | You go back to step 2 to fix your name, with Skills half spent. Should Skills show **!** in the list, though you broke nothing? | **Yes.** ✓ means finished and ! means look again, on every step you've reached. The other choice is to mark only steps a change broke | **Default** |
| **SM3Q3** | You raise INT with a Character Point and gain a Skill Point. Should a note say so? | **Yes,** once, when Skills goes from finished to unfinished: "Skills needs another look: 1 Skill Point unspent. Spend it before you lock." with **Go there**. More INT after that says nothing new | **Default** |
| **SM3Q4** | Are these the words? Toast: "Arcanist cleared: 3 spells, 1 bought rank, 2 rolls and more. **Undo**". Line: "Set aside from Arcanist: 3 spells, 1 bought rank, 2 rolls and more. Kept until you change another step. **Undo**" | **Yes.** They name the old choice, and list what takes longest to redo first | **Default** |

**Settled here, so not asked:** Custom's Classification is covered too, since it takes Advantages the same way. Undo drops what you'd since
picked for the new archetype, as an undo does.

## 5. The assumption sweep

| The order assumes | Checked | Result |
|---|---|---|
| Only three presses clear other picks | Every handler in `bindMain`, `bindWriteIn` and `applyStep`; the probe | True. A − can also trim a Talented-style pick, and a Remove button removes its own row. Both take what they name: out of scope |
| `resetArchetypeChoices` has two callers | grep | The wizard, and Admin on a locked sheet, which has its own question and undo. **Don't touch the function or Admin** |
| The wizard has no undo today | grep `commit(`, `recordAction` | True. `showUndoToast` needs an audit entry, so it can't be used. `notice(msg, act)` can |
| Nothing else reads the step marks | grep `attn`, `states`, `ledger-callout` | `renderLedger`, `wizWas.states` (the ✓/! stamp), CSS, one test in `smoke-wizard-steps` |
| `maxReached` means steps you've seen | grep | Not for an **imported** draft, which opens with every step reachable. Its marks are still true, so leave it |
| The unspent words are in one place | grep `unspent`, `unallocated`, `unplaced` in `src/`, `docs/VOICE-APP.md` and `docs/reference/` | Six `W(…, pool)` lines in `validate()`, and Review's branch adds the endings. Move the endings; don't write them twice |
| The words don't pick singular | read | "1 Skill Points unspent." is on `main`. Fix it here |
| `spendable()` can be called from `validate()` | read | Review does already, and `spendable` never calls `validate` |
| A toast clears the wizard's bar | Chromium | **False.** `.toast` is at 44px and the bar is 95px tall |

## 6. Read first

`SCHEMA.md` §4: 49, 81, 83, 111, 152, 162, 200, 274, 325, 380, 381, 383, 384. `wizard.js`: `goStep` to `wizBar`, `wizPlay`, `renderLedger`,
`renderArchetype`, `bindMain` to `[data-spec]`, `bindWriteIn`, `stepTo`. `shared.js`: `notice` and the toast block, `resetArchetypeChoices`,
`update`, `saveChar`. `engine.js`: `validate` and `spendable`.

## 7. Out of scope

- Undo for any other press in the wizard, and any redo.
- The 10-dice cap on casting pools, and Take a hit's live region (both SM2's).
- What `validate()` checks, what blocks Continue, and what blocks the lock.
- Admin's archetype change.

## 8. The shapes

**8.1 The way back, in `wizard.js`.** Module state beside `wizWas`, never in `S` or the character:

```js
let wizBacks=[];   // newest last: { ch, json, name, lost, rest }
```

- `json` is `JSON.stringify(S.ch)` from before the change. `rest` is the character **after** it, as JSON, without `meta`,
  `identity.archetype`, `archetypeChoices`, `powers`, `trackers.panel` and free (`source:"natural"`) Advantages.
- `wizBackNow()` returns the newest entry if its `ch` is `S.ch` and its `rest` still matches. Otherwise it empties the list and returns null.
- `wizChange(name, fn)` wraps the three handlers. In order: call `wizBackNow()` so a dead list goes; take `json`; run `fn`; work out `lost`;
  push if `lost` isn't empty; `update()`; toast. If nothing was lost, an earlier entry stays.
- `wizUndo(entry)` does nothing unless `wizBackNow()` is that entry. It pops it, empties `S.ch` **in place** and copies the old fields back
  (handlers hold `ch`), updates, and says "Undone: Arcanist is back as it was."
- `wizForget()` empties the list too, so Home and the lock end it.
- `S.natAll` and `S.specAll` reset as they do now.

**8.2 What went.** `wizLost(before, after)` returns words, in this order: spells · what you wrote · Base Powers · bought ranks (powers and
Disciplines) · rolls · Focus and Stat Bonus points · free ranks · Advantages · Focused Skills · choices · the Origin · the Subtype, by its data label
(Aberrations, Bloodline). Counts take a singular. Over three, the first three "and more". The new pick replacing the old one isn't a loss on a
Subtype change; on an archetype change it is. `name` is the old choice's own name: Arcanist, Strigoi, Mortal.

**8.3 The step list.** In `renderLedger`, `i < S.step` becomes "reached, not the current step, not Review". The callout counts them all and goes
to the first. A row's mark gets `.sr-only` words, "finished" or "needs another look".

**8.4 The note.** After a press, compare the marks with the last ones for the same character on the same step. Any ✓ now a ! goes in one note: one
step, "{Step} needs another look: {its first problem}"; more, "Skills and Character Points need another look." The button is **Go there**, to the
first. If the same press cleared picks, the note's words follow the toast's and the button stays Undo. No note while typing in a text or roll
field, on a step change, or on the first draw.

**8.5 The engine's words.** One helper gives a pool line its ending from `spendable()`. The steps and Review both use it. Levels, `pool`, `at` and
`short` don't change. Singular: "1 Skill Point unspent. Spend it before you lock."

## 9. The UI

- **Toast:** `notice(words, { label:"Undo", run })`. In the wizard, lift every toast over the bar:
  `body:has(#main .wiznav) .toast{bottom:calc(var(--ftr-live, 0px) + 84px)}`. If the way back ends while its toast is up, hide the toast.
- **The line** (SM3Q1): between the archetype cards and the chosen archetype's choices, in the plain notice style, with an Undo button of at
  least 44px on touch. **Below the cards, never above:** above, the tapped card would move.
- **Focus:** after Undo from the line, the restored archetype's card. From the toast, what `toastActBind` does today.
- The new words go in `appCopy`, in tool voice, except those `validate()` writes.

## 10. Worked examples, as named tests

In a new `tests/smoke-wizard-change-mind.test.mjs`. "Exactly" means `JSON.stringify` of the whole character, on the page and in storage.

1. *SM3: every archetype to every other, and Undo puts the character back exactly.* A filled draft of each of the five, by toast and by line.
2. *SM3: every Subtype change that clears something, and Undo is exact.* Professional from Enforcer; Vampire from Draugur; Werewolf from Trueborn.
3. *SM3: Classification.* Custom, Mortal with Ambidextrous, to Supernatural: "Mortal cleared: 1 Advantage." Undo is exact.
4. *SM3: the toast names what went.* An Arcanist with 3 spells, 1 bought rank, 2 rolls, 5 Focus points, an Origin and 2 Aberrations:
   "Arcanist cleared: 3 spells, 1 bought rank, 2 rolls and more."
5. *SM3: a change that clears nothing is quiet.* No archetype to Arcanist; Vampire with no picks to Werewolf; one Aberration for another.
6. *SM3: two changes, two Undos.* Arcanist → Professional, Enforcer → Vampire. The first gives back the Enforcer, the second the Arcanist, each exact.
7. *SM3: browsing keeps the way back.* Arcanist → Vampire → Werewolf with nothing picked: one Undo gives back the Arcanist.
8. *SM3: an edit on another step ends it.* Arcanist → Vampire, then a Stat: no toast, no line, still a Vampire with the new Stat.
9. *SM3: a step change doesn't.* Arcanist → Vampire → Skills, Undo in the toast: the Arcanist is back and the page is still Skills.
10. *SM3: Home, a reload and another character end it.* No line, and an old Undo writes nothing.
11. *SM3: tapping Arcanist again starts fresh,* and the line still gives the old picks back.
12. *SM3: marks reach ahead.* From Power Level with every step reached and Skills unspent: Skills shows !, History ✓, Review its number.
    With `maxReached` at Stats, the steps after it show numbers.
13. *SM3: a boost that reopens Skills says so once.* Skills spent to zero, INT +1: the note, and Skills turns !. INT +1 again: no new note.
    **Typing** the number gives the same note.
14. *SM3: leaving free Educated ranks behind.* Skills spent into them, Professional → Vampire: Skills shows ! and the toast adds "Skills needs
    another look: Skill Points overspent by …".
15. In `engine.test.mjs`, *SM3: a step's points say they hold the lock.* 5 and 1 left, in all six pools; nothing they can buy; Review's words equal the step's.

## 11. Tests beyond the examples

- **The words can't fall behind the data:** give every key of `newCharacter().archetypeChoices` a value and change archetype. Each must yield a
  word from `wizLost`, so a field added later fails here.
- **`phone-check`,** in `wizardSteps`: at 360, 375 and 390, after an archetype change, the toast doesn't touch the bar, the tapped card hasn't
  moved, the line's button is 44px, nothing scrolls sideways. Then the same with the longest toast (example 14's).
- **Mutations, each caught by a named test:** restoring only `archetypeChoices`; checking `rest` after the change; leaving `rest` unchecked;
  keeping the list through Home; `i<=S.maxReached` dropped; Review marked; the note repeated; the toast not lifted.
- `hostile.test.mjs`: a pick with an `<img onerror>` name can't reach the toast or the line as markup.

## 12. Steps

1. Submodule, `npm run test:fast`, then §10's tests, failing.
2. The engine's words; the two old tests (§13); `test:fast`.
3. `wizChange`, `wizLost`, `wizUndo` and the three handlers. Examples 1–11.
4. The line, the toast's lift, focus.
5. The marks and the note. Examples 12–14.
6. §11, with `phone-check --only=wizardSteps,wizardPicks,barRests`.
7. **The walk,** in `shadows-dev-preview` at 375×740 and 1280×900, both themes: an Arcanist with spells to Vampire and back by the toast; again by
   the line; two changes, two Undos; a Subtype; Custom's Classification; INT by a boost, then **Go there**; Undo by keyboard alone; reload.
8. Before the push: what `CLAUDE.md` says, with `test:wizard`, and one full `phone-check`.

## 13. Stop and ask

- Undo can't be exact for some draft.
- Anything needs saving in the character file, or a change to `resetArchetypeChoices`.
- The note fires more than once for one press, or on a first walk through the wizard, and §8.4 doesn't say why.
- A test outside this list fails for any reason but a version number.

**Not stops.** The prototype broke exactly these, in `engine.test.mjs`. Each pins the old words:

- *Decision 162: points left only warn on their step…*: the two step lines gain their ending.
- *Decisions 200, 215, 240: validate warns of unplaced Base Powers…*: "3 Base Powers unplaced." gains its ending.

The prototype didn't fix the singular. That will also change the two tests that match "1 Stat Points unspent" and "1 Skill Points unspent".

## 14. Close-out

`close-the-session`, *Rule or shape*:

- Decisions N and N+1, their INDEX lines, and the marks on 83, 111 and 162 in both files. The comments above `renderLedger` and on the engine's
  Decision 162 branch.
- PT25 and PT51 closed in INDEX §2.
- `npm run bump`, `CHANGELOG.md` under *Character Creation*, `npm run changelog`:
  - *New: Change your archetype or subtype and the app says what was cleared, with an Undo that brings it all back.*
  - *Improved: The step list marks every step you've reached that needs another look, not only the ones behind you.*
  - *Improved: A choice that reopens a finished step says so, and takes you there.*
  - *Improved: Points left to spend say you need to spend them before you lock.*
- STATE, the plan's SM3 row, the log, `log/shipped.md`.
- **PR title:** `SM3: Change your mind (PT25, PT51; Decisions N, N+1)`. The body uses the template, with *Where the order didn't fit*. Under
  *Not checked*: a real phone and a screen reader, unless someone has tried them.

**Review checklist**

- Redo §5 by grep: writers of `archetypeChoices`, `panelData`, `powers` and `advantages` in `wizard.js`; readers of `pool`, `attn`, `maxReached`.
- Fill in your own draft of each archetype by hand in the app, not from the tests' fixture. Change it, undo it, compare the whole character.
- Try to make Undo eat an edit: type a name and press Undo at once; leave a number uncommitted in a field; use two tabs (Decision 325).
- Walk a new character from step 1. Does any note appear that you didn't earn?
- Hold Enter on an archetype card, on Undo and on **Go there**.
- At 375×740, does a toast ever cover Back, Continue or the next thing to tap?
- Remove each layout line in turn. Does something fail?

## 15. Handing it over

The two prompts in `WORK-ORDERS.md`, with this path. This order's traps:

- **Check the way back before the change, not after.** The prototype checked after. Going to Vampire dropped a bought Advantage, so the check
  failed and threw away the Arcanist's entry too. Example 6 catches it.
- **A dead Undo stayed on screen.** After an edit on another step, the prototype's toast still showed a button that did nothing.
- **A typed boost can miss its note.** `wizAction` skips the last redraw when `wizTyped`, and draws inside a group must stay quiet. Found by
  reading, not run. Compare the marks once, after the whole action.
- **The toast and the line say the same thing at once,** and at 1280 the toast can sit over the line. That's fine: the line is what's left when
  the toast goes.
- **The Werewolf's subtype is labelled "Origin"** and the Arcanist has an Origin as well. Use the data's labels, never a word in code.
- **The first pick of an Arcanist's two Aberrations runs the Subtype clear.** It has nothing to clear, so it must stay quiet.
- **`notice()` borrows a table's toast** when one is fresh. That can't happen in the wizard, so don't change it.
- **Names in `wizard.js` share one scope with four other files,** and a guard fails on a repeat. Grep every new one.
