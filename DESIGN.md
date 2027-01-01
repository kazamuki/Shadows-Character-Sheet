---
name: Shadows Character Sheet
description: A night-shift readout for a Shadows character — midnight ground, cold exact numbers, neon only when something changes.
colors:
  midnight-underpass: "#0D1731"
  underpass-panel: "#111E3D"
  raised-panel: "#16264C"
  deep-circuit: "#203F7B"
  aether-pulse: "#712B8C"
  aether-pulse-lit: "#9B4DBA"
  aether-pulse-read: "#B47AD0"
  neon-veil: "#BC489A"
  neon-veil-read: "#D36FB3"
  static-cyan: "#1BBBC4"
  ghostly-green: "#71C388"
  signal-gold: "#F2C94C"
  neutral-zone: "#E7E7E7"
  overcast-steel: "#8C97B5"
  gutter-black: "#111111"
  on-accent: "#FFFFFF"
  light-ground: "#F5F4F2"
  light-panel: "#FFFFFF"
  light-raised-panel: "#EDEBE7"
  light-text: "#111111"
  light-dim: "#5B6472"
typography:
  display:
    fontFamily: "Cerulean Nights, Chakra Petch, sans-serif"
    fontSize: "2.2rem"
    fontWeight: 700
    letterSpacing: "0.1em"
  headline:
    fontFamily: "Cerulean Nights, Chakra Petch, sans-serif"
    fontSize: "1.7rem"
    fontWeight: 600
    letterSpacing: "0.04em"
  title:
    fontFamily: "Cerulean Nights, Chakra Petch, sans-serif"
    fontSize: "1.05rem"
    fontWeight: 600
    letterSpacing: "0.05em"
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Roboto Mono, ui-monospace, monospace"
    fontSize: "0.7rem"
    fontWeight: 500
    letterSpacing: "0.12em"
  readout:
    fontFamily: "Oxanium, Roboto Mono, ui-monospace, monospace"
    fontSize: "1.9rem"
    fontWeight: 600
    lineHeight: 1.1
    fontFeature: "tnum"
rounded:
  hairline: "2px"
  xs: "3px"
  sm: "4px"
  md: "6px"
  lg: "8px"
  pill: "14px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "18px"
  xl: "30px"
components:
  button:
    backgroundColor: "{colors.raised-panel}"
    textColor: "{colors.neutral-zone}"
    rounded: "{rounded.sm}"
    padding: "10px 22px"
  button-hover:
    backgroundColor: "{colors.raised-panel}"
    textColor: "{colors.neutral-zone}"
  button-primary:
    backgroundColor: "{colors.aether-pulse}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.sm}"
    padding: "10px 22px"
  button-primary-hover:
    backgroundColor: "{colors.aether-pulse-lit}"
    textColor: "{colors.on-accent}"
  button-go:
    backgroundColor: "{colors.static-cyan}"
    textColor: "{colors.gutter-black}"
    rounded: "{rounded.sm}"
    padding: "10px 22px"
  button-sm:
    backgroundColor: "{colors.raised-panel}"
    textColor: "{colors.neutral-zone}"
    rounded: "{rounded.sm}"
    padding: "5px 12px"
  input:
    backgroundColor: "{colors.midnight-underpass}"
    textColor: "{colors.neutral-zone}"
    rounded: "{rounded.sm}"
    padding: "9px 11px"
  card:
    backgroundColor: "{colors.underpass-panel}"
    textColor: "{colors.neutral-zone}"
    rounded: "{rounded.md}"
    padding: "16px 18px"
  readout-card:
    backgroundColor: "{colors.underpass-panel}"
    textColor: "{colors.neutral-zone}"
    typography: "{typography.readout}"
    rounded: "{rounded.lg}"
    padding: "13px 15px"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.overcast-steel}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: "2px 7px"
  tab:
    backgroundColor: "transparent"
    textColor: "{colors.overcast-steel}"
    padding: "9px 14px 10px"
  tab-active:
    backgroundColor: "transparent"
    textColor: "{colors.neutral-zone}"
  stepper:
    backgroundColor: "{colors.raised-panel}"
    textColor: "{colors.neutral-zone}"
    rounded: "{rounded.sm}"
    height: "30px"
  tip:
    backgroundColor: "{colors.raised-panel}"
    textColor: "{colors.neutral-zone}"
    rounded: "{rounded.sm}"
    padding: "8px 12px"
  modal:
    backgroundColor: "{colors.underpass-panel}"
    textColor: "{colors.neutral-zone}"
    rounded: "{rounded.md}"
    width: "min(920px, calc(100vw - 32px))"
  encounter-row:
    backgroundColor: "{colors.underpass-panel}"
    textColor: "{colors.neutral-zone}"
    rounded: "{rounded.md}"
    padding: "10px 14px 12px"
  encounter-row-active:
    backgroundColor: "{colors.raised-panel}"
    textColor: "{colors.neutral-zone}"
  encounter-hp:
    textColor: "{colors.ghostly-green}"
    typography: "{typography.readout}"
  tonight-chip:
    backgroundColor: "transparent"
    textColor: "{colors.neutral-zone}"
    rounded: "{rounded.pill}"
    padding: "4px 11px"
  section-head:
    textColor: "{colors.aether-pulse-read}"
    typography: "{typography.label}"
  dossier-summary:
    textColor: "{colors.neutral-zone}"
    typography: "{typography.body}"
