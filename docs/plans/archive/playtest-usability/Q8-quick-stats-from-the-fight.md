# Work order Q8 — Quick stats from the fight

**Plan:** [playtest-usability](../playtest-usability.md), session Q8. Finding **PT10** of [the 2026-12-03
audit](../../../audits/2026-12-03_playtest-usability-audit.md): a GM without a Threats pack can't give an NPC stats from inside
a fight. A name-only NPC's row reads "0 taken" with **Hurt** and **Heal**. It has no HP ceiling, no rolls and no Hit. The
route to fix it is Cast → Edit → the full form, on another tab, with the players waiting.

**Status:** drafted 2026-12-07 by Claude (Opus), Q7's reviewer, at the conductor's request. **Approved by Ken
2026-12-07**, in the conductor's session: the shape and Decision N ("Approve the shape"), and QQ41–QQ45 (§4) all
**Default** ("HP by BOD, armor from catalog", "Skill + total + weapon name", "Setup + Stats button; New NPC in search").
**Branch:** the builder's own, cut from `main` once this order has merged.
**Runs beside:** nothing. Ken works the plan in order (QQ3). Q9 (measure it) follows.
**Impeccable:** `shape` (this order is the shape), then `onboard` (the first-time GM's path to a statted NPC).
**Tier:** **Rule or shape.** What a row lets a GM type, where a typed NPC goes, and what a block grows from are choices
someone could make otherwise (Decisions 174, 175, 188, 191, 269/270). **Under the defaults there's no schema move.**
The plan expected a table schema bump. The pre-flight found that every quick stat fits the block that already exists
(§8), and QQ11 (answered Default) makes a typed NPC a cast member, so rows don't change shape either. QQ41's and QQ42's
alternatives would each bring the bump back (§4's cross-read).

**The shape, in one paragraph, for Ken.** Every NPC row in an encounter (a cast member's or a Codex copy's) gains **Quick
stats** in its More, under Setup. It's one small form with four fields: **HP** (a list of the HP each BOD gives, stored as
BOD), **Armor** (a body armor piece from the catalog, listed by what it stops), **Combat Sense** (the total it rolls) and
**one attack** (an attack skill and its total, and optionally the weapon's name). The form is filled from the block and
saves only what the GM typed. A row that has no HP yet also shows **Stats** beside Hurt, so the first-time GM doesn't have
to find it under More. Saving writes into the block the row already reads: a cast member's own block (created from the
name if it has none), or a Codex copy's own copy. Nothing new is stored, the row gets HP, Hit and armor at once, and Q7's
rolls line shows the attack and Combat Sense. And a GM can make the NPC from the fight: the Encounters tab's cast search
offers **New NPC: "<name>"** when nothing matches. That makes a cast member (QQ11), puts it in the fight on the other
side, and opens its quick stats.

**Carried over from Q7** (PR #445):
- *The order's misses.*
  - **Find's ranking was specified in the engine, and the screen regrouped it away.** The order said "the engine is
    better: Find's tests already live there". The UI's `FIND_KINDS` grouping undid the sort, and example 3 tested only
    `Engine.tableSearch`. **This order's every worked example about what the GM sees is a jsdom or browser test, not an
    engine test alone** (§10).
  - **"Seed the worst case" named the case, but not what the screen actually reads.** Q7's phone-check row lengthened
    an encounter that Add to didn't target. **This order names the element each phone-check row measures** (§11).
  - **"It wraps" was the wrong rule for a button in a sideways bar.** Ken ruled one line, with the bar scrolling past
    it (PR #445). This order's new buttons don't sit in `.tbl-bar`.
- *The build's lessons.*
  - **A focus helper that returns nothing**, used as `focus(a) || focus(b)`, always took the fallback, so Back from a
    member landed on Next. Q7 fixed the cast page's helper (`gm.js:1709`). **Swept on `4c2da6e`:** four scopes still
    have a `focus` that returns nothing (`gm.js:1592`, `:2209`, `:2377`, `:2542`). None of them chains it with `||`
    today. This order's new focus code uses a helper that returns `!!el` (§9).
  - **A name-match hit shows its group's plural** ("Achterberg's Clinic · Places"). Q7's review raised it as a voice
    note. It's folded in here as a *Fix* line (§9, *Find*).
  - **Check that CI ran.** GitHub ran no Actions on Q6's last pushes (#443). On #445 it ran on every push. Keep checking
    the PR's checks list after each push (§12, §15).
- *Ken's answers during Q7.* "**One line, bar scrolls**" for a button in a sideways bar. All of QQ36–QQ40 were Default.

**Pre-flight:**
- **The commit is `4c2da6e`.** It is `main` after #445: app **0.90.0**, unreleased. CHANGELOG has `## [Unreleased] — app
  0.90.0`. Last decision **336**, last question **QQ40**. The table schema is unchanged since Q7.
- **Probes on `4c2da6e`**, in the dev preview with `samples/dead-air.shadows-table.json` seeded under a test id, at 375×812:
  - **The no-pack NPC.** *Dr. Imani Achterberg* is a cast member with `block: null`. In the running encounter
    *Achterberg's clinic, moonrise*, her row has no HP readout, reads "0 taken", and leads with **Hurt** and **Heal**:
    no Hit, because `canHit` needs a stand-in (`encounterView`, `engine.js:11134`), and `_standIn` (`:10922`) returns
    null without a BOD. No rolls line (Q7: `rolls` is `[]` with no block).
  - **What a block holds.** `_block` (`engine.js:7201`) keeps `stats` (each data stat, a whole number or null),
    `authored` (TOL, WILL), `skills: [{ skill, name, total }]`, `armor` and `gear` as text lines, and `traits`.
    `Engine.npc` (`:7992`) derives Health from BOD: `levels = min(BOD, 10)`, `hpPer = 5 + max(0, BOD − 10)`, and HP is
    `levels × hpPer`. So BOD 1–10 gives HP 5–50 in steps of 5, BOD 11 gives 60 (ten levels of 6), BOD 12 gives 70, and so on. **There's no
    HP field:** HP is derived (175, constraint 7).
  - **Armor.** `encounterArmor` (`:10837`) reads the block's first armor line whose name, before " (", is a catalog body
    piece. Its stopping power is `_staticProt` (the die's average rounded up, 191) plus the piece's RES. The catalog's
    26 body pieces stop PROT 1d4, 1d6 or 1d8, each with RES 2, 4 or 6. **There's no PROT field:** an armor line the
    catalog lacks stops nothing.
  - **Combat Sense.** A row's "Combat Sense" field (`data-eorder`, More → Setup, `gm.js:4188`) is the **rolled result**
    that sets turn order (189), not the NPC's skill. The skill the NPC rolls it with is a block skill (`combat-sense`).
    No code reads that skill to fill the order. The GM rolls.
  - **The attack.** Q7's `_rowRolls` (`:11094`) lists the block's highest-total `attack: true` skill first. A block skill
    `{ skill:"handguns", name:"Handguns", total:11 }` is already an attack line on the row.
  - **Adding an NPC from the fight.** The Encounters tab's Add (`encAddHtml`, `gm.js:4378`) offers **From the cast** (a
    search over existing members, "No one matches." when empty, `encPickHtml`, `:4337`), the crew (each seat, then Add
    a player: a typed name makes a **PC** row, 262), and **From the Codex** (only with a pack). **A GM with no pack can't
    make an NPC from this tab.** The only route is Cast's quick-add, on another tab.
  - **The block editor.** The cast page's stat block (`castStatBlockHtml`, `:1248`, bound at `:1696`) grows a block from
    nothing as `{ stats:{}, authored:{}, skills:[], armor:[], gear:[], traits:[] }` and saves through
    `Engine.setCastBlock` (`engine.js:8055`), which normalizes with `_block`. A Codex copy's block lives on its row
    (`r.block`, 188). Nothing in the engine edits a row's block today.
  - **Find** (Q7's carry-over): the Name matches group labels each hit with `FIND_KINDS`' group label, plural.
- **The ledger, searched** by name for the encounter row, More, Setup, Stats, quick stats, `encRowHtml`, `encAddHtml`,
  `encPickHtml`, From the cast, `addParticipant`, `addCastMember`, `setCastBlock`, the block, `_block`, `block.stats`,
  BOD, HP, Health Levels, `Engine.npc`, armor lines, PROT, RES, `encounterArmor`, the catalog, Combat Sense, `order`,
  `_rowRolls`, the attack flag, gear lines, the side, an ally, `FIND_KINDS`, and Name matches:
  - **174** (the cast, a block grows from a name): read. A new NPC is a cast member, and its block starts empty.
  - **175** (a block stores what the Codex prints; Health derived from BOD; armor and gear are text): read and kept.
    HP is shown, BOD is stored. Armor is a catalog piece's name written as the line. The weapon is a gear line.
  - **176**, **301** (the Cast tab's quick-add, and Add below the list): read. Cast's quick-add stays. The Encounters
    tab gains its own route (QQ45).
  - **188** (a row is a cast member, a Codex copy, or a PC; a copy owns its block): read. Quick stats edits the block
    the row already reads. A PC row keeps its own HP fields.
  - **189** (the row's Combat Sense is the roll): read and kept. Quick stats' Combat Sense is the skill total, and the
    roll stays the GM's.
  - **191** (an NPC is hit through a stand-in; its armor is the catalog's piece by name, static): read and kept. Its
    **Revisit if** (natural armor) is QQ42's alternative, not its default.
  - **211**, **262** (what Add offers; the crew's Add a player makes a PC): **extended**. The cast search gains New NPC.
    The crew's typed name stays a PC.
  - **269**, **270** (a row's own buttons; More grouped as Play, Setup, Remove): **superseded in part**. A row with no
    HP gains **Stats** beside Hurt (QQ44), and Setup gains Quick stats.
  - **293** (TOL and WILL authored or formula): read. Quick stats never writes them.
  - **336** (the rolls line): read. Its **Revisit if** ("Q8's quick stats add an attack line that isn't a skill") is
    QQ43's alternative. Under the default the attack *is* a skill, and 336 stands as written.
  - **Replaces:** Decision 269 in part (a row's own buttons: Stats where it has no HP), 270 in part (Setup's contents),
    and 211 in part (Add's cast search offers a new NPC). Nothing else.

---

## 1. Goal and Done when

A first-time GM with no pack puts an NPC into a running fight and gives it HP, armor, Combat Sense and an attack in
under a minute, without leaving the Encounters tab.

**Done when:**
- From the running encounter, with no pack slotted and the NPC not yet in the cast: Add → From the cast → type
  "Ganger" → **New NPC: "Ganger"** → the quick stats form is open on its new row, with focus in it. HP 20, a Leather
  Jacket, Combat Sense 8, Handguns 10 → **Save**. The row reads **HP 20 / 20**, its segments, "Leather Jacket · stops
  5", and "Handguns 10 · Combat Sense 8", and it leads with **Hit**. That takes 15 presses or fewer, counted in the PR.
- On an existing blockless cast row (Achterberg), **Stats** shows beside Hurt, and the same form gives her a block.
- On a row with a block (Ibarra, or a Codex copy), Quick stats opens filled from its block (HP 25, Eclipse longcoat
  has no catalog match so Armor reads "None from the catalog", Combat Sense blank, Handguns 11), and saving changes
  only what the GM changed.
- Every save is one Undo, and the toast says what changed ("Ganger: HP 20, Leather Jacket, Combat Sense 8, Handguns 10").
- The cast member's page shows the same numbers as its stat block (the block is the one record).
- At 375px nothing passes the right edge, and the form stacks.
- A name-match hit in Find names its kind in the singular.

## 2. Tier, versions, numbers

- **Tier:** Rule or shape (header). This order is the proposal, and Ken approves it.
- **App:** a **minor** bump, 0.90.0 → **0.91.0** (a new capability on every NPC row). `npm run bump -- 0.91.0` renames
  `## [Unreleased] — app 0.90.0` to `0.91.0`. Q7's lines stay under it. **Release:** none (QQ2: the plan's end).
- **Game data:** none. No data key is added or read in a new way. The catalog's armor and the skills' `attack` flag
  are read as they are.
- **Schema:** none under the defaults. Table, character and pack schemas are unchanged. **If Ken takes QQ41's or QQ42's
  alternative**, the table schema bumps to the next version, with a `migrateTable()` step, and the pack schema too,
  since a pack's entries share `_block` (Decisions 170, 180). The order's §8 then gains the field, and the builder
  stops for the shape (§13).
- **Decisions:** one, **N** (the next free number on `origin/main` when it's written; `CLAUDE.md`, *Decisions*).
  **Flags:** none.

## 3. Decisions

N. **An NPC's row takes quick stats (HP as BOD, a catalog armor, Combat Sense and one attack skill) written into the
   block it already reads, and the cast search makes a new NPC from the fight.**
     *<date> · Ken + Claude · Touches: Quick stats, Stats, encRowHtml, More, Setup, setRowStats, setCastBlock, _block,
     block.stats.BOD, block.armor, block.skills, block.gear, combat-sense, the attack flag, encPickHtml, New NPC,
     addCastMember, addParticipant, Name matches, PT10*
     - **Decided:** Every cast and Codex-copy row in an encounter has **Quick stats** under More's Setup, and a row with
       no HP also shows **Stats** beside Hurt. The form asks four things, each filled from the block and each optional:
       HP, picked from the HP each BOD gives and stored as BOD; Armor, a catalog body piece by what it stops, stored
       as the block's first armor line; Combat Sense, stored as the block's `combat-sense` total; and one attack, an
       `attack: true` skill and its total stored as a block skill, with a weapon name stored as a gear line. Save
       writes only the fields the GM changed, into the cast member's block (made from nothing if it has none) or the
       copy's own block, as one Undo. A row's Combat Sense roll stays the GM's. The Encounters tab's cast search
       offers **New NPC: "<typed>"** when no member's name matches exactly. It makes a cast member, adds its row on
       the other side, and opens its quick stats.
     - **Why:** at the playtest a GM without a pack had no way to stat an NPC without leaving the fight (PT10). Every
       quick stat already has a place in the block (175), and the hit pipeline (191), the rolls line (336) and the
       cast page already read those places, so nothing new is stored.
     - **Rejected:**
       - A typed HP, stored: the block derives Health from BOD (175), and an override field is a schema move for a
         number the HP list already reaches in steps of 5.
       - A typed PROT, stored: the hit pipeline reads a catalog piece (191), and flat armor is that decision's own
         Revisit, a rules question bigger than this form.
       - An attack line with damage: the block stores no damage, and gear is prose (175, 336).
       - A typed NPC as its own kind of row with its own block (QQ11's alternative): a schema move, and an NPC the
         GM met once still belongs in the cast.
       - Quick stats on a PC row: its HP fields are the GM's scratch copy already (188), and a claimed row reads the
         character (257).
       - The full stat block editor in the row: thirty fields where four are asked for.
     - **Replaces:** Decision 269 in part (Stats beside Hurt on a row with no HP), 270 in part (Setup holds Quick
       stats), 211 in part (the cast search makes a new NPC).
     - **Revisit if:** a GM needs armor the catalog lacks or HP between the list's steps (QQ41, QQ42), or the playtest
       wants damage on the row.
     - **Built:** app <version>, PR <n>, log entry <date>.

*(If QQ41–QQ45 take their alternatives, the **Decided** sentence each touches changes. QQ41's or QQ42's alternative
also adds the schema bump, and the matching **Rejected** bullet moves out.)*

**Supersession marks** (`CLAUDE.md`, *Decisions*):
- Decision 269's entry: `→ **Superseded in part by Decision N** — a row with no HP shows Stats beside Hurt.` (It already
  carries 270's and 336's marks: add N to them.)
- Decision 270's entry: `→ **Superseded in part by Decision N** — Setup holds Quick stats.`
- Decision 211's entry: `→ **Superseded in part by Decision N** — the cast search makes a new NPC.`
- Each one's INDEX §3 line gains `→ **superseded in part by N**`, or `, N` added to an existing mark. The new INDEX
  line goes under the encounters' topic, beside 336's.

## 4. Questions for Ken

The plan's QQ1–QQ12 are answered. QQ11 (a typed NPC becomes a cast member) was answered **Default** and stands here.
These are new, from the pre-flight. Each has a default. A blank is **Default**.

**Answered by Ken, 2026-12-07: all Default.**

- **QQ41: How HP is typed.** **Default: HP from a list**, one choice per BOD ("HP 5" … "HP 50", then 60, 70…), stored as
  BOD. The block derives Health from BOD, so the list is exactly what the pipeline can hold. **Alternative A:** a BOD
  field, with the HP it gives shown beside it. **Alternative B:** any HP typed, stored as a new block field that
  overrides BOD's (a table and pack schema bump, and the hit pipeline learns an override).
- **QQ42: How armor is typed.** **Default: a catalog body piece**, the list sorted by what it stops ("Leather Jacket ·
  stops 5"), stored as the block's armor line. "None" clears it. Every piece is one the hit pipeline already wears.
  **Alternative:** a PROT number, stored as a new block field and stopping that flat (a schema bump, and Decision
  191's *Revisit if*, natural armor, opened as a rules question for Deighton).
- **QQ43: What the attack is.** **Default: one attack skill and its total, plus an optional weapon name** (stored as a
  gear line, shown on the cast page but not on the row). The row's rolls line (336) shows the skill. **Alternative:**
  the skill and total only, no weapon.
- **QQ44: Where Quick stats opens.** **Default: under More's Setup on every NPC row, plus a Stats button beside Hurt on a
  row with no HP.** A first-time GM sees it where the row is useless without it. **Alternative:** More only, as the
  audit's sketch had it.
- **QQ45: Making an NPC from the fight.** **Default: the cast search's New NPC: "<typed>"**, shown when no member's name
  matches exactly. It makes a cast member on the other side and opens its quick stats. **Alternative:** a separate
  "New NPC" field in Add, beside From the cast.

*Cross-read:* QQ41's and QQ42's alternatives each bring the same schema bump. If both are taken, it's one bump, not two.
QQ43 changes no other question. QQ44 and QQ45 are both about where a first-time GM finds it, and neither contradicts the
other. QQ11's answer is assumed by QQ45, and its alternative (a typed row with its own block) is not reopened (130).

## 5. The assumption sweep

Each row was grepped by its readers on `4c2da6e`. **Twins** (everything that draws the same number) are rows of their
own.

| What changes | True today, where | True after | Readers that care | Seat copy |
|---|---|---|---|---|
| A row's block can be edited from the row | only the cast page edits a block (`castStatBlockHtml`, `gm.js:1248`; `setCastBlock`, `engine.js:8055`); a copy's `r.block` is never edited after it's made (`_entryRow`, `:10336`) | `Engine.setRowStats(t, encId, rowId, f)` writes into the cast member's block or the row's own copy, through `_block` | every reader of a block: `_rowBlock` (`:11110`) → `_standIn` (`:10922`), `encounterArmor` (`:10837`), `_rowRolls` (`:11094`), `encounterView`'s traits and awareness (`:11150`–`:11156`); `castHealth` (`:10797`); the cast card's figures (`gm.js:1162`); the cast page's read and edit views (`:1367`, `:3723`, `:1248`); the wrap-up's Keep (a copy's block into the cast, 193); print | n/a: a seat's card has no block |
| HP | derived from BOD; no field | HP list → `stats.BOD` | `npc()` health, `hlState` via the stand-in, the row's HP readout and segments, the Hit panel's Massive ask (twice its HP, 269), `castHealth` (the cast list's "Hurt" line), a running row's damage **already taken** (it stays, so a lower HP can put the row Down at once: the readout shows it, and example 1 pins it) | — |
| Armor | text lines; the first catalog body piece wears | the picked piece's name becomes the **first** line; the GM's other lines stay after it | `encounterArmor` (first catalog match), the row's armor line (`encArmorHtml`), the row's `armorId`/`armorLoss` wear (wear stays only while the block names the piece it was taken on, `_standIn`), the cast page's Armor list | — |
| Combat Sense | a block skill when the Codex prints one; the row's `order` is the roll | the block's `combat-sense` skill total (added or updated) | `_rowRolls` (shows it among the next two by total), the cast page's skills, `encounterView`'s awareness (reads the block's `awareness` skill, `engine.js:11178`: unaffected) | — |
| The attack | any block skill; 336 leads with an `attack: true` one | one `attack: true` skill added or updated; a weapon name added to `gear` | `_rowRolls` (336), the cast page's Skills and Gear, Find (`_castFields` searches gear: a weapon name becomes findable) | — |
| Stats on a row's buttons | no-HP row: **Hurt** (lead) and **Heal** (269, 336) | **Stats** beside Hurt on a row with no HP | `encRowHtml`'s `take()` and lead logic (`gm.js:4160`–`:4180`), tests that count a row's buttons (grep `enc-acts` in `smoke-table-*`) | — |
| Setup's contents | Name (not cast), Combat Sense roll, Goes last, Out, Side | plus **Quick stats** (not on a PC row) | `S.encMore` (open state), `encRowHtml`'s one-form-at-a-time rule (`S.encDmg`, `S.encHit`, `S.encCond`: the comment at `gm.js:3883`): a new `S.encStats` joins it | — |
| Add's cast search | members only; "No one matches." | plus **New NPC: "<typed>"** when no name matches exactly (folded, `foldName`) | `encPickHtml` (`:4337`), `data-enc-addcast` (`:4656`, `pickNextAdd`), `addCastMember` (`engine.js:8031`, which **unshifts**: the new member tops Cast), `addParticipant` (`:10301`: side from `ally`), Decision 176's quick-add (unchanged) | — |
| Find's Name matches label | the group's plural ("Places") | the singular ("Place") | `findResultsHtml` (`gm.js:883`), `FIND_KINDS` (`:880`), the Q7 smoke test that reads `.find-kind` (grep) | — |
| Help | the encounter's `for` line names Hit, Hurt and Heal, More's Condition and Delay (`shadows-data.js:5614`) | names Quick stats ("**More** adds a Condition, a Delay or quick stats") | `voice.test.mjs`, the help's word list | — |

**What isn't a reader:** a PC row (`kind:"pc"`) has its own HP, Health Levels and Awareness fields and is never
offered quick stats. A claimed PC row reads its character (257).

## 6. Read first

- `CLAUDE.md`: *Hard constraints* 5, 7 and 8, *Change tiers*, *Decisions*.
- Decisions **174**, **175**, **176**, **188**, **189**, **191**, **193**, **211**, **257**, **262**, **269**, **270**,
  **293**, **301**, **336**.
- `engine.js`: `_block`, `npc`, `setCastBlock`, `addCastMember`, `addParticipant`, `_entryRow`, `_rowBlock`,
  `_standIn`, `encounterArmor`, `_staticProt`, `_rowRolls`, `encounterView`, `castHealth`. `gm.js`: `encRowHtml`,
  `encAddHtml`, `encPickHtml`, `bindEncounters` (the `data-enc-addcast` handler, the `S.encDmg` form pattern),
  `castStatBlockHtml` and its binding (the empty block it grows), `findResultsHtml`, `FIND_KINDS`.
- `shadows.css`: `.enc-more-grp`, `.enc-dmg` (the inline form a row already opens), `.enc-pickrow`.
- `DESIGN.md`: forms, touch targets, the Read Rule.

## 7. Out of scope

- Typed HP or PROT stored as new fields (QQ41/QQ42's alternatives, unless Ken takes them).
- Damage on the row, or a weapon from the catalog.
- Turning a crew-added typed name (a PC row) into an NPC.
- TOL, WILL, traits, or any stat but BOD. The full editor stays on the cast page.
- The cast page's editor itself.
- GM mode's phone row (PT19, held).

## 8. The shapes

- **Engine:** `setRowStats(t, encId, rowId, f)` → `{ ok, why?, changed:[…] }`. `f` holds any of `bod` (a whole number
  ≥ 1, or null to clear), `armor` (a catalog body piece's id, or null to clear), `combatSense` (a whole number, or null
  to clear), and `attack` (`{ skill, total, weapon }`, where `skill` is the id of a data skill with `attack: true`). A
  key that's absent is left alone.
  - The row must be `kind:"cast"` (the member's block, created as the cast page's empty one if null) or `kind:"entry"`
    (its own `r.block`). A PC row returns `{ ok:false, why }`.
  - Armor puts the piece's name as `block.armor[0]`, and drops any earlier line naming a catalog body piece, so the
    worn piece is the one picked.
  - Combat Sense updates the block's `combat-sense` skill, or appends one.
  - The attack updates the same skill id if the block has it, or appends one. A weapon is appended to `gear` unless a
    line equal to it is already there.
  - Everything goes through `_block`. It's total: garbage in gives `{ ok:false }` or a no-op, and it never throws.
  - `changed` lists what moved, for the toast.
- **Engine:** `hpSteps()` → `[{ bod, hp }]` for BOD 1 to the data's cap that `npc()` reads, from `healthLevels`. It's
  computed, so the list follows the data.
- **No saved-file change.** No `migrate()`, `migrateTable()` or `migratePack()` step (under the defaults).
- **New NPC** uses `addCastMember` then `addParticipant({ kind:"cast", id })` inside one `tableChange`, so it's one Undo.

## 9. The UI

**Quick stats.** Under More → Setup on a cast or Codex-copy row: a **Quick stats** button. It opens an inline form under
the row, as Hurt's field does (one form open at a time: `S.encStats` joins `S.encDmg`, `S.encHit`, `S.encCond`). The
form has four labeled controls, stacked at 375px:
- HP, a select: "—", then "HP 5" … "HP 50", "HP 60", "HP 70" …
- Armor, a select: "None from the catalog", then each piece as "Leather Jacket · stops 5", sorted by what it stops.
- Combat Sense, a number field.
- Attack: a select of the attack skills, a number field, and a text field labeled "Weapon (optional)".

Then **Save** and **Cancel**. Each control is filled from the block. A block armor line the catalog lacks shows "None
from the catalog", and the line stays unless Armor is changed. Save with nothing changed closes the form, records no
entry, and gives no toast.

**Stats.** A row with no HP (`v.health.total===null`) shows **Stats** beside Hurt and Heal. It opens the same form.

**New NPC.** In Add → From the cast, once the search has two or more characters and no member's folded name equals the
typed one: a row **New NPC: "<typed>"** with its own Add button, after the matches. Pressing it makes the member, adds
the row and opens its quick stats, with focus on HP.

**Find.** Name matches' kind label is the singular: Cast member, Session, Line, Thread, Note, Encounter, Place, Faction,
Clock, Player. Drafted for the voice pass.

**The toast.** "<name>: HP 20, Leather Jacket, Combat Sense 8, Handguns 10." It lists only what changed, with Undo.

**Focus.** Use a helper that returns `!!el` (Q7's carry-over).

| What the GM does | Where it lands | Focus |
|---|---|---|
| Stats, or More → Quick stats | the form under the row | HP |
| Save | the row, redrawn with its new numbers | the row's lead button (Hit, now that it can be hit) |
| Cancel, or Esc in the form | the row, unchanged | the button that opened it |
| New NPC: "<typed>" | the new row in the fight, its form open | HP |
| Undo on the toast | the row as it was | where it was (the toast's own rule) |

## 10. Worked examples, as named tests

Each fails on `main`. **Every example about what the GM sees is a jsdom test on the drawn page** (Q7's carry-over). An
engine test may sit beside one, never in its place.

In `tests/engine.test.mjs`:
1. **"Q8: quick stats write into the block the row reads"**:
   - On a blockless cast row, `setRowStats({ bod:4, armor:<Leather Jacket's id>, combatSense:8, attack:{ skill:"handguns",
     total:10, weapon:"Pistol" } })` gives the member a block with BOD 4, armor `["Leather Jacket"]`, skills Handguns 10
     and Combat Sense 8, and gear `["Pistol"]`.
   - `encounterView`'s row then has health total 20, `canHit` true, an armor stopping 5, and `rolls` [Handguns 10,
     Combat Sense 8].
   - On a Codex copy, only `r.block` changes, and the pack's entry is untouched.
   - A row with 22 damage taken, given BOD 4 (HP 20), reads Down: the damage stays.
   - A PC row is refused.
   - Garbage (`bod:"x"`, `armor:"nope"`, `attack:{ skill:"dodge" }`) changes nothing and never throws.
2. **"Q8: the HP list is what BOD gives"**: `hpSteps()` starts `[{ bod:1, hp:5 }, …, { bod:10, hp:50 }, { bod:11, hp:60 }]`,
   computed from the data (assert against `npc()` for each step, not a list in the test).

In a new `tests/smoke-table-quickstats.test.mjs` (added to the table area in `tools/test-run.mjs`):

3. **"Q8: a blockless row shows Stats, and its quick stats make it hittable"**:
   - Dead Air's running encounter: Achterberg's row has **Stats**.
   - Fill the form and Save: the row shows "HP 20 / 20" and **Hit**, and Stats is gone.
   - The toast names each change and has Undo. Undo takes her block back to null.
4. **"Q8: New NPC from the fight"**:
   - Type "Ganger" in From the cast: **New NPC: "Ganger"** shows. Typing an existing member's exact name hides it.
   - Press it: a cast member "Ganger" exists, its row is in the fight on the other side, and the form is open with
     focus on HP.
   - One Undo removes both the member and the row.
5. **"Q8: quick stats open filled, and save only what changed"**: on Ibarra's row (added to the fight), the form reads
   HP 25 and Handguns 11, and Armor reads "None from the catalog". Change only Combat Sense: his armor line "Eclipse
   longcoat (weave, PROT 4)" and his other skills are unchanged.
6. **"Q8: Find names a name match's kind in the singular"**: "Achterberg" → the place's hit says "Place".

## 11. Tests beyond the examples

- **phone-check**, in the same PR: a row at 375 and 390 with the quick stats form open, seeded at its worst. The longest
  armor name ("Kevlar Reinforced Leather Vest · stops 8"), the longest attack skill ("Heavy Weapons"), and a weapon
  name of 40 characters. It measures **`.enc-stats` (the form) and the row's `li`**: nothing past the right edge, and
  no control wider than its row. And the Add section with **New NPC: "<a 40-character name>"**, measuring
  **`.enc-pickrow`**. Show each new row failing on `main` (the form doesn't exist, so the row reports it missing), and
  name the element in the failure text.
- **Mutation-test:**
  - `setRowStats` writing to the pack's entry instead of the copy: example 1 fails;
  - armor appended instead of made first: example 1 fails (the old line wears);
  - New NPC shown when a name matches exactly: example 4 fails;
  - Save writing every field, not only the changed ones: example 5 fails;
  - Stats shown on a row that has HP: example 3 fails;
  - `hpSteps` from a hard-coded list: example 2 fails on a data copy with `hpPerLevel` changed (load the engine with a
    modified data object, as `engine.test.mjs`'s other data-driven tests do).

  Name each mutant and the test that killed it in the PR.
- **Hostile:** `hostile.test.mjs`, a table whose row block is garbage: the form opens with every control blank, and
  Save makes a clean block.
- **Totality:** `setRowStats` and `hpSteps` join the engine's totality list.
- **Voice:** `voice.test.mjs` on every new string.

## 12. Steps

1. `git submodule update --init private`; `npm ci`; `npm run test:fast` and `npm run test:table`, green.
2. Write examples 1–6, and show each failing on `main`.
3. The engine: `setRowStats`, `hpSteps`. `test:fast` + `test:table`.
4. The form, Stats, and the one-form rule. `test:fast` + `test:table`.
5. New NPC in the cast search. `test:fast` + `test:table`.
6. Find's singular label, the help line. `test:fast` + `test:table`.
7. The CSS: the form stacked at 375, its controls' widths. phone-check's new rows. Run it, and fix until it fits.
8. Mutation tests (§11). Save a fixed file and copy it back; never `git checkout` a file you just edited.
9. **The dev preview, both themes**, the sample table under a test id (never touch what's already in the preview's
   storage), at 375×812 and 1280×800, with no pack slotted:
   - Done when's first bullet with real taps, the presses counted;
   - Achterberg's Stats;
   - Ibarra's form filled from his block;
   - Undo;
   - Find "Achterberg".

   Paste the count and the strings in the PR.
10. `npm run bump -- 0.91.0`, CHANGELOG, `npm run changelog`. Close-out (§14). The full `npm run verify`.
11. **Before every push:** `git fetch` and `git merge --ff-only`, then the full `npm run verify`. **After every push,
    check the PR's checks list**: Actions ran on that head and passed. If none ran, say so in your report rather than
    calling it green.

## 13. Stop and ask

- If any quick stat needs a stored field, or a table or pack schema move (that's QQ41's or QQ42's alternative, so it's
  Ken's).
- If a catalog body piece's name doesn't round-trip through `encounterArmor` (a piece the form lists but the pipeline
  wouldn't wear).
- If phone-check's fixture moves on a sheet or wizard frame.
- If a test outside §10 and the expected breaks below breaks.
- **Not a stop:**
  - the version literals the bump moves;
  - the words of §9's drafts, once the voice pass has picked them;
  - **expected breaks:** tests that count a blockless row's buttons (grep `enc-acts`, `data-edmg` in
    `smoke-table-*.test.mjs`), Q7's Find test if it pins the plural label, and the help's `for` line. Update each to the
    new behaviour in the same commit, never by deleting the assertion.

## 14. Close-out

- The `close-the-session` skill for *Rule or shape*:
  - Decision **N** pasted from §3 with **Built** filled, and the supersession marks on 269, 270 and 211 and their
    INDEX lines;
  - `PT10` closed in INDEX §2;
  - the plan's Q8 row marked built, with the decision's number;
  - STATE's *Playtest usability* row, rewritten;
  - a row in `docs/log/shipped.md`; a `docs/log/2026.md` entry.
- **CHANGELOG** under `## [Unreleased] — app 0.91.0`, then `npm run changelog` (drafts, for the voice pass):
  - "**Quick stats from the fight.** An NPC's row gives it HP, armor, Combat Sense and an attack without leaving the
    encounter. A row with no stats yet has **Stats** right beside Hurt."
  - "Search the cast in an encounter for someone who isn't there, and **New NPC** makes them, puts them in the fight
    and asks for their stats."
  - "Find names a name match's kind: Place, Encounter, Thread."
- **PR title:** `Q8: quick stats from the fight (PT10; Decision N)`. The template's sections, with **Where the order
  didn't fit**, every new string as it renders, the press count, the mutants, phone-check's rows before and after, and
  **whether CI ran on each push**.
- **Review checklist:**
  - Done when's first bullet at 375 with real taps, counted; the form stacks; nothing past the edge.
  - The numbers the row shows agree with the cast page's stat block (Ganger, and a Codex copy's own block).
  - Save writes only what changed (Ibarra's armor line and skills untouched); one Undo per save, and one for New NPC.
  - A Codex copy's quick stats never touch the pack.
  - Stats shows only on a row with no HP; Quick stats never on a PC row.
  - New NPC hidden on an exact name match; the new member is on the other side.
  - Focus lands per §9's table, including Cancel and Esc.
  - Find's singular label.
  - No stored field added, no schema or `gamedataVersion` bump (under the defaults).
  - CI ran on the PR's last push.
  - The decision's text matches what was built, and QQ41–QQ45's answers are in it.

## 15. Handing it over

The two prompts in `WORK-ORDERS.md`, with this order's path. This order's traps:
- **There's no HP and no PROT in a block.** HP is BOD's, and armor is a catalog piece's name. Don't add a field: that's
  a stop (§13).
- **A row's Combat Sense is the roll**, and quick stats' Combat Sense is the skill. Don't write `r.order`.
- **A Codex copy owns its block** (188). Never write the pack's entry.
- **The first catalog armor line is the one worn**, so the pick goes first.
- **Save writes what changed**, never the whole form.
- **What the GM sees is tested on the drawn page**, not only in the engine (Q7's Find).
- **Name the element each phone-check row measures**, and seed the worst case of that element.
- **A focus helper returns `!!el`** wherever it's chained with `||`.
- **Check that CI ran** after each push (#443's pushes ran none).
- **Fetch, then fast-forward, before every push.**
