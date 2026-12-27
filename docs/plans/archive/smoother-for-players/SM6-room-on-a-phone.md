# Work order SM6: Room on a phone

**Plan:** [`../smoother-for-players.md`](../smoother-for-players.md), session SM6. It closes PT43, PT49, PT53, W214 and W215.
**Status:** drafted 2026-12-25 by Claude (Opus). **Approved by Ken, 2026-12-25** ("Approve"), with SM6Q1–SM6Q9
answered: every default (§4). He added one fix to part A, the Dismiss button (§8.1b). Ready to build, part A first.
**Branch:** each builder's own, cut from `main`. **Beside other work:** nothing that edits `shadows.css`, `wizard.js`, `shared.js` or `sheet.js` (SM7).
**Cadence:** [`../../../WORK-ORDERS.md`](../../../WORK-ORDERS.md). **Two parts, one after the other**, each with its own builder (Sonnet), fresh
reviewer (Opus), PR and version: **SM6 A, the sheet**, then **SM6 B, the wizard**. Too much for one builder, and both edit `shadows.css`.

**In one paragraph.** On a phone, a weapon is a card with Fire, Throw and Reload under its name, and the header's numbers wrap instead of
pushing the page sideways. In the wizard, the pinned bars take about a quarter of a small phone, not a third to a half. Every step shows a
choice before you scroll. A stat is set in two taps, with its price. Descriptions are bigger at every width.

**Already settled, and kept:** the pinned bars let go while you type (161). No quick-set chips on a phone (332). The rank strip (378), which
W215 extends. The points line scrolls away where the jump bar counts them (161). The strip shows no maximums under 640px (335).

**Pre-flight** on `c1f6611b` (app 0.124.0, game data 0.77, last decision 399, last flag F64), with a throwaway prototype of both parts.

*Measured in Chromium, on a Heroic Professional unless said:*

- **The wizard's pinned bars, as a share of the screen, and whether the first choice is wholly in view before any scroll.**

  | Screen | Bars on `main` | Bars after | In view on `main` | After |
  |---|---|---|---|---|
  | 360×640, most steps | 218px, 34% | 143px, 22% | Concept, History, Review | all eight |
  | 360×640, Skills | 268px, 42% | 175px, 27% | no | yes |
  | 360×640, Character Points | 343px, 54% | 175px, 27% | no | yes |
  | 360×640, Review | 274px, 43% | 184px, 29% | yes | yes |
  | 360×740, most / Skills / CP / Review | 29 / 36 / 46 / 37% | 19 / 24 / 24 / 25% | those three and Archetype | all eight |
  | 375×812, most / Skills / CP / Review | 27 / 33 / 39 / 34% | 18 / 22 / 22 / 23% | the same four | all eight |
  | 1280×800, most / Skills / CP | 19 / 26 / 30% | the same | all eight | all eight |

  History's "choice" is its text box. Review's "after" is worked out from the bar's measured 102px with its longest words.
