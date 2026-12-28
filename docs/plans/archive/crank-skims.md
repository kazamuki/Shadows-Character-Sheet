# Plan — CRANK skims: a hacking game between jobs

**Status:** **closed 2026-12-27**: SK0 to SK4 built (Decisions 410 to 415; app 0.128.0, the launch). It leaves:
§9's *Still open, for playtesting*, SKQ9, F49 and a crew board. Proposed 2026-12-24 by Claude (Opus), from Ken's ask and the prototype he built with Gemini that day; revised
the same day after Ken's first answers (§7) and the full engine. Ken approved **SK0** the same day and it's built (§9).
**Trimmed 2026-12-27** on Ken's ask: an easter egg, as streamlined as it can be, with a motion pass of its own (§6). SK1's order is drafted
([`crank-skims/SK1-the-rules.md`](crank-skims/SK1-the-rules.md)) and **approved** the same day. Nothing is a decision until the session that builds it numbers it in `SCHEMA.md` §4. Its sessions are `SK`_n_ and its questions `SKQ`_n_.
**Sources,** all Ken's, outside the repo: the v11 lab (a playable page), its engine and config exports, the print sheet, the
simulation reports and Gemini's handoff summary. `2625`, `0550`, `0460`. Decisions 11, 169, 173, 239, 297.
**Tier:** *Rule or shape*, SK1 on. SK0 is a page outside the app.

Ken: "a hacking mini game that can be played during downtime between your turn to RP, or just as a fun diversion." It has to
play the same on a screen and with a pencil, and nobody should need the app to play it.

---

## 1. What a skim is

A small solo intrusion off CRANK. Pick a tier, roll which of five games you get and which of five boards it's on, then beat
it before your **Trace** fills. **Buffer**, from your SMART Deck, is what you spend to survive. An Interface check first can
earn a little more of either. A win scores **points**.

| d10 | Game | The hook |
|---|---|---|
| 1–2 | Packet War | Spend six d10s, played as cards, against a stack |
| 3–4 | Ghost Sweep | Cross a grid between scanners that turn every round |
| 5–6 | Right-Turn Hound | Outrun a hunter whose path you can predict, and wall it off |
| 7–8 | Split-Die Breach | Roll two dice: one moves you, one hurts you, you pick which |
| 9–10 | Circuit Breach | Lay pipe from entry to vault |

**Worth keeping:** no hidden traps, one d10 is all it needs, a hacker's gear matters, the boards are named for real places in
the setting, and the lab's look is already close to the app's.

## 2. What we have

**Every piece is here.** v11's engine plays all five games through one function, `step(state, action)`, with no DOM. The lab
runs on it, and its simulator plays through it too, so tuning and play share one set of rules.

It's ported, not dropped in:

- **It rolls its own dice** inside `step`. Ours takes the dice as part of the move, so a player can type their own and a test
  can replay a run (297: the engine never rolls).
- **It changes the board it's given,** and keeps it in Sets and Maps. Ours returns a new, plain one.
- **Its messages are written in the engine.** Ours returns what happened, and the screen words it.
- **The lab loads Tailwind and its fonts from the web.** The app makes no network request (constraint 1), so the screen is
  rebuilt with the app's own styles.

## 3. What has to change in the rules

Measured on v11's own `step()`, on the paper boards: the lab's bot, a better Circuit bot, and exact best play for Packet War
and Ghost Sweep.

### Broken

1. **Some boards can't be won.** v11 has the same boards as v10b. BP5's fifth firewall, at (2,4), seals the vault off, and so
   does BP2's sixth, also (2,4). They were checked only with Ghost Sweep's four.

   | Game | Sealed boards |
   |---|---|
   | Right-Turn Hound | BP5 at T4 and T5 |
   | Split-Die Breach | BP5 at T3 to T5, BP2 at T5 (until you erase a wall or roll a Ghost move) |
   | Circuit Breach | BP5 at T4 and T5 |

   *Fix:* move that firewall to (4,4) on both. A test walks every board.
2. **The handoff's win rates aren't v11's.** They came from earlier versions, and the rules have moved since. Packet War is
   the clearest. In v11 a lost ICE **stays**, so one bad card costs two:

   | Packet War, 1 Buffer | T1 | T2 | T3 | T4 | T5 |
   |---|---|---|---|---|---|
   | v11, lab's bot | 97% | 72% | 47% | 11% | 4% |
   | v11, best possible play | 97% | 70% | 52% | 13% | 6% |
   | A lost ICE **goes**, lab's bot | 100% | 100% | 95% | 75% | 25% |

   These are samples, good to a few points, so the bot and best play tie. *Fix:* it goes. The rates that count from now on come from our own simulator, in the repo.
