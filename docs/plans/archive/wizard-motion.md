# Plan — Wizard motion: from one step to the next

**Status:** **closed 2026-12-23**: all four sessions built (WZ1–WZ4; Decisions 378, 380, 381, 383 and 384, app 0.117.0).
WZQ4's Stats strip is W215. **Approved 2026-12-21** by Ken ("Approve, open PR"), with WZQ1–WZQ6 left at their defaults. Proposed that
day by Claude (Opus), from Ken's ask and the Wizard Motion Lab. Nothing here is a decision until the session that builds it numbers it in `SCHEMA.md` §4. Its sessions are
`WZ`_n_ (WZ for wizard) and its questions `WZQ`_n_ (§6). Its orders go in `plans/wizard-motion/`.
**Covers:** no open wish. Ken asked for it directly.
**Sources:** the [Wizard Motion Lab](https://claude.ai/artifact/HXie4LBFqzYLsLXLj81ezF) (an artifact, Ken's;
2026-12-21); a walk of the eight steps on app 0.107.2 at 1300×900 and 375×812; `archive/motion.md` §2 (the rules every
beat keeps); `gm-motion.md`; `src/ui/wizard.js` (`renderLedger`, `renderVitals`, `wizNav`, `wizWhyHtml`, `renderSkills`,
`stepper`, `quickSet`, `stepTo`, `bindMain`, `refreshNav`); `src/ui/app.js` (`renderMain`); `src/ui/shared.js`
(`scrollPageTop`, `keepPlace`, `beatsFrom`, `playBeats`). Decisions 161, 163, 164, 274, 276, 314, 316, 317, 332, 333.
**Tier:** WZ1 is *Fix*. The rest are *Rule or shape*.

Ken, 2026-12-21: "That seems ripe for smoothly taking a user from one step to the next while selecting stuff." On the
lab: "This is great, and I agree, short glide and point me is best"; "Motion helps with readability"; and "the skill
points still takes a lot of clicks, is that something we could squeeze into this plan".

---

## 1. The problem, as a player meets it

- **Nothing in the wizard moves.** On a step change or a pick, the page is swapped whole. No animation ran at any step,
  at either size.
- **The step list drops you mid-page.** Continue and Back go to the top of the new step. A press in the Intake Ledger
  doesn't. From the bottom of Skills to Stats, the heading is 249px above a desktop screen, and 1,518px above a phone's.
- **On a phone, the step list loses you.** It is a sideways strip that never scrolls itself. From History on, the step
  you're on is past its right edge.
- **A step change drops keyboard focus** to the page body, so a screen reader isn't told the step changed.
- **A pick can look like nothing happened.** On a phone, choosing Arcanist takes the page from 1,472px to 6,874px. All
  of it is below the screen. What shows is a card's border changing, and "N left to do".
- **A point doesn't say what it bought.** Raise Body and HP rises, but on a phone that number is behind the Vitals
  button.
- **Skills takes a tap for every rank on a phone.** A Heroic character has at least 47 Skill Points across 36 skills, so
  47 taps or more, or the keyboard once per skill. From 640px, chips for 0, 2, 4 and the cap make it one click
  (Decision 332). Below that they're hidden.

## 2. The shape

**The wizard moves the way you went, and says what each choice did.** Six ideas, all of them in the lab except the last:

1. **A short glide between steps.** The new page comes in from 28px to the right going forward, from the left going
   back, and fades up. The old page isn't kept, so there is only ever one.
2. **The step list keeps up.** The cyan marker slides to the new step, and the one you left takes its ✓ or its !. On a
   phone the strip scrolls to keep your step in the middle.
3. **A pick takes hold, and points you on.** The card flashes, its choices rise in below, and the bottom bar names the
   next thing to do: "Choose your Bloodline ↓". Tapping that goes there. **The page never scrolls by itself**, so a player
   can keep comparing Archetypes.
4. **Points say what they bought.** The pool counts down, the cost floats off it, and the row prints what changed
   ("+5 HP"). In the Vitals column, the numbers that changed light up.
5. **Review prints in.** The character prints line by line. Lock & Export keeps its ring (317), and the lock its TAG
   (163).
6. **Skills: tap the number, pick the rank.** §4, its own session.

### The rules every beat keeps

The first motion plan's, unchanged: it answers something the player just did, and plays once; the right value is in the
page first; nobody waits for one; nothing plays on typing, a plain redraw or a page opening, or under reduced motion;
signal colours only, and never colour alone. And two for the wizard:

