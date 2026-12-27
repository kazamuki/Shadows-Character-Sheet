# Work order SM2: Take a hit, on a phone

**Plan:** [`../smoother-for-players.md`](../smoother-for-players.md), session SM2. It closes PT38 and PT39.
**Status:** drafted 2026-12-24 by Claude (Opus). **Approved by Ken 2026-12-24** ("Approve, defaults"), with
SM2Q1–SM2Q5 answered **Default** (§4). **Ready to build.**
**Branch:** the builder's own, cut from `main`. **Beside other work:** nothing that edits `sheet.js` (SM5, SM7).
**Cadence:** [`../../../WORK-ORDERS.md`](../../../WORK-ORDERS.md): **SM2 build** (Sonnet), then a fresh **SM2 review** (Opus).

**In one paragraph.** Take a hit becomes the GM form's shape: the check comes straight after what you type, and the foot
says what the hit leaves, beside Cancel and Apply. An unanswered check is a button in that foot. The check says how many dice to
roll and what counts, from your stat, the Pain you already had and any spell you're holding.

**Reopens, with Ken's yes** (SMQ2, SMQ3, SMQ4, 2026-12-24): HFQ6 (the player's form stays as it is) and QQ51 (show the stat,
not the dice).

**Pre-flight** on `7fda5bee` (app 0.120.2, game data 0.76, last decision 388):

- **The probe on `main`**, in Chromium, 40 damage (25 for Juno), PROT 1 where asked. The foot is at the bottom of the screen;
  a check whose bottom is past the body's can't be read whole.

  | Who | Screen | The body ends at | The check | "After this hit" |
  |---|---|---|---|---|
  | Dex, Shock | 375×740 | 620px | **717–899** | 986 |
  | Dex, Shock | 390×844 | 724px | **717–899** | 986 |
  | Dex, Shock | 360×640 | 520px | **624–806** | 893 |
  | Mara, At zero | 375×740 | 620px | **651–833** | 920 |
  | Juno, At zero | 375×740 | 620px | **548–730** | 817 |
  | Any | 1280×900 | 725–753px | whole | on screen |

- **A throwaway prototype** (engine reader, new order, cue, Enter, answer buttons) was run in the app and against the tests, then
  removed. On all four screens the whole check fits between the head and the foot after one press of the cue, or Enter:
  Dex at 375×740, 289–563 inside 51–571; at 360×640, 189–463 inside 51–471. Nothing scrolled sideways.
- **It found four things** the build must handle: §15's first four traps.
- **A held spell takes a die off too** (Decision 224: "every Essence roll"). The plan hadn't said so.
- **Turn Reset uses the same check lines,** and asks one more Essence Check (chrome past zero) that shows no stat at all.

**Carried over from SM1** (it had no separate review; these are its own lessons):
- A header or strip has no spare width at 390px. Measure a new button at 375.
- `sheet.js`, `wizard.js` and `gm.js` share one scope, and a guard fails on a name used twice. Grep every new name.
- `openModal` returns focus to the button pressed when nothing else is named. Leave that alone.

---

## 1. Goal and Done when

A player on a phone types a hit, sees what to roll, answers, and applies it, without hunting for why Apply is grey.

- At 360×640, 375×740 and 390×844, one press (the cue, or Enter) puts the whole check, the result, Cancel and Apply on screen.
- The check says the number of dice, what each die does, and how many Hits are needed.
- Enter from Damage or PROT roll does the next thing: the PROT field, then the check, then Apply.
- What a hit does to a character is unchanged.

## 2. Tier, versions, numbers

*Rule or shape.* App: a minor bump (0.121.0 if nothing lands first). **No game-data bump:** no computed value or choice moves
(Decision 68). No schema moves. Decisions **N** and **N+1**, the next free numbers when built. No flag.

## 3. Decisions, drafted in full

