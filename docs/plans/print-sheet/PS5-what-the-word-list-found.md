# Work order PS5: what the word list found in the app

**Plan:** [print-sheet-scotts-look](../print-sheet-scotts-look.md), session PS5. Its §7 ("PS5, in full") and §9 (PQ32, PQ33). The words: [`short-lines-draft.json`](short-lines-draft.json).

**Status:** **approved by Ken, 2027-01-01,** with the Cascade text in §9. Drafted 2027-01-01 by Claude (Opus). Its four questions are answered: Ken took every default (§4).
**It goes before PS2,** whose archetype pages print what this puts in the app.

**One PR, built as four commits.** The whole change is small, and PS2 waits for all of it. Two parts would mean two reviews and two game-data bumps, and nothing would start sooner. Each commit stands alone, so the reviewer can take them one at a time.

**Branch:** the builder's own, cut from `main`.
**Runs beside:** anything that stays out of the cast panel, the Aberration picker, the Body Shop and the Arcanist's data. Not PS2's build.
**Tier:** Rule or shape. **Players see it.** It adds to [Unreleased]. Ken holds the release until the whole print plan is done.

**Pre-flight:** against `d58f92bf`, app 0.131.0, game data 0.77, character schema 0.51. The engine and data halves were prototyped in the real files and the full suite run on them: 51 tests broke, sorted in §13. **The screens in §9 were not prototyped.** Findings:
- **The chrome gate is already built** (Decision 347). Of the Body Shop's 93 parts, an Arcanist may have the 58 with Energy 0. The 35 with Energy above 0 are refused, and so is an NCI, each with the reason. All 58 were installed on one Arcanist (Frames first): none was refused, and none read as needing an NCI. A file holding an NCI plays as if it weren't there. So only the *list* is missing (§9).
- **No catalog part is marked single-use.** That rule is reached only by a part the player writes in.
- **Some of the 58 are electronics,** not mechanical: HUD / Marquee, STEM Port, U-Commlink, Ad Hoc Override, Data Spike. Energy decides today, as Ken's ruling puts it. 0470 is looser: "almost all passive cyberware runs off the body", but without an NCI hardware is "mechanical or good for a single use" (PQ38).
- **The app has no Arcanist vulnerabilities at all,** and two of 0411's three traits. None of the five answers a flag Deighton owes, so nothing opens or closes. Spending past zero TOL does cause a Cascade (0411, Cosmic Intervention); F58 asks only how bad it is.
- **Vulnerabilities print and show by themselves** once they're in the data. No renderer changes.
- **Permanent Aberrations don't print anywhere today,** though the plan's §4 says they do. The Arcanist's page with a place for them is PS2's. PS5 gives PS2 the pick to print, and the pencil list names a temporary one's.
- **Nothing reads the old 1d3.** It's only words in Elemental Blood's description. No code halves damage by element, `damageTypes` has Elemental and no Fire or Water, and a spell's damage is Elemental whatever its Glyph. So there's no saved "Cold" but what a player typed in a note, and notes aren't touched.
- **`migrate()` keeps any extra key on an Aberration today,** an object included. The new key needs its own gate.
- **The 10s field is left with no job.** Its only other use is a note about more dice than the pool. A better check needs no 10s: every 10 is a Hit, and each die in the pool ends in at most one Dud, so Duds can never pass the pool (§8).
- **The app quotes the book word for word in four places that say EMP,** and tests compare them with the mirror. Renaming those breaks four tests until the book changes (PQ37).
- **Highest on `main`:** Decision 420, flag F64.

**Carried over,** from PS3's reviews.