3. **The corner you start in changes the odds.** The engine mirrors the board but not the scanners' facing, the hounds' or
   the spikes'. Hound on BP1 at T5 is a 99% win from the bottom left and 57% from the top left. Circuit on BP1 at T3 is 56%
   and 96%. *Fix:* **rotate** the whole board, facings included. On paper you turn the page. The four corners then play the
   same, so there are five boards to balance, not twenty.
4. **Ghost Sweep shows you the wrong danger.** The red squares are where the beams are now, but the scanners turn **before**
   you're checked. *Fix:* show where the beams will be when your turn ends. The paper compass says the same.
5. **Random boards can't be won up to 22% of the time** (Split-Die T5). *Fix:* drop them. The screen plays the paper boards,
   which is the parity the handoff asks for.
6. **The lab can freeze.** In Hound, a wall can land on a key, and the simulator's bot then retries the same refused move for
   ever. *Fix:* no walls on keys.

### Too easy, or not a choice

7. **Ghost Sweep on paper is solved:** best play wins 97% to 100% at every tier with no Buffer. The handoff knows, and
   suggests moving two scanners inward on each board. *Fix to try first,* since it's one number: from T2, Trace ticks
   **every** turn. Best play with 1 Buffer is then 93, 92, 57 and 57% for T2 to T5.
8. **Circuit Breach's piece roll does nothing.** A Flex is whichever of straight or elbow you need, and a T or a cross does
   both jobs. In thousands of simulated games, no piece ever failed to fit where it was wanted. So the right play is always
   to give Static the die it likes best. The lab's bot does the reverse, which is why Circuit looked so hard: at T5 with
   1 Buffer the same route wins 5% its way and 44% the other. *Fix to try:* 1–4 Straight, 5–8 Elbow, 9–10 Cross.
9. **There's no way to quit while ahead.** The intro promises it ("Stay too long and the system bites back"). *Fix to try:*
   **Jack out**, any turn: score the caches you hold and nothing else (SKQ6).

### Missing from the paper sheet

v11 answers these. The sheet has to print them:

| Game | What v11 does |
|---|---|
| All grid games | Uses 2 to 6 of the printed firewalls, by game and tier. Number them on the board and print the count |
| Packet War | Running out of cards is a burnout. "Top two visible" needs a cover, since the whole stack is printed |
| Ghost Sweep | You're checked at the end of your turn, after the scanners turn. Scramble lasts two turns |
| Hound | It moves after you. Its path crossing you costs +2 Trace. Walls go anywhere open |
| Split-Die | A spike on 5, 6 or 7 lands in column 3, 3 or 4. The sheet says "matching column" |
| Circuit Breach | A spike lands on a random square: two more d10s, which the sheet never mentions |

BP1's first relay is hidden under a key at (2,2), and two sections are numbered 3.

## 4. Points and the board

Ken, 2026-12-24: "lets have it award points for now (for like a hacker leader board), and we can switch to currency if D and
the team like it."

- **A win scores what Gemini's version paid,** so a later switch changes the prize and not the numbers.

  | | T1 | T2 | T3 | T4 | T5 |
  |---|---|---|---|---|---|
  | Win | 25 | 75 | 200 | 500 | 1,000 |
  | Each cache | +15 | +25 | +50 | +100 | +250 |

- **A burnout scores nothing and ends your streak.** That replaces the lockouts: with points there's nothing to lock.
- **Play as often as you like, at any tier.** Once a session, and tier by rep, only matter if it ever pays.
- **The score lives in the browser** (changed 2026-12-27, SKQ10): points, runs, wins, streak and best streak under one storage key, by
  the character's TAG. No character schema moves. The cost: a score doesn't travel with an exported file.
- **The board needs no server.** It ranks the characters this browser keeps. A crew's board in GM mode needs the score on the
  character file, so it waits until people play (§8). A live online one would need accounts (`accounts-and-sync.md`).
- **Played on paper?** Enter the tier, the caches and the result, and it scores the same.
- **It's on trust,** like the rest of a character file.
- **If it becomes Çredits later:** Deighton rules on it first, it pays once a session, and points already scored don't
  convert.

## 5. What it must respect

- **Decision 11, a player's rolls are physical.** Ken, 2026-12-24: the app can roll inside a skim, since it's a mini-game,
  and a player can use their own dice. That covers the Interface check too. SK2 numbers it, replacing 11 in part, since that's where the app first rolls: SK1's engine only takes dice.
