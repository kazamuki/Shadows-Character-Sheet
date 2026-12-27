# Plan — Magic's glow-up, v2: what we're waiting on

**Status:** written 2026-12-24 by Claude (Opus), at Ken's request, when the first plan's built sessions were archived. **Nothing
here can be built yet:** its one session, AE7, waits on the book (§1). **Tier of this document:** *Docs*.

[`archive/magic-glow-up.md`](archive/magic-glow-up.md) is the first plan, kept as history with its orders in
[`archive/magic-glow-up/`](archive/magic-glow-up/). It built AE1–AE6, AE5b and AE8 (Decisions 338–345, app 0.92.0–0.99.0):
formalizing, a spell's numbers, the cast panel, custom casting gear, the Origins, Cosmic Intervention, prepared magic and the
improvised builder. AEQ1–AEQ84 are answered there. Its §1 (what the work must respect) and §2 (the floors, a cast's outcome, how X
adds up) still hold for AE7.

AE7 keeps its old id, so a citation still lands. New questions are `AEQ`_n_, from AEQ85.

---

## 1. The session left

| # | Session | What | Tier | Waits on |
|---|---|---|---|---|
| **AE7** | **The book's revision, as data** | TN −1 (Superior's per the call); `X1` / `X2` / `X+`, with every X adding; explosions only past TH; healing in Health (closes F57); the healing spells' roles; the full X+ pass on every spell; Concentration's text; the Charging cap per the call; Alchemy's prose fix | Content (*Rule or shape* for the engine's explosion switch) | Part 1 of the Magic & Spell Revision Checklist signed off (**Deighton, Bill**), then **Ken's** 0480 and Appendix edits in the mirror |

One game-data bump. The overflow keys aren't stored on characters, so renaming them needs no migration. Rules text is cross-checked
against the refreshed mirror, and the CRB's worked examples are pinned in `rules.test.mjs`. **Its order is written once the mirror
has the edits,** pre-flighted against `main` as it is then ([`../WORK-ORDERS.md`](../WORK-ORDERS.md)).

## 2. Waiting on people

**Before AE7 can start**
- **Deighton and Bill:** Part 1 of the checklist, with three calls in it: Superior's TN, the Charging cap, and what a defender
  rolls against a spell whose TN was lowered (AEQ13).
- **Ken:** the 0480 and Appendix edits, once Part 1 is signed off. The first plan's §5 lists what the book doesn't say yet,
  or says two ways.

**Questions the sheet has a stand-in for.** None blocks AE7 but F57, which its healing change settles. The full text is in `SCHEMA.md` §5.

| Flag | Asks | Who | What the sheet does meanwhile |
|---|---|---|---|
| F43 | The TN and TH of the check that keeps a held spell | Deighton | Says the GM sets them |
| F56 | Whether a Custom archetype's TOL spend Cascades past zero | Deighton | The GM decides. The cast panel stays the Arcanist's until it's ruled |
| F57 | What Mend Flesh's "1d SP Health Levels" restores | Deighton, Scott | Says the GM rules it. Ken proposes SP in HP, with no die |
| F58 | What a Cosmic Intervention past zero sets off | Deighton | The TOL cost is the Cascade's degree; Save always Cascades at 1d10 + 10 |
| F59 | Whether Book's free hour counts inside the rank's cap | Deighton | Inside the cap |
| F60 | Whether the improvised potency table is right | Ken and the team, by trying it; then Deighton | The table AE6 drew from the Known spells, marked as a suggestion |

Deighton's further **Origins** are a data edit when he has them (AEQ5). So are the book's own **casting foci**, if it prints any.

## 3. Ready, but not scheduled

These wait on nobody unless the last column says so. Each is in [`../WISHLIST.md`](../WISHLIST.md), and none is approved: Ken picks.

| Wish | What | Needs first |
|---|---|---|
| W188 | An own spell's top line shows its adjusted TN and TH | Nothing. *Fix*, in [SM7](smoother-for-players/SM7-loose-ends.md) |
| W191 | The Master button says when Mastery won't lower a prepared form | Nothing. *Fix*, in [SM7](smoother-for-players/SM7-loose-ends.md) |
| W187 | Master your own Known spells | Nothing: its own order |
| W189 | Talismans you make go into Gear | Nothing: its own order |
| W193 | The builder's picks kept on the row | Nothing: its own order. Gives W192 its Glyphs |
| W192 | Glyph and Domain modifiers reach a built spell | A ruling on whether a Glyph focus reaches an improvised spell |
| W190 | The Tremor Aberration's −1 die on a prepared pool | A ruling on whether it stacks with a held spell's die |

## 4. When it closes

When AE7 is built. A flag still open then stays in `SCHEMA.md` §5, and a wish stays on the wishlist.
