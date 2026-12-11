# Work order AE3: the cast panel

**Plan:** [magic-glow-up](../magic-glow-up.md), session AE3. The plan's §2 *A cast's outcome*, its §1 (the player
rolls, the GM runs the Cascade, spells stay on Character), AEQ10's earlier answers, and the playtest's PT30, PT16 and
PT17 (`audits/2026-12-07_playtest-feedback-audit.md` §4).

**Status:** drafted 2026-12-10 by Claude (Opus), as orchestrator (AE2's reviewer). Ken answered AEQ25–AEQ35 the same day: **all Default**. **Approved by Ken 2026-12-10**, in the conductor session (each question put with its default; he picked the default for every one).
**Branch:** the builder's own, cut from `main`.
**Runs beside:** nothing. AE4 and AE5 can start once AE2 is in, but AE3 and AE5 both touch the Grimoire's card and
`sheet.js`'s magic, so build them one after the other.
**Tier:** Rule or shape. A new engine reader and writer, a new data key, a modal, a Main card and a popover. No saved-file
field moves.

**Carried over** from AE2 (PR #465), split as the review found them:
- **The order's misses:**
  - **The order specified the card's wording, "the floor is said after the sources", without thinking about
    Mastery.** Built that way, a Mastered TH 1 spell with a −1 read "TH 0: book 1, Focus −1, Mastered −1, held at 1".
    It says the number was held at 1, then shows 0. The fix round made it the order the numbers are worked out in:
    sources, then "held at", then Mastered. **This order names the order every line is said in** (§9), and it is the
    order the engine applies them.
  - **The read-once guard's regex was the order's**, and it missed a destructured read (`const { tn } = s`) and a
    bracket read (`s["th"]`). The review widened it. AE3 adds new readers of a spell's `tn` and `th` (§5), and each
    goes on its allowlist with its reason.
  - **The order didn't notice that gear's In use box shows only when `givesOf` words a grant** (`sheet.js:2593`), so
    gear carrying only a `spellMod` can't be switched on yet. That's AE4's, not this order's: AE3 doesn't touch gear.
- **The build's:**
  - **The decision was trimmed to fit the 350-word cap by dropping Touches names**, and the review put them back.
    Trim the prose, never the Touches line: it's what *Search before you propose* searches.
- **Ken's voice pass on AE2** (2026-12-10, on #465): the cast panel shows Charging as **"Charged 2 turns −2"**, built
  from the source's `amount` and the context's turns, and the Sovereign Soul as the target's state, **"Unwilling +5"**,
  never the engine's `from` text ("Charging", "Sovereign Soul").
- **Still true from AE1:**
  - **`commit()` can give the toast different words from the audit line (`opts.toast`) and can let it wrap
    (`opts.wrap`).** §9's *Where things land* table names both for Apply.
  - **A control listed for the seat sheet needs a seeded state in which it's drawn.** Example 12 seeds a Grimoire
    with a spell, so the seat's Cast button exists to be checked.
  - **Fill only the new entry's `Built` line.** After the PR-number commit, check that `git diff main --
    docs/SCHEMA.md` touches nothing above the new entry but its supersession marks.
  - **Re-run the full `npm run verify` after every fix**, not only the files you think moved.
  - **Ken's AE1 voice:** the amount after the word ("Success +1", "Rupture −1"). The cast panel's lines follow it.

**Pre-flight** on `33141e8` (`main` after #465). At that commit:
- **Versions:** app **0.93.0** (unreleased, with its `[Unreleased] — app 0.93.0` heading), game data **0.63**,
  character schema **0.37**.
- **Numbers taken:** the last decision is **339**, the last flag **F57**, and the last plan question **AEQ24**.
- **Main has no TOL tile.** The plan's AE3 row and PT17 say "Main's TOL tile", but `renderShMain` (`sheet.js:566`)
  draws Health, Pain, Sanity, Luck, SFR, the named pools, Çredits and CRANK, and no TOL. Checked in the dev preview with a
  locked Arcanist: the cards are Health, Pain, Sanity, Luck, Çredits and CRANK. The only TOL on Main is the header strip's
  pill, "TOL 1". Since Q10 (QQ54), that pill is a readout `div` (`vpillHtml(…)` with no `pop`, `sheet.js:373`), and
  `smoke-sheet-strip.test.mjs:219` pins it as one. **So AE3 builds the way in** (AEQ25).
- **Nothing resolves a cast.** `Engine.spellcraft`, `Engine.casting` and `Engine.applyCast` are `undefined`.
  - `Engine.cascade()` (`engine.js:4373`) takes a Cascade die and a degree. The sheet hasn't called it since Decision
    115. It stays the reader the conformance tests pin the tables through, and AE3 doesn't call it either.
- **TOL is a count of what's spent.** It is the Arcanist's `tol-spent` tracker (`shadows-data.js:2600`), with `max: "TOL"` and
  `overMax: "cascade"`. It's read by `Engine.panelTracker` and written only by `Engine.adjustPanelTracker`
  (`engine.js:4991`), which floors it at 0 and never caps it, so it can pass the max.
  - The strip works out what's left (`tolLeft`, `sheet.js:353`).
  - Trackers shows "TOL Spent 0 / 1", with the Cascade panel once it's past the max (`sheet.js:2011`).
  - The Custom archetype's **Uses magic** has its own `tol-spent` (`shadows-data.js:3634`), flagged F56, and **no
    Grimoire**. `grimoirePanelIds()` (`engine.js:4468`) finds only the Arcanist's.
- **Exhausted isn't computed anywhere.** It's the tracker's `atMax` text ("Exhausted. No Spellcraft until TOL is back
  above zero. An hour's rest restores 1."), shown when the count reaches the max.
- **AE1's and AE2's pieces are there to call:**
  - `Engine.countCast(ch, index, "success"|"rupture")` (`engine.js:4798`). A success on a full count is refused with
    "The count is full. Formalize it.", and a Rupture never goes below 0.
  - `Engine.spellNumbers(ch, ref, context)` takes `{ charged, soul }`. Firebolt, Charged 2 and Unwilling: TN 6, TH 7,
    with sources `charging −2 "Charging"` and `soul +5 "Sovereign Soul"`.
  - An own row `{ Spell Name:"Ember Lash", TN:"8", TH:"2", stage:"improvised", casts:3 }` reads TN 8, TH 2, `formalizing` 3 of
    20.
- **Holding is a press today.** The card's **Hold** button (`holdControlHtml`, `sheet.js:2978`) has the title
  "After the cast succeeds". `Engine.holdSpell` refuses past the Evocation rank.
- **The Activity Log refuses a no-op.** `Engine.recordAction` (`engine.js:6054`) returns `{ ok:false, noop:true }` when
  nothing in the character changed, and `commit()` then shows no toast. A cast that moves nothing writes nothing
  (AEQ29).
- **Take a hit is the pattern** (`openHitModal`, `sheet.js:4212`; Q10, PT26):
  - the form lives in `S.hit`, with an `owner`;
  - ×, Esc and the backdrop keep a touched draft (`kept`);
  - **Cancel** drops it, and **Start over** clears it in place;
  - **Apply** is one `commit("damage", …, { wrap:true })` and closes.
- **The seat sheet** (`drawReadOnly`, `gm.js:5009`) draws the Character tab and then `inertSheet` disables every
  button that isn't in `RO_READERS`. A Cast button would be drawn disabled.
- **The mirror** (0480, *Casting a Spell* and *Tolerance & Exhaustion*):
  - Hits are dice ≥ TN, and Duds are 1s. A 10 is a Hit and explodes into another die, and Duds cancel Hits.
  - Overflow is net > TH, Manifest is net = TH, and Fizzle is short with Duds not exceeding Hits. Rupture is Duds
    exceeding Hits, with degree Duds − Hits. Cascade is a Rupture that takes TOL below zero.
  - "Each net Hit above TH generates +1x. Each explosion … generates an additional +1x."
  - Example 1: TN 8, TH 2, roll 10, 8, 8, 3, 1, then 9: net 3, **Overflow 1 plus 1x, total 2x**. Example 2: 9, 3, 2, 1, 1:
    **Rupture 1**, TOL −1.
  - TH 0 (the callout): no roll, no Rupture, no Overflow, and it works while Exhausted.
  - Formalizing: "successful" casts count, and a Rupture sets the count back 1.

---

## 1. Goal and Done when

A caster records a cast the way Take a hit records a hit. They roll their own dice, type what they read, see the
outcome, and **Apply** spends the TOL, moves an Improvised spell's count and holds a Concentration spell, all in one
undoable change. A Cascade goes on into the GM's instruction in the same dialog.

Done when:
- **Every book spell's open card and every own row has Cast**, except a spell that needs no roll (TH 0). It opens the cast
  panel for that spell.
- **Main has a TOL card**, and the strip's TOL pill opens the same popover, with **Cast a spell** for a character who
  keeps a Grimoire. It opens the panel on **Something else**, typed TN and TH, or on a spell picked from the Grimoire.
- **The panel takes turns Charged, the target's Soul, Hits, Duds and 10s.** It shows the spell's numbers as AE2's
  reader gives them, live, and the outcome as `Engine.spellcraft` gives it:
  - net Hits against TH;
  - Overflow, Manifest, Fizzle, Rupture or Cascade;
  - the X total;
  - TOL before and after.
- **Apply is one commit:** TOL Spent rises by a Rupture's degree, an Improvised row's count moves (success +1, Rupture
  −1, Fizzle nothing), and a ticked Hold holds the spell. One Undo takes it all back.
- **A Cascade keeps the dialog open** on the GM's instruction, with the degree filled in, and **Record what your GM tells
  you** opens Decision 115's picker.
- **Exhausted disables Cast and says why on the page.** TOL at 0 or below means Exhausted. A spell that needs no roll has no
  Cast (AEQ35): it simply works, even while Exhausted.
- **Only a character with a Grimoire can cast** (AEQ10: Arcanist only until F56). That's read from the data, not
  an archetype id.
- **Nothing new is stored.**

## 2. Tier, versions, numbers

- **Tier:** Rule or shape.
- **App** 0.93.0 → **0.94.0**: a minor, a capability. 0.93.0 is unreleased, so take the next minor over whatever
  `[Unreleased]` says when you build (`npm run bump`).
- **Game data: no bump** (Decision 68). The new key `spellcraftRules.overflowX` changes no number a character shows
  today. Nothing has computed an X before.
- **Character schema: no bump.** Charged, the Soul and the roll are context for one cast, never stored (constraint 7).
- **Decision N:** the next free number on `origin/main` when built (339 is the last at the pre-flight). **No flag.**
  The book states the roll, the outcomes, TOL and the Cascade, and the X for a 10 on a Manifest is AEQ27's answer, put in
  the data for AE7 to switch.

## 3. Decisions

Paste into `SCHEMA.md` §4 with N filled, and add its INDEX §3 line under *Sheet & play tracking*, after 339. **Keep the
Touches line whole** if you trim to the cap (*Carried over*).

```
N. **A cast is recorded, never rolled: the cast panel takes the counts a player read, `Engine.spellcraft` says the outcome, and Apply spends the TOL, moves the count and holds the spell in one commit.**
     *2026-12-10 · Ken + Claude · Touches: Engine.spellcraft, Engine.casting, Engine.applyCast, spellcraftRules.overflowX, outcomes, X, tens, bonus Hits, Exhausted, tol-spent, adjustPanelTracker, countCast, holdSpell, Cast, Something else, the cast panel, Main's TOL card, the TOL popover, the strip's TOL pill, cardsAfterLuck, cascadePanelHtml, PT30, PT16, PT17, AEQ25–AEQ35, AE3*
     - **Decided:** Cast on a spell that needs a roll, or Cast a spell from the TOL popover (Main's new card and the strip's pill), opens one dialog: turns Charged, the target's Soul, Hits, Duds and 10s. `Engine.spellcraft` reads AE2's numbers: bonus Hits count as Hits; Duds past them are a Rupture of that degree; X is each net Hit past TH plus each 10 while the spell works (`overflowX`). Apply is one commit: TOL Spent by the degree, an Improvised count, a ticked Hold. A Cascade stays in the dialog on 115's instruction. Exhausted (TOL 0 or less) disables Cast and says why. Only a character with a Grimoire casts.
     - **Why:** PT30: the playtest had nowhere to put a cast. The player rolls (11) and the GM runs the Cascade (115), so the panel only records. One commit is how a hit undoes (99).
     - **Rejected:**
       - Rolling in the app: Decision 11.
       - A stored cast log: nothing would read it.
       - Spells on Main: Decision 158; Main gets a way in.
       - Casting for Custom's Uses magic: F56 is open.
     - **Replaces:** nothing. Extends 115 (the degree), 224 (a hold on Apply), 335 (TOL's pill opens a popover), 338 (the count on Apply) and 339 (a context).
     - **Revisit if:** AE7 moves explosions past TH, or F56 is ruled.
     - **Built:** app 0.94.0, no game-data or schema move, PR #…, log 2026-12-…
```

**Search done** (`CLAUDE.md`, *Decisions*). Touches lines and text, searched for TOL Spent, `tol-spent`, Cascade, Exhausted,
Rupture, Overflow, Manifest, `countCast`, Hold, `heldSpells`, the strip, `vpill`, Main's cards, `cond`, Take a hit and
`commit`:
- **11:** the player rolls. Respected.
- **99:** a hit is one commit. Modelled on it.
- **106** and **115:** the Cascade's tables, and the GM runs it. Extended: the instruction now names the degree.
- **158:** spells on Character. Respected: Main gets a card, not a spell list.
- **214:** the last odd card takes the whole row. The TOL card counts in `cardsAfterLuck`.
- **224:** holding is a press. Extended: a ticked Hold on Apply.
- **225** and **315:** a tracker's spend and the Cascade once past the max. Untouched: Apply writes through
  `adjustPanelTracker`, and the TOL tracker has no `turnCap`.
- **313:** a named pool's card and popover. The TOL card is drawn the same way.
- **335:** each strip pill opens its card's popover. Extended: TOL now does too (QQ54 made it a readout only because it had
  nothing to open).
- **338:** `countCast`. Extended: its first caller.
- **339:** `spellNumbers`. Extended: the first caller with a context.

## 4. Questions for Ken

Ken, 2026-12-10: **all Default.**

| # | Question | Default |
|---|---|---|
| AEQ25 | **Main has no TOL tile** (pre-flight). Where does Main's way in go? | **A TOL card on Main for every caster** (the `overMax: "cascade"` tracker): after Luck and before SFR, "TOL 1/1", danger below zero, "Exhausted" in its meta at 0 or below. It opens a **TOL popover** like SFR's: what's left, the TOL Spent − and +, and **Cast a spell** for a character with a Grimoire. **The strip's TOL pill opens the same popover**, as every other pill does (Decision 335). **Alternative:** no card. Only the pill opens the popover, and Main stays as it is |
| AEQ26 | PT16: "TOL 1" in the strip beside "TOL Spent 0 / 1" on Trackers | **Say both where both show.** The new card, the popover and the panel say what's **left** ("TOL 1 / 1"). Trackers keeps **TOL Spent** (its − and + are spends, and its log line "TOL Spent +2" reads right), and its line under the count says "1 of 1 TOL left". **Alternative:** Trackers counts down too (`counts: "down"`, titled TOL). But a spend would then log "TOL +2", as SFR's does today, which reads as a gain |
| AEQ27 | A 10 when the spell only Manifests | **It adds its 1x whenever the spell works** (Manifest or Overflow). The mirror says "each explosion generates an additional +1x". The outcome is still called Manifest, with its X beside it. It's data (`overflowX.tensWhen: "works"`), so AE7's "explosions only past TH" is one value. **Alternative:** a 10 adds X only on an Overflow |
| AEQ28 | Bonus Hits (a `spellMod` on `hits`, AEQ22) against Duds | **They count as Hits everywhere**, so they can stop a Rupture. Aid +3 with 0 Hits and 2 Duds is net 1, not a Rupture. **Alternative:** they add to net Hits only after the Rupture test |
| AEQ29 | A cast that moves nothing (a Known spell's Fizzle, Manifest or Overflow, with no Hold) | **Nothing is written, and no Activity Log line.** The footer's button reads **Done**, not Apply, and closes. The panel has already said the outcome. **Alternative:** store a cast log so every cast has a line. That's a schema bump, and nothing would read it |
| AEQ30 | A Concentration spell that works | **A Hold tick in the panel**, ticked when the spell can be held (`holdCheck`). If it can't be, it's unticked and disabled, with the engine's reason beside it. Apply holds it in the same commit. **Alternative:** no tick. The card's Hold stays the only way |
| AEQ31 | The Sovereign Soul control | **On every cast**, as a choice of four: **Not into anyone** (the default, no change), **Willing and conscious**, **Unconscious ally +1** and **Unwilling +5** (Ken's words). The book defines it by the target, which no spell's data names. **Alternative:** only on Matter, Mind and Soul spells |
| AEQ32 | Charging | **A turns choice from 0 to `maxTurns`** (3), default 0. The TN moves as it changes, and the numbers line says "Charged 2 turns −2". The panel records a finished charge; holding a charge across turns isn't tracked. **Alternative:** no Charging until AE7 settles its cap (AEQ13) |
| AEQ33 | What's typed when the panel closes | **As Take a hit** (Q10): ×, Esc and the backdrop keep a touched draft for that spell, and **Cancel** drops it. Opening Cast on another spell starts fresh. A kept draft says "Still here from before." with **Start over**. **Alternative:** every close drops it |
| AEQ34 | Counts that can't come from the pool (more Hits and Duds than the dice plus the 10s, or more 10s than Hits) | **More 10s than Hits is refused**, since a 10 is a Hit, and the field says so. **More dice than the pool is a note, never a block**: "That's more dice than your pool of 3 and its 10s." The GM may have added dice. **Alternative:** no check |
| AEQ35 | A spell that needs no roll (TH 0) | **No Cast on its card.** The summary already says "No roll", and there's nothing to record. **Alternative:** Cast opens a panel that says "No roll: it works." with Done |

## 5. The assumption sweep

Each row was found by grepping its readers at `33141e8`.

| What | Today (where) | After |
|---|---|---|
| A cast's outcome | Nothing computes one | `Engine.spellcraft(ch, numbers, roll)` (§8) |
| Who can cast | Nothing; the Grimoire just renders | `Engine.casting(ch)`: a Grimoire panel and an `overMax:"cascade"` tracker, TOL left above 0 |
| TOL Spent | Read by `panelTracker`, written by `adjustPanelTracker` (`engine.js:4991`), by the Trackers row and the SFR-style control | Also written by `applyCast`, through `adjustPanelTracker`, never directly |
| TOL left | `tolLeft` (`sheet.js:353`), the strip pill only | Read by the strip, the new Main card, the popover and the panel. **One helper**: `Engine.casting(ch).tol`. `tolLeft` reads it or goes |
| The strip's TOL pill | A readout `div` (`sheet.js:373`); `smoke-sheet-strip.test.mjs:219` pins it | A button with `data-vpop="tol"` (AEQ25). **That test is rewritten**, not deleted: TOL now opens a popover, and the readout check moves to SFR if SFR is still one |
| Main's cards | No TOL (`sheet.js:566`); `cardsAfterLuck` counts SFR, Çredits, CRANK and pools for the odd "alone" card (Decision 214) | A TOL card after Luck. **It counts in `cardsAfterLuck`**, or the alone card lands on the wrong one. `build.test.mjs:513` tests the CSS, not the count. Add a count case |
| `vitalPopover` | No `"tol"` key (`sheet.js:1861`); `refreshPopover` redraws by key | A `"tol"` key: what's left, `trkControlHtml` for the tracker, and Cast a spell |
| The vitals panel (pinned from 1280px) | `vrow("TOL", der.TOL)` (`sheet.js:438`): TOL's **max**, a derived stat | Unchanged. It's the Stat. AEQ26's "left" words don't go there |
| The Trackers TOL card | "TOL Spent 0 / 1", with `note` or `atMax` under it (`sheet.js:2005`) | Adds "1 of 1 TOL left" (AEQ26). The Cascade panel under it is unchanged |
| `cascadePanelHtml` | Generic: "add your Rupture's degree" (`sheet.js:1038`) | Takes an optional degree. The cast dialog's Cascade step says "Roll a d10, add 3 (your Rupture), and tell your GM the total." Trackers' panel keeps the generic words |
| The Aberration picker | `openAberrationPicker("cascade")`, `returnTo` its own button | Opened from the cast dialog's Cascade step. It replaces the dialog (one modal at a time, `openModal`); focus returns to the TOL card's or the spell's Cast |
| `countCast` | Called only by the own row's Success +1 and Rupture −1 (AE1) | Also by `applyCast`. A success on a full count is not a refusal of the cast: the panel says "The count is full. Formalize it." and Apply moves the rest |
| `holdSpell` | The card's Hold (`sheet.js:2982`) | Also by `applyCast` when ticked (AEQ30) |
| `spellNumbers` | No caller with a context | The panel's every redraw, with `{ charged, soul }` |
| The read-once guard (`engine.test.mjs`, AE2) | Allowlist of (file, function) | **New readers of `.tn`/`.th`:** `spellcraft` (the reader's result), the panel's builder in `sheet.js`. Each is argued into the list in the PR |
| Decision 135's guard | No archetype or discipline id in `src/` | Respected: "has a Grimoire" is a panel `type`, and the TOL tracker is `overMax:"cascade"` |
| Decision 135's key guard | Every data key is read | `overflowX`'s keys are read by `spellcraft` |
| `recordAction` | Refuses a no-op (`engine.js:6057`) | A cast that moves nothing never reaches it (AEQ29): the button is Done |
| The seat sheet | `drawReadOnly` and `inertSheet` (`gm.js:5009`) | Cast and the TOL card are drawn **disabled**. No dialog opens from a seat |
| Print | `pArchetypePage` doesn't draw the Grimoire; the front page shows TOL as a Stat (`sheet.js:3359`) | Nothing |
| `migrate()` | Doesn't read any of this | Unchanged. Nothing is stored |
| Motion (Decision 316) | Counts HP, SAN, LUCK, SFR, pools and Çredits | **Not TOL** in this order (§7). The new card's number is plain text |

**What text points at this?** I grepped `src/` and the data for "TOL Spent", "Exhausted", "Rupture", "Cascade",
"Hold" and "After the cast succeeds". The hits:
- The `tol-spent` panel's `note` ("Every Rupture spends TOL equal to its degree: Duds minus Hits."). Still true.
- Its `atMax`. That's the Exhausted reason the panel shows (§9).
- The Hold button's title, "After the cast succeeds". Still true, and the panel's tick is the other way to do it.
- `cascadePanelHtml`'s instruction. It gets a degree in the dialog only.
- The Custom `tol-spent` note ("whether a spend sets one off is your GM's call"). Still true: Custom has no Cast.

None needs rewording except Trackers' added line (AEQ26).

## 6. Read first

- **`CLAUDE.md`:** constraints 5, 7 and 8, *Versions* (Decision 68), *Change tiers*.
- **`SCHEMA.md` §4:** Decisions **11**, **99**, **115**, **158**, **214**, **224**, **315**, **335**, **338** and
  **339**.
- **`engine.js`:**
  - `spellNumbers`, `castingPool`, `spellRoll`, `heldSpells`, `holdCheck`, `holdSpell`;
  - `formalizing`, `countCast`;
  - `panelTracker`, `adjustPanelTracker`, `archPanels`, `grimoirePanel`, `recordAction`.
- **`sheet.js`:**
  - `openHitModal` and `bindHitModal` (the pattern);
  - `vitalPopover` and `refreshPopover`;
  - `renderShMain`'s `cond`, `vpillHtml`, `sheetStripHtml`, `tolLeft`;
  - `grimoireHtml`, `holdControlHtml`, `ownProgressHtml`;
  - `cascadePanelHtml`, `openAberrationPicker`.
- **`shared.js`:** `commit` (`opts.toast`, `opts.wrap`), `openModal`, `closeModal`.
- **`gm.js`:** `drawReadOnly`, `inertSheet`, `RO_READERS`.
- **Tests to model:**
  - `smoke-sheet-play-hits.test.mjs`, Take a hit's draft and Apply tests, and "TOL Spent past TOL opens the
    Cascade panel" (`:580`);
  - `smoke-sheet-strip.test.mjs:219` (the readout pin you rewrite);
  - `rules.test.mjs`'s 0480 tests (a mirror's worked example);
  - AE2's read-once guard in `engine.test.mjs`.

## 7. Out of scope

- **Rolling anything** (Decision 11), and the Cascade's die (Decision 115).
- **`Engine.spAmounts` learning X** (AE7). The panel shows the X total and the spell's own Overflow lines.
- **Explosions only past TH** and TN −1 (AE7's data).
- **The Custom archetype's casting** (F56).
- **Bound's Cosmic Intervention and Aid +3** (AE5). AEQ28's rule is how Aid will add.
- **Mastering own spells** (AEQ23 → AE5).
- **The improvised builder** (AE6). Something else takes typed numbers only.
- **Prepared magic**: Enchantment and Alchemy's time and charges (AE8). The panel casts the spell's default form, as the card's
  roll line does.
- **Motion on TOL** (Decision 316's beats). Ask for it as a wish if the card wants it.
- **Gear's In use box for a `spellMod`-only item** (AE4).
- **A stored cast log** (AEQ29).

## 8. The shapes

**Data** (`spellcraftRules`):

```json
"overflowX": { "perHit": 1, "perTen": 1, "tensWhen": "works" }
```

`tensWhen` is `"works"` (Manifest or Overflow, the mirror) or `"pastTH"` (Overflow only, AE7's switch). The data's
comment over `spellcraftRules` gains a clause for it.

**Engine** (total: bad input gives `null` or `{ ok:false, why }`, never a throw):

- **`Engine.casting(ch)`**: `null` for a character with no Grimoire panel or no `overMax:"cascade"` tracker. Otherwise
  `{ panelId, tol: { max, spent, left }, exhausted, can, why }`.
  - `exhausted` is `left <= 0`.
  - `can` is `!exhausted`. `why` is the tracker's `atMax` text when it can't.
- **`Engine.spellcraft(ch, numbers, roll)`**: pure.
  - `numbers` is a `spellNumbers` result, and `roll` is `{ hits, duds, tens }`.
  - Each count is a whole number from 0. A string of digits reads as its number.
  - It returns `{ ok:false, why }` for:
    - a count that isn't a whole number ("Hits, Duds and 10s are whole numbers.");
    - `tens > hits` ("A 10 is a Hit, so there can't be more 10s than Hits.");
    - `numbers.th` null ("Give it a TH to cast it.");
    - `numbers.th === 0` ("No roll: it simply works.").
  - Otherwise it returns `{ ok:true, hits, bonus, duds, tens, net, th, outcome, works, x, degree, tol, note }`:
    - `bonus = numbers.hits`, and `net = hits + bonus − duds`.
    - `outcome`:
      - `"rupture"` when `duds > hits + bonus`, with `degree = duds − hits − bonus`;
      - else `"overflow"` when `net > th`;
      - else `"manifest"` when `net === th`;
      - else `"fizzle"`.
      - A Rupture becomes `"cascade"` when `tol.after < 0`.
    - `works` is Overflow or Manifest.
    - `x`:
      - Overflow: `(net − th) × perHit + tens × perTen`.
      - Manifest: `tens × perTen` when `tensWhen` is `"works"`, else 0.
      - Otherwise 0.
      - With no `overflowX` data, `perHit` and `perTen` are 1 and `tensWhen` is `"works"`.
    - `tol`: `{ before, after }` from `casting(ch)`, where `after = before − degree`. It's `null` when `casting` is.
    - `note` is AEQ34's text when `hits + duds > pool + tens`, else `""`.
- **`Engine.applyCast(ch, ref, context, roll, opts)`**: the writer.
  - `ref` is `spellNumbers`' (`{ index }` or `{ tn, th, stage }`). `opts` is `{ hold }`.
  - It re-reads `spellNumbers(ch, ref, context)` and `spellcraft`, and refuses what they refuse. It refuses while
    `casting(ch).can` is false.
  - Then it writes, in this order:
    1. `adjustPanelTracker(ch, panelId, degree)` when there's a degree;
    2. for an own Improvised row, `countCast(ch, index, "success")` when it works, or `"rupture"` on a Rupture or Cascade.
       A full count's refusal is kept as `countNote` and doesn't refuse the cast;
    3. `holdSpell` when `opts.hold` and it works and `holdCheck` is ok.
  - It returns `{ ok, outcome, degree, x, changed, count: { casts, goal } | null, countNote, held, name }`.
    `changed` is whether anything was written.
  - `name` is the spell's name, the own row's name, or "Something else".
- Export the three beside `spellNumbers`. Add `casting` and `spellcraft` to `engine.test.mjs:746`'s list of readers.

**UI state:** `S.cast = { owner, ref, charged, soul, hits, duds, tens, hold, tn, th, kept }`. Nothing reaches the
character until Apply.

## 9. The UI

**Ways in**
- **Cast** on a book spell's open card, in its `trk-actions` beside Master and Remove. It's not in the summary: a
  spell is read before it's cast. It isn't drawn for a no-roll spell (AEQ35).
- **Cast** on an own row's folded line, beside Edit, with `aria-label="Cast <name>"`.
- **Cast a spell** in the TOL popover (AEQ25). It opens the panel with a **Spell** choice listing the Grimoire's
  castable rows, then **Something else**, which shows TN and TH fields.
- While `casting(ch).can` is false, **every Cast is disabled and says why on the page**, beside it: "Exhausted: no
  Spellcraft until TOL is back above zero." That's the `atMax` text. A disabled title alone isn't enough (Ken,
  2026-11-05).

**The panel** (a modal, `openModal`, titled "Cast <name>"), top to bottom:
1. The roll line, live: "Roll 3d10 · TN 6 · need 2". It's the card's `spellRollHtml` words, from the numbers with
   context.
2. The numbers line, live, when anything moved them. It says each source in the order the reader applies it, then "held at", then Mastered:
   - "TN 6: book 8, Charged 2 turns −2";
   - "TH 7: book 2, Unwilling +5";
   - "TH 0: book 1, Focus −1, held at 1, Mastered −1".

   Charging and the Soul take Ken's words (*Carried over*), not `from`. Everything else is AE2's `spellNumbersHtml`,
   which this extends rather than copies.
3. **Charged** (0–3, AEQ32) and **Target** (AEQ31).
4. **Hits**, **Duds** and **10s**: numeric fields (`inputmode="numeric"`), redrawing as typed, as Take a hit's do.
5. The outcome, once Hits and Duds hold numbers:
   - "Net 3 against TH 2: **Overflow, 2x**". The card's Overflow lines sit below it, read-only.
   - "Net 2 against TH 2: **Manifest**". With a 10 and `tensWhen: "works"`: "**Manifest, 1x** from the 10".
   - "Net 1 against TH 2: **Fizzle**. Nothing happens, and nothing is owed."
   - "**Rupture 2**: TOL 3 → 1."
   - "**Rupture 3**: TOL 1 → −2. **A Cascade follows.**"
   - AEQ34's note, when it applies.
6. For an own Improvised row: "Ember Lash: 4 of 20 after this". On a Rupture it's "2 of 20 after this". On a Fizzle,
   "stays at 3 of 20". On a full count, "The count is full. Formalize it."
7. **Hold it** (AEQ30), for a Concentration spell that works.

**The footer:** Cancel, then **Apply** (or **Done**, AEQ29). Apply is disabled until Hits and Duds hold numbers, and
the footer says why.

**Where things land**

| Press | What's written | Audit line (`commit` kind `"cast"`) | Toast | Focus after |
|---|---|---|---|---|
| Apply, Rupture | TOL Spent + degree; an own row's count −1 | "Firebolt: Rupture 2 · TOL −2" | same, `wrap:true` | Back to the Cast that opened it (`returnTo`); the dialog closes |
| Apply, works, with a count or a Hold | The count +1; the hold | "Ember Lash: Manifest · 4 of 20" / "Fog Shroud: Overflow 1x · held" | same, `wrap:true` | Back to Cast |
| Apply, Cascade | TOL Spent + degree past the max; the count −1 | "Firebolt: Cascade (Rupture 3) · TOL −3" | same, `wrap:true` | **The dialog stays open** on the Cascade step: Decision 115's instruction with the degree, **Record what your GM tells you** (focused) and **Done** |
| Done (nothing moves) | Nothing | None | None | Back to Cast |
| Record what your GM tells you | Decision 115's picker replaces the dialog; its pick is its own commit | "Cascade: Agonized (temporary)" (unchanged) | unchanged | Its own `returnTo` |
| Cancel | Nothing; the draft is dropped | None | None | Back to Cast |
| ×, Esc, backdrop | Nothing; a touched draft is kept (AEQ33) | None | None | Back to Cast |

The strip, Main's card, the popover and Trackers all redraw from the character, so they show the new TOL. One Undo
takes back the TOL, the count and the hold together.

**The TOL card and popover** (AEQ25):
- The card is `cond("tol", "TOL", …, left + "/" + max, meta, meter, "", "tol")`. Its meta is "Exhausted" at 0 or below,
  and it's in the danger colour below zero.
- The popover holds the count, `trkControlHtml(panelId, title, false)`, **Cast a spell** (or the Exhausted line), and
  **TOL Spent on Trackers**.
- The strip's pill passes `pop: "tol"` to `vpillHtml`.

**Trackers** (AEQ26): under the count, "1 of 1 TOL left".

**The seat sheet:** everything is drawn and disabled by `inertSheet`. No new `RO_READERS` entry.

**Copy for the voice pass.** Paste each into the PR as it renders:
- "Cast", "Cast a spell", "Something else", "Charged", "Target", "Not into anyone", "Willing and conscious",
  "Unconscious ally +1", "Unwilling +5", "Hits", "Duds", "10s";
- every outcome line in 5, and the count lines in 6;
- "Hold it", "Done", and the Exhausted line;
- the AEQ34 note;
- the audit lines, and "1 of 1 TOL left".

## 10. Worked examples, as named tests

Write these first and show each failing on `main`, or say why it already passes.

1. `tests/rules.test.mjs`, **"AE3: 0480's two worked casts read as the book says"**. It reads the *Reading a Spellcraft
   Roll* callout from the mirror and checks that its numbers are still there ("Net Hits now 4 − 1 = 3", "Rupture 1").
   - Example 1: TN 8, TH 2, `{ hits:4, duds:1, tens:1 }` → `net 3`, `"overflow"`, `x 2`.
   - Example 2: `{ hits:1, duds:2, tens:0 }` → `"rupture"`, `degree 1`, TOL −1.
2. `tests/engine.test.mjs`, **"AE3: every outcome, from a Rupture to an Overflow"**. TN 8 and TH 2, on a character with TOL
   3:
   - `{1,2,0}` Rupture 1, TOL 3 → 2;
   - `{0,0,0}` Fizzle;
   - `{2,0,0}` Manifest, x 0;
   - `{2,0,1}` Manifest, x 1, and x 0 with `tensWhen:"pastTH"`;
   - `{4,1,1}` Overflow, x 2;
   - `{1,1,0}` Fizzle (Duds don't exceed Hits).
3. `tests/engine.test.mjs`, **"AE3: a Rupture past TOL is a Cascade"**. TOL 1 left, `{0,3,0}`: degree 3, `"cascade"`,
   `tol.after −2`. With TOL 3: `"rupture"`, after 0, and `casting` then reads Exhausted.
4. `tests/engine.test.mjs`, **"AE3: Exhausted can't cast, and says why"**. TOL Spent = max:
   - `casting(ch).can === false`, and `why` is the `atMax` text;
   - `applyCast` refuses and writes nothing.
5. `tests/engine.test.mjs`, **"AE3: bonus Hits count as Hits (AEQ28)"**. A fixture trait `{ to:"hits", amount:3 }`:
   - `{0,2,0}` → net 1, Fizzle against TH 2, not a Rupture;
   - `{0,4,0}` → Rupture 1.
6. `tests/engine.test.mjs`, **"AE3: Apply is one write of TOL, the count and the hold"**:
   - Ember Lash (own, Improvised, 3 of 20), works → 4. Rupture → 2, plus TOL. Fizzle → 3, nothing written
     (`changed:false`).
   - A full count that works: `countNote` is "The count is full. Formalize it.", and the cast isn't refused.
   - Fog Shroud with `hold:true`, works → held. Past the Evocation cap → not held, with `held:false`.
7. `tests/engine.test.mjs`, **"AE3: Charging and the Soul reach the outcome"**. Firebolt `{ charged:2, soul:"unwilling" }`
   → TN 6, TH 7. `{7,0,0}` Manifest, `{6,0,0}` Fizzle.
8. `tests/engine.test.mjs`, **"AE3: Something else casts typed numbers"**. `{ tn:9, th:3, stage:"improvised" }` with
   `{3,0,0}` → Manifest, and `applyCast` writes no count. `{ th:0 }` → "No roll: it simply works." `{ tn:"x" }` → `th`
   null → "Give it a TH to cast it."
9. `tests/smoke-sheet-play-hits.test.mjs`, **"AE3: Cast records a Rupture: TOL, the log and one Undo"**:
   - open Firebolt's card and press Cast;
   - type Hits 1 and Duds 3;
   - the outcome reads "Rupture 2: TOL 3 → 1";
   - Apply: TOL Spent +2, and the audit line is "Firebolt: Rupture 2 · TOL −2";
   - focus is back on Cast;
   - Undo puts TOL back.
10. `tests/smoke-sheet-play-hits.test.mjs`, **"AE3: a Cascade stays in the dialog on the GM's instruction"**:
    - with TOL 1, a Rupture 3: Apply, and the dialog says "add 3", with **Record what your GM tells you** focused;
    - press it: the picker opens, and a pick is its own commit;
    - Trackers shows the Cascade panel.
11. `tests/smoke-sheet-skills-grid.test.mjs`, **"AE3: Main's TOL card and the strip's pill open the TOL popover, and
    Exhausted disables Cast with words"**:
    - the card reads "1/1" and the pill is a button;
    - both open one popover with Cast a spell;
    - at TOL 0 the card says Exhausted, every Cast is disabled, and the line beside it is the `atMax` text;
    - a Mastered TH 0 spell has no Cast.
12. `tests/smoke-table-sheet.test.mjs`, **"AE3: the seat sheet draws Cast disabled"**. Seed the seat's Arcanist with
    Firebolt, **open its card**, and check that Cast is there and disabled. On Main, the TOL card is there and opens
    nothing.
13. `tests/smoke-sheet-play-hits.test.mjs`, **"AE3: a kept draft and Start over"** (AEQ33):
    - type Hits 2 and press ×: Cast again reads "Still here from before." with Hits 2;
    - Start over clears it, and Cancel drops it;
    - Cast on another spell is fresh.

## 11. Tests beyond the examples

- **Totality:**
  - `casting`, `spellcraft` and `applyCast` on `{}`, `null`, a non-caster, and a Custom with Uses magic (`casting`
    gives `null`: no Grimoire);
  - `roll` of `{ hits:-1 }`, `{ hits:1.5 }`, `{ hits:"2" }` (reads as 2), `{ tens:3, hits:1 }`;
  - `context` junk, as AE2's.

  Each returns `null` or `{ ok:false }`, and never throws.
- **Data:** `overflowX`'s keys are read (Decision 135's key guard). `tensWhen` other than its two values reads as `"works"`.
- **The read-once guard:** each new `.tn`/`.th` reader is in its allowlist with its reason.
- **Decision 214:** with SFR, Çredits and TOL (an odd count), the alone card is the right one.
- **Voice:** every new string passes `voice.test.mjs`. No flag id, decision number or "TBD".
- **Mutation-test each, and name the test that kills it:**
  - the Rupture test `duds > hits + bonus` made `>=`, killed by example 2 (`{1,1,0}`);
  - bonus Hits left out of the Rupture test, killed by example 5;
  - the Cascade's `after < 0` made `<= 0`, killed by example 3;
  - `tensWhen` ignored, killed by example 2;
  - the Exhausted gate in `applyCast` dropped, killed by example 4;
  - Apply as two commits, killed by example 9's one Undo;
  - the TOL card left out of `cardsAfterLuck`, killed by the 214 test.

## 12. Steps

1. `git submodule update --init private`, then `npm run test:fast` for the baseline.
2. Write examples 1–8, and show them failing. Add `overflowX`, `casting`, `spellcraft` and `applyCast`. Run `test:fast`.
3. Write examples 9–13, and show them failing.
   - Build the TOL card, the popover and the pill, then Cast and the panel, then the Cascade step. Rewrite
     `smoke-sheet-strip.test.mjs:219`.
   - Run `test:fast`, then `test:sheet` and `test:table`.
4. Write the §11 tests and do the mutation runs.
5. Bump the app (`npm run bump`). Add the CHANGELOG lines, run `npm run changelog`, and paste the decision and its INDEX
   line (Touches whole).
6. Check it in the dev preview (`shadows-dev-preview`).
   - Seed a locked Arcanist (memory note: `shadows.active.v1`, then Open sheet) with TOL 3, Evocation 2, Firebolt, a
     Mastered Dart, Fog Shroud and an own Improvised Ember Lash at 3 of 20.
   - Cast each.
   - Run a Rupture to a Cascade, then Exhausted.
   - Check the panel and Main's card at 1280px and 375px: `scrollWidth` against `clientWidth`, and the footer's
     buttons in view.
7. Run the full `npm run verify`. Open the PR.

## 13. Stop and ask

- **Stop** if:
  - the mirror's worked examples don't read as §10's example 1 says (the book moved);
  - anything needs an archetype or discipline id in code;
  - a reader you find draws TOL left that §5 doesn't list (a fourth twin: it needs the same words);
  - Apply can't be one commit (for example, the picker has to write inside it).
- **Not a stop:**
  - the version literals the bump moves;
  - `smoke-sheet-strip.test.mjs:219`'s readout pin (rewrite it, §5);
  - the read-once guard asking for the new readers;
  - `docs.test.mjs` asking for the decision's INDEX line;
  - the key guard asking about `overflowX` before `spellcraft` reads it.

## 14. Close-out

- `close-the-session` for **Rule or shape**:
  - **STATE:** the magic row says AE3 is built. AE4 and AE5 are next and can run beside each other, as the plan says.
  - **Logs:** a log entry in `docs/log/2026.md`, and a row in `docs/log/shipped.md`.
  - **The plan:** its AE3 row is marked built, with its PR, and its §6 gains AEQ25–AEQ35 with their answers. The AE3 row's
    "Main's TOL tile" becomes "Main's TOL card".
  - **INDEX:** the decision's line, the plan line's AE3, and PT30, PT16 and PT17 closed in §2.
- **CHANGELOG** (player voice, for the voice pass):
  - "**Cast a spell from the sheet.** Press Cast, type the Hits, Duds and 10s you rolled, and the sheet tells you what
    happened. Apply spends the TOL, moves an improvised spell's count and holds a Concentration spell, and one Undo
    takes it back."
  - "**TOL has a card on Main**, and the TOL in the header opens it."
- **PR title:** `AE3: the cast panel (Decision N)`. The body follows the template, with **Where the order didn't
  fit**, the guard's new allowlist entries, and every new string as it renders.
- **Review checklist:**
  - Do 0480's two worked examples read as the book says, from the mirror?
  - Is Apply one commit, and does one Undo take back the TOL, the count and the hold?
  - Does a Rupture past TOL keep the dialog on the Cascade, with the degree, and does the picker still work?
  - Is Exhausted said on the page beside every Cast, and does a TH 0 spell have none?
  - Do the strip's pill and Main's card open one popover, and does the alone card still land right?
  - Is anything stored that wasn't (a `migrate()` round trip on a character after a cast)?
  - Is the numbers line said in the order applied: sources, then "held at", then Mastered? Do Charging and the Soul
    use Ken's words?
  - Does the seat sheet draw Cast disabled, seeded with a spell?
  - At 375px, does the panel fit with its footer in view?
  - Is the SCHEMA diff only the new entry, and is its Touches line whole?

## 15. Handing it over

Use the two prompts in `WORK-ORDERS.md` with this order's path, `docs/plans/magic-glow-up/AE3-cast-panel.md`. The traps:

- **The app never rolls** (Decision 11). The panel takes counts.
- **A Rupture's test is Duds past Hits *and* bonus Hits** (AEQ28). It's not net Hits below zero: that's the same number
  here, but say it the way the book does.
- **Apply is one `commit()`.** TOL, the count and the hold go in one function, like `applyHit`. A full count is a note,
  not a refusal of the cast.
- **A cast that moves nothing writes nothing.** `recordAction` would refuse it anyway, and the button says Done.
- **"Has a Grimoire" is a panel type, never `"arcanist"`.** The Custom archetype's `tol-spent` must stay castless.
- **TOL left is one reader.** The strip, the card, the popover and the panel all read `casting(ch).tol`.
- **The numbers line's order is the reader's** (*Carried over*), and Charging and the Soul use Ken's words.
- **The seat sheet:** draw Cast, then let `inertSheet` disable it. Seed a spell to test it.
