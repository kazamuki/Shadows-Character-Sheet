# Work order WN1: What's new, sorted by area with a chip for each kind of change

**Plan:** none. A one-session order that stands on its own (WN for What's new).
**Source:** Ken, 2026-12-23: "it is a huge list coming up and I think we could categorize it"; by area ("Character Creation,
the Sheet, GM Mode") and type ("Enhancement", "new feature", "visual update"). Then, on Claude's suggestion of a fourth type
for fixes: "the 'types' (and good catch on fixes) should be chips that are colored, maybe even an icon", "blue with star for
new", "red with bug icon for fixes", "paint pallet and gold for look and feel", green for improvements; "at a glance someone
can tell the types of updates to expect". Claude proposed the up arrow for improvements, the counts beside the version,
**Unread** for the release tag, and plain lists for older releases, showed Ken a mockup, and Ken said "Draft it".

**Status:** **built 2026-12-23** (Decision 377, app 0.112.0). Drafted 2026-12-23 by Claude (Opus). **Approved by Ken
2026-12-23**, answering §4: "WNQ2: I think you can just say 'Shadows Character app' rather than 'everywhere'? I agree with the
other defaults". That includes §9's short text (WNQ1). **Ready to build** once this order is on `main`.
**Branch:** cut from `origin/main`. PR to `main`. Ships on.
**Cadence:** the three-session loop in [`../../WORK-ORDERS.md`](../../WORK-ORDERS.md): **WN1 build** (Sonnet), then a fresh
**WN1 review** (Opus).
**Beside other work:** build it before TM3 and WZ1, so their changelog lines land in the new shape. Any PR that adds a line to
`CHANGELOG.md` while this is open conflicts with it; whichever merges second puts its line under its area and type.

**Pre-flight:** 2026-12-23 at `dd5a937`. §8 and §9 were built as a throwaway prototype and measured in Chromium, then removed.

1. **Eight of the unreleased lines are in the wrong place today.** The release has 41 loose lines and one under GM mode, but the
   turn strip (4), the hit form (2) and the hit's motion (2) are GM mode's too.
2. **The parser refuses a `####` heading today** ("has no in-app rendering"). It must learn one shape, not any.
3. **Older releases don't move.** With the prototype, the other 72 releases came out byte for byte the same.
4. **No existing test breaks.** `docs`, `build`, `voice`, `hostile`, `smoke-roster`, `smoke-sheet-help-panel` and
   `smoke-table-keys` all pass on the prototype, the generated notes included.
5. **It fits.** At 1300, 390 and 360, in both themes: nothing scrolls sideways, no chip is clipped, no page errors. The
   summary is one line at 1300 (26px) and three on a phone (67px).
6. **The chip colors read.** On the window's own ground (`--panel`), New, Improved, Look and feel and Fixed measure 8.17, 7.72,
   10.36 and 7.55 to 1 in the dark theme, and 9.84, 9.38, 10.01 and 7.07 in the light one. AA asks for 4.5.
7. **The palette can't do this alone.** The light theme folds `--green` and `--cyan` to one blue, and `--gold` and `--magenta`
   to one violet (Decision 90), so two pairs of chips would match. There is no red in it at all.
8. **Sorting alone doesn't shorten it.** Merged with every fact kept, the release went from 42 lines to 31, but from 1,314 words
   only to 1,285. §9's text is 27 lines and about 650 words (WNQ1).
9. **The prototype's parser let two bad shapes through**: a last type with nothing under it, and a release with both loose lines and
   typed ones. §8 refuses both, and §10 tests them.

**Carried over** from EN5's review: list the tests that pass *without testing anything* after a change, not only the ones that
fail. Here that's `docs.test`'s `#### Deeper` case: it still throws, but only because its heading sits outside an area. Keep it,
and add §10's cases for one inside an area.

## 1. Goal and Done when

A player opening What's new sees how many new, improved, look and feel and fixed changes a release has, finds the part of the app
they use, and can tell what kind of change each line is.

- The current release shows a count of each type beside its version, and a type with none isn't shown.
- Its lines sit under **The Sheet**, **Character Creation**, **GM Mode** and **Shadows Character App**, each with a chip: an icon and a word.
- The four chips are told apart by word and icon, and by color in both themes.
- Releases up to 0.99.0 look as they do today.
- The GitHub Release's notes show the same areas and types as headings.

## 2. Tier, versions, numbers

**Rule or shape**: the changelog's shape, the generated file's shape and how a player reads it all change.

- **App:** the next minor on `origin/main` (0.112.0 today). `npm run bump` renames the `[Unreleased]` heading.
- Game data, character, table, pack and ruleset versions don't move.
- **Decision N**, the next free number when it's built (377 today).

## 3. The decision, drafted in full

```
N. **A release's notes are sorted by area, and each line has a chip saying what kind of change it is.**
     *2026-12-23 · Ken + Claude · Touches: What's new, CHANGELOG, changelog.mjs, SHADOWS_CHANGELOG, whatsNewHtml, wn-group, wn-new, Unread, chip colors, --cl-new, --cl-improved, --cl-look, --cl-fixed, light theme, Lucide icons, release notes, Decision 90, Decision 123, WN1*
     - **Decided:** after 0.99.0, a release's lines sit under an area (The Sheet, Character Creation, GM Mode, Shadows Character App) and a
       type (New, Improved, Look and feel, Fixed), in those orders. In the app each line has its type's chip, an icon and a
       word, and the release's summary counts each type. The tag on a release you haven't opened reads Unread. Older
       releases keep their plain lists.
     - **Why:** Ken, on the longest list yet: areas and types "will help someone parsing a massive update", and with chips "at
       a glance someone can tell the types of updates to expect". New was the release tag's word, and is a type's now.
     - **Rejected:**
       - Type headings in the window: three levels of heading, and no glance at a line's kind.
       - The palette's own tokens: the light theme folds four of them into two colors (90), and there's no red.
       - Icons alone: nobody would know what they mean, and color can't be the only sign.
       - Re-sorting older releases: their lines are the record of what shipped.
       - A filter by type: a release this size is read once.
     - **Replaces:** nothing. Extends 123. Adds four colors of its own beside 90's folded tokens.
     - **Revisit if:** a release has a change none of the four types fits, or the chips' colors are wanted elsewhere.
     - **Built:** app X.Y.Z, PR, log entry.
```

## 4. Questions for Ken, answered 2026-12-23

WNQ1, WNQ3 and WNQ4: **Default**. WNQ2: a fourth area, yes, named **Shadows Character App** in Ken's words (it was drafted as
"everywhere"), with a capital A to match the other headings.

| # | Question | Default |
|---|---|---|
| WNQ1 | **How short?** §9's text cuts the release to about half its words. What it drops is listed under it. The alternative keeps every fact in 31 lines and barely shortens it. | Short, as in §9 |
| WNQ2 | **A fourth area.** Some changes are the whole app's (this one, Home, the footer), and none of Ken's three fits. | **Shadows Character App**, last, and only when a release needs it |
| WNQ3 | **The order of areas.** The Sheet first, since it's what most players open; or Character Creation first, the order a character is made in. | The Sheet, Character Creation, GM Mode, then the fourth |
| WNQ4 | **The type names.** Ken's were "Enhancement", "New feature" and "Visual update". The mockup's are shorter, to fit a chip. | New, Improved, Look and feel, Fixed |

## 5. The assumption sweep

Every reader of `CHANGELOG.md`, `SHADOWS_CHANGELOG`, `groups` and the `wn-` classes, by grep over `tests`, `tools`, `src`,
`.github`, `.claude`, `CLAUDE.md` and `docs/VOICE-APP.md`.

| What | Where | Today | After |
|---|---|---|---|
| The parser | `tools/changelog.mjs`, `parseChangelog` | `###` starts a group; `####` throws | `####` inside a group sets a type, by §8's rules |
| The generated data | `src/data/shadows-changelog.js` | `groups: [{ title, items }]` | A typed group also has `types`, as long as `items`. `items` stays a list of strings, so every reader still works |
| The window | `app.js:430`, `whatsNewHtml` | Draws groups as a title and a list | Draws a typed group with chips, and the counts in the summary |
| The release tag | `app.js:441`, `.wn-new` | "New" | "Unread". The class keeps its name: `smoke-roster` finds it by that |
| The home line | `app.js`, `whatsNewHomeHtml` | Version only | Unchanged |
| The release body | `release.mjs`, `section` and `notes` | Prints the section's markdown | Unchanged. GitHub draws the `####` lines as headings |
| Bump and prep | `release.mjs`, `bump`, `prep` | Rename the first `[Unreleased]` heading | Unchanged. A new empty heading is allowed (§8) |
| Launch lines | `build.test.mjs:390` | Needs `- **Start an encounter.**` at the start of a line | §9 keeps it word for word |
| Group titles | `smoke-roster.test.mjs`, "a returning player" | Each `.wn-group` is followed by its list, with as many `li` as `items` | Holds. The list must stay the title's next element |
| The voice test | `voice.test.mjs:80` | Reads the open window, and needs 2,000 characters | Reads the chips' words and counts too |
| The icon set | `shadows-icons.js`, `ui` | 24 Lucide icons | Four more, `cl_` keys |
| Focus | `smoke-table-keys.test.mjs`, `phone-check.mjs:780` | What's new closes back to ⋮ | Unchanged |
| The procedure | `CLAUDE.md`, *The changelog, in detail*; `close-the-session`, "Lines under that heading" | "Lines go under `[Unreleased]`" | Under its area and type (§14) |

## 6. Read first

`CLAUDE.md`: *Hard constraints* 1, 3 and 9, *Change tiers*, *What to run, and when*. SCHEMA Decisions 90 and 123.
`tools/changelog.mjs` whole. `src/ui/app.js` from `SEEN_KEY` to `whatsNewHomeHtml`. `src/styles/shadows.css`: both `:root`
blocks and the `.wn-` rules. `tests/docs.test.mjs`, the two release-notes tests.

## 7. Out of scope

- Re-sorting or rewording any release up to 0.99.0.
- A filter, a search, or folding an area shut.
- The home screen's line, the footer, and opening the window by itself (Decision 123 says never).
- Using the chip colors anywhere else.
- Cutting the release, and what counts as version 1.0. Both are Ken's, separately.

## 8. The shapes

**The markdown.** Under a release: optional intro paragraphs, then areas, then types, then lines.

```
## [Unreleased] — app X.Y.Z

One sentence on the big things.

### The Sheet

#### New

- **Start an encounter.** …

#### Fixed

- …
```

**`tools/changelog.mjs`** exports `AREAS` (the four titles, in order) and `TYPES` (`"New":"new"`, `"Improved":"improved"`,
`"Look and feel":"look"`, `"Fixed":"fixed"`, in order).

**The data.** A group with types is `{ title, items: [string…], types: [key…] }`, one key per item. A group without them has no
`types` key, so older releases generate as they always did.

**What the parser refuses**, each with the release and the heading or area in its message. A release is *typed* once any `####`
is in it.

| Input | |
|---|---|
| A `####` line outside an area | Throws, as today ("no in-app rendering") |
| A `####` name that isn't one of the four | Throws |
| Types out of order, or the same one twice in an area | Throws |
| A type with no lines, first, middle **or last** | Throws |
| In a typed release: a line outside an area, or an area with a line outside a type | Throws |
| In a typed release: an area that isn't one of the four, out of order or twice | Throws |
| A release with no `####` at all, or an empty `[Unreleased]` | Parses as today |

**Every release after 0.99.0 must be typed**, or have no lines yet. That is a rule about our file, not about the shape, so it's a
test in `docs.test.mjs` and not in the parser: the parser's own tests use an untyped 9.9.9.

**In the app**, a type the window doesn't know draws its line with no chip, and isn't counted. Nothing throws.

## 9. The UI

**The chip.** Icon, then word, in the chip's color, with a 1px border of the same color and no fill. The icon is
`aria-hidden`; the word is real text, read before the line.

| Type | Key | Lucide 1.70.0 icon | `ui` key | Dark | Light |
|---|---|---|---|---|---|
| New | `new` | `star` | `cl_new` | `#8DB8FF` | `#0C447C` |
| Improved | `improved` | `circle-arrow-up` | `cl_improved` | `#71C388` | `#27500A` |
| Look and feel | `look` | `palette` | `cl_look` | `#F2C94C` | `#633806` |
| Fixed | `fixed` | `bug` | `cl_fixed` | `#FF9090` | `#A32D2D` |

The colors are tokens, `--cl-new`, `--cl-improved`, `--cl-look` and `--cl-fixed`, one value in each `:root` block. The icons keep
the file's frame (24×24, `stroke="currentColor"`, no `width` or `height`).

**A line.** The chip sits in a column of its own at the left, as wide as its words, so the text lines up down the page. At 560px
and under it sits above its line. No bullets in a typed list.

**The summary.** Version, date, **Unread** if it applies, then the counts: icon, number and the type's name in lower case ("11
new", "4 look and feel"), in type order, none for a type with no lines. They wrap on a phone. A folded release shows them too.

**Three lines below changed after review** (What's new, the turn strip, the phone bar): Ken's text is in [PR 529's comment](https://github.com/kazamuki/Shadows-Character-Sheet/pull/529#issuecomment-8007833680), and `CHANGELOG.md` has it. The block below is the text as first approved.

**The release's text**, for a voice pass. It replaces everything under `[Unreleased]`. Lines that landed after `dd5a937` are
kept, and put under their area and type.

```
Encounters run on your sheet, chrome works from the first install to the last System Failure, and a GM's fight has a turn strip.

### The Sheet

#### New

- **Start an encounter.** A fight gets its own panel: the round, Turn Reset, your resources, your attacks and your Conditions in one place. Conditions with a set number of rounds count themselves down.
- **Limited uses.** Anything you get once a fight, a scene or a session is counted, and comes back when it should.
- **End it in one go.** What's running switches off unless you keep it, and one Undo takes it all back. A wrap-up shows what the fight cost, and stays in the Activity Log.
- **Install chrome.** Loadout's new Cybernetics section takes an NCI, Frames with their Mods, and parts of your own. If your body can't take chrome, it says why.
- **The Body Shop.** Buy cyberware from a catalog of 93 parts, each with its numbers, where it fits and what it does.
- **Run your chrome.** With an NCI, Main's Chrome card switches systems on and off and shows the round's draw against your TOL. Turn Reset bills it, and every point past your TOL is Exhaustion.
- **Chrome changes your numbers.** A working part can raise your stats, and TOL and WILL rise with the stats that feed them. Claws, fists and arm cannons show with your attacks on Main.
- **When chrome fails.** The sheet walks you through overdraw, Aux, System Failure and EM pulses. It names each check, puts the Conditions on and counts them down.
- **Chrome costs Sanity.** Each part lowers your Maximum SAN while it's in. Take it out and the ceiling comes back, or buy it back on Progression at 5 IP a point.
- **Look after your chrome.** Loadout's Maintenance shows the check and what changes it. Skip it and you risk Rejection. Both rules are still being tried out.

#### Improved

- **TOL reads one way everywhere**: the number is what you have left. **Gain Exhaustion** takes it down and **Rest 1 hour** gives a point back.
- **Nine Lives and Unfazed** are offered right where you mark the check. Nine Lives is a free pass at zero, nine times in your life.
- **Help knows encounters and chrome.** Their terms are in Help's Vocab, in the book's words.

#### Look and feel

- On a small phone, your vitals fit under the tabs even when you're down.

#### Fixed

- Type a note or a number on the sheet and press straight on to the next button, and the press counts. In Rest, Focused Healing and Recover, one press of Apply is enough.
- An open Condition stays the one you opened when another clears or you press Undo.
- Under 50 SAN, Main's Sanity card no longer breaks apart.
- The Interpreter no longer says an NCI adds to your Energy: it's your TOL.

### Character Creation

#### Fixed

- Choosing a step from the list opens it at the top, not partway down the page.
- An unfinished Cyborg's Archetype step no longer shows a "Not settled yet" panel. The Cyborg is retired, and chrome is gear now.

### GM Mode

#### New

- **A running fight has a turn strip**: everyone in order, who's up, who's gone and who's hurt, always on screen. Tap a name to jump to them.

#### Improved

- **Hitting someone in a fight reads top to bottom**: fill in the hit, see what it does, then Apply. Nothing jumps while you type.

#### Look and feel

- **A hit in a fight shows**: HP counts down, the amount floats off, and their name flashes on the turn strip.
- **On a phone, the fight's bar is one line**, and End the encounter is at the foot of the page.

#### Fixed

- Type in an encounter row and press straight on to the next button, and the press counts.
- The bar at the top of a running fight stays put instead of jumping.

### Shadows Character App

#### Look and feel

- **What's new is easier to read.** Each release is sorted by where you'll see the change, and every line says what kind of change it is.
```

**What the short text leaves out** (WNQ1). All of it is on the sheet or in Help:

- Encounters: that Main's Chrome, TOL and SFR cards open the panel; the Nanomed Kit healing a round at a time; that using a power
  pays its SFR; the armor wear and dose questions at the end; that logging a session ends an open encounter.
- Chrome: the NCI classes, the Enforcer's starting NCI, one of each Mod to a limb, new parts drawing double until they're
  integrated, a part's own stat or Skill bonus, EMS, the half cost of a restorative Frame, Cyber-Prophetical, Cyber Psion, and what
  brings on Rejection.
- TOL: Slow Tide's two hours, and which cards have the buttons.
- Help: the names of the 13 terms.
- GM mode: the Condition mark on a name, the strip going to someone off its edge, Enter in PROT roll, and a row's HP staying in
  view.

## 10. Worked examples, as named tests

Written first, and shown failing on `main`.

| File | Test | It pins |
|---|---|---|
| `docs.test.mjs` | `WN1: a release's #### types give each line a type, and items stay plain strings` | `### GM Mode`, `#### New` with a, `#### Fixed` with b and c, gives `items` a, b, c and `types` new, fixed, fixed |
| `docs.test.mjs` | `WN1: the parser refuses a release sorted halfway` | One case for each "Throws" row in §8, the empty last type and the loose line included |
| `docs.test.mjs` | `WN1: every release after 0.99.0 is sorted by area and type` | The real `CHANGELOG.md` |
| `smoke-roster.test.mjs` | `What's new: a sorted release has a chip on each line and counts them in its summary` | Chips against the data's `types`, line by line; the counts against a count of the data; no chip or count in an older release |
| `smoke-roster.test.mjs` | `What's new: a release you haven't opened is tagged Unread` | The tag's text |
| `build.test.mjs` | `WN1: the four chip colors read at 4.5:1 on the window's ground in both themes, and no two match` | The tokens against `--panel`, by the W7 test's own arithmetic |

## 11. Tests beyond the examples

- **Hostile:** a group whose `types` is shorter than its `items`, or holds a key the window doesn't know, draws every line and
  throws nothing.
- **Older releases:** the builder diffs the generated file against `main`'s for every release up to 0.99.0. The pre-flight found
  no difference in 72.
- **Mutation-test:** drop the empty-last-type check; drop the loose-line check; give two chips one color in the light theme; move
  one line of the changelog out of its type.
- **Voice:** `voice.test.mjs` reads the window. A changelog line is player voice.

## 12. Steps

1. §10's `docs.test` cases, failing. The parser. Then `docs.test`.
2. `CHANGELOG.md` takes §9's text as Ken approved it, then `npm run bump` and `npm run changelog`. Diff the older releases.
3. The icons, the tokens and `build.test`'s color test.
4. The window, its styles and the two `smoke-roster` tests.
5. `CLAUDE.md` and the `close-the-session` skill (§14).
6. In the dev preview, at 1300, 390 and 360, both themes: open What's new from Home, the ⋮ menu and the footer. Paste the
   metrics from the pre-flight's item 5 into the PR, with a screenshot of each theme.
7. `node tools/release.mjs notes` prints the sorted section. Paste its first 20 lines.
8. What `CLAUDE.md`, *What to run, and when* asks for before a push, `phone-check` included.

## 13. Stop and ask

- A line on `main` that fits none of the areas or types.
- An existing test fails that isn't about the version number.
- An older release's generated notes change.
- Any wish to reword a line Ken approved.

**Not a stop:** the version literals the bump moves; new lines on `main` that fit; a line number here that has moved.

## 14. Close-out

*Rule or shape*: `close-the-session`'s items for the tier. Decision N with its INDEX §3 line under 123's topic. This order moves
to `plans/archive/`, with its INDEX row and STATE row.

**`CLAUDE.md`, *The changelog, in detail*** gains, after its first sentence:

> Each line goes under its area (`### The Sheet`, `### Character Creation`, `### GM Mode`, `### Shadows Character App`) and its type
> (`#### New`, `#### Improved`, `#### Look and feel`, `#### Fixed`), in those orders, in one or two sentences (Decision N).
> **New** is something the app couldn't do; **Improved**, something it now does better; **Look and feel**, how it looks or
> moves; **Fixed**, something that was wrong.

`close-the-session`'s "Lines under that heading" item says "under its area and type".

**The same docs commit fixes EN5's slip:** EN5 part two's log entry and `shipped.md` row say the app went from 0.109.0 to
0.111.0. HF1 merged first, so it's 0.110.0 to 0.111.0.

**PR title:** `feat(ui): What's new sorted by area and type, with chips (Decision N, WN1)`

**Review checklist**

- §9's text is in `CHANGELOG.md` as Ken approved it, and every line that landed since is there too.
- Each of the 42 lines on `main` at `dd5a937` is in the text, merged into a line, or in the "leaves out" list.
- Every fact in the short text is true of the app, not only shorter.
- §8's table, row by row, against the parser.
- The chips in both themes, at the three widths. With color taken away, the types can still be told apart.
- A screen reader hears the type before the line, and the counts as words.
- Releases up to 0.99.0 are unchanged, in the data and in the window.

## 15. Handing it over

The two prompts in `WORK-ORDERS.md`, with this order's path. Its traps:

- **Flushing.** The parser holds a line until the next one closes it. Set a line's type when it's flushed, from the type it was
  read under, and flush before the type changes.
- **The empty last type** has no heading after it to catch it. Check at the end of the area and of the release.
- **`.wn-group`'s next element must be its list.** `smoke-roster` reads it that way.
- **Don't fix `items` into objects.** Strings are what every reader and every older release has.
- **The launch line.** `build.test` needs `- **Start an encounter.**` exactly.
- **A bash heredoc drops backslashes.** Edit the parser's regexes in the file.
