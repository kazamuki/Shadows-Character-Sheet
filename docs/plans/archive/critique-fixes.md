# Work order CF1: What the critiques found

**Plan:** none. A one-session order that stands on its own (CF for critique fixes). It closes PT56, PT57, PT58, PT59, PT63 and PT64, six of the
eleven findings of the 2026-12-26 critiques ([`smoother-for-players.md`](smoother-for-players.md) §8).
**Status:** drafted 2026-12-26 by Claude (Opus). **Approved by Ken, 2026-12-26** ("Approve"), with CFQ1 to CFQ4
answered: every default (§4). **Built 2026-12-26** (CF1, Decisions 405 and 406, app 0.126.2).
**Branch:** the builder's own, cut from `main`, once [PR 573](https://github.com/kazamuki/Shadows-Character-Sheet/pull/573), which records the
findings, has merged. One builder, one PR. **Beside other work:** nothing that edits `shared.js`, `sheet.js` or the skills' data.
**Cadence:** [`../../WORK-ORDERS.md`](../../WORK-ORDERS.md): **CF1 build** (Sonnet), then a fresh **CF1 review** (Opus).

**In one paragraph.** Searches answer to more of the words players use, in the weapons catalog too. A phone's message shows all of its words. The
box beside HP says what it holds. Undo stays while you're on it. A roll the dice can't make is refused on the last two rolls that let it
through. A screen reader hears which tab is open, and which spell each Master button is for.

**Pre-flight** on `236593f3` (app 0.126.1, game data 0.77, last decision 404, last flag F64), with a throwaway prototype of all six.

- **Skill search on `main`:** of 54 everyday words tried, 31 find nothing. With §8's words, 9 do. "follow" finds only Rifles (its Covers say
  "follow-up shots").
- **Weapon search on `main`, of 54:** pistol 0, gun 14, laser 1, bomb 1. With §8's words: 7, 31, 6 and 8.
- **The message after a shot,** `"Cheapshot": Single −1 (6/7 left)`: cut at 320 and 375, whole at 1280. With the wrap: whole at all three, the
  toast still 62px high on a phone, no sideways scroll.
- **Undo on `main`** goes after 6 seconds with the mouse on it. In the prototype it was still there at 7 seconds, and went 6 seconds after the mouse left.
- **The damage box** is named only in a tooltip and an `aria-label`. A label beside it adds 52px to Trackers' Damage card on a phone. Above it, 16px.
- **The Focus Stat roll:** 60 is taken on all 12 dice (three archetypes, four Power Levels). **`diceRange` reads "1d4" but not "1d4+1",** so on
  the Werewolf's three "+" dice a check would silently do nothing. The starting spells roll takes 60 too, and asks for 61 spells.
- **Tests on the prototype:** the full suite. 3,359 of 3,361 pass, and the two that fail are in §13. `phone-check` wasn't run on it.

**Carried over from SM7.**
- *The order's:* prices were never explained until Ken asked. For each number or control here, ask what a new player would think it is.
- *The method:* measure on a phone with a touch pointer, not only a narrow window: the 44px close button that caused PT57 exists only there.

---

## 1. Done when

- "Persuade", "intimidate", "swim", "lockpick", "first aid", "bribe", "negotiate" and "follow" each find a sensible skill, on the sheet, on a
  GM's seat and in the wizard. "Pistol" finds pistols in the weapons catalog.
- No toast ends in "…" at 320 or wider.
- The boxes in the HP and Sanity popovers and on Trackers have a visible label.
- A toast with a button doesn't leave while the mouse or the keyboard is on it.
- A roll its dice can't make says so on Archetype and on Character Points, for every die in the data.
- One tab is `aria-current`, and no two Master buttons have the same name.

## 2. Tier, versions, numbers

*Rule or shape*, for the two small decisions in §3; the rest is *Fix*. App **0.126.1 → 0.126.2**. `gamedataVersion` stays: search words
change no computed value and no choice (Decision 68; SM5 did the same). No schema moves. Decisions **N** and **N+1** are the next free numbers.

## 3. Decisions, drafted

