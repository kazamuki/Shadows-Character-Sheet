# Work order SK3: motion

**Plan:** [crank-skims](../crank-skims.md), session SK3. Its §9 (your route lights the line behind you; a full Trace floods the board).

**Status:** **proposed 2026-12-27** by Claude (Opus). Waits on Ken's answers in §4.
**Branch:** the builder's own, cut from `main`.
**Runs beside:** anything that stays out of `src/ui/skims*.js`, the skims' styles and `tools/skim-lab/`. SK4 waits on it.
**Tier:** Rule or shape (a new script, the app's first motion made in JavaScript, and a look Ken picks). **Switched off,** so no player sees it.

**See it move:** open [`SK3-screens/motion.html`](SK3-screens/motion.html) from disk. It's the app's own skims screen and rules with a prototype of this order in, a play button for
every beat, §4's choices to compare, quarter speed, reduced motion, and all five games to play.

**Pre-flight:** against `6019029a`, app 0.127.0, SK2 merged. Every beat was prototyped in a scratch copy of the app. Findings:
- **It fits one builder.** One new script of about 160 lines, a few class names in the drawings, and about 15 changed lines in `skims.js`. No split.
- **A redraw already does the hard part.** Every press replaces `#sk-view`'s contents, so a running beat goes with the elements it was on. Nothing has to be cancelled,
  and nothing on the page survives to be animated either: a beat plays on the **new** page, from where things were.
- **The app's motion kit doesn't fit.** `landedCls`, `beatsFrom` and `playBeats` hang on `commit()`, and a skim never commits. Its keyframes can't slide along a path the run
  decides. So these beats use `element.animate()`, which nothing in `src/ui` uses today. `calm()` is reused.
- **Motion changes nothing else.** 6,103 moves over 30 seeded runs of each game, once with motion and once under reduced motion: the run, the words, the message read out, the focus and
  the finished page were the same at every step. Under reduced motion no animation ever started.
- **Moving art swallowed taps.** Your mark, a hunter-killer or a Daemon sliding over a node took its click: 31 cases caught in the act (8, 9 and 14). One line of CSS brought it to none (§8).
- **A beat that throws stops the game.** The first prototype threw in Packet War, and the turn after it never settled. §8 has the rule.
- **No beat reaches a second.** The longest was 980 ms (two Daemons catching you), then a burn at 970 and 940. An ordinary move is 200.
- **The 0.7-second timer is safe.** A turn with nothing left ends 700 ms after the last press. The beat before it is over by about 540.
- **The end of a run shows whole** at 375×812, 375×667, 320×640, 844×390 and 1280×900: board, core, Trace, heading and points, with no scroll.
- **It's light enough.** With the processor slowed six times, ends of turns and burns stayed mostly under 34 ms a frame. The worst was one of 111 ms, as a burn starts at 1280 px.
- **Dying and dead don't fight it.** Dying's edges, veins and heartbeat (407) sit under the dialog's backdrop, never over the skim, and the heartbeat only starts from a commit, which a skim never
  makes. Dead (408), the whole dialog is gray and every beat still reads by shape. No change.
- **What broke with it in:** `build.test.mjs`'s script-order test, and nothing else in `test:fast`, `test:sheet`, `sample-table`, `codexpack` or `harness`.
  **`SK2 17: still` went on passing,** because it lists files by name and the new one isn't on it. §11 replaces it.
- **The lab's `motion.js` has faults, so it isn't ported** (the plan called it the starting point). Daemons slide straight across firewalls instead of along their path. Cable shows as live
  at once, with only the dull line under it animated. Its sliding art swallows taps. A surge loses the beat of the cable that caused it. A run can take 620 ms.
- **Next free decision on `main`:** 413.

**Carried over** (from SK2's review):
- The order's: a dialog wasn't swept against the rules that restyle every dialog. Done above, for Dying and dead.
- The order's: lab code was called "port it" unread. `motion.js` was read and run; its faults are above.
- The order's: "Run another" didn't say what Any does. §9 gives every beat its edge cases.
- The build's: five checks had no test though the PR said each failed. §11's guard test reads **every** `.animate(` in `src/ui`, and §14 has the reviewer count tests against §9's rows.

---

## 1. Goal and Done when

A player sees what just happened in a skim: what moved, what hit them, what they got, and that they won or burned. Nobody ever waits for it.

**Done when,** with `?skims=on`:
- Every row of §9 plays once, as Ken picked in §4.
- A press during any beat works at once, on the node or button that was pressed.
- Under reduced motion nothing in the dialog moves, and the page reads the same.
- No beat runs for a second or more, and nothing loops.
- The run, the words, the focus and what's saved are the same as without motion.
- The lab plays the same beats from the same script, and its own `motion.js` is gone.
- With the switch off, nothing on any screen differs from `main`.

## 2. Tier, versions, numbers

- **App, game data, character, table, pack:** no bump. It's switched off (173).
- **Changelog:** no line. SK4 writes the launch line.
- **Decisions:** one, **N**. **Flags:** none opened, none closed.

## 3. The decision, drafted in full

Written for §4's defaults. Change it to match what Ken picks.

```
N. **A skim's moves play once over a page that's already right, and the next press cuts them short.**
     *<date> · Ken + Claude · Touches: CRANK skims, SkimMotion, src/ui/skims-motion.js, element.animate, calm, skimAct, skimBegin, the 0.7-second turn, prefers-reduced-motion, Decision 317, Decision 412*
     - **Decided:** Each press draws the finished page first. Then art moves from where it was, once, in under a second: your mark, the enemies along their real paths, the
       dice, cable, the Trace. A win relights your route and rings the core. A burn floods the board outward from you. Buttons, cards and nodes never move, and moving art never takes a tap.
       Reduced motion, Undo, reopening and a reload play nothing. The beats use `element.animate()`, in that one script only.
     - **Why:** a turn changes three or four things at once, and a still page makes you hunt for them. A run is two minutes, so a beat that made you wait would be most of it.
     - **Rejected:** CSS keyframes, as the sheet has (a path the run decides can't be written ahead); the sheet's own beats (they hang on a commit, and a skim never commits);
       locking the board while a beat plays; <the win and burn options Ken didn't pick>.
     - **Replaces:** nothing. 317's rule holds: nothing loops.
     - **Revisit if:** a beat has to start from something other than a press, or the sheet's beats need a path too.
     - **Built:** no version moves (switched off); PR #…, log entry <date>.
```

## 4. Questions for Ken

Each one is at the top of the [page](SK3-screens/motion.html), side by side. One left blank is answered "Default".

| # | Question | Default |
|---|---|---|
| **SKQ15** | **What does a win look like?** **A.** Your route relights from the way in to the core, then the core rings (just under a second). **B.** The core rings, nothing else (the shortest). **C.** The network turns green, node by node, out from the core | **A.** It shows you the run you just made, and works in every game |
| **SKQ16** | **What does a burn look like?** **A.** The flood spreads from where they caught you. **B.** It closes in from the edges. **C.** The whole board cuts in at once (the shortest) | **A.** It starts on what went wrong |
| **SKQ17** | **Do you see the app's die?** **A.** It lands beside the message with your number, then the nodes you can reach light. **B.** Only the nodes light | **A.** Without it, the app's roll is a sentence. The still page gets the die too |
| **SKQ18** | **How does Start hand over?** **A.** The board opens out from the way in, where you stand (0.4 seconds). **B.** A straight cut | **A.** It shows you where you are before you look for it |

The rest of §9 isn't asked. The page plays each one, so Ken can say if one is wrong.

## 5. The assumption sweep

| What changes | What assumes the old way | What to do |
|---|---|---|
| A new script in `src/ui` | `index.html:49-51`; `build.test.mjs:25-27` (`BROWSER_JS`), `:124` (the test's name says "the skims' three"), `:142-144`, `:750` | Add it between `skims-art` and `skims`; "four" |
| | The lists of UI files in `engine.test.mjs:12135`, `:15303`, `:15367`, `:15375`, `:18817`, `rules.test.mjs:2655`, `tagbars.test.mjs:116` | **Leave them.** They look for rules and data in the UI, and `skims-words` and `skims-art` aren't on them either |
| | `CLAUDE.md` *Where things live* ("three more"), `README.md:58`, `SCHEMA.md` §1's `src/ui/` row | Name the fourth |
| The app is still | `SK2 17: still` (`smoke-sheet-skims.test.mjs:531`) | §11's guard replaces it |
| | `shadows.css:2965`'s comment, "nothing in it moves (SK3 adds motion)" | Say what does |
| | W43's guard (`build.test.mjs:384`) reads only CSS | Leave it; §11 covers `.animate(` |
| | `phone-check`'s `skims` pass uses `STILL`, which stops CSS animation only | Give its context `reducedMotion: "reduce"`: it measures boxes that hold moving art |
| `.route` in place of `.flow` in the drawings | The lab's `lab.css:63` loops `.flow` for ever | Delete the rule and its keyframes: nothing loops |
| The lab's own motion goes | `build.mjs:9` (`MOTION`), `lab.js:24`, `:157` (the Trace's `hit` class), `:237`; `lab.css:60` | Point `MOTION` at the app's script; drop the `hit` class and its rules; keep the lab's reduced-motion check |
| Motion is designed | `DESIGN.md` *Readouts* | One **CRANK skims** bullet: what moves, and "art moves, what you tap doesn't" |

## 6. Read first

- `src/ui/skims.js`: `skimBegin`, `skimAct`, `skimUndo`, `skimDraw`, `skimSettle`, `skimRunHtml`, and `skimTap` where a cable turns. `src/ui/skims-art.js` whole.
- `src/engine/skims.js`: the event codes `step` returns, `houndPath`, `huntPath`, `power`.
- `docs/plans/archive/motion.md` (the rules the sheet's motion keeps) and `DESIGN.md`'s *Readouts*. `calm()` in `src/ui/shared.js`.
- Decisions 317, 410 to 412. SK2's order §9, for where focus goes and the layout targets.
- **The prototype:** `SkimMotion` is in `SK3-screens/motion.html`, whole. Read it for the shapes and timings. **This order wins where they differ,** and three things there don't ship: `opts` and `set()` (they
  drive the page's choices), the branches Ken doesn't pick, and the loose `if (!calm())` checks in its `skims.js` (§8 has one door).

## 7. Out of scope

- Points kept, the board, paper, Help, the launch, the changelog (SK4). `FEATURES.skims` stays off.
- Any rule, number, word or event in `src/engine/skims.js`. If a beat seems to need a new event, stop (§13).
- Sound, vibration, haptics.
- The way in on CRANK's popout, and the setup's own controls: still.
- Moving the sheet's beats to `element.animate()`.

## 8. The shapes

**`src/ui/skims-motion.js`,** one top-level `const SkimMotion`, loaded after `skims-art.js`. No state, no timers, no `requestAnimationFrame`, no words. It reads `Skims` and `SkimArt.C`.

| Member | Given | Does |
|---|---|---|
| `play(box, { a, b, events, turnBy, trail })` | The dialog's box, already drawn; the run before the press and after; every event between; the board's turn; your route | Plays §9's rows. Returns at once if there's no board, `animate` isn't there (jsdom), or `a` and `b` are different games |
| `open(box, turnBy)` | A run just started | Start's row |
| `twist(box)` | A cable just turned | That row |
| `MS` | | The timings of §9, in one place, for the tests |

**Two ways to start an animation, both inside that script:**
- `go`: something **arriving**. It waits hidden through its delay (`fill: "backwards"`).
- `flick`: a **flash** over something already there. It waits as the page stands (`fill: "none"`). With the other fill, a delayed Trace flash sat white through the whole wait, and the flood's squares covered the board before they started.

Neither ever uses `forwards` or `both`, so what's left when a beat ends is the drawn page. Neither sets `iterations`.

**Extra art** (rings, the flood's squares) is added to the board's `svg` with `class="beat"`, `aria-hidden="true"`, `pointer-events="none"`, and removed when it finishes.

**In `skims.js`:**
- **One door:** `skimMoves(f)` runs `f` unless `calm()`, inside a `try`; an error is logged and dropped. All three `SkimMotion` calls go through it. **A beat that breaks can't stop a run.**
- **One beat a press.** A surge rolls inside the lay that caused it, so `skimAct` runs inside `skimAct`. The outer one keeps the run from before the press and every event since, and plays once, after the last draw and **before** `skimSettle()`.
- **`skim.rolled`** (SKQ17 A): the number on the action die just rolled, drawn with `SkimArt.die` in the message until the next action. Undo and a new run clear it. It isn't saved. The player's own dice show it too.
- `skimUndo`, a restored run, `jack`, `stay` and the setup play nothing.

**In `skims-art.js`,** class names only: `route` (both lines of your route, in place of `flow`), `live` (a cable's bright line), `draft` (the cable being placed), `core`, and Packet War's `gone` and `shut` around a passed Cipher and one still up.
`joins`, labels and `aria` don't move.

**In `shadows.css`,** one rule, so moving art never takes a tap and each node's still square does:
```css
.modal-skims .room .hot>:not(.pad0){pointer-events:none}
```

## 9. The UI: every beat

One curve unless it says otherwise: `cubic-bezier(.16,1,.3,1)`, fast then easing in. Magenta is only harm; gold is a key or something spent; violet a cache; green the core and healing.

**For every row:** a second press works at once, redraws, and the old beat is gone. Reduced motion shows the finished page.

| # | What happens | What moves | How long | What it tells you |
|---|---|---|---|---|
| 1 | **The dialog opens** | The app's own dialog entrance. Nothing added | 160 ms | |
| 2 | **Start** (SKQ18) | The board opens in a circle from the way in. Packet War's opens from the left | 420 | Where you are |
| 3 | **A roll** (SKQ17) | The die drops into the message; then the rings on nodes you can reach fade up | 240; rings 180, from 120 | Your number, and what it opened |
| 4 | **A roll of two** | Every die drops into its button, each pair's second 50 ms behind | 290 | Two choices |
| 5 | **You move** | Your mark slides one node; your route lights behind it | 200 | Which way you went |
| 6 | **A key, a cache** | A gold or violet ring as you arrive, and its icon in the header jumps | Ring 380, icon 300, from 140 | You have it |
| 7 | **Into a scan grid** | You arrive, then a magenta ring, then the Trace (row 15) | From 140 | Stepping in cost you |
| 8 | **Ghost Sweep's turn ends** | Every scanner and its grid swings a quarter turn. If one lands on you, the ring and Trace come after | 280 | Where they look now, and what caught you |
| 9 | **Hunter-Killer's turn ends** | Each runs along the nodes it really crosses, at a steady pace. If one crosses you, the ring lands **as it does** | 80 a node, 400 at most | Which one got you, and where |
| 10 | **Split-Die's Daemons** | The same, along their dotted path | The same | |
| 11 | **A block or a firewall lands** | It drops from a little larger into place | 220 | Where it went |
| 12 | **Scramble, Erase** | A gold ring on that node | 380 | It worked |
| 13 | **A cable: placed, turned, laid** | Placed: nothing. Turned: it turns, on the board and in the message. Laid: it seats, then the current lights each cable **from the way in outward** | 140; 220; 60 a node, 420 at most | What it joined |
| 14 | **A surge or feedback** | After the current: the surge's firewall lands, or a magenta ring on the cable that shorted | 220 or 380, after 13 | The cable first, then its price |
| 15 | **Trace goes up** | Each new segment flashes white, left to right, when the harm lands | 400, 60 apart | How much |
| 16 | **Trace is cleared** | The green line round the meter that a heal gets on the sheet | 350 | |
| 17 | **Packet War: a play** | Your mark moves up; the Cipher it passed is ticked or crossed; the next hidden one shows. Lost: a magenta ring, then the Trace | 200, then 220 from 120 | What you beat, what's next |
| 18 | **A win** (SKQ15) | **A:** your route redraws from the way in to the core, then the core swells once and its ring lands. Circuit Breach: the live cables flash in that order. In all of them your points start gold | 600, then 380 from 480 | The run you made |
| 19 | **A burn** (SKQ16) | The last hit lands. **A:** magenta spreads from you, a node at a time, and the flood stays under the board. Circuit Breach spreads from the way in, Packet War from the Cipher that did it, by column | 45 a step, 300 a node | What went wrong, and that it's over |

**Edge cases:**
- **Two things in one press** play as one beat, in the order they happened: 5 before 6 and 7; 8 to 10 before the hit; 13 before 14; the last hit before 19.
- **A turn that ends itself** plays its row like one you ended. **A run that ends on a key press** plays 18 or 19 with focus on the heading, as now.
- **Run another** plays row 2, whatever the last run's game was. So does Start with Any.
- **A turned board:** every direction and path goes through the board's quarter turn. Test it at all four.
- **A scramble that finds its scanner already blind:** a ring only where the blind count went up. None, no ring.
- **The core with you on it** has shrunk to its corner. It swells there.
- **A cache lit by current** rings on its own node as the current reaches it.

**What deliberately stays still:** buttons, Packet War's cards (the hand closes up at once), nodes and their squares, labels like "Move" and "Burns", the message's words, the numbers in the header, the setup, the way in, own-dice entry,
cloak, spending Buffer, a phase changing, Jack out, Undo, and a run coming back. If you can press it or read it, it doesn't move.

**Layout:** SK2's targets hold, with the die in the message. Nothing in this order changes a box's size, with that one exception.

## 10. Worked examples, as named tests

jsdom has no `Element.animate`, so these stub it and record each call (element, frames, options). In `tests/smoke-sheet-skims.test.mjs`.

- **`SK3 1: a move slides your mark from where it was`**: Ghost Sweep, one step right on an unturned board: `.you` from `translate(-100px,0px)`, 200 ms. The same step on a board turned once: from `translate(0px,-100px)`.
- **`SK3 2: a hunter-killer runs the nodes it crosses`**: one that crosses 3 nodes gets 4 frames and 240 ms; one that crosses 9 gets 10 frames and 400.
- **`SK3 3: the hit lands as it crosses you`**: you're on the 2nd of 4 nodes: the ring's delay is 160.
- **`SK3 4: Trace flashes only what it gained`**: 1 to 3 flashes segments 2 and 3, 60 ms apart. At the top of the meter, never past the last.
- **`SK3 5: the current runs from the way in`**: a cable that joins three more lights them in `power`'s order, 60 ms apart.
- **`SK3 6: a surge and its cable are one beat`**: `play` runs once, `a` is the run before the lay, and `events` has both the lay's and the surge's.
- **`SK3 7: a win and a burn, as Ken picked`**: rows 18 and 19, in Ghost Sweep, Packet War and Circuit Breach.

## 11. Tests beyond the examples

- **`SK3 8: still under reduced motion`**: with `matchMedia` answering reduce, a whole run of each game, a turned cable and a Start call `animate` 0 times.
- **`SK3 9: motion changes nothing`**: a seeded run of each game, played twice, with motion and with none. After every press the run, the HTML (without `.beat`), the message read out and the focus match.
- **`SK3 10: a beat that throws doesn't stop the run`**: `play` throws; the turn still ends itself and the next press works.
- **`SK3 11: nothing plays on Undo, reopening, reload, Jack out or a tap that does nothing`**.
- **`SK3 12: one way to move`**, in `build.test.mjs`, in place of `SK2 17`: over **every** file in `src/ui`, read from the folder and not a list, `.animate(` appears only in `skims-motion.js`;
  that file has no `iterations`, `setTimeout`, `setInterval`, `requestAnimationFrame`, `"forwards"` or `"both"`; every `SkimMotion.` in `skims.js` is inside `skimMoves(`. The skims' CSS keeps SK2 17's check: no `animation`, no `transition`.
- **`SK3 13: no beat reaches a second`**: over the runs of 9, no call's `delay + duration` is 1,000 or more.
- **A `skimsMotion` pass in `tools/phone-check.mjs`,** motion on, at 375×812: for each game, press, then ask `elementFromPoint` at the center of every node at 0, 60 and 150 ms: each answers with its own node. Buttons don't move.
  No sideways scroll while a beat plays.

**Mutation-test:** take out the `pointer-events` rule (the phone pass); the `try` (10); `calm()` from the door (8); the outer-only guard in `skimAct` (6); the board's turn in `at` (1); swap `houndPath` for a straight line (2);
give a flash `fill: "backwards"` (4: assert the option); add a bare `.animate(` to `sheet.js` (12). Say in the PR which test killed each.

## 12. Steps

1. `git submodule update --init private`; `npm run test:fast`.
2. The tests of §10 and §11, failing.
3. The class names in the drawings and the CSS rule. Rebuild the lab. `test:fast`: only `SK3` tests fail.
4. `skims-motion.js` with rows 5 to 7 and 15, the door in `skims.js`, and the script lists of §5. Play Ghost Sweep.
5. The other rows, a game at a time. Then 2, 3, 18 and 19, as Ken picked.
6. The lab onto the app's script; delete `tools/skim-lab/motion.js`. Play one run of each game there.
7. The dev preview with `?skims=on`: all five on a phone width and a wide one, one with reduced motion, one by keyboard. Put it beside `SK3-screens/motion.html`.
8. The mutation tests.
9. Before the push: `test:fast`, `sample-table`, `codexpack`, `npm run test:sheet`, `npm run browser-check` (`index.html` changed) and `phone-check`.

## 13. Stop and ask

**Stop if:**
- a beat needs a new event, or any change in `src/engine/skims.js`;
- one can't be done without moving, delaying or disabling something you press;
- the finished page differs from the page without motion;
- something on `main` changes with the switch off;
- a beat Ken approved looks wrong in the app in a way the page didn't show.

**Not a stop:** the script-order test; a few milliseconds' change to a timing in §9, if it stays under a second and the PR says so; a warning that a test file is untimed.

## 14. Close-out

The `close-the-session` skill, *Rule or shape*:
- Decision N, with its `INDEX.md` line beside 411 and 412.
- `CLAUDE.md`, `README.md`, `SCHEMA.md` §1 and `DESIGN.md`, as §5 says.
- The plan: SK3's row **built**, the SKQ answers. `STATE.md`'s row: SK4's order next. The log entry, and a row in `shipped.md` ("no version moves").
- **PR title:** `SK3: the skims move, once (Decision N)`. The template's sections, with **Where the order didn't fit**.

**Review checklist:**
- [ ] Each of §9's 19 rows, seen in the app at quarter speed (`document.getAnimations()` and `playbackRate`), beside Ken's page.
- [ ] Every row has a test, or the PR says which don't. Count them.
- [ ] The reviewer's own seeded runs of all five games, motion against none: same run, words, focus and finished page.
- [ ] Taps in the middle of a move, on the phone width, with a real pointer.
- [ ] Reduced motion switched on halfway through a run.
- [ ] Row 8 to 10 on boards turned 0, 1, 2 and 3 times.
- [ ] Nothing magenta that isn't harm. Every beat has a word or a mark on the still page saying the same thing.
- [ ] Switch off: Main, Trackers and CRANK's popout give the same HTML as `main`, by script.
- [ ] The lab builds, opens from disk and plays, with no second copy of the motion. `git grep "motion.js"` finds nothing stale.
- [ ] None of the preview's switches (`opts`, `set`) or unpicked branches shipped.
- [ ] The mutation tests, re-run.

## 15. Handing it over

The two prompts in `docs/WORK-ORDERS.md`, with this order's path. Its traps:
- **Draw first, then move.** `skimDraw` throws the old elements away. Anything held from before it is gone.
- **`skimAct` calls itself** on a surge. Play in the outer one only, with the outer one's `a`.
- **Move the inner group.** Each piece sits in a group whose `transform` attribute places it; a CSS transform on that one replaces it and the piece jumps to the corner. Animate the group inside (`.you`, `.turns`, `.wall`).
- **`transform-origin` in an `svg`** is the board's corner unless you say so. Rings name their own center.
- **Don't measure the page to work out a move.** The run knows both squares, and `at()` turns the board.
- **`b.walls` isn't there in Packet War,** and `a.blocks` only in Hunter-Killer. Ask first.
- **jsdom has no `animate`,** so without the stub every test here passes by doing nothing.
- **`document.getAnimations()` still lists a finished one for a moment.** Wait for `finished`, not a fixed time.
- **The preview page is for looking at.** Don't build from it, and don't add it to any test's list.