```
N. **The player's Take a hit reads top to bottom: what you type, the check it raises, then the result and Apply in the foot; Enter does the next thing.**
     *<date> · Ken + Claude · Touches: Take a hit, hitModalParts, hitPanelHtml, bindHitModal, hitPending, data-hitafter, data-hitcue, data-hitans, data-hitapply, Shock Check, At zero, Passed, Failed, Nine Lives, Enter, .modal-foot, phone-check, HFQ6, PT38, Decisions 99, 112, 267, 370, 374*
     - **Decided:** A Shock Check, a check at zero, a Death Mark and a concentration prompt come straight after the fields, armor and
       powers, then the Conditions, then how the armor answered. The foot says what the hit leaves, or what the form still needs,
       beside Cancel and Apply. An unanswered check is a button in the foot that brings it into view. Passed, Failed and a free pass are
       buttons. Enter from a number goes to the PROT roll if it's owed, then the check, then applies.
     - **Why:** on a 375×740 phone the check began under the foot and Apply was grey for a reason off screen (PT38).
     - **Rejected:**
       - The question itself in the foot: with a phone's keyboard up it would cover the fields.
       - Moving to the check by itself as you type: it takes the field away before the number is finished.
       - Apply lit before the answer, with a refusal: a refusal is a second screen to read.
     - **Replaces:** Decision 112 in part (W6: the form, then what the hit would do, with only the reason Apply is off in the foot).
       Extends 374, the GM's form, to the player's; reverses HF1's HFQ6.
     - **Revisit if:** players apply hits without seeing the Conditions under the check.
     - **Built:** …

N+1. **An Essence Check the sheet asks for says how many dice to roll: the stat, less the Pain you already had and the spells you hold.**
     *<date> · Ken + Claude · Touches: essenceRoll, damageRules.shock.roll, damageRules.atZero.roll, damageRules.whileDying.resetRoll, cyberwareRules.exhaustionRoll, checkStatHtml, essenceFloor, heldSpells, painState, Shock Check, At zero, Dying, On Aux, Past zero, gameTerms essence-check, Vocab, QQ51, PT39, B8, Decisions 11, 66, 224, 291*
     - **Decided:** `Engine.essenceRoll` reads the stat, takes a die for each Pain Level (never below the book's 1) unless the data says
       Pain doesn't apply, then a die for each spell held. Pain is what the character had before the hit: it's applied after effects
       land (Ken, 2026-12-24). The line says the dice, a Hit, a 1, a 10 and the Hits needed. The sheet still rolls nothing.
       "Essence Check" is a Vocab entry, and a word to tap on these lines.
     - **Why:** "TN 8 TH 2 · your BOD 4" tells a new player nothing to do (PT39).
     - **Rejected:**
       - The rule with no number ("one fewer for each Pain Level"): the player does sums the sheet already knows.
       - Folding in traits, chrome and low SAN: they change the TN, the TH or the Hits, and are words in the data today (W217).
       - `forms` on the Vocab entry: every trait that names an Essence Check would grow a link (291, KQ13).
     - **Replaces:** Decision 66 in part: the engine applies the Essence floor where the data names the stat rolled. Elsewhere it
       still only says it. Extends 224.
     - **Revisit if:** the book rules that Pain from a hit counts at once, or gives a held spell a floor.
     - **Built:** …
```

## 4. Questions for Ken

**Answered by Ken, 2026-12-24: all five Default.**

| # | Question | Default |
|---|---|---|
| **SM2Q1** | Show the number of dice itself ("Roll 9d10"), now SMQ4 is answered? | **Yes.** In brackets it says why: "your BOD of 10, −1 for the Pain you already had" |
| **SM2Q2** | Traits, chrome and low SAN can change a check (Iron Will, Terminal Disease, Muscle Fiber Reinforcement, SAN under 40). Work them out too? | **Not here.** The line ends "Traits, chrome and low SAN can change it." Working them out needs each one turned from words into numbers: file it as W217 |
| **SM2Q3** | Passed and Failed as two buttons in Take a hit, in place of the drop-down? | **Yes,** as on the GM's form: one tap, not two or three. Turn Reset keeps its drop-downs here |
| **SM2Q4** | Should Turn Reset's checks (At zero, Dying, chrome past zero) say what to roll the same way? | **Yes.** They share the line, so leaving them would give one rule two wordings |
| **SM2Q5** | Should Enter apply the hit once nothing is owed? | **Yes,** as on the GM's form. The Undo toast covers a slip. The risk: a Condition below the fold goes unticked, as it can with a tap on Apply today |

