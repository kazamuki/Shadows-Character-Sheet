# Work order DD1: Dying, death and coming back

**Plan:** none. A one-session order that stands on its own (DD for dying and death). It came out of an Impeccable `delight` pass, and the design is Ken's.
**Status:** drafted 2026-12-26 by Claude (Opus). **Approved by Ken, 2026-12-26** ("Approve as drafted"), with DDQ1 to
DDQ7 answered: every default (§4).
**Branch:** the builder's own, cut from `main`. One builder, one PR. **Beside other work:** nothing that edits `shared.js`, `app.js`, or the
Conditions in `sheet.js`.
**Cadence:** [`../WORK-ORDERS.md`](../../WORK-ORDERS.md): **DD1 build** (Sonnet), then a fresh **DD1 review** (Opus).
**The mockup:** <https://claude.ai/artifact/SwGXKX2yWrab8JccX9WLBA> (private to Ken). It shows how this should feel. Where it and this order
differ, the order wins; §9 has every value the builder needs.

**In one paragraph.** While a character is Dying, the edges of the sheet darken like a tunnel, more with each Death Mark, and a red heartbeat runs
through veins at the edge. On the third mark the color drains out of the app and one prompt says the story has ended, with three ways on and an Undo.
A character who stops Dying gets a moment as big as a Major Milestone: the tunnel opens, green runs out from the middle, and the sheet says
"Not tonight."

**Pre-flight** on `3972f199` (app 0.126.2, game data 0.77, last decision 406, last flag F64), with the mockup and an engine probe.

- **Today** the third mark adds one line under the pips, partly behind the Undo toast. The alert still says DYING. Clearing Dying shows "Cleared: Dying",
  as for any Condition.
- **The engine has no word for dead.** `conditionState` gives a counter with `full`. `isDying` exists and isn't exported. Marks stop at 3, whatever
  the file or the press says.
- **Healing alone doesn't end Dying** (Heal 1 at two marks leaves both). Clearing the Condition or a Nanomed Kit does, and both work at three marks too.
- **A failed check at Turn Reset adds a mark,** and one Reset can add several, so a character can go from one mark to dead in a press.
- **Undo doesn't go through `commit()`,** so nothing hung on `S.beats` can play on an undo. But `beatsFrom` returns null when only marks moved.
- **The tunnel at its first darkness made words unreadable:** at two marks the HP pill's label measured 2.3:1. Capped at .36 out to 87% of
  the way to a corner, and with brighter word colors, seven words in a desktop window and four on a phone still fell short, nearly all near an edge. The
  *COND* pill was among them and has been given a darker fill since. That fill wasn't measured again. The words left are what §9's corner rule is for.
- **On a real phone:** Ken tried the mockup on his, 2026-12-26: "it worked well". The preview pane drew the animations about half a second
  late, so don't judge smoothness there.
- **No earlier decision is against this.** Two are touched: 317 (only a Major runs past a second; nothing loops) and 406 (the Undo toast).

**Carried over from CF1.** Measure on a phone with a touch pointer, not only a narrow window.

---

## 1. Goal, and done when

The most serious thing that can happen to a character should feel like it, and surviving it should feel like relief.

