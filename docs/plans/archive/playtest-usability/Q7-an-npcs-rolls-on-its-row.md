# Work order Q7 — An NPC's rolls on its row, and the first table's bugs

**Plan:** [playtest-usability](../playtest-usability.md), session Q7. Findings **PT11**, **PT12** and **PT13's GM-mode
half** of [the 2026-12-03 audit](../../../audits/2026-12-03_playtest-usability-audit.md). Mid-fight, no row says what an
NPC rolls. A first table also hits five small bugs, and GM mode's HP and damage verbs disagree with the sheet's.

**Status:** drafted 2026-12-07 by Claude (Opus), Q6's reviewer, at the conductor's request. **Approved by Ken 2026-12-07**, in the conductor's session: the shape, the split tier and Decision N ("Approve the
shape"), and QQ36–QQ40 (§4) all **Default** ("Best attack + next two", "Jot and ? into ⋮; fix wizard", "Hurt").
**Branch:** the builder's own, cut from `main` once this order has merged.
**Runs beside:** nothing. Ken works the plan in order (QQ3). Q8 (quick stats from the fight) follows on the same
rows, so this order keeps the row's new line to what a block already stores.
**Impeccable:** `layout` (the row's line, the 375px header) and `harden` (the bugs).
**Tier:** **split, by the plan's own condition.** The plan said "Fix, unless the pre-flight finds the row's contents are
a decision (188, 192)". They are. Decision 269 says what a row reads and which buttons are its own (Hit and Heal,
**Take** where it can't be hit), and 192 says what the active row lists. So the row's rolls and the raw-damage verb are
choices someone could make otherwise. **They are *Rule or shape* (light): one decision, N, superseding 269 in part.**
Everything else (the date, Add to's whole title, Find's order, the toast, the 375px header, HP's tone) is *Fix*.

**The shape, in one paragraph, for Ken.** Every encounter row with a stat block (a cast member's or a Codex entry's)
gains one line under its health. That line lists the block's best attack skill and its next two skills by total, as the
block prints them ("Handguns 11 · Intimidation 12 · Streetwise 11"). The line shows whether the fight is planned,
running or ended, on every row, not only the active one. A row with no block (a typed name, a PC) has no line. Q8
gives those rows a block. Which skills count as attacks comes from the data, from a new `attack: true` on the eight
attack skills, never from a list in code. The row's name looks like the link it is, and following it to a cast
member lands on the stat block, not the top of the page. A row's raw-damage button, **Take** today, becomes **Hurt**, the
sheet's word, so "Take" means the full hit in both places. No table schema move: the line is computed from the block,
never stored.

**Carried over from Q6** (PR #443):
- *The order's misses.*
  - **The fit budget was probed only at the easy case.** Q6 measured an unhurt caster, and its §13 stop fired in
    review: hurt and Helpless, the strip needed 432px of 346. **This order probes every width row at its worst case**
    (the longest name, the most skills, the widest encounter title), **at 375 as well as 390** (§ Pre-flight, §11).
  - **Two defaults contradicted each other.** QQ32's "the bar keeps SFR" and QQ34's "SFR in the strip" couldn't both
    hold. **This order's questions were cross-read against each other** (§4's last line).
- *The build's lessons.*
  - **A guard that passes on the case nobody worried about is decoration.** phone-check's "widest strip" row seeded
    the easy case, and its sideways check read an element that never scrolls. Every new phone-check row here seeds
    the worst case and is shown failing on `main` (§11).
  - **The wizard's name is cut at 375**, and Q6 exempted the wizard below 390 rather than fix it. That is the same
    `.brand` rule this order fixes for a table (PT12). QQ39 asks whether Q7 takes it.
  - **Check that CI ran.** GitHub ran no Actions on Q6's last two pushes or on its merge. The release workflow was the
    gate. Before reporting a push green, the builder checks the PR's checks list, not just its local verify (§12).
- *Ken's answers during Q6.* "**Shorter strip pills**": a shorter word beats a sideways scroll that hides a pill. This
  order's row line takes that rule (§9: it wraps, it never scrolls sideways). And **the release rode on the order's
  PR** as its last commit, after "Ready to merge". The next release is Ken's call again, so this order adds its lines
  under a fresh `[Unreleased]` and releases nothing.

**Pre-flight:**
- **The commit is `e6dafa5`.** It is `main` after #443: app **0.89.0**, released 2026-12-07. CHANGELOG has **no**
  `[Unreleased]` heading (`release:prep` dated it). `npm run bump` adds one. Last decision **335**, last question
  **QQ35**.
- **Probes on `e6dafa5`**, in the dev preview with `samples/dead-air.shadows-table.json` seeded under its own id:
  - **The rows.** `encRowHtml` (`gm.js:4134`) draws the head (name, PC/Cast/Codex tag, CS, Awareness), the health
    sentence (`encHealthHtml`, `:3941`), the Health Level segments, the armor line, a PC's fields and, on the active
    row only, its traits (`encTraitsHtml`, `:3980`, Decision 192). No row names a skill. The sample's running
    encounter, *Achterberg's clinic, moonrise*, has three PCs, a cast member and three Codex entries, each with a
    block. Lt. Caz Ibarra's block lists Handguns 11, Intimidation 12, Streetwise 11, Tactics 9 and Dodge 9.
  - **The block stores no attack.** `_block` keeps `skills: [{ skill, name, total }]`, armor and gear as text lines,
    and traits (Decision 175). Gear is prose ("Custom .45 with a silver-chased slide"), with no damage. **The roll is
    a skill total**, and the data doesn't say which skills are attacks. `category: "combat"` holds archery,
    beam-weapons, combat-sense, dodge, handguns, heavy-weapons, martial-arts, melee, rifles, smgs and tactics, and
    three of those (Combat Sense, Dodge, Tactics) aren't attacks.
  - **`encounterView`** (`engine.js:11111`) reads each row's block with `_rowBlock` and already derives `traits` and
    `awareness` from it (`:11150`–`:11156`). The rolls belong there, beside them.
  - **The name.** A cast row's name is `<button class="cast-open enc-name" data-eopencast>`. `.cast-open`
    (`shadows.css:1653`) is plain `--text` with no underline, cyan only on `:hover`, so on touch nothing says it opens.
    `data-eopencast` (`gm.js:4640`) sets `S.castOpen`, calls `scrollPageTop()` and focuses `[data-cback]`. In the
    sample, Ibarra's "Stat block" heading (`castReadHtml`, `gm.js:3718`) sits 2–3 screens down at 375.
  - **The date.** `encounterTitle` (`engine.js:10144`) slices `created` (UTC) to ten characters. An encounter made at
    17:30 local on 2026-12-07 (01:30Z on the 8th) reads **"Encounter 2026-12-08"**, while `Engine.localDay` of the
    same instant says 2026-12-07 (run with node in this machine's zone).
  - **Add to.** `encAddText` (`gm.js:3894`) is "Add to encounter: <title>", and in a `.tbl-bar` the button is capped
    at `max-width:13rem` with an ellipsis (`shadows.css:1496`). In the sample: "Add to encounter: Achterberg's c…".
  - **Find.** `tableSearch` (`engine.js:8897`) returns hits in kind order (cast, sessions, lines, threads, notes,
    encounters, places, factions, clocks, seats), and `findResultsHtml` (`gm.js:878`) groups them in `FIND_KINDS`'
    order. "Achterberg" returns nine hits. The **place** *Achterberg's Clinic*, whose name matches, is eighth, under
    a session journal and three lines. The encounter *Achterberg's clinic, moonrise* is seventh.
  - **The toast.** `encAddPress` (`gm.js:3910`) calls `notice("… is in a new encounter, <title>.")`. `notice`
    (`shared.js:1124`) is text only, so nothing opens the encounter it made.
  - **375px.** The table header's `.brand` is **66px** wide for "Shadows // Dead Air" (`scrollWidth` 111): the
    `.pre` prefix is hidden below 480px, and "Dead Air" still clips. `.hdr-actions` takes 207px (Find, Jot, ?, ⋮), and
    the theme toggle 30. Header 94px. The wizard at 375 cuts "Mara Voss" the same way (Q6's phone-check exemption,
    `phone-check.mjs`'s `mustFit`).
  - **HP's tone.** `.enc-hp` (`shadows.css:1798`) and `.seat-hp` (`:2092`) are `--green` until Down. Q4's `hpTone(pain,
    hs)` (`shared.js:472`) and DESIGN.md's *HP's tone* line already name them as Q7's.
  - **Verbs.** A row says **Hit** (the full hit, `data-ehit`), **Heal**, and **Take** (`data-edmg="…|1"`, raw damage:
    "HP taken"), as the lead where a row can't be hit and under More otherwise. The sheet says **Hurt 1** for raw
    damage and **Take a hit** for the full hit. So GM mode's "Take" is raw, and the sheet's "Take" is the full hit,
    the opposite. "Take X" is also a rules term (`takeX` in the data). GM help (`shadows-data.js:5605`) names only
    **Hit** and **Heal**.
- **The ledger, searched** by name for the encounter row, `encRowHtml`, `encounterView`, `.enc-name`, `cast-open`,
  `encTraitsHtml`, the stat block, `_block`, `encounterTitle`, `localDay`, `encAddText`, `.tbl-bar`, `tableSearch`,
  `FIND_KINDS`, `notice`, the toast, `.brand`, `.pre`, `.hdr-actions`, `.enc-hp`, `.seat-hp`, `hpTone`, Hit, Take,
  Heal, Hurt, and the help's `for` lines:
  - **175** (a block stores what the Codex prints, `Engine.npc` derives): read. The rolls are a derived view of
    `skills`, stored nowhere.
  - **188** (a row is a PC, a cast member or an entry with its own block): read. The rolls read the row's own block
    (`_rowBlock`), so a Codex entry's copy and a cast member's live block both work.
  - **192** (what a hit asks, and the active row lists its traits by name): **extended, not superseded**. The
    traits stay on the active row. The rolls are a new line on every row with a block.
  - **269** (the row reads like the sheet's Health readout; its own buttons are Hit and Heal, **Take** where it can't
    be hit; Add to reads "Add to encounter: <title>"): **superseded in part**. A row's Take becomes QQ40's verb, and a
    row with a block gains its rolls line. Add to's words stand. Only the CSS cap that cut the title goes, a fix.
  - **190**, **211** (Add to's place and target): unchanged.
  - **270** (More grouped as Play, Setup and Remove): read. The verb moves inside More's Play group as it is.
  - **208**, **243**, **330** (Find): extended. Ranking is new; what Find matches is unchanged.
  - **212** (a press that records an entry keeps its Undo, and the notice is the toast's words): read. The toast's Open
    has to coexist with Undo (§9).
  - **140**, **208** (the header's rows; a table's row one also holds Find and Jot): read. Below 480px Find and Jot
    give the name room (QQ38).
  - **258** (a table's frame, Add to in a bar): read.
  - **257** (a seat in a fight): read. A claimed PC row has no block, and so no rolls line. Its numbers are the
    character's.
  - **U1** (the encounter instrument, `gm-at-the-table.md` #2: HP as a readout), **#30** (software voice), **#36** (the
    seat copy): read. The tone finishes #2. No new string here says "formula" or "slot".
  - **Replaces:** Decision 269 in part (the raw-damage verb, and the rolls line on the row). Nothing else.

---

## 1. Goal and Done when

A GM running a fight reads what each NPC rolls from its row, and a first table meets none of PT12's bugs.

**Done when:**
- At 375px and 1280px, every row with a block shows its rolls under its health. Ibarra's reads "Handguns 11 ·
  Intimidation 12 · Streetwise 11", and a row with no block shows no line.
- A cast row's name is visibly a link at rest (no hover needed), and following it lands with the member's stat block
  at the top of the page, under the sticky bar, with focus on Back.
- An encounter made at 17:30 local on the 7th is "Encounter 2026-12-07".
- Every Add to button shows the whole encounter title at 375px and 1280px (it wraps, never "…").
- Find "Achterberg" lists *Achterberg's Clinic* (the place) and *Achterberg's clinic, moonrise* (the encounter)
  before any mention.
- After **Add to a new encounter**, the toast has **Open**, which opens that encounter.
- At 375px the table header shows "Dead Air" whole, and phone-check's name check holds the table rows (and, per QQ39,
  the wizard's) at 375.
- An encounter row's and a seat card's HP take the sheet's tone (Q4): green, then `--magenta-text` once HP is lost at
  Pain 1 or more.
- Raw damage has one verb in GM mode, matching the sheet, and the help says it.
- The critique's "What does this NPC roll?" row reads *glance* (Q9 measures it).

## 2. Tier, versions, numbers

- **Tier:** split (header). The row's rolls are *Rule or shape* (light): this order is the proposal, and Ken approves
  it. The rest is *Fix*.
- **App:** a **minor** bump, the next after `main`'s: 0.89.0 → **0.90.0** (a new line on every row, and Open on a
  toast). `npm run bump -- 0.90.0` adds `## [Unreleased] — app 0.90.0`. **Release:** none. The next release is Ken's
  call (QQ2 gave way once, for 0.89.0).
- **Game data:** the `attack` flag on eight skills is a data key read by code and observable by no character (the
  sheet never reads it). **No `gamedataVersion` bump** (Decision 68). Tell the reviewer, who checks that no
  character-facing reader picked it up.
- **No schema move**: table, character and pack schemas are unchanged. The rolls are drawn, never stored.
- **Decisions:** one, **N** (the next free number on `origin/main` when it's written; `CLAUDE.md`, *Decisions*).
  **Flags:** none, unless the CRB check in §12 step 2 disagrees with the eight attack skills, which is a stop.

## 3. Decisions

N. **An encounter row with a stat block shows its rolls (its best attack skill and the next two skills by total, from
   the block, on every row), and raw damage on a row is Hurt, the sheet's word.**
     *<date> · Ken + Claude · Touches: encRowHtml, encounterView, a row's rolls, the skill data's attack flag,
     _rowBlock, encTraitsHtml, .enc-rolls, Take, Hurt, data-edmg, the help's encounter line, PT11, PT13*
     - **Decided:** Every encounter row whose block lists skills gains a line under its health: the highest-total
       skill the data marks `attack: true`, then the two highest of the rest by total, each as the block prints it
       ("Handguns 11"). Ties keep the block's order. Planned, running and ended rows all show it. A row with no block,
       or a block with no skills, has no line. The line wraps and never scrolls sideways. Which skills are attacks is
       the data's `attack` flag, never a list in code. A row's raw damage (Take) is **Hurt**, as the sheet's is, and
       "Take" is left to the full hit ("Take a hit"); the help names Hit, Hurt and Heal.
     - **Why:** the playtest's GM couldn't say what an NPC rolls without leaving the fight (PT11). The block already
       holds the totals. An attack first answers the question a GM asks most, and three fit one line at 375px. GM
       mode's Take meant the opposite of the sheet's (PT13).
     - **Rejected:**
       - The active row only, as its traits are (192): a GM plans the next turn while another row acts.
       - Every skill: a long block (Ibarra has five) pushes the next row off a phone's screen.
       - The attack as a damage line: the block stores no damage, and gear is prose (175).
       - Attack skills listed in code: the data says what a skill is (`CLAUDE.md`, *Where things live*).
       - A roll string ("1d10 + 11"): the row reads as the block does. The check is the book's, and a GM knows it.
       - **Damage** as the verb: the sheet already says Hurt, and one word across both is the finding.
     - **Replaces:** Decision 269 in part (a row's Take is Hurt; a row with a block gains its rolls).
     - **Revisit if:** Q8's quick stats add an attack line that isn't a skill, or the playtest finds three too few.
     - **Built:** app <version>, PR <n>, log entry <date>.

*(If QQ36, QQ37 or QQ40 take their alternative, the **Decided** sentence they touch changes, and QQ40's alternative
moves **Damage** out of Rejected.)*

**Supersession marks** (`CLAUDE.md`, *Decisions*):
- Decision 269's entry: `→ **Superseded in part by Decision N** — a row's Take is Hurt, and a row with a stat block
  shows its rolls.`
- Its INDEX §3 line gains `→ **superseded in part by N**` (or `, N` added to its mark). The new INDEX line goes under
  the encounters' topic, beside 192's.

## 4. Questions for Ken

The plan's QQ1–QQ12 are answered. These are new, from the pre-flight. Each has a default. A blank is **Default**.

**Answered by Ken, 2026-12-07: all Default.**

- **QQ36: What the row's line shows.** **Default: the best attack skill, then the next two skills by total, as the
  block prints them** ("Handguns 11 · Intimidation 12 · Streetwise 11"), on every row with a block. **Alternative:**
  the three highest skills by total, with no attack rule (no data flag). Ibarra's would then read "Intimidation 12 ·
  Handguns 11 · Streetwise 11".
- **QQ37: Which skills are attacks.** **Default: a data flag, `attack: true`, on Archery, Beam Weapons, Handguns, Heavy
  Weapons, Martial Arts, Melee, Rifles and SMGs**, checked against the CRB's combat chapter before it's written (a
  stop if the book says otherwise). **Alternative:** none (QQ36's alternative).
- **QQ38: The table's name at 375px.** The table's header row holds Find (49px), Jot (44), ? (44) and ⋮ (34), and the
  name gets 66px of the 111 "Dead Air" needs. Find and Jot have no icons to shrink to. **Default: below 480px, Jot and ?
  move into ⋮**, as the sheet's ? already does there (`shadows.css:1129`). Their J and ? keys still work, and the name
  gets about 166px. **Alternative:** only Jot moves (about 116px, "Dead Air" just fits, and a longer name ends in "…"
  sooner).
- **QQ39: The wizard's name at 375px.** It was cut before Q6, and Q6's phone-check exempts it below 390. **Default: Q7
  takes it**, since it's the same `.brand` rule, and the exemption goes. **Alternative:** a wishlist line, and the
  exemption stays.
- **QQ40: One verb for raw damage.** **Default: Hurt**, the sheet's ("Hurt 1"). A row's Take becomes **Hurt**, its
  field's label "HP lost", and the help names **Hit**, **Hurt** and **Heal**. "Take" then means only the full hit, as
  it does on the sheet ("Take a hit"). **Alternative:** **Damage**.

*Cross-read:* QQ36 and QQ37 stand or fall together: QQ36's alternative makes QQ37 moot, and the order says so. QQ38
and QQ39 share one header rule and don't conflict. QQ40 changes no other question's words.

## 5. The assumption sweep

Each row was grepped by its readers on `e6dafa5`. **Twins** (everything that draws the same number, title or verb) are
rows of their own.

| What changes | True today, where | True after | Readers that care | Seat copy |
|---|---|---|---|---|
| A row's rolls | no row names a skill | `encounterView` rows gain `rolls: [{ name, total, attack }]` (≤3) from `_rowBlock`, and `encRowHtml` draws `.enc-rolls` under the health | `encounterView`'s other readers (grep `encounterView(`: `downRows` `gm.js:109`, Tonight `:627`, the trait tip `:3873`, the wrap-up's labels `:4301`, the page `:4459`, Next's announce `:4526`, the hit `:4562`, `:4656`, `:4684`, `:4782`). Each ignores a new key. Engine totality tests (`engine.test.mjs` hostile blocks) | n/a: a seat's card has no block |
| The `attack` flag | no skill has one | eight skills have `attack: true` | `engine.test.mjs`'s "a data key nothing reads" guard (Decision 135): the engine's rolls read it. Every reader of `D.skills` that copies keys (the wizard's lists, `skillById`, print) must ignore it: grep `D().skills` and `.skills.filter` | — |
| The rolls' twins | — | the cast page's stat block lists the same skills (`castReadHtml`, `gm.js:3718`); the Codex entry's page (its stat block, drawn by the same reader as the cast page's; the builder names it) | the line reads the same `total` the page prints, never its own sum (example 2) | — |
| A cast row's name | `.cast-open` plain, cyan on hover | visibly a link at rest on an encounter row (DESIGN.md's link treatment; the builder names which) | `.cast-open` is also the cast list's, Find's, places' and factions' (grep `cast-open`): **scope the change to `.enc-row .enc-name.cast-open`** unless DESIGN.md says every `cast-open` is a link. Say which in the PR | — |
| Arriving from a row | `data-eopencast` → `scrollPageTop()`, focus `[data-cback]` | lands with the stat block's heading under the sticky bar, focus on Back | `jumpTo` (`shared.js:1368`, reads the stuck bar), `S.backEnc`'s Back, `data-eopenentry` (a Codex row's entry page: its block is already first; check) | — |
| The default title | `encounterTitle` slices UTC `created` | `Encounter <localDay(new Date(created))>`, an invalid date still "Encounter" | every reader of `encounterTitle` (10, grep): Tonight's label, Back, Add to, the toast, the encounters list, `_live`'s errors, Find's title, print, clocks' owner names, the wounds line | the seat copy's lines name an encounter by title too |
| Add to's title | capped at 13rem with "…" | wraps; the whole title shows | `.tbl-bar` is one sideways row (`scroll-row`, Decision 258): the button wraps inside it, and the bar must stay one row (phone-check's `tbl-bar` rows, `:381`). Twins: every `encAddBtnHtml` (cast page, entry, group, Threats cards), and `encRelabel` | — |
| Find's order | kind order | within the list, a hit whose **title** holds every word comes first, in kind order. The rest follow as today | `findResultsHtml` groups by `FIND_KINDS`: the grouping becomes "title matches" first (one group, each hit's kind shown) or the groups re-ordered. QQ-free: say which in the PR, with Ken's preview. `engine.test.mjs`'s `tableSearch` tests (47 lines) that pin order | — |
| The toast | `notice(text)` | after a press that **made** an encounter, the toast's words plus **Open** | `notice` (`shared.js:1124`) and `paintTableToast` (Decision 212's Undo path): the toast that already holds Undo gains Open beside it, never replacing it. Focus: Open takes nothing until pressed. Esc as today | — |
| The 375px header | `.brand` 66px; Find, Jot, ?, ⋮ in the row | per QQ38: below 480px Jot and ? are items in ⋮ (the table's menu, `renderTableChrome`) | `.hdr-actions` (`shadows.css:1213`, `:1550`), the F/J key hints (`gm.js:421`), `renderTableChrome`; phone-check's table header rows and `mustFit` (QQ39) | — |
| HP's tone | `.enc-hp`, `.seat-hp` green until Down | `hpTone`'s rule on each with its own numbers | `encHealthHtml` (`v.health`: `pain`, `taken`), the seat card (`gm.js:4829`, a character: `Engine.painState`, `hlState`); Tonight's "down" chip is unchanged | the seat copy's sheet already has Q4's tone |
| Raw damage's verb (Decision 269's words) | **Take** on a row, "HP taken" | per QQ40 | `encRowHtml`'s `take()`, the form's `aria-label`, Activity's line ("Reclaim drone took 5", grep `took`), the help's `for` line (`shadows-data.js:5605`), the comment at `gm.js:4151`, CHANGELOG history (never edited) | — |

## 6. Read first

- `CLAUDE.md`: *Hard constraints* 3, 5 and 7, *Where things live* (zero app changes per data), *Change tiers*, *Flags*
  (a rules question about which skills are attacks goes to Deighton, never decided in code).
- Decisions **175**, **188**, **192**, **208**, **211**, **212**, **257**, **258**, **269**, **270**, **330** (§ Pre-flight's list).
- `engine.js`: `_block`, `_rowBlock`, `encounterView`, `encounterTitle`, `localDay`, `tableSearch`. `gm.js`:
  `encRowHtml`, `encHealthHtml`, `encTraitsHtml`, `encAddBtnHtml`, `encAddPress`, `findResultsHtml`,
  `renderTableChrome`, the seat card's HP (`:4829`), `castReadHtml`. `shared.js`: `notice`, `paintTableToast`,
  `hpTone`, `jumpTo`.
- `shadows.css`: `.cast-open`, `.enc-name`, `.enc-hp`, `.seat-hp`, `.tbl-bar` (`:1496`), `.hdr-actions`, `.brand`.
- `DESIGN.md`: the Read Rule, *HP's tone*, links and tags (`:329`), touch targets.
- `tools/phone-check.mjs`: `mustFit`, the table rows, the wizard rows.

## 7. Out of scope

- Quick stats for a row with no block (Q8).
- A damage line, a weapon from gear, or any roll the block doesn't hold.
- The traits' place on the active row (192 stands).
- Find's matching (what counts as a hit), and Jot.
- The sheet. Its HP tone and "Hurt 1" are Q4's and already built.
- GM mode's phone row (PT19, held) beyond the header's name.

## 8. The shapes

- **Engine:** `encounterView` rows gain `rolls`, an array of at most three `{ name, total, attack }`, from the row's
  block. A skill whose `skill` id is a data skill with `attack: true` is an attack. The highest-total attack comes
  first (ties: the block's order), then the two highest of the rest by total. A skill counts only if it has a name or
  a data skill, and a number `total`. A garbage block gives `[]`. It never throws (constraint 8). `name` is the
  block's typed name, else the data skill's name.
- **Data:** `attack: true` on the eight skills of QQ37, read only by the rolls.
- **`encounterTitle`:** `Encounter ${localDay(new Date(created))}` when `created` parses, else "Encounter". Unchanged
  for a named encounter.
- **`tableSearch`:** unchanged in what it matches. Hits gain `title: true`-style ranking: a stable sort that puts hits
  whose title (folded) contains every word first. Or the UI sorts. Say which in the PR (the engine is better: Find's
  tests already live there).
- No saved-file change. No `migrate()` or `migrateTable()` step.

## 9. The UI

**The rolls.** Under the health sentence (and its segments), on every row with `rolls.length`: a `.enc-rolls` line,
each skill as "Handguns 11", joined " · ". The attack isn't marked as one: it's first. Its words are `--text`, its
numbers the readout face. It wraps and never scrolls sideways (Q6's "Shorter strip pills"). Drafted for a voice pass:
an `aria-label` of "Rolls: Handguns 11, Intimidation 12, Streetwise 11".

**The name.** On an encounter row, a cast member's or a kept member's name is a link at rest: DESIGN.md's link
treatment (the builder cites the line), not hover-only cyan.

**Arriving.** From a row's name, the member's page opens with its **Stat block** heading at the top, under the sticky
bar (`jumpTo` to the heading's id), focus on Back. Back returns to the row (today's `S.backEnc`). From the cast list or
Find, the page opens at the top as today.

**Add to.** The button's title shows whole: it wraps inside `.tbl-bar` and on cards. The bar stays one row of buttons.

**Find.** "Achterberg": *Achterberg's Clinic* and *Achterberg's clinic, moonrise* come first.

**The toast.** After **Add to a new encounter** (`r.made`), the toast reads as today plus a button, **Open**, that opens
the encounter on the Encounters tab and focuses its first row. Undo stays where it is.

**375px.** Per QQ38, and per QQ39 for the wizard.

**HP.** `.enc-hp` and `.seat-hp` take `hpTone`'s class with their own numbers. The CSS adds the tone beside each.

**Verbs.** Per QQ40. Drafted: the button "Hurt", the field's label "HP lost", the help's line "each row has **Hit**,
**Hurt** and **Heal**", Activity's "Reclaim drone lost 5". Every string goes to the voice pass.

| What the GM does | Where it lands | Focus |
|---|---|---|
| Reads a row mid-fight | its rolls under its health | unchanged |
| Taps a cast row's name | the member's page, stat block at the top | Back |
| Back | the encounter, the row in view | the row's name |
| Add to a new encounter | the toast with Open | where it was |
| Open on that toast | the Encounters tab, that encounter | its first row |
| Hurt on a row | the number field, "HP lost" | the field |

## 10. Worked examples, as named tests

Each fails on `main` unless it says otherwise. The table is built in the test (`smokekit`'s helpers) or is the sample.

In `tests/engine.test.mjs`:
1. **"Q7: a row's rolls are its best attack, then the next two by total"**: Ibarra's block (Handguns 11, Intimidation
   12, Streetwise 11, Tactics 9, Dodge 9) gives `[Handguns 11, Intimidation 12, Streetwise 11]`. A block with no attack
   skill gives its three highest. A block with one skill gives one. A garbage block (`skills: "x"`, a skill with
   `total: "9"`) gives `[]` or the valid ones, and never throws. A typed-name row and a PC row give `[]`.
2. **"Q7: an encounter's default name is the local day"**: `created` at 01:30Z on the 8th, in a zone west of UTC:
   "Encounter 2026-12-07". A named one keeps its name. A garbage `created` reads "Encounter". **The zone is the trap:**
   CI runs in UTC, where the bug never shows, and on this Windows machine `TZ` set in the environment was ignored by
   node (the pre-flight's probe). Put the example in its own small file that sets `process.env.TZ =
   "America/New_York"` before anything reads a date (honoured on Linux and macOS), and assert against
   `Engine.localDay(new Date(created))` too, so it holds wherever it runs. Show the mutant failing on CI's runner, not
   only locally.
3. **"Q7: Find lists a name match first"**: a table where "Achterberg" names a place and appears in two notes and a
   line: the place's hit comes before every note's and line's.

In `tests/smoke-table-play.test.mjs` (or a new `smoke-table-rolls.test.mjs`, added to the table area):
4. **"Q7: every row with a block shows its rolls"**: the sample's running encounter. Each cast and Codex row has
   `.enc-rolls` with its `rolls`' text. PC rows have none. An ended encounter's rows show it too.
5. **"Q7: a cast row's name lands on the stat block"**: tap Ibarra's name. The cast page is open, focus is on Back, and
   `jumpTo` was asked for the stat block's heading (jsdom has no layout: assert the call or the hash, whichever the
   build exposes). Back returns to the row.
6. **"Q7: Add to a new encounter's toast opens it"**: from a cast page with no encounter, press Add to. The toast has
   Open, and pressing it opens that encounter on the Encounters tab. Undo is still in the toast.
7. **"Q7: an encounter row's HP and a seat's take the sheet's tone"**: a row hurt into Pain 1 has `.enc-hp.hurt`, and
   one unhurt has none. A seat card the same.
8. **"Q7: raw damage has one verb"**: a row's raw-damage button reads QQ40's verb (no "Take" button on any row). The
   help's encounter line names Hit, Hurt and Heal.

In `tests/build.test.mjs`:
9. **"Q7: Add to never cuts its title"**: no rule on `[data-encadd]` sets `text-overflow: ellipsis` or a `max-width`
   that cuts it.

## 11. Tests beyond the examples

- **phone-check**, in the same PR:
  - **The worst case, at 375 and 390** (Q6's lesson): the encounter page with the longest title in the sample, a
    row with three rolls whose names are the longest skill names (Heavy Weapons, Beam Weapons, Martial Arts), and the
    tables bar with Add to's whole title. Nothing past the right edge, `.tbl-bar` one row, the rolls line wrapping
    (not scrolling).
  - **The name at 375**: `mustFit` holds the table header's name. Per QQ39, the wizard's `< 390` exemption goes.
  - Show each new row failing on `main`.
  - `--record-fixture` once the only frames that move are the table's (and the wizard's, under QQ39).
- **Mutation-test:**
  - the rolls' attack-first rule (sort by total only): example 1 fails;
  - `encounterTitle` back to the UTC slice: example 2 fails;
  - Find's ranking removed: example 3 fails;
  - the toast's Open only when `!r.made`: example 6 fails;
  - `.enc-hp` without `hpTone`: example 7 fails;
  - the `max-width:13rem` cap restored: example 9 fails.
  Name each mutant and the test that killed it in the PR.
- **Hostile:** a table whose row block's skills are garbage draws a row with no rolls line and no error
  (`hostile.test.mjs`'s pattern).
- **The data-key guard** (Decision 135): `attack` is read. Show the guard failing if the engine's reader is removed.
- **Voice:** `voice.test.mjs` on every new or rewritten string.

## 12. Steps

1. `git submodule update --init private`; `npm ci`; `npm run test:fast` and `npm run test:table`, green.
2. **The CRB check** (QQ37): read the combat chapter in `private/crb/` for which skills make attacks. If it lists other
   than the eight, stop and ask.
3. Write examples 1–9 and show each failing on `main`.
4. The engine: the rolls, the title, Find's order. `test:fast` + `test:table`.
5. The row: the rolls line, the name link, arriving at the block. `test:fast` + `test:table`.
6. Add to, the toast, the verbs, the help. `test:fast` + `test:table`.
7. The CSS: `.enc-rolls`, the link, the tone, Add to's wrap, the 375px header (QQ38, QQ39). `test:fast` + `test:table`
   + `test:wizard` (QQ39).
8. phone-check: the worst-case rows, the name. Run it; fix until it fits.
9. Mutation tests (§11). Save a fixed file and copy it back; never `git checkout` a file you just edited.
10. **The dev preview, both themes**, the sample table under a test id (never touch what's already in the preview's
    storage), at 375×812 and 1280×800: every row's rolls; tap Ibarra, land on the block, Back; Add to a new
    encounter, Open; Find "Achterberg"; the header's name; a hurt row's HP colour by `getComputedStyle` against its
    background, 4.5:1 or better, in dark and light. Paste the numbers in the PR.
11. `npm run bump -- 0.90.0`, CHANGELOG, `npm run changelog`. Close-out (§14). The full `npm run verify`.
12. **Before every push:** `git fetch` and `git merge --ff-only`, then the full `npm run verify`. **After every push,
    check the PR's checks list**: Actions ran and passed. If none ran, say so in your report rather than calling it
    green (Q6's last pushes ran none).

## 13. Stop and ask

- If the CRB's attack skills aren't the eight (step 2).
- If the rolls need a stored field, or a table schema move.
- If a sticky bar's `top` has to change for the header at 375px.
- If phone-check's fixture moves on a sheet frame (or a wizard frame without QQ39).
- If a test outside §10 and the expected breaks below breaks.
- **Not a stop:**
  - the version literals the bump moves;
  - the words of §9's drafts once the voice pass has picked them;
  - **expected breaks:** tests that assert the "Take" button or "HP taken" (grep `data-edmg`, `HP taken`, `>Take<` in
    `smoke-table-*.test.mjs`), Activity's "took" line, and `tableSearch` tests that pin an order which a title match
    now changes. Update each to the new behaviour in the same commit, never by deleting the assertion.

## 14. Close-out

- The `close-the-session` skill for *Rule or shape*:
  - Decision **N** pasted from §3 with **Built** filled; 269's supersession mark and its INDEX line;
  - `PT11`, `PT12` closed in INDEX §2; `PT13` closed (its sheet half was Q4's);
  - the plan's Q7 row marked built, with the decision's number;
  - STATE's *Playtest usability* row, rewritten;
  - a row in `docs/log/shipped.md`; a `docs/log/2026.md` entry.
- **CHANGELOG** under `## [Unreleased] — app 0.90.0`, then `npm run changelog` (drafts, for the voice pass):
  - "**An NPC's rolls are on its row.** In a fight, a row with a stat block lists its best attack and its next two
    skills, so you can run its turn without leaving the fight. Its name opens the stat block."
  - "A new encounter's name has today's date, not tomorrow's. **Add to** shows the encounter's whole name, Find puts a
    name match first, and the toast after a new encounter opens it."
  - "An NPC's HP turns from green once it's hurt, as yours does. A row's **Hurt** is the sheet's word for damage
    without a hit."
- **PR title:** `Q7: an NPC's rolls on its row, and the first table's bugs (PT11, PT12, PT13; Decision N)`. The
  template's sections, with **Where the order didn't fit**, every new string as it renders, the mutants, phone-check's
  rows before and after, the contrast numbers, and **whether CI ran on each push**.
- **Review checklist:**
  - At 375 with real taps: every row with a block shows three rolls (or fewer); the line wraps; nothing past the edge.
  - The rolls agree with the stat block the name opens (Ibarra's and one Codex entry's).
  - Tapping a name lands on the stat block, and Back returns to the row.
  - The default title at a US evening (stub the zone), and every reader of `encounterTitle` reads the same.
  - Add to's title whole at 375 and 1280, and `.tbl-bar` one row.
  - Find, the toast's Open beside Undo, the header's name at 375 (and the wizard's).
  - HP's tone on rows and seats, contrast measured in both themes.
  - No "Take" left as raw damage anywhere in GM mode, help included, and "Take a hit" on the sheet untouched.
  - The `attack` flag is read only by the rolls, and no `gamedataVersion` bump.
  - CI ran on the PR's last push.
  - The decision's text matches what was built; QQ36–QQ40's answers are in it.

## 15. Handing it over

The two prompts in `WORK-ORDERS.md`, with this order's path. This order's traps:
- **The block has no attack.** The roll is a skill total. Don't parse gear for weapons or damage.
- **Attack skills come from the data,** never a list of ids in code (`engine.test.mjs` fails on that pattern).
- **`.cast-open` is everyone's.** Changing it changes the cast list, Find, places and factions. Scope it to the
  encounter row unless DESIGN.md says otherwise.
- **`encounterTitle` has ten readers.** Fix it once in the engine, and check none slices `created` itself.
- **The toast already holds Undo** (Decision 212). Open goes beside it.
- **Seed the worst case** in every new phone-check row, and show it failing on `main`: Q6's guard passed on the easy
  case.
- **Check that CI ran** after each push.
- **Fetch, then fast-forward, before every push.**
