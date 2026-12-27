# Work order SM4: The wizard explains itself

**Plan:** [`../smoother-for-players.md`](../smoother-for-players.md), session SM4. It closes PT14, PT15 and PT52.
**Status:** drafted 2026-12-25 by Claude (Opus). **Approved by Ken 2026-12-25** ("Approve"), with SM4Q1–SM4Q4 the
defaults and SM4Q5 the default with one sentence fixed (§4). Ready to build.
**Branch:** the builder's own, cut from `main`. **Beside other work:** nothing that edits `wizard.js`, `shared.js` or `shadows.css` (SM5, SM6).
**Cadence:** [`../../../WORK-ORDERS.md`](../../../WORK-ORDERS.md): **SM4 build** (Sonnet), then a fresh **SM4 review** (Opus).

**In one paragraph.** The wizard's game words open their rule, with the same tips the sheet uses. A **?** in its header opens Help for the
step you're on. Stats says what each archetype wants above the stats, before you spend. After the lock, a line on Main says where your
file is and what to do next, and stays until you close it.

**Already settled:** the book's order of steps (Decisions 276, 333); one kind of tip, nothing written twice (139, 287, 291); the lock's line
sits on Main and blocks nothing (163); no suggested stat spreads (SMQ6).

**Pre-flight** on `620d258e` (app 0.122.0, game data 0.76, last decision 392), with a throwaway prototype of everything in §8 except what
§8.7 lists:

- **The wizard has no word tips today.** A ⛔ explains itself only in a hover title, so a phone can't read it. It's drawn in six places, all on
  the Archetype and Character Points steps.
- **On `main`, pressing Expert mode or Home while a number is half typed saves the number and loses the press.** Seen in Chromium, with a
  mouse. The new **?** did the same until the prototype handled it (§8.6).
- **The header on a phone.** A 57px bar, in every version. The name "Mara Vossington" needs 223px:

  | Width | `main`: Expert mode, Home | **?** added beside both | **?** and **⋮** |
  |---|---|---|---|
  | 320 | 106px | 50px | 144px |
  | 360 | 129px | not measured | 168px |
  | 375 | 144px | not measured | 183px |
  | 390 | 159px | not measured | 198px |

- **What the new lines push down.** The first stat's number box, with no archetype chosen: 699px to 811px at 375, 383px to 474px at 1280. The
  first Power Level card: 448px to 540px at 375, 290px to 358px at 1280.
- **Tab stops added,** on the drafts probed: Power Level 4, Stats 8, Skills 3, Character Points 3.
- **Help open:** a column from 1280 (page to 944px, Help from 944px, the vitals rail hidden), a flyout below. It closed on Home and at the
  lock at 375, 900 and 1280. Below 1280 it also closed on a step change; from 1280 it stayed.
- **Tests on the prototype:** `test:fast`, `test:wizard` and `test:sheet` failed five tests between them, all listed in §13. `test:sheet` ran
  before the last changes to the rail and the Stats line, and wasn't run again.
- **`phone-check`, the full run:** 30 of 32 passes were clean. `everyTab` and `frames` failed, and both pass on `main`. Two causes:
  - The tips that stand alone on Stats are too small: Modifier is 49×19, BOD 31×20. §9 sets their size.
  - Both passes click `header [data-expert]`, which is inside **⋮** at phone widths. They stopped there, so **the rest of `everyTab` at 375 and 390,
    and all of `frames`, are unproven.**
- **Nothing needs saving,** so no schema moves.

**Carried over from SM3.**
- *The order's misses:* no words for a change with nothing to name; a promise ("Kept until you change another step") that wasn't what the
  code did; a fixed offset for a bar that moves; "what `toastActBind` does today" for focus, which left it on the page body; a list of expected
  breaks without the sheet's files. So §9 gives focus, the half-typed case and the empty case for every new control, and `test:sheet` ran.
- *The build's:* a toast that outlived its character; a touch on Undo that dropped a typed number; a press lost to a blur's redraw; six
  mutations no test caught.
- *Unproven:* `phone-check`'s "five fast presses" row failed once for SM3's builder and never for its reviewer. If it fails here, run it alone
  before you believe it.

---

## 1. Goal and Done when

A player who doesn't know the game can finish the wizard without asking someone what a word means.