- Dying darkens the edges, and each new mark darkens them further. The heart beats three times, then holds still.
- Every word on the sheet still reads while Dying (§9's contrast rule), in both themes, at 320, 375 and 1280.
- The third mark turns the app gray and opens the prompt, once. Reopening the character shows it gray with no prompt.
- *Look around the sheet* leaves a gray sheet where everything works.
- Undo from the prompt puts the character back at two marks, with no celebration.
- Clearing Dying on purpose plays "Not tonight." once. Undo and lowering a mark don't.
- With reduced motion every state is there and nothing moves.
- Nothing about any of it is stored on the character.

## 2. Tier, versions, numbers

- **Tier:** Rule or shape: player-facing behavior someone could have chosen otherwise.
- **App:** minor bump, 0.127.0 (a new capability). **Game data:** no bump. The new copy changes no computed value or choice (Decision 68).
  **Schemas, ruleset:** no move, and no `migrate()` step.
- **Decisions:** three, N to N+2: the lowest free numbers on `origin/main` when the entries are written. **Flags:** none.

## 3. The decisions, drafted

```
N. **While a character is Dying, the sheet closes in: its edges darken with each Death Mark, and a heartbeat plays three times and stops.**
     *<date> · Ken + Claude · Touches: Dying, Death Marks, deathState, data-dying, the tunnel, the heartbeat, veins, beatsFrom, prefers-reduced-motion, contrast, DD1*
     - **Decided:** On the sheet, Dying draws a dark edge over the page that deepens with each mark and stays until Dying ends. Starting to die,
       and each new mark, plays three heartbeats, slower as marks rise. Words keep 4.5:1. A GM's view of a seat, print and the wizard never show it.
     - **Why:** Ken: the player should see the state they're in without reading for it. The mockup made him panic for a character he wasn't playing.
     - **Rejected:**
       - A heartbeat that never stops: motion over five seconds needs a pause control, and it wears on a table for a whole fight.
       - A tunnel as dark as the first mockup: it hid HP and the Death Marks, the two things a dying player needs.
       - A color change with no dark: easy to miss, and it says nothing to someone who can't see the color.
     - **Replaces:** nothing. The tunnel is a state, as the Pain band is, and the heartbeat is a beat that ends.
     - **Revisit if:** players turn it off with reduced motion because it's too much, or a phone can't draw it smoothly.
     - **Built:** …

N+1. **The last Death Mark drains the app to gray and asks once: look around, go Home, or start a new character.**
     *<date> · Ken + Claude · Touches: Dying, atMax, deathState, data-dying, the death prompt, openModal, undotoast, Undo, goHome, New character, roster card, cond-alert, sheetGuide, appCopy.death, Decisions 107, 406, DD1*
     - **Decided:** The commit that fills the counter drains the color and opens a prompt with the character's name, TAG, sessions survived and date.
       It offers Look around the sheet, Go to Home, New character, and Undo. The sheet stays gray and usable after. Opening a dead character
       is gray with no prompt, and its card on Home is gray and says Dead. Dead is computed, never stored.
     - **Why:** Ken: death was one line under three dots. It's the biggest thing that can happen, and the player needs a moment and a way on.
     - **Rejected:**
       - Locking the sheet: a mark can be a slip, and players look back over a dead character.
       - Asking again at every open: once is a moment, twice is a nag.
       - The Undo toast beside the prompt: two Undos, and the toast leaves on a timer.
       - Storing a "dead" flag: it could disagree with the marks.
     - **Replaces:** Decisions 107 and 406 in part: this one commit raises no Undo toast, because the prompt has the Undo.
     - **Revisit if:** Deighton writes how the dead come back.
     - **Built:** …

N+2. **Coming back from Dying gets a moment as big as a Major Milestone.**
     *<date> · Ken + Claude · Touches: removeCondition, Dying, Nanomed Kit, beatsFrom, playBeats, the recovery band, announce, prefers-reduced-motion, DD1*
     - **Decided:** A commit that ends Dying opens the tunnel, runs one green wave out from the middle (1.35s) and shows a band, "Not tonight.",
       with a line that says how close it was. It goes after 3.2 seconds, or at any tap or key, and blocks nothing. Coming back from three marks plays the same.
     - **Why:** Ken: the player will feel a lot of relief, and the sheet said "Cleared: Dying".
     - **Rejected:**
       - Playing it when a mark is lowered or undone: that's a correction, not a rescue.
       - A dialog to dismiss: the fight is still going.
       - Gold: gold is earned or spent. Green is health.
     - **Replaces:** Decision 317 in part: a Major is no longer the only beat past a second.
     - **Revisit if:** Dying starts and ends several times a night and the band wears thin.
     - **Built:** …
```

## 4. Questions for Ken

**All answered 2026-12-26: Default.**

| # | Question | Default |
|---|---|---|
| **DDQ1** | How long does the heart beat? | **Three beats each time things get worse, then still.** Never stopping would need a pause button |
| **DDQ2** | The veins: keep them? | **Yes**, faint, thickest in the corners |
| **DDQ3** | How dark? The mockup now has a lighter tunnel than the one you first saw, so words still read | **The lighter one**, with the two top corners held back a little more, so the name and menu read too |
| **DDQ4** | Coming back from three marks: the same moment as from one, or a bigger one? | **The same**, with its own line |
| **DDQ5** | Does a GM see the tunnel or the gray when they open a player's sheet at the table? | **No.** A GM reads several sheets, and the marks are already there |
| **DDQ6** | Can a player turn the effect off in the app? | **No new setting.** Reduced motion on the device stops the movement, and the words read either way |
| **DDQ7** | The words (§9) | **As drafted.** They carry the moment, so change any you like |

## 5. Assumption sweep

Line numbers are `3972f199`'s.

| Who reads it | Where | What this order does |
|---|---|---|
| `conditionState().counters` | `sheet.js:307`, `:469`, `:502`, `:522`, `:4622` | Unchanged. The page keeps its at-max line in the data; the sheet doesn't draw it once dead (§9) |
| `isDying`, `damagePrompts` | `engine.js:2132` to `2157`, `3766`, `14282` | `isDying` stays private. `deathState` reads the same data path |
| What ends Dying | `removeCondition` (`engine.js:1660`): ✕ on the chip, a Nanomed Kit, a rest or heal that clears it, a form's `ends`, an encounter's end | All go through `commit()`, so one comparison before and after covers them |
| What adds a mark | The pips (`sheet.js:6202`), a hit while Dying, Turn Reset (one or more) | The same |
| `beatsFrom` | `shared.js`: null when no number, cell or night moved | Must also return a beat when the death state moved |
| `playBeats` and `stopBeats` | `shared.js` | The new beats stop with the others. A second commit mid-beat starts clean |
| Undo | The toast (`shared.js`, `showUndoToast`), the Activity Log (`sheet.js`, `data-undolast`) | Neither uses `commit()`. The page settles to the right state with no beat |
| The Undo toast | `commit()` calls `showUndoToast` after `update()`; the toast moves into an open dialog | Not raised by the commit that kills |
| `goHome` | `shared.js:97` calls `renderHome()`, **not** `renderMain()` | The gray must clear on both paths |
| New character | `wizard.js:1584` and `:1599`, inside Home's binding | Pull its body into one function both buttons call |
| The roster | `rosterCardHtml`, `wizard.js:1511`, migrates a copy | Reads `deathState` from that copy |
| A GM's seat page | `S.screen==="table"`, `readOnlyChar` | Shows neither (DDQ5) |
| GM rows and the cast | Their own Conditions, marks and `dead` status (Decision 254) | Untouched |
| Print | `#printSheet`, `print.css`, the Death Mark boxes at `sheet.js:4618` | No tunnel, no gray, no word changes |
| The drawer, Help, footer, popovers | Outside `#app`, or fixed at z-index 30 to 90 | See §13's traps |
| Text about Dying | The Condition's `effect`, `recovery` and `atMax`; `whileDying.resetText`; Main's `intro` in `sheetGuide` | Unchanged in the data. New copy is beside it |

## 6. Read first

`SCHEMA.md` §4: Decisions 107, 117, 163, 316, 317, 406. `plans/archive/motion.md` §2. `DESIGN.md`: Hit landing, The night's end, Modal, and the
Do's and Don'ts. `VOICE-APP.md`. `shared.js` from `update()` to the end of `playBeats`. The CRB's Dying section, `private/crb/0540` from line 220.

## 7. Out of scope

- **How the dead come back.** The book says a dead character's "options are seriously limited" and stops there. Today's sheet lets you clear Dying at three
  marks. This order leaves that alone and says nothing about the rule.
- Sound and vibration. A log entry or journal line for a death. A GM alert when a player's character dies. Dying on a GM's own rows.
- The other `delight` ideas: a receipt for the night, and Home remembering the last session.

## 8. Shapes

- **`Engine.deathState(ch)`** → `{ dying, marks, max, label, dead }`. It finds the Condition through `damageRules.whileDying.condition` and its `counter`,
  and never names an id. `dead` is `dying` with a full counter. It is total: no Condition, no counter or a broken file gives `dying: false, dead: false`.
- **`S.beats.death`** → `{ from, to }`, two `deathState`s, present only when they differ. From it: **worse** (started Dying, or more marks), **died**
  (`to.dead` and not `from.dead`), **back** (`from.dying` and not `to.dying`). A mark lowered is none of these.
- **`data-dying`** on the root element: the mark count while Dying, absent otherwise. **`data-dead`** beside it when dead. Set on every render of every
  screen from the open character. Only the sheet sets them.
- **Copy** goes in the data as `appCopy.death`: §9's words, with `{name}`, `{n}` and `{date}` filled in. The recovery lines are a list by mark count, and
  the last entry serves any higher count.

Nothing is added to a character. There's no `migrate()` step.

## 9. The UI

**Dying.** Only on the sheet, on every tab.

| Marks | Clear out to | Dark at 70% | Dark at 87% | Dark in the corner | A beat takes |
|---|---|---|---|---|---|
| 0 | 62% | .06 | .18 | .62 | .95s |
| 1 | 52% | .16 | .28 | .82 | 1.15s |
| 2 | 40% | .27 | .36 | .98 | 1.45s |

- The percentages run from the middle of the window to its corner. The haze is gray, then near-black. A change takes .9s and eases out.
- **The beat** is a double thud: the edge glows magenta, the veins brighten, the tunnel tightens a little. Three beats, then still.
- **The veins** are drawn once from a fixed seed, more of them with each mark. They grow in over 1.1s and rest at .34 opacity.
- **The contrast rule.** Every word and control on the sheet keeps 4.5:1 (3:1 when large) in the resting state,
  measured with the tunnel and without the vein lines (Ken, 2026-12-26, on PR 578: the veins stay at .34). While Dying, the word colors take a
  brighter set, and a filled magenta pill takes a darker fill. Only page content scrolled into a bottom corner may fall below, because a scroll brings
  it out. **The header can't scroll, so its corners stop at .45** and the name takes the full text color. This last part is new since the mockup.
- **A phone's encounter panel** (under 640px it fills the screen) shows the tunnel, veins and heartbeat over itself, with these numbers (Ken, 2026-12-26, on
  PR 578). Its head and bottom bar can't scroll, so they stop at .45 as the header does. The plain vitals drawer, Help, the pinned panel and the 640 to
  1279px bottom sheet are as above.