## 5. The assumption sweep

| What changes | Today | After | Who else reads it |
|---|---|---|---|
| `checkStatHtml` (`sheet.js:1528`) | "· your BOD 4", at four call sites: Take a hit's `1685` and `1686`, Turn Reset's `1961` and `1963` | Gone; two builders take its place | Test *Q10 (PT26): every damage check shows the stat it rolls* |
| `stat`, `resetStat` in `damageRules` | Read only by `checkStatHtml` | `roll`, `resetRoll` | The same test deletes `stat`. Decision 135's guard fails on a key nothing reads |
| `check`, `resetCheck` strings | The words "BOD Essence Check TN 8 TH 2" | **Unchanged** | The GM's form (`gm.js:4372`), GM Turn Reset, the Reference (`_refHits`), and `engine`, `smoke-table-play` tests |
| The chrome check line (`sheet.js:1968`) | "BOD Essence Check, TN 8, TH n", the 8 in code | Same words, then what to roll | Test in `smoke-sheet-chrome-fail` pins the words: keep them. `prompts.chromeCheck` is pinned as `{ th, onAux }`: don't add to it |
| `passFail` in the hit form | A drop-down, `[data-hit="shock"]` | Buttons, `[data-hitans="shock\|pass"]` | `setHit` in `smokekit.mjs`, and §13's tests |
| `hitPending`'s "Mark the … first." | In the foot | The cue says it. The function still gates Apply | `smoke-sheet-play-hits` 309. The notice at `sheet.js:5398` and Turn Reset's at `6407` stay |
| `[data-hitafter]` | Last in the body | In the foot | `afterBlock` in `smoke-sheet-play-hits`; `smoke-sheet-encounter-uses` 216. **Keep the attribute,** and draw it only when the hit changes something |
| `.hitresult` in the form | Above the check | Last in the body | Found by class, not place |
| `painState().essenceFloor` | Shown, never applied | Also applied by `essenceRoll` | Two comments say the app can't: `engine.js:1731`, `sheet.js:5`. Reword both |
| `gameTerms` | No Essence Check | One row, no `forms` | Vocab, GM Vocab, the A–Z. *E8 3* checks its words against the book |

**Twins left alone, on purpose:** the GM's form and a seat's hit (they speak about someone else's roll, and Decision 374 is
theirs); the concentration prompt (its TN is open, F43); a Condition's recovery line; Log a session's Rejection check and
Chrome's popover, which warn of a check to come rather than ask for one.

**Copy that points at what moves:** nothing. "Did you pass?", "After this hit" and "footer" were grepped in the data, the UI, the
Help and `VOICE-APP.md`; Help names Take a hit and never says where its parts are.

## 6. Read first

- `CLAUDE.md`; Decisions 66, 99, 112, 224, 267, 287, 291, 370, 374; `VOICE-APP.md` (this is tool voice).
- `sheet.js`: `hitModalParts`, `hitPanelHtml`, `bindHitModal`, `resetPanelHtml`, `concentrationCheckHtml`.
- `shared.js`: `openModal`, `hitOutcome`, `hitOutcomeWords`, `TIPS.term`. `engine.js`: `painState`, `heldSpells`, `castingPool`, `statTable`.
- `gm.js`: `encHitDue`, `encHitFootHtml`, `hitLive` and the `data-ehit-cue` press. This is the pattern to follow.
- The book: `0300` *Building an Essence Check*, `0540` *Pain Levels*, *Shock* and *At Zero*.

## 7. Out of scope

What a hit does; `resolveHit`, `applyHit` and their prompts; the GM's form; Turn Reset's layout and drop-downs; a dodge or armor
in the encounter panel and the last hit's recall (SM5); working out traits, chrome or SAN (W217); rolling dice (Decision 11).