- Every term PT15 names opens its rule with a tap, a click or the keyboard.
- Every ⛔ says why on a tap.
- Help opens on every step, says what the step is for, and lists its words.
- Before you spend a Stat Point, you can see which stats each archetype wants.
- After the lock, Main says which file is yours, what to do with it, and what's next, until you close it.
- A press made while a number is half typed always does what it says.

## 2. Tier, versions, numbers

*Rule or shape.* App: a minor bump (0.123.0 if nothing lands first). **Game data: 0.77.** No computed value or choice moves, but Vocab gains
words, and K2 and EN5 bumped for that. No schema moves. Decisions **N** to **N+2**, the next free numbers when built. No flag.

## 3. Decisions, drafted in full

```
N. **The wizard's game words are tips, its ⛔ is a button that says why, and Help covers every step.**
     *<date> · Ken + Claude · Touches: gameTerms, termButtonHtml, TIPS, TIPS.why, whyHtml, ⛔, RULE_ROOTS, wizardGuide, HELP_HOSTS, helpHost, syncHelp, Vocab, wizard header, data-whelp, Expert mode, expertHint, hdrmenu, applyFromText, heldField, PT15, Decisions 139, 234, 287, 289, 291, 298*
     - **Decided:** A term in the wizard is a trigger at its label, never in the book's descriptions. New words are `gameTerms` rows with no
       `forms`, so the sheet's sentences don't change. Help is a third host, `wizard`, with one context per step in `wizardGuide`; it's a column
       in the rail's place from 1280 and a flyout below. Below 480px the header holds ? and ⋮, and ⋮ holds Expert mode and Home. A press on
       the header or a tip while a number is half typed keeps both the number and the press.
     - **Why:** explanation was all or nothing (PT15): long descriptions, or terms with no meaning, and a reason a phone couldn't open.
     - **Rejected:**
       - Linking terms inside the book's descriptions: about 70 more tab stops on Character Points, and the sheet doesn't do it either.
       - A ? beside Expert mode and Home on a phone: the name shrinks from 106px to 50px at 320.
       - A glossary step or a first-run tour: it asks a new player to read before they have a question.
       - The ? key in the wizard: its off switch is in the sheet's menu.
     - **Replaces:** Decision 234 in part (below 480px the Expert toggle is in ⋮, still on every step); 289 and 298 in part (the wizard has Help).
     - **Revisit if:** players miss Expert mode in ⋮, or ask for the ? key here.
     - **Built:** …

N+1. **Stats says what each archetype wants in a line above the stats, and only the Subtypes' minimums fold.**
     *<date> · Ken + Claude · Touches: demandsHtml, demandsTitle, demandsFocus, data-demands, S.demandsOpen, focusStats, requires.stats, renderStats, PT52, Decisions 276, 333*
     - **Decided:** The line and its fold sit between the pool and the first stat. With no archetype, the line groups archetypes by Focus Stats.
       With one, it names that archetype's Focus Stats, or the chosen Subtype's minimums, met or short. The fold lists every Subtype's
       minimums, closed until an archetype with minimums is chosen without a Subtype.
     - **Why:** the panel was closed and below all eight stats, so players spent first and found out after (PT52).
     - **Rejected:** opening the old panel by default: 296px on a phone, before the first stat. Archetype before Stats: settled twice.
     - **Replaces:** Decision 276 in part (where the panel sits, and what shows while it's closed).
     - **Revisit if:** an archetype gains demands that aren't stats.
     - **Built:** …

N+2. **After the lock, a line on Main says where the file is and what's next, until you close it.**
     *<date> · Ken + Claude · Touches: data-lock, lockedNow, data-lockednext, exportChar, exportCharacter, renderShMain, sheetGuide.lines, Çredits, Loadout, toast, PT14, Decision 163*
     - **Decided:** The line names the file, says to keep it and send the GM a copy, and points at Loadout. It can save the file again. It's page
       state: Got it or a reload ends it, and nothing is stored. The toast and the focus stay as Decision 163 has them.
     - **Why:** the only words about the player's one file went after six seconds (PT14).
     - **Rejected:** a toast that stays: it covers what's under it. A full-screen card: settled (163). Saving that it was read: a schema move for
       a line needed once.
     - **Replaces:** nothing.
     - **Revisit if:** players reload before reading it and lose the file.
     - **Built:** …
```

