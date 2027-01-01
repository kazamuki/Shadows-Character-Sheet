# Work order DUR: Integrity becomes Durability

**Plan:** [print-sheet-scotts-look](../print-sheet-scotts-look.md), between PS1's two parts. It answers PQ17.

**Status:** **approved by Ken, 2027-01-01,** with his answers to its three questions (§4). Drafted by Claude (Opus).

**Branch:** the builder's own, cut from `main` **after PS1's part A has merged**. Both change `sheet.js`, `engine.js` and the same tests, and Part A adds the word in new places.
**Runs beside:** nothing that touches armor.
**Tier:** Rule or shape: one numbered decision. **Players see it.** It is a change of words only.

**Pre-flight:** against `7b735d2c`, app 0.128.1. The rename was made in a scratch copy and the full suite was run on it. Findings:
- **Small in the code, wide in the words.** 62 lines in four files. The rest of the hits are key names (`integrityLoss`, `integrityMax`), which stay.
- **Two things must not change.** *Cerebryx-5 "Blue"* gives "+3 **INT** Skill Checks", which is Intelligence. *Structural Integrity Reinforcement* is a part's name, and the book's.
- **The GM's screens say INT, not Integrity:** "INT 9/10" on a fight row, "INT −1" in a hit's preview. Searching for "Integrity" alone misses them.
- **A stat block's armor line can say either.** The GM's pack prints "(PROT 1d4, RES +2, INT 10)". `encounterArmor` finds the piece by its name and never reads that number, so old packs keep working.
- **Two tests compare the app's words with the book's** and fail until the book changes: every spell, and the Reference's book panels. §6 has both words count as one.
- **One classifier reads the word:** `tests/ae6-potency-fit.mjs` knows a shield spell by "Cover; Integrity".
- **"DUR" collides with nothing.** The app never shortens "duration", and "Durable" is only a kind of Talisman.

---

## 1. Goal and Done when

INT means Intelligence, and only that (Scott). What armor loses as it takes hits is **Durability, DUR**, everywhere in the app.

- No player or GM sees "Integrity" or "INT" for armor, on screen, on paper, in Help or in What's new's latest entry.
- Every saved character, table and pack opens exactly as before, and no number moves.
- The app doesn't mention the old word anywhere new (PQ26).

## 2. Tier, versions, numbers

- **App:** a patch. **Game data, schemas, ruleset: no bump.** No value or choice moves (68), and no saved shape changes.
- **Decisions:** one, **N**. **Flags:** none.

## 3. The decision, drafted

```
N. **What armor loses as it takes hits is Durability (DUR), not Integrity (INT).**
     *<date> · Scott + Ken + Claude · Touches: Integrity, INT, Durability, DUR, armorRules, integrityNote, gameTerms, Every word, armor cards, Take a hit, wear roll, repair, the Gear catalog, fight rows, hit preview, spells, Defense, Loadout print, Decision 99, Decision 191*
     - **Decided:** every place a player or GM reads says Durability, or DUR where it's short. Ids and keys keep their names (`integrity`, `integrityLoss`, `soakedIntegrityLoss`). The app doesn't explain the old word.
     - **Why:** INT is Intelligence, and the same three letters meant both on one page (Scott; Ken, 2026-12-31).
     - **Rejected:** renaming it only on the printed sheet (a word you couldn't look up); renaming the keys too (constraint 6, and a migration that gains nobody anything); a line in the definition naming the old word (Ken: the book is switching too, so it would only need cleaning up later).
     - **Replaces:** nothing. It renames a word older decisions use; their text stays as written.
     - **Revisit if:** the book settles on another word.
     - **Built:** app …; PR #…, log entry <date>.
```

## 4. Questions for Ken

| # | Question | Ken's answer, 2027-01-01 |
|---|---|---|
| **PQ25** | Do vehicles, powered armor, mechs, doors and barriers change too? The book gives them all Integrity, and vehicles have an *Integrity Check*. | **Yes.** One word for all of them, so the check becomes a **Durability Check**. Otherwise INT still means two things in the Gear chapter. In the app this only reaches the barrier spells, since it has no vehicles yet. |
| **PQ26** | Should the app name the old word while the book still uses it? | **No.** Every use of INT for Integrity is switching to DUR, so a mention would only be something to clean up later |
| **PQ27** | Does the app wait for the book? | **No.** The app goes first, and the book's edits go on the catch-up list (§7). PS1's new front page needs the word, and the tests accept either one until you've made the change |