- **Where the first choice sits at 360×640** (top to bottom in px; Continue's bar starts at 540 on `main`, 579 after):

  | Step | `main` | After |
  |---|---|---|
  | Power Level | 624–879 | 244–499 |
  | Stats, no archetype | 881–927 | 470–516 |
  | Archetype | 402–608 | 267–473 |
  | Skills | 867–913 | 519–565 |
  | Character Points | 858–902 | 527–571 |

- **Not every Stats screen fits.** A Professional with no Subtype opens the demands fold by itself (394), and the first stat moves from 1133
  to 737, still out of view. Closed, it's at 423. That's SM6Q7. **Rolled stats:** the roll box is in view (253–297), and the first stat
  isn't (589–635). That's right: the roll comes first.
- **Text at 200%** (the root font size doubled). On `main`, every wizard step also scrolls sideways, by 161px at 360 and 146px at 375, because
  `aside.vitals` won't shrink. After: no sideways scroll on the steps checked again (Stats, Skills, Archetype, Review). The bars at 360×640 go
  from 48% (Skills 59, Character Points 67) to 32% (Archetype 40, Skills 48, Character Points 42, Review 50 or a little more). **Only
  Concept and History show their first choice there.** The step's own sentence doesn't grow at all, because the body font is in px.
- **Ken's own phone (2026-12-25), three screenshots,** and his words: *"you can see some of the pills wrap oddly. weapons could use some love for
  sure."* By the 44px buttons, his screen is about 412px wide. He didn't say which version he used, but all three happen on `main` at 412×780:
  - *Weapons,* a Draugur Vampire with Blood of Valhalla, a Combat Knife and Shock Knucks: "+2 damage while Blood of Valhalla runs" takes six lines in a
    column one word wide, beside empty space. RoF and Cap. are dashes. Notes and Remove are past the edge. The rows are 249 and 267px tall. As
    cards that line is one line, nothing is past the edge, and each is 215px, notes included.
  - *Character Points' filter bar:* the hint is cut ("Filter Advantages and Disadv…"), one chip sits beside the box, and six more and the count wrap
    over two rows. 161px in three rows at 390 and 412; 211px in four at 360 and 320. After: the chips in one row that scrolls sideways, then the
    box, Held only and the count. 107px in two rows, and 57px once the chips slide away.
  - *Skills' filter bar:* General drops to a row by itself. 111px → 107px, then 57px, with the three chips together.
  - With the page scrolled, at 412×780: Character Points' bars 41% → 22%, Skills' 34% → 22%.
- **Every other bar from `jumpBarHtml`:** the sheet's Skills, Character and Loadout bars are one row at 320, 360, 390 and 412, on `main` and after.
  The Reference's and the City's wrap by design and don't stick on a phone (209); those two were read, not measured.
- **A field focused above a keyboard** (stand-in: the pinned top against the upper 55% of the screen). 360×640: Skills' filter 48% → 32%,
  Character Points 69% → 32%. 375×812: 38% → 26%, 49% → 26%.
- **A rank set from the strip,** 0 to 11 with the CPU slowed four times: 611–670ms → 61–71ms.
- **Page length at 360:** Stats 2992 → 1966px, Skills 6593 → 5353, Character Points 2515 → 2102. At 1280, bigger text makes Stats 1327 →
  1405 and Skills 2894 → 3107.
- **The weapon table** (a pistol with a mod row, a melee weapon, 12 grenades, a missing row, two custom rows). On `main` at 360 it scrolls 608px
  sideways, Fire starts at 555px, and 20 of its 23 controls are off the screen. At 768 it scrolls 200px and 11 are off; at 899, 69px and 5. As
  cards: no scroll, none off, Fire at 65px. The table gets taller: 782 → 1330px at 360, and 1220px at 768. A custom row being edited: 251px of sideways
  scroll → none, and 454 → 590px tall.
- **The seven-pill header** (chrome, SFR, a Condition, 12 past zero). On `main` the page scrolls 29px at 375 and 42px at 390; at 360 the strip
  scrolls inside itself. After: none at all three, in two rows, and the header stays 166px. **It's no taller, because Start encounter already has
  a row to itself.** An ordinary four-pill character at 375 and 390 goes from 166 to 138px; at 360 Start doesn't fit beside them, so 166 stays.
- **Presses:** Fire, Throw, Remove, a pill in the second row, Start encounter, a stat's number and price, and More, each by touch and by a mouse
  held 80ms. All worked, and focus stayed on the stat's number and on More.
- **The full suite on the prototype:** 7 of 3,335 failed. One was the prototype's fault and is fixed: setting a rank in one redraw lost its
  count-up. The other six are in §13. `phone-check` ran in full too; §11 lists what it caught.
- **At 320px, `main` is already 336px wide.** `phone-check`'s "the name fits" passes there only because the page is too wide.
- **Nothing needs saving,** so no schema moves.

*Only read, not measured:* a GM's seat, and the printed sheet, which draws weapons in its own code (§5).

*Only a real phone can tell* (Ken's shots are of `main`, or older; nobody has tried the new design on one): how its keyboard and its browser's toolbar move the bars; the phone's own text-size setting; the home bar under
Continue, now that the footer isn't there; and how the presses feel to a thumb. *After it was built:* Ken tried it on a phone, 2026-12-26:
"everything was looking good from the phone". Ken didn't list what was tried.

**Carried over from SM5.**
- *The order's misses:* put real data through every sentence, not one tidy example. List every state and source first. Prototype again after the
  last wording change, and measure where things sit. So §8 lists the states, and the tables above are from the last prototype.
- *The build's:* guards that passed with the thing broken. §11 gives each mutation the second path to check.

---

## 1. Goal and Done when

**Part A.** A player on a phone fires, throws and reloads without swiping, and no character's header moves the page.

- Under 900px no weapon control starts past the screen's edge, in any state in §8.1.
- Ken's Combat Knife card is no taller than its row was, and his Blood of Valhalla line is on one line at 360, 390 and 412.
- At 360, 375, 390 and 412 the seven-pill character's page doesn't scroll sideways, with an encounter open or not.
- At 320, 360, 390 and 412 the warning above the sheet shows its whole Dismiss button (§8.1b).

**Part B.** On a small phone, a new player sees what to choose on every step.

- At 360×640, 360×740 and 375×812 the first choice of every step is wholly above Continue's bar when the step opens, except rolled Stats,
  where it's the roll box.
- The bars take no more than 23% of a 360×640 screen; Skills and Character Points 28%; Review 30%.
- On Skills and Character Points the section chips are one row, the filter's hint is never cut, and the bar is two rows at most from 360px.
- A stat is set in two taps, and the price is on the button.
- No stat, skill, archetype or Advantage description is under 13.6px, and the pool's note isn't under 12.8px.
- At 200% text no wizard step scrolls sideways at 360 or 375.

## 2. Tier, versions, numbers

*Rule or shape*, both parts. **App:** a minor bump for each part (0.125.0 and 0.126.0 if nothing lands first). **Game data: no bump**
(Decision 68). New copy keys are fine. No schema moves. No flag. Decisions: **A takes N and N+1; B takes the next free numbers after A has
merged**, written here as **M** to **M+2**.

## 3. Decisions, drafted in full

Part A:

```
N. **Under 900px a weapon on Loadout is a card: its name, then what you press, then its numbers.**
     *<date> · Ken + Claude · Touches: weaponRowsHtml, weaponOpenRowHtml, WEAPON_COLS, lo-weapons, lo-scroll, roundsHtml, Fire, Throw, Reload, Remove, lo-modrow, data-k, Loadout, PT43*
     - **Decided:** The same table, laid out as cards by CSS. Remove is at the top right; rounds, Fire, Throw and Reload sit under the name;
       Attack, Damage, Range and RoF carry their labels; an empty one isn't drawn. Tags and a power's lines run the card's full width. A custom weapon being edited is two columns of
       labelled fields. From 900px the table is as it was.
     - **Why:** at 360px, 20 of 23 controls were past the edge, Fire among them (PT43). On Ken's phone a power's line took six lines beside empty space.
     - **Rejected:**
       - Only under 640px: at 768, 11 of the 23 are still off the screen.
       - A second renderer for phones: two copies of nine states to keep true.
       - Pinning the name and scrolling the rest: Fire is still a swipe away.
     - **Replaces:** nothing.
     - **Revisit if:** the taller list (1330px for five mixed weapons at 360) is harder to scan in play.
     - **Built:** …

N+1. **Under 640px the header's numbers wrap to a second row, and Start encounter shares it.**
     *<date> · Ken + Claude · Touches: sheetStripHtml, hdr-strip, vstrip-row, enc-pill, Round, Start encounter, header.top, --hdr-off, phone-check, W214*
     - **Decided:** The pills and Start encounter (or Round) are one wrapping group, with Start at the right. No pill is left out or hidden.
     - **Why:** seven pills made the page scroll sideways for a character who is down, when they need the numbers most (W214).
     - **Rejected:**
       - A strip that scrolls: the last pills, TOL and SFR, are the ones their player spends.
       - Leaving a pill out: which one depends on the character.
     - **Replaces:** Decision 335 in part (the strip may take two rows on a phone); 361 in part (Start and Round share the pills' last row).
     - **Revisit if:** the strip gains an eighth pill.
     - **Built:** …
```

Part B:

```
M. **On a phone the wizard's pinned bars are thin: one line each, the jump chips slide away, and the app's footer waits at the page's end.**
     *<date> · Ken + Claude · Touches: header.top, step-head, vstrip, vpill, jumpBarHtml, data-jumpfilter, wiznav, Back, Continue, Lock, footer, --ftr-live, phone-check, PT49, Decision 161*
     - **Decided:** Under 640px: the title and "Step n of 8" share a line; the points are one line with no maximums; on Skills and Character Points
       the section chips are one row that scrolls sideways, above the filter; they slide under the header while the filter and the count stay,
       and come back when one has keyboard focus; the filter's hint is "Filter"; the footer isn't
       fixed in the wizard; Review's three buttons share a row, with the reason on a line above.
     - **Why:** the bars took 34 to 54% of a 360×640 screen, and five steps opened with no choice in view (PT49). Ken: "some of the pills wrap oddly".
     - **Rejected:**
       - The points scrolling away on every step: they're what a player spends (161).
       - The chips pinned too: 50px more, 8% of the screen, for a jump made a few times.
       - Every chip in view, wrapped, as the Reference has it (209): two or three rows, which is what Ken saw.
       - Hiding the bars as you scroll down: they'd come and go under a thumb.
     - **Replaces:** Decision 161 in part (the title's shape, the bar's chips, the footer). It still lets go while you type.
     - **Revisit if:** players can't find the section chips.
     - **Built:** …

M+1. **On a phone a step's longer explanation folds behind "More about this step", and descriptions are 13.6px everywhere.**
     *<date> · Ken + Claude · Touches: stepHeader, stepOneIntro, stepOneGm, expertHint, numbers-mean, buyText, skillLineRead, dice-note, S.stepMore, demandsHtml, alloc-row, pick desc, PT49, PT53, Decisions 234, 394*
     - **Decided:** Under 640px each step keeps its one sentence. The rest opens in place from a button at that sentence's end, and closes when
       you leave the step. From 640px all of it shows. The Subtypes' minimums start closed on a phone. Stat and skill descriptions go under the
       row, across its full width, and every description is .85rem (13.6px).
     - **Why:** the text stood between the player and the first choice, and was too small to read (11.84px).
     - **Rejected:**
       - Cutting the text: a first-timer wants it once.
       - Moving it below the choices: nobody would look there.
       - Folding the choice lists' own descriptions: that's Expert mode.
     - **Replaces:** Decision 394 in part (the fold doesn't open by itself on a phone).
     - **Revisit if:** playtesters ask what a number means and haven't pressed it.
     - **Built:** …

M+2. **On a phone, tapping a stat's number opens every score with its price, and a strip sets its number in one redraw.**
     *<date> · Ken + Claude · Touches: renderStats, statStrip, rankButton, rankbtn, data-ranks, data-rankset, S.rankOpen, Engine.statCost, statMax, stepTo, rankTo, wizAction, W215, PT49, Decisions 314, 332, 378*
     - **Decided:** Below 640px a stat's number is a button, as a skill's is. Its strip runs from 1 to the stat's cap. Under each score is
       what it does to your points: +4 gives back, −2 costs, "now" is where you are. A score you can't pay for is disabled and names how many
       more points it needs. A strip's pick, for a stat or a skill, applies its steps and draws once.
     - **Why:** a stat from 1 to 7 took six taps, and prices change at 7 (W215).
     - **Rejected:**
       - The score's whole cost under it (a 10 shows 13): the player has to subtract.
       - No price: 378's strip on stats would hide that 7 to 10 cost double.
     - **Replaces:** Decision 378 in part (it covers stats; its rejected "bulk apply" comes back, because the same press measured 611–670ms on
       a slowed phone, not "under a third of a second"). 332 in part (a stat takes no typing on a phone).
     - **Revisit if:** players miss typing a score on a phone.
     - **Built:** …
```

## 4. Questions for Ken

Pictures are in the conductor's shared notes, folder `sm6`.

| # | Question | Default | Why |
|---|---|---|---|
| **SM6Q1** | Two parts, the sheet and then the wizard? | **Yes** | Ten or so changes to layout. Two smaller PRs review better, and players get weapon cards first |
| **SM6Q2** | What does a stat's price look like? (`sheet-strip.png`) | **The change to your points** (−2, +4). Or the score's whole cost (13). Or none | It answers "can I afford it?" with no sums |
| **SM6Q3** | You saw the chips wrap oddly. On a phone, do they become one row above the filter that slides away as you scroll? (`ken-filter.png`, `sheet-bar.png`) | **Yes** | One tidy row. Pinned, it costs 50px, 8% of a small phone. Character Points' last chips are a sideways swipe away, with a fade to say so |
| **SM6Q4** | Fold a step's longer text behind "More about this step" on a phone? (`sheet-main.png`, `sheet-proto.png`) | **Yes** | It's most of what pushes the first choice off the screen. The step's sentence stays |
| **SM6Q5** | Does the app's footer wait at the end of the page, in the wizard on a phone? | **Yes** | It adds about 39px to Continue's bar, 6% of a small phone |
| **SM6Q6** | Are descriptions 13.6px at every width, not only on a phone? | **Yes** | 11.84px is small on a laptop too. The cost is 6 to 7% more page on Stats and Skills |
| **SM6Q7** | With no Subtype chosen, does Professional's list of minimums start closed on a phone? It opens by itself today (394) | **Yes** | Open, it pushes the first stat off the screen. The line above it still says it depends on the Subtype |
| **SM6Q8** | Seven pills: a second row, a strip that scrolls, or a pill left out? (`header-strip.png`) | **A second row** | Every number stays in view, and the header gets no taller |
| **SM6Q9** | Are weapons cards below 900px, or only below 640px? (`ken-weapons.png`, `weapons.png`, `tablet.png`) | **900px** | Half the controls are off a 768px tablet. Your two melee weapons get shorter, but a list with guns and grenades is up to 70% taller |

**Ken's answers, 2026-12-25,** as he picked them in the conductor's session:

- **SM6Q1:** "Yes, sheet first".
- **SM6Q2:** "Change to your points".
- **SM6Q3:** "One row, slides away".
- **SM6Q4:** "Yes, fold it".
- **SM6Q5 and SM6Q7:** he took both, "Footer waits at the end" and "Subtype list starts closed".
- **SM6Q6:** "Yes, everywhere".
- **SM6Q8:** "A second row".
- **SM6Q9:** "Phones and tablets", which is below 900px.
- **Added to part A:** the Dismiss button that runs off a 360px phone, "Yes, add it" (§8.1b).

**What's new for the decisions this reopens:** 378 turned down a bulk apply on a measurement, and a new measurement disagrees with it. 394's
fold was never measured against the first choice. 335's *Revisit if* names small phones and a header that's too tall. 161's four bars were
weighed at 40% of a phone; at 360×640 they reach 54%.

## 5. The assumption sweep

| What changes | Today | After | Who else reads it, and what happens there |
|---|---|---|---|
| **A** The weapon table | `weaponRowsHtml`, the only `lo-weapons` | Cards under 900px | The encounter panel, Main's Combat and the print sheet draw weapons in their own code: unchanged. A GM's seat's Loadout uses this one, with its controls inert: check it |
| **A** The open custom row | `weaponOpenRowHtml`, a `table.edit` | Two columns of labelled fields | **Gear's open row is a `table.edit` too,** and must not change. Don't select it by `table.edit` alone |
| **A** `.lo-scroll` | Scrolls sideways | Doesn't, for weapons under 900px | Armor and gear use it. `build.test` pins a padding rule on `.lo-weapons` |
| **A** The strip's rows | The pills, then Start | One group that wraps | `--hdr-off` is measured from the header's height, so what sticks under it moves by itself. `phone-check` `everyTab` allows the strip one row (`st.rows <= 1`): allow two, only for a character with seven pills |
| **A** The strip on a table's screens | A seat's header has a strip | The same, unless it's the same class | Check a seat and the encounter tracker at 375 |
| **B** The wizard's header | 12px above and below | 6px | Home, the sheet and the table screens keep theirs. At 320px the side padding goes to 16px, or the name is cut |
| **B** `aside.vitals` under 1060px | Won't shrink | `min-width:0` | The flyout and the sheet's column are other elements |
| **B** `jumpBarHtml` | Six callers | The two in the wizard get the new shape | The sheet's three are one row already. The Reference and the City wrap and don't stick on a phone. None of the five changes |
| **B** `bindScrollRows` | The sheet and the table's screens call it | The wizard calls it too | It draws the fade on a sideways row and keeps its place. **Without it the chips past the edge give no sign they're there** |
| **B** The filter's hint | "Filter skills", "Filter Advantages and Disadvantages", also the `aria-label` | "Filter", with the old words kept as the `aria-label` | No test reads the hint. At 360 the box has 75px for it; "Filter this step" needs 107 |
| **B** `jumpTo` and `pinnedFoot` | Read a sticky bar's `top` and height | `top` is above the header's edge | Both add `top` to the height, so they come out right with a negative offset. **Check each lands its target clear of the bar** |
| **B** The footer | Fixed; `--ftr-live` lifts Continue | At the page's end in the wizard, `--ftr-live` 0 | `toastAboveFoot` and the 84px `scroll-margin-bottom` read the bar's height. `renderFooter` is shared by every screen: scope it to the wizard |
| **B** A stat's typed number on a phone | A field | A button | **SM4's half-typed rule has nothing to hold on Stats at 375.** It still matters for LUCK, Çredits and the rolls, and for stats from 640px |
| **B** `S.rankOpen` | A skill's key | A stat's or a skill's | `app.js` clears it with the step. The Escape handler and `rankTop` work by key |
| **B** `stepTo` | One redraw a press | Strips use one action; the field keeps `stepTo` | The announcement, the pool's count-up and the row's tick (383) must still play once. The prototype lost the count-up until it returned how many steps it applied |
| **B** The print beside a stat ("+1 TOL · +1 WILL · +5 HP") | Sits in `.name` | Sits in the name's own box | `.name` has no box once its description spans the row. The prototype's print landed outside it |
| **B** `foldBtn`, Expert mode | Hides `<small>` by key | The same | Expert mode folds descriptions as it does now. More about this step is separate |
| **B** `.dice-note`, `.alloc-row .name small` | 11.84px | 13.6px | Grep each class: the sheet's Skills tab and the GM's screens must not grow unless they're meant to |

**Text that points at what changes:** Help's Stats and Skills pages, `rank-hint` ("Tap a skill's number to pick its rank."), `expertHint`,
and any Help line that names the rail, the chips or the footer.

## 6. Read first

- `src/ui/sheet.js`: `weaponRowsHtml`, `weaponOpenRowHtml`, `roundsHtml`, `sheetStripHtml`, `stripEncounterHtml`.
- `src/ui/wizard.js`: `stepHeader`, `renderStats`, `demandsHtml`, `renderSkills`, `renderCP`, `rankButton`, `rankStrip`, the `data-rankset` handler,
  `stepTo`, `wizAction`, `wizRow`, `wizBeats`, `pinnedFoot`. `src/ui/shared.js`: `jumpBarHtml`, `jumpTo`, `toastAboveFoot`.
- `src/styles/shadows.css`: `.cat-results` and `.book-results` (the card pattern to follow), the header strip, Decision 161's block, `.wiznav`.
- `docs/SCHEMA.md`: Decisions 161, 234, 314, 332, 335, 361, 378, 383, 394.

## 7. Out of scope

The sheet's other tables, and Gear's rows. The sheet's text sizes. The header's tabs. Any wizard change from 640px up except the description
size. The body font's px (a follow-up: it stops the step's sentence growing with a browser's text size). The encounter panel. Hold + to repeat.

## 8. Shapes

### 8.1 Weapons (part A): every state

A gun with rounds: Fire for each mode, Reload, and the mods row. A gun out of rounds. A gun with an `ammo` or `capacity` note. A melee weapon:
no rounds, RoF or capacity, so those cells aren't drawn. A counted grenade: ×n, Throw, +1; and at zero. A row not in the current rules: its
name, chip, notes and Remove. A custom weapon, folded. A custom weapon, open. A row under a weapon: mods, "Not settled yet", a spell's or
power's lines. Test names of 60 characters. **Ken's case is a fixture:** a Draugur with Blood of Valhalla, stopped and running, a Combat Knife and Shock Knucks.

Order in a card: name, tags and sub-lines; rounds and buttons; numbers; notes; the row under it. **Keep the DOM's order,** except that the
rounds move up by CSS `order`. Tab then reads name, numbers' tips, buttons: check that it isn't confusing, and if it is, stop and ask.

A melee card has to stay short: its tags take a 28px line with a 44px press area, and the damage formula (BOD+3) sits beside the number.

Each `<td>` gets `data-k` with its column's word, taken from the same list that draws the header, never written twice. An empty cell gets
`data-blank`. The table loses its table roles under `display:block`: keep `role="table"`, `row` and `cell` on it, or say in the PR what a screen
reader reads.

### 8.1b The warning's Dismiss button (part A)

The warning above the sheet (`shared.js`, `data-importdismiss`) squeezes its button at 360px, and the word runs past the page's edge. **Seen
in the pre-flight's pictures (`header-strip.png`), on `main` and in the prototype alike; not measured, and the fix isn't prototyped.** The
button keeps its full width and the words wrap beside it. The wizard and other screens may draw the same warning, and there the change is expected. Read every screen that does, and try it with one line and with several.
No decision: it's a layout fix.

### 8.2 The header strip (part A)

Under 640px the strip is one wrapping flex row; `.vstrip-row` is `display:contents`; Start or Round has `margin-left:auto`. Side padding is
12px. A pill's 44px press area must not cover the pill in the row below: measure it, because two rows are 28px apart.

### 8.3 The strip of scores (part B)

`statStrip(ch, stat, value, left)`, beside `rankStrip`. The scores run from `statRules.base` to `Engine.statMax(ch, id).max`. The price is
`Engine.statCost(score) − Engine.statCost(value)`, shown with its sign turned round. No number in the UI's code (135).

| State | The button | Its label |
|---|---|---|
| Where you are | `now`, pressed | "Body is at 7" |
| Costs, and you can | `−2` | "Set Body to 8, costs 2 Stat Points" |
| Costs, and you can't | `−6`, disabled | "Body to 10: 3 more Stat Points needed" |
| Lower | `+1` | "Set Body to 6, gives back 1 Stat Point"… with the plural right at 1 |
| The roll isn't entered | Every higher score disabled | "Enter your Stat Point roll first". The prototype wrongly names a number here |
| Over the pool already | Every higher score disabled, every lower one open | As above |
| A trait's cap under 10 | Stops at the cap | A stat over it has nothing pressed, and can come down |

*Worked by hand:* 7 to 8 is 2; 6 to 7 is 2; 7 to 6 gives back 2; 1 to 10 is 13; 5 to 6 is 1.

`rankTo(key, target)` applies the steps inside one `wizAction` and **returns how many it applied**. Skills' strip uses it too.

### 8.4 More about this step (part B)

`S.stepMore` holds a step's id: browser state, cleared where `S.rankOpen` is. The button is at the end of the step's sentence: "More about this
step" and "Less about this step", with `aria-expanded`. It isn't drawn on a step with nothing folded.

| Step | Folds | Stays |
|---|---|---|
| Every step, Expert mode never used | The Expert line | The sentence |
| Power Level | `stepOneIntro`, `stepOneGm`, "What the numbers mean" | The sentence |
| Stats | `buyText`, the step's note | The pool, "Tap a stat's number to pick a new one.", what each archetype wants, and for a roll the "Roll your dice" line |
| Skills | The three rule lines, the pool's sum | The pool, Remaining, Max Rank, "Tap a skill's number to pick its rank." |
| Character Points | The long note | The count |

### 8.5 Not in the prototype

The label for an unentered roll; table roles; Help's words; a seat's Loadout; the constant that holds the slide's distance (§9).

## 9. The UI

Behaviour, not markup:

- **The chips slide** by a negative `top` on the bar. The prototype's fixed 50px left a 6px sliver of chips under the header. Measure the row,
  as `--hdr-live` is measured, rather than writing a number. At 200% text the row is taller, and that's where the prototype's Skills bar
  stayed at 48%.
- **Review's bar** keeps its height with any words. Its reason has a line of its own, of one fixed height, in both of its forms (a button that
  goes there, and a plain count).
- **Small press areas:** Vitals, a stat's word and More need 44px by touch, through `::after`. The prototype's were short on the first two.

**Where focus goes**

| Press | Focus after |
|---|---|
| A stat's number | Stays on it, strip open |
| A score | The number, strip closed. The new score is announced |
| Escape in a strip | The number |
| More / Less | Stays on the button |
| A jump chip | As today. With the keyboard, the chips' row shows while one has focus |
| Fire, Throw, Reload, Remove, +1 | As today |

**Pressed with a number half typed**

| Control | Effect |
|---|---|
| A stat's number or score | Saves it first, as Skills' do |
| More / Less | Keeps the field's focus and the typed text. Add it to the list in `wizard.js` that SM4 made |
| A jump chip, Vitals, Continue, Back | As today |

## 10. Worked examples, as named tests

Part A:
1. *Each state in §8.1 has its column's word on every cell, and no blank cell is unmarked.*
2. *An open custom weapon's fields each carry their word; an open gear row's don't change.*
3. *Fire, Throw, Reload and Remove do what they did, on a page 360 wide.*
4. *Seven pills and Start are in one group, in the order they had; Round takes Start's place.*

The Dismiss button is layout, so its guard is a `phone-check` row (§11), not a jsdom test.

Part B:
5. *A stat's strip runs from 1 to its cap with the prices above, for 1, 6, 7 and 10.*
6. *Every state in §8.3's table has its label.*
7. *A score sets the stat in one draw, plays the pool's count once from the first number, and is one step to a screen reader.*
8. *A skill's rank does the same.*
9. *More opens each step's text and closes when you leave; a step with nothing folded has no button.*
10. *Professional with no Subtype: closed at 375, open at 900.*
11. *A half-typed LUCK bonus survives More.*

## 11. Other tests, mutations and `phone-check`

**Mutations,** each run against its guard. Look for a second path before you believe a pass:

- Put the long hint back: the hint row must fail at 412. Take out `bindScrollRows`: the fade row must fail.
- Drop `data-k` from one cell. Drop it from the header's list. (Two paths.)
- Let the open-row CSS match every `table.edit`: test 2 must fail.
- Return nothing from `rankTo`: tests 7 and 8 must fail.
- Price a score with `statCost(score)` alone. Test with a stat above 1, or it passes.
- Remove `aside.vitals`'s `min-width:0`: the 200% row must fail at 360.

**`phone-check`:**

- *Part A, new:* every weapon control on screen, for all of §8.1, at 360, 390, 412, 640, 768 and 899; Ken's card no taller than 249px, its power's
  line on one line; the seven-pill character at 360, 375 and 390, hurt and
  12 past zero, with an encounter and without, and no pill's press area over another's; the warning's Dismiss button at 320, 360, 390 and 412, its
  words inside the button and the button inside the page. Take the fix out and see it fail.
- *Part B, new:* both filter bars at 360, 390 and 412: chips on one row, two rows in all, the hint's words narrower than the box, the fade drawn; §1's shares and "the first choice is above Continue's bar" at the three phone sizes, for every step, plus a rolled Stats and a
  Professional with no Subtype; the 200% sideways check. Lower `BAR_MAX_SHARE` for phones to what B reaches.
- *Part B, fix:* the 320px name check must also fail when the page is wider than the screen.
- *Taps that need the new control:* `wizardPicks` and `wizardExplains` type in BOD's and INT's box at phone widths, where there's none now.
  Move those rows to LUCK's box, or to 640px and up. **Don't just skip them.**
- *Floors the prototype broke, that must hold:* "Review's bar is no taller with its longest words"; "every + stays where it was tapped, and its
  print fits"; the wizard's Stats row in `everyTab`; the name at 320.
- *The frame fixture* moves: the prototype changed 66 of its 94 frames. Record it once at the end of each part with `--record-fixture`, and list in the PR which
  frames moved and why. In part A no wizard frame may move. In part B no sheet frame may.

## 12. Steps

**Part A:** 1. `data-k` and `data-blank`, tests 1 and 2. 2. The card CSS, then the open row. 3. The strip, then the Dismiss button. 4. `phone-check`'s rows, then look at both
themes at 360, 768 and 1280. 5. Close-out.

**Part B:** 1. `min-width:0`, the header, the title's line, the points. 2. The footer and Continue's bar, then Review's. 3. The chips. 4. More, and
the demands fold. 5. Descriptions, and the row's layout, prints included. 6. `rankTo`, on Skills first. 7. The stats strip. 8. `phone-check`, both
themes, and the measurements above again. 9. Close-out.

Commit after each step. Press everything new by touch and with a mouse held about 80ms.

## 13. Stop and ask

- A size in §1 can't be met without hiding something §8.4 keeps.
- A state you can reach isn't in §8.1 or §8.3.
- A change shows from 640px up that isn't a description's size (part B), or from 900px up at all (part A).
- A test breaks that isn't here, or one of these passes untouched:

| Test, all part B | File | Why it breaks |
|---|---|---|
| *P13 9: the Skills step's bar keeps Remaining in view…* | `smoke-wizard-expert` | Its helper reads a row's name from the first text in `.name`, which has a wrapper now. Change the helper, not what it asserts |
| *SM5 16: the Skills step's filter knows sneak…* | `smoke-wizard-expert` | The same helper |
| *WZ4: only a skill's stepper has a rank number* | `smoke-wizard-expert` | Stats has them now. Character Points must still have none |
| *SM4: a half-typed number keeps the press* | `smoke-wizard-explains` | It types in REF's box at 375. Run it at 900, and keep a 375 case that types in LUCK |
| *SM4: … on Vitals, Show all and the spell picker* | `smoke-wizard-explains` | The same, for Vitals |
| *SM4: a header press with no number held…* | `smoke-wizard-explains` | The same |

Part A's changes broke no test.

## 14. Close-out

`close-the-session`, *Rule or shape*, for each part:

- **A:** N and N+1, their INDEX lines, the marks on 335 and 361. PT43 closed in INDEX §2; W214 moved whole to `log/wishes-granted.md`.
- **B:** M to M+2, their INDEX lines, the marks on 161, 332, 378 and 394. PT49 and PT53 closed; W215 moved. The plan's SM6 row.
- Each: `npm run bump`, the log, `log/shipped.md`, STATE. **STATE has about 80 words left under its limit**: replace the SM6 words, don't add.
- `CHANGELOG.md`, then `npm run changelog`:
  - A, *The Sheet, Look and feel: On a phone or tablet, each weapon is a card, with Fire, Throw and Reload under its name.*
  - A, *The Sheet, Fixed: A character with both chrome and SFR no longer makes a phone's page slide sideways.*
  - A, *The Sheet, Fixed: On a phone, the Dismiss button on a warning no longer runs off the edge.*
  - B, *Character Creation, New: On a phone, tap a stat's number to pick a new score. Each one shows what it does to your points.*
  - B, *Character Creation, Improved: Every step on a phone opens with something to choose in view. Tap "More about this step" for the rest.*
  - B, *Character Creation, Look and feel: On a phone, the section buttons on Skills and Character Points stay in one tidy row.*
  - B, *Character Creation, Look and feel: Descriptions are bigger, and the bars at the top and bottom of a phone are smaller.*
  - B, *Character Creation, Fixed: Large text no longer makes the page slide sideways.*
- **PR titles:** `SM6 A: Weapons and the header fit a phone (PT43, W214; Decisions N, N+1)` and `SM6 B: Room in the wizard on a phone (PT49, PT53, W215;
  Decisions M to M+2)`. Each body has *Where the order didn't fit*, and before-and-after sizes. Under *Not checked*: a real phone and a screen
  reader, unless someone has tried them.

**Review checklist**

- Measure §1 yourself, with your own script, at the three phone sizes. Don't use the builder's.
- Build every state in §8.1 and §8.3, and read each label aloud. Is it true?
- Work out five prices by hand, two of them across 6 and 7.
- Tab through a weapon card and through the chips. Is focus ever under a bar?
- Try 200% text, 320px, both themes, reduced motion, and 639, 640, 899 and 900px.
- Open a GM's seat, the encounter tracker, the Reference and the print sheet. Did any of them move?
- Break each guard in §11.
- Ken has a Galaxy phone and has sent shots from it. Ask through the conductor for five minutes on it: his own Vampire's weapons, both filter
  bars, typing in the filter, scrolling, setting a stat, firing a gun.

## 15. Handing it over

The two prompts in `WORK-ORDERS.md`, with this path and the part's letter. This order's traps:

- **`.name` loses its box** when a description spans the row. Anything placed inside it by position moves.
- **`rankTo` must return its count,** or the pool's count-up goes quiet.
- **`applyStep` checks a cap, not the pool.** The strip's disabled buttons are what stop an overspend.
- **A media query can't see the pinned vitals column.** Under 900px there's none, so the cards are safe there.
- **`isMobile` in a browser script widens the page to fit what overflows,** which hides sideways scrolling. Check the page's width too.
- **A short viewport isn't a keyboard.** Under 540px tall the header stops sticking by its own rule; a phone's keyboard doesn't trigger it.