## 4. Questions for Ken

Ken answered all five on 2026-12-25, picking from the options the conductor put to him. His picks are in the last column.

| # | Question | Default, and my recommendation | Ken |
|---|---|---|---|
| **SM4Q1** | On a phone, the wizard's header has room for two buttons beside the name. Expert mode and Home fill it. Where does **?** go? | **? and ⋮.** Expert mode and Home move into ⋮, as on the sheet, and the name gets more room than now. This changes your Decision 234 on phones only: the switch is still there on every step, one tap further in. The other choice is three buttons, which leaves the name 50px at 320 | **Default:** "? and a ⋮ menu" |
| **SM4Q2** | Should what each archetype wants show above the stats all the time? It moves the first stat down 112px on a phone and 91px at 1280 | **Yes.** It's no use after you've spent. SM6 is where the phone gets its room back | **Default:** "Yes, always" |
| **SM4Q3** | How long does the line about your file stay after the lock? | **Until you press Got it, or reload.** The other choice is to remember it across a reload, which means saving something about it | **Default:** "Until Got it or a reload" |
| **SM4Q4** | Power Level shows bare numbers. Should a row above the cards explain them? "What the numbers mean: Stat Points · Character Points · Max Skill Rank · Max Character Point Boost", each one a tap | **Yes.** It moves the first card down 92px on a phone. The numbers can't be tapped themselves, because each card is one big button. The other choice is to leave these words to Help | **Default:** "Yes, add the row" |
| **SM4Q5** | Are the words in §8 right? That's Help's text for the eight steps (§8.3), the Stats line (§8.4), the lock's line (§8.5) and four short labels (§8.1, §8.2) | **Yes.** Tool voice throughout. Rules text comes from the book and isn't rewritten | **"Yes, with that fix":** Archetype's Help said "**Undo** brings them back", which stops being true once something outside the archetype changes (Decision 391). §8.3 has the fixed words |