## 8. The shapes

**Data**, in `damageRules`. Each replaces the `stat` or `resetStat` beside it:

- `shock.roll`: `{ "stat": "BOD", "tn": 8, "th": 2, "pain": true }`
- `atZero.roll` and `whileDying.resetRoll`: `{ "stat": "WILL", "tn": 8, "th": 2, "pain": false }`
- `cyberwareRules.exhaustionRoll`: `{ "stat": "BOD", "tn": 8, "pain": true }`. The caller adds the TH.

**Data**, a `gameTerms` row before `tn`: id `essence-check`, title "Essence Check", `bookSource` "0300 Core Mechanics, Essence Checks",
no `forms`. Its description is four of the book's own sentences: the one that begins "When you are attempting a feat of raw potential"
(ending "to determine the outcome."), "Typically, the TN is 8, unless the GM modifies the value.", "Meeting the TH means you produced
enough results to matter." and "Each dud cancels out one Hit."

**Engine:** `essenceRoll(ch, roll)` → `{ stat, value, tn, th, pain:{ level, dice }, held:{ dice, names }, dice }`, or `null`.

- `value` is the live stat: a Basic Stat from `statTable` (a shifted form and chrome count), or a derived one such as WILL.
- Pain comes off only when `roll.pain` is `true`, and never takes the pool below `painState`'s `essenceFloor`. `pain.dice` is what it
  actually took.
- Then `heldSpells(ch).dice` comes off, never below 0. The floor of 1 is Pain's; nothing gives one to a hold (Decision 224).
- A missing or non-number `tn` or `th` is `null`. A bad `roll`, an unknown stat or a broken character returns `null`. It never throws
  and writes nothing.

No saved field, so no `migrate()`.

## 9. The UI

**The body, in order:** "Still here from before"; HP and the track; the fields; Kind's sentence; armor, Natural Armor and powers;
the check, a Death Mark and the concentration prompt; the Conditions; how the armor answered, with any unsettled note.

**The foot:** the result across its full width, then the cue (only when a check waits), Cancel and Apply. **All three buttons on one
row at 375px.** The result is one node with `role="status"`, its words changed in place, with room for two lines so Apply doesn't
move as it fills. It says, in this order:

1. what the form still needs (`resolveHit`'s `why`), in gold as today;
2. "Spectral Veil: no damage." when a power makes it nothing;
3. "**After this hit:** 6 / 50 HP · Pain Level 3 (…)", today's words;
4. "Nothing gets through." when the hit changes nothing.

**The check's words** (for a voice pass; the first sentence of each check stays as it is):

- *Shock:* **Shock Check** · BOD <u>Essence Check</u> TN 8 TH 2
  **Roll 9d10** (your BOD of 10, −1 for the Pain you already had). Each 8 or more is a Hit, and a 10 also rolls one more die. Each 1 cancels a Hit.
  **You need 2 Hits.** Traits, chrome and low SAN can change it.
- *At zero, no Pain:* **Roll 5d10** (your WILL). …
- *Holding one spell:* "−1 for Fog Shroud". *Two or more:* "−2 for the spells you hold".
- *Nothing left:* **No dice left:** your BOD of 2, −1 for the Pain you already had, −1 for Fog Shroud. Let go of a spell, or ask your GM.

TN, TH and dice come from `essenceRoll`. If it returns `null`, or `tn` or `th` is `null`, the check's own words stand alone. "Essence
Check" opens its Vocab tip, inside the dialog.

**Where things land:**

| Press | The record | Focus |
|---|---|---|
| Typing a number | `S.hit`, as today | Stays, caret at the end; the scroll doesn't move |
| The cue ("Shock Check", "Check at zero") | Unchanged | **Passed**, with the whole check in view. A button, so a phone's keyboard closes |
| Passed, Failed, a free pass | `S.hit.shock` or `.atZero`; the same one again clears it | Stays on the button; the scroll doesn't move |
| Enter in Damage, PROT roll shown and empty | Unchanged | The PROT roll |
| Enter in a number, a check waiting | Unchanged | As the cue |
| Enter in a number, nothing owed | Applied, one commit | As Apply |
| Enter in a number, the form not ready | Unchanged | Stays |
| Apply, Cancel, ×, Esc, Start over | As today | As today |

Enter anywhere else keeps its own meaning. A held Enter applies once and doesn't reopen the window (§15).

**Turn Reset:** the same check lines in its At zero, Dying and chrome rows. Nothing else there moves.

## 10. Worked examples, as named tests

Write these first and show them failing on `main`. In `engine.test.mjs` unless named.

1. `SM2: a Shock Check rolls BOD less the Pain already held`: BOD 10 at Pain 1 → 9 dice, `pain.dice` 1. The same character asked with
   the hit's result at Pain 3 still says 9.
2. `SM2: Pain takes no dice from a check at zero or while Dying`: WILL 4 at Pain 3 → 4 dice.
3. `SM2: Pain never takes the last die`: BOD 2 at Pain 3 → 1 die, `pain.dice` 1.
4. `SM2: each held spell takes a die, and can take the last one`: BOD 3, Pain 1, one held → 1; BOD 2, Pain 1, one held → 0.
5. `SM2: essenceRoll answers for anything`: `null` for no roll, an unknown stat, an array, a prototype name (`"constructor"`); `tn: null` for a
   string TN; a hostile character doesn't throw; the character is unchanged.
6. `rules.test.mjs` · `SM2: each check's numbers are the numbers in its words`: parse stat, TN and TH from `check` and `resetCheck`; equal to
   `roll` and `resetRoll`. Pin `0540`'s sentence that Pain doesn't apply at zero and while Dying.
7. `smoke-sheet-take-a-hit.test.mjs` (new), all through the dialog:
   - `SM2: the check comes before the Conditions and the armor's answer`
   - `SM2: the foot says what the hit leaves, and names the check it waits for`
   - `SM2: the foot's button goes to the check and lands on Passed`
   - `SM2: a check says how many dice, why, and how many Hits`: the exact sentence for Pain, for no Pain and for a held spell
   - `SM2: Enter goes to PROT, then the check, then applies once`: one audit entry
   - `SM2: Passed again clears it, and Apply goes off`
   - `SM2: Nine Lives is a third button and spends one life`
   - `SM2: Turn Reset's checks say what to roll, chrome's too`
   - `SM2: Essence Check opens its rule inside the dialog, and is in Vocab`

## 11. Tests beyond the examples

- **`phone-check`**, a new pass `takeHit` at 360×640, 375×740, 390×844 and 1280×900: raise a Shock Check with armor and a check at zero,
  press the cue, and measure that the check is whole between head and foot, the foot's buttons are one row, every button is at least
  44px on touch, nothing scrolls sideways, and typing "40" leaves `scrollTop` where it was. Then hold Enter
  on a hit with no check: one audit entry, and the window stays shut.
- **Mutations, each caught by a named test:** `pain` ignored; the floor dropped; the hold dropped; Pain read from after the hit; the cue
  shown when nothing waits; Enter skipping the check.
- `hostile.test.mjs`: a held spell named `<img onerror>` can't reach the line (a held spell's name is the book's; say so if that proves it).
- `voice.test.mjs` covers the new strings as it stands.

## 12. Steps

1. Submodule, `npm run test:fast`, then §10's tests, failing.
2. Data and `essenceRoll`; `test:fast`.
3. The check's words, in Take a hit and Turn Reset.
4. The body's order, the foot, the cue, the answer buttons, Enter.
5. Styles, then `takeHit` in `phone-check`; run that pass alone.
6. §13's tests, §11's mutations.
7. **The walk**, in `shadows-dev-preview`, at 375×740 and 1280×900, both themes: a plain hit by Enter; one with armor; Shock by the cue; At
   zero; Nine Lives; a held spell; an immune hit; Massive; close with × and come back; Turn Reset while Dying; from the encounter panel.
8. Before the push: what `CLAUDE.md` says, with `test:sheet`, and one full `phone-check`.

## 13. Stop and ask

- The check can't be whole on screen at 360×640 with the longest foot.
- The three foot buttons can't share a row at 375px without dropping under 44px tall or cutting a word.
- Anything needs a change to what a hit does, to a prompt's shape, or to `gm.js`.
- A test outside this list fails for any reason but a version number.

**Not stops.** The prototype broke exactly these 11 of `test:sheet`'s 2,146, and each encodes what this order replaces:

- `engine.test.mjs`: `AE2: a spell's TN and TH are read in one place`. Add `essenceRoll` and its one UI reader to the list, saying they are
  a damage check's numbers, not a spell's.
- `smoke-sheet-play-hits.test.mjs`: *Massive with no armor…* (the drop-down, and "Mark the check at zero"); *Q10 (PT26): every damage check
  shows the stat it rolls* (rewrite to the new line; keep its "no `roll`, words alone" half); and those that answer a check through `setHit`:
  *P10 11b*, the three *Q4* tests of the last block, the toast and the log, and *Q4 review: a hit on someone already DOWN…*. Teach `setHit` the answer buttons,
  and these need no other edit.
- `smoke-sheet-encounter-uses.test.mjs`: *EN4 14*, *EN4 18*, *EN4 19* read the drop-down's options in Take a hit. Turn Reset's halves stay.

## 14. Close-out

`close-the-session`, *Rule or shape*:

- Decisions N and N+1, their INDEX lines, and the marks on 66 and 112 in both files. The two code comments in §5.
- PT38 and PT39 closed in INDEX §2. W217 in `WISHLIST.md` (SM2Q2), and its next free number.
- `npm run bump`, `CHANGELOG.md` under *The Sheet*, `npm run changelog`:
  - *Improved: Take a hit fits a phone. The check comes right after what you type, and what the hit leaves sits beside Apply.*
  - *Improved: A Shock Check, a check at zero and the Turn Reset's checks tell you how many dice to roll and what counts.*
  - *Improved: Enter moves you through a hit: the PROT roll, the check, then Apply.*
  - *New: Essence Check is in Vocab.*
- STATE, the plan's SM2 row, the log, `log/shipped.md`.
- **PR title:** `SM2: Take a hit fits a phone and says what to roll (PT38, PT39; Decisions N, N+1)`. The body uses the template, with
  *Where the order didn't fit*. Under *Not checked*: a real phone's keyboard and a screen reader, unless someone has tried them.

**Review checklist**

- Redo §5 by grep: readers of `damageRules`, `data-hit=`, `hitPending`, `[data-hitafter]`, `essenceFloor`.
- Work three characters' dice out by hand from the book, one holding a spell and one in a shifted form.
- Raise a check at 360×640 with the keyboard alone, then by touch. Can you always tell why Apply is off?
- Type quickly in Damage: the caret, the scroll and Apply stay put.
- Hold Enter down. One hit lands.
- Compare what a hit writes with `main`, for the same presses.
- Both themes; from Main, Trackers, HP's popover and the encounter panel.

## 15. Handing it over

The two prompts in `WORK-ORDERS.md`, with this path. This order's traps:

- **`.hitcheck b` is the display font, and it makes "9d10" unreadable.** The dice and "You need 2" need the body font. No test sees this: look.
- **Two Pain numbers are on screen at once.** The check uses the Pain before the hit; the foot shows the Pain after. The words "the Pain you
  already had" carry the difference, so don't shorten them.
- **The cue put the foot's buttons on two rows at 375px** (168px tall, not 114), and the body jumped when it went. Smaller padding, not smaller height.
- **Dropping `data-hitafter` breaks nothing loudly:** a test that expects no such block passes for the wrong reason.
- **`bindHitModal` redraws the whole foot on every key today.** A live region that's replaced isn't read out. Keep the node.
- **A held Enter applies the hit, then reopens the window.** Confirmed in the prototype: focus goes back to Take a hit with the key still
  down, and its repeat presses the button. jsdom doesn't do this, so only a browser can test it.
- **`essenceRoll` must be given the live character,** never the copy `hitOutcome` makes.