## 5. The sweep

| What | Today (where, at `7b735d2c`) | After |
|---|---|---|
| The term | `gameTerms` `integrity`, title "Integrity" (`shadows-data.js:1399`) | Title "Durability (DUR)"; the id stays. Help's tab words read it by id |
| Armor rules | `armorRules`: `integrityNote`, `compromisedNote`, `repairNote`, `soakedNote`, `scrapNote`, `repairKitNote` (`:4844–4882`) | The word, and "INT" as "DUR". Keys stay. |
| Armor upgrades and features | Self-Healing (`:4905`), Tri-Weave (`:4921`), Self-mending (`:4926`) | The word. Tri-Weave: "+10 DUR to the armor's durability pool" |
| Field Repair Kit | "Restores 1d6 armor INT" (`:5039`) | "Restores 1d6 armor DUR" |
| Massive | `damageTypes` and `massive` text (`:5225`, `:5258`) | The word |
| Tab help | Trackers' "your armor's Integrity" (`:5798`) | The word |
| The Reference's Armor panel | Three items (`:6620–6622`) | The word, in the terms too |
| Spells | Mend, Earthen Shield, Decay Burst, Frost Wall, Ironhide, Unmake: effects and Overflow (`:7086–7159`) | The word. **`sp` is keyed by field, not by words, so the amounts still fill in** |
| The engine's own sentences | "doesn't track Integrity", "already at full Integrity", "Integrity it regains", the Reference's Armor column (`engine.js:3558–3593`, `:13177`) | The word |
| The sheet | Take a hit, the wear roll, repair, armor cards, catalog column and sort, write-in field, encounter panel, log lines (`sheet.js`, 23 places) | The word. The catalog's `-integrity` sort key stays |
| Print | Defense's **Int** column (`sheet.js:4862`), Loadout's **Integrity** (`:5025`), and whatever PS1's part A added, the pencil list among it | **Dur** and **Durability** |
| GM mode | Armor lines, hit preview, seat lines (`gm.js:4286–4358`) | **DUR** |
| Comments and docs | `engine.js`, `sheet.js`, `gm.js`; `SCHEMA.md` §2 and §3; `DESIGN.md:327` | The word, where it describes what's true now. The ledger, the log, rulings and archived plans stay as written |
| **Not changed** | A character's old log lines, already saved; the changelog's old entries; a pack's own text; every key and id | As they are |

**Line numbers will have moved** once part A merges. Search again for `[Ii]ntegrity` and for `\bINT\b` near armor, and give every hit a row in the PR: changed, or left and why.

## 6. Tests

**New:**
1. **`DUR 1: nothing a player reads calls armor's pool Integrity or INT`**, in `voice.test.mjs`: every string in the data, by key, and the rendered sheet, print, catalog, Help and a GM fight with armor on both sides. One thing is let through by name: *Structural Integrity Reinforcement*. A GM pack's own text isn't read.
2. **`DUR 2: INT is still Intelligence`**: Cerebryx-5's note reads "+3 INT Skill Checks, then −3", and the Stat's id, name and glyph are untouched.
3. **`DUR 3: an old stat block still wears its armor`**: a line with "INT 10" and one with "DUR 10" give the same piece and the same numbers.

**The book's tests.** In `rules.test.mjs`, `R14` and `the Reference's book panels are quoted verbatim` read **Integrity in the book's text as Durability** before comparing. So they pass now and after the book changes. Say so in a comment, with the line to delete then. Nothing else in the comparison loosens.

**Expected breaks. Not a stop: move the word, don't loosen the test.** The trial run's own list, all 17 of its failures (3,485 passed):
- `engine.test.mjs`: `AE4: nothing a character without a casting modifier shows has moved` (two gear rows of its fixture), `AE6: the shipped table puts the Known spells…` (the classifier), both `322` tests (one fixture, one column name).
- `rules.test.mjs`: the two above.
- `smoke-sheet-*`: `EN5 screen: wear is greyed…`, `SM5 9`, `K2: the tabs' words…`, `Loadout: Buy a vest…`, `After the fight…`.
- `smoke-table-*`: both `Decision 191`, the three `257` tests on armor, `W157: a sound piece's seat line…`.
- Whatever PS1's part A pinned.

