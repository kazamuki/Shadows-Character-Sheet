# Wishes granted

Wishlist items that were built, moved here from `WISHLIST.md` so the live list
shows only what's still open. Each entry is as it stood when it left: the
heading says who raised it and, after the arrow, where it went (a decision, an
app version); the text under it is the wish as written, which is what the
player felt before the fix. Like `2026.md` beside it, this is history: true as
of the pointer on each heading, and never updated to match the present. For
what the app does now, the decision named in the pointer is the authority.

`W` ids are never reused, so an id cited anywhere in the docs is either open in
`WISHLIST.md` or here. Grouped by the same topics as the wishlist.

---

### Trackers & vitals

**W214 — The header strip still scrolls a phone sideways for a character with chrome and SFR.** *Claude, from EN5 part B's review (PR #522), 2026-12-23; Ken: wishlist it · Fix · raised 2026-12-23 → built 2026-12-26, app 0.125.0, Decision 401 (SM6 part A)*

A Custom character can hold both chrome (TOL) and SFR. Down, that's seven pills: the review measured the page scrolling 57px at 375 and 54px at 390 (69px and 54px on `main`), measured before the strip's gaps and padding were tightened. Gaps and padding won't find that room; it needs a layout choice (a second row, a scrolling strip at these widths, or a pill left out).

**W215 — Pick a stat's number in two taps on a phone.** *Claude, when the wizard motion plan closed, 2026-12-23 · Rule or shape · raised 2026-12-23 → built 2026-12-26, app 0.126.0, Decision 404 (SM6 part B)*

A skill's number opens its ranks on a phone (Decision 378); a stat's still opens the keyboard, or takes a press of + for
each point. The [wizard motion plan](../plans/archive/wizard-motion.md) held this back (WZQ4: "Not yet"; Stats has eight rows,
and Set all to 4), to follow if the strip feels right on Skills. *To respect:* a stat's next point costs 2 from 6 and 10, so
the strip has to show what a number costs.

**W213 — A partly filled Health Level segment that stands out.** *Claude, from TM2, 2026-12-22 → SM1, app 0.120.1, no decision: the fill is solid magenta in the bars, and on Trackers a solid strip under the number, for the player's sheet and the GM's rows alike*