*Misses in PS3's order:*
- A written-in gun whose rounds the app counts needed the rounds-left blank. Ken added it after review. **Here:** the order names the written-in case for each item (a written-in part in the Body Shop, a hand-typed cast, a player's own spell).
- Blank Gear rows sat mid-list in landscape. The prototype had the gap too. Left as it is.

*Misses in PS3's build:*
- Dropping chrome weapons, or a gear item's note, from Loadout failed no test. `PS3 14b` was added. **Here:** §11 asks for each mutation by name.
- Row flags nothing read, and two stale comments. **Here:** `tensWhen`, `perTen` and the comments that explain them go too (§5).
- Long notes ran on sooner than the PR said. **Here:** no print layout moves.

---

## 1. Goal and Done when

What the app holds about an Arcanist, two Aberrations and a cast matches what Ken settled, so PS2 can print it.

**Done when:**
- An Arcanist's Character tab and printed archetype page show Resonance and four vulnerabilities.
- An Arcanist who opens the Body Shop sees the 58 parts they can use, and can still look at the rest.
- Recording Bioluminescence or Elemental Blood asks for its trigger or element, and the sheet names it from then on. One picked before this, or left for later, says "not picked yet" and can be set.
- A Forge Fang's vulnerability is called EM Pulse.
- A cast's x is its net Hits past TH and nothing else.

## 2. Tier, versions, numbers

- **App:** one minor.
- **Game data:** one bump. A cast's x changes, and so does Elemental Blood.
- **Character schema:** one bump, with its `migrate()` step: an Aberration may hold `pick`.
- **Table schema, pack schema:** no bump. A table's seats carry characters, which pass the same gate.
- **Decisions:** three, **N** (the 10s), **N+1** (the picks), **N+2** (the Body Shop's list). The Arcanist's words and EM Pulse are content: log lines.
- **Flags:** none opens or closes.

## 3. Decisions, drafted in full

```
N. **A 10 on a Spellcraft roll is a Hit and another roll, and adds no +1x of its own: x is the net Hits past TH.**
     *<date> · Ken + Claude · Touches: Engine.spellcraft, spellcraftRules.overflowX, perTen, tensWhen, outcomes.overflow, tens, 10s, x, Manifest, the cast panel, castLabel, castTiers, castWorkedX, talismanYield, AE7, PQ32, PQ36*
     - **Decided:** Overflow's x is `overflowX.perHit` for each net Hit past TH. A Manifest never has an x. `perTen` and `tensWhen` leave the data and the engine. The cast panel asks for Hits and Duds only; more Duds than the pool has dice is a note, never a block.
     - **Why:** Ken's ruling (PQ32): a 10 already earns a Hit and a second die. With no x of its own, counting 10s does nothing.
     - **Rejected:** `perTen: 0` (a setting for a rule the game doesn't have); explosions only past TH (AE7's plan, which this goes further than); keeping the 10s box for the old dice note (a number to type on every cast, for a note).
     - **Replaces:** Decision 340 in part (x, and the 10s it asked for) and Decision 398 in part (a Manifest with 10s reached a tier).
     - **Revisit if:** Deighton's review of the magic revision brings explosions back.
     - **Built:** app …, game data …; PR #…, log entry <date>.
N+1. **An Aberration that asks for a roll keeps its answer: `pick`, chosen from the options in the data.**
     *<date> · Ken + Claude · Touches: trackers.aberrations, aberrations[].pick, recordAberration, setAberrationPick, aberrationState, migrate, versionCheck, pencilList, Bioluminescence, Elemental Blood, Elements, the Aberration picker, Trackers, Character tab, PQ33, PQ35*
     - **Decided:** Bioluminescence's trigger and Elemental Blood's element are options in the data, each with its die's numbers. The player rolls or takes the GM's word and presses one, when the Aberration is recorded or later. The stored entry gains `pick`, an option's id, whether it's temporary or permanent. Elemental Blood's are the Elements domain's five on a d10, two numbers each; Water covers cold.
     - **Why:** the sheet and paper should name it, and it lasts as long as the Aberration. The app never rolls (11).
     - **Rejected:** reading it from the note (free text); an id for each version (one Aberration would be five, and could stack); making the player pick before it's recorded (a Cascade lands mid-fight); halving the damage for them (a hit doesn't say its element).
     - **Replaces:** Decision 110 in part: the entry is `{ id, permanence, note?, pick? }`.
     - **Revisit if:** a hit or a spell carries its element, or a third Aberration asks for a roll that isn't one from a list.
     - **Built:** app …, game data …, schema …; PR #…, log entry <date>.
N+2. **For a body that takes only unpowered chrome, the Body Shop opens on the parts it can use.**
     *<date> · Ken + Claude · Touches: openCatalog, catalogMatches, catalogPickerHtml, catalogFits, catalogLine locked, chromeAllowed, unpowered, chromeNote, Arcanist, Energy, Decision 347, Decision 357, PQ38*
     - **Decided:** A part the body can never run is `locked`. Where `chromeAllowed` is `unpowered`, a box, "Only what I can use", is ticked when the shop opens, under the reason. Unticked, every part shows, the locked ones refused as before. Energy above 0 is what locks a part.
     - **Why:** 35 refused rows among 93 isn't a list of what you can have.
     - **Rejected:** removing the locked parts (a player would wonder where they went); a list typed in the data (it would drift from the catalog); hiding a part that only needs a Frame first (you can use it).
     - **Replaces:** nothing. Extends 347 and 357.
     - **Revisit if:** the book says which Energy 0 parts need an NCI.
     - **Built:** app …; PR #…, log entry <date>.
```

## 4. Questions for Ken

**Ken, 2027-01-01:** "For PQ35, 36 and 38, I like the defaults. on PQ37, is that update part of the CRB catch up? I think I went through and did most of the EMP >> EM Pulse in the CRB, but I likely have not done a sync since then. I guess that can be a wishlist/open item until it is ready"

| # | Question | Answer |
|---|---|---|
| **PQ35** | Who decides Bioluminescence's trigger and Elemental Blood's element: a roll, or a choice? | **Answered: either.** The app shows each option with its die numbers, and the player presses the one they rolled or the GM named. "Pick later" is there too. The app never rolls, and the GM runs Cascades |
| **PQ36** | The cast panel asks for Hits, Duds and 10s. Once a 10 adds nothing, does the 10s box stay? | **Answered: it goes.** One less thing to count on every cast, and nothing would read it |
| **PQ37** | Should other places that say EMP for a pulse change now, or wait for the book? They are the Enforcer's Hardened, the Forge Fang's Drone Pack, three Vocab entries (System Failure and two beside it), Electric damage's note and Pulse Shielding. | **Answered: they wait,** as W220, until the book's new words are synced. Most are quoted from the book, and tests check four of them against it. Ken has changed most of them in the CRB already; the mirror is from 2026-12-18. The vulnerability changes now, its name and its first sentence. The printed short lines already say EM pulse |
| **PQ38** | Can an Arcanist have the Energy 0 electronics: HUD / Marquee, STEM Port, U-Commlink, Ad Hoc Override, Data Spike? | **Answered: yes.** Ken's rule is Energy, they cost none, and the app allows them today |

**Settled here, so you can object:**
- **The pick can be changed later,** on Trackers, as its own Undo step. A wrong press shouldn't mean removing the Aberration.
- **The sheet doesn't halve the damage for you.** A hit isn't marked with an element. The card says what to halve.
- **Water covers cold** is said in Elemental Blood's own text.

**For Ken to pass on:** Deighton hasn't heard the 10s ruling (PQ32). His review of the magic revision still has explosions past TH.

## 5. The assumption sweep

| What changes | True today (where) | True after | Readers, renders, text that points at it |
|---|---|---|---|
| Arcanist `baselineTraits` | Attunement, Conduit | And Resonance, last, as 0411 has it. No `grants` | `archetypeContent`, the trait-grant readers (no grants, so nothing computes), Character tab, print's archetype page, the wizard's Baseline Traits, `tools/word-gaps.mjs`. A blank `benefit` draws an empty line: leave the key out |
| Arcanist `vulnerabilities` | `[]` | Four | `archetypeContent`, Character tab and its jump bar, print. The wizard shows none for anyone: leave it |
| `overflowX` | `perHit`, `perTen`, `tensWhen` | `perHit` | `Engine.spellcraft` only. The comment above `spellcraftRules`. `SCHEMA.md` §3 if it names them |
| `outcomes.overflow` | "+1x per net Hit above TH, plus +1x per explosion" | Without the last clause | Magic reference, and Vocab if a term quotes it. `rollNote` ("a 10 … explodes") stays: still true |
| `spellcraft`'s `tens` | Validated, returned, in x and in the note | Not read. An old caller that passes it is ignored | `castParts`, the draft (`tens:""`), the refusals "Hits, Duds and 10s are whole numbers." and "A 10 is a Hit, so…" |
| A Manifest's x | 1 for each 10 | 0 | `castLabel` ("Manifest 1x"), the panel's "from the 10", `castWorkedX`, `castTiers`, `castToast`, `castDoesHtml`, `talismanYield` (the X an object keeps). Their Manifest branches with an x go. Past log lines keep their words |
| Grenades' 10s | Escalate on the throw | Same | `escalationText`. A different rule: leave it |
| A stored Aberration | `{ id, permanence, note? }` | And `pick?` | `recordAberration`, `aberrationState`, `migrate()`, `versionCheck`, `restedCopy` (drops temporary ones whole), `pencilList`, the SCHEMA §3 shape, `newCharacter()`'s comment |
| Where an Aberration is named | Its name, category, text, note | And its pick | Character tab's Permanent Aberrations, Trackers' cards and chips and a chip's `title`, the picker, the Activity Log's label. The reference table lists the catalog, so it shows no pick |
| Elemental Blood's text | "Roll 1d3: 1 — Fire, 2 — Cold, 3 — Lightning." | The d10 and five elements | The picker, the reference table, search ("cold" must still find it). `sp.description` stays: the W32 test pairs it with the words |
| Body Shop | All 93, refused ones with a reason | §9 | `catalogMatches`, its "Showing n of total", `catalogLine`, `S.loPick`. Edit, and a written-in part, go through other dialogs and keep their refusals |
| Forge Fang's `emp` | "EMP" | "EM Pulse" | Character tab, print. The id is in no saved file, and stays |
| The sample table | Character schema 0.51 | The new one | `tools/sample-table.mjs`: rebuild it |

## 6. Read first

- `CLAUDE.md`: constraints 6 to 10. `docs/VOICE-APP.md`.
- Decisions 11, 110, 115, 340, 347, 357 and 398.
- `engine.js`: `spellcraft`, `aberrationState`, `recordAberration`, the Aberrations in `migrate()`, `versionCheck`, `pencilList`, `chromeAllowed`, `catalogFits`, `cyberwareLine`.
- `sheet.js`: the Character tab's Aberrations, `aberrationsHtml`, the picker (`aberrationPickerHtml`, `openAberrationPicker`), the cast panel from `castParts` to `castBodyHtml`, the catalog from `catalogGroups` to `openCatalog`.
- `private/crb/0411` (Baseline Traits, Vulnerabilities), and the two 0480 lines in `crb-catch-up.md`.

## 7. Out of scope

- A knockout ending a Werewolf's form (F51). AP 2 and AP 3 (PQ34).
- The archetype pages, where an Aberration prints, and the `short` lines (PS2).
- A release.
- Elemental Blood halving a hit, and Battle Hardened (W132). Both still wait.
- The rest of AE7. The app's other EMP names and quotes (PQ37): that's W220, after the next CRB sync.
- The mirror in `private/crb`: never edited here.

## 8. The shapes

**Data.** An Aberration may have `pick`:

```
"pick": { "label": "Element", "die": "1d10", "options": [
  { "id": "fire", "name": "Fire", "min": 1, "max": 2 }, … lightning 3–4, water 5–6, air 7–8, earth 9–10 ] }
"pick": { "label": "Trigger", "die": "1d4", "options": [
  { "id": "casting", "name": "during or after spellcasting", "min": 1, "max": 1 }, … "at-will" "at will" 2,
  "darkness" "in darkness" 3, "stress" "under emotional or physical stress" 4 ] }
```

The names are the word list's own, so PS2 can put them in `<trigger>` and `<element>`. Option ids are immutable from here.

**Saved.** `pick: "fire"`, left out when there isn't one.

**Engine.** All total, and none throws:
- `recordAberration(ch, { id, permanence, note, pick })`: a `pick` that isn't an option is refused, and nothing is written. None at all is fine.
- `setAberrationPick(ch, index, optionId)`: new. Refuses an index, an Aberration or an option that doesn't fit. `""` clears it.
- `aberrationState`: each row gains `pick`: `null` if the Aberration has none, else `{ label, die, options, chosen }`, where `chosen` is the option or `null`.
- `migrate()`: keeps `pick` only as a string. It deletes it from an Aberration that has no `pick` block. On an id the data doesn't have it keeps the string, as it keeps the entry. Nothing is read out of a note.
- `versionCheck`: reports a `pick` the data doesn't list. It reads as not picked.
- `pencilList`: "Elemental Blood (Fire)" for a temporary one.

**`spellcraft(ch, numbers, { hits, duds })`**: no `tens` in or out. `x` is `(net − th) × perHit` on an Overflow and 0 otherwise. `note` is "That's more Duds than the N dice in your pool." when Duds pass `pool.rolls`. The refusal reads "Hits and Duds are whole numbers."

**`catalogFits` and `catalogLine`** gain `locked`: true only when `chromeAllowed` refuses the part itself. A missing Frame, side or Çredits isn't locked, and neither is a powered part on someone who could get an NCI.

## 9. The UI

**The Arcanist's text.** From 0411, trimmed. Ken reads it here:

- **Resonance.** "When you cast, aetheric radiation shows: light, vapor, a shift in the air, or a change in what's around you. What it looks like, and how strong it is, is yours alone."
- **Exhaustion.** "Every Rupture drains your TOL by the degree of the failure. At 0 TOL you are Exhausted and can't make Spellcraft rolls. Recovery takes 1 hour of uninterrupted rest or meditation per point of TOL. An interrupted hour doesn't count."
- **Rupture and Cascade.** "Go past zero TOL, by a Rupture or by spending it, and it becomes a Cascade: Spirit backlash, temporary or permanent Aberrations, or a connection to magic burned out until a quest or ritual restores it. Permanent Aberrations can't be bought off with IP."
- **Resonance and Exposure.** "Every spell leaves Resonance in the air and on you. Charging a spell gathers visible Aether that anyone in the room can read. Loud work brings the Watchers, the Unseen Court, or worse."
- **Mortal Flesh and Chrome.** "You are still human: no supernatural regeneration, and no immunity to pain. An NCI would cut your channel to the Aether, so you can't have one, or any chrome that needs Energy. Mechanical and single-use chrome is fine."

Ids: `resonance`, `exhaustion`, `rupture-and-cascade`, `resonance-and-exposure`, `mortal-flesh`.

**Elemental Blood:** "Your blood has taken on an elemental quality. Roll 1d10: 1–2 — Fire, 3–4 — Lightning, 5–6 — Water (which covers cold), 7–8 — Air, 9–10 — Earth." The rest of its text doesn't change. Bioluminescence's text doesn't change.

**EM Pulse:** "Your chrome is EM pulse Vulnerable." The rest doesn't change.

**The Aberration picker.** Pressing one of the two doesn't record it yet. The list gives way to a second step in the same dialog: its name and text, "Roll 1d10, or press the one your GM names.", a button for each option ("1–2 Fire"), then **Pick later** and **Back**. An option or Pick later records it in one commit and closes. Focus goes to the first option; Back returns it to the card, with the search as it was. Every other Aberration still takes one press. Cascade and Add both work this way.

**Trackers.** An Aberration with a pick is drawn as a card, temporary or permanent, with a select under its text: "Element", its options with their numbers, and "Not picked yet" first. A change is one commit: "Elemental Blood: Fire". Temporary ones without a pick stay chips.

**Character tab.** Under the name, "Element: Fire". Without one, "Element: not picked yet. Set it on Trackers."

**Body Shop,** only where `chromeAllowed` is `unpowered`: the archetype's `chromeNote`, then a checkbox, "Only what I can use", ticked. The count reads "Showing 58 of 93". Search, kind and "What I can afford" work inside it. It's ticked again each time the shop opens.

**Cast panel.** Hits and Duds. A Manifest says "Manifest", and an Overflow "Overflow, 2x".

## 10. Worked examples, as named tests

In `tests/engine.test.mjs`:
1. **`PS5 1: x is the net Hits past TH`**: TH 2. 2 Hits, x 0 and a Manifest. 3, x 1. 4 Hits and 1 Dud, x 1. `perHit` at 2 doubles it. A `tens` someone passes changes nothing.
2. **`PS5 2: more Duds than dice is a note`**: with a pool of 3, 3 Duds and any number of Hits has none; 4 has it, and still casts.
3. **`PS5 3: a pick is kept with its Aberration`**: recorded with one, set later, changed, cleared; temporary and permanent; one undo each; a bad option is refused and writes nothing.
4. **`PS5 4: an older Aberration reads as not picked`**: a 0.51 file with Elemental Blood and the note "Cold". No `pick` is written, and the note is untouched.
5. **`PS5 5: every die number has one option`**: for each `pick`, 1 to the die with no gap or overlap. Elemental Blood's names are the Elements domain's Glyphs.
6. **`PS5 6: what an Arcanist can install is every Energy 0 part`**: `locked` is exactly Energy above 0, over the whole catalog, worked out from the data and not from 58. None is locked for a Professional with or without an NCI. All the unlocked ones install, Frames first, and none reads `dead`.

In `tests/rules.test.mjs`:
7. **`PS5 7: the Arcanist has 0411's traits and vulnerabilities`**: the names, in order, read from the mirror.
8. **`AE3: 0480's two worked casts…`**, changed: Example 1 still matches the book's text, and the sheet gives 1x, with a comment naming Decision N. When the book is fixed, the text match fails and someone updates it.

In the smoke files:
9. **`PS5 9: an Aberration with a pick asks for it`**: from a Cascade and from Add; an option; Pick later; Back; then the select on Trackers, the Character tab's line, and one Undo.
10. **`PS5 10: the Body Shop opens on what an Arcanist can use`**: no locked row, a Frame's Mod there with its reason; unticked, every part; a Professional has no such box.
11. **`PS5 11: the cast panel asks for Hits and Duds`**: no 10s field. A Manifest's log line, toast and result have no x, and neither does a Talisman made on one.

## 11. Tests beyond the examples

- **Hostile:** `pick` as an object, an array, a number, `"__proto__"`, 10,000 letters and `<img onerror>`, on Elemental Blood, on Night Eyes and on an unknown id. Nothing throws, nothing renders it, and the file round-trips through `migrate()` twice the same.
- **Undo** of a pick never leaves the key behind as `undefined`.
- **Print:** the Arcanist's archetype page with the new rows, both ways up, in `phone-check`'s `printFloors`. If a budget moves, stop (§13).
- **Phone:** the picker's second step and the Body Shop's new row at 360px.

**Mutation-test:** put `tens` back in x (1, 11); count a Manifest's Hits as x (1); drop `pick` in `migrate()` (3); let an object through (hostile); lose `pick` for a temporary one (3); give Water 4–6 (5); set `locked` from `add.ok` (6, 10); leave the box unticked (10); drop one vulnerability (7).

## 12. Steps

1. `git submodule update --init private`; `npm run test:fast`.
2. **The 10s.** Tests 1, 2, 8 and 11, failing, then the data, the engine and the panel. **Commit.**
3. **The picks.** Tests 3, 4, 5 and 9, then the data, the schema and its `migrate()` step, the engine, the three screens. Rebuild the sample. **Commit.**
4. **The Arcanist and EM Pulse.** Test 7. **Commit.**
5. **The Body Shop.** Tests 6 and 10. **Commit.**
6. §13's expected breaks go in the commit that causes them.
7. Mutation tests. Then the pre-push tests, `test:sheet`, `browser-check` and `phone-check`.
8. Look at it: an Arcanist's Character tab, picker, Trackers, cast panel and Body Shop, at desktop and phone width.

## 13. Stop and ask

**Stop if:**
- an archetype or Aberration id would be named in code (135);
- an Arcanist's printed archetype page takes another sheet;
- anything outside `spellcraft` turns out to count 10s for a cast;
- a saved character would lose an Aberration, a note or a part;
- the new text seems to settle something 0411 leaves open;
- a part with Energy 0 reads as needing an NCI.

**Not a stop.** With the engine and data prototyped, 51 tests broke:
- **41 pin the character schema's number,** or are the sample table, which step 3 rebuilds: 40 lines in `engine.test.mjs`, 3 in `hostile.test.mjs` and 1 in `smoke-sheet-play-hits.test.mjs` say `"0.51"`. Those asserts can hide a later one in the same test, so run each again after the number moves.
- **Five are the 10s:** `AE3: every outcome…`, `AE3: overflowX is read…` (most of it goes), `AE3: 0480's two worked casts…` (test 8), `AE8: Something else makes an Artifact` and `SM5 13: a Manifest with 10s has a tier…`.
- **One is the name:** `R15: Werewolf form is the book's…` expects `EMP@forge-fang`.
- **The other four came from trying PQ37's wider change:** `CRB 0412, Enforcer…`, `E8 3…`, `CH4 18…` and `R15: every Innate and Origin power…`. **PQ37's answer leaves those words alone, so these must not break.**

Taking the 10s box away will break more: the tests that type in it (`smoke-sheet-play-hits.test.mjs`, near 2204, 2533 and 2954) and `AE3: more dice than the pool is a note…`. The one-press picker test near 608 should still pass, since it picks Night Eyes.

## 14. Close-out

The `close-the-session` skill, *Rule or shape*:
- **Decisions N to N+2,** with 110, 340 and 398 marked superseded in part, and their INDEX lines.
- **Changelog, under [Unreleased]:**
  - **The Sheet, New:** "**Bioluminescence and Elemental Blood remember what you got.** Pick the trigger or the element when you add one, or later on Trackers."
  - **The Sheet, Improved:** "**An Arcanist's Body Shop opens on the chrome they can use.** Untick the box to see the rest." and "**An Arcanist's Resonance and four vulnerabilities are on the Character tab.**"
  - **The Sheet, Fixed:** "**A 10 on a Spellcraft roll no longer adds +1x.** It's a Hit and another roll, so the cast panel asks only for Hits and Duds.", "**Elemental Blood is Fire, Lightning, Water, Air or Earth,** on a d10." and "**The Forge Fang's EMP vulnerability is now EM Pulse.** EMP is Empathy."
- **The plan:** PS5's row says built, and PS2's no longer waits on it. Its §9 has PQ35 to PQ38 already.
- **`short-lines-draft.json`:** the five `arcanist-book-only-…` lines have `data: null` until this lands. They get their new paths, and the notes that say "the app still" go.
- **W132's Plan line:** the book has named the elements; what's missing is a hit that says which one it is.
- STATE, a log entry, a `shipped.md` row.
- **PR title:** `PS5: what the word list found in the app (Decisions N–N+2)`.

**Review checklist:**
- [ ] Cast at, above and below TH, with a Known spell, one of your own, Something else, Aid, and a Talisman. Is x ever more than the net Hits past TH?
- [ ] Search the app for "explosion" and "10". Does any cast text still promise +1x?
- [ ] Open a 0.51 file with both Aberrations, one temporary. Is anything lost, and can you set each?
- [ ] Record one from a Cascade in the cast panel. Does focus land somewhere live, and does one Undo take it back?
- [ ] Hand-edit `pick` in a saved file to junk. Does it load, and what does the sheet say?
- [ ] As an Arcanist, install a Frame, then its Mod, from the ticked list. Then untick it and try a powered part, and write in a powered part of your own.
- [ ] Read the five new texts against 0411. Did a rule move, other than the 2026-12-18 ruling?
- [ ] Is an Arcanist's printed page still inside its budget, both ways up?

## 15. Handing it over

Start the builder and then the reviewer with the prompts in [`../../WORK-ORDERS.md`](../../WORK-ORDERS.md), through the `run-a-work-order` skill, once Ken has approved this and it's on `main`. Ken merges.
