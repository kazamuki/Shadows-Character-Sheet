# Plan — Magic's glow-up: casting on the sheet, as the book plays it

**Status:** **closed 2026-12-24** (Ken): eight of its nine sessions are built (AE1–AE6, AE5b and AE8; Decisions 338–345, app
0.92.0–0.99.0). AE7, the book's revision as data, waits on the book and moved to [`../magic-glow-up-v2.md`](../magic-glow-up-v2.md)
with the open flags and wishes. **Approved 2026-12-10** by Ken, proposed that day by Claude (Opus) from a planning talk with him. Every
question in §6 is answered; the open ones took their defaults.
**Tier of this document:** *Docs*. Each session names its own tier. Every session but AE7's data pass is *Rule or
shape*.

Ken, 2026-12-10, from the 2026-12-07 playtest (PT30) and the team's magic revision (Scott's Spell Revision Review,
2026-11-20; the Magic & Spell Revision Checklist and its math audit, 2026-12-09):

1. **Cast a spell from the sheet** and have it record what happened: hits, duds, the outcome, TOL lost and the
   Cascade (PT30, with PT16 and PT17).
2. **Formalizing**: an Improvised spell's progress toward becoming Known, 10 × TH successful casts.
3. **An improvised spell builder**: pick the Glyphs and what the spell does, and the sheet suggests its TN and TH.
4. **Things that change a cast**: gear and traits that lower TN or TH, or add Hits, for a Domain, Glyph or
   Discipline, shown when casting. A GM's custom item can carry one before the book prints any.
5. **The Arcanist's Origins** (Book, Blood, Bound, with more from Deighton to come), which change casting too.
6. **Prime the sheet for the revision**: TN −1, X1 / X2 / X+, explosions only past TH, healing in Health.

Sessions are `AE1`… (for Aether). Questions are `AEQ`_n_. Decisions are numbered when each session is built
(`CLAUDE.md`, *Decisions*).

---

## 1. What it must respect

- **The player rolls; the sheet reads** (Decision 11). The cast panel takes the counts the player reads off their
  dice, never dice faces, and never rolls. `Engine.cascade()` set the pattern (Decision 106).
- **The GM runs the Cascade** (Decision 115). The cast panel goes on into the existing instruction and Aberration
  picker. It doesn't read the Cascade's die.
- **Spells stay on the Character tab** (Decision 158). Main gets a way into the cast panel (PT17), not a spell list.
- **A modifier is data, never code.** A `spellMod` grant rides the paths traits and worn gear already use
  (`grants()`, Decision 248's `wornGrants`), so a book focus, an Origin's feature and a GM's custom item are one
  shape. Adding an Origin or a focus needs zero app changes (`CLAUDE.md`, *Where things live*).
- **One place works out a spell's TN and TH.** Today the spell card's roll line (`spellRoll`), Mastery and Charging
  each do their own piece. AE2 puts it in one engine reader. The card, the cast panel, the builder and prepared
  magic all read it, and each number lists where its modifiers came from.
- **Rules not in the book are labelled as the table's.** The improvised builder's potency table isn't in 0480 yet
  (§5). It ships as a suggestion the GM confirms, with a `playerNote`, and a flag until the book prints it.
- **The book's revision lands as data** (AE7), once Part 1 of the checklist is signed off and Ken's edits are in
  the mirror. Until then the sheet plays the mirror as it stands. The engine is built so that pass only changes
  numbers and text.
- **Ids are immutable** (constraint 6). The overflow keys `1x` / `2x+` aren't stored on characters, so AE7 can
  rename them to `X1` / `X2` / `X+` without a migration. Every new stored field gets a `migrate()` step.

## 2. The shape

**A spell's numbers.** `Engine.spellNumbers(ch, spell, context)` returns `{ tn, th, hits, sources, floors }`.
- **Inputs:** the spell's printed TN and TH, for its form (Evocation, Enchantment, Alchemy). Then every `spellMod`
  that matches it by Domain, Glyph, Discipline, form or stage (Improvised, Known). Then the cast's context: turns
  Charged, and Sovereign Soul (willing, unconscious ally, unwilling).
- **The floors** (Ken, AEQ2): nothing takes TN below 5 or TH below 1, and TN never goes above 10.
  - **Mastery's −1 comes after the floor**, so Mastery is the only way to TH 0, and it always gets its full −1
    (AEQ3).
  - Enchantment's TH 2 and Alchemy's TH 5 floors stay, as they're higher.
  - Charging's own TN 5 floor becomes this general one.
- **Why the floors matter:** without them, a Blood Arcanist's −1 on a one-Glyph improvised spell, or a −1 focus on a
  Cantrip, would reach TH 0. The book's callout says TH 0 needs no roll, can't Rupture and works while Exhausted:
  free magic every turn. And a TN of 1 would make a 1 both a Hit and a Dud.

**A cast's outcome.** `Engine.spellcraft(ch, numbers, { hits, duds, tens })` returns:
- net Hits against TH, and which of the five outcomes it is;
- the X total;
- the Rupture's degree, TOL before and after, and whether a Cascade follows.

Until AE7, explosions count the way the mirror says. AE7 switches it to only past TH from the data.

**X, every X adds** (Ken, AEQ4).
- Each X adds the spell's increment, adding up, with no ceiling. Once a spell's defined tiers run out, every further
  X adds its X+ increment again.
- Riders (conditions) arrive at their tier and don't repeat.
- Checked by simulation against the Spell Revision Review's Zap table (6.7, 19.9 and 55.3 average damage, all
  matched). Zap at X4 is ½ + 4 × ½ = 2½ SP.