---

# Design System: Shadows Character Sheet

This records the **screen** system in `src/styles/shadows.css`. The printed sheet
(`print.css`) is a separate system on purpose — white paper, black ink and
Scott's look (Decision 418), with its own plan for what is left
(`docs/plans/print-sheet-scotts-look.md`). Product truth is in `PRODUCT.md`.
Where this file and the stylesheet disagree, the stylesheet is what ships;
fix whichever is wrong.

## Overview

**Creative North Star: "The Night-Shift Readout"**

A monitor glowing at three in the morning. The ground is Midnight Underpass;
panels sit on it one shade lighter, framed by a single Deep Circuit line. The
numbers are what you came for, and they read cold and exact — Static Cyan for a
value, Ghostly Green for health, Signal Gold for what you can spend. When
something goes wrong, Neon Veil magenta says so, and when a hit lands it flashes
once. The rest of the time the screen is quiet.

It is an instrument, not a poster. Density and legibility win over atmosphere,
because the sheet is read mid-scene on a phone between turns. Atmosphere lives in
precise details: letter-spaced mono labels, a violet haze behind the header, the
display face on a character's name, the magenta hatching on a Health Level that
Massive damage took away. Neon is signal — state, damage, focus, selection —
never decoration.

It is **not** generic cyberpunk (no glitch, scanlines, chromatic aberration or
terminal green), **not** a fantasy parchment sheet (no scrolls, textures or
ornament, magic or not), and **not** a SaaS dashboard (no big soft cards,
pastel gradients or friendly illustration). Shadows is noir and urban fantasy.

**Key Characteristics:**
- Dark midnight-navy ground; depth by tone, one 1px frame line per surface.
- Engineered at rest, colour only in response: hover, selection, state, damage.
- Four type voices, each with one job: display for names, Inter for prose, mono for labels and ids, Oxanium for big numbers.
- Small, consistent radii (3–8px); nothing pill-soft except the jump chips.
- Colour carries fixed meaning: cyan value/focus, green health/done, gold spend/caution, magenta harm/error, violet the brand's hand.
- A light theme exists and folds the neons onto the two brand constants rather than inventing new colours.

## Colors

A cold navy night with five neons, each of which means exactly one thing.