A segment that is only partly emptied is filled in faded magenta, 1.8:1 against its ground in the dark theme and 2.06:1
in the light one (3:1 wanted). The emptied segment passes, and the HP number beside the bar says the same in words. It
is the same fill on the player's sheet and on a GM's encounter rows, so strengthen both together (`.hl-mini .seg i`,
and the hit panel's `.hl .fill`).
*To respect:* Ken, 2026-12-22: TM2 changed no segment colour. A partly filled segment must still read apart from an
emptied one.

**W211 — Other fields that save as you leave them may lose the next click.** *Claude, from W210, 2026-12-22 → built in the same PR (#510), app 0.107.4, no decision. Every typed field a sweep could reach was tried in Chromium: the four named had it, and so did custom weapons' ACC, gear's Spellcasting, Trackers' forms and an encounter row's fields in GM mode*

W210's bug, not yet tried elsewhere: a field that commits as it's left redraws the page under the press that left it, so the press does nothing. A tracker's max, a custom armor row, a custom power and Admin mode's fields save that way. Try each with a real mouse; the fix is `{ typed:true }` on its `commit()`.

**W210 — Set damage or SAN lost by typing, and the next press counts.** *Claude, from the Condition chip fix, 2026-12-22 → built in the same PR (#510), app 0.107.4, no decision. The fields it named but hadn't tried are W211*

Type a number in Trackers' damage box or SAN box and press a button straight after: the number saves, but the press does nothing. Both were seen with a real mouse in Chromium. The save redraws the page as the mouse goes down, as a Condition's note did. The fix is the same `{ typed:true }` on their `commit()`.

**W134 — Sanity Loss and Recovery on the sheet.** *Claude, from the 2026-10-22 mirror, raised 2026-10-22 → O1, Decision 331, app 0.85.0 (unreleased): the floor of 10, a SAN Breaker Check by severity, the low-SAN bands while they apply, and Recover by days of rest. Maximum SAN from chrome stayed W90's. Order: [sanity-on-the-sheet](../plans/archive/sanity-on-the-sheet.md)*

*the motion plan (closed 2026-11-26, its §4, in the archive) set this aside: a band crossed takes the Pain Level's beat once the book has the rules. It has them now.*

**Unblocked 2026-12-03** (the book has the rules), and in scope under the freeze, all three questions below answered by Ken the same day. Its order is O1. W90 holds only its Maximum SAN from chrome.

**The book carries it since the 2026-12-03 mirror** (Scott's accepted proposal, retired from the mirror the
same day). `0300` › Sanity: **Current** and **Maximum SAN**, and the SAN Breaker Check (d% at or under
Current SAN). `0540` › Sanity Loss: a break costs **5%, 10% or 20%** by severity (Minor, Major, Severe) and a
Condition for the scene (Disoriented; Frightened of the source; Stunned 1 round, then Frightened); the same
trigger once a scene; prolonged isolation a Minor check a week; a charging Arcanist who breaks loses the
charge. **Four bands** below 50% (40–49 −1 to WILL Essence checks against fear; 30–39 −1 to all WILL checks;
20–29 that and Minor Insanity rank 1; 10–19 −2 and rank 2), lasting while SAN sits in them; **the floor**,
10%, where a break moves nothing. `0550` › Sanity: **5% a day** of uninterrupted rest or meditation, VR
therapy doubles it, never above Maximum SAN; Maximum SAN comes back only through IP or removing the
hardware (60/60 pulling a 5-point implant sits at 60/65).

The sheet's SAN card counts loss and nothing else. Today it **matches** the book on the maximum's formula,
floor and cap (EMP × 10, 10, 95), on Disadvantages cutting the maximum at creation (P20a; `0300`'s "only
installing cyberware lowers it *in play*" leaves creation alone), and on IP's price (`0450`: 10 lost SAN for
50 IP, pinned in `rules.test.mjs`). It **differs** in two places, both for Deighton:

**Questions before a plan** (proposals, nothing built). **1 and 2 answered by Ken, 2026-12-03: the floor is
always 10**, for Current and Maximum SAN alike. Below it a SAN Breaker Check becomes almost impossible to
pass, and the 95% cap is the same idea from the other side: there is always a chance to hold and a chance
to break. **Q3 answered by Ken, 2026-12-03:** a Disadvantage taken in play (a GM grants one) lowers Maximum SAN as at
creation; `0300`'s "only cyberware" means it's the only cut a player chooses in play. The sheet already does this.
1. ✅ **The floor under Current SAN.** `0300` and `0540`: SAN "never drops below 10%". The sheet lets the loss
   tracker take Current SAN to 0. *Proposed:* Current SAN stops at 10; a loss past it isn't recorded, and the
   card says you're on the floor (what comes next is the table's, as `0540` says).
2. ✅ **The floor under Maximum SAN.** A Disadvantage's cut can take the maximum below 10 (EMP 3 with
   Hallucinations is 30 − 25 = 5; the sheet's floor for a cut is 1, Decision 235). *Proposed:* the 10% floor
   holds the maximum too, so a cut stops at 10. *(Building it moves Decision 235's `modFloor` for SAN from 1
   to 10: a numbered decision in the W134 order.)*
3. ✅ **A Disadvantage taken in play.** `0300` says only cyberware lowers Maximum SAN in play; the sheet cuts it
   for a Disadvantage held at any time (one an Admin adds after lock, say). *Proposed:* a held Disadvantage's
   cut is part of the character wherever it was taken, as at creation, and `0300`'s line is about what
   happens to you, not what you are.

*To respect:* Minor Insanity from a band is a band effect, not a held Disadvantage: it doesn't lower SAN
again (`0540` says so, and P20a's cut must not fire for it) and leaves when SAN climbs out. A charge lost to
a break joins `spellcraftRules.charging`'s break text. Severity buttons and recovery go through `commit()`
like every SAN change. Maximum SAN from chrome is W90's, with the install it reads.

**W176 — Spend several at once on a tracker.** *Ken + Claude, from the pools-and-numbers plan, 2026-11-22 → pools-and-numbers J4, Decision 315, app 0.76.0 (unreleased): a tracker's − and + take a typed amount, one change and one Undo, counted against the round as the amount. Order: [J4-spend-several](../plans/archive/pools-and-numbers/J4-spend-several.md)*

**W1 — Trackers wastes the right half of the screen.** *Ken · → Decision 112, app 0.20.0: two columns from 1000px, the body on the left*
Every tracker card is full-width with its controls packed left: Damage's
stepper and action row, Sanity, Luck, Çredits. At a desktop width most of each
card is empty. Options: a two-column grid of tracker cards on wide screens
(Damage + Armor + Pain as one column, Sanity/Luck/Çredits as the other), or
putting each card's action buttons on the right of its own row. The grid is the
bigger win — it also puts Damage, Armor and Pain side by side, which is how
they're read (see W10). Must still collapse to one column on a phone.

**W2 — Make the quick-info pills interactive.** *Ken · → Decision 119, app 0.22.0: HP, Pain, SAN, LUCK and Ç open a popover of Trackers' own controls*
The vitals bar (HP, Pain, SAN, Luck, Ç, IP, MP) on every non-Main tab is
read-only; changing any of them means going to Trackers. Clicking a pill
should open a small popover for *that* value: HP → Take a hit / ±damage; Pain →
add or clear a Condition; Luck → spend/regain; SAN → loss; Ç → earn/spend.
Popovers call the same actions Trackers does — no second code path, every
change still lands in the audit trail as one undoable action (Decisions 48–49).
Pairs with W6: HP's popover can just open the hit modal.

**W3 — Same interactivity on Main's vitals cards.** *Ken · → Decision 119, app 0.22.0: the same popover, anchored to the card*
Main's Health/Pain/Sanity/Luck/Çredits cards are the big version of W2's pills
(Decision 32's command console). Same popovers, same actions. Build W2 and W3
as one component rendered at two sizes, not twice.

**W6 — Take a hit becomes a modal.** *Ken · → Decision 112, app 0.20.0: HP and the track up top, Apply waits with its reason; `openHitModal()` for W2/W3*
Today it opens as an inline panel under Damage, below the HL boxes, and the page
around it stays live. Taking a hit is the one moment that deserves the whole
screen: a modal that shows current HP and the Health Level track up top, the
worn armor that will answer, the inputs, and the result preview before Apply —
and doesn't let Apply fire until the inputs are valid (it already gates on
damage; the modal makes the reason unmissable). Needs: focus trap, Esc to
cancel, return focus to the button that opened it. Decision 99's resolver is
already pure (`resolveHit` previews, `applyHit` commits), so this is a UI move,
not an engine change. Also the natural target for W2/W3's HP popover.
*Update (Decision 111):* the primitive exists. `openModal`/`closeModal` in
`shared.js` is a native `<dialog>` with Esc, backdrop close, the page made
inert, focus returned to the opener, and the undo toast carried inside. The
spell picker is its first user, so W6 is now a matter of moving the Take a hit
panel into it.

**W10 — Health Levels sit outside the Damage card.** *Claude · → Decision 112, app 0.20.0: the track in the Damage card, in the print sheet's Pain Level bands, yours lit*
The five `5/5` boxes float in their own row between Damage and Armor, grey
until something is lost, and nothing ties them to Pain. The print sheet already
groups HL into Pain Level bands (Decision 94). Bring that on-screen: HL track
inside the Damage card, each box banded by the Pain Level it drives, so a
player sees *why* they're at Pain 2 instead of reading it in a separate card.
Folds into W1's layout.

**W11 — The damage stepper runs backwards from what it displays.** *Claude · → Decision 107, app 0.16.0: Heal 5 / Heal 1 / Hurt 1 / Hurt 5*
The card shows `25 / 25 HP` in big green, and `+5` turns it into `20 / 25`.
The stepper edits *damage taken* (store inputs — Constraint 7, correct), but
the number on screen is HP remaining, so "+" makes the number go down. Checked
in the running app, 2026-09-22. Either relabel the stepper (`Hurt 5` / `Heal 5`,
or `−5 HP` / `+5 HP` with the sign matching the display) or show the damage
number as the headline. Relabelling is the smaller change and keeps the model.

**W12 — Undo where the action happened.** *Claude · → Decision 107, app 0.16.0: `showUndoToast` in `shared.js`, which undoes only its own audit entry*
Undo lives under Session Log (Decision 50). Mid-fight, a mis-click on `+5` or a
wrong Apply means leaving the tab to fix it. A short toast after any tracker
action — "Took 12 damage · Undo" — calling the same LIFO undo (Decision 49)
would make every button feel safe to press. Probably the highest
value-per-line item on this list.

**W42 — Hurt, Heal and Take a hit are not visible on Main.** *Claude · critique P1 · → Decision 151, app 0.33.0: Heal 1 · Hurt 1 · Take a hit after Pain on Main; Hurt 1 greys out at zero*
The most common change mid-fight lives behind tapping the Health card (or on
Trackers). Main shows the numbers well but no verb. *The fix:* a visible
Hurt / Heal / Hit row under the Health and Pain cards, bound by
`bindVitalControls` so it can't drift from the popover. *To respect:* every
change is a `commit()` with its undo toast; DESIGN.md's "shadows are for things
that float" and no new neon.
*Harden.* Each tap is its own `commit()` and its own toast, so five quick
Hurt 1s are five undo steps. That's right (each can be taken back), but the
toast must not stack five deep over the row being tapped. Hurt has no upper
clamp in `bindVitalControls` (`setDamage` floors at 0 only), so the row must
read sensibly past the last Health Level, where Massive damage and Helpless
already mean something. On a phone the row has to fit three 44px buttons
beside each other at 320px without wrapping into the Pain card.

**W47 — A keyboard press loses its place almost everywhere off Main.** *Claude · found building W42, widened 2026-10-01 · → Decision 164, app 0.36.0: focus goes to the pressed control's twin, else the card it sat in; the tab row, the toast, the flyout, the popover and the pickers too*
A commit or `update()` re-renders, which replaces the button that was
pressed, so focus falls to `<body>`: press Enter on Trackers' Hurt 1 and the
next Enter does nothing, and Tab starts again from the top. Tested with real
key presses on 0.35.1, focus is lost after: every Trackers commit (Hurt and
Heal, SAN, LUCK, condition quick-add, Rest); Progression's Grant IP; the
flyout's Pin and Unpin (`setVitalsPinned`, `app.js`); **Raise in a Raise
modal** (159), whose `refresh()` rebuilds the results, so focus even leaves
the dialog; and every wizard stepper and the Custom classification cards.
Main's W42 row keeps focus (Decision 151), and so does the popover
(`refreshPopover`, `shared.js`), except that a control the press disables
(LUCK Regain reaching 4/4) has no fallback. Esc from a Raise modal returns
focus correctly.
*The fix:* one rule rather than a patch per control, applied in `renderMain`,
the modal's `refresh()` and `refreshPopover`: note the focused element's
`data-*` key before the render and focus its twin after. If the twin is gone
or disabled, fall back to somewhere harmless (the section, or the popover's
trigger), never to a control that changes something (W42 found Heal 1
handing Enter to Hurt 1). The lock already hands focus to the name (163).
*Harden* (2026-10-01, against 0.36.0's code and the running sheet, real key
presses where it says so). The rule as written breaks in seven ways:
- *The key is every `data-*` attribute, not the first.* `refreshPopover`
  keys on the first. That holds inside a popover, where every first key is
  unique, but Main's eight stat buttons all start `data-tip="stat"` and
  differ only in `data-term`, so a first-attribute key sends any stat to BOD.
  The wizard's keys are unique on all eight steps.
- *Look where the focus was, not in the whole document.* The five
  `data-vpop` keys are in both `#main` and the flyout, and
  `bindVitalControls` binds the same `data-dmg` buttons in Trackers and a
  popover. Search only the root the focus was in: `#main`, the drawer, the
  popover, the dialog, the header, the toast. A render of one root leaves
  focus in another alone: Raise's `commit()` re-renders `#main` behind the
  dialog, and that render must not reach into the dialog.
- *The fallback is the common case, not an edge.* Condition quick-add
  disables its own button every time, because the condition is now on. LUCK
  Spend greys out at the bottom of the pool. Every wizard + greys out when its
  pool empties (124 of the Character Points step's 209 controls start
  disabled). After an Unpin at 1280px or wider, the Pin twin is inside the
  closed flyout. A twin can also be *hidden*: filtered out by the jump filter
  (`S.cpFilter`), or made `inert` by W58. One check covers all of these: focus
  the twin, and if `document.activeElement` isn't the twin, fall back.
- *The fallback holds the control and changes nothing.* Use the `.sect`
  heading `sectionList` already makes focusable for the jump bar, the card,
  the popover's trigger, or the dialog's heading. Never use the sibling
  stepper: a − beside a greyed + is W42's trap again, where a held Enter on +
  starts lowering. Inside a dialog, the fallback stays inside the dialog.
- *Navigation owns its own focus.* Restore focus only when the render shows
  the view it replaced (same screen, section, step). The wizard focuses the
  step title on a step change, the lock focuses the sheet's h1 (163), and
  opening a modal focuses its first field. The rule must not run after those
  or pull focus back to a key both views share. The tab row needs this most:
  `renderTopChrome` rebuilds `#topnav` on every render, so **Enter on a tab
  loses focus today** (real key press). The twin is the newly active tab, in
  the header's root. The kebab menu's Admin mode re-renders the header too;
  its item is hidden afterwards, so focus falls back to the kebab.
- *Don't steal focus a tap didn't give.* Safari doesn't focus a clicked
  button (`closeModal` says so), so after a tap `activeElement` is `<body>`
  and the rule does nothing. That is correct: restoring focus would show a
  ring nobody asked for, and on a phone focusing an input opens the keyboard.
- *Synchronous, and without scrolling.* A held Enter repeats, so the twin is
  focused within the render, not on a `requestAnimationFrame`. Pass
  `preventScroll`: the re-render keeps the scroll position, and with no
  `scroll-padding-top` on the page, a scroll from `focus()` can tuck the
  control under the sticky header on a phone.

Three more places it has to reach. **The undo toast:** Enter on Undo redraws
the toast as "Undone: …" without its buttons, so focus falls to `<body>`
(real key press). Focus also falls to `<body>` when the toast times out with
Undo or × focused (`TOAST_MS`). The toast doesn't know where the change was
made, so its fallback is the current tab's first `.sect` heading. **The
grimoire and catalog pickers** rebuild their results with the same
`refresh()` as Raise (`sheet.js`), so the dialog half of the rule covers three
pickers, not one. **Inputs already keep their caret** (`rerenderKeepFocus` in
`wizard.js`, the hit modal's `redraw`). The rule keeps the caret too, and W42's
keeper in `bindVitalControls`, which is this rule in miniature, folds into it
once its Heal-to-card fallback moves across.

Two neighbours. Focusing the twin again makes a screen reader say the button
("Hurt 1, button") but not the new number. That is W59's polite live region,
so build the two together, or a screen reader user gets their place back
without the result. The guards are smoke tests in the shape already in
`smoke.test.mjs` (focus, click, assert `activeElement`): one per root plus
one per fallback. Mutation-test them against today's code; all of them should
fail there except Main's row and the popover's happy path.

**W45 — On a phone, every tab spends a third of the screen before its content.** *Claude · critique P2, widened 2026-10-01 · → Decision 165, app 0.36.0: no eyebrow, a smaller title on a phone, Combat before Stats, one-row vitals and jump bars, Pin vitals on Main*
*Main:* below the 94px header come a "LIVE SHEET" eyebrow, the name again as
the hero's h1, the barcode and TAG, and the archetype line. That's 213px
before the HP number, and 357px before the first card with a long name that
wraps to three lines. Stats still come before weapons and armour on a phone:
`.main-stats` starts at about 825px and `.main-combat` at about 1600px (the
grid stacks at ≤900px, `shadows.css`), so a veteran mid-fight scrolls past
all of Stats to reach their weapon. *Every other tab:* the eyebrow plus a
vitals bar of 8 pills wrapping to 3 rows put each tab's title at 335px.
*Character (158):* its sticky jump bar wraps 7 chips to 3 rows, 161px, so
with the header 31% of the screen stays pinned while reading. The Çredits
card still sits alone in its grid row, now because the W42 verbs row splits
the grid; go three across or span it.
*The fix:* the name once, in the header (the hero keeps TAG and archetype);
combat before stats on a phone; a one-row vitals bar and no eyebrow on the
other tabs; Character's jump bar one row that scrolls sideways, as the header
tabs do. *Open, Ken's call:* does Main on a phone become Health, Pain, the
verbs, weapons and armour, with stats moving to Skills where checks are
rolled? And once the panel is pinned on a wide screen, should Main's vitals
cards slim down? (Decision 160 rejected *hiding* the panel, not slimming the
cards.) And Pin can't be found from Main today (W60): if Main keeps
its vitals cards, where does Pin live there?
*Harden (2026-10-02, run live in Chromium at 375×812 against 0.36.0, with a
51-character name, a weapon, worn armour and one Condition).* What the fix
has to survive:
- **The name is Main's h1.** The header shows "SERAPHINE DELA…", 14
  characters. The hero's h1 wraps to four lines (169px), so the HP card starts
  at 399px, half the screen. That's the case for the fix, but dropping the
  name from the hero means a long name is never shown whole on the sheet;
  only the roster card on Home wraps it. Keep one place on the sheet where it
  wraps. The hero's name is also Main's only h1, and W60's smoke test needs
  every tab to open on one, while the header's name is a `div`. So the h1
  moves or goes visually hidden. It isn't deleted.
- **"No name" has three predicates.** `document.title` trims the name (W60),
  but the header (`renderTopChrome`) and the hero (`renderShMain`) don't. A
  name of spaces, from an import or Admin mode (`validate()` checks only at
  the lock), gives a blank header and an empty h1 0px tall while the window
  says "Unnamed". Confirmed live. **Fixed in 0.36.0:** every place that shows
  the name goes through `charName` (`shared.js`), with a W45 smoke test. A
  name that moves keeps using it.
- **The TAG line changes height.** At 375px the intake line is 36px with a
  TAG, 54px TAGless ("Off grid", 148) and 71px with a Ghost TAG's label
  (146): the label and the 18-character number wrap separately. A hero
  measured on a plain TAG comes up 35px short for a Ghost. Measure all three.
- **Combat first only helps a character carrying something.** `.main-combat`
  shows Weapons and Armor only when there are some. With neither, it opens on
  the full combat-skill table, so combat-first puts a long table ahead of
  Stats for nothing. Reorder the DOM, not CSS `order`: the grid stacks at
  ≤900px, and `order` would leave Tab and a screen reader walking Stats first
  while the eye sees Combat.
- **One row of vitals doesn't fit.** The bar holds 7 to 10 pills plus the
  toggle: Cond shows with any Condition, SFR when the archetype has one. At
  375px, 9 of them need 737px against 343, so a one-row bar either scrolls
  or loses pills. If it scrolls, the Vitals toggle is the last child and
  starts off screen, and it's the only way to the flyout and to Pin (W60),
  and W58's focus-return target. Put it first or outside the scroller. A pill
  scrolled off screen also plays its W15 flash unseen.
- **The jump bar is shared.** `jumpBarHtml` draws three: Character (sticky,
  ending in Expand all), Loadout (not sticky, 5 chips on 2 rows) and wizard
  step 7 (sticky, with a filter set to `flex:1 1 220px` and a CP total on
  `margin-left:auto`). A sideways rule on `.jumpbar` changes all three, so
  scope it with a modifier or decide all three. In a scroller,
  `margin-left:auto` sends Expand all to the far end, off screen. A chip
  reached by keyboard off screen has to scroll into view, as `showActiveTab`
  does for the header's tabs. `jumpTo` already reads the bar's live height,
  so a shorter bar needs nothing there.
- **Where the space is.** The eyebrow comes from `sheetHeader`, which every tab
  shares, Main included. It's 21px with its margin. The vitals bar is 178px.
- **Scope the breakpoint.** The grid stacks at ≤900px, which covers the
  portrait tablet, where play is expected (AQ10). Each change names the width
  it starts at, and `phone-check` measures 390, 768 and 1024.
- **Proof.** jsdom has no layout. Put "HP card within N px of the top", "the
  vitals bar is one row" and "the jump bar is one row" into `phone-check` at
  390px, mutation-tested against 0.36.0.

**W58 — The closed vitals flyout is still in the tab order.** *Claude · critique P2, 2026-10-01 · → Decision 166, app 0.36.0: inert while closed, focus in on open and back on close, Esc closes one layer, a tab switch closes it*
`.vdrawer` is hidden by `transform:translateX(100%)` and `aria-hidden="true"`
(`shadows.css`), so its Close button and six vital buttons stay focusable:
Tab walks into invisible controls on every sheet tab, and `aria-hidden`
content that takes focus is an accessibility failure in itself. Opening it on
the sheet leaves focus on the toggle; the wizard's branch in `app.js` moves
it in. *The fix:* `inert` (or `visibility:hidden` after the slide) while
closed, and move focus in on open and back to the toggle on close. Seen once
and not confirmed: widening past the pin breakpoint left `aria-hidden` stale
until the next render.
*Harden (2026-10-01, run in jsdom against 0.36.0).* Closed, the flyout holds
seven focusable controls. Four things the fix has to survive:
- **One predicate, one place.** Three paths set the open state by hand: the
  toggle in `bindSheet` (`sheet.js`), `renderDrawer` and `closeVitals`
  (`app.js`). `inert` added to two of them drifts from the third. Funnel them
  through one setter that writes `open`, `aria-hidden`, `inert` and the scrim
  together. **Pinned is not closed.** At 1280px and up a pinned panel is the
  panel, so the predicate is `renderDrawer`'s own (`S.vitalsOpen || pinned &&
  pinRoom()`), not `S.vitalsOpen`. That makes the 1280px `matchMedia`
  listener load-bearing: a stale `aria-hidden` misleads a screen reader, but a
  stale `inert` on a pinned panel blocks the mouse too. Test both directions
  of the crossing with focus inside the panel.
- **Move focus before going inert.** A focused control inside a subtree that
  turns inert loses focus only at the browser's next frame, so a synchronous
  check still sees it focused. `renderDrawer` is safe (it replaces the
  panel's markup, so W47's `keepPlace` finds no live twin and falls back to
  the toggle), but `closeVitals` and the toggle don't redraw: they must move
  focus to the toggle themselves, then set `inert`.
- **Esc closes one layer.** Today one Esc with a popover open from the
  flyout closes both, the document's handler in `app.js` and the popover's in
  `shared.js` each firing, and focus lands on the row inside the closed
  flyout. With `inert` that becomes `<body>`. The flyout's Esc should stand
  down while a popover (or a modal, which already guards its own) is open.
  A hit modal opened from a flyout popover returns focus to a flyout row, so
  the flyout must still be open when it closes.
- **The toggle isn't always there.** The flyout stays open across a tab
  switch, and Main has no toggle, so focus has nowhere to return to there.
  Either a tab switch closes the flyout, or the fallback is the active header
  tab. In the wizard, `closeVitals` already returns focus to the Vitals pill,
  which is gone once the window is wide enough to show the rail.

While open, Tab still walks out from under the scrim into the page. That
stays: **the flyout does not trap focus** (Ken, 2026-10-01). It isn't a modal,
whatever its scrim suggests, so don't make the page behind it inert the way
`showModal()` does. `inert` is in every current browser, but
jsdom doesn't implement it: the smoke suite can pin the attribute and where
focus goes, but only real Chromium (`phone-check`'s) proves that Tab skips
the closed panel. Mutation-test against 0.36.0.

*Re-run 2026-10-02 in Chromium, against 0.36.0.* No flyout code has changed
since the pass above, and all four points still hold. Three more:
- **Confirmed in a real browser.** At 375px, Tab from the Skills tab's last
  control lands on Close vitals at x=454, off a 375px screen. The closed
  count depends on state: Close plus one row per vital is 7, 8 with a
  Condition, plus Pin from 1280px. The guard asserts none, not a number.
- **A pinned panel outlives the sheet.** With Pin on at 1400px, Home keeps
  the last character's panel on screen beside it, and so does New character
  in the wizard: `body.vitals-pinned` stays set, the panel's markup stays,
  and `aria-hidden` says `"true"` over a painted panel. `renderHome` and the
  wizard's branch of `renderMain` call `closeVitals`, which leaves both
  alone, and never `renderDrawer`. The rows do nothing there (`S.ch` is
  null), but they show another character's numbers and still take focus.
  So the one setter also runs on leaving the sheet: empty the panel, drop
  the class, then go inert. Run `inert` alone on that path and it freezes a
  panel that's still painted. **Fixed in 0.36.0:** both paths now call
  `renderDrawer` too, whose off-sheet branch already empties the panel and
  drops the class, with a W58 smoke test. The setter W58 still needs takes
  this path in with the others.
- **The 1280px sighting is likely an artifact.** It reproduced only with the
  browser pane hidden. A page that isn't painting runs no rendering steps, so
  the media query's change event never fired and `aria-hidden` stayed
  `"false"` after the CSS had unpinned. A visible window fires the event on
  its next frame. Test the crossing in `phone-check`'s Playwright, on a page
  that renders.

W45 meets W58 at the toggle: if W45 turns the bar into a sideways scroller,
focus that returns to the toggle scrolls the bar to it. That's fine, as long
as the toggle stays in the phone's bar.

**W92 — Pain Sensitive does nothing.** *Ken, from Brogan · → Decision 213, app 0.39.2: a `painLevel` grant adds 1 once you are hurt*
The Disadvantage says "Your Pain Level is always 1 higher than normal. Does
not apply if you have no pain levels." `painState()` never reads it: a Pain
Sensitive character's Pain Level, penalties and the vitals are those of a
character without it. Ken's reading (2026-10-10): **+1 once the Pain Level
is 1 or more**, from any source (Health Levels lost, Agonized, Phantom
Pain's PL 1 at full health per Decision 109, or Withering under Pain
Immunity), and clamped to the table's top. At Pain Level 0 it adds nothing.
*To respect:* the shift is data the engine reads (a `pain` field on the
Disadvantage, say), not an id in code (Decision 135). `painSources` names it,
so the sheet says why. Pin the reading in `tests/rules.test.mjs`. Player-
visible: a CHANGELOG line and a patch bump. If the data field is new, the
`gamedataVersion` bumps too (a character's computed Pain changes).

**W87 — Holding a spell takes a die off the table.** *Ken, from Brogan · → Decision 224, app 0.46.0 · F43 holds the check's TN and TH*
Today Concentration is a line in the Spellcraft reference (`spellRules.concentration`)
and nothing more. A player holding Fog Shroud has to remember that a die is
missing from every Essence roll until they let it go. **Deighton's ruling
(2026-10-10, `reference/rulings-2026-10-10.md` Q17–Q19), which replaces
`0480`'s "dice equal to its Threshold":**
- A Concentration spell is held **only once it succeeds**. Then it sets aside
  **one die** for as long as it's held, from **every Essence roll**: casting,
  Charging, defending, resisting.
- An Arcanist can hold **as many spells as their Evocation rank**, a die each.
- Anything that would sensibly break concentration (taking damage, a Shock,
  going down) calls for a **WILL Essence check** to keep it. Its **TN and TH
  aren't set yet**: open a flag when this is built and stub them. The GM decides
  when a character is unconscious; the sheet never releases a spell on its own.
- Released at will, any time.

So Brogan's one die was right, and the book and the sheet's reference text
change. The fix is a **Holding** marker, set from the Grimoire on a spell
tagged `Concentration`, with **Release** beside it and **Check to keep**
offered where damage is taken; every place showing an Essence pool shows the
dice set aside.
*To respect:* constraint 7: what's stored is which spells are held, and the
dice set aside are their count. A stored field is a save-file shape change:
a schema bump and a `migrate()` step. It isn't a Condition from `0540`, so
it gets its own marker, shown the way a Condition is. `spellRules.concentration`
is rewritten to the ruling (a `gamedataVersion` bump), and the book's fix is in
`plans/crb-catch-up.md`.

**W97 — Rate of Use counts what you've spent this turn.** *Ken, from Brogan · → Decision 225, app 0.47.0: SFR spent this round is counted, warned at RoU and cleared by Turn Reset*
SFR's description says Rate of Use "limits the maximum SFR channeled in a
single turn", and sustained powers drain against it each turn. The sheet
shows RoU but counts nothing against it, so a player can spend a whole pool
in one turn without the sheet noticing. The ask: count SFR spent since the
last **Turn Reset** (the button conditions already tick on), warn at RoU,
and clear the count on Reset.
*To respect:* constraint 7: what's stored is SFR spent this turn (a tracker
input). The cap is `rou` read from the scaling row, plus `grants()`' `rou`
(Werewolf Majors, Decision 199). A new tracker field is a save-file shape
change. *Questions before a proposal:* **warn or block**. Brogan said
"warn/block"; a block is the GM's rule taken out of their hands, so the
proposal should argue for a warning. Do sustained powers need to be marked
active so Reset charges their drain on its own, or does the player spend it
each turn? And Feeding: Fresh blood refills SFR. Does gaining SFR touch
the count?

**W98 — Walk, Run, Sprint and Jump on the sheet, from MOB.** *Ken, from Brogan · → Decision 226, app 0.47.0: movement on Main, in meters*
MOB's description promises "base running speed, sprint speed, and how far you
can jump with a running start", and the sheet shows none of them. `0530`
gives three: **Walk = MOB, Run = MOB × 3 (−1 to attacks), Sprint = MOB × 6
(−3)**. Fleet of Foot (a Professional's Chi ability) doubles Run, Sprint and Jump (corrected on moving: the book, `0412`, doesn't double Walk). Show
them on Main beside the combat numbers.
*To respect:* the quick reference's movement table is display text
(`"MOB ×3"`). The engine needs the multipliers as numbers (Decision 135; this said 134, which is Focused Skills),
read by both. A doubling from Fleet of Foot only counts while it's active.
**Jump** wasn't in the book; **Deighton ruled it (2026-10-10, `reference/rulings-2026-10-10.md` Q23):
Jump = Sprint ÷ 4, rounded down**, and with Fleet of Foot, Sprint doubles first
and then divides. The ÷ 4 is a number in the data too. The book's fix is in
`plans/crb-catch-up.md`.

**W54 — Main's SFR card for a written-in pool.** *Claude · → Decision 225, app 0.47.0*
A Custom character who ticks **Uses SFR** counts its pool on Trackers, but
Main's SFR card and the vitals read `Engine.sfr()`, which takes its size from
the archetype's scaling row, and a written-in archetype has none. Main could
read the tracker panel's player-set max instead.

**W110 — A sustained power is marked active, and Turn Reset charges it.** *Ken, from P11's PQ2 · → Decision 266, app 0.62.0: a sustained power runs from Start to Stop, and Turn Reset charges it*
P11 (Decision 225) counts the SFR a player spends each round, but a sustained power ("2 SFR per round, sustained", "Rank per round, sustained") is still spent by hand with +1 every round. The ask: an Active toggle per sustained power, and Turn Reset charges what is active. *To respect:* every power cost is text today ("Rank + 2 per round"), so this starts with a data pass turning about ten costs into numbers (Decision 135); it is a work order of its own. Ken took the default in PQ2: the player spends it each round for now.

*Built as H1 of the powers-that-run plan (2026-11-05): `docs/plans/powers-that-run/H1-sustained-powers.md`. W132's Plan line still points at the plan (H2 and H3).*

### Loadout & catalog

**W136 — A Major or a power changes one weapon or armor row.** *Claude, from closing the sheet-wishlist plan · → Decision 263 (Majors, L5) and Decision 292 (powers, L5b, app 0.71.0)*\
**Plan:** [loadout-and-gear L5 and L5b](../plans/archive/loadout-and-gear.md): split by Ken 2026-11-01. The Majors are L5 (built, Decision 263: [L5-major-on-a-row](../plans/archive/loadout-and-gear/L5-major-on-a-row.md)); the powers are L5b, its order drafted 2026-11-15: [L5b-powers-on-natural-weapons](../plans/archive/loadout-and-gear/L5b-powers-on-natural-weapons.md)

P21's inventory listed these as "later orders" (`plans/archive/sheet-wishlist/P21-inventory.md`, c20 and c22–c34), and the plan closed without them, so nothing covered them. Each is printed on its card and the player does it by hand on the weapon or armor:
- **A Major on one row the player picks:** Tuned Edge ("it gains +1 to damage", that weapon only), Custom Fit (that armor's damage reduction die a step up, d4 to d6, never past d12), Signature, Iconic and Legendary Weapon (Mod Slots and free Upgrades on one weapon), Weapon Expert ("+1d4 kicker to combat rolls using it; if a +1d4 already applies, it increases to +1d6").
- **A power on natural weapons or melee, while it runs:** Rend and Tear, Bone Spines, Monstrous Maw, Rending Claws, Blood of Valhalla (Vampire); Let It Loose, Steel Fangs, Serrated Claws (Werewolf).

*To respect:* a Major saves only a `power` today (Decision 223), so a picked row is a schema bump, and the pick has to survive another row being removed (loadout rows are an array). The modifier on the line is W69's, so this follows it. The natural-weapon rows sit beside W107's natural attacks. "Combat rolls" are the attacks (P21's PQ6). Nothing stores that a power is running (W110), so the power rows are conditional marks or they wait (Decision 104's pattern).

**W4 — Search, filter, and a full view for the weapon/armor catalog.** *Ken · → Decision 118, app 0.22.0: a modal with search, section, afford and sort, the numbers before Add/Buy*
The pickers are native `<select>`s: 55 weapons in 14 groups, 37 armor pieces,
type-a-letter to jump, no search. And each option shows only name and price —
**no damage, ACC, range, PROT or RES until after it's added**, so a player
shops blind. Wants: a text search; a filter for "what I can afford" (Çredits is
already known); a filter by skill/group; and a browse view — a table or card
grid with the stats that matter, sortable, with Add/Buy on each row. The browse
view can be a modal (same pattern as W6) so Loadout stays a list of what you
own. Data already has everything this needs (Decision 92) — zero data changes.
*Claude, 2026-09-23:* the Grimoire's picker (Decision 108) is a working version
of this: search, filters, the numbers shown before Add, and held entries greyed
out. `spellResultsHtml` in `sheet.js` and its handler in `app.js` are the
pattern to reuse for weapons and armor.

**W5 — Section shortcuts inside Loadout.** *Ken · → Decision 114, app 0.20.0: from the sections the page drew*
Loadout & Powers is one long scroll: Weapons, Armor, Gear, Focused Skills,
Tweak, and archetype powers. A small in-page nav (chips or a sub-tab row) at the
top — Weapons · Armor · Gear · Powers — that jumps to each section. Keep it
anchors-and-scroll rather than sub-tabs, so print and Ctrl-F still see the
whole page. Section names should come from what's rendered, not a hardcoded
list, so an archetype panel shows up on its own ("zero app changes" rule).

**W13 — A fight view.** *Claude · → Decision 122, app 0.22.0: Main is the fight view, weapons first; a separate mode waits on play showing it's needed*
During combat a player needs: their weapon lines (attack check, damage),
Defense/armor INT, HP/Pain, Conditions, Luck, and Take a hit. Those live on
three tabs — Main, Loadout, Trackers. Main's Combat table lists combat *skills*,
not the weapons actually carried, which is what gets rolled. Worth deciding
whether Main becomes the fight dashboard (weapon lines on Main, above or instead
of the skills table) or whether that's a separate mode. Bigger than the rest of
this list; wants its own proposal before any code. W2/W3/W6 are steps toward it
either way.

**W16 — Weapon mods and rounds in the magazine.** *Ken · → Decision 120, app 0.22.0, schema 0.10: mods in fixed slots, Fire and Reload on Loadout and Main*
Deferred twice from the combat plan (Session 4, then the cleanup session,
2026-09-23) as "if wanted". Today a weapon line shows capacity as text, and the
mods glossary is reference only: a player can't mark a scope on a rifle or
count down a magazine. Shape: `weapons[i].mods: [ids]` from
`weaponModGlossary` and `weapons[i].rounds`, as **one** character schema 0.9
bump with its `migrate()` step and the round-trip test (constraint 8). Mods
that change a number (ACC, damage) are read by `weaponLine()`, the way armor
upgrades are by `armorPiece()`. Anything the Gear chapter leaves vague is a
Deighton question, not a guess.

**W17 — Consumables you carry: a Nanomed Kit comes out of stock.** *Claude · → Decision 121, app 0.22.0: gear from a catalog, counted; the Nanomed, Speed Heal and repair-kit actions take from it*
Raised 2026-09-23, from Decision 105. The Nanomed Kit panel heals and clears,
but using one doesn't take a kit from Loadout or cost the 4,500Ç. The player
has to remember to cross it off gear and to log the purchase. Speed Heal, the
battle chems and Field Repair Kits have the same gap, because Loadout's gear
is free text. Shape to decide first: consumables as catalog entries with a
count (a schema bump, so it could share W16's 0.9 migration), and the panel
offering "use one you carry" next to "bought on the spot". Wants a proposal
before code.

**W27 — The Magic chapter's shop: blanks, supplies and inscribed objects.** *Claude · → Decision 121, app 0.22.0: in the equipment catalog, Talismans with charges and their spell; Services are W28*
Scott's finished Magic chapter (2026-09-24) prices its Tools of the Trade:
raw materials, ritual supplies, inscription blanks, and a catalog of
Talismans, Wards, Artifacts and services with the spell each holds. Today an
Arcanist writes them into Gear by hand. Once it's in the data, it could be a
tab in W4's catalog browser, and an item could link to its spell in the book.
It's new content only, with no rules question, though "Warding" services
change what armor's RES stops, which the hit resolver would need to read.

**W28 — Magic's Services: Warding by damage type, and Self-mending.** *Claude · → Decision 143, app 0.29.0: Ken ruled Magic's three Wardings replace Gear's one; Elemental, Spirit and Aether are damage types; the old Warding answers all three; Self-mending is text*
Raised 2026-09-24 while merging W27. The Magic chapter sells Warding as
three services, Elemental (2,500Ç), Spirit (5,000Ç) and Aether (12,000Ç),
each "Armor RES applies to [that] damage", plus Self-mending (Ironhide, "One
mod slot"). The data has one `Warding` armor upgrade that extends RES to
"magical" damage, and `damageTypes` has no Elemental, Spirit or Aether.
Which damage types those are, and whether the three replace the one upgrade,
is a rules question (it's F23's neighbour), so these stayed out of the
catalog. Once ruled they're armor upgrades, not gear.

**W33 — Martial Arts styles.** *Claude · → app 0.29.0: the Skills tab shows the chosen styles with their bonuses and lists every style. Choosing them already existed in the wizard (the `style` pick); the rest is W39*
Raised 2026-09-24. Martial Arts carries a list of styles in the data (Commando,
Escrima, Jujitsu, Karate, Krav Maga and more), each with a bonus ("+1 Stun",
"+1 Disarm"), and no screen shows them. The smallest step is showing the list
where Martial Arts is described, under S6's "a rule the sheet names is a tap
away". Choosing a style is bigger: it's a stored input (a character-schema
change), and whether its bonus is something the sheet applies is Deighton's.

**W30 — Reload from what you carry.** *Claude · → Decision 145, app 0.30.0: standard rounds by the mag, shells by the round, "Reload anyway" in the audit; loading specialty rounds is W40*
Raised 2026-09-24, with AQ4. Once ammunition is in the shop as its own category
(the audit plan's S6), Reload could take a magazine from the matching rounds you
carry and say when you're out, the way the Nanomed Kit already comes off what
you carry. The data has a hook, `weaponType` on each ammunition entry
("Handgun", "Rifle (shotgun)"). What it lacks: how a bought unit ("15Ç/mag")
maps to a weapon's capacity, and whether one "mag" of Handgun Rounds fits every
handgun. If the CRB is silent, that's a question for Deighton, not a guess.

**W31 — TAGless and Ghost TAG characters.** *Ken · → Decision 146, app 0.30.0: the Ghost TAG half (Black TAG is the same thing); TAGless is W41*
Raised 2026-09-24 with the TAG. Every character shows a TAG under its name,
because every file needs the number to tell characters apart. But the CRB lets
a character go TAGless (living in the skrip economy, no UBI) or carry a Ghost
TAG (the Advantage) or a Black TAG, and the sheet says nothing about either.
The idea: the label reads differently for them, e.g. "TAG on file" for a
TAGless character or "Ghost TAG" when the Advantage is held. The stored number
never changes. What it needs first: a way to mark a character TAGless, which
the data doesn't have, and whether that's a player choice or a GM one. Holding
Ghost TAG is already on the character, so that half could come first.

**W40 — Load the round you mean.** *Claude · → Decision 149, app 0.31.0: specialty rounds stay loaded with their tags; Reload asks which; F34 open*
Raised 2026-09-26, the half of W30 left over. Reload takes standard rounds from
what you carry, but Silver Rounds, Holy Points and Angel Rounds never leave the
gear list: they change the weapon's tags (Withering, +4 DMG, AP…), so the sheet
has to know which kind is in the magazine. 053 lets a Reload swap types once a
turn. The idea: a weapon row remembers what's loaded (`loaded: "silver-rounds"`),
its line shows that ammo's tags, and Reload asks which when more than one kind
fits. What it has to respect: that's a character-schema bump with a
`migrate()` step; specialty rounds are priced "3× standard", so their `reload`
names the same weapons as the standard kind; Angel Rounds only fire from a
weapon with the Angel Mod (F26's stub decides which weapons can take it).

**W41 — A TAGless character.** *Ken · → Decision 148, app 0.31.0: TAG'd or TAGless on the Identity step and in Admin; the TAG reads Off grid*
Raised 2026-09-24 as W31's other half. Gear calls going TAGless "a legitimate
choice": no government identity, the skrip economy, no 625Ç UBI. A Ghost TAG
already labels the TAG (Decision 146); a TAGless character still shows a plain
one. The idea: a TAGless/TAG'd choice on the Identity step, the player's like
their name, and the label reads differently (e.g. "TAG on file" or "Off grid",
a voice pass). The stored number never changes; every file needs it. What it
has to respect: a new field on the character is a schema bump and a
`migrate()` step defaulting to TAG'd, and `tagReading` should answer for it
rather than a second reader. The app doesn't compute UBI, so nothing else moves.

**W32 — Spell damage in numbers.** *Ken · → Decision 147, app 0.31.0: every plain Spell Power amount, damage or not, rounded up*
Raised 2026-09-24. A spell's effect reads "½ SP Damage", and the player works
out their own Spell Power and halves it at the table, every cast. The idea:
the sheet does the arithmetic and keeps the book's words beside it, so with
Spell Power 13, Dart reads **7 (½ SP Damage)**. Halves round up for damage
(Ken). Wherever a spell's effect or overflow shows: the Grimoire, the spell
picker, Main. The Aberrations and the Cascade table name Spell Power damage
too (Backlash, Electrocytes, Elemental Blood).
What it has to respect:
- **Don't parse the prose.** The data writes it five ways ("½ SP", "½ Spell
  Power", "Full Spell Power", bare "SP", "Spell Power"). That's the Focused
  Skills lesson (B12–B14, Decision 134). A structured field, e.g. `damage: {
  sp: 0.5 }` on the effect and each overflow row, is what the engine should
  read. The text stays as the book's words.
- **Rounding isn't in the CRB.** Magic and the spell appendix never say how
  to round ½ SP. "Round up" wants a line in the CRB (Ken's), so the sheet
  isn't the only place it's written.
- **Spell Power can be null** (no Evocation rank), and the engine is total:
  the book text alone shows then.

**W104 — A partly spent magazine is kept with its count.** *Ken, from Deighton · → Decision 221 (the text, app 0.45.0) and Decision 222 (F34, schema 0.24, app 0.45.0): a magazine taken out before it's empty is kept in your gear with its count; closed F26, F30, F31, F34*
Ruled 2026-10-10 (`reference/rulings-2026-10-10.md` Q11). The rest of W104 (F26, F30, F31 and the difficulty names) was built as P9a, Decision 221, app 0.45.0.
- **F34:** a partly spent magazine is **kept with its count**. Today a Reload
  fills from a fresh magazine and the sheet counts whole magazines carried
  (Decisions 145, 149), so carried magazines need their counts: a save-file
  shape change, with a decision, a schema bump and a `migrate()` step.

**W70 — A custom item the player is done writing reads like the catalog's.** *Ken · → app 0.54.1: a named custom weapon, armor or gear row reads folded, Edit opens it and Done folds it; view state, never saved (P14's PQ9, PQ10)*
A custom gear, weapon or armor row (`custom: true`, Decisions 120–121) stays
a set of open inputs on Loadout for as long as the character has it, so it
looks unfinished beside catalog rows and is easy to change by accident.
Ken's ask: a **Done** (or "complete") control that folds the row into the same
read-only line a catalog item gets, with an **Edit** to reopen it.
*To respect:* whether a row is open is either view state (nothing saved) or a
stored flag on the row. A stored flag is a save-file shape change (a schema
bump and a `migrate()` step, and an old file's custom rows come in folded or
open by rule), so prefer view state unless Ken wants the choice to survive a
reload. The folded line goes through `Engine.catalogLine` or its custom
equivalent, so a custom item reads exactly as a catalog one does. Player-
visible: a CHANGELOG line and a patch bump.

**W137 — A custom weapon reads like the catalog's.** *Ken · → Decision 247, app 0.55.0: a written-in weapon picks its type, damage type and range and types its ACC; its line is computed like a catalog weapon's*
A weapon the player writes in is eight text boxes (name, type, damage, rof, capacity, ammo, features, notes), and its line computes nothing: no Skill, no attack number, no damage worked out from BOD, no damage type, ACC or range. A catalog weapon has all of them. Ken: a custom weapon should have its damage type, its attack and its range as the catalog shows them, and its **weapon type**, so a Skill applies to it.
*To respect:* the custom row's shape changes, so it's a schema bump with a `migrate()` step for the free-text `type` already in saved files (`plans/loadout-and-gear.md` LQ9). The Skill comes from the type as data, never from code (LQ8; Decision 135). It reads L1's damage types, and once it has a class, W69's modifiers reach it. A custom weapon never takes a catalog `id` (constraint 6), and a junk field reads as empty (constraint 8). W109 is the wider question of a custom row switching on what a book row does.

*Built as loadout-and-gear L2 (2026-10-25): character schema 0.29, game data 0.49. A saved free-text `type` is kept as text and shown until a type is picked.*

**W107 — An unarmed strike line, and Death Touch's AP on it.** *Ken, with Claude · → Decision 290, app 0.70.0: Fists for every character, one natural count, Death Touch as a conditional AP · raised 2026-10-15*
**Plan:** [loadout-and-gear L4](../plans/archive/loadout-and-gear.md), built: [`L4-natural-attacks.md`](../plans/archive/loadout-and-gear/L4-natural-attacks.md)

**Natural attacks, 2026-10-23** (the design meeting, `reference/meeting-2026-10-23.md`): fists, claws and teeth are **natural attacks**, two a round by default in any mix, stopping at two. So the fists' line this item asks for also says that, as do a Vampire's or Werewolf's claws and fangs. Five details are still Deighton's.

Raised reviewing P8a. True Warrior's Power Style lists **Death Touch
[Chi 4]: "Martial Arts attacks are Armor Piercing when not using melee
weapons."** Today it's a line of text: nothing on the sheet marks a strike
AP, so the player has to remember. Two gaps sit under it:
- **There's no unarmed attack on the sheet.** Loadout's attack lines come
  from carried weapons, and every `martialArts` catalog entry (the bo staff,
  the kusarigama, the tekko-kagi) is a melee weapon, which is exactly what
  Death Touch excludes. A Martial Arts character fighting bare-handed has no
  line to read. That line comes first.
- **Death Touch has no grant.** Iron Shirt, on the same Power Style, does
  (`grants: naturalArmor`, with `while`). Death Touch would get one the same
  way, read by the unarmed line.

**Ken's shape (2026-10-15):** the sheet needs to know the character has the
Chi ability (the Power Style tweak, already a held specialization), that
Death Touch is on, and that the attack is a Martial Arts strike.
**Claude's suggestion for "is on":** don't store it. Decision 104 lists a
conditional source and never sums it, and the hit modal asks when it
matters. The strike line reads **"AP with Death Touch"**, and the player
knows whether they paid the Chi. That keeps it out of the save file (no
schema bump). Track it only if playtesting shows people forget.
*To respect:* Decision 104's conditional pattern. Decision 135 (a grant some
code reads). W39 also wants a Martial Arts strike to hang its style bonus on,
so build the line once for both. **Separate, and for Deighton:** when someone
*else's* Death Touch hits a character with Natural Armor, does it pierce it?
Decision 219 lets only AP from a spell through, and Chi isn't a spell. Ask
with F42.

### Cybernetics

**W90 — Cybernetics.** → *the cybernetics plan (closed 2026-12-21), CH1–CH7, app 0.100.0–0.107.0, Decisions 346–358 and 363–365* *Ken, from Brogan; rewritten 2026-10-22 with Deighton's system · 🔎 · Rule or shape · raised 2026-10-10 · needs its own plan; Deighton for the questions below*\
**Plan:** [cybernetics](../plans/archive/cybernetics.md), its orders in `plans/archive/cybernetics/`
*Natural weapons (L4, Decision 290):* cyberware on the hands is a natural weapon by the 2026-11-12 ruling, so it joins the natural group through a data `kind`, and a worn melee bonus already reaches it. The tri-claws' ladder is +3 / +6 / +8 (the +12 → +8 change), and stacking adds to BOD once.

Playtesters want chrome, and as of 2026-10-22 there is something to build from. The Cyborg archetype was
cut (STATE §3); cybernetics are **gear, Professionals only**, and the **Enforcer is the cybernetics
Professional**, confirmed for the MVP by the Q4 scope freeze (`APPROVED_Q4_Scope_Freeze`). Deighton's
system is accepted in principle (Ken), and two documents carry it in `private/crb/`:

- **`Cybernetics_Systems`** — the rules. Every system runs through a **Neurocybernetic Interpreter (NCI)**
  with four functions: an **EM Sheath** (blocks a number of EMP hazards, back 1 an hour), **Auxiliary
  Power** (a reservoir that stands in for TOL once Exhaustion takes it to 0), a **Firewall** (opposed
  against Hijack) and a **Neurostatic Buffer** (adds to the System Failure check). Powered systems cost
  **Energy** (NRG): a weapon draws on TOL until the round resets, a defense commits it until released, and
  each point past TOL is Exhaustion. **System Failure** is a d100 Breaker Check against Sanity, with an
  eight-row table from "no penalty" to "incapacitated 1d4 rounds".
- **`Cybernetics_Worksheet_v2`** — the data. Seven NCI models in five classes (Raptor Z4, Class II, 2,000Ç,
  to the X-127 Viper, Class V, 10,800Ç) with Efficiency Bonus, Load Capacity, Buffer, Firewall and EMP
  Resistance; about 80 parts as Augmentations, Features, Implants, Mods and Replacements, each with a
  **Sanity cost**, Energy, Mod Slots, bonuses, vulnerabilities and a price; cyber weapons and defenses;
  and the chems. Its hidden "Cyber Sheet Baseline" sheet sketches a sheet: NCI block, a body map, augmented
  stats, cyber weapons.

What it would give the sheet: an **NCI** card (class, Energy = TOL + its bonus, EMP resist, Firewall,
Buffer, Load used of Load Capacity), cybernetics as **loadout rows** with a location and their mods,
their bonuses through `grants` like any trait (a +3 BOD, Natural Armor, a Skill bonus, Take 8), cyber
weapons on Main's attacks, an Energy tracker beside TOL, and **System Failure** as a roll with its table.
Installing a part lowers **Maximum SAN** by its cost (`0300` › Sanity; removing it or IP brings the ceiling
back, `0550` › Sanity), which answered F19 (closed 2026-12-03) and gives W127 (Cyber-Prophetical) and Cyber Allergy something to read. The Enforcer's Duty Grade
(Interpreter: a free NCI; Hardwired: a 1d4 kicker when a system does the work) waits on this too.
Hardened (the Enforcer's Duty Grade) is text until an Enforcer can be made to resist EMP; then it's a
choice on that check. Issued Hardware, which `0412` leaves as a placeholder, is added here when it's written (YQ3).

**Questions for Deighton before a plan** (the two documents disagree, or the worksheet is mid-edit):
1. **The NCI's numbers.** The rules name EM Sheath, Auxiliary Power, Firewall and Buffer; the NCI list
   has Efficiency Bonus, Load Capacity, Buffer, Firewall and EMP Resistance, and no Auxiliary Power.
   Is Efficiency Bonus the "NCI bonus" Energy adds (the Enforcer's Interpreter) and the "Power Core"?
   Is EMP Resistance (+10 to +35) the EM Sheath's count, or a percentage?
2. **What a Load Capacity counts.** The worksheet lists four options (parts only; parts and mods; a points
   pool; replacements 3, augments 2, implants 1) and picks none.
3. **Which list is the rules.** The visible Cybertech sheet and the hidden catalog disagree part by part
   (Gyro Stabilizers Take 5 or Take 8; TriClaws 12 + BOD or +12; Thunder Plugs against Stun or Daze;
   Muscle Fiber Reinforcement's mod slots blank; Wrist Rockets 5 or 10 a burst). Several bonuses use words
   the book doesn't (HP, "HTH Damage", "Death save", "Fragmentation" as a Condition).
4. **Sanity cost as dice.** Many parts cost 1d4 or 1d6 Sanity: rolled once at install, and is it points
   or percent of the 10–95% SAN scale?
5. **Exhaustion's recovery.** "It takes 1 per point of TOL for fully recover": 1 what?
6. **Stat bonuses past the cap.** +3 BOD and +3 REF parts: do they push past 10, and do they count for
   Required Stats and Focus caps?

*To respect:* store inputs, compute everything else (constraint 7): a part is a catalog reference on a
loadout row, never its bonuses copied in. Ids are immutable (constraint 6), so parts get ids before
anything ships. **Sequence after loadout-and-gear's L6 (archived)** (vehicles, the first new loadout row) and build on its row shape. Retiring
`cyborg` is W61's question and closes F6; the install cost is the book's (F19, closed 2026-12-03). Vampires, Werewolves and Arcanists
can't take chrome. A rules question stays a flag, never a guess in code.

*When `cyborg` retires:* `panelRows` (`src/ui/shared.js`) assigns `ch.panelData[key] = []` while it
draws, so looking at a Cyborg's Loadout saves an empty `augments` (no audit entry, a new changed stamp;
found in S3c's review, PR #270). `augments` is the only `table` panel in the data, so the retirement ends
it, but the write stays for the next one. Make the draw read `ch.panelData[key] || []`, and let the add
handler create the key. Ken chose this over a separate Fix (2026-10-30).

**W127 — Cyber-Prophetical, once cybernetics are gear.** → *CH2b, app 0.104.0, Decision 354* *Ken, from P18's sign-off · 💡 · Rule or shape · raised 2026-10-16*\
**Plan:** [cybernetics](../plans/archive/cybernetics.md), its CH2b ([order](../plans/archive/cybernetics/CH2b-chrome-costs-sanity.md)): computed from installed chrome (CHQ79), and F5 closed so IP buys it in play (CHQ80)

Cyber-Prophetical means no Sanity loss from cybernetics, and the sheet can't apply it until it knows a character has them. When cybernetics are gear with
a Sanity cost, this becomes a computed effect that zeroes it.
*To respect:* the install cost (`0300`: Maximum SAN, by the part's SAN cost; F19, closed 2026-12-03) and Cyber Allergy (no cybernetics at all), which reads the same gear. Waits on cybernetics as gear.

**W197 — Mule 7's Capacitor Bank.** → *closed 2026-12-21, not built: Deighton turned down the proposals it came from (Ken)* *Claude, from CH6's order, 2026-12-19 · 💡 · Rule or shape*\
**Plan:** [cybernetics](../plans/archive/cybernetics.md), CHQ99

A catalog part whose effect is a change to the Energy a body carries. The catalog gives it as Effect text; an engine rule would make it a number the Chrome card reads.

**W198 — A per-Skill cap on cyberware bonuses (+4).** → *closed 2026-12-21, not built: Deighton turned down the proposals it came from (Ken)* *Claude, from CH6's order, 2026-12-19 · 💡 · Rule or shape*\
**Plan:** [cybernetics](../plans/archive/cybernetics.md), CHQ99

The book caps the cyberware bonus to one Skill. Chrome's checkMod grants add without a cap. A cap is a rule the sheet would apply to `chromeGrants`.

**W199 — Trauma Shunt.** → *closed 2026-12-21, not built: Deighton turned down the proposals it came from (Ken)* *Claude, from CH6's order, 2026-12-19 · 💡 · Rule or shape*\
**Plan:** [cybernetics](../plans/archive/cybernetics.md), CHQ99

A part that changes what makes Rejection due (Decision 356). The catalog lists it with its Effect text; an engine rule would make `chromeTrauma` read it.

**W200 — Bloom's extra attack.** → *closed 2026-12-21, not built: Deighton turned down the proposals it came from (Ken)* *Claude, from CH6's order, 2026-12-19 · 💡 · Rule or shape*\
**Plan:** [cybernetics](../plans/archive/cybernetics.md), CHQ99

A part that gives an extra attack in a round. Main's weapon lines show the part's attack (Decision 358); the extra action is a rule the sheet doesn't model.

**W201 — Hillcrest's 0-Energy part with no NCI.** → *closed 2026-12-21, not built: Deighton turned down the proposals it came from (Ken)* *Claude, from CH6's order, 2026-12-19 · 💡 · Rule or shape*\
**Plan:** [cybernetics](../plans/archive/cybernetics.md), CHQ99

A powered part that runs with no NCI. `catalogFits` refuses a powered part without one (Decision 347); a part that draws nothing would need its own case.

### Theme & polish

**W7 — Primary buttons are unreadable in light mode.** *Ken · → Decision 107, app 0.16.0, with a contrast guard in `build.test.mjs`*
`Take a hit`, `Apply hit`, `Buy`, the recovery actions' apply button — and
off the sheet, the wizard's `Continue` and Home's `Open sheet`/`Resume draft`.
Every `.btn.primary`: dark text on violet. Cause, found 2026-09-22: `.btn.primary` in `shadows.css` sets only the
background and border, so text inherits `--text`, which the light theme turns
near-black (computed `rgb(17,17,17)` on `rgb(113,43,140)`). Fix is one declared
foreground on `.btn.primary` that holds in both themes. Worth sweeping the other
accent-background buttons (Heal all, Add, Custom weapon) in the same pass, and
worth a small contrast guard in the smoke test so the next token change can't
reintroduce it — mutation-test it against the current CSS.

**W14 — Conditions as chips, not a dropdown.** *Claude · → Decision 107, app 0.16.0: a chip palette on both tabs, and Main's chips open their details*
Main and Trackers both add Conditions via `select` + `Add`. Active Conditions
could render as chips with the penalty inline
(`Stunned · −2`), click to open details or remove. Makes "what's wrong with me
right now" a glance instead of a read, and it's the same component W2's Pain
popover wants.

**W15 — Let a hit land.** *Claude · → Decision 117, app 0.22.0: one flash on what the hit changed, a second beat on Pain*
Game feel. Applying a hit changes numbers silently. A brief flash on the HP
pill and the HL boxes that were lost, and a distinct beat when Pain Level
changes, would make damage feel like damage. Respect
`prefers-reduced-motion`. Cosmetic, cheap, and easy to overdo — one effect,
not a system.

**W43 — Small tap targets and sub-floor text.** *Claude · → app 0.32.1: 24px everywhere and 44px on a touchscreen, nothing under 11px, violet and magenta words on their own read tokens, a test for each*
Measured: the `?` tip is 18px (`.skill-q`, `shadows.css`), "+ Add a condition"
26px, steppers and action rows 30px. "What's new" is 10.56px and "GDG ▴" 9.6px,
under the 11px floor, and `#9b4dba` on `#0d1731` is 3.5:1 against the 4.5:1
needed. The `?` tips also lean on hover. *The fix:* 44px hit areas (padding or a
pseudo-element, so the look stays), 40px+ on steppers, the two labels to 11px or
more, the violet text lifted by a token change so the light-theme fold still
holds. Check that every tip opens from keyboard and touch.

**W60 — Small accessibility and copy fixes from the re-run.** *Claude · 🔎 · critique P2–P3, 2026-10-01 · → 0.36.0, and its last item in app 0.54.2 (P16): the inline style is `.disc-desc`, and `.76rem` is `.78rem`*\

Seven of the eight shipped in 0.36.0 (`docs/log/shipped.md`). Pin from Main
came with W45 (Decision 165). The other six: placeholders at `--dim`, the picked wizard card reads pressed, step sentences end as
sentences (and step 7's note no longer says "maxBoost"), the window's title
names the character, headings no longer skip a level, and the meter's
transition, which never played, is gone. Each has a W60 smoke test. What's
left is one:
- `.76rem` is off the type ramp: an inline style at `sheet.js:1811` and about
  nine rules in `shadows.css`. A ramp question for a typeset pass, moved here
  from W46. *Harden.* Anything that steps down stays at or above 11px
  (`.7rem` is 11.2px; `phone-check` fails below 11), and the inline style
  should become a class first, since a ramp sweep of `shadows.css` won't find
  it.

**W99 — The Character tab's section headings line up.** *Ken, from Brogan · → Decision 246, app 0.54.2 (P16): every section starts its own row; a lone card spans two columns*\

On the Character tab, sections like **Baseline Traits** and an Arcanist's
**Aberrations** start wherever the column flow puts them, so their headings
sit at different heights and the page is hard to scan. Decision 168 chose
that flow: "parts flow into ~340px columns that break between cards". Ken's
ask: **a section heading always starts a row, and its cards flow beneath it**
in as many columns as fit (3, then 2, then 1 as the screen narrows). Every
section heading lines up at the left, however many columns there are.
*To respect:* this trades away part of what 168 won (no gaps, the page's
width filled), so it's a superseding decision when built. Pinned vitals
still take their columns back. `npm run phone-check` at phone and tablet
widths. *Question:* is a short section (one card) allowed to sit beside
the next one when there's room, or does every section get its own row?


### Skills

**W19 — Choosing a Martial Arts style breaks the Skills grid.** *Ken · → fixed in app 0.19.1: `.alloc > .picks` spans the grid, with a smoke guard (mutation-tested)*
Train Martial Arts in the wizard's Skills step and its style picker appears
squeezed into a narrow column, and every skill below it shifts one column
over: Melee's name sits under the steppers and its bonus wraps to the left
edge. Cause, found 2026-09-23 in the preview: `.alloc` is a three-column grid
(name · stepper · bonus) whose rows are `display: contents`, and the picks
block (`picksHtml`, Batch 3) is inserted as a plain grid child, so it takes
one 194px cell and pushes every later cell along. The likely fix is one rule,
`.alloc > .picks { grid-column: 1 / -1 }`. Check any other `.alloc` that
can hold picks, and add a smoke assertion that the row after a picks block
still starts in column 1. Mutation-test it.

**W20 — Stat icons beside the skill name.** *Ken · → Decision 112, app 0.20.0: `skillStatsHtml` on the wizard's name line and in the sheet's breakdown*
In the wizard's Skills step and the sheet's Skills tab, a skill reads as its
name, then a new line with "REF + COOL syn". Put the stats on the name's line
as the brand stat icons (`statIco`, `shadows-icons.js`), primary and synergy
told apart. The print sheet already does this with its Primary/Synergy
badges (Decision 94), so the two should match. One pass with W21, since
it's the same line.

**W21 — Show the character's own numbers on a skill's stats.** *Ken · → Decision 112, app 0.20.0: "REF 5 · COOL +1 syn", the synergy dimmed until trained*
Archery is REF + COOL synergy. With REF 5 and COOL 7, show "REF 5 · COOL +1
syn", so a player sees where the check bonus comes from without doing the
sum. Shape to respect: the primary stat adds its **score** and the synergy
stat adds its **modifier** (030: "Skill rank + Primary Stat + Synergy Bonus"),
so the synergy number should read as a bonus, not a score. The engine
already returns both (`skillLine().breakdown`), so this is display only.
Wizard and sheet.

**W39 — Train a Martial Arts style in play, and apply its bonus.** *Claude · → Decision 229, app 0.47.0 (sheet-wishlist P12b): Add a style on Martial Arts takes one with no price, and each style's bonus is on its Combat Maneuver's check*
Raised 2026-09-25, finishing W33. The wizard lets a player choose up to two
styles, and Martial Arts says "you may train additional styles later in
play", but a locked sheet has no way to add one: `setSelection` is only
reached from the wizard, and the pick's two-slot cap is a creation rule. The
bonuses ("+1 Stun", "+1 Grapple") are shown, never applied, and nothing says
what +1 Stun adds to. **Deighton (2026-10-10, `reference/rulings-2026-10-10.md` Q29), with Ken:** a
new style is learned through the story (a mentor, or the LINK's neural
training) with an in-game reason, then trained on your own or through
fighting. It isn't bought with IP: IP raises the Martial Arts skill, which
makes every Martial Arts check easier. Stun and Grapple are attack
Conditions, and a style's bonus makes you better at inflicting that
Condition. So learning a style is the GM's word (an **Add a style** that
asks no price, logged), and the bonus is the one number left to pin: +1 to
the check that inflicts it, presumably. Confirm that in the work order.

*Built as sheet-wishlist P12b (2026-10-16). The bonus is the check for the maneuver it names, unarmed, and two styles on one maneuver add up (Ken).*

### Wizard

**W120 — Every Advantage and Disadvantage's effects as data, shown as tags.** *Ken, from P13's PQ5 · → Decision 231, app 0.48.0: every entry's effects in `grants`, shown as tags on the CP step and the Character tab*
P13's Expert mode folds an entry's whole `description`, and Ken wants a folded entry to show what taking it does, without the prose. Each entry today is one
`description`; 69 of the 87 run to several paragraphs that mix flavor and rules (Blood Lust opens "Everyone bleeds. Not everyone stops to watch." before its
Sanity Check). **Ken's shape (2026-10-16): the effects are the entry's `grants`, each with a name and a line of text, and Expert mode shows them as tags.**
- **A computed effect** is a `grants` row the engine already reads (`hpPerLevel`, `skillPoints`, `luckCost`, `painLevel`, `milestone`, `naturalArmor`…). Its
  tag text comes from a template per type in the data, filled from the row's own numbers ("+1 HP per Health Level"), so it can't drift from what's computed.
  Today only 7 of the 87 have any.
- **A table rule** is a new row type the engine ignores, carrying its own text ("First blood in an encounter: a Sanity Check. Fail, and Combat Sense
  fails on a natural 2 or 3."). `grants()` already skips a type it doesn't know (engine ~167), and archetype powers share that reader, so the new type
  must be skipped there too.
- **The review is the point.** Going through all 87 sorts each effect into computed or table rule, and finds the ones the app should compute but doesn't.
  Probed on `main`: **Blood Lust's "Sanity is reduced by 5%" isn't applied** (SAN max 50 with it or without), and four more describe a SAN change with no
  `grants` (Berserker, Fanatic, Faultlessly Honest, Hallucinations). Nothing in the ledger rules on them. Each such effect is a rules question (5 points,
  or 5% of the max?) for Deighton: stubbed and flagged, never guessed (CLAUDE.md, *Flags*).
*To respect:* Decision 135 (the type templates and every rule's text live in the data; a data key is read or named as text). Each rule line is rules text,
cross-checked against the CRB (`private/crb/`) before it lands, so a summary can't quietly change what an entry does; drafted on a sign-off page for Ken and
Deighton. Constraint 9 (player copy, `VOICE-APP.md`). A newly computed effect changes computed values: `gamedataVersion` (Decision 68). **Its own order,
before P13** (Ken): Expert mode ships with the tags.

**W22 — A sticky filter and jump bar on the Character Points step.** *Ken · → Decision 114, app 0.20.0: filter, jumps and the CP left, sticky*
Step 7 is the longest page in the app: 30 Disadvantages, then every
Advantage, then LUCK, Disciplines, Starting spells (Decision 111) and
Boosts. A bar that sticks under the header, with a text filter over names
and descriptions and jump links to each section. The filter should leave a
taken entry visible even when it doesn't match, so nothing you hold
disappears. It must still work at phone width.

**W34 — A stat buy where each point costs more than the last.** *Ken · → Decision 150, app 0.32.0: the climbing buy is the rule, 1 a point to 6 and 2 from 7 to 10*
Today a Stat Point buys one point of any stat, 1:1, from a base of 1 up to 10.
A stat at 9 costs the same to raise as one at 2, so the cheapest build is
always to pile everything into a few stats. The idea is an optional buy where
the price climbs with the stat's current value. There's already a precedent
after creation: raising a stat with IP costs its current value ×10
(Decision 14). *To respect:* it's an **option**, so a character has to record
which method it was built with. That's a stored input, which means a
character-schema change and a `migrate()` step. The cost table belongs in the
data (per Campaign level if it differs), and the wizard shows a running cost
per stat. Decision 10's hard caps stay: a table enforces its limits strictly.
Search Decisions 10, 14 and 98 (the curve past 10) before proposing.

**W35 — A flat Stat Point pool per Campaign level, with no roll.** *Ken · → Decision 150, app 0.32.0: flat 45/50/55/60, or a roll, the GM's pick*
Instead of rolling for Stat Points, every character at a Campaign level gets
the same fixed pool: no dice, no lucky or unlucky rolls, and a table where
nobody's out-built on the first night. It works with either buy, 1:1 or W34's
climbing cost. *To respect:* it's an option next to rolling, not a
replacement. Decision 11 (every creation roll is physical, and the app never
rolls) isn't affected, because a flat pool has no roll. It does need a number
per Campaign level in `powerLevels[*].statPoints`, and a GM-facing choice of
method, which is the same stored-input question as W34. F8's playtest (what
Stat Point totals people really end up with) is the natural source for the
flat numbers.

**W36 — The Stat Point roll gives 10 more than the CRB says.** *Ken · → Decision 150, app 0.32.0: F8 closed, the old rolls replaced*
Rolling at Heroic, the wizard's total is 40 + 3d10. The CRB (040, "Rolling
Stat Points") says 3d10 + 30. This isn't a bug in the count. It's open flag
**F8**: the data follows the older reference table, which scales by Campaign
level (30 + 2d10 / 40 + 3d10 / 50 + 4d10 / 60 + 5d10), and the CRB's flat line
disagrees. The player sees `playerNote` saying the number isn't settled. Ruling
it is four numbers in `powerLevels[*].statPoints`, with no app change, and it
closes F8 (three edits: SCHEMA §5, `flagged` in the data, INDEX §2). The
meeting leaned toward revisiting it together with W34 and W35 rather than
fixing it alone, and that's why it's here rather than a quick data edit.

**W37 — Starting LUCK of 6, maybe by Campaign level.** *Ken · → Decision 157, app 0.35.0: 4 at every level, the split between 6 and 2*
Everyone starts with 2 LUCK today (Decision 5, `resources.luck.startingValue`).
The meeting wants 6. The other idea discussed was to vary it by Campaign
level, and the direction is undecided: more LUCK at Street level (to help a
fragile character survive) or more at World Coming Down (to fit the scale).
*To respect:* **maximum LUCK is computed, not stored** (constraint 7). It's
`startingValue` plus bought LUCK, so changing the base raises every existing
character's maximum too, locked ones included. That's probably right, but it
should be a choice, and it's a `gamedataVersion` bump. A per-level value means
moving the number onto `powerLevels[*]`, and the four places in `wizard.js`
and `sheet.js` that read `luck.startingValue` directly should go through one
engine reader first. Decision 5 needs superseding, and the CRB's Luck section
(030) needs the new number.

**W44 — The wizard's vitals rail buries the step on small screens.** *Claude · critique P2 · → Decision 161, app 0.35.1: one sticky line of the points left, Vitals opens the full rail in the flyout, one title per step*
At 1060px and below the vitals rail (BOD to LUCK) sits above step 1, and at 800px
the actual choice is off screen. The step title and its subtitle are the same
sentence, and the step strip truncates its labels. The rail also shows "1 (-3)"
placeholders before anything is chosen. *The fix:* collapse the rail to one
sticky HP / SAN / LUCK line, show one title, shorten the strip labels. The
`[ 1 0 ]` eyebrow means nothing to a first-timer, and Campaign Power Level asks a
question a new player can't answer without a stated default.
*Harden.* Step 7's jump bar is already sticky under the header
(`top:var(--hdr-live)`), so a sticky vitals line stacks with it and the two
must share one offset, not overlap. On iOS a sticky bar plus the open
keyboard can cover the field being typed in, so try it with a field focused
near the bottom of the screen. The short strip labels have to come from the
data (today the strip cuts `st.label` at its first colon or dash), not from a
list in `wizard.js`, or a new step needs an app change. A stated default for
Campaign Power Level is a choice for Ken and the GM text, not a value the UI
picks.
*Re-checked 2026-10-01, before building.* A day of changes had landed since
the critique, none of them on the rail, so the target held, but running the
wizard at 375px corrected the entry. The rail sat above the **header** too, not
only above step 1: a new character opened on 443px of vitals, and step 1's
first card was at y=800 on an 812px screen. The strip didn't cut its labels at
all: none of the eight contained the colon or dash the code cut at, so it
showed whole sentences, one step per screen. Since the critique, Back and
Continue had come to stick to the bottom (0.33.1), so a sticky line would be
squeezed from both ends, and the fixed footer's bottom 31px already sat over
the nav. The sheet had gained its own vitals pattern (Decision 160), a bar plus
a flyout, which a wizard line should reuse rather than add a third. And the
fix's HP / SAN / LUCK line was the wrong line: while building, a player spends
Stat Points, Skill Points and CP; HP, SAN and LUCK are the sheet's.
*Built (Decision 161).* Below 1060px the rail is one line sticking under the
header, after the step strip: Stats, Skills and CP left, and a Vitals pill
opening the whole rail in the sheet's flyout (no pin; focus goes back to the
pill). On step 7 the line scrolls away, since the jump bar already counts CP
and pinning both took 40% of a phone. While a field has focus the line and
Back/Continue stop sticking. Each step's `short` in the data names it in the
strip and as its title, the sentence under it once. Stats read "—" until a
Stat Point is spent. Back/Continue clear the footer (its height is measured,
like the header's); a jump on step 7 reads the bar's own sticky `top`, so it
lands under whatever is pinned. The strip's "second look" callout, which
wrapped 140px tall and stretched every step, keeps to one line. Home's
`[ 1 0 ]` glyph went. Campaign Power Level's stated default was left open: it
is Ken's call for the GM text, not the UI's.

**W57 — The lock asks nothing, and its warnings are hidden when it's pressed.** *Claude · → Decision 162, app 0.36.0: Ken ruled every point is spent, so points left that can still buy something block the lock; no modal*
Lock & Export went through with 4 Stat Points, 21 Skill Points and 5 CP
unspent: those are warnings, not errors, so nothing stops it, and the sheet
has no unlock, only Admin free-edit. At 375px the sticky `.wiznav` is 156px
tall and covers the issues list just as the Lock button comes into view.
"Locking finalizes creation…" sits below the fold. *The fix:* a review beat
before the commit that lists what's unspent and what the lock gives up, then
the commit, then W46's beat. The export still fires in the same click as the
commit (W46's *Harden*). Decision 141 has Lock add or update a roster entry
"without asking". That ruling was about replacing a character, not about an
unspent pool, so a confirmation sits beside it rather than reversing it, but
the decision that builds this should say so.

**W46 — The lock moment has no ceremony.** *Claude · → Decision 163, app 0.36.0: the TAG prints in (a bar wipe, then a stamp on the number), a toast in voice names the file, focus lands on the name*
Locking is the best emotional beat in the product and it becomes the sheet with
an immediate export. Ken picked a sub-second NYTE City beat, for instance the
TAG barcode drawing in. *To respect:* short, state-driven, off under
`prefers-reduced-motion`, and no glow on a resting surface (DESIGN.md). Build
it with W57, so the beat rewards a lock the player confirmed rather than
replacing the confirmation.
*Checked 2026-10-01:* after Lock & Export, `document.getAnimations()` is
empty, there's no toast, and focus falls to `<body>`; the beat should leave
focus somewhere sensible (the sheet's heading). The detector's zero-offset
cyan glow is `.card.selected`'s ring and its striped gradient is the Massive
hatching; DESIGN.md sanctions both, so they're closed. `.76rem` is off the
type ramp at `sheet.js:1811` (an inline style; it was `:1726`) and in about
nine rules in `shadows.css`, so it's a ramp question, not one line. (The
infinite pulse on `.admin-banner .dot` stops under reduced motion since W43,
and a test holds every animation to that.)
*Harden.* The lock handler (`wizard.js`, `[data-lock]`) saves, renders the
sheet and calls `exportChar()` in the same click. The beat must run alongside
that, never in front of it: a download started from a timer after the
animation can lose the click's permission to download, and the export is
what keeps the character safe. A TAGless character has no barcode, so the
beat needs a version for "Off grid". It plays on the lock and never again: not
on a reload, a theme switch or a re-render of a sheet that's already locked.

**W94 — Set every stat to 4 in one click.** *Ken, from Brogan · ⏭ · Fix (UI) · raised 2026-10-10 → app 0.41.0: Set all to 4 on the Stats step*
Every stat starts at a free 1, and below 4 it's a −1 per point (Decision 150,
`statRules.modifierRuleText`), so nearly everyone's first move on the Stats
step is eight trips to 4. A **Set all to 4** button raises every stat
under 4 to 4, spending Stat Points as usual: 3 a stat, 24 at most, out of a
pool of 41 or more. A stat already above 4 is left alone. It's a shortcut,
not a rule: the free base stays 1.
*To respect:* it goes through the same spend as the steppers, so the pool,
the caps and Undo behave exactly as eight clicks would. If the pool can't
cover it, it raises what it can, in stat order, and says so.

**W96 — A Supernatural doesn't see the Advantages it can't buy.** *Ken, from Brogan · ⏭ · Fix (UI) · raised 2026-10-10 → app 0.41.0: a Supernatural's CP step lists only what it can buy, plus what it holds*
On the Advantages step a Vampire or Werewolf scrolls past every non-Universal
Advantage, shown disabled (`wizard.js`, `gated`), to find the 15 it can take.
Hide them instead. The rule line already says only Universal Advantages are
open.
*To respect:* Decision 152. An Advantage the character **already holds** but
can't (an archetype changed after buying it, which `validate()` reports)
stays visible so it can be removed. The jump bar's filter and counts read the
same list.

**W64 — Go back Home from character creation.** *Ken · ⏭ · raised 2026-10-04 → app 0.41.0: Home in the wizard's header, one homeState()/goHome()*
In the wizard there's no way back to the Home screen. The sheet has **Home**
in its ⋮ menu, but the wizard header is empty (`renderTopChrome` clears the
actions on the wizard screen), so a player who wants their roster, or
to start over, refreshes the page. Ken's choice: **a Home control in the
wizard header**, matching the sheet's.
*To respect:* nothing is lost by leaving. A new character is saved the moment
the player changes something (`btn-new` in `renderHome`) and appears under
Your characters, so Home needs no "are you sure?" for a touched character.
An untouched one was never saved and just disappears, which is fine. The
control is 44px on a touchscreen (`phone-check` fails below that) and must not
push the header to a second row. It reuses the `data-home` handler in
`bindMain`, which the sheet's menu also reaches.
Worth a look while there: the Home reset sets only `{screen, ch, step,
maxReached}` in `bindMain` but also `section` and `admin` in the sheet's
version in `renderTopChrome`; one helper would stop the two drifting.

**W59 — Steppers don't say what they change.** *Claude · 🔎 · critique P2, 2026-10-01 → app 0.41.0: steppers named for what they change, the new value announced*
Every stepper is `aria-label="decrease"` / `"increase"` (`wizard.js`,
the stepper helper): the Skills step has 36 buttons that all read "increase,
button", and the value beside them isn't a live region, so a screen reader
never hears the new number. *The fix:* name the target ("Raise BOD",
"Lower Firearms") from the same data the row shows, and announce the value
after a press, politely, once.

**W65 — LUCK bought with CP counts against the Max Character Point Boost.** *Ken · → Decision 218, app 0.43.1: LUCK bought with CP is held to the cap, an unlocked character over it can't lock, a locked file is untouched*
Today a player can buy any amount of LUCK with CP at creation: Decision 5
makes it "exempt from Max Boost", and the wizard's Luck row says so
(`wizard.js`, "exempt from Max Boost"; `luckSpent` in the engine has no cap
and `canBoost` never sees it). The CRB table says Max Character Point Boost
caps how many times CP may raise any one stat, skill, power or Luck at
creation, so a Street Level character can put at most 2 points into Luck this
way (2 / 3 / 4 / 5 by level, the same numbers as `powerLevels[].maxBoost`).
**Ken's rulings, confirmed by Deighton (2026-10-04):** only CP spent on Luck counts, so the 4 free
starting LUCK are outside the cap; and Luck is capped like everything else,
because consistency is the right place to start. That reverses Decision 5's
exemption and Decision 157's "bought up to 5 becomes 7" example.
*To build:* a numbered decision superseding Decision 5 in part (marks in
SCHEMA and INDEX); the Luck buy-up held to `pl.maxBoost` in the stepper and
`validate`; the "exempt" copy in the wizard and in `creationFlow` step 7's note
removed; `gamedataVersion` per Decision 68, since what a character can choose
moves. A character file already over the cap must load untouched, with
`validate` warning and nothing in the file changing (constraints 7, 8, 10).
Deighton confirmed both rulings (Ken asked, 2026-10-04); playtests and player
feedback may revisit them, so the decision's **Revisit if** should say so. No
open flag. Do it with W66, which touches the same row's text.

**W66 — Rename "Max Boost" to "Max Character Point Boost" in the app.** *Ken · → Decision 218, app 0.43.1: "Max Character Point Boost" in full, "Max CP Boost" on the level chip, "CP Boosts" on the jump bar*
The CRB's table column still reads "Max Freebie Boost", which is the old name
(Decision 2 renamed Freebie Points to Character Points but left this one as
"Max Boost"). Ken's name is **Character Point Boost**; the column becomes Max
Character Point Boost. Player-facing strings that say "Max Boost" or "Boosts"
for the CP purchase: `wizard.js` (the level summary chip, the Boosts section
heading, the Luck row), `sheet.js` (the power-level change note), and engine
messages (`canBoost`'s "Max Boost reached"). *To respect:* **ids and data keys
stay** (`maxBoost`, `boosts`, constraint 6), since a saved file may name them.
Only display text moves, and `docs/VOICE-APP.md` decides the wording. Do it with
W65, since both touch the Luck row's text. It is a player-visible change, so it
needs a CHANGELOG line and a patch bump.
*Built as sheet-wishlist P7 (2026-10-14).*

**W95 — Expert mode: creation that fits on one screen.** *Ken, from Brogan · → Decision 232, app 0.48.0 (P13, PR #209): folds on Archetype, Skills and CP; compact steppers dropped (PQ3)*
A returning player scrolls past every Skill, Advantage and Disadvantage's full
text to find the one they want. An **Expert mode** toggle collapses each to
its name, cost and controls, with the text a tap away, so more fits at
once. Brogan also asked that the Character Points step's stat and skill
boosts be **compact**: a **− / +** pair without the count between them,
taking less room.
*To respect:* a toggle is view state, remembered in the browser like the
Character tab's Expand all (Decision 158), never saved in the character.
W59 (built, 0.41.0) is the floor for the compact steppers: a stepper still says what it
changes, and its new value is still announced, even if the number moves out
from between the buttons. *Questions:* where the boost count goes when it
leaves the stepper (the rank's total already shows it?); does Expert mode
reach the Character tab too, or creation only.

*Built as sheet-wishlist P13.*

**W143 — Buy a power you don't hold yet with 5 CP at creation.** *Ken · → Decisions 264 and 265, app 0.61.0: 5 CP learns a power of your own pool at rank 1, each CP rank on a power is a Boost, a Discipline takes Boosts, and Max Power Rank is retired*\
**Plan:** [its work order](../plans/archive/w143-powers-bought-with-cp.md), built 2026-11-04.\

During character creation, a character may spend **5 CP** to take a power they don't hold yet, at rank 1, from the powers their archetype offers (or a custom write-in). A power is rank 0 until learned, so the first rank costs the same 5 CP as every later one (Decision 157's `cpPerPowerRank`).
**Boosts stay as they are (Ken's second point, a check, not new work):** a Character Point still raises a stat, a skill or LUCK 1 for 1 (`boostRules.cpCostPerPoint`, Decisions 97 and 218), so a stat at 9 goes to 10 for 1 CP, not the 2 Stat Points. The ceilings are the campaign's Max Boost (`maxBoost`, Decision 3), the human cap of 10 for a human, and Max Skill Rank. The work order's job is to confirm the engine does this today and pin it in a test, not to rebuild it.
*Clarifications for the work order (Claude, 2026-11-04):*
- **What exists already.** An Arcanist's Disciplines go rank 0 to 1 for 5 CP (Decision 157). A custom power costs 5 CP at creation (Decision 216). CP raises a *held* Vampire or Werewolf power, capped at Max Starting Rank (Decision 240). So the gap is the **unheld, archetype-listed power** (a Vampire's or Werewolf's power the character wasn't placed in), and whether Arcanist Disciplines and Professional powers get the same path. Professionals get no book powers at this point (their `powers` list is empty by design), so for them the custom path below is the whole feature.
- **Custom powers stay open to every archetype, Professional included (Ken, 2026-11-04).** A GM may add a tweak or a power of their own, so the wish must never limit a table to the book's lists. Decision 216 already has a custom power for any archetype at 5 CP at creation; the order keeps that path and checks it for a Professional, and any new picker offers "write your own" beside the archetype's list.
- **"Unheld" means not learned: rank 0.** The wish uses all three for the same state; the order picks one word for the player copy.
- **Which archetypes, and which powers.** Name the pool per archetype. Each archetype's "available" list must come from its data, never from code (Decision 135). Custom's write-in already has its path (Decision 216).
- **The cap: Max Starting Rank (Ken, 2026-11-04).** CP-bought ranks stop at Max Starting Rank. The sheet and the book use **Max Starting Rank** and **Max Power Rank** in different places, sometimes for the same thing (Decisions 157 and 215 say Max Power Rank 2/3/4/5; `0413` and `0414` say Max Starting Rank). Ken wants one term used consistently. **Terminology is a Tier 1 call**, so the order proposes the term and a list of every place each is used before changing any, and the book changes first (`plans/crb-catch-up.md`).
  **One term, numbers per archetype (Ken, 2026-11-04):** Max Starting Rank and Max Power Rank mean the same thing said two ways, and the number may differ by archetype. The sheet already holds two sets: `0413` and `0414` print **Vampire 1/2/2/3 and Werewolf 1/1/2/2** (Decision 240 enforces these for Base Powers and for CP on those powers), and Decisions 157 and 215 use a flat **2/3/4/5** by campaign power level for Disciplines and custom powers. **Question for Deighton:** does a custom power, which has no printed row, keep the flat 2/3/4/5 as its default, or get its own row? (The Arcanist is answered below.) Naming is Tier 1, so the order lists every use of each term first (`plans/crb-catch-up.md` has the same finding).
- **The Arcanist's Disciplines (Scott, via Ken, 2026-11-04).** (1) Evocation starts at the rank the campaign power level gives (1/2/3/4, `evocationStartingRank`). (2) Disciplines have **no creation max rank, only Max Boost**: Evocation can be Boosted up to Max Boost times on top of its start (Street Level: 1 to 3), and Enchantment and Alchemy count their own Boosts from 0. (3) **Prerequisites:** Evocation rank 3 before Enchantment rank 1, and Enchantment rank 3 before Alchemy rank 1.
  *What this changes:* the data caps Disciplines today by `maxRankBy: powerLevel.maxPowerRank`, which the Scott rule drops. The book (`0411`, Core Mechanic) says Evocation is "the only one available at character creation"; under Scott's rule Enchantment and Alchemy open at creation once the rank before them reaches 3, so **that sentence is wrong and the CRB needs updating** (Ken confirms with Deighton and Scott).
  *Consequence to show Scott:* Max Boost is 2/3/4/5 by level. Street Level can Boost Enchantment to 2 at most, so Alchemy (needs Enchantment 3) is out of reach at creation. Heroic and up can reach it.
  *Open for the order:* is the prerequisite checked when the rank is bought only, or does it hold (what happens to Enchantment if Evocation is later lowered in the wizard)? Does it apply after lock, with IP? The picker should show the unmet prerequisite and say why. The prerequisite is data, never code (Decision 135).
- **A CP-bought rank counts toward Max Boost (Ken, 2026-11-04).** It's a Boost of that power, exactly as LUCK is: LUCK starts at 4, Street Level's Max Boost is 2, so CP takes it to 6 and no further. A power is boosted at most Max Boost times, up to the creation rank ceiling, and the lower of the two wins (ceiling 5, Max Boost 3 leaves rank 3, if the CP is there). Rank 0 to 1 is the first Boost. This extends Decisions 3 and 218 from stats, skills and LUCK to powers, and so changes what Decision 157 says a power rank is (priced by `cpPerPowerRank`, capped by Max Power Rank only).
- **Only CP spent counts as a Boost (Ken, 2026-11-04).** A Base Power placement, an Innate grant and a GM grant put ranks on a power without a Boost, as LUCK's starting 4 doesn't count. A Werewolf placed at rank 1 can still Boost up to Max Boost on top, under the ceiling.
- **Locked characters are grandfathered (Ken, 2026-11-04).** The new ceiling applies to new purchases only. A saved character above it stays as it is, and nothing trims or polices it (Decision 157's rule that paid points are never discarded; the app is in alpha).
- **Every rank is a flat 5 CP,** the first included (Ken, 2026-11-04).
- **All powers start at rank 0 (Ken's idea, 2026-11-04, to weigh).** Where an archetype has you pick starter powers, the unpicked ones sit at rank 0 and cost 5 CP. Ken suggests going further: every power starts at rank 0 and carries its own max rank, and a starter power with no ranks today has one rank, 0 to 1. That would drop the "a starter power has no rank" special case (Decision 215) and let every power read the same way. *The work order decides whether that is in or out.* It's wider than this wish: it changes the data shape of every power with no rank, and the saved files that hold them (schema bump, `migrate()`), so it's a Tier 2 proposal, shared before it's built.
- **Prerequisites and Disciplines.** Does a power ever have a prerequisite (a Discipline, a Chi level, a Required Stat)? The picker shows the unmet ones disabled and says why.
- **Lock and the CP pool.** The new spend comes out of the same CP pool as Advantages, boosts and spells. Decision 162 (lock waits until every point that can buy something is spent) must still read true. A refund when the pick is undone has to return exactly 5.
- **Saved files.** A bought rank is a stored input (constraint 7), with a place to hold it per archetype. Check whether `powerCp`, `disciplines` or `boughtWithCp` already carry it before adding a key (schema bump, `migrate()`).
- **IP after lock.** Decision 216's IP price for an unheld power (40 IP for a Vampire or Werewolf) is untouched. This is the creation-time price only.
**The CRB may need updating (flagged 2026-11-04; Ken confirms with Deighton and Scott).** Three things here could make the book wrong as written: CP buying a power the character doesn't hold (`0413`, `0414` say CP raises held powers only), one term for Max Starting Rank and Max Power Rank, and a CP-bought power rank counting toward Max Boost. Nothing builds until they answer. If the book changes, it goes into `plans/crb-catch-up.md` first and the sheet follows.
*Rules question for Deighton:* does this reopen the Base Power rule (Decision 240: a Base Power takes a power once, at rank 1, and the book, `0413` and `0414`, say CP raises held powers only)? If the book still reads "CP raises", the CRB text changes first (`plans/crb-catch-up.md`), and the sheet follows.

**W144 — Every power starts at rank 0 and carries its own maximum.** *Claude, from W143 (Ken's idea, 2026-11-04) · → closed 2026-11-04, not built: it is already the design, and the two powers left over must stay as they are*\
**Plan:** none yet

W143's idea, weighed and set aside. Every power would start at rank 0 and carry its own max rank, so a power with no ranks (a Draugur's Deathless Resilience, the Werewolf's starter power) is no special case and the calculations get simpler later (Ken). It changes the data shape of every unranked power and of the Werewolf's starter power (a specialization's feature, not a pool power), so saved files need a `migrate()` step and a schema bump, and W143 doesn't need it: an unheld power already reads as rank 0 in `powerRanks` (Learn a new power) and W143 adds no special case. Worth doing when something else makes the shape move.

*Closed by Ken, 2026-11-04, on Claude's review (the Powers-that-run plan's conductor):*
- **Already true.** A saved file stores what raised a power: a Base Power placed in it (0 or 1), the CP spent and the IP spent (`archetypeChoices.basePowers`, `powerCp`, `progression.powerIpe`). The rank is their sum, worked out on every read (`archetypePowers`). So a power you don't hold already reads rank 0, which is how W143's Learn rows work. Every ranked Vampire and Werewolf power (45 of 45) already carries the book's `maxRank`.
- **What's left is two powers:** Preternatural Speed and Deathless Resilience, the only `ranked: false` ones. Giving them `maxRank: 1` would break them. `maxRank` caps creation only, and IP raises a power to 10 in play (Decision 196, VQ14), so after lock a player could buy rank 2 of a power that has no ranks. Keeping them right needs a second marker meaning "never ranks", which is `ranked: false` under another name.
- **The Werewolf's starter power** is a specialization's feature, not a pool power. Nothing here moves it.
- **Revisit if** the book gives either power ranks, or prints a maximum that holds in play rather than only at creation. Either would make a per-power maximum that binds in play worth adding to the data, and then `ranked: false` could fold into it.

**W121 — Type a number into a stepper.** *Claude, from P13 · 💡 → pools-and-numbers J3, Decision 314, app 0.76.0 (unreleased)*\
**Plan:** [pools-and-numbers J3](../plans/archive/pools-and-numbers/J3-typed-steppers.md), approved 2026-11-23

*The finding-things plan (closed; E1b, EQ10) set this aside: its order was the first-timer's, and this is the veteran's.*

Every rank in the wizard is one click: spending the Skill pool alone is about 30, before stats, boosts and Advantages. An experienced player knows the
targets. The stepper's value could take a typed number and the arrow keys, held to the same caps and pools as + and −.
*To respect:* W59 (each control says what it changes, and the new value is announced; a native spinbutton announces itself, so check the two don't double
up). It touches all 16 `stepper()` calls, so it's its own order.

**W152 — An overspent pool reads with a true minus.** *Ken, from E5's review, 2026-11-13 · 🔧 → pools-and-numbers J3, Decision 314, app 0.76.0 (unreleased)*\
**Plan:** [pools-and-numbers J3](../plans/archive/pools-and-numbers/J3-typed-steppers.md), approved 2026-11-23

In the wizard, a pool spent past its total shows a hyphen-minus ("-3 / 40", `wizard.js` lines 72–74) and the Character Points pill
does the same (line 55). E5 made the sheet's numbers read with a true minus (`numText`/`signed`); the wizard's are the same
mistake, left because E5 is the sheet. *To respect:* `voice.test.mjs`'s minus check reads the sheet only, so it needs a wizard
pass over an overspent draft to hold the fix.

### Modals & pickers

These build on the modal primitive (`openModal`, Decision 111), whose first
user is the spell picker. They belong in that primitive or the picker's
shared renderer, so the sheet and the wizard both get them.

**W156 — Help on the character sheet: what each tab is for, every word it uses, and a switch for the guide lines.** → *help-on-the-sheet K1–K5, app 0.70.0–0.76.1, Decisions 289, 291, 298, 306–307 (2026-11-24)* *Ken, 2026-11-14 · 💡 · Rule or shape*\
**Plan:** [help-on-the-sheet K1–K5](../plans/archive/help-on-the-sheet.md), closed 2026-11-25

Ken wants this as a plan of its own, after the finding-things plan (`plans/archive/finding-things-on-the-sheet.md`, closed). GM mode has Help on every page (Decision 278, S31): a **?** in the header and the **?** key open a panel for the page that's open, read from `gmGuide` in the data. It says what the page is for, when it's used, and the words on it. A **Guide lines** switch turns each section's one-line guide off once a GM knows the ground. The player's sheet has no such thing.

**What the player feels today.** The sheet now names a lot of the game:
- E8 made the rules' own words tappable inside the sheet's lines (`gameTerms`).
- Decision 139 put a tip on every rule the sheet names.
- E5 rewrote the tab intros in the city's voice.

But a new player opening Trackers or Progression still has nowhere to ask what the tab is *for*, why its numbers are there, or what a word means before they meet it in a line. The intros are always on, so a player who knows the sheet can't put them away.

**The idea.** Do for the sheet what S31 did for the table:
- a **?** that opens Help for the tab that's open: what it's for, when you use it (making the character, at the table, between sessions), and the words on it, each with its tip;
- an *Every word* page that lists the game's terms once, from the same data the tips read;
- a **Guide lines** switch that hides the tab intros and section notes, remembered by this browser like GM mode's `shadows.ui.gmGuide`.

*To respect:*
- **The copy lives in the data** (Decision 71, `appCopy`, beside `gmGuide`), in NYTE voice per `VOICE-APP.md`. Help is tool voice where the player is stuck.
- **The words come from what the tips already read** (`gameTerms`, Decision 139's tips, the Stat and Condition entries), defined once. A glossary must not become a second copy that drifts (Decision 135).
- **The switch is view state, not character state.** It goes in browser storage like `gmGuide`, never in the `.shadows.json` (constraint 7).
- **GM mode's seat sheet draws the player's tabs** (Decision 256). Decide whether a seat shows the player's Help or the table's.
- **The phone** (E6): S31's review found Help's foot about 530px below the fold on a phone. Since K4 (Decision 306) Help's tabs are at its top and stay there.
- **Rules questions go to Deighton.** If a definition has to say something the CRB doesn't, it's a flag, not copy.

**W23 — Clicking anywhere on a row picks it.** *Ken · → Decision 112, app 0.20.0*
In the spell picker, only the small button at the end of a row acts. The
whole row should: Add, Choose, Remove or Link yours, whichever the row's
button says. Keep the button, since it's what the keyboard and a screen
reader use, and don't let a click inside a text field or a link trigger it.
On the sheet each add is a `commit()` with its undo toast, so a stray click
is one Undo away.

**W24 — A disabled row should look disabled.** *Ken · → Decision 112, app 0.20.0: dimmed, with the reason in the row*
Today only the button greys out ("Needs Evocation 3", "Known"), and the
reason is in a `title` tooltip that touch screens never show. Dim the whole
row, drop the pointer cursor, and put the reason in the row as text.
Contrast still has to pass in both themes (W7's guard).

**W25 — The picker's search stays in view.** *Ken · → Decision 112, app 0.20.0*
Scrolling the spell list scrolls the search box, filters and the "Chosen 2
of 7" status line out of sight. Make that block sticky at the top of the
modal body. It's the picker's shared renderer, so this is for the sheet as
well as for starting spells.

**W26 — A way to finish, not just close.** *Ken · → Decision 112, app 0.20.0: Done in a footer that says picks are kept*
The modal only has × and Esc, which read as "cancel", yet every pick has
already been saved. Two shapes, and they differ:
(a) a **Done** button in the modal's footer that just closes, making it
clear the picks are already kept (small, matches how it works now); or
(b) staged picks with **Accept** and **Cancel**, where Cancel throws the
session's picks away. (b) changes how the picker commits and how undo
groups (one audit entry per session instead of one per spell). Claude's
take: (a), unless there's a case for backing out of a whole picking session
that per-pick Undo doesn't already cover. **Ken chose (a), a Done button,** on 2026-09-23.

**W133 — The game's words inside a sentence are a tap away too.** *Ken, from P21's voice pass · → Decision 287, app 0.69.0, PR #338*\

Reading Night Eyes' attack line ("In Dark, your attacks take −1 instead of −3; in Blind, −3 instead of −5"), Ken had to ask what Dim and Dark were. Decision 139 already puts a rule a hover or tap away (`data-tip`, `TIPS` in `shared.js`), but only for a tag, a stat score and a few fixed panels. A term inside a **sentence the app writes** is plain text: a light level, *Kicker Die*, *Take X*, *Defensive Action*, a Condition named in a mark, *Pain Level*. The player has to know it already, or go and find it.
The shape: a list of game terms in the data, each with the rule it opens (a sentence, or a table such as `visibility`, drawn with its numbers). The renderer wraps each known term it finds in a Skill-row mark, an attack or check note, a rest line or a `playerNote` as a tip trigger. Hover or focus shows the tip, and a tap pins it, as Decision 139's do.
*To respect:* the engine still returns text and never markup (constraint 5), so the UI finds the terms; or the engine returns `{ text, terms }` and the UI wraps them (decide in the order). Decision 139's primitive, not a second one: hover, focus, tap to pin, and it works inside a modal. Terms come from data and are never typed in code (Decision 135), and a term's tip reads the same table the number came from, so it can't drift. Print gets no tips. On a phone a 44px tap target can't fit a word inside a sentence, so check `phone-check`'s floor and how a tapped word reads before choosing (an underline, or a ⓘ after the line). Not every capitalised word is a term: the list is explicit, and a term inside a book quote or a `whenText` stays a match on the list, never a guess.

**W62 — Slotting a file in reads it on screen, like a script loading in NYTE City.** → *motion I4, Decision 319, app 0.80.0 (2026-11-26)* *Ken · 💡 · raised 2026-10-02 with GQ10's packs*\
**Plan:** [motion I4](../plans/archive/motion/I4-a-file-reads-in.md), closed 2026-11-26 · **Goes with:** W63

*Set aside by the player sheet's plan when it closed (2026-10-24, `plans/archive/sheet-wishlist.md` §4): an idea, not shaped.*

Today a character file imports with a toast that names it, and a Codex pack
(GQ10) would do the same. Ken's idea: a terminal opens, reads through what's
in the file, and closes on what landed, so loading a character or slotting in
the Codex feels like jacking a script into a deck rather than opening a file.
*What the shape has to respect,* as Claude sees it:
- **It reads what's really there.** The lines are the file's own contents as
  the gate checks them (the character's name, archetype and TAG; the pack's
  entries and traits by name), and the last line is the real outcome: counts,
  what was repaired. Not a canned script on a timer.
- **Short and skippable.** About a second, any key or tap finishes it, and it
  never sits between a GM and a fight. Repeating the same load in one sitting
  goes straight to the summary.
- **Reduced motion gets the summary only** (the app already honours
  `prefers-reduced-motion`), and a screen reader hears the outcome once, not
  every line.
- **A refused file drops the fiction.** That's the player being stuck, so it
  speaks in tool voice (`VOICE-APP.md`) and says what to do.
- **The copy is data** (`appCopy`, Decision 76) and gets a voice pass; the
  mono font is already embedded, so nothing touches the network (137).
- One primitive in `shared.js`, used by every import: a character, a table,
  a pack, and a dispatch once that exists.

### Docs

**W18 — `CHANGELOG.md` stopped at 0.7.0.** *Claude · → caught up through v0.15.0 in `CHANGELOG.md`; `docs.test.mjs` now fails without a section for the current version*
Found 2026-09-22 and noted only in that day's log entry, so it had nowhere to
be picked up from until now. The file is still headed "[Unreleased] — app
0.7.0", and its last tag section is `v0.4.0-phase-3.3`. Everything from 0.8.0
to 0.15.0 is missing, and CI attaches the build to each `v*` release, so a
download can't be traced back through it. The history already exists in
`log/shipped.md` and the ledger. The fix is one catch-up pass, one section per
tag, written for what a player would notice. It should also decide whether the
file keeps up per release or points at `log/shipped.md`, so it can't go stale
the same way again.

### Progression

**W72 — Learn an archetype power in play.** *Claude · → Decision 216, app 0.42.0: Buy or Raise a Power lists a Bloodline's or Origin's unheld powers under Learn a new power, at 40 IP*
A Vampire holds only the powers its Base Powers placed a rank in (Decision 200),
so **Raise a Power** lists only those: an Innate or Bloodline power it never
took can't be learned with IP. `0450` prices a new power at 40 IP; Raise a
Power could list the archetype's unheld powers under **Learn**, as it does an
untrained Discipline. Stored as `powerIpe` alone, a power learned in play
would need its rank read as `powerIpe` with no Base Power under it. P4b's
Splice and Cursed Evolution (another Bloodline's powers, VQ4) want the same
door, so build it there or before.

**W106 — A custom power the GM grants.** *Ken · → Decision 216, app 0.42.0, schema 0.21: Custom power, 40 IP in play, free on Admin; 5 CP at creation, free as a GM grant*
A GM sometimes gives a character something no book lists. **Raise a Power**
(renamed **Buy or Raise a Power**) gets a **Custom power**: a name and a
written description, nothing the app rolls. Written powers (`powers`,
Decision 153) are the write-in archetype's only today, behind `hasPowers`;
this opens them to every archetype. **Ken, 2026-10-11:** 40 IP in play,
free on Admin; and at creation, for a GM building a character at the table,
5 CP or free as a GM grant (P5's PQ3, PQ4, PQ6).
*To respect:* Decision 194 rejected the GM's price for the write-in's **Add
power**, which stays at `0450`'s 40. A custom power is a different door.

**W71 — Raise a power with IP, and give every power ranks.** *Ken · → Decision 194, app 0.38.0: Raise a Power on Progression, every power ranked*
Progression offers **Raise a Stat** and **Raise a Skill**, but not a power,
though `0450_Advancement` prices it: **Power or Discipline, current rank × 20**
(Evocation 3 → 4 costs 60) and **a new Power, 40** for rank 1 in a power the
archetype can learn. Today an Arcanist's Disciplines have ranks but only CP
buys them, at creation; a Custom archetype's powers are text with no rank,
improved by a rewrite at an IP price the GM names (Decision 154); and no
archetype's powers are data at all (every `archetypes[].powers` is empty).
`0413_Vampire` and `0414_Werewolf` now print every power with a rank and a
**Per Rank** column (Werewolf to 3, Vampire to 5), so the book gives the shape.
Ken's ask: every power has a rank, Custom ones included, so a player can raise
any power through a campaign.
*To respect:* IDs are immutable (constraint 6) and a Custom power's IP spend
already lives in the journal by row id (Decision 154). The cap is IPE's 10 for
mortals (`ip.rankCap`); Werewolf and Vampire powers stop at their own printed
maximums. Whether a raise needs anything beyond IP (fiction, a teacher) is the
GM's, as with stats and skills.

**W93 — A roll box with a modifier takes the dice, and says it adds the rest.** *Ken, from Brogan · → Decision 213, app 0.39.2: Improved asks for the dice, `ipRoll` adds the 15*
Taking the **Improved** Minor Milestone asks you to "Roll 2d10+15 … and enter
the result" (3d10+30 once W103 lands Deighton's rebalanced values). Brogan rolled two 7s, typed 14 and expected 29, and got 14. The
box wants the total, but nothing beside it says so. Brogan's fix: the box takes
**the dice alone**, with **+ 15** (+ 30 after W103) printed after it, and the
app adds the modifier. The wizard's rolls already work that way: the rolled Stat Point
pool shows `40+1d10` beside a box for the die and adds the 40 itself, and
the result shows next to it. Improved is the one that doesn't, so it
should match them. Check the sheet's other roll boxes (the repair kit's
die) while there.
*To respect:* the `+15` is a number in the data the engine adds (Decision 134:
numbers the engine reads, not formula text). Today it's in the benefit
prose and hardcoded in `sheet.js`. Exploding 10s still mean the player
adds up the dice they rolled, explosions included; the label says so.
Player-visible: a CHANGELOG line and a patch bump.

**W67 — The session log's default date is UTC, so it says tomorrow in the evening.** *Claude · → Fix, app 0.39.2: `Engine.localDay` is the one local-day helper*
`sheet.js` defaults a new session's date with `toISOString().slice(0,10)`,
which is the UTC day: after 7 pm in New York (or whenever the local day is
behind UTC's) a player's new session is dated tomorrow. `gm.js`'s `localDay()`
builds the day from `getFullYear`, `getMonth` and `getDate` and is the pattern.
*To respect:* a session already saved keeps its date; only the default moves.
Player-visible, so a CHANGELOG line and a patch bump, and a test that builds the
date in local time (as S8b's `localDay` test does) and runs under a UTC+ zone.

**W88 — Vampire and Werewolf powers at creation: Innate granted, Bloodline and Origin chosen, CP to raise them.** *Ken, from Brogan · → Decision 215, app 0.40.0: Innate granted, Base Powers on the Bloodline's or Origin's, CP raises any held power*
Brogan expected a Vampire's Innate powers to come free, and expected CP to
raise Vampire and Werewolf powers the way it raises an Arcanist's
Disciplines. Neither works today. **Ken's ruling (2026-10-10), for both
archetypes:**
- **Every Innate power is granted at rank 1.** A power with no ranks
  (Preternatural Speed) is simply held.
- **A Werewolf's Origin starter power is granted at rank 1 too.**
- **Base Powers are spent on the Bloodline's or the Origin's other powers**,
  one rank each, none above Max Starting Rank. Two in one power makes it
  rank 2.
- **CP raises any held power** at 5 CP a rank (Decision 157's price, which
  only Disciplines were ever wired to), capped by Max Power Rank. CP doesn't
  add a Bloodline or Origin power the Base Powers didn't choose; that's IP
  in play (W72).

What the app does today is each flag's stub. The Vampire spends Base Powers
on Innate and Bloodline powers alike, and holds only what they placed
(Decision 200). The Werewolf carries every Innate and Origin power at rank
1 and spends nothing (Decision 196). So this supersedes both **in part**.
*To respect:* a numbered decision citing both, closing F38 and F39 (three
edits each). Decision 135: the granted set and the chooseable set are read
from the archetype's data, with no archetype id in code. CP spent on powers
counts in `cp()` beside `disciplineSpent`. *A save-file question for the
proposal:* `powersBought` changes meaning, so a schema bump and a
`migrate()` step. A saved Vampire whose Base Powers went into an Innate power
gets those placements back to spend again. A saved Werewolf holds Origin
powers it never chose: keep them, or ask? Max Starting Rank and Max Power
Rank both bind a rank at creation, so the proposal should name which wins
when they differ. The book says otherwise in both chapters: `0413`'s
"can learn" and `0414`'s "carries the whole kit". Those fixes are in
`plans/crb-catch-up.md`.

**W105 — Deighton's Vampire rulings.** *Ken, from Deighton · → Decision 215, app 0.40.0: an Upyr holds both Built to Last powers; a day without rest on the Thirst*
Ruled 2026-10-10 (`reference/rulings-2026-10-10.md` Q20–Q21):
- **F41:** an Upyr **holds both** Built to Last powers (Iron Hide and Icebound
  Resilience); they just don't stack. Ken's creation-pick reading (VQ25) is
  withdrawn: the pick and its bar on Base Powers and IP go, and a saved Upyr
  keeps the one it chose (`migrate()` needs no step if `optionPicks` is simply
  no longer read for it; check).
- **Day Rest:** a day without rest costs **half RoU plus 2 SFR**, and it doesn't
  rise day to day. The Thirst panel (Decision 201) gains it beside "A day unfed".

*To respect:* a numbered decision superseding Decision 200 in part (Built to
Last) and adding to 201; `gamedataVersion` for the data. Land it beside W88,
which also rewrites how a Vampire's powers are held.

**W89 — Spend IP on an Advantage, or to buy off a Disadvantage.** *Ken, from Brogan · → Decision 227, app 0.47.0, game data 0.40: Progression's Buy an Advantage, Buy off a Disadvantage and Restore*
After lock, Advantages and Disadvantages are frozen. The only ways to change
them in play are the Talented and Redeemed Minor Milestones. `0450`
prices both: **an Advantage costs its creation point cost × 10 per rank, and a
Disadvantage comes off the same way, one rank at a time.** A few
Disadvantages (Pact among them) already say "spend IP to remove" and point
here.
*To respect:* constraint 7: the IP journal records the purchase. (The wish said the held Advantages would be read from creation plus the journal, never
rewritten; Talented and Redeemed already rewrite the rows, so the build wrote them the same way, Decision 227.)
Decision 152: a Supernatural still buys only Universal Advantages, and a
prerequisite still binds. Buying off a Disadvantage takes its rules off the
sheet but doesn't refund the CP it granted at creation. **Deighton ruled
(2026-10-10, `reference/rulings-2026-10-10.md` Q24): every rank costs the same flat price**, and a
Disadvantage's buy-off follows it.

*Built as sheet-wishlist P12a (2026-10-16), with `0450`'s SAN and Health Level restores and the Session Log by the hour (Decision 228).*

### GM mode

**W140 — Notes that organise themselves: tags, categories, and the session they came from.** *Ken · → S30, Decisions 323 and 324, app 0.81.0 (unreleased): a note has a category and tags, grouped and filtered by them and by session, at the table (323) and on the sheet (324). Order: [S30-notes](../plans/archive/gm-mode-next/S30-notes.md)*

A GM takes notes for many reasons: a name to remember, a rule to look up, a
hook for later, what a player promised. Today a table note is a dated line
with an optional session (Jot gives it the session dated today, Decision
208), listed on the Notes tab and on its session's page. The wish, after how
note-taking apps do it: tag a note, group notes under a category, and see
every note from session X beside session Y's, since the session is already a
soft tag.
*To respect:* store inputs (constraint 7), so a tag is typed text or an id,
and the groupings are computed; Find already reads notes and should read
their tags; the activity log and undo cover every change (212); a table
schema bump with a `migrateTable()` step if the note's shape moves (170).
Look first at how much of this the cast's and threads' links already give
before inventing a new kind of link.

**W55 — Sticky notes on the Notes tab.** *Ken · → S30 PR 2, Decision 324, app 0.81.0 (unreleased): the Notes tab lists the player's notes with a category, tags and a session, above the free notes. Order: [S30-notes](../plans/archive/gm-mode-next/S30-notes.md)*

Small notes a player pins as cards at the top of Notes (a contact's number,
a debt, tonight's lead), with the free-form page still below them. A note is
added, edited and removed like a gear row, and logged. Raised 2026-10-01 while
locking a power's words (Decision 154), whose Notes field stays free.
*To respect:* the free-form page stays as it is; cards are the player's, not
derived from anything.

**W139 — Keyboard shortcuts on a table: Find and Jot a key away.** *Ken · → Decisions 259 and 272, app 0.66.0: F and J, then 1–8, N, Ctrl/⌘+Z, A and ? on a table*
Find and Jot sit in the header on every table screen (Decision 208), but a
GM at a laptop mid-session still has to reach for the mouse. The wish: a key
opens Find with its field focused, and another opens Jot. Then whatever else
earns a key once those two prove the pattern (Next in a fight, a tab).
*To respect:* a key never fires while the GM is typing in a field; the
browser's own keys aren't taken (Ctrl/⌘+F is the browser's find); focus
returns where it was when the box closes (Decision 164); a phone or tablet
with no keyboard loses nothing; and the keys are discoverable (a hint on the
buttons, or a list on Reference), in tool voice.

**W74 — Search the Codex from inside an encounter.** *Ken · → Decision 211 (switched off)*
An encounter's **Add** section searches the cast, but for the Codex it says
"open an entry or a group on Threats". Mid-fight that's three taps out of the
encounter and back. The wish: a **Search the Codex** field beside *From the
cast*, listing entries and groups as the Threats tab does (`packFilter`,
`packGroups`), each with **Add**, putting a row in this encounter the way
the entry page's **Add to** does.
*To respect:* Decision 188 (a Codex row is the entry's copy in the encounter;
nothing goes into the cast until Keep, 193); the encounter page's keyboard places
(Decision 164).

**W75 — Add to an encounter from anywhere, always.** *Ken · → Decision 211 (switched off)*
Today **Add to <encounter>** shows on a member's page and a Codex entry's page
only while an encounter is **open on the Encounters tab** (`encTarget`). Leave
that tab's encounter and the button disappears, which reads as "it isn't
there". The wish:
- **Always shown** on a cast member's page, a Codex entry's page, and each
  card in the Threats list (entries and groups).
- **Which encounter** (Ken, 2026-10-08): the one open on the Encounters tab
  if there is one; else the **running** one; else the most recently made
  **planned** one. With none at all, the button reads **Add to a new
  encounter**, which makes one, planned, with this row in it.
*To respect:* this reopens **Decision 190** in part (*Add to <the encounter
open on the Encounters tab>*), so it needs a numbered decision. One encounter
runs at a time (188); a group adds all
its members as rows, as the entry page does now; the notice stays and the page
stays put.

**W76 — Add to cast from a card in the Threats list.** *Ken · → Decision 211 (switched off)*
An entry's page has **Add to cast**; the list doesn't, so adding five
Codex entries to the cast is five round trips. The wish: **Add to cast** on
each entry card in the Threats list, doing what the entry page's button does.
The entry page keeps its own.
*To respect:* Decisions 182 and 190 (a cast member made from an entry keeps
`from`, and its name if the pack goes); W75 puts **Add to <encounter>** on the same
card, so the two share one row of buttons and must fit at 390px.

**W85 — A table's secretary: one search over everything, and a line jotted from any tab.** *Ken, from Deighton · → Decision 208, table schema 0.10: Find in the header, and Jot as a note with its session (switched off)*
Deighton's one-tool-tomorrow answer was "a secretary, to keep track of the
details": he forgets the smaller ones, more as time passes; he keeps an
improvised NPC in memory or has a player write it down; and he writes a
session up "like a police report" when he does it right. The table already
stores most of it (journals, the cast and their interactions, threads,
notes, encounters), but each tab filters only its own records, so "who was
that fixer, three sessions ago?" has no single place to ask. In the
follow-up he said names go first, then the plot itself; that he'd jot
mid-session "if it's fast and easy", on whatever device is nearest; and
that he couldn't say what he'd search for, since every game's details are
its own. So the search can't be built around fixed fields. Two halves:
- **Search the whole table:** one field that finds a word in every session's
  journal, every cast member's record and interaction, every thread, note
  and encounter, each hit naming where it lives and opening it.
- **Jot from anywhere:** a line the GM can write without leaving the tab
  they're on, mid-fight included, kept with the session that's running (or
  the table, with none) and readable later on that session's page.
*To respect:* a table stores inputs only (constraint 7), so the search is
computed, never an index stored in the file; the jot is a new record, which
is a table-schema bump and a `migrateTable()` step (170); built for a
tablet (§1a: every control a tap); a found word is shown as text (a table
is untrusted input, 124). It overlaps S13a's Reference search and the
Notes tab: decide whether the jot is a note, a journal line or its own kind
before building.

**W83 — A table keeps an audit trail, with undo.** *Ken · → Decision 212, table schema 0.12: an activity log with undo, a toast on each press and Activity in the menu (switched off)*
A character records every change as a structural diff and undoes any of
them (Decisions 48–49, constraint 7). A table records nothing: Delete asks,
and a GM who writes the wrong close-out, deletes a session or settles the
wrong thread has only Redo, retyping, or an exported copy. Ken: should a
close-out have an audit log with undo, as a sheet does?
*The ledger already promised this and dropped it.* Decision 171 left a table
without undo, to revisit when "S8 designs the table's audit trail"; 176
moved that to S10 ("audit trail is S10's"); S10a–c built the encounter and no trail. So the
question is open in the ledger, not just here. When it's picked up, it covers
the whole table (cast, interactions, sessions, threads, encounters, close-outs),
not one record.
*To respect:* a table stores inputs only (constraint 7), which is what made a
character's generic diff possible; storage size (GQ9: a long table's trail
grows); and 176's *Revisit if*. It needs a numbered decision that marks 171
and 176.

**W101 — CRANK behind a feature flag until the team decides.** *Ken, from Deighton · → Decision 214 (app 0.39.3)*
Deighton doesn't know CRANK and wants the team to talk it through before
anything else changes (`reference/rulings-2026-10-10.md` Q30). Ken's call:
hide it, as GM mode is hidden, and keep the work. CRANK is released (Decision
169): Main's card, the Progression section with its ledger, its popover, the
admin −1/+1, and GM mode's off-screen job (206) all show it.
*To respect:* `FEATURES` (Decision 173) gains `crank:false`, and each of those
places reads it; `?crank=on` shows it again. A saved character's rep and ledger
stay in the file, untouched (constraints 7 and 8), and come back when the flag
is on. Hiding a released feature is player-visible: a CHANGELOG line and a
patch bump, and a decision, since it's a choice someone could have made
otherwise. GQ7, F37 and GQ28 wait on the same talk.

**W103 — Deighton's Milestone rulings.** *Ken, from Deighton · → Decision 217 (app 0.43.0) · closed F9*
Ruled 2026-10-10 (`reference/rulings-2026-10-10.md` Q24–Q28, Q32):
- **F9:** the General Major Milestones are **the Professional's only**. Every
  archetype will get its own (Ken); until then an Arcanist has none (F32), and
  a Werewolf keeps only its own. A saved character who took a General one keeps
  it, with `validate` warning (constraints 7, 8 and 10).
- **Minor Milestones repeat at any time**, which supersedes Decision 29's "not
  until all five have been taken once".
- **The rebalanced values:** Skilled is two Skills, one rank each (was 5 Skill
  Points); Improved is **3d10+30** IP (was 2d10+15); Redeemed takes a
  Disadvantage worth 5 points or less (was any). A Minor already taken keeps
  what it gave.
- Talented and the cap of 10 stand as the sheet has them.

*To respect:* a numbered decision superseding Decision 29 in part; data changes
and a `gamedataVersion` bump. W93's roll box should land with or after it, so
the new +30 is printed beside the dice.
*Built as sheet-wishlist P6 (2026-10-14):* the Minor choosers (Skilled, Honed,
Redeemed, Talented, Steadied) and a Major written in were Ken's additions on
2026-10-12.

**W102 — Deighton's rulings on the hit and on healing.** *Ken, from Deighton · → Decisions 219 (the hit, app 0.44.0) and 220 (healing, app 0.44.0, schema 0.23) · closed F18, F23, F24, F25, F36*
Ruled 2026-10-10 (`reference/rulings-2026-10-10.md` Q1–Q7), built together
because they all live in the hit resolver and recovery:
- **F23:** Electric and Burning are Energy, as stubbed. The **Resistance**
  upgrade's 50% is applied, **halving first, then PROT and RES**, instead of
  the hit panel telling the player to adjust by hand.
- **F25:** Natural Armor's stub stands, except that **AP on a spell pierces it**.

*Built as sheet-wishlist P8a (the hit and grenades, Decision 219) and P8b (healing, Decision 220), both 2026-10-15.*

- **F24:** ongoing damage on a Dying character at a Reset asks **the WILL
  check as usual, plus** a Death Mark per ticking source (today a mark stands
  in for the check).
- **F36:** **healing counts from 0 HP**; damage past zero shows how bad things
  are while Dying and is wiped by the first healing. A GM who plays it gritty
  keeps it: an option, off by default (Ken).
- **F18 and grenades:** no MD ratings to assign (one MD is 10 points of Massive
  damage), the extra Health Level when armor drops to 0 stays, and grenades
  and explosives deal **Massive** (the Thunderclap's and Junk Bomb's 2x+ Injured
  then follows the rule).

*To respect:* a numbered decision citing Decisions 99, 100, 104 and 151, and
closing five flags (three edits each). F36's option is a stored choice: on the
character (a schema bump) or a GM table setting? Decide in the work order;
prefer the character, since the sheet works without a table. Grenade damage
types are data (`gamedataVersion`). GM mode's hit (Decisions 191–192) reads
the same engine, so check it moves with it.

**W53 — "Magical being" as a classification.** *Ken, from Deighton · → Decision 221, app 0.45.0, game data 0.38: a fourth classification, `magical-being`, buying the Universal Advantages only*
Fae and beings like them: a third axis of power, distinct from Supernatural.
The plan's **Other** classification, with its own text, covers it until then.
**Deighton ruled (2026-10-10, `reference/rulings-2026-10-10.md` Q31): Universal Advantages only**,
like a Supernatural. So it's one row in `classifications`, and a custom
archetype can pick it.

*Built as sheet-wishlist P9a (2026-10-15). A character already written in as Other with "Fae" keeps it: a classification is fixed at lock.*

**W79 — An interaction reads as a sentence: who, what they did, with whom, what, when.** *Ken · → Decision 241 (switched off)*
Today a member's line is chosen kind first (*Told them*), then the crew,
the day and the text, and it reads in that order. Ken's order, crew first:
- *Scott told Bob "the lake is on fire" on 10/08/26*
- *D learned from Bob "snakes can fly" on 10/08/26*
- *PC helped Bob · PC wronged Bob · PC killed Bob · PC owes Bob · PC fought Bob*
- *They owe* (`owed`) needs its own wording, crew first if it can be (*PC is
  owed by Bob*?). **Open; a voice pass decides.**

The member's name goes where *them* is today; an unnamed member is *them*.
The add row follows the same order: crew, then the verb, then what, then the
day. *Who knows what* (Decision 179) and a session's page (S5a) read the same
sentence.
*To respect:* the kinds' ids never change (`shared`, `learned`, `helped`,
`wronged`, `killed`, `owes`, `owed`, `fought`; constraint 6). Only their
labels and the order move. S8b's SQ4 chose labels *from the crew's side*,
and this keeps that. Decision 177 says interactions are the one place for
the sentence. The day's format follows `dayText`.

**W82 — A fight's line links to its encounter.** *Ken · → Decision 241 (switched off)*
Ending an encounter writes a *fought* line for each cast member in it, with
every PC in the room as its crew (Decision 193). Ken: "awesome". But the
encounter's name is baked into the text: *Fought them in New for the Crew: 2 of
4 Health Levels left.* Rename the encounter and every line says the old name,
and nothing leads back to the fight.
The wish: the line **links** to the encounter, and its text keeps only the
figures. It reads crew first, as W79's sentence does for every kind (Ken,
2026-10-09):
> **Scott, D** fought **Bob** in **New for the Crew** on 10/08/26: 2 of 4 Health Levels left

The member and the encounter are taps: the member's page, and the ended
encounter, read-only (Decision 188).
*To respect:*
- **Decision 178's links:** `{ kind:"encounter", id }`, a deleted encounter's
  name kept in the link and shown struck through, never an error.
  `Engine.linkName` reads cast members only today, so it learns the encounter
  kind.
- **A table schema bump** with its `migrateTable()` step. Lines already written
  keep their text as is; the gate converts nothing (as Decision 203 did for
  sessions).
- **Decision 193's** wrap-up stays the one writer, and its default text loses
  the *Fought them in …* prefix.
- **Build it with W79**, since both change how a line reads, on a member's
  page, in *Who knows what* (179) and on a session's page (S5a).

*Built as GM mode S16 (2026-10-23): table schema 0.13, switched off. Ended encounters are read-only, so a fight's name changes only before it ends.*

**W135 — Main's Health card is over the phone budget.** → *fixed in `phone-check`, not the layout (2026-11-06)* *Ken, from P16's review · 🔎 · Fix · raised 2026-10-24*\
**Plan:** none yet

On a phone, the Main tab's Health card starts 35–37% of the way down the screen (311px at 390×844, 297px on the touch phone) against `phone-check`'s 30% budget (W45). It's the only red row in `npm run phone-check`, and it's red on `main` before P16: P16 doesn't touch Main. Find what grew above the card (the hero, the vitals row, the pin button) and bring it back under, or move the budget with a decision if the card's place is right.

*Fixed 2026-11-06 (Fix tier, no app change):* the layout never moved. P21 (`5c1a9d4`) seeded Quick Study, a General Major, on phone-check's Arcanist, and since Decision 217 a General Major on an Arcanist raises a load finding that sits atop every tab until dismissed. phone-check now dismisses it as a player would: Health starts at 28% on the phone and the touch phone.

**W158 — GM mode's Reference wraps its sentences on a phone.** → *E7, app 0.69.3: one base rule, every reference table fills its frame (2026-11-14)* *Ken, from E6's review (PR #344) · 🔧 · Fix · raised 2026-11-14*\
**Plan:** [finding-things-on-the-sheet](../plans/archive/finding-things-on-the-sheet.md), [E7's order](../plans/archive/finding-things-on-the-sheet/E7-polish.md) (EQ66)

Below 640px a Reference panel's table is `width:max-content` inside its `.ref-frame` (`shadows.css`, the rules E6 left for GM mode), so each sentence is one line. At 375 the *Checks* panel is 1387px wide: a GM reads a rule by scrolling sideways about four screens. E6 gave the player's Magic reference `width:100%` inside its frame (`.ref-body .ref-frame table.ref`), so prose wraps and only a genuinely wide column table scrolls. The same split would serve Reference: sentence tables fill the frame, column tables keep `max-content`. *To respect:* Decision 207 (Reference's panels are rows in the data), so the split is read from the table's shape or a data field, not a panel id in code (Decision 135); `phone-check` should gain the open-panel overflow floor E6 added for the sheet.

*Built as E7 (2026-11-14): `.ref-frame table.ref` is `width:100%` for the sheet's and GM's Reference alike, and E6's two overrides are gone. *Checks* is 391px in a 343px frame at 375 and scrolls inside it; every other panel fits.*

**W161 — Reputation and Burned, as CRANK rep.** → *S25, app 0.73.0, Decisions 295 and 296 (2026-11-18)* *Ken + Claude, from moving the mirror to 2026-11-15 · 💡 · Content · raised 2026-11-16*\
**Plan:** [gm-mode-next S25](../plans/archive/gm-mode-next.md), folded into its order, drafted 2026-11-18: [`S25-crank.md`](../plans/archive/gm-mode-next/S25-crank.md)

The book rewrote Reputation on 2026-11-01: it runs on CRANK rep, max rank 3, and its ranks start CRANK rep at 5 / 12 / 20 (`0432`). It added **Burned**
(`0431`: 1 point, max 3, −2 CRANK rep a rank, removed only by earning CRANK rep back to 0). Each says it "can't be taken with" the other. The sheet's
Reputation is still the fame version (cost 4, max rank 4, a neighborhood to whole territories) and it has no Burned. The CRANK rep resource exists already.
*To respect:* a cost and a max rank move, so `gamedataVersion` (Decision 68), and a saved rank-4 Reputation needs somewhere to land. The pair is the second
`excludes` (after Dwarf and Giant, Decision 235). Starting CRANK rep from a rank is a value the sheet computes, never stores (constraint 7). Burned's buy-off
against `0450` and Redeemed is an open book question (the CRB folder's HANDOFF flag 1): ask before building that half.

*Built as S25: Reputation is the book's (4 points, max 3, creation only, 5 / 12 / 20), Burned is new, and the start is written once at the lock as a ledger line, not computed (GQ49). A saved rank-4 Reputation reads as 3 and writes nothing. Burned's buy-off against `0450` and Redeemed is still the open book question; the sheet leaves the IP buy-off as it was.*

**W154 — GM mode's seat sheet reads as read-only in its intros.** → *K3, app 0.73.0, Decision 298 (2026-11-18)* *Ken, from E5's review, 2026-11-13 · 🔧 · Fix*\
**Plan:** [help-on-the-sheet K3](../plans/archive/help-on-the-sheet.md)

The seat sheet draws the player's tabs, so its Progression intro says "Log a session when it truly ends…" on a sheet nobody can
log on. A seat's intro could read as what the table sees, not what the player does. *To respect:* the seat sheet draws the same
tabs on purpose (Decision 256), so this is a different line for a read-only view, not a second sheet.

*Built as K3: a seat's copy draws no sheet guide line, whichever switch is on; Progression's rule line there is `sheetGuide.seat.introProgression` (the player logs sessions on their own sheet); the table's Help on a seat names the open tab and lists its words.*

**W141 — Fix `.form-toggle`'s dark-mode frame, app-wide.** → *S23, app 0.73.0 (2026-11-18): `--toggle-ring` and `--toggle-on`, 3:1 in the dark theme, pinned in `build.test.mjs`* *Ken · 🔎 · Fix · raised 2026-10-31*\
**Plan:** [gm-mode-next](../plans/archive/gm-mode-next.md) S23, folded into its order, drafted 2026-11-18: [`S23-leftovers.md`](../plans/archive/gm-mode-next/S23-leftovers.md)

The shared `.form-toggle` (`shadows.css`) frames its buttons with `--frame`. Measured in Chromium on the
Keys box (S19): in the dark theme the ring against the box is **1.61:1**, and the pressed On button against the
unpressed Off is **1.71:1**, both under the 3:1 that WCAG 1.4.11 asks of a control's boundary and state (light
theme: ring 10.20:1). The text is fine (5.09:1 unpressed, 8.65:1 pressed). Ken accepted it for S19 and asked for
the fix once, for every place the component is used (kind pickers, view toggles, stances, the Keys switch), not
one box at a time. *To respect:* the contrast guards in `build.test.mjs` parse the rule; phone-check's finger
sizes; every screen that uses `.form-toggle` in both themes.

**W145 — GM tabs with their own icons.** → *S23, app 0.73.0 (2026-11-18): `gmtab_*` Lucide icons, one per GM tab* *Ken · 🔎 · Fix · raised 2026-11-06*\
**Plan:** [gm-mode-next](../plans/archive/gm-mode-next.md) S23, folded into its order with Lucide icons for now (GQ60, Ken 2026-11-18): [`S23-leftovers.md`](../plans/archive/gm-mode-next/S23-leftovers.md)

U4 (UQ16) kept the borrowed icons until Scott's set arrives. The GM's section tabs borrow the player sheet's icons (`TABLE_SECTIONS[].ui` → `uiIcon()`, `gm.js`): Players has
Main's, Encounters has Trackers'. Scott is to draw six of the GM's own; when they come they go into `src/data/`
and the `ui` keys change, with no layout change since the slots are the same size. *To respect:* the icons are data
(no `gamedataVersion`, Decision 68), one stroke and weight with the sheet's set.

**W73 — A session can have a name.** → *S26, app 0.74.0, Decisions 303–305 (2026-11-19)* *Ken · ⏭ · Rule or shape · raised 2026-10-08 in S5a's review*\
**Plan:** [gm-mode-next](../plans/archive/gm-mode-next.md) S26, [order](../plans/archive/gm-mode-next/S26-session-record.md) built · **Goes with:** W84, W86

A table refers to its past by session: *"when did we learn that? Session 2,
The Ledger."* S5a (Decisions 203–204) gives a session a number the GM sets and
a day, and nothing else names it. The wish is an optional `title`, shown after
the number wherever a session is named: the list, *Closed in*, an
interaction's *Session 2*, and Next session's *Last session set up*.
*To respect:* table schema bump and a `migrateTable()` step (`""` for every
session already there); the number stays the identity and the sort (Ken,
S5a's review: "last session" is by number), and the title is text only.

**W84 — Print a cast member, an encounter, a session's journal.** → *S26, app 0.74.0, Decisions 303–305 (2026-11-19)* *Ken · 🔎 · Fix (UI) · raised 2026-10-09 in S13a's order (SQ4)*\
**Plan:** [gm-mode-next](../plans/archive/gm-mode-next.md) S26, [order](../plans/archive/gm-mode-next/S26-session-record.md) built (was the first plan's S13b) · **Goes with:** W73, W86

The plan's S13 lists printing beside the GM screen: a cast member's page
(the stat block, If Pushed, their line), an encounter (its rows, Conditions
and the round, for a GM who runs the fight on paper), and a session's
journal with its award log. S13a builds the Reference tab alone; this is **S13b**.
*To respect:* `print.css` is the sheet's, with its own front page (Decision
96), so a table page's print styles must not move the character's; no new
markup in `index.html` (constraint 3); and the award log prints in the
player's words, as the page reads it (205).

**W86 — A session copied out as Markdown.** → *S26, app 0.74.0, Decisions 303–305 (2026-11-19)* *Ken, from Deighton · 🔎 · Fix (UI) · raised 2026-10-09 in S14's order*\
**Plan:** [gm-mode-next](../plans/archive/gm-mode-next.md) S26, [order](../plans/archive/gm-mode-next/S26-session-record.md) built · **Goes with:** W73, W84, W140

Deighton keeps his notes in Obsidian, as an outline of bulleted lists. A
session's journal, its interaction lines and its jotted notes (Decision 208)
could leave the app as one Markdown file to paste or save, in the Campaign
Journal's order, so what he writes at the table lands in his own notes
without retyping.
*To respect:* it reads the table and writes nothing back (constraint 7); the
file is the player's words as the page reads them; it is the session's page's
action, not a new tab. Out of S14's scope (§6).

**W153 — The no-data screen stops saying "game data".** *Ken, from E5's review, 2026-11-13 → pools-and-numbers J1, app 0.76.0: the screen says which file is missing and what to do*\
`app.js` line 349: when the data file doesn't load, the page's heading says "No game data". E5 took the phrase out of everything
a player reads on a sheet, and this is the one place left. It's a screen only seen when something is broken, so it's tool voice:
plain, short, and saying what to do. *To respect:* it can't use `appCopy`, since that lives in the data that didn't load.

**W174 — Esc in ⋮ should hand focus back to the ⋮ button.** *Claude, from K4's review (PR #375), 2026-11-20 → pools-and-numbers J1, app 0.76.0: Esc with ⋮ open puts focus back on ⋮; an outside click still moves none*\
Esc inside the ⋮ menu closes it, but focus drops to the page's body instead of going back to the ⋮ button, so the next Tab starts from the top of the page. It's old behaviour, and more noticeable since K4 put Guide lines and the sheet's ? key switch in ⋮ (Decision 306), where a keyboard user flips them with the menu open. *To respect:* a press on a ⋮ switch leaves ⋮ open with focus on the item (K4), Esc with ⋮ open closes the menu before Help (Decision 278's one layer at a time), and `closeMenu` in `app.js` is the one place that shuts it.

**W49 — A resource pool the player names.** *Claude · 💡 → pools-and-numbers J2, Decision 313, app 0.76.0 (unreleased)*\
**Plan:** [pools-and-numbers J2](../plans/archive/pools-and-numbers.md), approved 2026-11-22

*Set aside by the player sheet's plan when it closed (2026-10-24, `plans/archive/sheet-wishlist.md` §4): an idea, not shaped.*

Glamour, Chi, a Blood Pool. The plan's checkboxes cover what the rules have
today (TOL, SFR). A third, **Uses another pool**, would give a tracker whose
title and max the player types. Tracker titles come from the data today, so
this needs a little code.

**W77 — A cast member's page, laid out for the table.** → *S28, app 0.75.0, Decisions 258 and 308–310 (2026-11-20)* *Ken · 🔎 · Fix (UI) · raised 2026-10-08*\
**Plan:** [gm-mode-next](../plans/archive/gm-mode-next.md) closed as built by S28 ([order](../plans/archive/gm-mode-next/S28-cast-at-a-glance.md), nothing left to build, 2026-11-20): the first plan's S18 built the bar, the status under the name and the docked stat block (Decision 258) · **Goes with:** W78, W80, W81

Three things about the page a GM opens mid-scene:
- **Back and Add to <encounter> always in reach.** They sit at the top today
  and scroll away on a long page. Keep them in a bar that stays put while the
  page scrolls (with W75's always-shown Add).
- **Status near the top.** Alive, dead, missing or gone sits in the middle
  of the Codex fields (after Origin, NPC roles, Enemy role and Tier). It's the
  first thing a GM checks; put it under the name.
- **The stat block as a pinned panel on the right**, at widths that have
  room, like a PC's pinned vitals (Decision 160, `(min-width:1280px)`), so the
  numbers stay beside the description, motivation and interactions while the
  page scrolls. Below that width it stays where it is now, at the bottom.
*To respect:* constraint 3 (the shell stays a shell: the panel is built by
`gm.js` into existing chrome, or by markup the shell already has); the pin is
a preference of this browser as 160's is, not of the table.
*Always in reach* is W80's action rail (Ken, 2026-10-08): Back and Add to
<encounter> live there, and stay put while the page scrolls.

**W78 — The cast list shows each member's stat block, to read.** → *S28, app 0.75.0, Decision 308 (2026-11-20)* *Ken · 🔎 · Fix (UI) · raised 2026-10-08*\
**Plan:** [gm-mode-next](../plans/archive/gm-mode-next.md) S28, [order](../plans/archive/gm-mode-next/S28-cast-at-a-glance.md): built in app 0.75.0 (Decision 308) · **Goes with:** W77

A GM scanning the cast for who to throw at the crew opens each member to
see their numbers. The wish: each card on the Cast tab shows the block as it
stands now, however partial (a quick-added member with only BOD shows BOD),
read-only. It's a quick reference; editing stays on the member's page.
*To respect:* `Engine.npc(block)` computes everything shown (constraint 7);
`blockHasNumber` (Decision 204) says whether there's anything to show; a long
cast still has to scroll well on a tablet, so the shape (every card, a fold,
or a toggle like *Who knows what*) needs a look.

**W81 — Origin and Enemy role look like what they do.** → *S28, app 0.75.0, Decision 309 (2026-11-20)* *Ken · ⏭ · Fix (UI) · raised 2026-10-08*\
**Plan:** [gm-mode-next](../plans/archive/gm-mode-next.md) S28, [order](../plans/archive/gm-mode-next/S28-cast-at-a-glance.md): built in app 0.75.0 (Decision 309) · **Goes with:** W77

On a cast member's page, **Origin** and **Enemy role** are text fields with a
list of suggestions from the slotted packs (a `datalist`). They behave like a
dropdown when tapped, but look like a plain box, so nothing says there's a
list. The wish: a visible affordance (a ▾ on the field) that still lets the
GM type a name the packs don't have.
*To respect:* free text stays allowed (a member can have an origin or role
no slotted pack lists); the browser's own datalist styling varies, so check it
on a tablet.

**W142 — The cast's crew lines as buttons too.** → *S28, app 0.75.0, Decision 310 (2026-11-20)* *Ken · 🔎 · Rule or shape · raised 2026-10-31*\
**Plan:** [gm-mode-next](../plans/archive/gm-mode-next.md) S28, [order](../plans/archive/gm-mode-next/S28-cast-at-a-glance.md): built in app 0.75.0 (Decision 310); set aside by S21 §7 until it landed

S21 turns an encounter's Add a PC and a session's Who was there into a row of buttons, one per active
seat, with Add a player for anyone else. A line between the crew and the cast (**Between them and the
crew**, on a member's page and its quick add) still takes its crew as a typed list on `crew-names`. The
wish: the same buttons there, if a GM using S21 finds the typed list the odd one out. *To respect:* a line's
`crew` stays typed names, read as seats (254); the quick add saves as it's typed today; one rule for
"answers to a seat", the engine's (`seatPicks`, `seatFor`).

**W80 — The left column: the page's actions, or gone.** *Ken · → S18 (Decision 258) for a table's screens, S29 (a Fix) for Home, app 0.81.1 (unreleased): the empty column is removed, and Home is one centred column*\

Outside the wizard the left column is empty on **every** screen: Home, every
GM table tab, and the pages under them (Ken's screenshot, 2026-10-08: a
table's Cast tab, 218px of nothing beside the page). During the wizard it holds
the eight steps, and that's the only screen that uses it.
**Ken's direction:** use it or remove it. Using it means an **action rail**:
the buttons a GM always wants, held there while the page scrolls. On a cast
member's page, Back and **Add to <encounter>** (W75, W77). On a session's page,
Back. On a tab, its one primary action (New session, quick-add, New
encounter). A screen with nothing to put there gives the column back to the
page.
*The catch, and what the fix has to answer:* the rail exists only from
**1060px** up. Below that, the wizard's steps become a strip across the top and
the column is gone. A tablet, the device GM mode is built for (plan §1a), is
below 1060px in portrait and usually in landscape. So the rail can't be the
only home for "always in reach": the same actions need a bar that stays at the
top of the page below 1060px. Build it once and place it in the rail or the bar
by width, the way the wizard's steps already do.
*To respect:* constraint 3 (the `<nav class="ledger">` the shell already has
is the place; no new markup in `index.html` beyond what's there); Decision 164
(focus keeps its place when the rail redraws); and the pinned vitals
(Decision 160), which take the right side from 1280px, so a GM screen with a
pinned stat block (W77) and the rail leaves the page the middle.

**W38 — Two tabs open on one character overwrite each other.** → *T1, app 0.82.0, Decision 325 (2026-11-28)* *Claude, raised in S6c · ✅*\
**Plan:** [two-tabs-one-character](../plans/archive/two-tabs-one-character.md) T1, widened 2026-11-27 to tables (TQ4); order approved 2026-11-28, [T1-two-tabs](../plans/archive/two-tabs-one-character/T1-two-tabs.md) · **Goes with:** W147, W122

Open the same character in two browser tabs, play in one, then touch anything
in the other: the second tab saves its older copy over the first's, and the
play is gone with no warning. The roster (Decision 141) doesn't cause this, and
the single-slot app had it too, but a list of characters makes several open
tabs more likely. *The fix:* listen for the `storage` event. When another tab
writes the entry for the open character, stop saving from this tab and say so,
with a button to reload from the newer copy. *To respect:* the app works
without storage, so the listener is guarded like every other read.

**W147 — An old file with no TAG opens as a new character every time.** → *T2, app 0.82.1, Decision 326 (2026-11-30)* *Claude, from the sheet critique with the TestCharacters · ✅ · Fix · raised 2026-11-11*\
**Plan:** [two-tabs-one-character](../plans/archive/two-tabs-one-character.md) T2 (TQ5; order approved 2026-11-28, [`T2-old-file-tag.md`](../plans/archive/two-tabs-one-character/T2-old-file-tag.md), TQ10–TQ12 on their defaults) · **Goes with:** W122

A file saved before characters carried a TAG has no `meta.id`, so `migrate()`
mints a fresh one on each load (`engine.js`, `newIntakeId()`). Import the same
old file twice and Home shows two copies of the character. The older-copy guard
(B18) can't help, because the two never share an id. Four of the five local
test characters were like this. *To respect:* `migrate()` stays total and keeps
minting for a file that truly has none (constraints 8 and 10); a player
importing a different character with the same name must still get a second
entry. One shape to weigh is matching an id-less file to a saved character by
`meta.created` and name, with the player confirming.

**W122 — Make a copy of a character, from Home.** → *T3, app 0.83.0, Decision 327 (2026-11-30)* *Claude, from P13 · 💡 · Rule or shape · raised 2026-10-16*\
**Plan:** [two-tabs-one-character](../plans/archive/two-tabs-one-character.md) T3 (TQ6, TQ7; order approved 2026-11-30, [`T3-copy.md`](../plans/archive/two-tabs-one-character/T3-copy.md), TQ13 and TQ14 on their defaults) · **Goes with:** W181

Home offers Open, Export and Remove, and no copy, so a second character of the same archetype, or a variant of one, starts from nothing.
*To respect:* Decision 128 (a TAG is issued once: a copy gets a new one). *Ken (TQ6, 2026-11-27): an exact copy now; the draft copy is W181.*

**W157 — RES reads gone for a scrapped piece in GM mode's seat line and on paper.** → *S32, app 0.84.0, no decision (a Fix) (2026-12-03)* *Ken, from E4's order (EQ50), PR #341, 2026-11-14 · 🔧 · Fix*\
**Plan:** [gm-loose-ends](../plans/archive/gm-loose-ends.md), order S32

E4 struck RES on the sheet for a body piece at Integrity 0, because the engine already stops applying it (CRB 0460 §Integrity). Two places still print it as a number: GM mode's seat line ("RES +6 · INT 0/10 · Scrap", `gm.js` `seatArmorText`; the compromised case already says "RES is gone", and `smoke-table-seat-fight.test.mjs` pins "· Scrap"), and the printed sheet's RES column (`sheet.js` print view, beside "0 / 10 scrap"). *To respect:* Decisions 191 and 257 (the seat reads the sheet's pipeline), and the print sheet's text-only armour row.

**W165 — An unnamed character seats under its TAG.** → *S32, app 0.84.0, Decision 328 (answered by W171) (2026-12-03)* *Ken + Claude, from S23's build and review · 💡 · Rule or shape · raised 2026-11-19*\
**Plan:** [gm-loose-ends](../plans/archive/gm-loose-ends.md), order S32

A character with no name is a seat called by its raw TAG (`TAG-…`) on the card, the page, Find and Activity. The engine's `seatView.name` falls back to the TAG, and crew-by-name matching reads it, so a relabel in the UI alone would disagree with those. *Ask:* should it read "Unnamed" with the TAG beneath, and does matching keep the TAG? *To respect:* Decision 255 (a seat answers to names).

*Ken's answer, 2026-11-19: build it as W171.*

**W171 — An unnamed character's seat reads "<player>'s character", with its TAG beneath.** → *S32, app 0.84.0, Decision 328 (2026-12-03)* *Ken, from S23's review · 💡 · Rule or shape · raised 2026-11-19*\
**Plan:** [gm-loose-ends](../plans/archive/gm-loose-ends.md), order S32

Today `seatView.name` falls back to the raw TAG. Change it in the engine so the card, the page, Find, Activity and crew-by-name matching all agree on "<player>'s character", the TAG shown beneath it. It's a shape change to what a seat answers to (Decision 255), so it takes a decision and a sweep of every reader of the name. Answers W165.

**W173 — The browser's own Print on a table page.** → *S32, app 0.84.0, Decision 329 (2026-12-03)* *Ken, from S26 · ⏭ · Fix (UI) · raised 2026-11-19*\
**Plan:** [gm-loose-ends](../plans/archive/gm-loose-ends.md), order S32

S26's Print button prints a session, a cast member or an encounter as it reads. The browser's own Print (Ctrl+P, the menu) on a table page still prints `#printSheet`, which is empty or holds the last character printed. It would have to tell a character's print from a table page's. *To respect:* the character's print must not move (Decision 304).

**W175 — A site profile's Exposure "Add someone" should pick its crew with buttons too.** → *S32, app 0.84.0, no decision (a Fix) (2026-12-03)* *Claude, from S28's build (§7), 2026-11-20 · 💡 · Fix (UI) · raised 2026-11-20*\
**Plan:** [gm-loose-ends](../plans/archive/gm-loose-ends.md), order S32

A site profile's Exposure rows (`exposure-names`) still take a crew name as typed text on a datalist, the way a line's Crew did before Decision 310. If the wish is the same one, it is the crew picker (`crewPickHtml`, `bindCrewPick`) over each row's name. S28 left it out on purpose; a row is one name, not a list, so check that before reusing the picker as it is.

**W179 — The Players tab says whether a character has a piece of gear.** → *S32, app 0.84.0, Decision 330 (2026-12-03)* *Deighton via GQ29, from S27's order (GQ89), 2026-11-27 · 💡 · Fix*\
**Plan:** [gm-loose-ends](../plans/archive/gm-loose-ends.md), order S32

Deighton's wording in GQ29 was "whether a character has a piece of gear". That is per character, so it isn't on the Reference (which lists what gear *is*, Decision 322); the Players tab holds each seat's sheet. A small read: a line on a seat that names a piece of gear the character carries, found by Find.

**W169 — Threats' "Slot in a pack" is software voice.** → *S32, app 0.84.0, no decision (GQ106: "import" everywhere) (2026-12-03)* *Ken + Claude, from S23's build and review · 💡 · Voice · raised 2026-11-19*\
**Plan:** [gm-loose-ends](../plans/archive/gm-loose-ends.md), order S32

The empty Threats tab's button says "Slot in a pack". A voice pass (`VOICE-APP.md`).

**W128 — The sheet knows when an encounter ends.** → *EN0–EN5, app 0.111.0, Decisions 359–362, 366, 367, 369, 370, 372, 373 and 375 (2026-12-22); W203–W209 and W212 stay open* *Claude, from P18's sign-off · 🔎 · Rule or shape · raised 2026-10-16*\
**Plan:** [encounter-mode](../plans/archive/encounter-mode.md) (EN0 to EN5)

*the motion plan (closed 2026-11-26, its §4, in the archive) set this aside: an encounter's end takes the register's stamp once its design exists.*

Many effects run "per encounter", "once per session" or "for 12 rounds": Favored Skill's re-roll, Untouchable's uses, Spirit Guide's calls, Time Sense,
True Faith's aura, Blood Lust's state after a failed check. Ken wants some of them tracked (Divine Intervention spent, Favors used, Nine Lives counting
down, True Faith activated for 12 resets). The sheet knows a round (Turn Reset, Decision 225) and a session (Log session), but not an encounter.
This is the prerequisite for **limited uses**: a counter on an effect with its reset (never, per session, per encounter), and for any state an
encounter starts and ends.
*To respect:* the design first: how an encounter starts and ends on a player's sheet (a button? GM mode's encounters, S10, once seats exist?). Then the
uses counters as P18-shaped data on the effect. Its own plan, probably two orders.

**W195 — A caster's card on Main: casting first, TOL second.** → *EN2, Decision 361, launched in app 0.111.0 (2026-12-22); Ken settled it there (ENQ12)* *Ken, on CH4's order (PR #488, CHQ74), 2026-12-18 · 💡 · Rule or shape*\
**Plan:** [encounter-mode](../plans/archive/encounter-mode.md) EN2 (ENQ12: casting starts from the encounter panel, like chrome, with TOL behind it); its order, [`EN2-the-panel.md`](../plans/archive/encounter-mode/EN2-the-panel.md). **Settled by EN2** (Decision 361, switched off): the panel puts **Cast a spell** before TOL, and Main's TOL card opens it

It would fit the magic glow-up plan, beside AE3, which gave Main its way into the cast panel (PT17). CH4 makes Chrome the one Main card for a character who runs chrome, with TOL as its meta line. Ken asked whether a caster's card should change the same way: casting reached from Main's card, with TOL as the secondary number, and perhaps one tap to **Cast a spell**. Today the TOL card shows TOL left and opens the TOL popover, where Cast a spell sits beside Gain Exhaustion and Rest (Decision 340). *To respect:* Decision 158 (spells stay on the Character tab; Main gets a way in, not a list); Decision 340 (Exhausted disables Cast and says why, so a one-tap card needs somewhere for that reason); CH4's N+2 (a character who casts and runs chrome has one card, Chrome, and casts from its popover); the strip's TOL pill (CHQ58); `cardsAfterLuck` and the alone-last rule (Decision 214).

### The project itself

**W178 — Why the sheet tests are slow.** *Ken + Claude, from the faster-verify order (ZQ5), 2026-11-26 → built 2026-12-23, no app version, no decision. The time went to jsdom finding elements and reading the page's scripts, not to redraws the tests could skip: jsdom 31 fixes the first, the harness's quick start the second. No check was dropped (`docs/audits/2026-12-23_test-suite-audit.md` §4).*

Profile `smoke-sheet-help-lines` (three tests, about 55s each) and the other sheet smoke files: one `boot()` parses the 2.7 MB page in under a second, so the time goes into drawing the sheet again and again. Find what each test redraws, fix the setup without dropping a check, and re-time with `npm run test:time`. Decision 321 split the six slowest files in two as a first cut and left this open.

### Magic & progression

**W117 — A Talented Advantage asks for its pick.** *Claude, from P12a · 💡 · Fix · raised 2026-10-16* → built 2026-12-26, app 0.126.1, SM7

A locked sheet has nowhere to make a pick. Talented's new Favored Skill, Refined Skill or Common Sense lands with no skill chosen, and does nothing until
someone finds the Admin edit. The IP buy asks for the pick in the same purchase (Decision 227); Talented's chooser could do the same.
*To respect:* Decision 217 (Talented is free, and takes a new Advantage worth 5 or less) and Decision 78 (a text pick may stay empty).

**W188 — An own spell's top line shows its adjusted TN and TH.** *Ken, on AE5's review (PR #472, [his answer](https://github.com/kazamuki/Shadows-Character-Sheet/pull/472#issuecomment-7636933564)), 2026-12-11 · 💡 · Fix* → built 2026-12-26, app 0.126.1, SM7

An own spell's collapsed line shows the TN and TH as typed ("TN 8 / TH 2"), and the adjusted number sits on the line beneath ("TH 3: yours 2, Book +1"). A book spell's top line shows the adjusted numbers. AE4's gear and AE5's Origin can now move an own spell's numbers, so the top line should show what the cast will use, with the typed number left to the line beneath.

**W191 — The Master button says when Mastery won't lower a prepared form.** *Ken, on AE8's review (PR #477), 2026-12-12 · 💡 · Fix* → built 2026-12-26, app 0.126.1, SM7

A prepared form is held at its floor (TH 2 for Enchantment, 5 for Alchemy), and Mastery's −1 never takes it below. A Book Arcanist's Everlight, or any Mastered Talisman made with extra time, can already sit at the floor, so Mastering it costs IP and lowers nothing. The Master button should say so before the player pays.

**W119 — The Combat Maneuver line on the printed sheet.** *Claude, from P12b's PQ7 · 💡 · Fix · raised 2026-10-16* → built 2027-01-01, app 0.130.0, PS3 A (Decision 419)

The printed Skills page has a Maneuvers line under Combat Skills, from `Engine.maneuverChecks`.