For the two fixtures, change only the word and show the diff in the PR. Don't regenerate them: a number that moved would be hidden.

**Mutation-test:** put one "Integrity" back in the data, one in `sheet.js` and one "INT" in `gm.js` (1); rename Cerebryx's INT (2); make `encounterArmor` need "DUR" in the line (3).

**Prove nothing else moved:** `node tools/outputs.mjs before.json`, then `--against before.json` after, as Decision 68 asks. It reads rendered text, so the diff won't be empty: every line in it has to be this word and nothing else. Put the count in the PR.

## 7. The book

Add to `docs/plans/crb-catch-up.md`, as `☐ ⚖` lines naming this decision:
- **0460 Gear:** the INTEGRITY (INT) entry, Repairing Armor, Compromised, Quality, three armor tables' INT column, head and hand armor, Self-Healing, Tri-Weave, the Field Repair Kit (twice). **Leave Cerebryx-5's INT.** Also (PQ25) the vehicle, powered armor and mech sections and their tables, and the Integrity Check.
- **0530 Combat Encounters:** Massive damage, *Wear and Integrity*, and the Quick Reference.
- **Book of Known Spells:** the six spells of §5.
- **0300, 0520, 0550, 2000, 2520 and 0000:** one or two mentions each. "Structural integrity" in the fiction stays, and so do the Threat Codex's *Structural Integrity* trait and the cyberware part.
- **Stat blocks and the GM's pack:** "INT 10" in armor lines, in the next pack build.

## 8. Steps

1. `git submodule update --init private`; `npm run test:fast`. Save `tools/outputs.mjs`' output.
2. Search again (§5), and list every hit.
3. The three new tests, failing.
4. Data, then engine, sheet and GM mode. Read each sentence after: "a Durability", "Durability lost". **Commit.**
5. The book's tests, the fixtures and the expected breaks. **Commit.**
6. Mutation tests, `outputs.mjs`, the pre-push tests, `test:sheet`, `test:table`, and `phone-check`: "Durability" is a letter longer, in narrow columns.
7. Close-out.

## 9. Stop and ask

- A number moves, or a saved file would change.
- A place reads the word to decide something, beyond the test classifier above.
- A test fails that isn't on §6's list and isn't just the word.
- "Durability" doesn't fit somewhere at phone width and "DUR" wouldn't be understood there.

## 10. Close-out

The `close-the-session` skill, *Rule or shape*: decision N and its INDEX line, STATE's print row, PQ17's line in the plan, a log entry, and a `shipped.md` row. Changelog, **The Sheet**, **Improved**: "**Armor has Durability now, not Integrity.** INT means Intelligence and nothing else. Your armor and its numbers haven't changed."

**PR title:** `DUR: Integrity becomes Durability (Decision N)`.

**Review checklist:**
- [ ] Search the built file, not only `src/`, for "Integrity" and for INT beside armor.
- [ ] Take a hit, roll wear, repair, scrap and buy armor on the sheet, and read every sentence.
- [ ] The same from a GM's fight: a stat block, a seat with armor, a Massive hit.
- [ ] Cast Ironhide and Frost Wall: are the amounts filled in as on `main`?
- [ ] Open a character, a table and a pack saved on `main`. Nothing differs but the word.
- [ ] Print, blank and filled. Read the pencil list for a character with damaged armor.
- [ ] Is anything let through by the tests that a player would see?

## 11. Handing it over

The two prompts in `docs/WORK-ORDERS.md`, with this order's path. Its traps:
- **Don't replace every INT.** Most of them are Intelligence.
- **Don't rename a key, an id or a CSS class.** Saved files hold `integrityLoss`.
- **A character's log keeps its old words.** They're saved text, not ours to rewrite.
- **`src/data/shadows-changelog.js` is generated.** Old entries keep "Integrity".