- **Light theme:** the same numbers. It looks more like smoke than a tunnel, and the green moments are deep blue, as green is everywhere in that theme.

**Dying to dead,** on the commit that fills the counter:

1. One last 1.6s beat. From .35s the color drains from the edges to the middle over 1.8s, and the tunnel closes.
2. At 2.25s the prompt opens. A tap or a key during the drain opens it at once, and that press does nothing else.
3. If another dialog is open, the prompt waits for it to close.

**The prompt.** Escape and the backdrop do what the first button does.

> **{name}** · barcode and TAG (left out if they have none)
> Survived {n} sessions. · Died {date}.
> Your story ends here. NYTE City keeps the file.
> **[ Look around the sheet ]** [ Go to Home ] [ New character ]
> *Undo: that's not how it happened*

- Focus lands on *Look around the sheet*. One session reads "1 session", and with none the line is left out.
- The date is that of the newest activity entry that raised the marks. If the log no longer has one, the line is left out.
- **Undo** takes back the entry that killed them. It's there only while that is still the newest entry.
- **New character** does what Home's button does, and nothing is saved until the player changes something. This character stays on Home.

**Looking around.** Gray on every tab, dialogs and popovers included, with no tunnel. Everything still works.

- The alert reads **DEAD. Three Death Marks.** (the count from the data) with a button, **What now?**, that opens the prompt again. After *Look around*,
  focus lands on that button, or on the tab's heading where there's no alert.