- **Deighton's authority.** Points touch no rule, so nothing waits on him. He should still see the lab: it uses his CRANK
  tiers and gives SMART Decks something new to do. The Hacking Visor's +1 Buffer is the game's own and doesn't settle F49.
- **The setting.** Gemini's intro and T5 burnout line said more about the setting than a player should read. The lab's are rewritten
  (SKQ7), and anything new gets checked against the book's GM material first. "ICE" comes from other
  cyberpunk games and isn't in the CRB, which has the LINK (SKQ7).
- **Constraints 1, 2 and 5:** no network, no modules, no DOM in the engine. **Constraint 10:** a saved score is untrusted.
- **Rep doesn't move.** `2625`: "Rep is earned at the table."

**The shape:** the numbers and boards in the game data (`resources.crank.skims`); the rules in `src/engine/skims.js`; the
screen in `src/ui/skims.js`; the bot and the balance run stay in `tools/skim-lab/`, a workbench that never ships. The screen sits behind
`FEATURES.skims`, off until launch (173).

**Streamlined** (Ken, 2026-12-27) means, for SK2:
- **Two taps from CRANK to the first roll:** open it, press Start. It remembers your last tier and game.
- **The sheet fills in your gear.** Buffer and the Interface bonus come from the character, not from menus. You can change them.
- **One line says how to win** before the first roll. The rest of the rules are a tap away.
- **Everything else folds away:** board, your own dice, the check, your icon.
- Tap and keyboard both work, nothing is told by colour alone, and §9's two lists from the critiques still hold.

## 6. Sessions

| # | Session | What it builds | Waits on |
|---|---|---|---|
| **SK0** ✅ | **Lab v12**, built 2026-12-24 (§9) | Gemini's lab with §3's fixes, points in place of Çredits, and a better bot | Done. Playtesting it goes on beside the rest |
| **SK1** ✅ | **The rules** ([order](crank-skims/SK1-the-rules.md)), built 2026-12-27 (Decision 410) | The data, the pure engine, a gate for a saved run, and tests. The lab runs on the app's rules from then on, so there's one set. Nothing a player sees | Done |
| **SK2** ✅ | **All five on the sheet** ([order](crank-skims/SK2-all-five-on-the-sheet.md)), built 2026-12-27 (Decisions 411 and 412) | The hidden way in, the page, the short setup, your own dice, Undo, all five games. Behind the switch, and still until SK3. Decision 11 replaced in part | Done |
| **SK3** ✅ | **Motion** ([order](crank-skims/SK3-motion.md), built 2026-12-27, Decision 413) | What a roll, a move, a hit, a cache, a win and a burn look like, all five games. Still under reduced motion, and it never makes a player wait. [A page to play each one](crank-skims/SK3-screens/motion.html) | Done |
| **SK4** ✅ | **Points, paper and the launch** ([order](crank-skims/SK4-points-paper-and-launch.md), built 2026-12-27, Decisions 414 and 415) | The score and this browser's board, a paper run's entry, the two-page sheet printed from the same data, Help, the voice pass, the switch on. [A page to try it](crank-skims/SK4-screens/score-and-paper.html) | Done |

*Trimmed from five sessions left to four on 2026-12-27:* the old SK2 and SK3 are one, since the lab already plays all five; the old SK4 and SK5
are one, since the score no longer moves the character file; motion is new. No tuning waits on a session: the numbers are data.

Each session from SK1 gets a work order (`WORK-ORDERS.md`).

**Win rates to aim for,** good play with 1 Buffer, from the lab's own bands: T1 75–95%, T2 65–85%, T3 55–75%, T4 40–62%,
T5 25–48%.

## 7. Questions

**Answered by Ken, 2026-12-24:** the app may roll, and players may use their own dice (SKQ2); points for now, not Çredits
(SKQ1, set aside until the team wants pay); the playable page exists, and SK0 starts from it (SKQ8).

**Answered by Ken, 2026-12-27,** with SK1's approval: SKQ3, SKQ4, SKQ6 and SKQ9, all **Default**.