```
N. **The weapons catalog answers to players' words, held on each category.**
     *<date> · Ken + Claude · Touches: weaponCategories searchWords, catalogMatches, catalogGroups, data-catq, searchWords, PT56, Decision 399*
     - **Decided:** A weapon category may hold `searchWords`. A catalog search also shows every weapon in a category with a word that starts
       with it. Skills get more words, as Decision 399 allows.
     - **Why:** "pistol" found none of 54 weapons, because the book says Handguns.
     - **Rejected:** Reading the skill's words: "shotgun" is a Rifles word, so it would list sniper rifles. Words on each weapon: 54 lists to
       keep, saying the same dozen things.
     - **Replaces:** nothing. Decision 399's reader and order stand; this is its *Revisit if*, met by the 2026-12-26 critique.
     - **Revisit if:** players search armor or gear for words that find nothing.
     - **Built:** …

N+1. **A toast with a button waits while you're on it.**
     *<date> · Ken + Claude · Touches: undotoast, TOAST_MS, toastTimer, showUndoToast, paintTableToast, notice, Undo, PT59, Decisions 107, 212, 336*
     - **Decided:** While the mouse is over a toast that has a button, or focus is inside it, the toast stays. When both have left, it gets its full
       six seconds again. A toast without a button isn't held. A touch doesn't hold one.
     - **Why:** Undo left while the player was reaching for it (PT59).
     - **Rejected:** A longer time for everyone: on a phone the toast covers what's under it. Staying until dismissed: every press makes one.
     - **Replaces:** Decision 107 in part (W12's six seconds no longer run while you're on it).
     - **Revisit if:** players on phones lose Undo too.
     - **Built:** …
```

## 4. Questions for Ken

| # | Question | Default |
|---|---|---|
| **CFQ1** | The box beside HP. **A:** label it *Damage taken*, and Sanity's *SAN lost*. **B:** make it hold HP left, so typing 15 means 15 HP. B matches the big number, but Hurt and Heal, the log and SAN's box all count what's lost | **A** |
| **CFQ2** | A phone has no hover, so there Undo still goes after six seconds. **A:** leave it. **B:** ten seconds on a touchscreen. The toast covers part of the page while it's up, sometimes the defence rows just after a hit | **A** |
| **CFQ3** | §8's words. One is a judgement: the book doesn't say which skill a bribe uses. Show both Persuasion and Streetwise? A search only suggests; the GM still calls the check | **Yes, both** |
| **CFQ4** | The starting spells roll has the same hole as the Focus Stat roll. Close it too? | **Yes** |

**Ken's answers, 2026-12-26,** as picked in the conductor's session:

- **CFQ1:** "Label it", which is A.
- **CFQ2:** "Keep six seconds", which is A.
- **CFQ3:** "Both skills".
- **CFQ4:** "Approve", offered beside "Approve, skip spells roll": the starting spells roll is in.

## 5. The assumption sweep

