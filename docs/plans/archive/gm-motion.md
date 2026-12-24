# Plan — GM motion: the fight you can follow

**Status:** **closed 2026-12-24.** All four sessions are built: TM1, the strip (Decision 368, app 0.108.0); TM2, hits you can see (Decision 371, app 0.109.0); TM3, waves (Decision 379, app 0.114.0); TM4, endings and the rest of the table (Decision 388, app 0.120.0). It was **approved 2026-12-21** by Ken ("Approve, draft TM1"), with TMQ1–TMQ7 left at their defaults. Proposed that
day by Claude (Opus), from Ken's ask and two rounds of the GM Motion Lab. Nothing here is a decision until the session that builds it numbers it in `SCHEMA.md` §4. Its sessions
are `TM`_n_ (TM for the table's motion: `T`, `M` and `G` were taken) and its questions `TMQ`_n_ (§6). Its orders are in
`plans/archive/gm-motion/`.
**Covers:** no open wish. Ken asked for it directly. W128's encounter mode is the *player's* sheet and stays with
`encounter-mode.md`.
**Sources:** the [GM Motion Lab](https://claude.ai/artifact/VZqvgAbnRRXVrpijHCm48Y) (an artifact, Ken's; the
version of 2026-12-21, revised from Ken's notes); `motion.md` and `motion/I3-across-the-table.md` (the first motion plan and
its table session); `DESIGN.md` (*Readouts* › *At the table*); `src/ui/gm.js` (`tableBeatsFrom`, `playTableBeats`,
`encPageHtml`, `encRowHtml`, `encSideHtml`, `toActive`); `src/ui/shared.js` (`beatRun`, `playBeats`);
`tools/phone-check.mjs`. Decisions 210, 258, 261, 269, 270, 299, 316–319.
**Tier:** *Rule or shape*, every session.

Ken, 2026-12-21: "I'd like to do the same thing with GM mode! I feel like we could amp up the workflow for an
encounter." On the lab: "this looks great and feels nice", the strip is better showing everyone, and a wave fight's
strip should be grouped by the wave.

---

## 1. The problem, as a GM meets it

Measured on the Dead Air sample's clinic fight, seven rows, app 0.107.2.

- **You can't see the fight.** A row is 152–259px tall on a 1024×768 tablet, so about three of seven show at once. On a
  375px phone a row is 196–334px and the page is over 3,000px. The bar names who acts now. Nothing says who is next,
  who has gone, or who is badly hurt without scrolling.
- **A hit lands silently.** Seven damage took the drone from 12 HP to 5, through two Health Levels and up a Pain Level.
  Nothing on the row moved. A player's sheet flashes, counts and ticks for the same hit (Decisions 117 and 316).
- **A round has no end.** The last Next replaces the rows with the Reset, and the page jumps over 1,100px. The Reset
  then finishes just as quietly.
- **A fight has no end either.** End the encounter drops you on the list of encounters.
- **Beyond the fight,** the same clock draws its segment on one page and only changes a number on another, and an
  exposure count that crosses into a new step swaps a line of text you may not be looking at.

## 2. The shape

**A turn strip, pinned with the encounter's bar, that always shows the whole fight.** It is the one new thing on the
page. Everything else is a beat on what's already there.

**One at a time.** One chip per row, in the order they act: name, a small health bar, and its state in a word or mark
(Down, Out, waiting). The cyan marker slides to whoever acts. **People who have gone fold up** to their initials and
health bar, so the fight ahead gets the room, at every size of fight and with no setting. A new round opens them again.

**In waves,** one card per side, in the sides' order. The acting side is open, with a chip for each person on it. Every
other side is one card: its name, a health bar per person, and how many have acted. When a side starts, its card opens
and its people slide out.

**A hit is always seen.** The person's chip flashes on the strip. If they are off its edge, the strip slides to them,
shows the hit, and slides back to whoever is acting.

### The rules every beat keeps

The first plan's (`motion.md` §2), unchanged:

1. It answers something the GM just did, and plays once. Nothing loops.
2. The right value is in the page first. A beat never makes anyone wait, and a tap during one does its job.
3. Nothing plays on undo, on typing, on a plain redraw or a page opening, or under reduced motion.
4. Signal colours only, and never colour alone: magenta harm, green health, gold earned or stamped, cyan turn.
5. A GM's beat never bursts. The big moment is the player's.

And two for the strip:

6. **A chip jumps, it never acts** (as Decision 270's Tonight strip). Tapping one scrolls to that row. It doesn't change
   the turn, so a mis-tap costs nothing.
7. **The strip says nothing new to a screen reader mid-turn.** It is a named list a reader can visit. Next already
   announces the turn, and the row holds the full words.

### On a phone, the strip has to pay for its height

The header and the encounter's bar already take 207px of an 812px phone, 25.5%, and `phone-check` allows them 27%. The
strip is about 47px, or 66px in waves. Added on top, as the lab has it, that is 31–34%: a third of the screen gone
before the first row.

So below 640px **the bar becomes one line: Back, the round, Next.** The strip's marker says who acts, so the bar's name
isn't needed there, and End the encounter, pressed once a fight, moves to the foot of the page. That should bring the
bar and strip together to about what the two-line bar takes today. TM1's pre-flight measures it, with **Finish the
round** in Next's place (Decision 299), before the order is written (TMQ1).

## 3. The beats

Timings are the lab's, which Ken has tried. They are where the build starts, not values to defend.

| When | What plays | Length |
|---|---|---|
| The turn moves | The marker slides to the next chip; the row's edge draws as today | .26s; .42s into a new round |
| A row is hit | HP counts down, the amount floats up, its health segments empty one by one, the chip flashes magenta | count .3s; float .9s; segments .18s each, 60ms apart; chip .7s |
| A row is healed | The same, in green, filling | chip .35s |
| Pain goes up | The Pain line flashes | .8s |
| A Condition lands | Its tag prints in, and a mark pops on the chip and stays while they have one (TMQ12) | .28s, .3s |
| A Condition goes | Nothing: the tag goes at once (TMQ13; a fade landed on the next tag) | — |
| Armor is Compromised or Scrap | The word stamps | .32s |
| The Reset opens | Its lines print in, in order | 90ms apart |
| A round starts | The round stamps, as today, and the chips brighten in order | 45ms apart |
| A side starts, in waves | Its card flashes and its people slide out | .5s; 50ms apart |
| The fight ends | A heading prints and stamps, then the fight's lines | .38s; 70ms apart |
| The hit person is off the strip | The strip slides, then flashes, holds, and goes back | .28s; back at 1.5s |

**The smaller beats, outside the fight:**

- **A clock's line** draws its segment and ticks its count, as its block does today.
- **The Tonight strip's clock chip** reacts when the clock that moved is the one it shows.
- **Exposure:** the count ticks, and a new step's text prints in when the count crosses into it.
- **A faction's stance and attention:** the pressed mark slides to the new choice.
- **A thread that is Resolved or Dropped** stamps the word before it moves to Closed.
- **A player's newer file** counts from the old numbers to the new on their card. This isn't the read-in Decision 319
  turned down for seats: nothing covers the page, and only the card's own numbers move.

## 4. Sessions

Four, not the three I first described: the strip in waves is a different layout with its own rules, and it is easier to
review apart from the bar's change on phones.

| # | Session | What it builds | Depends on |
|---|---|---|---|
| **TM1** | [**The strip**](gm-motion/TM1-the-strip.md) (order approved 2026-12-21; **built 2026-12-22**, Decision 368, app 0.108.0) | The turn strip for one-at-a-time fights: chips, the marker, folding, tap to jump, the slide. The bar's one line on a phone and End's new place. The strip at the Reset and in a planned, wrapping-up or ended fight (TMQ3) | — |
| **TM2** | [**Hits you can see**](gm-motion/TM2-hits-you-can-see.md) (order approved 2026-12-22; **built 2026-12-22**, Decision 371, app 0.109.0) | HP, segments, Pain, Conditions and armor on the row, for Hit, Hurt, Heal, Death Marks and the Reset's own damage; the chip's flash and the slide to a hit | TM1 |
| **TM3** | [**Waves**](gm-motion/TM3-waves.md) (order approved 2026-12-23; **built 2026-12-23**, Decision 379, app 0.114.0) | The side cards, the opening side, a hit on a closed side, a change of mode mid-fight | TM1, TM2 |
| **TM4** | [**Endings, and the rest of the table**](gm-motion/TM4-endings.md) (order approved 2026-12-24; **built 2026-12-24**, Decision 388, app 0.120.0) | The Reset printing in, the new round, the fight's end, and §3's smaller beats | TM1 |

TM1 and TM2 are the ask. If the plan stopped after them, the fight would already read better. TM4 can run before TM3.

**Versions:** each is a minor app bump. No game data, character schema or table schema moves: the strip is computed from
the table on every draw and nothing about it is saved (constraint 7).

**Beside other work:** encounter mode's EN3–EN5 write the player's sheet, and this writes `gm.js`. They share
`shadows.css`, `shared.js` and `phone-check.mjs`, so one of each can be open at a time if the second to merge re-runs
the full verify.

### What each pre-flight has to settle

**TM1**
- The bar's height at 375 and 390px with the longest words (**Finish the round**; *Back to* and a long name), touch
  targets of 44px, and `phone-check`'s two encounter checks (`ENC_BAR_MAX_SHARE`, `LEAD_MIN`). The budget stays at 27%.
- Everything that reads the bar's height: `toActive` and the undo toast, the row's `scroll-margin-top` (128px on a
  phone), Help's pinned column, the bar's sticky rule on a short screen (Decision 258).
- `main` is redrawn on each press, so the strip is new each time. The marker's slide and the strip's own scroll position
  both need the "before" carried over the redraw, and focus on a chip has to survive it.
- Names: two rows with one name are A and B (Decision 269), and must still differ when folded.
- Every row state: Down, Dying, Out, delayed, Act now, Goes last, an ambushed side's first round, a tie.
- **The scroll is timed by the app, not by the browser's smooth scroll.** In the lab the browser's began about 900ms
  late while the page was settling, and the flash played before the person was in view.

**TM2**
- `playBeats` is built for one character, with keys such as `hp`. Rows need a key each. Both kits share one `beatRun`,
  so a second hit during the first has to finish the first cleanly, with the right numbers.
- `tableBeatsFrom` compares the table before and after, and already lends the "before" the seats' copies, so a claimed
  seat's hit can be read the same way. A row with no Health total has no bar to empty and shows only its count.
- The Reset applies many rows' damage at once: which play, and how it stays short.
- The hit row may be off the screen while the strip isn't. The strip carries it. The page moves only after the
  GM's own Hit, Hurt or Heal, and only as far as that row's HP needs (TMQ11).

**TM3**
- A side's order and rolls stay the engine's (`_encOrder`, Decision 261). Within a side the GM taps, so the strip must
  not suggest an order there.
- Six sides on a phone; a side with nobody on it; a side whose people are all Out.

**TM4**
- The end plays only after the wrap-up is saved, and Undo after it lands back in the fight without a beat.
- A step's text comes from the GM's packs and can be long or missing.
- A seat's copy isn't in the table's "before", so its numbers have to be read before the file replaces them.
- On a phone on its side (844×390), *Finish the round* leaves the top 78px of the acting row under the bar (TM2's review; `main`
  did the same before it). TM3 makes the bar 16px taller in waves.

## 5. Decisions this changes, and what it leaves alone

**Replaced, each in part**, marked in the ledger by the session that builds it:

- **269** (and 258's bar): on a phone, the bar is one line without the acting name or End.
- **318:** it turned down an edge that slides from row to row, because the page scrolls under it. The strip is pinned,
  so the marker can slide there. The rows' own edge still draws in place. Its **Revisit if** hasn't happened; the pinned
  strip is what's new since.

**Left alone:** Next, `N` and Finish the round (299); who acts and when (189, 210, 261); a row's buttons, More and the
Hit panel (269, 270); what a hit does (191, 192, 257);
the Tonight strip, which still isn't drawn on an encounter's page (270).

**Out of the plan**

- **Cast, Threats, Reference, Notes, Find and moving between tabs.** They are for reading, and motion there would only
  slow it.
- **Sound, and the phone's buzz.** Not asked for.
- **Dragging chips to reorder.** Turned down for sides in 210, for the same reason: fiddly by touch.
- **Showing players the strip.** That needs the table online (W138).
- **A setting to turn it off.** Reduced motion already does, from the device.

## 6. Questions for Ken

Each has a default. One left blank is answered "Default".

| # | Question | Default |
|---|---|---|
| **TMQ1** | On a phone, may End the encounter leave the pinned bar for the foot of the page, so the strip costs no height? | **Yes.** The other ways are a third of the screen pinned, or a strip that scrolls away on phones, where it helps most |
| **TMQ2** | What does a tap on a chip do? | **Jumps to that row,** and never changes the turn. Tapping a row's name still does that |
| **TMQ3** | When does the strip show? | **While a fight runs, the Reset included,** where it stays still with everyone gone. Not while planned, wrapping up or ended |
| **TMQ4** | What does a closed side's card say? The lab said "2 of 5 gone", which can read as two dead | **"2 of 5 acted"** |
| **TMQ5** | Where does ending a fight land? The ending needs a page to play on, and today you go to the list | **On that fight's own page,** the read-only one it already has under Past encounters, with **Encounter over** stamped at the top the once. Back goes to the list |
| **TMQ6** | Does everyone who has gone fold up, even in a small fight? | **Yes,** the same at every size, so the strip never changes its habits as a fight grows |
| **TMQ7** | Are the smaller beats in, all six? | **Yes,** in TM4. They were in the lab and drew no notes |

**Encounter over** and **acted** are new words on the screen, so they get a voice check in their order.

## 7. How we'll know it worked

On the Dead Air clinic fight, at 1024×768 and 375×812:

- Who acts, who's next, who has gone and who is hurt, all without scrolling.
- Nobody can be hit without it being seen, wherever the page or the strip is.
- The header, bar and strip stay within the 27% a phone allows today.
- Next pressed five times fast lands on the right person, with no beat left hanging.
- Under reduced motion, every number, word and state is there and nothing moves.
