**The 50,000-foot view.** A character can no longer lock with Ç0: a blank starting Çredits roll is a to-do that holds Lock & Export, and a roll the power level's dice can't make (13 on 3d4) is a wrong-entry error, as the Stat Point roll already was. Folded in by Ken: **Set all to 4** stops a stat at its trait's cap (a Dwarf's MOB at 3) and the button greys out; the phone-check frame fixture is re-recorded and its stale pack-toast check fixed. Closes PT5 (Q3 of the playtest-usability plan). Decision 334; Decision 162 carries its supersession mark.

**Tier:** Rule or shape
**Versions:** app 0.87.0 → 0.87.1; no game-data, character, table or pack schema move.

## What changed

- **Review:** the Çredits line is an error with `todo:true` (nav "N left to do"); an out-of-range roll is an error without it ("A 3d4 roll is 3 to 12. Enter what you rolled.", nav "N to fix first"). A power level with no `startingCredits` asks for nothing. Nothing is drawn new; `renderReview`'s `blocked` and `refreshNav`'s `lock.disabled` both count errors.
- **Stats:** `raiseStatsToFloor` calls `raiseBases(…, capped = true)`; a stat a trait caps under the floor goes to the cap and is neither raised past it nor `short`. New export `Engine.belowFloor(ch)` is what the button's `disabled` reads (`wizard.js`), so UI and engine can't drift. After a press with a capped stat the note and announcement read "Every stat is at 4, Mobility at its cap of 3 (Dwarf)." (QQ22's draft, full stat name as the neighbouring note does). The return shape of `raiseStatsToFloor` is unchanged. Label stays "Set all to 4" (QQ23).
- **Tooling:** `tools/frame-fixture.json` re-recorded; `phone-check.mjs`'s pack-toast regex also takes "imported" (QQ25).
- Docs: Decision 334 and its INDEX line, 162's marks, PT5 closed, plan row, STATE, shipped row, log, CHANGELOG.

## Evidence

- `npm run verify` on the pre-fixture commit: **2340 tests, 0 fail, 0 todo** (`verify2` run after a reboot killed the first). The fixture commit changes only `tools/`, which no test reads.
- New tests, and how each fails on `main` (`engine.js` from `9f051f4` swapped in, `node --test tests/engine.test.mjs --test-name-pattern="Q3|Q2 review"`: 5 fail): "Q3: a blank Çredits roll is a to-do…", "…a Çredits roll its dice can't make is wrong", "…a power level with no Çredits roll asks for none" (on `main` `validate("review")` **throws** there, `pl.startingCredits.roll` unguarded: a latent totality bug the order's §5 predicted), "Q3: Set all to 4 stops a stat at its trait's cap", and the rewritten "Q2 review (Q3 rule): …" (its first half now asserts MOB 3). Smoke: "Q3: Lock & Export waits for the Çredits roll" (smoke-wizard-expert), "Q3: Set all to 4 with a Dwarf greys out…" (smoke-wizard-steps), and "Q3: a character locked with a blank roll still opens" (passes on `main` by design; guards "untouched").
- Mutants, each killed: `T`→`W` for the blank roll: "Q3: a blank Çredits roll…"; range check dropped (`else if (false)`): "Q3: a Çredits roll its dice can't make…"; `raiseBases(…, false)`: "Q3: Set all to 4 stops a stat…" and the rewritten Q2 test; button `disabled` back to `base<floor` (`wizard.js`): `smoke-wizard-steps` "Q3: Set all to 4 with a Dwarf greys out…".
- Preview (`shadows-dev-preview`, real clicks): Dwarf at Stats, Set all to 4 → MOB 3, others 4, button disabled, note shown, no over-cap error, focus on the pool line; Review with the roll blank → "Enter your starting Çredits roll (3d4 × 100)." and "5 left to do"; typing 13 → "A 3d4 roll is 3 to 12…", "5 to fix first", Lock disabled, focus stayed in the field.
- Fixture. Before recording, `npm run phone-check` reported "24 differ" (all wizard frames). Per-frame diff of the old against the new fixture (scratch script, outside the repo):

```
wizard: stats @390                       deep
wizard: archetype @390                   main(height) children deep
wizard: skills @390                      children deep
wizard: review @390                      main(height) children deep
wizard: archetype, Expert @390           main(height) children deep
wizard: skills, Expert @390              children deep
wizard: stats @768                       deep
wizard: archetype @768                   main(height) children deep
wizard: skills @768                      main(height) children deep
wizard: review @768                      main(height) children deep
wizard: archetype, Expert @768           main(height) children deep
wizard: skills, Expert @768              children deep
wizard: stats @1300                      deep
wizard: archetype @1300                  rail(height) main(height) children deep
wizard: skills @1300                     rail(height) main(height) children deep
wizard: review @1300                     rail(height) main(height) children deep
wizard: archetype, Expert @1300          rail(height) main(height) children deep
wizard: skills, Expert @1300             children deep
wizard: stats @1980                      deep
wizard: archetype @1980                  rail(height) main(height) children deep
wizard: skills @1980                     rail(height) main(height) children deep
wizard: review @1980                     rail(height) main(height) children deep
wizard: archetype, Expert @1980          rail(height) main(height) children deep
wizard: skills, Expert @1980             children deep
24 frames differ of 94
```
  Header and vitals boxes never moved; `main` and the rail differ in **height only**; no sheet tab or Home frame differs. After recording, two further `npm run phone-check` runs: the frame row reads "no difference" both times, and both end **"Every width fits."**

## Where the order didn't fit

- **§10 example 6 / §14, "Lock enabled only at 7":** `smokekit`'s `named()` has five other errors on Review, so the test builds its own character in the test file (a Street Professional with Focused Skills, stats/skills/CP spent), which leaves the Çredits roll as the one Review error (the reviewer's route; `smokekit.mjs` untouched). Engine example 1 and smoke example 6 both use it: 7 enables Lock with no nav line, 13 gives "1 to fix first", blank and cleared give "1 left to do".
- **Rewriting Q2's test:** done in place, renamed "Q2 review (Q3 rule): …", second half unchanged.
- `smoke-sheet-archetypes-kinds` "Decision 162…" gets `rolls.credits = 7`, as §13 said. No other test broke.

## For Ken

Voice pass answered by Ken (PR comment 7430372206): keep "Every stat is at 4, Mobility at its cap of 3 (Dwarf)."; CHANGELOG's second line reads "a Dwarf's Mobility at 3". Was: "Every stat is at 4, Mobility at its cap of 3 (Dwarf)." (the order's draft said "MOB"; I used the stat's name, as the neighbouring "Not enough Stat Points to bring …" note does). The two CHANGELOG lines are the order's drafts.

## Not done

Nothing. (Smoke timing flake `smoke-readout` I4 did not fail in my verify.)

## Close-out

- [x] `npm run verify` passes
- [x] CHANGELOG line, `npm run changelog`, `npm run bump`
- [x] PT5 closed in INDEX §2
- [x] Decision 334, INDEX line, 162's marks, STATE
- [x] shipped row, log

🤖 Generated with [Claude Code](https://claude.com/claude-code)



**Review round 1 (should-fix, answered):** mutants on the new lock test in `smoke-wizard-expert`: `blocked` ignoring to-do errors → killed by "Q3: Lock & Export waits for the Çredits roll". `refreshNav`'s `lock.disabled=errors>=0` **survives**: `refreshNav()` has no caller on Review (`grep -n "refreshNav()" src/ui/*.js`: lines 1116, 1130, 1295, 1324, each bound to option, selection, identity or write-in text controls, none of which `renderReview` draws: `sed -n "/^function renderReview/,/^function /p" src/ui/wizard.js | grep -c "data-id=|data-sel=|data-opttext"` gives 0), so typing the roll redraws through `renderReview`'s `blocked`, not that line.