- **Continue pressed five times fast lands five steps on,** with one page on the screen and nothing left hanging.
- **Skills stays quiet.** Only its numbers move, because people click fast there.

## 3. The beats

Timings are the lab's, which Ken has tried. They are where the build starts, not values to defend.

| When | What plays | Length |
|---|---|---|
| A step changes, by Continue, Back, Enter or the step list | The page glides in and fades up | .22s |
| | The marker slides; a ✓ or ! that is new stamps | .3s; .32s |
| | On a phone, the strip scrolls to your step | .32s |
| A Power Level is picked | The card flashes; the three pools count to their new sizes | .65s; .28s |
| An Archetype is picked | The card flashes; its choices' heading prints; their cards rise in order | .65s; .36s; .26s each, 60ms apart |
| The next thing to do changes | Its words print in the bar | .28s |
| Nothing is left to do | Continue pulses once | .42s |
| A point is spent or returned | The pool counts, the amount floats off it, the row's number ticks | .28s; .9s; .15s |
| | What it changed prints on the row, then fades; the same numbers count and light in Vitals | 1.3s; .65s |
| All stats set to 4 | Each stat ticks, in order | 35ms apart |
| An Advantage or Disadvantage is taken | Its row flashes gold; the pool counts and floats | .65s |
| Review opens, from Continue | The name and barcode print, then each line | .42s; 70ms apart |

## 4. Skills: tap the number, pick the rank

**Tapping a skill's rank opens a strip of every rank it can hold,** under that row: 0 1 2 3 4 5. Tap one, and the skill
goes there and the strip closes. Opening another row's strip closes the first. − and + stay for small changes. That is
two taps a skill whatever the rank: twelve skills at about rank 4 is about 24 taps, where it's 47 today.

- **A rank you can't afford is dimmed,** and says so to a screen reader. The strip never spends past the pool.
- **The strip isn't always six long.** The cap runs from 4 to 7 by Power Level, and a Professional's Focused Skills go
  higher: 7 at Heroic, 11 at World Coming Down. At 44px a target, twelve ranks take two lines on a phone.
- **The pool counts down once,** by the whole cost. The rank is set through the buttons' own presses (`stepTo`), as a
  chip or a typed number is today. So no new way to spend is added, only a new way to ask.

**Why this isn't Decision 332's rejected option.** 332 turned down chips on a phone: four 44px targets on every row. This
draws one row's ranks at a time, so the step gets no longer. That option wasn't weighed then.

**The trade:** on a phone, tapping the number is how a rank is typed. The strip takes that over (WZQ3). It also keeps
the keyboard from covering half the screen for a one-digit number.

## 5. Sessions