| What changes | Today | After, and who else reads it |
|---|---|---|
| `skills[].searchWords` | `engine.js`, `skillFinds` | Data only. Its three callers (the Skills tab, a GM's seat, `applyPickFilter`) get them. A word hides the Covers fallback, so check what each new word found before |
| `weaponCategories[].searchWords` | Doesn't exist | `catalogGroups("weapons")` passes it on; `catalogMatches` matches from a word's start. `catalogGroups` also fills the section menu, which doesn't change |
| `showUndoToast`'s `wrap` | Off unless a caller asks; "Undone: …" follows it | Every toast wraps. The parameter and each `wrap:true` in `commit`'s options go. `toastAboveFoot` measures the height, so the hit form and the wizard's bar follow. `showTableNote` wraps too. **Not** the unrelated `wrap:true` in `jumpBarHtml` (`gm.js`) |
| `toastTimer` | Set in four places in `shared.js` | One helper sets it, and every one of the four uses it. A 2.5-second "Undone" keeps its time |
| `damageStepperHtml` | The HP popover and Trackers | Both get the label. **Twins:** the GM's Hurt box is an amount, already named: leave it |
| `sanControlsHtml` | The Sanity popover and Trackers | Both |
| `diceRange` | Read by `statPool` and the Çredits roll: "1d10", "3d4" | Also reads "1d4+1", as 2 to 5. Those two don't change |
| `validate`'s Focus Stat, Stat Bonus and starting spells rolls | Any number | Outside the range: one error, in the Stat Point roll's words, and **no** line about points or spells left |
| `tabButtonsHtml` | No `aria-current` | As `tableTabButtonsHtml` has it (272). The Admin tab counts |
| Master's button | "Master (30 IP)" on every spell | An `aria-label` that starts with the visible words: *Master (30 IP): Everlight*. It keeps SM7's `aria-describedby` |

## 6. Read first

Decisions 399, 107 (W12), 212, 336 and 382 (toasts), 334 and 150 (rolls), 272 (`aria-current`), 397. `DESIGN.md`, *Tips, toasts and the modal*.

## 7. Out of scope

PT60 (Archetype's words, its own proposal: it touches 393), PT61, PT62, PT65 and PT66. The toast's place. Armor, gear and Body Shop searches. What a
locked character's old rolls say: nothing new checks them.

## 8. The words

**Skills,** added to what each has now:

| Skill | Add | | Skill | Add |
|---|---|---|---|---|
| Persuasion | persuade, negotiate, haggle, bribe | | Medical | first aid, medicine, surgery |
| Intimidation | intimidate, bully | | Security | lockpick, alarm |
| Deception | deceive | | Athletics | swim |
| Seduction | seduce, charm | | Investigation | investigate, clue |
| Stealth | follow, tail | | Streetwise | bribe, contacts, rumor |
| Tracking | follow, trail, hunt | | | |

**Weapon categories:** Handguns: pistol, sidearm, gun. Submachine Guns: smg, gun. Urban Combat Rifles, Shotguns, Sniper Rifles, Heavy Weapons: gun. Beam
Sidearms: pistol, laser, gun. Beam Longarms: rifle, laser, gun. Beam Specialist, Beam Heavy: laser, gun. Archery: bow. Grenades: bomb, explosive.

## 9. The UI

- **The label** sits above its box, small and in the panel's label style: *Damage taken*, *SAN lost*. The buttons beside it line up with the box, not
  the label. It replaces the tooltip and the `aria-label`. Nothing else in the row moves, and the cards grow by about 16px.
- **The toast** is as wide as its words up to its current maximum, then wraps. Undo and × stay beside the words.
- **Holding it:**

  | What happens | The toast |
  |---|---|
  | The mouse comes over it, or Tab reaches Undo | Stays, with no limit |
  | Both have left | Goes after six seconds |
  | A new action while the mouse rests on it | Shows the new words, and still stays |
  | Undo is pressed with the mouse on it | "Undone: …" goes after 2.5 seconds, as now |
  | A tap on a touchscreen | Isn't held |
  | It closes, or moves in or out of a dialog | The hold is forgotten |

- **New copy, for the voice pass:** the two labels. The roll errors reuse *"A 1d4+1 roll is 2 to 5. Enter what you rolled."*

## 10. Worked examples, as named tests

1. *CF1: the words players use find the skills.* §1's words, and §8's table through `skillFinds`. On `main`, "persuade" finds nothing.
2. *CF1: pistol finds the pistols.* Computed from the data: exactly the weapons in Handguns and Beam Sidearms. "shotgun" still finds only Shotguns, and an
   empty search still finds all.
3. *CF1: every toast wraps.* Fire, a typed damage total, their "Undone", a table note.
4. *CF1: the damage and SAN boxes have a visible label, in the popover and on Trackers.*
5. *CF1: a toast waits for the mouse and the keyboard.* With a stubbed clock: each row of §9's table.
6. *CF1: a roll its dice can't make is refused.* Every die in the data, at one under, both ends and one over; the ranges computed in the test.
   Then 60 starting spells on a 1d4: one line, and none about spells left.
7. *CF1: the open tab is `aria-current`, on every tab, and one only.*
8. *CF1: no two Master buttons share a name.*
9. `phone-check`: a toast after a shot at 320 and 375, by touch, isn't cut (`scrollWidth` against `clientWidth`), and the page doesn't widen.

## 11. Mutations

- Drop the "+" from `diceRange` (6 must fail on the Werewolf). Drop the starting spells check (6).
- Match a category's word anywhere, not from its start (2: search "un" and compare with `main`'s results).
- Put the ellipsis back (9). Set one of the four timers directly (5, the "new action" row). Hold on touch (5).
- Hold a toast with no button (5, the "Undone" row).

## 12. Steps

1. Tests 1 to 8, failing on `main`. 2. The words. 3. The rolls. 4. The toast: the wrap, then the hold. 5. The labels. 6. The tab and Master.
7. `phone-check`'s row. 8. Both themes at 320, 375 and 1280 in the dev preview, then close-out. Commit after each step; test as `CLAUDE.md` says.

## 13. Stop and ask

**Stop if** a word in §8 now hides a skill that `main` found by name, if a toast grows past three lines at 320 for a shot, or if a test breaks that
isn't here:

| Test in `engine.test.mjs` | Why it breaks |
|---|---|
| *SM5: the words find the skills* | It lists every search word in the data. Add §8's |
| *SM3: a step's points say they hold the lock* | It enters 5 on a 1d4 to leave 5 points over. Pick a roll the die can make, and spend down to 5 and 1 where it needs to. What it asserts stays |

**Traps:**
- A redraw replaces the toast's buttons while they have focus. Check for focus after the event, not during it.
- `:hover` sticks after a tap. Use the pointer's own events and its type.
- In jsdom nothing has a size: tests 3 and 9 check different things, and 3 alone doesn't prove PT57.

## 14. Close-out

- **`close-the-session`,** for this tier: `npm run bump -- 0.126.2`, `CHANGELOG.md`, `npm run changelog`, a row in `log/shipped.md`, a log entry, and §3's two
  decisions with their INDEX lines. Decision 107 is marked superseded in part. The six PT rows close in INDEX §2. This order moves to `archive/`.
- **`DESIGN.md`** says the undo toast is "one line". It isn't now: fix that sentence, and add that it waits.
- **Changelog:**
  - *The Sheet, Improved: Find a skill knows more everyday words, such as persuade, swim and first aid.*
  - *The Sheet, Improved: The weapons catalog finds pistols, guns, lasers and bombs by those words.*
  - *The Sheet, Improved: The boxes for damage taken and SAN lost now say what they are.*
  - *The Sheet, Fixed: On a phone, a message no longer cuts off its last words, such as the rounds you have left.*
  - *Shadows Character App, Improved: Undo stays on screen while your mouse or keyboard is on it.*
  - *Character Creation, Fixed: The Focus Stat and starting spells rolls only take a number the dice can make.*
  - *Shadows Character App, Fixed: A screen reader now hears which tab is open, and which spell each Master button is for.*
- **PR title:** `CF1: What the critiques found (PT56 to PT59, PT63, PT64; Decisions N, N+1)`. The body has *Where the order didn't fit*. *Not checked* says a
  screen reader, unless someone has tried one.

**Review checklist**
- Search all three skill lists and the catalog for thirty words of your own. Is any result misleading?
- Compare every one-letter to three-letter catalog search with `main`: did a common one fill with weapons that don't belong?
- Hold a toast with the mouse, then act again, open a dialog, press Undo, tab away. Does one ever stay for good with nothing on it?
- By touch at 320 and 375: fire, throw, take a hit, cast, end an encounter. Is a toast ever cut, and does a taller one cover what the player needs next?
- A GM's table: the same toast after a hit and after a refusal.
- Enter each roll low, high and empty for all three archetypes at all four Power Levels. Can you still leave the step, and does the lock wait?
- Open the HP popover near the bottom of a 360×640 screen. Does the taller row still fit?
- Break each guard in §11.

## 15. Handing it over

The two prompts in [`../../WORK-ORDERS.md`](../../WORK-ORDERS.md), with this order's path and §13's traps.
