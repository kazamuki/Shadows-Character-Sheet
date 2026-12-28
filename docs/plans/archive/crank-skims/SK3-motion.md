# Work order SK3: motion

**Plan:** [crank-skims](../crank-skims.md), session SK3. Its §9 (your route lights the line behind you; a full Trace floods the board).

**Status:** **approved 2026-12-27** by Ken ("Approve it", in the conductor's session, after seeing the fixed page). Not built yet. Drafted the same day by Claude (Opus). **Ken answered §4 the same day: A for all four,** with one change, to Circuit Breach's win. That's in (row 18).
**Branch:** the builder's own, cut from `main`.
**Runs beside:** anything that stays out of `src/ui/skims*.js`, the skims' styles and `tools/skim-lab/`. SK4 waits on it.
**Tier:** Rule or shape (a new script, the app's first motion made in JavaScript, and a look Ken picks). **Switched off,** so no player sees it.

**See it move:** open [`SK3-screens/motion.html`](SK3-screens/motion.html) from disk. It's the app's own skims screen and rules with a prototype of this order in, a play button for
every beat, as Ken picked them, Circuit Breach's win at the top, quarter speed, reduced motion, and all five games to play.

**Pre-flight:** against `6019029a`, app 0.127.0, SK2 merged. Every beat was prototyped in a scratch copy of the app. Findings:
- **It fits one builder.** One new script of about 160 lines, small changes to the drawings, and about 20 changed lines in `skims.js`. No split.
- **A redraw already does the hard part.** Every press replaces `#sk-view`'s contents, so a running beat goes with the elements it was on. Nothing has to be cancelled,
  and nothing on the page survives to be animated either: a beat plays on the **new** page, from where things were.
- **The app's motion kit doesn't fit.** `landedCls`, `beatsFrom` and `playBeats` hang on `commit()`, and a skim never commits. Its keyframes can't slide along a path the run
  decides. So these beats use `element.animate()`, which nothing in `src/ui` uses today. `calm()` is reused.
- **Motion changes nothing else.** 6,103 moves over 30 seeded runs of each game, once with motion and once under reduced motion: the run, the words, the message read out, the focus and
  the finished page were the same at every step. Under reduced motion no animation ever started.
- **Moving art swallowed taps.** A piece sliding over a node took its click. Sliding a copy that can't be tapped fixes most of it; art that lands from a larger size still took taps at a neighbor's
  **edge** (13 of 8,000 probes), until one line of CSS (§8). With both, none.
- **Things that moved but couldn't be seen.** After Ken's note, every win, burn and turn was filmed frame by frame. Six faults, all fixed on the page and in §9:
  - **Current** only faded in a thin line over cable already drawn live, so a win showed the last cable alone, and several cables joining showed as one step. Relays didn't change at all.
  - **Packet War's core never rang:** its drawing has no ring. Its line also jumped ahead of your mark.
  - **A burn's first square covered the hit** that caused it.
  - **A sliding piece went under every node drawn after it.** Moving up or left, your mark started out hidden.
  - **The harm ring was gone in 150 ms,** magenta on a magenta grid.
  - **Your points flashed gold** while everyone was watching the board.
- **A beat that throws stops the game.** The first prototype threw in Packet War, and the turn after it never settled. §8 has the rule.
- **No beat reaches a second.** The longest are 980 ms: a burn after a long enemy run, Circuit Breach's win, and two Daemons catching you. An ordinary move is 200.
- **The 0.7-second timer is safe.** A turn with nothing left ends 700 ms after the last press. The beat before it is over by 540.
- **The end of a run shows whole** at 375×812, 375×667, 320×640, 844×390 and 1280×900: board, core, Trace, heading and points, with no scroll.
- **It's light enough.** With the processor slowed six times, ends of turns and burns stayed mostly under 34 ms a frame. The worst was one of 111 ms, as a burn starts at 1280 px.
- **Dying and dead don't fight it.** Dying's edges, veins and heartbeat (407) sit under the dialog's backdrop, never over the skim, and the heartbeat only starts from a commit, which a skim never
  makes. Dead (408), the whole dialog is gray and every beat still reads by shape. No change.
- **What broke with it in:** `build.test.mjs`'s script-order test, and nothing else in `test:fast`, `test:sheet`, `sample-table`, `codexpack` or `harness`.
  **`SK2 17: still` went on passing,** because it lists files by name and the new one isn't on it. §11 replaces it.
- **The lab's `motion.js` has faults, so it isn't ported** (the plan called it the starting point). Daemons slide in one straight line instead of along their dotted path. Cable shows as live
  at once. Its sliding art swallows taps. A surge loses the beat of the cable that caused it. A run can take 620 ms.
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
       dice, cable, the Trace. A win lights your route from the way in, dark first in Circuit Breach, then rings the core. A burn shows the hit, then floods the board outward from it. Buttons, cards and nodes never move, and moving art never takes a tap.
       Reduced motion, Undo, reopening and a reload play nothing. The beats use `element.animate()`, in that one script only.
     - **Why:** a turn changes three or four things at once, and a still page makes you hunt for them. A run is two minutes, so a beat that made you wait would be most of it.
     - **Rejected:** CSS keyframes, as the sheet has (a path the run decides can't be written ahead); the sheet's own beats (they hang on a commit, and a skim never commits);
       locking the board while a beat plays; a win that only
       rings the core, or turns the network green (Ken: the run you made is the point); a burn that closes in, or cuts in at once; a roll with no die; a straight cut at Start.
     - **Replaces:** nothing. 317's rule holds: nothing loops.
     - **Revisit if:** a beat has to start from something other than a press, or the sheet's beats need a path too.
     - **Built:** no version moves (switched off); PR #…, log entry <date>.
```

## 4. Questions for Ken

**All four answered 2026-12-27, after playing the page: A, the default.** The options he passed over are in §3's *Rejected*.

| # | Question | Ken's answer |
|---|---|---|
| **SKQ15** | What does a win look like? | **A, your route relights,** then the core rings. **One change, to Circuit Breach:** "it just showed the last node to the goal - it should start from the "in" block and follow the circuit you just made". Row 18 |
| **SKQ16** | What does a burn look like? | **A, it spreads** from where they caught you |
| **SKQ17** | Do you see the app's die? | **A, it lands** beside the message, then the nodes you can reach light. The still page gets the die too |
| **SKQ18** | How does Start hand over? | **A, the board opens out** from the way in, where you stand |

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
- **The prototype:** `SkimMotion` is in `SK3-screens/motion.html`, whole. Read it for the shapes and timings. **This order wins where they differ,** and two things there don't ship: `opts` and `set()` (the page's quarter speed), and the loose `if (!calm())` checks in its `skims.js` (§8 has one door).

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
- `glide`: a **piece crossing nodes** (`.you`, `.d0`, `.h0`…). A copy of its group slides on top of the board while the real one is hidden, and is removed as it lands. In its own node it would pass under every node drawn after it.

Neither ever uses `forwards` or `both`, so what's left when a beat ends is the drawn page. Neither sets `iterations`.

**Extra art** (rings, sliding copies, the flood's squares) is added to the board's `svg` with `class="beat"`, `aria-hidden="true"`, `pointer-events="none"`, and removed when it finishes. From the bottom: squares and copies, then rings, so a hit is never covered.

**In `skims.js`:**
- **One door:** `skimMoves(f)` runs `f` unless `calm()`, inside a `try`; an error is logged and dropped. All three `SkimMotion` calls go through it. **A beat that breaks can't stop a run.**
- **One beat a press.** A surge rolls inside the lay that caused it, so `skimAct` runs inside `skimAct`. The outer one keeps the run from before the press and every event since, and plays once, after the last draw and **before** `skimSettle()`.
- **`skim.rolled`** (SKQ17 A): the number on the action die just rolled, drawn with `SkimArt.die` in the message until the next action. Undo and a new run clear it. It isn't saved. The player's own dice show it too.
- `skimUndo`, a restored run, `jack`, `stay` and the setup play nothing.

**In `skims-art.js`,** class names: `route` (both lines of your route, in place of `flow`), `draft` (the cable being placed), `core`, and Packet War's `gone` and `shut` around a passed Cipher and one still up.
`joins`, labels and `aria` don't move. **Two drawings change,** or there's nothing to see move:
- **Live cable and a live relay** are drawn as the dead one with the lit one on top, in `<g class="live">`. The page looks the same, and one fade takes a cable from gray to lit. A relay's group takes `pipe` too.
- **Packet War's won core** gets the green ring the other games have (`halo`).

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
| 7 | **Into a scan grid** | You arrive, then the harm ring: **white first, then magenta,** so it shows on a magenta grid. Then the Trace (row 15). Every harm ring below is this one | 380, from 140 | Stepping in cost you |
| 8 | **Ghost Sweep's turn ends** | Every scanner and its grid swings a quarter turn. If one lands on you, the ring and Trace come after | 280 | Where they look now, and what caught you |
| 9 | **Hunter-Killer's turn ends** | Each runs along the nodes it really crosses, at a steady pace. If one crosses you, the ring lands **as it does** | 80 a node, 400 at most | Which one got you, and where |
| 10 | **Split-Die's Daemons** | The same, along their dotted path, over firewalls as the rules let them | The same | |
| 11 | **A block or a firewall lands** | It drops from a little larger into place | 220 | Where it went |
| 12 | **Scramble, Erase** | A gold ring on that node | 380 | It worked |
| 13 | **A cable: placed, turned, laid** | Placed: nothing. Turned: it turns, on the board and in the message. Laid: it seats, still gray. Then the current runs **from the way in outward:** each cable and relay it reaches goes from gray to lit, all those the same number of steps along together | Turn 140; seat 140; 80 a step, 320 at most, each 100 | What it joined |
| 14 | **A surge or feedback** | After the current: the surge's firewall lands, or the harm ring on the cable that shorted | 220 or 380, after 13 | The cable first, then its price |
| 15 | **Trace goes up** | Each new segment flashes white, left to right, when the harm lands | 400, 60 apart | How much |
| 16 | **Trace is cleared** | The green line round the meter that a heal gets on the sheet | 350 | |
| 17 | **Packet War: a play** | Your mark moves up, the line lighting behind it; the Cipher it passed is ticked or crossed; the next hidden one shows. Lost: the harm ring, then the Trace | 200, then 220 from 120 | What you beat, what's next |
| 18 | **A win** | Your route starts dark and lights from the way in to the core. Then the core swells once, its ring lands, and your points go gold | Route 600, core 360 from 480: 840 | The run you made |
| 18c | **Circuit Breach's win** | The last cable seats. Then **all the live cable goes dark** except the way in. It lights again **cable by cable from the way in, along the path that reached the core,** the last cable in its turn like the rest. Then the core, as above. Live cable off that path stays dark until the core rings, then comes back together | Seat 140; dark by 160; path 180 to 620, whatever its length; core and the rest from 620: 980 | The circuit you made, from the way in |
| 19 | **A burn** | The last hit lands and shows on its own for a moment. Then magenta spreads from there, a node at a time, and the flood stays under the board. It starts from you; in Circuit Breach from the cable that shorted, or the one just laid; in Packet War from the Cipher that did it, by column | 120 after the hit; 45 a step, less if it would pass 980; 240 a node. Circuit's current takes 160 at most | What went wrong, and that it's over |

**Edge cases:**
- **Two things in one press** play as one beat, in the order they happened: 5 before 6 and 7; 8 to 10 before the hit; 13 before 14; the last hit before 19.
- **A turn that ends itself** plays its row like one you ended. **A run that ends on a key press** plays 18 or 19 with focus on the heading, as now.
- **Run another** plays row 2, whatever the last run's game was. So does Start with Any.
- **A turned board:** every direction and path goes through the board's quarter turn. Test it at all four.
- **A scramble that finds its scanner already blind:** a ring only where the blind count went up. None, no ring.
- **The core with you on it** has shrunk to its corner. It swells there.
- **A cache lit by current** rings on its own node as the current reaches it.
- **Which path reached the core** when there's more than one: the shortest. Walk `power`'s list back from the core; the first node on it that feeds each one is the way the current came.
- **The longest circuit there is,** 20 nodes counting the way in (T1, board 0; the page has it), lights in the same 440 ms as the shortest.

**What deliberately stays still:** buttons, Packet War's cards (the hand closes up at once), nodes and their squares, labels like "Move" and "Burns", the message's words, the numbers in the header, the setup, the way in, own-dice entry,
cloak, spending Buffer, a phase changing, Jack out, Undo, and a run coming back. If you can press it or read it, it doesn't move.

**Layout:** SK2's targets hold, with the die in the message. Nothing in this order changes a box's size, with that one exception.

## 10. Worked examples, as named tests

jsdom has no `Element.animate`, so these stub it and record each call (element, frames, options). In `tests/smoke-sheet-skims.test.mjs`.

- **`SK3 1: a move slides your mark from where it was`**: Ghost Sweep, one step right on an unturned board: a copy of `.you` from `translate(-100px,0px)`, 200 ms, last in the `svg` but for rings, with the real one hidden for the same 200. The same step on a board turned once: from `translate(0px,-100px)`.
- **`SK3 2: a hunter-killer runs the nodes it crosses`**: one that crosses 3 nodes gets 4 frames and 240 ms; one that crosses 9 gets 10 frames and 400.
- **`SK3 3: the hit lands as it crosses you`**: you're on the 2nd of 4 nodes: the ring's delay is 160.
- **`SK3 4: Trace flashes only what it gained`**: 1 to 3 flashes segments 2 and 3, 60 ms apart. At the top of the meter, never past the last.
- **`SK3 5: the current runs from the way in`**: a cable that joins a relay and two more past it fades in four `.live` groups 80 ms apart, by steps from the way in. Two branches at the same step start together. Each fade starts at opacity 0.
- **`SK3 6: a surge and its cable are one beat`**: `play` runs once, `a` is the run before the lay, and `events` has both the lay's and the surge's.
- **`SK3 7: a win lights the run you made`**: rows 18 and 18c, in all five games.
  In Circuit Breach, with a branch off the path, on a short circuit and on the 20-node one: **every node on the path is at 0 when the first one starts to light;** they start in path order from the way in, evenly;
  the cable just laid is animated once; the core starts no earlier than the last one ends; the branch lights with the core. Every game's drawing has a core ring to land.
- **`SK3 7b: a burn starts where it went wrong`**: the first square is over you, the shorted cable, or the Cipher, and starts 120 ms after the hit. Rings are above the squares.

## 11. Tests beyond the examples

- **`SK3 8: still under reduced motion`**: with `matchMedia` answering reduce, a whole run of each game, a turned cable and a Start call `animate` 0 times.
- **`SK3 9: motion changes nothing`**: a seeded run of each game, played twice, with motion and with none. After every press the run, the HTML (without `.beat`), the message read out and the focus match.
- **`SK3 10: a beat that throws doesn't stop the run`**: `play` throws; the turn still ends itself and the next press works.
- **`SK3 11: nothing plays on Undo, reopening, reload, Jack out or a tap that does nothing`**.
- **`SK3 12: one way to move`**, in `build.test.mjs`, in place of `SK2 17`: over **every** file in `src/ui`, read from the folder and not a list, `.animate(` appears only in `skims-motion.js`;
  that file has no `iterations`, `setTimeout`, `setInterval`, `requestAnimationFrame`, `"forwards"` or `"both"`; every `SkimMotion.` in `skims.js` is inside `skimMoves(`. The skims' CSS keeps SK2 17's check: no `animation`, no `transition`.
- **`SK3 13: no beat reaches a second`**: over the runs of 9, no call's `delay + duration` is 1,000 or more.
- **A `skimsMotion` pass in `tools/phone-check.mjs`,** motion on, at 375×812: for each game, press, then ask `elementFromPoint` at the center of every node **and just inside its four edges,** at 0, 60 and 150 ms: each answers with its own node. (Centers alone pass without §8's rule.) Include a surge and a laid cable. Buttons don't move.
  No sideways scroll while a beat plays.

**Mutation-test:** take out the `pointer-events` rule (the phone pass); the `try` (10); `calm()` from the door (8); the outer-only guard in `skimAct` (6); the board's turn in `at` (1); swap `houndPath` for a straight line (2);
give a flash `fill: "backwards"` (4: assert the option); tint live cable in place of darkening it, or light the path from the core (7); animate the laid cable twice (7);
drop Packet War's ring (7); slide the piece in its own node (1); start the flood with the hit (7b); add a bare `.animate(` to `sheet.js` (12). Say in the PR which test killed each.

## 12. Steps

1. `git submodule update --init private`; `npm run test:fast`.
2. The tests of §10 and §11, failing.
3. The class names in the drawings and the CSS rule. Rebuild the lab. `test:fast`: only `SK3` tests fail.
4. `skims-motion.js` with rows 5 to 7 and 15, the door in `skims.js`, and the script lists of §5. Play Ghost Sweep.
5. The other rows, a game at a time. Then 2, 3, 18 and 19.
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
- [ ] Each of §9's rows, **filmed**: pause every animation, step it 60 ms at a time and look at each frame. Would a person see what the row says moves? A test that an animation ran isn't an answer. At quarter speed (`document.getAnimations()` and `playbackRate`), beside Ken's page.
- [ ] Every row has a test, or the PR says which don't. Count them.
- [ ] The reviewer's own seeded runs of all five games, motion against none: same run, words, focus and finished page.
- [ ] Taps in the middle of a move, on the phone width, with a real pointer.
- [ ] Reduced motion switched on halfway through a run.
- [ ] Row 8 to 10 on boards turned 0, 1, 2 and 3 times.
- [ ] Nothing magenta that isn't harm. Every beat has a word or a mark on the still page saying the same thing.
- [ ] Switch off: Main, Trackers and CRANK's popout give the same HTML as `main`, by script.
- [ ] The lab builds, opens from disk and plays, with no second copy of the motion. `git grep "motion.js"` finds nothing stale.
- [ ] Neither of the preview's switches (`opts`, `set`) shipped.
- [ ] The mutation tests, re-run.

## 15. Handing it over

The two prompts in `docs/WORK-ORDERS.md`, with this order's path. Its traps:
- **Draw first, then move.** `skimDraw` throws the old elements away. Anything held from before it is gone.
- **`skimAct` calls itself** on a surge. Play in the outer one only, with the outer one's `a`.
- **Move the inner group.** Each piece sits in a group whose `transform` attribute places it; a CSS transform on that one replaces it and the piece jumps to the corner. Animate the group inside (`.you`, `.turns`, `.wall`).
- **`transform-origin` in an `svg`** is the board's corner unless you say so. Rings name their own center.
- **An animation that runs isn't one you can see.** The page's first version animated a tint over the same color, and a ring that wasn't drawn. Look at the frames.
- **`power`'s list is in order of steps from the way in,** so depth and the path back can both be read off it. Relays and the way in join on all four sides.
- **Don't measure the page to work out a move.** The run knows both squares, and `at()` turns the board.
- **`b.walls` isn't there in Packet War,** and `a.blocks` only in Hunter-Killer. Ask first.
- **jsdom has no `animate`,** so without the stub every test here passes by doing nothing.
- **`document.getAnimations()` still lists a finished one for a moment.** Wait for `finished`, not a fixed time.
- **The preview page is for looking at.** Don't build from it, and don't add it to any test's list.