### Primary
- **Aether Pulse** (#712B8C): the brand's hand. Primary buttons, the on-state of a form toggle, text selection, the Take-a-hit panel's frame, the violet haze in the header. Fixed across both themes.
- **Aether Pulse, lit** (#9B4DBA): the hover of anything violet, stat and tab icons at rest, the accent edge on toasts and modals. A line, a fill or an icon; never words on the ground (2.9–3.5:1 there). Also the frame of a stat your form changes.
- **Aether Pulse, read** (#B47AD0, `--violet-text`): violet in words. Section labels (`.sect`, group summaries), the Spell Power readout, the What's-new version, a stat's form boost (+4 form). 4.7:1 or better on every dark surface; folds to Aether Pulse in the light theme.

### Secondary
- **Static Cyan** (#1BBBC4): a value and where you are. Numeric readouts in text, the active tab underline and wizard step, a selected card's ring, the focus outline on every control, tip and What's-new accent edges, the Go button's fill, a computed effect tag.

### Tertiary
- **Neon Veil** (#BC489A): harm and error. Damage fill on Health Levels, Pain bands, Conditions, negative modifiers, validation errors, over-budget costs, the landed-hit flash. Also the eyebrow above a step title — its one non-harm use.
- **Neon Veil, read** (#D36FB3, `--magenta-text`): Neon Veil in words, everywhere it's text rather than a line or a fill: errors, negative numbers, over-budget costs, the eyebrow. Neon Veil itself is 3.2–3.8:1 on the dark grounds, under the 4.5:1 text needs.

### Semantic
- **Ghostly Green** (#71C388): health and done. HP, a completed wizard step, positive modifiers, a picked advantage, final status, granted (free) costs, the locked banner.
- **Signal Gold** (#F2C94C): what you spend and what to watch. Luck, Çredits, costs, CP remaining, warnings, flags (`⚑`), admin mode, draft status, dice.

### What's new only
Four tokens say what kind of change a line is, and are used nowhere else (Decision 377). Each reads at 4.5:1 or better on the window's Underpass Panel, or white in the light theme.

| Token | Kind | Dark | Light |
|---|---|---|---|
| `--cl-new` | New | #8DB8FF | #0C447C |
| `--cl-improved` | Improved | #71C388 | #27500A |
| `--cl-look` | Look and feel | #F2C94C | #633806 |
| `--cl-fixed` | Fixed | #FF9090 | #A32D2D |

They have light values of their own and don't fold: the Fold Rule would give two pairs of kinds one colour each, and the palette has no red. In the dark theme Improved is the hex of Ghostly Green and Look and feel that of Signal Gold; there they name a kind of change, not health or spending.

### Neutral
- **Midnight Underpass** (#0D1731): the ground, and the fill of inputs (they sit *into* the page, below the panel).
- **Underpass Panel** (#111E3D): cards, picks, readout cards, the modal.
- **Raised Panel** (#16264C): buttons, stepper keys, tips, toasts — the surface a finger presses.
- **Deep Circuit** (#203F7B): every frame line, divider and table rule; the scrollbar; stepper hover fill. Fixed across both themes.
- **Neutral Zone** (#E7E7E7): primary text.
- **Overcast Steel** (#8C97B5): secondary text, labels, units, inactive tabs, descriptions.
- **Gutter Black** (#111111): text on the bright cyan Go button only.
- **On-accent** (#FFFFFF): text on a violet or Deep Circuit fill, both themes.

Light theme: **Pale Concrete** ground (#F5F4F2), white panels, a warm raised panel (#EDEBE7), Gutter Black text, a slate dim (#5B6472).

### Named Rules
**The Signal-Not-Decor Rule.** A neon appears only when it means something: a value, a state, a warning, harm, focus. If you can't name what the colour is telling the player, it's Overcast Steel.

**The One Meaning Rule.** Each neon has one job and keeps it on every screen. Magenta never marks something good; green never marks something spent. A new readout takes the colour of what it *is* (a pool of Luck is gold wherever it appears).

**The Fold Rule.** In the light theme, cyan and green fold onto Deep Circuit and gold and magenta fold onto Aether Pulse, because the neons fail contrast on a pale ground. The two *read* tokens fold onto Aether Pulse too. Never hard-code a neon hex; use the token so the fold happens.

**The Read Rule.** A colour that works as a line or a fill can fail as words. Violet and magenta words take their *read* token; `tests/build.test.mjs` checks every token used for words against all three grounds, in both themes.

## Typography

**Display Font:** Cerulean Nights (with Chakra Petch, embedded, as the working face)
**Body Font:** Inter (with system-ui)
**Label/Mono Font:** Roboto Mono (with ui-monospace)
**Readout Font:** Oxanium (with Roboto Mono)

**Character:** A squared, technical display face for names and titles against a neutral humanist body, with mono as the voice of the system itself — labels, ids, dice, costs — and Oxanium for the numbers a player glances at mid-scene. Cerulean Nights is the brand face but isn't embedded yet; everything renders in Chakra Petch until it is.

### Hierarchy
- **Display** (700, 2.2rem, letter-spaced .1em, uppercase on the brand mark): the home hero and the header's `Shadows //` brand. Nowhere else.
- **Headline** (600, 1.7rem, .04em): a wizard step's title.
- **Title** (600, .95–1.2rem, .04–.06em): card, review-block, hit-panel and modal headings; the character's name in the vitals rail.
- **Body** (400, 15px, 1.55): prose, descriptions, notes. Step notes cap at 62ch, lore at 72ch, reference text at 80ch. Secondary text steps down to .8–.86rem.
- **Label** (500, .7–.74rem, .12–.2em, uppercase; never under 11px on screen): field labels, section rules, table heads, chips, badges, the eyebrow, the vitals keys.
- **Readout** (600, 1.5–1.9rem, tabular figures): stat scores and the Condition cards' big numbers. Inline numbers in text use Roboto Mono at body size instead.

### Named Rules
**The Four Voices Rule.** Display names things, Inter explains them, mono labels and counts them, Oxanium shows the number you came for. Don't cross them: no Inter labels in capitals, no display face in a paragraph, no big numbers in Inter.

**The Mono Caps Rule.** Every label that names a field or a section is Roboto Mono, uppercase, letter-spaced at least .12em, in Overcast Steel (Aether Pulse, read for section rules). It's the system's handwriting.

## Layout

**Creation** is a three-column frame: the intake ledger on the left (218px), the step in the middle (capped at 920px), the vitals rail on the right (248px, sticky under the header). **The live sheet** drops both rails and runs one full-width column; the tabs move into the header's second row and a horizontal vitals bar of pills leads each tab. The Main tab is a two-column console (stats beside combat, roughly 0.85 : 1.15), stats clustered into four groups carried by spacing, not labels.

The header is always two thin rows (brand with the menu and theme button, then tabs scrolling sideways with an edge fade). It's sticky, except on a screen shorter than 540px.

Breakpoints, as the stylesheet has them:
- **≤1060px** — everything becomes one column; the ledger becomes a sideways-scrolling step strip, the vitals rail moves above the step; two- and three-column form grids stack; main padding drops to 16px sides.
- **≥1000px** — Trackers split into two columns.
- **≤900px** — the Main console stacks.
- **≤640px** — the modal goes full-screen; catalog tables become cards (name on top, labelled numbers wrapping, actions last).
- **≤540px** — stat groups go two across.
- **≤480px** — the brand drops its `Shadows //` prefix so the name gets the room.

**A GM table** (`table-mode`, Decision 258) is one column with no rails and a measure per kind of thing:
- fields stop at 36rem and textareas at 48rem;
- prose stops at 75ch;
- an encounter's rows are one 64rem column.

Each page's way out (Back, or Done while editing) sits in a bar that sticks under the header. Below 1060px the bar lets go while a field has focus, and on a screen shorter than 540px it never sticks. Card grids (cast, places, factions, encounters, Threats) hold one count per width band, the same on every tab: **one column below 700px, two to 1279px, three from 1280px** (Decision 271). That keeps a card between 20rem and 36rem in every band. Sessions is a list read down: one column at every width. From 1280px a member's stat block is a sticky panel in a right-hand column; below that it sits in the page after Clocks.

**A running fight's bar** ends in the **turn strip**: a chip per row in the order they act, scrolling sideways inside itself. In Wave Initiative it is a card for each side, in the order the sides act: the acting side's card is open (its name over its people's chips), and every other is one button, 104 to 184px wide and as tall as an open one (60px), with the side's name, a small bar for each person who isn't out (a flat magenta line for Down, an empty frame for no Health total), "2 of 5 acted" (with "1 waiting", or "No turn", "All out", "Nobody") and one diamond if anyone there has a Condition. A card jumps to its side's heading and never takes the turn. Above a phone's width the status line of a strip fight stays on one line in either mode, a long name ending in "…". A chip is the name over a 4px health bar (Ghostly Green, or the row's hurt colour) or one word; a row that has gone folds to its initials; the acting chip holds a 3px cyan bar along its foot. At 640px and below the bar is one line (Back, the round, Next or Finish the round) with the strip under it, and End the encounter is at the foot of the page. A redraw or a change of width (a turned phone) brings the actor back into view, unless the GM had scrolled away. A hit flashes the chip with an inset ring (.7s magenta, .35s Ghostly Green) and moves its bar; if one person was hit off the strip's edge, the strip slides to them and back within 1.8s. A chip carries a small 6px diamond in the top right corner while its person has a Condition.

Spacing isn't tokenized in CSS; the rhythm in use is 4 / 8 / 12 / 18 / 30px — 8–12px between sibling controls, 12–18px inside a card, 24px above a section rule, 30px before the wizard's nav. Density is deliberately high: a sheet, not a landing page.

## Elevation & Depth

Flat and tonal. Depth is Midnight Underpass → Underpass Panel → Raised Panel, each edged with one 1px Deep Circuit line. Inputs go the other way, filled with the ground so they read as sunk into the panel. Shadows exist only on things that float above the page, and glows only as a response to state.

### Shadow Vocabulary
- **Floating note** (`box-shadow: 0 6px 24px rgba(5,10,22,.45)`): tips and the undo toast.
- **Dialog** (`box-shadow: 0 12px 48px rgba(5,10,22,.6)`, over a `rgba(5,10,22,.62)` backdrop): the modal.
- **Drawer** (`box-shadow: -18px 0 44px rgba(0,0,0,.45)`): the side drawer.
- **Selected ring** (`box-shadow: 0 0 0 1px var(--cyan), 0 0 18px rgba(27,187,196,.12)`): a chosen card.
- **Landed** (`0 0 0 2px var(--magenta), 0 0 18px var(--magenta)`, fading over .7s): a hit landing on what it changed.

### Named Rules
**The Tonal Floor Rule.** Surfaces at rest are flat. A shadow means the thing floats (tip, toast, modal, drawer); a glow means the thing just changed state (selected, hit, pulse). Nothing gets a shadow for looking important.

## Shapes

Hard-edged with slightly softened corners. Radius scales with the size of the thing: 2–3px on meter segments, chips and badges; 4px on buttons, inputs, steppers, toggles and tips; 6px on cards and the modal; 8px on the larger readout surfaces (Condition cards, stat groups, the roster, the hit panel). The only round shapes are the jump chips (14px), pips and status dots (50%). On a phone the modal loses its corners and goes edge to edge.

Every surface is outlined by one 1px line, never a fill change alone. A floating message carries a **3px accent edge** on one side: cyan on the left of a tip or What's-new note, violet on the left of a toast, violet on the top of the modal. Damage has its own marks: filled Health Levels are washed magenta, and ones Massive damage removed are dashed and hatched at 135° so they never read as ordinary damage.

### Named Rules
**The One-Line Frame Rule.** A surface is a tonal step plus one 1px Deep Circuit line. State recolours the line (cyan selected or worn, green picked, magenta danger (a worn armour piece at Durability 0; dashed when it's scrap), violet on hover); it doesn't thicken it, except on the Pain bands, where weight *is* the meaning.

## Components

### Buttons
Engineered at rest, lit on touch.
- **Shape:** gently squared (4px).
- **Default:** Raised Panel fill, one Deep Circuit line, Neutral Zone text, 600 weight, 10px × 22px.
- **Primary:** Aether Pulse fill and line with on-accent text; hover lifts to Aether Pulse, lit. A page's peers aren't primary: Progression's spend buttons are default buttons beside one Go.
- **Go:** Static Cyan fill with Gutter Black text — the moment of commitment (Lock & Export, Log session, New character).
- **Small:** 5px × 12px, 500 weight, for row actions. A dashed small button means an action with nothing to spend (reloading from empty).
- **Hover / Focus:** the line turns Aether Pulse, lit; focus is a 2px Static Cyan outline offset 1px, on every control. Disabled drops to 45% opacity.

### Chips and badges
- **Style:** mono caps (.62–.64rem, .08–.12em), 3px radius, a 1px line and text in the same colour, no fill. The colour is the meaning: gold, magenta (pain), green (ok), cyan.
- **What's new chips:** an icon and a word in sentence case, mono at .7rem, 3px radius, a 1px line and text in the kind's `--cl-*` colour, no fill. The word is what's read, and tells the kinds apart without colour; the icon is hidden from a screen reader. The counts beside a version are the same icon and colour with no line.
- **Condition chips:** a panel fill with a magenta line; a bad one takes a faint magenta wash. The palette of Conditions to add opens under a `+` summary.
- **Tags:** plain words with a dotted underline (a `text-decoration` set `.18em` below the word, as a game term's is, never a border) that turn cyan on hover, focus or tap and read out a tip. A tag the glossary doesn't know is a plain word with no underline.

### Cards / Containers
- **Corner Style:** 6px (cards, picks, review blocks), 8px (readout surfaces).
- **Background:** Underpass Panel.
- **Shadow Strategy:** none; see Elevation.
- **Border:** one 1px Deep Circuit line; Aether Pulse, lit on hover when the card is a button; a cyan ring when selected; green when a pick is taken.
- **Internal Padding:** 12–18px.

### Inputs / Fields
- **Style:** filled with the ground (sunk), 1px Deep Circuit line, 4px radius, 9px × 11px. Numbers and dates in mono. The label above is a Mono Caps label.
- **Focus:** a 2px Static Cyan outline, offset 1px.
- **Error:** the field stays; the issue list below it speaks in magenta (errors) or gold (warnings).
- **The panel's edge (EN7):** a 14px strip inside the pinned column's left side, clear of the page's scrollbar; a 3px Static Cyan line on hover, focus and drag, with the left-right cursor.
- **The Condition picker (EN7):** a popout headed "Add a Condition": the filter, the body-part question when there is one, then the chips. Like every popout it stops 8px from the window's edges and scrolls under a still title.

### Touch targets
Nothing you can press is under 24px. On a touchscreen (`pointer: coarse`) it's 44px. A small control on its own (the round `?`, the close ✕, the theme toggle) keeps its look and grows an invisible `::after` hit area. A control in a row (buttons, chips, tabs, steppers, tags, step rows) grows for real, so two hit areas never overlap. Fields are 16px on a touchscreen, so iOS doesn't zoom the page when one takes focus. `npm run phone-check` measures all of it in a real browser.

### Steppers and toggles
- **Stepper:** a framed 4px strip of two 30px Raised Panel keys (44px on a touchscreen) around a mono value; a key lights Deep Circuit with on-accent text on hover, and fades to 30% at its limit.
- **Form toggle:** joined segments in one frame; the on segment fills Aether Pulse.

### Navigation
- **Tabs:** icon plus label, .85rem at 500, Overcast Steel with Aether Pulse, lit icons. Active is Neutral Zone text, a cyan icon and a 2px cyan underline. One scrolling row, edges fading where there's more; the active tab is kept in view.
- **Intake ledger:** numbered mono steps; done is green, needs attention is gold, active is cyan with a 2px cyan left edge and a faint cyan wash. At ≤1060px it becomes a sideways strip with a bottom edge instead.

### Readouts (signature)
The Night-Shift Readout itself: the numbers a player comes back for.
- **Condition cards:** a mono caps label, a big Oxanium number in the colour of what it is (green HP, cyan Sanity, gold Luck and Çredits, violet SFR), a 5px meter beneath, a faint icon in the corner at 16% opacity. In danger the line, number and meter all turn magenta. **HP's tone (Q4):** HP reads green while no HP is lost or the Pain Level is 0, Neon Veil (read) once HP is lost at Pain 1 or more, and DOWN as before. The number takes `--magenta-text` (it is words); the meter stays green. One rule for every HP readout, `hpTone()` in `shared.js`; GM mode's encounter rows and seats (`.enc-hp`, `.seat-hp`) apply the same rule with their own numbers.
- **Vitals pills and rows:** the same meanings, smaller — a mono caps key over a mono value. A pill that opens something takes a cyan line when hovered or open. HP's number takes the same tone as Condition cards' (see above).
- **Health Level track:** 46 × 34px boxes grouped into Pain bands; the band you're in is lit and marked `▸`; deeper bands carry heavier magenta lines; damage fills magenta from the left.
- **Stat cells:** icon, mono id, Oxanium score, a green or magenta modifier.
- **Hit landing:** one magenta flash (.7s, ease-out) on each Health Level box as it fills, 60ms apart, on the HP readouts, and twice on the Pain readouts when the Pain Level rose. A heal gets one green line (.35s) instead. Never on undo, never under reduced motion.
- **Dying:** a state, not a beat: the page's edges darken like a tunnel, deeper with each Death Mark, with veins at the edges, and stay until Dying ends. Starting to die and each new mark add three heartbeats, slower as marks rise, then stop. Words keep 4.5:1 under the tunnel (the vein lines aren't counted), with brighter word colors while it's up. Coming back opens the tunnel, runs one green wave from the middle (1.35s) and shows "Not tonight." for 3.2s; any tap or key dismisses it. Where a phone's encounter panel fills the screen they come over it, capped at .45 on its head and bottom bar. Sheet only: never print, the wizard or a GM's seat view (Decisions 407, 409).
- **Counting:** a tracker's readouts count to their new value over .3s, and the change floats off the one in view, in the colour of what it is. A meter on Main holds its lost part for .25s before it drains. The right number is in the page from the first frame.
- **The night's end:** under Log session, the night's register line prints in and its IP and MP stamp gold, and History's new row drops in quietly. The Milestone track draws its new point. A Minor gets a small gold burst and its plate; a Major lights every point in turn and gets a beat past a second (about 1.3s; a tap skips it). The plate holds still while a Milestone is owed and ends on Choose.
- **At the table:** a turn stamps the name in the bar, slides the strip's marker to the actor (.26s, .42s into a new round; in waves a side that starts is ringed in cyan for .5s and its people slide out from the left, all there by .5s, and the marker doesn't cross between cards) and draws the acting row's edge; a round stamps its number; a clock draws its segment (on its block and its line) and stamps *Full*, and its Tonight item flashes gold; the last Next or a Delay brings the Reset's heading under the bar and its parts print in; a new round brightens the chips in turn, one at a time only; a fight that ends stays on its page under **Encounter over**, which stamps, then a line for each person prints in; an exposure count ticks and a step reached prints; a faction's mark slides to the new choice; a closed thread stamps its status; a newer copy of a character counts its numbers; a row going down stamps *Down*, and one marked out fades; the award log prints in on its end page. A hit, Hurt or Heal counts the row's HP (.3s), floats the amount off it and fills or clears its segments (.18s each, all done by .95s); a higher Pain Level flashes, a new Condition prints in, broken armor and a Death Mark stamp. A typed field plays nothing. A GM's beat never bursts: the big moment is the player's.
- **CRANK skims:** each press draws the finished page, then art moves from where it was, once, under a second: your mark slides and your route lights, enemies run the paths they really take, dice land, current runs from the way in, the Trace's new segments flash, a win lights your route and rings the core, a burn shows the hit and floods the board from it. Art moves, what you tap doesn't: buttons, cards and nodes hold still. Magenta is only harm. None under reduced motion, on Undo or on a run coming back (Decision 413). The setup folds the Scores and Play on paper under Start; the paper is two upright, plain pages on a named page of their own (Decision 414).
- **A file reads in:** a character, a table or a pack slotted in prints what it holds under the header for about a second and lands on one line in the toast; any tap or key ends it; a second load, or reduced motion, gets the line alone.
- **Nudge:** a button that becomes the next thing to do rings three times, once a sitting, then holds still. Nothing loops: the Admin dot holds still.

### Tips, toasts and the modal
- **Tip:** Raised Panel, 4px, a 3px cyan left edge, the floating shadow, a mono caps title in cyan, a gold note line when a rule is flagged. It opens on hover, focus or tap, and stays put when pinned.
- **Undo toast:** bottom-centre, a 3px violet left edge, as wide as its words up to 560px and then wrapping, with Undo and × beside them; slides up 8px over .18s. It leaves after six seconds, and waits while the mouse or the keyboard is on it (a touch doesn't hold it).
- **Modal:** a native dialog; Underpass Panel, a 3px violet top edge, the head and foot fixed, only the body scrolls; rises 8px over .16s. Full-screen at ≤640px.
- **Death:** the third mark drains the app to gray and, after about 2.25s, opens one prompt (`openModal({ size: "death" })`) with the character's name, TAG, sessions and date: look around, Home, new character, Undo. The sheet stays gray and usable, and its dialogs are gray; a dead character's Home card is gray and says Dead (Decision 408).
- **What opens (Q10):** one cue, in `--dim` (Ken, PR review; `details.group`'s own ▸ stays `--frame`): a ▸ that turns ▾ when open, on catalog rows (the name is a button, so Tab and Enter reach it), spell cards and the existing folds; a › after a Main tile's label, since a tile opens a popover rather than unfolding. A readout (TOL, SFR) has no border and no button shape. The class is `opens`.
- **Wide modal (Q10):** `openModal({ size: "wide" })` puts `modal-wide` on the one dialog element, `min(1200px, 100vw − 32px)`, for the catalogs; `openModal` and `closeModal` both clear it. The catalogs are a card list below 900px.

### GM mode (a table)
The same instrument, read across the table instead of down one character. Every part below reuses the player's voices and colours; none adds a colour role. Built across U1–U4 and U3 (Decisions 258, 269, 270, 271).

**Headings:**
- **Section heads:** Mono Caps (.74rem, .14em, 500) in Aether Pulse, read, over a 1px Deep Circuit rule. This is the sheet's `.sect`, per the Mono Caps Rule.
- **Sub-heads:** the same label in Overcast Steel with no rule.
- **A record's name** inside a page (a player, a crew, a site) is the Title voice (display face, 1.15rem, 600). The page's own name is the step title.

**The bar and Tonight:**
- **The bar** is a sticky row under the header on the ground colour, with a 1px Deep Circuit rule beneath it. It holds the page's way out first (Back, or Done in Edit), then Add to <encounter>. It scrolls sideways and never wraps. A running encounter's bar is its own: it wraps, and holds the turn strip.
- **Tonight** shares the bar while a fight runs or a session is open. It's one line of jump chips (14px radius, 1px Deep Circuit line, .74rem): round and actor, the current thread, a clock near full, who's down.
  - Numerals in a chip are Oxanium, the actor is cyan, and a downed row is magenta (read).
  - *Unexported* is a Mono Caps chip in Overcast Steel.
  - A chip shrinks and cuts with an ellipsis rather than scroll. Below 768px only the lead chip and Unexported are drawn.
  - Hover or focus turns a chip's line Aether Pulse, lit.

**The encounter:**
- **The encounter row** is an Underpass Panel card (6px radius, 1px line) with a 4px left edge in the frame colour.
  - **The acting row:** its edge turns cyan, its fill steps up to Raised Panel, and it carries a **Now** tag in cyan Mono Caps.
  - **A row that's out** fades to 65%.
  - **HP** is the row's one big number: Oxanium 1.3rem, 600, tabular, green, magenta (read) when down. Under it sits the sheet's Health Level track in miniature (`hl-mini`: 8px segments, 2px radius, magenta wash for damage, dashed and hatched where Massive damage took a level). It's read-only.
  - **Hit and Heal** are the row's pair of buttons. Everything else is under More, grouped Play, Setup and Remove, with Mono Caps group labels; Remove is set apart by a rule.
- **The sheet's encounter panel** keeps Round and End encounter in its sticky head, and Turn Reset and Take a hit in a bar pinned to its foot: the one highlighted button there is a due Turn Reset. A running chrome part has a 3px cyan edge and bold words, so it reads without colour. From 640px of panel it is two columns, the reading order unchanged.
- **The encounter's Hit panel** opens inside the row and reads top to bottom: the fields, what the hit can cause and its check, then a foot with the live result, Cancel and Apply, pinned to the bottom of the screen while the form runs past it. Room is kept for the check, the result and a seat's PROT roll, so typing moves nothing. A check nobody has answered is a button in the foot. Kind and Armor-piercing are form toggles, and Kind stays one row.

**The dossier (Decision 271):** a record opens to read. It is a member, a place, a faction or a session; a thread or a note reads the same way in place.
- **The name and Edit:** the name, with a small **Edit** button on its row. Under it, one summary line in Inter at full text colour.
- **Prose fields:** labelled in Mono Caps (Overcast Steel) with Inter prose under each label. An empty field isn't drawn at all, not even as a dash.
- **Their line:** a quote set off by a 2px Aether Pulse rule at the left. It has no quote marks and no italic.
- **Clocks:** clock lines. Each is a name, an Oxanium "4 of 6" (or *Full*), a box for each segment (12px, filled in cyan), and − / + steppers (44px wide).
- **The stat block:** readouts.
- **The rest:** anything else is labelled lines and `.tag.plain` tags, plain words with no tip underline.
- **Edit and Done:** **Edit** swaps the page for its form, and the bar's way out becomes **Done** (a small primary button). Delete exists only in the form.

**Lists and records:**
- **Notes and threads:** a list of titles. A note opens in place, one at a time, and its card's line turns Aether Pulse while open. A thread's **Make current** is a small toggle that reads **Current**, pressed, when on.
- **Seat readouts (Players):** a Mono Caps key in Overcast Steel over a mono value. A seat's HP is Oxanium (1.1rem, green, magenta (read) when down). SAN, Luck and Çredits are still one dim line: a known gap, and a lead for the order after U5.
- **Add sits below what it adds to**, except Cast's quick-add, which leads its tab.

**The Read-First Rule.** A GM record is read before it's edited. The page a GM lands on has no field except the night's own controls: a clock's − and +, Make current, a session's Who, Hours, Open a thread and Close out. Everything else is one **Edit** away. A new record page reads first too.

## Do's and Don'ts

### Do:
- **Do** use the tokens (`--cyan`, `--magenta`, …), never the hex, so the light theme's fold happens.
- **Do** give every new number the colour of what it is — gold for anything spent, green for health, cyan for a plain value, magenta only for harm.
- **Do** label fields and sections in Mono Caps: Roboto Mono, uppercase, .12em or more, Overcast Steel.
- **Do** frame every surface with one 1px Deep Circuit line and change the line's colour for state.
- **Do** keep motion short (.15–.35s, ease-out) and state-driven, and turn every animation off under `prefers-reduced-motion`.
- **Do** focus every control with the 2px Static Cyan outline.
- **Do** keep text on a violet or Deep Circuit fill `--on-accent` (white) in both themes.
- **Do** open a GM record to read and keep its fields behind **Edit**. A dossier draws only what's filled in.
- **Do** give a GM card grid its band's column count (1 / 2 / 3 at <700 / 700–1279 / ≥1280px), never an auto-fill count that jumps with the width.

### Don't:
- **Don't** use neon as decoration: no glowing headers, gradient text, neon borders on resting surfaces, or colour that means nothing.
- **Don't** reach for generic cyberpunk: glitch, scanlines, chromatic aberration, terminal green, Matrix rain.
- **Don't** reach for fantasy parchment: scrolls, paper texture, ornament, blackletter — not even on the Magic tab.
- **Don't** drift toward a SaaS dashboard: big rounded cards, soft pastel gradients, friendly illustration, radii past 8px.
- **Don't** put a shadow on a surface at rest; shadows are for things that float.
- **Don't** use Neon Veil for anything good, or Ghostly Green for anything spent.
- **Don't** set big numbers in Inter or prose in the display face.
- **Don't** use a raw neon as text in the light theme; it fails contrast. The fold exists for this.