**Answered by Ken, 2026-12-27,** with SK2's approval: SKQ7 (**Cipher and Daemon**, and the lab's first intro), SKQ11 (**the prompt**, a dim `>_` in
CRANK's popout), SKQ13 and SKQ14, all at the order's **Default**.

**Answered by Ken, 2026-12-27,** after playing SK3's page: SKQ15 to SKQ18, all **Default**, with Circuit Breach's win changed to light from the way in.

**Answered by Ken, 2026-12-27,** with SK4's approval: SKQ5, SKQ10, SKQ12 (**line 1,** "A second list."), SKQ19 and SKQ20, all **Default**.

One left blank is answered "Default".

| # | Question | Default |
|---|---|---|
| **SKQ3** | Drop the random boards, so screen and paper are the same game? | **Yes** |
| **SKQ4** | Are the lab's bands (§6) the right feel? | **Yes** |
| **SKQ5** | What does the board rank by? | **Total points,** with best streak beside it. Total rewards playing more; that's harmless while it's only bragging rights |
| **SKQ6** | Is **Jack out** in? | **Yes,** tried in the lab first |
| **SKQ9** | Ghost Sweep and Hound are close to automatic with 3 Buffer (§9). Cap a run at 2? | **No, until playtesters say so.** Good gear should show |
| **SKQ7** | Who renames ICE and rewrites the intro? | **Claude drafts options in the lab, Ken picks** |
| **SKQ10** | Where does the score live? | **In the browser,** by TAG. It moves onto the character if people play enough to want a crew board |
| **SKQ11** | How hidden is it? | **Unmarked, not secret:** something on CRANK that rewards a tap, with no label and no tip. SK2's order draws two or three for Ken to pick from |
| **SKQ12** | Does What's new give it away? | **A wink, not directions.** A launched switch needs its changelog line (`build.test.mjs`), so SK4 writes one that hints |
| **SKQ13** | Is the player's icon a choice? | **No, always Prompt** |
| **SKQ14** | Does a SMART Deck have to be in use to give Buffer? | **Yes,** and only the best one counts |
| **SKQ15** | What does a win look like? | **Your route relights, then the core rings** |
| **SKQ16** | What does a burn look like? | **It spreads from where they caught you** |
| **SKQ17** | Do you see the app's die land? | **Yes,** beside the message |
| **SKQ18** | How does Start hand over to the board? | **The board opens out from the way in** |
| **SKQ19** | Where are the scores and the paper sheet? | **Two closed lines under Start** |
| **SKQ20** | How much does Help give away? | **One tip on Main's Help, no directions** |

SK2's order has the three ways in drawn. SK3's has a page that plays SKQ15 to SKQ18. SK4's has one for the scores, a paper run and the printed pages.

## 8. Out of scope

Paying Çredits, a crew board in GM mode, a live online board, crew skims, skims a GM hands out, rep, IP or gear as a prize, Luck spent on a skim, and
using these games for hacking during a session. The last is a rules question of its own.

## 9. What SK0 built, and what it changed

**The look** (Ken's pick of three, 2026-12-24): **a dark room with metro lines in the floor,** then, on Ken's notes from playing
it, **a network** instead of a room with cameras. Squares are nodes on data lines, scanners are chips with a sight line, walls
are firewalls, the vault is a locked data core, and you are a mark in a ring. Your route lights the line behind you,
and a full Trace floods the board. Magenta is only ever harm. **The words are a hacker's too** (Ken, 2026-12-24):
Right-Turn Hound is **Hunter-Killer**, and its hounds are hunter-killer programs, not dogs. A square is a node, a wall a firewall,
the vault the core, a beam a scan, pipe cable, and a Packet War card a packet. The tables below keep the old names. The player's
icon was one of six to try in the lab; it's always Prompt now (SKQ13). **Warnings say when they bite:** a laser grid costs Trace
as you step in, a dashed outline only if you're there when the turn ends, and End turn says what it will cost. `src/ui/skims-art.js` draws every board, piece, die and icon, apart from the rules, so SK2
can start from it. The paper sheet stays plain.

**The critique, and what it changed** (2026-12-24; 23 of 40, report in `.impeccable/critique/`). Ken asked for every fix except the
odds, and no rule moved: old engine and new gave the same answer to 846,662 moves. SK2 should keep these:
- **A goal line before the first roll:** what wins, what a full Trace does, what a cache is worth.
- **On a phone the board, Trace and buttons share one screen.** The message and buttons stick to the bottom, and the pages hide behind Menu.
- **Every choice draws or states its cost first.** Split-Die shows where each die's firewall would land and where the tracers would go,
  tagged with that die. Circuit says what the static will do before you lay the cable.
- **Dropping it loses nothing:** a cable not laid, half-entered dice and the last message all come back.
- **Your own dice never get a turned board,** so a surge lands on the column and row you rolled.
- **A burn says why,** and a win adds itself up.
- **Moves are read out,** and keyboard focus stays in the run.
- **New drawings:** hunter-killer (a numbered chip), tracer, key, cache, entry port, and three game icons.

**The second critique** (same day, two fresh reviewers: **27 of 40**; Ken asked for all of it again, plus three things of theirs). Still no
rule moved: 847,585 moves compared, none different. SK2 should keep these too:
- **A turn with nothing left in it ends itself** (Ken). It waits while there's an action, a move, a block or Buffer that could still do something. When ending it
  would burn the run, it waits for End turn (Ken, 2026-12-27).
- **Every tap says what it does** (Ken): Move, "Scramble: 2", Erase. Anything that would fill the Trace says "Burns".
- **The screen and the printed sheet share one file of words** (Ken), `src/ui/skims-words.js`. The build stops if a dropped word comes back or
  a tier with no keys mentions one. SK4 moved the sheet into the app, and `phone-check`'s `skimsPaper` holds it to two pages.
- **Undo, as far back as the last roll.** Nothing hidden turns up between rolls, so it gives nothing away. Packet War has none: each play shows
  a new one.
- **Whatever stands on the core shrinks,** so the core always shows. Enemy paths are drawn over the pieces.
- **"Laser grid" is now "scan grid"** and "the clock" is "+1 Trace for the turn". The first sounded like a building; the second had no meter.
- **Cable names its ends and previews are in node names,** so Circuit Breach and Split-Die can be followed by ear.

Left alone on purpose: Circuit's length at T4 (about 3 minutes, sometimes 5, by estimate) and Packet War T1's lack of a real choice.
Both change the odds, so they wait for playtesting.

`tools/skim-lab/`: a bot, the balance run (`sim.mjs`), and the page, built into one file that needs no
network (`build.mjs` → `crank-skims-lab.html`). The rules were the lab's own `engine.js`; SK1 moved them into the app as
`src/engine/skims.js` (Decision 410), and the lab plays by that copy.

**Built as §3 and §4 planned:** the two boards, a lost ICE goes, the board turns whole, the danger shown is where beams will be, no
random boards, no walls on keys, the new pipe table, points, streaks, a local board, paper runs, your own dice, and the sheet.

**Changed while tuning.** The lab's old bot badly undersold a careful player. One that plans a turn ahead won Hound and
Split-Die 90% to 100% of the time at every tier on v11's numbers, so those came down hard:

| Game | What moved |
|---|---|
| Packet War | 2 Trace at every tier. T1 has five in its stack, T2 and T3 six |
| Ghost Sweep | Trace ticks every turn, and **stepping into a beam costs 1**. Without that the scanners didn't matter: the odds were the same with none on the board. A scrambled scanner now misses two checks, as the rules said; v11 gave it one |
| Hound | Trace ticks every turn; less Trace, fewer blocks, faster hounds. BP5's second key moved from a dead end to (2,3) |
| Split-Die | 3 / 3 / 3 / 2 / 2 Trace, and faster hunters. Dropped walls miss caches |
| Circuit Breach | 5 Trace at every tier; relays 2 / 2 / 1 / 1 / 0. A surge that finds nowhere to land does nothing |
| Jack out | Hold **both** caches and you keep one. One cache is next to the way in, so paying for it would make "T5, one step, leave" the best score in the game |
| Buffer | 3 at most |

**Wins, a good player with 1 Buffer** (1,000 runs a cell, 400 for Circuit; in brackets, a careless one):

| | T1 | T2 | T3 | T4 | T5 |
|---|---|---|---|---|---|
| Band | 75–95 | 65–85 | 55–75 | 40–62 | 25–48 |
| Packet War | 97 (53) | 80 (26) | 64 (13) | 54 (7) | 43 (4) |
| Ghost Sweep | 97 (56) | 77 (33) | 66 (22) | 57 (19) | 31 (11) |
| Hound | 87 (41) | 82 (48) | 61 (13) | 61 (13) | 49 (10) |
| Split-Die | 95 (41) | 69 (25) | 72 (28) | 53 (10) | 44 (9) |
| Circuit Breach | 90 (88) | 86 (87) | 70 (69) | 42 (19) | 29 (4) |

**Still open, for playtesting:**
- **Circuit Breach rewards no care below T4:** careless and good win alike.
- **Boards aren't equally hard.** Ghost at T4 runs from 33% on BP4 to 84% on BP1; Hound at T5, 28% on BP2 to 66% on BP1.
- **Buffer is strong.** With 3, Ghost wins 83% at T5 and Hound 95% (SKQ9). With none, T5 is 8% to 21%.
- **T5 is always the best points per run,** win rate and all. Harmless for bragging rights; it matters if it ever pays.
- **Turning the board changes how it looks and nothing else,** so the paper sheet skips the corner roll.