**Settled here, so not asked:** no **?** key in the wizard (N's *Rejected*). Help's guide text ignores the sheet's Guide lines switch, as the
sheet's Help does. "Apply these from their text." goes from the wizard only; it reads like a note to staff. The sheet keeps it.

## 5. The assumption sweep

| The order assumes | Checked | Result |
|---|---|---|
| The words exist as tips | `gameTerms`, `Engine.word` | **Partly.** TOL, WILL, SAN, LUCK, HP, TN, TH and every Stat do. Twelve don't (§8.1) |
| New rows won't change the sheet's sentences | `termSpans`; `smoke-sheet-help-panel` pins the rows with `forms` | True with no `forms`. They do appear in the sheet's Vocab, which is right |
| A rule can be read from `statRules` | `RULE_ROOTS` in `engine.js` and its copy in `engine.test.mjs` | **False.** Add it to both |
| Every quote is the CRB's | `rules.test.mjs` | It passed with all the new quotes |
| Triggers can sit at the numbers on Power Level and Archetype cards | read | **False.** Each card is a button, and 287 bars a trigger inside one |
| Six places draw ⛔ | grep `⛔` in `src/ui` | Six with a hover title, on the Archetype and Character Points steps. "⛔ locked by" is already in words |
| Only two screens have Help | grep `helpHost`, `HELP_HOSTS`, `"sheet"` in `shared.js` | True. `syncHelp` clears its state only when the **sheet** is involved; it must for any host but the table |
| `renderMain` syncs Help after a wizard draw | read | **False.** The wizard's branch ends without `syncHelp()` and `paintHelp()` |
| "?" means one thing | grep, the prototype's screen | **False.** Expert mode's row buttons are ? too, and its hint says "tap ? to read one" |
| The lock knows the file's name | `exportCharacter` returns it | True. A nameless or unspellable name gives "character.shadows.json" |
| Main is drawn only on the owner's sheet | `renderShMain`, seat, print | No: a seat and print use it too. The line needs `S.screen==="sheet"`, and `print.css` hides it |
| Loadout's Çredits are set at the lock | `trackers.credits.current` | True, and can be 0 |

## 6. Read first

`SCHEMA.md` §4: 139, 163, 234, 276, 287, 289, 291, 298, 306, 333, 384, 391, 392. `shared.js`: `TIPS`, `termButtonHtml`, `termsHtml`, `vrow`, the Help block
from `HELP_HOSTS` to `paintHelp`, `expertHintHtml`. `wizard.js`: `renderPowerLevel`, `renderStats`, `demandsHtml`, `renderArchetype`,
`renderSkills`, `renderCP`, `wizardRailHtml`, `heldField`, `dirtyField`, `commitPending`, the lock handler. `app.js`: `renderTopChrome`, `renderMain`,
`exportCharacter`. `sheet.js`: `sheetHelpWordsHtml`, `sheetWordRows`, `sheetLine`, `renderShMain`.

## 7. Out of scope

- Terms inside the book's descriptions, and the sheet's own tips.
- The wizard's type sizes and pinned bars, and the 16 to 26px it already scrolls sideways at 320 (SM6).
- What `validate()` says or blocks, and what the export writes.
- Suggested stat spreads (SMQ6).

## 8. The shapes

**8.1 The words.** New `gameTerms` rows, none with `forms`:

| Row | Where its words come from |
|---|---|
| `modifier`, `stat-points` | `from.rule`: `statRules.modifierRuleText`, `statRules.buyText` |
| `character-points`, `max-skill-rank` | Quoted, 0434 |
| `boost-cap` (Max Character Point Boost) | Quoted, 0433 |
| `focused-skill` (Focused Skills) | Quoted, 0412 |
| `evocation`, `glyph`, `domain` | Quoted, 0480's Lexicon |
| `rupture`, `cascade`, `spell-power` | `from.rule`: `spellcraftRules.outcomes.rupture`, `.cascade`, `spellcraftRules.spellPower` |

Where they're drawn, always with `termButtonHtml` or a `data-tip="stat"` button:

- **Power Level:** the row in SM4Q4, above the cards.
- **Stats:** each stat's short name beside its full one ("Body **BOD**"), and the caption **Modifier** over the last column.
- **Archetype:** the card's bare "INT · COOL · EMP" becomes "Primary Stats: INT, COOL, EMP" in the data's order, the book's label. No stats, no line. Text only.
- **Skills:** Max Rank, Focused, and under the pool: "Beside each Skill: its Primary Stat, then its Synergy Bonus (syn), which counts once you've
  trained it."
- **Character Points:** Max Character Point Boost, on the LUCK row.
- **The vitals rail and the Vitals drawer:** TOL, WILL, SAN, Health and LUCK.

**8.2 Why not.** `whyHtml(why, name)` draws ⛔ as a button in the six places, and an empty span when there's no reason, so columns hold. Its tip
is headed "Not right now" and says what the hover title says today. Its accessible name is "Why Evocation can't go up". 44px on touch.

**8.3 Help.** `D.wizardGuide = { ui, contexts }`. `ui` overrides two of `sheetGuide.ui`'s words: "This step" and "On this step". A context is
`{ title, for, words, wordsBy, tips }`; `wordsBy` adds words for the chosen archetype's id and may be missing. `HELP_HOSTS.wizard` reuses the sheet's
head, list and Vocab. The text, as it renders:

| Step | What it's for |
|---|---|
| Power Level | How strong a character the campaign starts with. Your GM names it. It sets how many points you have to spend on the steps ahead. *Tip:* Not sure? Ask your GM before you go on. |
| Concept | Who your character is, before the numbers. Only the name is needed to go on. The rest can wait, and you can come back to it. |
| Stats | Spend your Stat Points on your eight Stats. Each Stat sets a Modifier for the Skills built on it. The lines above the list say what each Archetype wants, so you can plan for the next step. *Tips:* Press a Stat's short name, like **BOD**, to read what it does. · You can come back and change these on any step before you lock. |
| Archetype | What you are, and what you can do that others can't. Pick one and its own choices open below the cards. Changing it later clears those choices. **Undo** can bring them back until you change something else. |
| History | Where your character comes from. Write as much or as little as you like. Nothing here changes a number. |
| Skills | Spend Skill Points to train Skills. A trained Skill adds its Synergy Bonus to your check. You can still try a Skill you leave at 0, untrained. |
| Character Points | Character Points buy Advantages. Disadvantages give you more to spend. What's left can boost a Stat, a Skill, LUCK or a power. |
| Review | A last look before you lock. Anything left to fix is listed here. Locking downloads your character's file and opens the sheet you play from. |

| Step | Its words |
|---|---|
| Power Level | `stat-points`, `character-points`, `boost-cap`, `max-skill-rank`, Çredits |
| Concept | `tag` |
| Stats | `stat-points`, `modifier`, TOL, WILL, SAN, `health-levels` |
| Archetype | `essence-check`, `tn`, `th`, `kicker-die`, `take-x`. Arcanist adds `evocation`, `glyph`, `domain`, `rupture`, `cascade`, `spell-power`; Professional adds `focused-skill` |
| History | none, so no heading |
| Skills | `skill-check`, `difficulty`, `max-skill-rank`. Professional adds `focused-skill` |
| Character Points | `character-points`, `boost-cap`, LUCK. Arcanist adds `evocation`, `spell-power` |
| Review | TOL, WILL, SAN, `health-levels`, LUCK, Çredits |

**8.4 What each archetype wants.** `demandsHtml(ch)` moves above the first stat and returns the line, then the fold. Every name and stat comes from
the data.

| The character has | The line | The fold |
|---|---|---|
| No archetype | "**Arcanist** wants INT, COOL, EMP. **Vampire** and **Werewolf** want BOD, REF, MOB." | "Professional depends on the Subtype", closed |
| Arcanist, Vampire, Werewolf | "**Vampire**: Focus Stats BOD, REF, MOB, its bonus points go here, and can pass 10." | None |
| Professional, no Subtype | None | "What each Subtype needs", open |
| Professional, Enforcer | "**Enforcer** needs BOD 8 (you have 5), COOL 7 ✓." | "What each Subtype needs", closed |
| Custom | None | None |

The fold's list is today's. An archetype with minimums is named from its own data, and so is its label: "Professional" and "Subtype" never appear in
code. `appCopy.demandsTitle` has no reader left, so delete it. Short and met differ by words, not by colour alone.

**8.5 After the lock.** `lockedNow = { id, file }`, module state in `shared.js`, set in the lock handler. `renderShMain` draws the line under the
name when `lockedNow.id` is this character's and the screen is the sheet:

> Look for **Mara_Vossington.shadows.json** in your browser's downloads. That file is your character: keep it, and send a copy to your GM.
> Next, spend your 1000Ç on **Loadout**.
> [Save it again] [Got it]

- With no Çredits: "Next, see what you carry on **Loadout**."
- With no name, or one with no letters a file can use, the file is "character.shadows.json", and the line says so.
- TAGless characters get the same line. The toast already carries the difference.
- The *Next* sentences are `sheetGuide.lines` (`lockedSpend`, `lockedCarry`), so Guide lines Off hides them. The first sentence always shows.
- It survives tab changes and Home and back. Another character doesn't show it. A reload ends it.
- "Look for", not "Saved": the app can't see whether the browser kept the file, or renamed it.

**8.6 A press while a number is half typed.** `mousedown` on a tip, a ⛔, the fold's summary or a header button keeps the field's focus when
`heldField()` is set. A tip then opens over the field, which stays as typed. A header button commits the number first, then acts on the **new**
button, because the commit redraws the header. Give those listeners one owner, so a redraw never adds a second.

**8.7 Not in the prototype,** so prove these first: the fold's summary (its press was still lost); the "Look for" wording; `print.css`; the hint
in §9.

## 9. The UI

- **Header.** From 480px: **?**, Expert mode, Home. Below: **?** and **⋮** (Expert mode, with its state, then Home).
- **A tip that stands alone** (Modifier, a stat's short name, the Power Level row, the rail's labels) is at least 24×24, and 44px tall on touch where
  its row allows. `phone-check` exempts only a term inside a sentence. Don't widen that exemption.
- **Expert mode's hint** becomes "Expert mode folds each entry to its name and cost; tap the ? beside one to read it."
  The toggle's own tooltip (`expertTitle`) ends "Tap ? to read one." and changes the same way.

| Control | Where focus goes | A number half typed | Nothing to name |
|---|---|---|---|
| A word's tip, ⛔ | Stays on it. With a number held, stays in the box | Opens. The number stays typed | No reason, no ⛔ |
| **?** | Help's Close. On closing, back to **?** | The number is saved, then Help opens | History has no words, so no list |
| **⋮** | Stays on it. Escape closes the menu | The number is saved, then the menu opens | |
| Expert mode in ⋮ | Stays on the switch, menu open | Saved, then switched | |
| Expert mode, Home (from 480px) | As today | Saved, then the press works. **Lost on `main`** | |
| The fold | Its summary | Saved or kept, and it opens | No minimums, no fold |
| Save it again | Stays on it, with a toast: "Saved again as …" | No field on Main | "character.shadows.json" |
| Got it | The name's heading | | |
| Loadout | Loadout's heading, as other tab links do | | No Çredits: the other sentence |

- **Help and the step.** Below 1280, changing step closes it and focus goes to the step's heading. From 1280 it stays, and This step follows you.
- **The toast and the line** show together for six seconds, and on a phone the toast covers part of the line. That's fine: the line is what's left.

## 10. Worked examples, as named tests

In a new `tests/smoke-wizard-explains.test.mjs`:

1. *SM4: every step's words open their rule.* Each trigger §8.1 lists, on its step, opens a tip whose text is `Engine.word`'s.
2. *SM4: a ⛔ says why.* An Arcanist at Heroic with INT boosted 3 times: "Max Character Point Boost reached: 3 each at Heroic." Enchantment before Evocation 3:
   "Enchantment needs Evocation 3." All six places, no `title` left.
3. *SM4: Help covers every step.* All eight open with their title and text; every word resolves; History has no word list.
4. *SM4: Help adds the archetype's words.* Arcanist gets Rupture on Archetype, Professional gets Focused Skills on Skills, Vampire and no archetype get neither.
5. *SM4: Help and the step.* Narrow: Continue closes it. Wide: it stays and its title changes. Home and the lock close it both ways, and the sheet's Help
   then opens on its own tab.
6. *SM4: a half-typed number keeps the press.* REF at 5, type 7, then each of: Modifier, BOD, ?, ⋮, Expert mode, Home, the fold. REF ends at 7 and
   the press worked, each time, with a mouse and with touch.
7. *SM4: Stats says what each archetype wants.* The five rows of §8.4, word for word, above `[data-val="stat|BOD"]`.
8. *SM4: the line after the lock.* Mara Vossington with 1000Ç, and "ღ" with none, word for word. Focus is on the name.
9. *SM4: what ends the line.* Got it (focus on the name) and a reload. A tab change and Home don't. Another character never shows it.
10. *SM4: Save it again* exports once and names the same file.
11. *SM4: a seat's sheet never draws the line,* nor does print.
12. *SM4: below 480px* Expert mode and Home are in ⋮, and the switch shows its state.

## 11. Tests beyond the examples

- **The guide can't fall behind the steps:** `wizardGuide.contexts` has exactly `creationFlow.steps`' ids, and every `wordsBy` key is an archetype's id.
- **The key guard** (`engine.test.mjs`, `MAPS`) needs a row for `wizardGuide.contexts.*.wordsBy`, keyed by archetype id.
- **K3's guide-line matrix** needs the two new lines read in, as it does for the Train a Skill dialog's.
- **`phone-check`:** at 320, 360, 375, 390 and 479, the header is one row, and **?** and **⋮** are 44px on touch. The name is no narrower than on `main`. At
  1280 Help's column and the page don't overlap. After a lock, the line's buttons are 44px and a long file name wraps.
- **Mutations, each caught by a named test:** `syncHelp()` dropped from the wizard's branch; Help's state not cleared at the lock; the step change
  not closing it; `preventDefault` dropped for tips, then for the header; the commit dropped; acting on the old button; `lockedNow.id` unchecked;
  the `S.screen` check dropped; the 0 Çredits branch; `forms` added to a new row; the column rule in CSS; the `print.css` line.
- `hostile.test.mjs`: a name with `<img onerror>` can't reach the lock's line as markup, nor a Custom archetype's writing the Stats line or a ⛔.

## 12. Steps

1. Submodule, `npm run test:fast`, then §10's tests, failing.
2. The data and `RULE_ROOTS`. `test:fast`.
3. The triggers and `whyHtml`. Examples 1 and 2.
4. §8.6, before Help, since Help needs it. Example 6.
5. Help and the header. Examples 3, 4, 5, 12.
6. Stats. Example 7. Then the lock. Examples 8 to 11.
7. §11, with `phone-check --only=wizardSteps,wizardPicks,barRests,sheetHelp`.
8. **The walk,** in `shadows-dev-preview` at 375×740 and 1280×900, both themes: a new character from step 1 to the lock, opening every word and
   Help on every step; again by keyboard alone; again in Expert mode; print preview after the lock.
9. Before the push: what `CLAUDE.md` says, with `test:wizard` **and** `test:sheet`, and one full `phone-check`.

## 13. Stop and ask

- A quoted word isn't in the CRB, or a term needs a rule the book doesn't state.
- Anything needs saving in the character file.
- A sentence on the sheet gains or loses a link.
- A test outside this list fails for any reason but a version number.

**Not stops.** The prototype broke exactly these:

| Test | File | Why |
|---|---|---|
| *K2: the data a word reads is shaped* | `engine` | Its own list of rule roots needs `statRules` |
| *Decision 265: the Power Level card has no Power cap chip…* | `smoke-wizard-expert` | Reads the ⛔'s `title` |
| *P7: a Street character's LUCK + goes off after 2…* | `smoke-wizard-steps` | Reads the ⛔'s `title` |
| *Q2 7: the Stats panel names every archetype's focus stats…* | `smoke-wizard-expert` | The Focus Stats left the panel for the line |
| *K3: Guide lines off takes exactly the guide lines* | `smoke-sheet-help-lines` | Two new lines its matrix doesn't draw |

The new hint (§9) will also change the test in `smoke-wizard-expert` that pins it. In `phone-check`, `everyTab` and
`frames` click `header [data-expert]`: open **⋮** first below 480px. If `frames`' saved fixture then differs, check that only the wizard's screens moved before
you regenerate it.

## 14. Close-out

`close-the-session`, *Rule or shape*:

- Decisions N to N+2, their INDEX lines, and the marks on 234, 276, 289 and 298 in both files.
- PT14, PT15 and PT52 closed in INDEX §2.
- `npm run bump`, the game-data bump, `CHANGELOG.md` under *Character Creation*, `npm run changelog`:
  - *New: Help on every step of character creation says what the step is for and what its words mean.*
  - *New: Tap a game word, or a ⛔, to read its rule or why you can't raise something.*
  - *Improved: The Stats step shows what each archetype wants before you spend.*
  - *Improved: After you lock, a note on Main says which file is yours and what to do next, and stays until you close it.*
  - *Fixed: Pressing Home or Expert mode right after typing a number no longer loses the press.*
- STATE, the plan's SM4 row, the log, `log/shipped.md`.
- **PR title:** `SM4: The wizard explains itself (PT14, PT15, PT52; Decisions N to N+2)`. The body uses the template, with *Where the order didn't
  fit*. Under *Not checked*: a real phone and a screen reader, unless someone has tried them.

**Review checklist**

- Redo §5 by grep: every ⛔, every `title=` in `wizard.js`, every reader of `helpHostId` and `S.helpFrom`.
- Read each new tip against the CRB page it names, not against the test.
- Walk a new character as someone who has never read the book. Which word still has no answer?
- With a number half typed, press everything on screen, by mouse, touch and keyboard. Count how many listeners the header has after ten redraws.
- Open Help in the wizard, lock, open Help on the sheet, go Home, start another character. Does any of it show the wrong screen's words?
- Lock two characters in one visit, and one in a second tab.
- Did any sentence on the sheet change?

## 15. Handing it over

The two prompts in `WORK-ORDERS.md`, with this path. This order's traps:

- **The header is redrawn by the commit.** A click that commits a number then acts on the button it was given acts on one that's gone. Find it
  again after the commit.
- **Listeners on the header pile up.** It outlives each draw, unlike the page.
- **The rail and the drawer share a row function with the sheet** (`vrow`). Change the wizard's call, not the function.
- **`⋮` in the wizard and on the sheet use the same id,** `hdrmenu`, which the click-away and Escape handlers look for. Keep it.
- **Expert mode and Home are in the header twice,** once in ⋮. Bind both, and don't let a test or a selector take the hidden one.
- **Çredits is a resource, not a term:** its reference is `{ resource: "credits" }`.
- **Names share one scope across five files,** and a guard fails on a repeat. Grep every new one.
