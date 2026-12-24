# Work order PT29: A grenade gets thrown

**Source:** the 2026-12-07 playtest ("grenades should be one use"), `PT29` in
[`../../audits/2026-12-07_playtest-feedback-audit.md`](../../audits/2026-12-07_playtest-feedback-audit.md). Ken, 2026-12-24: "lets draft PT29 -- and
cut a release with it at the end". One session, one PR, then a release (§16).
**Built on:** Decisions 100 (Add and Buy), 120 (rounds in the magazine), 121 (Use one), 247 (a written-in weapon's type), 248 (a grenade is a
melee weapon), 362 (one binder for a weapon's buttons).

**Status:** drafted 2026-12-24 by Claude (Opus). **Approved by Ken 2026-12-24** ("Approve, all defaults"), so GNQ1 and
GNQ2 are their defaults (§4). The build starts once this order is merged. **Built 2026-12-24** (Decision 387, app 0.119.0).
**Branch:** cut from `origin/main`. PR to `main`. Ships on. Runs beside nothing else.
**Cadence:** the three-session loop in [`../../WORK-ORDERS.md`](../../WORK-ORDERS.md): **PT29 build** (Sonnet), then a fresh **PT29 review** (Opus).

**When sections disagree,** Ken's answers in §4 win, then *Done when* in §1.

**Carried over from EN7's review:** the order's misses were a short window, and a filter that skipped words the player could see. So §11 asks for
the smallest screens, and §9 says where every press lands.

**Pre-flight:** 2026-12-24 at `ba3a4a51` (app 0.118.0, data 0.75, character schema 0.50), read against the code, then tried as a throwaway
prototype and removed.

1. **On `main`, three Thunderclaps are three rows,** each with an attack and nothing that spends it. `fireWeapon` refuses: "doesn't track
   rounds". Remove is the only way to lose one.
2. **The catalog has eight grenades,** all in the category `grenades`, and none takes a mod. No other weapon in it is thrown and gone. Dart cards
   and folded talismans are gear, and already have Use one.
3. **The prototype passed `test:sheet`** (2,121 of 2,122) once the schema literals moved. The one failure was the versions check in `docs.test`.
   `sample-table.test` failed two until the sample is rebuilt, because the sample carries the schema version.
4. **After the last throw, focus stayed on the grenade's row** on Main and Loadout, but went to the **Actions** heading in the encounter
   panel. §9 fixes that.
5. **"Throw one" wraps to two lines** on Main at 375px, so the button says **Throw**. No page scrolled sideways at 375 or 1280px.

## 1. Goal

A grenade is used up when you throw it, and you can see how many you have left.

**Done when:**

- A grenade's row says how many you carry (**×3**), with a **Throw** button, on Main, in the encounter panel and on Loadout.
- **Throw** takes one off, writes one line in the Activity Log, and undoes in one tap.
- At ×0 the row stays, **Throw** is off, and Loadout's **+1** or another Buy brings it back.
- Buying or adding a grenade you already carry adds to its count.
- A weapon you wrote in with the type Grenades does the same.
- An older character's grenades each read ×1, and nothing about them is lost.
- The printed sheet shows the count.

## 2. Tier, versions, numbers

Rule or shape: the saved file changes. App minor (0.119.0 if it's still free). Character schema 0.51, the next one. Game data 0.76, since a
grenade now reads a count. No table or pack schema: a table's copies go through `migrate()`. One decision, **N**, the next free number.

## 3. The decision, drafted

```
N. **A grenade is counted: Throw takes one off its row, and the row stays at zero.**
     *<date> · Ken + Claude · Touches: weapons[i].qty, weaponCategories.counted, weaponLine.count, throwWeapon, addLoadout, roundsHtml, bindWeaponControls, grenades, Throw, +1, Buy, Add, Main's Weapons, encounter panel Actions, Loadout's Weapons, the print sheet's weapons, character schema 0.51, PT29*
     - **Decided:** A weapon whose category is `counted` stores how many you carry as `qty` (absent is one). Throw takes one off, logged and
       undoable, wherever the row has buttons. Adding or buying one you carry raises the count. At zero the row stays with Throw off; +1 on
       Loadout, or a purchase, brings it back. The attack roll stays at the table, and damage is untouched.
     - **Why:** at the playtest a grenade never ran out, and Remove was the only way to spend one. A gun at 0 rounds keeps its row, so a
       grenade does too, and one you wrote in keeps what you typed.
     - **Rejected:** taking the row off at zero, as Use one does for gear (it would delete a written-in grenade, its notes and a Major on it);
       moving grenades to gear (they'd lose their attack line); a capacity with Reload (you buy grenades, not a magazine of them); merging an
       older sheet's rows (it moves the rows the Activity Log's undo points at).
     - **Replaces:** 100 in part (adding a counted weapon you carry adds to its row, not a new one). Extends 120 and 121.
     - **Revisit if:** the book sells thrown knives or stars in sets, or a table wants the Fast Action to draw the next grenade tracked.
     - **Built:** app, data, schema, PR, log entry.
```

## 4. Questions for Ken

Answered 2026-12-24: both **Default**.

| Id | Question | Default | The other way |
|---|---|---|---|
| **GNQ1** | What happens to the row when you throw your last one? | **It stays at ×0** with Throw off, like a gun at 0 rounds. You remove it on Loadout | It leaves the sheet, like a used-up Nanomed Kit. That would also delete a grenade you wrote in yourself |
| **GNQ2** | A character saved with three separate Thunderclap rows? | **They stay three rows of ×1.** Throw from any, or remove two and tap +1 twice. The next one you buy joins the first row | Combine them on opening. Undo for older entries in that character's Activity Log could then hit the wrong row |

## 5. The assumption sweep

Line numbers are as of the pre-flight commit. "Row" is an entry in `ch.weapons`.

| What | Today | After |
|---|---|---|
| `weaponCategories`, grenades (`shadows-data.js:4593`) | id, skill, name, note | gains `"counted": true`. Nothing in code names `grenades` |
| `weaponLine` (`engine.js:2534`), both returns | no count | `count`: a whole number, or null for a weapon that isn't counted. Null too when a written-in grenade has a typed capacity, so it keeps its rounds and never shows both |
| `addLoadout` (`:3105`) | pushes a row every time | a counted piece raises the first catalog row with its id, else pushes one with `qty: 1`. Buy still charges once |
| `addCustomLoadout`, `setCustomWeapon` | — | unchanged. An absent `qty` reads as 1, so picking the type Grenades shows ×1 |
| `fireWeapon`, `reloadWeapon` | refuse a grenade | unchanged |
| `_coerceNumbers`' weapons line (`:8959`) and `migrate()`'s loop (`:9168`) | `roundsSpent` made whole | `qty` too, when there is one. **Both places** |
| `setMajorRow`, `rowMajors` | a Major sits on a row | unchanged. It holds at ×0, and counts for every grenade in the row |
| `_seatGear` (`:12066`), GM mode's Find | every carried weapon's name | skips a row at ×0: they don't have one |
| `roundsHtml` (`sheet.js`): Main twice, the panel, Loadout three times | rounds, or the capacity's text | a count first. The one place the buttons are drawn |
| `panelAttacksHtml` (`:614`) | draws the foot only when there are `rounds` | when there's a count too |
| `pCarriedRows` (`:4558`), both returns | prints the capacity | prints `×3` for a counted row |
| `bindWeaponControls` (`:6304`) | Fire, Reload | Throw, +1. It already binds to Main, Loadout and the panel |
| `openCatalog`'s log line | "Added X", "Bought X (−400Ç)" | the count when it stacked (§9) |
| `inertSheet` (GM's read-only sheet) | disables buttons | unchanged: Throw is greyed there |
| `applySkillFilter`, `weaponDrop`, the GM Reference, the hit panels, F48 | — | unchanged. None reads a row's count |

## 6. Read first

`CLAUDE.md`, *Hard constraints* 6–8 and 10. SCHEMA §3's `weapons` note, §1's *Conventions*. In the ledger: 100, 120, 121, 249, 362. In code:
`weaponLine`, `useGear` (the model for `throwWeapon`), `addGearEntry`, `roundsHtml`, `bindWeaponControls`, `keepPlace` and `PLACES`.

## 7. Out of scope

- The damage type of a grenade (F48), its escalation, the attack roll, the blast.
- The Fast Action that pulls the next grenade off the belt.
- Launchers' ammunition, arrows, throwing knives.
- A GM's cast members and the NPC builder.
- Merging older rows; a button that moves grenades between rows.

## 8. The shapes

**Saved file:** `weapons[i].qty`, a whole number from 0, on a counted row. Absent reads as 1. It is only written by `addLoadout` and `throwWeapon`.

**`migrate()`, schema 0.51:** `qty: null` or absent stays absent. Anything else becomes a whole number, 0 or more; text, an object, a negative or
something not finite is 0. It's kept on any row, counted or not, and read only on a counted one. No row is added, moved or merged. An undo can
bring back a row with no `qty` after this runs, so **the reader, not the gate, supplies the 1.**

**Engine:**

- `weaponLine(ch, i).count`: as §5.
- `throwWeapon(ch, index, n)`: `n` defaults to 1; a negative one puts some back. Returns `{ ok:true, name, used, left }`, or `{ ok:false, why }`
  and writes nothing. It refuses a row that isn't there, an orphan, an uncounted weapon, 0 or a value that isn't a number, and more than you
  have. Export it, and add it to the totality test's list.
- `addLoadout` returns `stacked` and `left` for a counted piece, beside what it returns now.

## 9. The UI

The count goes where a gun's rounds go, drawn by `roundsHtml`: **×3**, then **Throw**. Loadout adds **+1**. At zero the count takes the empty
magazine's color and Throw is disabled. The accessible names are "Throw one FG-1 "Thunderclap"" and "One more FG-1 "Thunderclap"".

| Press | What happens | Log and toast | Focus |
|---|---|---|---|
| **Throw**, more than one left | one off | Threw FG-1 "Thunderclap" (2 left) | stays on that Throw |
| **Throw**, the last one | ×0, Throw off | Threw FG-1 "Thunderclap" (0 left) | that grenade's own row, on Main, on Loadout **and in the panel** |
| **+1** (Loadout) | one more, free | FG-1 "Thunderclap" +1 (3) | stays on +1 |
| **Undo** | the count returns | as today | as today |
| **Add** in the catalog | a new row, or one more | Added FG-1 "Thunderclap", then "(3 carried)" when it stacked | as today |
| **Buy** | the same, and it's paid for | Bought FG-1 "Thunderclap" (3 carried, −400Ç) | as today |
| **✕** at any count | the row goes | as today | as today |

For the panel, focus needs a place on the attack's row; `PLACES` has none today. Adding one must not move focus for Fire and Reload.

A row being written in shows the count in its **rounds** column once its type is Grenades.

## 10. Worked examples, as named tests

Written first, failing on `main`. The first five go in `engine.test.mjs`, the sixth in `hostile.test.mjs`, the rest in
`smoke-sheet-play-loadout.test.mjs`.

1. `PT29 1: three Thunderclaps are one row of three`: Add, Buy, Buy with 1,000Ç gives one row, `qty` 3, 200Ç left.
2. `PT29 2: throwing takes one, stops at zero, and the row stays`: 3 → 0, the fourth refused with nothing written, `-1` gives 1.
3. `PT29 3: only a counted category counts`: every catalog weapon and every category typed on a written-in row, read from the data's `counted`,
   never a list of ids. A gun refuses Throw.
4. `PT29 4: a written-in grenade counts, and one with a typed capacity keeps its rounds`.
5. `PT29 5: a 0.50 file's grenades read one each, in the same rows`: three rows in, the same three out, with their notes and Majors, and a second
   `migrate()` changes nothing.
6. `PT29 6: a hostile count comes out a whole number`: `"-3"`, `{}`, `1e999`, `"x"`, `2.7`, `null`.
7. `PT29 7: Throw on Main, in the encounter panel and on Loadout takes one, logs one line and undoes in one tap`.
8. `PT29 8: the last throw leaves the row at ×0 with focus on it`, in all three places.
9. `PT29 9: Buy on one you carry says how many, and one Undo takes back the grenade and the Çredits`.
10. `PT29 10: the printed sheet shows the count`.

## 11. Tests beyond the examples

- Totality: `throwWeapon` on every hostile character and index. An undo of an entry written before 0.51 leaves a grenade that reads ×1.
- GM mode's Find doesn't list a seat's grenade at ×0. A GM's read-only sheet has Throw disabled.
- **Mutation-test:** stacking, the absent-is-one default, the refusal at zero, the typed-capacity rule, `qty` in each of `migrate()`'s two places.
- **`phone-check`** at 375px: Main, Loadout and the encounter panel with a grenade, a long written-in name and ×12. Throw stays on one line,
  nothing spills, and it's as tall as Fire on touch. Give its character a grenade if none has one, and say which frames moved.
- **Expected breaks:** the `"0.50"` literals in `engine.test` and `hostile.test`; the versions check in `docs.test`; `sample-table.test` until
  `samples/` is rebuilt with its tool, where only the version stamps may change. Nothing else broke in the prototype.

## 12. Steps

1. §10's tests, failing.
2. The data key, the engine, both halves of the gate, the schema bump, the sample.
3. `roundsHtml`, the binder, the panel's foot and its focus.
4. The catalog's log lines, print, Find.
5. `phone-check`, then a look in the dev preview at 1440, 768 and 375px, in both themes.
6. Docs (§14).

After each step and before the push, run what `CLAUDE.md` asks. The area run is `test:sheet`, plus the GM file that covers Find.

## 13. Stop and ask

- An existing test breaks that §11 doesn't name.
- Anything needs a row moved, merged or removed in `migrate()`.
- An archetype, weapon or category id has to be named in code.
- The count can't share the rounds column without a sideways scroll at 375px.

**Not a stop:** §11's expected breaks; the version literals; a `frame-fixture.json` that moves only for a character given a grenade.

## 14. Copy, docs, the PR and the review

**New words,** for the voice pass: **Throw**, "Threw {name} ({n} left)", "{name} +1 ({n})", "({n} carried)", and the refusal "You have none left."

- Decision N with 100's mark, and INDEX §3; `PT29` closed in INDEX §2; SCHEMA §2's `counted` and §3's `qty`; STATE's versions line and playtest
  row; a log entry; `shipped.md`. Move this file to `archive/` and fix its links.
- `CHANGELOG.md`, under *The Sheet*, *New:* **Throw a grenade and it's gone.** Each one shows how many you carry, and buying another adds to the
  count.
- PR title: `PT29: a grenade gets thrown (Decision N)`. Its body says what every order's PR says, with **Where the order didn't fit**.

**Review checklist**

- [ ] §9's table, press by press, on Main, Loadout and in the panel, by mouse, keyboard and touch.
- [ ] A character file saved by the live 0.114.0 app with several grenades, one with notes and one with a Major: open it, throw, undo, export, reopen.
- [ ] Undo an Activity Log entry from before the update, then throw.
- [ ] Every reader of `ch.weapons` and `weaponLine`, by grep, against §5.
- [ ] Fire and Reload behave and keep focus exactly as on `main`.
- [ ] Change a written-in grenade's type to Handguns and back: the count returns.
- [ ] Two rows of one grenade on an older sheet: each throws its own.
- [ ] The print sheet, filled and blank.

## 15. Handing it over

The prompts are in [`../../WORK-ORDERS.md`](../../WORK-ORDERS.md), with this file's path. This order's own traps:

- **Absent is one, zero is zero.** `qty || 1` turns an empty row back into a grenade.
- **`1e999` in a file is Infinity,** and Infinity saves as `null`, which then reads as one. Catch it at the gate.
- **The gate has two halves.** `qty` in only one of them passes most tests.
- **A disabled button loses focus.** `keepPlace` then looks for a place around it, and the panel's attack rows aren't one.
- **`roundsHtml` has six callers.** Only Loadout's three get +1.

## 16. The release, after the merge

Ken asked for a release at the end, so the conductor cuts it once he has merged this PR. The builder doesn't.

1. Follow the `cut-a-release` skill: `release:prep` on a branch, its PR, then the release workflow from `main` with this order's version.
2. It ships everything since 0.114.0: the wizard's motion and picks, the encounter panel in reach (EN6) and as wide as you want (EN7), and
   grenades. Read the whole section as a player would before dating it, and bring Ken anything that reads wrong.
3. Ken merges the release PR. Then the conductor runs the workflow and checks the live site's footer.