- Main's intro reads *"Who you were."* The at-max line under the pips goes, since the alert says it.

**On Home,** the card is gray, and *Dead* stands where it says which tab you were on. Its buttons are unchanged.

**Coming back,** on any commit that ends Dying: the tunnel opens over 1s, and if they were dead the color floods back in 1s. One green wave runs out from the
middle in 1.35s. A band shows **Not tonight.** and one line:

| Marks they had | Line |
|---|---|
| 0 | You were dying. You stopped. |
| 1 | One mark. You'll remember it. |
| 2 | Two marks. One more and you were gone. |
| 3 | Three marks, and you came back anyway. |

It goes after 3.2s or at any tap or key, and that press still does what it was for. Focus doesn't move. The Undo toast shows as usual, clear of the band.

**Screen readers** hear each change once, through `announce()`: the marks, the death (the prompt's own title says it), and *Not tonight.* with its line.

**Reduced motion:** the tunnel, the gray and the band appear at once, with no beat, wave or drain. The prompt opens at once.

## 10. Worked examples, as named tests

1. *DD1: deathState says dying and dead.* None, 0, 1, 2 and 3 marks; marks of "x", −2 and 99; a counter with `max` 5 in a changed copy of the data; no
   `whileDying` at all. It never throws.
2. *DD1: each way in darkens the sheet.* The Condition picker, a pip, a hit while Dying, a failed check at Reset, a Reset that adds two.
3. *DD1: the third mark opens the prompt once.* Not on a tab change, a later commit, a reload or an import. From one mark to three in one Reset, too.
4. *DD1: each button does its job, and focus lands where §9 says.* Escape too.
5. *DD1: Undo from the prompt gives two marks,* the character equal to its copy from before, and no band.
6. *DD1: the killing commit raises no toast, and the one before it does.*
7. *DD1: What now? after another change has no Undo.*
8. *DD1: coming back plays from the ✕ and a Nanomed Kit, with the right line for 0 to 3 marks.* Not from the toast's Undo, the Activity Log's, or a mark lowered.
9. *DD1: nothing leaks.* From dead: Home by both paths, the wizard, a table, and another character's sheet have neither attribute.
10. *DD1: a GM's seat page and print show neither.*
11. *DD1: a dead character's card says Dead,* and a dying one's doesn't.
12. *DD1: reduced motion has every state and word, and no beat.*
13. *DD1: nothing in it loops.* Extend Decision 317's guard to the new rules.
14. *DD1: the character file is the same before and after the prompt, looking around and the band.*
15. `phone-check`: at two marks, in both themes at 320, 375 and 1280, every visible word passes §9's contrast rule with the dark laid over it, at the
    top of Main and of Trackers. The prompt fits 320×640 without a sideways scroll.

## 11. Mutations

- `dead` as `marks >= 3` in place of the counter's max (1). Name the Condition's id in code (1, with it renamed in the data).
- Leave `beatsFrom` returning null when only marks moved (2, 3). Open the prompt on state, not on the change (3).
- Clear the attributes in `renderMain` only (9). Set them from any character on screen (10).
- Play the band whenever Dying is gone (8, both undos). Keep the toast on death (6).
- Put the corner of the header back to the table's dark (15). Make the beat `infinite` (13).

## 12. Steps

1. `deathState` and test 1. 2. The beat's shape in `beatsFrom`, and the attributes on every screen (2, 9, 10). 3. The tunnel and the word colors, then
`phone-check`'s contrast row (15). **Stop here and look at it on a phone width in both themes.** 4. The beat and the veins. 5. The drain and the prompt
(3 to 7). 6. Looking around and Home's card (11). 7. Coming back (8). 8. Reduced motion, loops, the file (12 to 14). 9. `browser-check`, `phone-check`,
close-out. Commit after each step, and test as `CLAUDE.md` says.

## 13. Stop and ask

**Stop if:**
- a word can't reach 4.5:1 without making the tunnel lighter than the table in §9;
- the drain or the tunnel visibly stutters in real Chromium with the processor slowed four times;
- a test breaks that isn't about Dying, the toast or the roster card. One is expected to: `smoke-sheet-play-hits.test.mjs:244`
  marks the third Death Mark, then clears Dying, so it now meets the prompt and the band. Change its steps, not what it asserts.

**Traps:**
- **`filter` on `#app` breaks every fixed and sticky part inside it.** Drain the color with a full-window layer that has `backdrop-filter: grayscale(1)`.
- **A dialog is drawn above every layer,** so that layer doesn't reach it. Dialogs need their own `filter` while dead.
- **The tunnel's place in the stack.** Over the header (60) and under the toast, the open drawer and popovers. The drawer, Help and the encounter panel drop to
  30 when they're pinned, so there the tunnel does cover them, and their words need the brighter colors. The gray layer goes over all of it, menus (90) included. The one exception is a phone's
  encounter panel, which the tunnel, beat and veins come up over (§9).
- **The drawer, Help and the footer are outside `#app`.** Put the attributes and the brighter colors on the root.
- Both layers need `pointer-events: none` and `aria-hidden`, and must be left out of print.
- **`goHome` doesn't call `renderMain`.**
- **`commit()` raises the toast after `update()`,** so hiding it from inside the render does nothing.
- A timer that opens the prompt must check that the same character is still open and still dead. An Undo by keyboard, or Home, can come first.
- Without `backdrop-filter`, the page keeps its color. The prompt, the alert and *Dead* still say it, so that's fine.

## 14. Close-out

- **`close-the-session`,** for this tier: `npm run bump -- 0.127.0`, `CHANGELOG.md`, `npm run changelog`, a row in `log/shipped.md`, a log entry, and §3's three
  decisions with their INDEX lines. Decisions 107, 317 and 406 are marked superseded in part. This order moves to `archive/`, and its INDEX §2 row follows.
- **`DESIGN.md`:** a *Dying* entry beside *Hit landing*; a Major is no longer "the one beat past a second"; the gray and the prompt.
- **Changelog:**
  - *The Sheet, Look and feel: When you're Dying, the edges of the sheet close in and your heart pounds, more with every Death Mark.*
  - *The Sheet, New: On your third Death Mark the color drains away, and you choose what's next: look around, go Home or make a new character. Undo is there too.*
  - *The Sheet, Look and feel: Pull through, and the sheet lets you know it.*
  - *Shadows Character App, Improved: Home shows which of your characters are dead.*
- **PR title:** `DD1: Dying, death and coming back (Decisions N to N+2)`. The body has *Where the order didn't fit*. *Not checked* names a real phone
  and a screen reader, unless someone tried them.

**Before Ken merges:** he opens the build on his own phone, at two marks and through a death. The mockup passed there, but the build is new code.

**Review checklist**
- Try to reach death by every road: pips, a hit, a Reset that adds two, Admin, an import. Does the prompt ever open twice, or not at all?
- Break the order of things: Undo during the drain, Home during the drain, a hit with another dialog open, a second tab with the same character.
- Go from a dead character to a living one, to the wizard and to a table. Does any gray or dark follow?
- At two marks, read every tab at 375 in both themes. Then with the drawer, Help and the encounter panel, pinned and not.
- Dead: open every dialog, the catalogs, the tips. Is anything still in color? Does anything not work?
- Tab through the prompt. Can focus leave it? Where does it go on each way out?
- Get hurt, die and recover with reduced motion on. Is anything missing but the movement?
- Print a dying and a dead character. Compare with `main`.
- Break each guard in §11.

## 15. Handing it over

The two prompts in [`../WORK-ORDERS.md`](../../WORK-ORDERS.md), with this order's path and §13's traps.