- `Engine.spAmounts` (Decision 147) learns this in AE7. AE3's panel shows the X total and the spell's own lines
  meanwhile.

## 3. Sessions

| Session | What | Tier | Waits on |
|---|---|---|---|
| **AE1** | **Formalizing** (order: [`magic-glow-up/AE1-formalizing.md`](magic-glow-up/AE1-formalizing.md), approved 2026-12-10). Your own spells (Decision 286's rows) gain an Improvised stage with a count of successful casts, shown as "7 of 20". **+1** and **Rupture −1** by hand (never below 0). At 10 × TH it offers **Formalize**: the row becomes Known, and the player writes its TN, TH and Overflow with the GM. Character schema bump with its `migrate()` step | Rule or shape | **Built** (PR #463, app 0.92.0, Decision 338) |
| **AE2** | **A spell's numbers** (order: [`magic-glow-up/AE2-spell-numbers.md`](magic-glow-up/AE2-spell-numbers.md), drafted 2026-12-10, approved by Ken the same day, AEQ19–AEQ24 all Default). `Engine.spellNumbers`, the `spellMod` grant, the floors, Mastery after them, Charging and Sovereign Soul as context. The spell card's roll line reads it, with each modifier as a line under it. No book row carries a `spellMod` yet, so tests use fixtures | Rule or shape | **Built** (PR #465, app 0.93.0, Decision 339) |
| **AE3** | **The cast panel** (PT30, PT16, PT17; order: [`magic-glow-up/AE3-cast-panel.md`](magic-glow-up/AE3-cast-panel.md), drafted 2026-12-10, approved by Ken the same day, AEQ25–AEQ35 all Default). **Cast** on each spell card, and **Cast a spell** from Main's TOL card. Turns Charged, Hits, Duds and 10s go in, and `Engine.spellcraft` gives the outcome. **Apply** is one undoable commit: TOL Spent rises by a Rupture's degree, and an Improvised row's count moves (AE1). A Cascade goes on into Decision 115's instruction and picker in the same modal. Exhausted disables Cast and says why. **Something else** takes a typed TN and TH. Arcanist only until F56 is ruled. PT16's TOL wording folds in. Nothing new stored | Rule or shape | **Built** (PR #467, app 0.94.0, Decision 340) |
| **AE4** | **A custom item that changes casting** (W109's first piece; order: [`magic-glow-up/AE4-custom-casting-gear.md`](magic-glow-up/AE4-custom-casting-gear.md), drafted 2026-12-10, approved by Ken the same day, AEQ36–AEQ42 all Default). A written-in gear row gets a **Spellcasting** field: TN −n, TH −n or +n Hits, for any spell or for a Domain, Glyph or Discipline. While the row is In use, it reaches AE2 like book gear. Character schema bump | Rule or shape | **Built** (PR #469, app 0.95.0, Decision 341) |
| **AE5** | **The Origins** (order: [`magic-glow-up/AE5-origins.md`](magic-glow-up/AE5-origins.md), drafted and approved 2026-12-11; AEQ43–AEQ51 all Default). Book, Blood and Bound, as a second choice beside the Unique Aberrations: how you came to magic, then what it did to you (Ken, AEQ5). They're data, so Deighton's next Origins are a data edit. Below the table: what each feature becomes. Character schema bump | Rule or shape | **Built** (PR #472, app 0.96.0, Decision 342) |
| **AE5b** | **Built 2026-12-11** (Decision 343, F58, PR #474; app 0.97.0, game data 0.65, character schema 0.40). **Cosmic Intervention's spend** (AEQ43; order: [`magic-glow-up/AE5b-cosmic-intervention.md`](magic-glow-up/AE5b-cosmic-intervention.md), drafted 2026-12-11, approved by Ken 2026-12-11; AEQ52–AEQ62 answered, and it opens a flag for AEQ7). A Bound Arcanist spends TOL to ask the patron: a voluntary Rupture from Trackers and the cast panel, Aid's +3 Hits joining a cast (AEQ22), Nudge's +3 waiting on every Skill until used (AEQ57, a schema bump), and past zero opening the Cascade, with AEQ7's flag for Save. AE5 put the table in the data and on Bound's card | Rule or shape | AE5, AE3 |
| **AE6** | **Built 2026-12-12** (Decision 345, F60, PR #479; app 0.99.0, game data 0.67, no schema move; W192 and W193 filed). **The improvised builder** (order: [`magic-glow-up/AE6-improvised-builder.md`](magic-glow-up/AE6-improvised-builder.md), drafted 2026-12-12, approved by Ken 2026-12-12; AEQ73–AEQ84 Default; it proposes the potency table as AEQ73, derived from the Known spells, and opens a flag on it). Pick Glyphs and what the spell does (damage, range, area, targets, duration). It suggests a tier, so TN and TH come out like a Known spell's, plus 1 TH for each Glyph past the first, plus the Origin's ±1. The GM can override it; it's labelled as a suggestion, with a flag until the book prints the table. It fills AE3's **Something else** and AE1's new Improvised rows | Rule or shape | AE1–AE3; the potency table (AEQ9), drafted in the order for Ken (AEQ73), for the team to try |
| **AE7** | *(Moved to [`../magic-glow-up-v2.md`](../magic-glow-up-v2.md) §1.)* **The book's revision, as data.** TN −1 (Superior's per the call), `X1` / `X2` / `X+` with every X adding, explosions only past TH, healing in Health (closes F57), the healing spells' roles, the full X+ pass on every spell, Concentration's text, and the Charging cap per the call. One game-data bump. Rules-text changes are cross-checked against the refreshed mirror, and the CRB's examples are pinned in `rules.test.mjs` | Content (Rule or shape for the engine's explosion switch) | Part 1 of the checklist signed off (Deighton, Bill), and Ken's 0480 and Appendix edits in the mirror |
| **AE8** | **Built 2026-12-12** (Decision 344, F59, PR #477; app 0.98.0, game data 0.66, no schema move; W189, W190 and W191 filed). **Prepared magic's numbers** (order: [`magic-glow-up/AE8-prepared-magic.md`](magic-glow-up/AE8-prepared-magic.md), drafted 2026-12-11, approved by Ken 2026-12-11; AEQ63–AEQ72 Default except AEQ65 "Ask Deighton", which opens a flag). Enchantment and Alchemy through the same reader: Extended Time's TH reduction (capped by rank, floored at 2 and 5), the time table, material charges, and Book's free hour and Blood's +1 charge. The shape is proposed in its order: the smallest version is a **Prepared** mode on the cast panel | Rule or shape | AE2, AE5. Ran before AE6 and AE7 (Ken, 2026-12-11); Alchemy's prose fix stays AE7's |

**AE5's features, from 0411 (pulled 2026-11-04):**

| Origin | Feature | Becomes |
|---|---|---|
| Book | Base + 3 Known spells | the wizard's starting-spell count |
| Book | Improvised spells TH + 1 | a `spellMod`, stage Improvised |
| Book | Spell Mastery 25 IP × TH | Mastery's cost per TH |
| Book | One free hour of Enchantment ritual time | read by AE8 |
| Book | Between the Lines | text |
| Blood | Base − 2 Known spells | the wizard's starting-spell count |
| Blood | Improvised spells TH − 1 | a `spellMod`, stage Improvised (the floor holds it at 1) |
| Blood | Spell Mastery 35 IP × TH | Mastery's cost per TH |
| Blood | +1 charge on Once-Living and Inorganic Durable Talismans | read by AE8 |
| Blood | Feel the Flow | text |
| Bound | Spell Mastery 30 IP × TH | Mastery's cost per TH |
| Bound | Cosmic Intervention: Nudge, Aid, Act, Command, Save | a TOL spend from the cast panel and Trackers, one undoable commit. Aid's +3 Hits joins a cast. Past zero opens the Cascade (AEQ7) |

**Order.** AE1 first (Ken). AE2 before anything that reads a spell's numbers. AE4 and AE5 can run beside each other
once AE2 lands, since they touch different files (gear rows and the wizard). AE6 waits on its table. AE7 waits on
the book. AE8 ran before AE6 and AE7 (Ken, 2026-12-11), since its code prerequisites, AE2 and AE5, were built.

## 4. What this costs to get wrong

- **A modifier that escapes the floors** is free magic (§2). AE2's tests try every source and order against the floors,
  and the guard is mutation-tested.
- **The sheet playing a rule the book doesn't print yet.** AE6's builder and AE4's custom modifiers are the table's
  numbers, labelled that way. AE7 only lands once the book does.
- **Two places computing TN and TH again.** Once AE2 lands, an architecture guard fails on any `.tn` or `.th` read of
  a spell outside the reader and the data.
- **Origins on existing Arcanists.** A locked Arcanist opens with no Origin (AEQ6). The sheet asks once. Creation-only
  features (starting spells) don't apply after the fact.

## 5. What the book doesn't say yet

These go to Ken's CRB pass, or to Deighton, as each session reaches them:

- **There are no casting foci in 0480 or 0460.** Ritual supplies are "not mechanically required", and the
  specialist incense's Domain link is flavour. AE2 and AE4 build the hook. The book's own foci, when written, are a
  data edit.
- **There is no table for improvised TN and TH.** (AE6 built one, flagged F60: the potency table in the data, Decision 345, for the team to try.) The book says potency raises TN and Glyphs raise TH. But Known
  spells keep TN by tier and show potency as TH, so an improvised Fireball would come out TN 10, TH 1, against the
  book's TN 8, TH 3, and formalize in 10 casts instead of 30. AE6 tries tier-from-potency with the team (Ken,
  2026-12-10). Ken, 2026-12-11, re-read 0480:440 (potency → TN, Glyphs → TH) and kept the plan's tier-from-potency
  plus 1 TH per extra Glyph. The book's line is what should move, since its own Known spells keep TN by tier.
- **WILL's ceiling on improvising** (0480:228, "cannot exceed the ceiling set by their WILL"). Ken, 2026-12-12: you
  can always try, even past what your character should manage, and bank on exploding 10s for the Hits. So the sheet
  never refuses or disables an improvised spell past WILL; AE6 asks only whether it says so (AEQ77). The book's line
  should move. The AE6 builder says a note past WILL and refuses nothing.
- **The book disagrees with itself on spell tiers** (AE6's potency table is derived from the Known spells, and these pairs
  don't fit it; none is changed here): Fireball (Advanced, SP in 3m) against Inferno Burst and Force Burst (Standard, SP in
  5m and 3m); Stone Skin (Standard) against Shield and Crystal Shield (Cantrip); Ice Spear and Stone Spike and Crush
  (Standard) against Ice Spike, Boulder Slam (Advanced) and Telekinetic Barrage (Superior); Spike Trap (Advanced) against
  Spikefield (Superior).
- **The checklist's Cascade fix rests on a case that can't happen.** A Rupture 1 can't start a Cascade: casting
  needs TOL above 0, so the smallest Cascade is 1d10 + 2 = 3, which is why Decision 106 starts the table at 3.
  Writing `2–4` changes nothing. A Cosmic Intervention past zero is the open case (AEQ7). Ken, 2026-12-10: good
  catch, for the CRB.
- **Concentration's text** in the mirror still says "dice equal to its Threshold". The sheet plays the ruled one die
  each (Decision 224). F43, the held spell's check, is still open.

## 6. Questions

**Answered (Ken, 2026-12-10)**

| # | Question | Answer |
|---|---|---|
| AEQ1 | Formalizing in PT30, or on its own? | On its own: the first session of this plan, AE1 |
| AEQ2 | Floors? | TN 5 and TH 1 for everything. Mastery is the only exception |
| AEQ4 | How does X scale past a spell's defined tiers? | Each further X adds the spell's increment again, always a gain. X means how far past the target you landed |
| AEQ5 | Origins or Unique Aberrations? | Both. Book, Blood and Bound to start, with more from Deighton. An Origin is settled as an idea |
| AEQ8 | A modifier with no book item to carry it? | Spell modifiers as data, like gear's Skill bonuses, so a GM's custom item can carry one until the book prints gear. The Origins fold into this plan |
| AEQ9 | Improvised TN and TH? | Try tier-from-potency, plus 1 TH per extra Glyph, and take it to the team |
| AEQ10 | PT30 folded in? | Yes, as AE3, with its earlier answers: **Something else** for typed TN and TH, Arcanist only until F56, PT16 folded in, and the Cascade in the same panel |

**Defaults Ken accepted (2026-12-10)**

| # | Question | Answer |
|---|---|---|
| AEQ3 | Where does Mastery's −1 sit against the floor? | After it. A Mastered TH 2 spell with a −1 focus: max(1, 1) − 1 = **0**. A Mastered TH 3 with the same focus: max(1, 2) − 1 = **1** |
| AEQ6 | An existing Arcanist with no Origin | The sheet asks once. Starting spells don't change after the fact. The GM uses Adjustments if the table wants them |
| AEQ7 | Cosmic Intervention past zero: what's the Cascade's degree? And Save's "regardless of your current TOL"? | The TOL cost is the degree, like a Rupture's size. Save always Cascades at 1d10 + 10. Flagged for Deighton with a `playerNote` (F58, Decision 343) |
| AEQ11 | Who can give a custom row a Spellcasting modifier? | Anyone writing one, on gear rows only. Balance is the table's, as a custom weapon's damage already is (W109's read) |
| AEQ12 | Which TH counts toward formalizing, 10 × TH? | The spell's own TH, before the Origin and modifiers. With the floors, no Improvised spell is below TH 1 |
| AEQ13 | Superior's TN, the Charging cap, and defenders' TN against a lowered spell | The book's calls (the checklist's Part 1). AE7 takes whatever they land on, and the data carries all three |
| AEQ14 | How does a row become Improvised? | Both ways: **+ Improvise a spell** beside **+ Add your own**, and an **Improvised** tick in a row's Edit form (at 0; unticking removes the count, Undo brings it back) |
| AEQ15 | The two count buttons' words | **A success** and **A Rupture**, with `aria-label`s that name the spell. Marked for the voice pass. **Ken's voice pass, 2026-12-10:** **Success +1** and **Rupture −1** |
| AEQ16 | After **Formalize** | The row stays folded and reads as Known. Focus goes to its **Edit** button, and the toast says "Ember Lash is Known. Settle its Overflow with your GM." |
| AEQ17 | A count already past the goal | Kept as stored. The line reads "Ready: 24 of 20" and offers Formalize; Success +1 is disabled |
| AEQ18 | Mastering an own spell once it is Known | Out of AE1. That is AE2's or later's, since Mastery's −1 moves into AE2's reader |
| AEQ19 | Where does a spell's list of sources show? | In the **open** card, one line a number that moved, under the roll line: "TH 1: book 2, Mastered −1". The folded summary is unchanged. A spell with no sources and no floor shows no line (Ken, 2026-12-10: Default) |
| AEQ20 | Charging and the Sovereign Soul on the card? | **No.** They are context for a cast, and AE3's panel asks for them. The reader takes and tests them (Default) |
| AEQ21 | Which TH do the creation cap, the spell picker and Mastery's IP price read? | **The printed TH**, unchanged, each on the guard's allowlist with that reason (Default) |
| AEQ22 | What does a `spellMod`'s Hits do? | It adds bonus Hits (`hits`, never below 0) that AE3's panel counts toward net Hits. It never changes TH. AE5's Aid +3 is the first user (Default) |
| AEQ23 | Mastering your own Known spells (AEQ18 carried over) | **Not in AE2.** It needs its own IP path (`spendIP` and the journal's check key Mastery by `spellId`). It goes to **AE5**, whose order asks it again with a default (Default) |
| AEQ24 | Does an own row go through the reader? | **Yes.** `{ index }` on an own row reads its typed TN and TH when they are whole numbers, and matches `stage` only. The own line keeps showing what was typed until AE5 puts the first stage modifier in the data (Default) |
| AEQ25 | Main has no TOL tile: where does the way in go? | **A TOL card on Main for every caster**, after Luck and before SFR, that opens a TOL popover with Cast a spell. The strip's pill opens it too (Default) |
| AEQ26 | PT16: "TOL 1" in the strip beside "TOL Spent 0 / 1" | **Say both where both show.** The card, popover and panel say what's left; Trackers keeps TOL Spent and adds "1 of 1 TOL left" (Default) |
| AEQ27 | A 10 when the spell only Manifests | **It adds its 1x whenever the spell works**, as data (`overflowX.tensWhen`) (Default) |
| AEQ28 | Bonus Hits against Duds | **They count as Hits everywhere**, so they can stop a Rupture (Default) |
| AEQ29 | A cast that moves nothing | **Nothing is written**, and the button reads Done (Default) |
| AEQ30 | A Concentration spell that works | **A Hold tick in the panel**, ticked when it can be held (Default) |
| AEQ31 | The Sovereign Soul control | **On every cast**, four choices (Default; Ken's words) |
| AEQ32 | Charging | **A turns choice from 0 to the data's maximum** (Default) |
| AEQ33 | What's typed when the panel closes | **Kept, as Take a hit's is**; Cancel drops it (Default) |
| AEQ34 | Counts that can't come from the pool | **More 10s than Hits is refused; more dice than the pool is a note** (Default) |
| AEQ35 | A spell that needs no roll | ~~No Cast on its card~~ (Default). **Ken took the alternative on #467:** Cast opens a panel that says "No roll: it simply works." with Done, and a Target that raises the TH makes it a normal roll |
| AEQ36 | Which way can a written-in modifier go? | **Lower TN, lower TH or add Hits**, the player typing the size (Default; AE4 built it) |
| AEQ37 | How big? | **Any whole number from 1** (Default) |
| AEQ38 | For which spells? | **Any, or one Domain, Glyph or Discipline** (Default) |
| AEQ39 | How many modifiers per row? | **One** (Default) |
| AEQ40 | Two foci in use | **They stack** (Ken, on his own) |
| AEQ41 | Where does the book prints no foci show? | **Once, under the Spellcasting line** (Default) |
| AEQ42 | Is a new modifier In use? | **Yes**, in the same commit (Default) |
| AEQ43 | Cosmic Intervention: in AE5 or its own? | **Its own session, AE5b** (Default). AE5 holds the table as data and shows it on Bound's card |
| AEQ44 | The shape | **A separate `origin` block**, stored as `archetypeChoices.origin` (Default) |
| AEQ45 | Where the wizard asks | **The Archetype step, above the Aberrations; the lock waits** (Default) |
| AEQ46 | A locked Arcanist with none | **Asked once on the Character tab**, "How did magic find you?", with Undo; after that only Admin (Default) |
| AEQ47 | An own spell's numbers line | **"TH 3: yours 2, Book +1"** in its card and its Cast (Default) |
| AEQ48 | Does the Origin's ±1 reach Something else? | **Yes** (Default) |
| AEQ49 | Changing the Origin after picking spells | **Nothing is removed**; too many is the existing error (Default) |
| AEQ50 | Mastering own Known spells | **Not in AE5** (Default); W187. An own spell's top line showing its adjusted numbers is W188 (Ken, on #472) |
| AEQ51 | The archetype line | **The Origin first** (Default) |
| AEQ52 | Where does a Bound Arcanist ask? | **"Ask your patron" on Trackers' TOL panel and in Main's TOL popover**, one dialog; Aid is also a tick in the cast panel (Default) |
| AEQ53 | What's written? | **TOL Spent only**, through its one writer, and the audit line (Default). AEQ57 adds one stored field, for a waiting effect |
| AEQ54 | Aid in your own cast, when its 4 TOL takes you to zero or below | **Refused, with a reason** (Default); folded into F58 (c) |
| AEQ55 | Can an Exhausted Arcanist ask? | **Yes** (Default). Every spend from zero Cascades |
| AEQ56 | Is an intervention a Rupture for an Improvised spell's count? | **No** (Default). It isn't a cast |
| AEQ57 | Nudge, Act and Command | **Apply the effects** (Ken, 2026-12-11). Nudge's "+3 to the next Skill Check" waits on every Skill until used (a schema bump); the rest has no number and stays the book's words |
| AEQ58 | Pick, then Apply, or one press? | **Pick, then Apply** (Default) |
| AEQ59 | The seat sheet | **Never draws "Ask your patron", the Aid tick or Used** (Default) |
| AEQ60 | A second Nudge while one waits | **Refused, with a reason** (Default) |
| AEQ61 | Where does a waiting Nudge show, and where is it marked used? | **The Skills tab and under Trackers' TOL panel** (Default) |
| AEQ62 | Does anything but Used end it? | **No** (Default) |
| AEQ63 | Where does a player make a Talisman or an Artifact? | **A Form choice in the cast panel** (Default) |
| AEQ64 | Does Apply add what was made to Gear? | **No** (Default). The panel says what was made and nothing is stored; W189 takes the rest |
| AEQ65 | Book's free hour against the rank's cap | **Ask Deighton** (Ken, 2026-12-11): inside the cap as a stub, with F59 |
| AEQ66 | Where does Book's free hour show? | **Everywhere an Enchantment form's TH shows** (Default) |
| AEQ67 | Mastery's −1 on a prepared form | **Never below the form's floor** (Default). A live cast keeps AEQ3 |
| AEQ68 | Charging and the Target in a prepared roll | **Not asked, and ignored by the reader** (Default) |
| AEQ69 | The Talisman's material | **A Material choice for Enchantment, blank until picked** (Default) |
| AEQ70 | A form you have no rank in | **Refused, with why** (Default) |
| AEQ71 | Your own spells (Grimoire rows you wrote) | **No Form choice** (Default) |
| AEQ72 | Extra time past the cap | **The choice stops at the cap**, after Book's free hour (Default) |
| AEQ73 | The potency table | **As drafted** (Ken, 2026-12-12): damage ½ SP 0, SP 1, SP × 2 3; protection SP 0, SP × 2 1; reach several or a line +1, an area up to 5m +1, 10m or more +2; a Condition or until shaken off +1; "most like" a floor; stop at Superior. Flagged F60 |
| AEQ74 | Range and duration | **Not asked** (Default) |
| AEQ75 | A spell that neither hurts nor protects | **"Most like": a tier the player picks, as a floor** (Ken, 2026-12-12) |
| AEQ76 | Steps past Superior | **Held at Superior**, said once (Default) |
| AEQ77 | Past WILL, does the builder say anything? | **A plain note, once, under the suggestion** (Ken, 2026-12-12). It reads the cast's Evocation TH with the Origin. Nothing is refused, disabled or confirmed |
| AEQ78 | Something else: live or a button? | **Live** until TN or TH is typed over, then Use the suggestion (Default) |
| AEQ79 | Which own rows get the builder | **An Improvised row's Edit form** (Default) |
| AEQ80 | Are the picks stored? | **No**; the row keeps its TN and TH (Default; W193) |
| AEQ81 | Glyph- and Domain-scoped modifiers | **Not in AE6** (Default; W192) |
| AEQ82 | Something else as a Talisman or an Artifact | **The form's TH for the tier, plus the Glyphs** (Default) |
| AEQ83 | Which Glyphs can be picked | **Every Glyph in the data**, grouped by Domain (Default) |
| AEQ84 | How Glyphs are picked | **By name** (Default) |