| # | Session | What it builds | Depends on |
|---|---|---|---|
| **WZ1** | **You land where you went** (✅ built, PR #509) | *Fix.* A press in the step list goes to the top; the phone strip shows your step; focus goes to the new step's heading. No motion | — |
| **WZ2** | [**Step to step**](wizard-motion/WZ2-step-to-step.md) (✅ built, Decisions 380 and 381, app 0.115.0) | The glide, the marker, the stamps, the bar naming what's next, Continue's pulse, and Review printing in | WZ1 |
| **WZ3** | [**Picks and points**](wizard-motion/WZ3-picks-and-points.md) (✅ built, Decisions 383 and 384, app 0.117.0) | Power Level, Archetype and its choices, the pools on Stats, Skills and Character Points, what a point bought, and Vitals | WZ2 |
| **WZ4** | [**Ranks in two taps**](wizard-motion/WZ4-ranks-in-two-taps.md) (✅ built, Decision 378, app 0.113.0) | §4's strip on Skills | WZ1 |

**WZ1 needed no work order:** three named faults, no choice in them. **WZ4 stands alone:** it can be
turned down without touching the rest, or built before WZ3 if Ken wants the taps gone first. If WZ3 lands first, WZ4
uses its pool count; if not, WZ3 picks the strip up.

**Versions:** WZ1 is a patch, the others minor. No game data or schema moves: nothing about a beat or an open strip is
saved (constraint 7).

**Beside other work:** GM motion (TM1–TM4) writes `gm.js` and encounter mode the sheet; this writes `wizard.js`. All
three share `shadows.css`, `shared.js` and `phone-check.mjs`. One of each can be open at a time if the later to merge
re-runs the full verify.

### What each pre-flight has to settle

**WZ1**
- Focus on the heading, against `keepPlace` (164) and the wizard's Enter (332): a player on the keyboard must still
  reach the step's first control with one Tab, and Enter must not skip a step.
- Every way the step changes: Continue, Back, Enter, the step list, and any button that sends a player to another step.

**WZ2**
- `renderMain` replaces the page and the bar together, and the bar is sticky inside it. The page glides and the bar
  must not. A `transform` on an ancestor also breaks sticky, so what moves has to be chosen with care.
- The step list is redrawn on every press, so the marker's "before" has to be carried over. State goes in the module,
  not in `S`.
- **The strip's scroll is timed by the app.** The browser's smooth scroll began about 900ms late in the GM lab.
- The bar's words come from `validate()`, which writes full sentences. The bar needs a short form on a 375px phone, and
  the words for entries that are wrong ("N to fix first") stay (274).
- `refreshNav` redraws the bar while a player types, and typing plays nothing.

**WZ3**
- The wizard doesn't run through `commit()`, and `beatsFrom` answers only for a locked character (316). The "before"
  has to be read somewhere every spend passes. A chip, a typed number and Raise to meet the minimums make several
  presses; they must play once, with the total.
- What a row says it bought comes from comparing Vitals' own numbers before and after, never from a list of stats in
  code. A new trait that raises HP then works by itself.
- An overspent pool, a pool that changes size (INT and REF feed Skill Points), and a point returned.
- Archetypes that need more than one choice, fold their list (276), or are written in by hand.

**WZ4**
- The row is a grid with the chips, stepper and check bonus; where the strip sits at 375 and 390px, at twelve ranks, in
  Expert mode, with the filter on, and above a Martial Arts row's own choices.
- A typed number still waiting in another field commits first (332's `dirtyField`).
- Focus after a pick, Escape, and what a screen reader hears.

## 6. Questions for Ken

Each has a default. One left blank is answered "Default". Settled in the lab already: the short glide over the full
slide, and pointing over scrolling.

| # | Question | Default |
|---|---|---|
| **WZQ1** | On a phone, what does the Skills strip show for a Focused Skill that can reach 11? | **Every rank, on two lines.** Only the Professional's few Focused Skills need it |
| **WZQ2** | On desktop, does the strip replace the 0, 2, 4 and cap chips? | **No.** They're one click and always there. The strip is for phones, below 640px |
| **WZQ3** | On a phone, does tapping the rank stop opening the keyboard? | **Yes.** Every rank is in the strip, so there's nothing left to type |
| **WZQ4** | Does Stats get the strip too? | **Not yet.** It has eight rows, and Set all to 4. If WZ4 feels right on Skills, it's a small follow-on |
| **WZQ5** | Does Review print in every time you reach it? | **Only from Continue.** Stepping back to it from the list, or changing something on it, just shows it |
| **WZQ6** | Is Skills last, as listed? | **No: WZ4 straight after WZ1.** It saves the most effort, and WZ2 and WZ3 don't need to wait on it or it on them |

## 7. Decisions this changes, and what it leaves alone

**Replaced, each in part,** marked in the ledger by the session that builds it:

- **316:** it says nothing moves in the wizard. That was written for the sheet, and never weighed the wizard by itself.
  Undo and reduced motion stay as it has them.
- **274:** the bar names the first thing left to do, and still counts when there's more than one.
- **332:** on a phone, a skill's number opens its ranks instead of the keyboard.

**Left alone:** what each step asks and when Continue is allowed; the folds and Expert mode; Raise to meet the minimums
(333), beyond counting once; Lock & Export's ring (317) and the TAG (163).

**Turned down**

- **A full slide,** the whole page crossing the screen. It was in the lab; Ken chose the glide.
- **Scrolling to an Archetype's choices by itself.** Also in the lab. It pulls you away while you're still comparing.
- **Hold + to repeat.** Easy to overshoot, and each rank costs a point.
- **Ready-made skill sets for an Archetype.** That's content and a rules call, not motion.
- **Confetti on a finished step.** The lock is the big moment.

## 8. How we'll know it worked

At 1300×900 and 375×812:

- Every way of changing step lands on its heading, with your step visible in the list.
- After picking any Archetype on a phone, what to do next is on the screen without scrolling.
- A Heroic character's 47 Skill Points can be spent on a phone in about 24 taps, down from 47.
- Five fast presses of Continue leave one page, the right step, and nothing moving after half a second.
- Under reduced motion, every number, word and state is there and nothing moves.
