# Work order CH2a: chrome on the body

**Plan:** [cybernetics](../cybernetics.md), session CH2a. The plan's §1 (*What it must respect*), §2 (*Who can take
chrome*, *A part*, *The NCI*, *Integration*), §3 (*The shape*, *On the page* › Loadout and Print), and Ken's CHQ7–CHQ14,
CHQ20, CHQ21, CHQ29–CHQ31. It takes up W90's install half: the NCI and parts on the body. Running, SAN and failure are
later sessions'.

**Status:** drafted 2026-12-18 by Claude (Opus), as orchestrator: CH1's reviewer, from `main` with PR #483 merged.
**Not yet approved.** Its questions are CHQ42–CHQ52 (§4).
**Branch:** the builder's own, cut from `main`.
**Runs beside:** nothing. CH2b and CH3 both build on it.
**Tier:** Rule or shape, with a **character schema bump**. It adds a saved field (`cyberware`), a rule about who may
install what, and the NCI as a second way to have TOL's tracker.

**Pre-flight:** against `0a04cd5` (`origin/main`, 2026-12-18, CH1 merged). Findings:
- **Nothing of chrome exists in code.** `grep -in "cyber\|nci\|chrome" src/engine/engine.js` finds only comments.
  Loadout's only "Installed Cybernetics" is the retired Cyborg's `table` panel (`augments`, `shadows-data.js:2734`),
  drawn by `renderShLoadout`'s table-panel loop (`sheet.js:3219–3222`). A saved Cyborg keeps it (Decision 277; CHQ12).
- **`migrate()` passes an unknown top-level key straight through.** Probe: `Engine.migrate({…, cyberware:[{x:1}]}).cyberware`
  is `[{"x":1}]`. From this order on, `migrate()` is `cyberware`'s gate (constraint 10).
- **`tolLeft` finds TOL's tracker by `overMax: "cascade"`** (`engine.js:5070`), and so does Trackers' Tolerance block
  (`sheet.js:2055`). An NCI holder has no Cascade, so both need another key (§8, Decision N+1).
- **`gearRowsHtml` treats anyone with TOL as a caster.** `casts = !!(Engine.grimoire(ch).panel || Engine.tolLeft(ch))`
  (`sheet.js:2680`) offers a Spellcasting line on written-in gear. Once an NCI gives TOL, an Enforcer would be
  offered it. It's a reader the plan didn't name (§5).
- **The Enforcer** is a Professional specialization (`enforcer`, `shadows-data.js:2857`). Its Interpreter line still
  reads "Your Energy is your TOL plus the NCI bonus", which 0470 dropped (`crb-catch-up.md` › 0412, open for Ken).
  Probe on `main`: an Enforcer's `tolLeft` is `null` and its `archPanels` are `focused-skills` and `tweak`.
- **Lock** is the wizard's `[data-lock]` handler (`wizard.js:1334–1342`): `ch.creation.locked = true`, then
  `Engine.migrate(Engine.buildExport(ch, { lock:true }))`. Nothing in the engine is called "lock".
- **Classifications** carry `id, name, description, advantages` (and `writeIn` on Magical being and Other,
  `shadows-data.js:1136–1162`), read by `canBuyAdvantage` (Decision 152). Cyber Allergy (`shadows-data.js:2073`)
  carries only a `rule` grants row, which no code reads as a gate.
- **The schema bump moves 39 literals** (`"0.40"`: 36 in `engine.test.mjs`, 2 in `hostile.test.mjs`, 1 in
  `smoke-sheet-play-hits.test.mjs`), and **regenerates the sample table**. `sample-table.test.mjs:25` compares the
  committed `samples/dead-air.shadows-table.json` with `node tools/sample-table.mjs --stdout`, and its five characters
  are stamped `0.40`. AE5b's bump regenerated it the same way (`git log -- samples/`).
- **`phone-check`'s "frame fixture" row fails on `main` already** (18 frames differ: sheet main, character and trackers
  at 390, 768 and 1300; CH1's reviewer reproduced it in a scratch worktree). This order ships switched off (CHQ42), so
  with the switch off **no frame should move**. The builder runs `phone-check` on `main` and on the branch and reports
  that the same 18 differ, and doesn't re-record `tools/frame-fixture.json`.
- **Print's Loadout page is full** (Decision 290's shared blanks, `sheet.js:3738–3750`), and tests find it as
  `.p-page[2]` and the archetype page as the last `.p-page` (`smoke-sheet-archetypes-cards.test.mjs:262`,
  `smoke-sheet-archetypes-kinds.test.mjs:447`). A page of its own, inserted between them, moves neither (CHQ52).

**Carried over** (CH1's review, PR #483):
- **The order's misses:** (1) §9 claimed a glossary row shape (`forms` on a `from.rule` row) that the K2 guard
  (`engine.test.mjs:13883`, Decision 291) refuses. This order adds **no glossary rows** (§7). (2) §9's copy said "an hour's
  rest gives back 1" beside Slow Tide's **Rest 2 hours**. Every rate in this order's copy is checked against what can
  change it: a chopshop changes Integration, and a powered part's draw doubles while it integrates. No line here states
  a number another rule moves.
- **The build's miss:** `sheet.js` used `gm.js`'s `hoursText` (Decision 172). It now lives in `shared.js`. This order names
  where each new UI helper goes: Loadout's and print's in `sheet.js`, the switch in `shared.js`, the lock call in `wizard.js`.
  Nothing new goes in `gm.js`.
- **What CH1 built that this order uses:** one TOL count (`trackers.panel["tol-spent"].value`) with two writers
  (`Engine.gainExhaustion`, `Engine.restHours`), `tolLeft` as its one reader (now with `exhaustion`), and
  `tolControlHtml` drawn on Main's popover and Trackers. An NCI holder gets all of it through one more way to have the
  tracker (§8). The writer guard (`engine.test.mjs`, "CH1: a cast and a Cosmic Intervention…") stays as it is: this
  order adds no writer.
- **The review's note on the guard:** it picks out TOL calls by argument name. This order adds the second way to have
  the tracker, so §11 tightens it to read the panel's key, not a variable's name.

---

## 1. Goal and Done when

With the switch on, a player installs chrome on Loadout: an NCI from 0470's table, and parts of their own, each at a
place on the body. Frames hold Mods in their slots. A body that can't take chrome says why, and the engine refuses the
install, not just the button. An Enforcer locks with their Interpreter's Class I NCI, and an NCI holder works TOL with
CH1's card.

**Done when:**
- `?chrome=on` shows Loadout's **Cybernetics** section, and without it nothing of chrome shows (CHQ42).
- **Install an NCI** picks a class from 0470's five, and a body takes one. **Add your own part** installs a part with
  every field the plan's §2 lists. A Mod or Feature goes into a Frame with a free slot.
- A Vampire, a Werewolf (Forge Fang included) and anyone with Cyber Allergy see one line saying why, and nothing to
  install. An Arcanist installs mechanical and single-use parts but no NCI, and no powered part.
- Removing a Frame removes its Mods in the same change (CHQ30). Every install, edit and removal is one Undo.
- An Enforcer locked with the switch on has a Class I NCI (CHQ45). One locked before gets **Install your
  Interpreter's NCI**.
- An NCI holder has Main's TOL card, the strip's pill, the popover and Trackers' Tolerance block, with no Cascade.
- Print has a **Cybernetics** page for a character with chrome. The blank sheet is unchanged.
- A hostile `cyberware` comes out of `migrate()` safe. An Arcanist's NCI in a file loads, plays as absent, and says so.

## 2. Tier, versions, numbers

- **Tier:** Rule or shape.
- **Character schema:** **0.40 → N** (the next free schema version on `origin/main`; 0.41 if nothing else has taken it),
  with a `migrate()` step (§8).
- **App:** **no bump** while the switch is off (CHQ42). Nothing a player sees changes. This follows GM mode's switched-off
  sessions (`docs/log/shipped.md`: "The table file, switched off (table schema 0.1; no app, data or character bump)").
  The change's player-facing lines go to `docs/plans/cybernetics/changelog-pending.md` (§14), and chrome's launch
  release moves them into `CHANGELOG.md`.
- **Game data:** **minor bump.** `nciClasses`, `cyberwareRules` and the `chrome` keys are new content that changes a
  character's available choices (Decision 68), even switched off: the engine refuses an install by them.
- **Table, pack schema:** no change.
- **Decisions:** two, **N** and **N+1** (the next free numbers on `origin/main` when built), drafted in §3.
- **Flags:** none opened, none closed (CHQ44 says why Magical beings aren't flagged).

## 3. Decisions, drafted in full

```
N. **Chrome is installed on the body as `cyberware` rows: one gate says who may install what, a body takes one NCI from 0470's table, a powered part needs it, and Frames hold Mods in their slots.**
     *2026-12-18 · Ken + Claude · Touches: cyberware, Engine.chromeAllowed, Engine.nci, Engine.cyberware, Engine.installCyberware, Engine.editCyberware, Engine.removeCyberware, Engine.issuedCyberware, nciClasses, cyberwareRules, classifications chrome, archetype chrome, specialization chrome, Cyber Allergy, Enforcer Interpreter, Loadout Cybernetics section, print Cybernetics page, FEATURES.chrome, schema N, Decision 152, Decision 173, Decision 277, Decision 282, CH2a, CHQ42–CHQ52*
     - **Decided:** A character's `cyberware` holds one row per installed part, with every field a custom part needs (§8). `chrome` on a classification, an archetype, a specialization or a trait says `all`, `unpowered` or `none`: the most specific of classification, archetype and specialization sets it, and a trait only narrows. `Engine.chromeAllowed` is the one reader and says why. An NCI comes from `nciClasses`, one a body, with `all` only. A part with Energy above 0 that isn't single-use is powered and needs a working NCI. A Mod or Feature sits in a Frame with free slots, and removing a Frame removes them. The Enforcer's Interpreter installs a Class I at lock. Everything chrome shows sits behind `FEATURES.chrome`, off (173).
     - **Why:** Ken's plan (2026-12-18): install chrome like gear, with custom rows now and the catalog later in the same shape (CHQ3, CHQ10), and say who can't (CHQ7–CHQ9). One gate in the engine is what keeps a hostile file from running a powered part.
     - **Rejected:**
       - The gate on classification alone: the Arcanist is Mortal and still can't run an NCI (CHQ8), and Custom may break the rules (CHQ9).
       - Chrome as `gear` rows with a flag: gear has no location, side, Frame or Integration, and every gear reader would need to skip it.
       - A Loadout section shown without the switch: half a system can't ship visible (constraint 9, Decision 173).
     - **Replaces:** nothing. Extends 152 (a classification says what it may take) and 282 (Loadout holds what you carry). The Cyborg's `augments` table (277) stays as it is.
     - **Revisit if:** Ken's catalog (CH6) needs a row field this shape lacks, or Magical beings become an archetype of their own (CHQ44).
     - **Built:** schema N, game data (bump), PR (this one), log entry. No app bump (switched off).

N+1. **An NCI is a second way to have TOL's tracker: `tol: true` marks it, and the Cascade stays the caster's.**
     *2026-12-18 · Ken + Claude · Touches: Engine.tolLeft, archPanels, tol, overMax, cyberwareRules.tolPanel, tol-spent, Trackers' Tolerance block, Main's TOL card, the strip's TOL pill, the TOL popover, gearRowsHtml's Spellcasting line, Decision 340, Decision 346, CH1, CH2a*
     - **Decided:** The tracker TOL is read from is the one with `tol: true` (the Arcanist's and the Custom archetype's carry it). A character with a working NCI and no such panel gets `cyberwareRules.tolPanel`, with the same id (`tol-spent`), so the count is the same count. It has no `overMax`, so past zero opens no Cascade and lists no Aberrations. Main's card, the strip's pill, the popover and Trackers read it through `tolLeft` as they read a caster's. A Spellcasting line on written-in gear is offered to casters only (a Grimoire, or a `tol` panel that declares `overMax: "cascade"`).
     - **Why:** The plan's §1: casters and NCI holders work one number with one set of words (CH1). `overMax` says what happens past zero, which differs, so it can't also say where TOL lives.
     - **Rejected:**
       - Keying on the panel id `tol-spent`: an id read as a setting is what Decision 135 rules out.
       - An NCI tracker beside the caster's: two counts for one body (the plan's §1).
     - **Replaces:** Decision 340 in part (`tolLeft` read the tracker that declares `overMax: "cascade"`, "for every caster's card and pill": it now reads the `tol` tracker, a caster's or an NCI's). Decision 346 stands: its writers and words are unchanged.
     - **Revisit if:** something else gives TOL a tracker (a power, a drug) and wants different words on it.
     - **Built:** schema N with N, PR (this one), log entry.
```

Supersession marks the builder adds (`CLAUDE.md`, *Decisions*): on **340**, a `→ **Superseded in part by Decision N+1**`
line saying what changed, and the same mark on its `INDEX.md` §3 line. N's INDEX line goes under the topic that holds
277 (or a new *Cybernetics* topic, if INDEX's topics have none closer). N+1's goes beside 346's.

## 4. Questions for Ken

**Not yet answered.** Each has a default. A question Ken leaves blank is answered "Default".

| # | Question | Default |
|---|---|---|
| CHQ42 | Ship chrome switched off until it plays? | **Yes.** `FEATURES.chrome` is false, `?chrome=on` turns it on (Decision 173). Switched off, nothing of chrome shows: Loadout's section, print's page, the Enforcer's NCI at lock, the Interpreter's button. A file that already carries chrome keeps it untouched. No app bump; the lines wait in `plans/cybernetics/changelog-pending.md`. The release that sets it true is chrome's launch, **after CH3** (installed chrome that costs SAN and runs). Ken may pick CH2b instead |
| CHQ43 | The section's name, and the Cyborg's | **Cybernetics**, after Gear on Loadout. A saved Cyborg keeps its own "Installed Cybernetics" table under its own title, after it (CHQ12), so the jump bar never shows two sections of one name |
| CHQ44 | Which `chrome` wins | **Specialization over archetype over classification; a trait only narrows.** So the Arcanist's `unpowered` beats Mortal's `all`, the Forge Fang's `none` carries its own reason, Custom's `all` beats whatever classification a Custom names (Supernatural and Magical being too: CHQ9's "let it ride"), and Cyber Allergy narrows anyone to `none`. Magical beings aren't flagged: as data they exist only as a Custom's classification, where Custom rides. CHQ9's flag waits until they're an archetype |
| CHQ45 | The Enforcer's NCI | Installed **at Lock**, with the switch on: a Class I, **already integrated** (0 sessions: "years of living with the NCI"), marked as issued, so no price was paid. An Enforcer locked before this gets **Install your Interpreter's NCI** on Loadout, which does the same, once. Its Max SAN (CHQ14: yes) is CH2b's |
| CHQ46 | Integration for a Mod or Feature (0470 names only Implants and Upgrades, 1, and Frames and NCIs, 2) | A **powered** Mod or Feature takes **1 session**, as an Implant does. An unpowered part takes none: 0470's window is for "every newly installed **powered** cybernetic system". The NCI takes 2. A chopshop adds 1 to any part that has a window |
| CHQ47 | Show the NCI at half strength while it integrates now? (The plan put it in CH4) | **Yes.** `Engine.nci` is the one reader of its numbers, so it halves them from the start (rounded up, CHQ21), and the card never shows full numbers on half-strength hardware |
| CHQ48 | Upgrading the NCI | **Change class** on the NCI's card changes the same row's class. Integration starts over (2 sessions, +1 at a chopshop). The new class's price and where the work was done are typed then, as at install. An issued NCI stops being issued once upgraded |
| CHQ49 | Does adding your own part spend Çredits? | **No**, as adding your own gear doesn't. Its price is stored (what you paid, after any chopshop discount). **Buy**, which pays from your Çredits, comes with the catalog (CH6) |
| CHQ50 | Removing the NCI while powered parts are installed | **Allowed**, after a confirm that names them. They stay installed and read "Needs an NCI to run". The Chrome panel (CH3) won't run them |
| CHQ51 | The SAN cost, before CH2b reads it | Asked at install (a rolled cost typed in, 0470's 1d4 or 1d6) and stored on the row, shown in its line. Max SAN starts reading it in CH2b. Switched off, no player sees the gap |
| CHQ52 | Where print puts chrome | **A page of its own, "Cybernetics", after Loadout**, only for a character with an NCI or any part: the NCI's numbers, then the parts by location. The blank sheet and every other page are unchanged (Decision 96's front page, 290's Loadout blanks) |

## 5. The assumption sweep

Found by grepping `tolLeft(`, `overMax`, `archPanels(`, `"cascade"`, `tol-spent`, `renderShLoadout`, `type!=="table"`,
`Installed Cybernetics`, `augments`, `classification`, `cyber-allergy`, `enforcer`, `forge-fang`, `[data-lock]`,
`buildExport(`, `FEATURES`, `featureOn(`, `"0.40"`, `p-page`, `schemaVersion` and `sample-table`.

| What | Today (where) | After |
|---|---|---|
| `Engine.tolLeft` | The tracker with `overMax: "cascade"` (`engine.js:5070`) | The tracker with `tol: true`. Shape unchanged (N+1) |
| `archPanels` | The archetype's panels, filtered by `when`, `origin`, `perPool` (`engine.js:5344–5353`) | The same, plus `cyberwareRules.tolPanel` when `nci(ch)` works and no panel has `tol: true`. Never two |
| Arcanist's and Custom's TOL panels | `overMax: "cascade"` (`shadows-data.js:2669`, `3704`) | Also `"tol": true`. Nothing else changes (F56's flag stays on Custom's) |
| `keepCurrentTOL` (Drained) | Shifts every `max: "TOL"` tracker in `archPanels` (`engine.js:4539`) | **Unchanged.** It reaches the NCI's panel too, which is right: it's the same count. The Cyborg's `tolerance-load` it already reaches |
| Trackers' Tolerance block | Gated on `p.overMax==="cascade"` (`sheet.js:2055`) | Gated on `tl && tl.panelId===p.id`, as the block already checks. The Cascade panel past zero only where `p.overMax==="cascade"`. **Without this, an NCI holder's panel falls to the generic branch and draws the old − and + (CH1's trap)** |
| Trackers' Aberrations | `archPanels(ch).some(x=>x.overMax==="cascade")` (`sheet.js:2080`) | **Unchanged** (a reader checked): an NCI holder has no Aberrations section |
| Main's TOL card | Drawn when `tolLeft` (`sheet.js:597–600`) | **Unchanged in code.** An NCI holder now has it. "Exhausted" at 0 or below, as for a caster |
| The strip's TOL pill | Drawn when `tolLeft` (`sheet.js:367–368`) | **Unchanged in code** (a twin). The pinned vitals drawer draws the same strip (`app.js:189–204`) |
| The TOL popover | `tolLeft`, `casting`, `archPanels` (`sheet.js:1934–1942`) | **Unchanged in code.** For an NCI holder: no Cast a spell (no Grimoire), no Ask your patron (no Origin), the link "Tolerance on Trackers" |
| Written-in gear's Spellcasting line | `casts = grimoire panel \|\| tolLeft` (`sheet.js:2680`) | `casts = grimoire panel \|\| (tolLeft's panel declares overMax "cascade")`. An Enforcer is not offered it (N+1) |
| `casting`, `interventions`, `gainExhaustion`, `restHours`, `restRate` | Read `tolLeft` (`engine.js:5099–5140`, `7368–7390`) | **Unchanged.** `casting` needs a Grimoire, interventions an Origin. Gain and Rest now work for an NCI holder: that's the point |
| Loadout | Weapons, Armor, Gear, then `table` panels (`sheet.js:3206–3222`) | Weapons, Armor, Gear, **Cybernetics** (switch on), then `table` panels (a Cyborg's after it, CHQ43) |
| The jump bar | `sectionList("lo")` from the sections drawn (`sheet.js:3210`) | Gains "Cybernetics" when it's drawn. `smoke-sheet-archetypes-kinds.test.mjs:275` checks it's one row |
| Print | Four pages: front, Skills, Loadout, Archetype (`sheet.js:3752`) | A Cybernetics page between Loadout and Archetype for a character with chrome (CHQ52). `.p-page[2]` and the last page stay where tests read them |
| `newCharacter` | No `cyberware` (`engine.js:143`) | `cyberware: []` beside `gear`, `weapons`, `armor` |
| `migrate()` | Passes an unknown `cyberware` through (probe above) | The gate (§8). Schema N stamped |
| Lock | `wizard.js:1334–1342` | With the switch on, `Engine.installIssued(ch)` before `buildExport` (CHQ45). The function is the engine's; the switch is read in `wizard.js` |
| `FEATURES` | `{ gm:true, crank:true }` (`shared.js:128`) | `{ gm:true, crank:true, chrome:false }`. `applyFeatureQuery` already reads every key |
| Classifications | No chrome (`shadows-data.js:1136–1162`) | `chrome` and `chromeNote` on each (Mortal, Other `all`; Supernatural `none`; Magical being `none`, ridden over by Custom) |
| Arcanist, Custom, Forge Fang, Cyber Allergy | No chrome keys | Arcanist `unpowered`; Custom `all`; the `forge-fang` specialization `none`; Cyber Allergy `none`; each with its `chromeNote` |
| The Enforcer | Interpreter line only (`shadows-data.js:2869`) | `issues: [{ "category": "nci", "class": "class-i" }]` on the specialization. Its text is Ken's (`crb-catch-up.md` › 0412) and **isn't edited here** |
| `canBuyAdvantage` (152) | Reads `classification.advantages` | **Unchanged.** `chrome` is a second field beside it, read only by `chromeAllowed` |
| Sample table | Five characters at `0.40` (`samples/dead-air.shadows-table.json`) | Regenerated by `node tools/sample-table.mjs`: each gains `cyberware: []` and schema N. No other change. **An expected break**, not a stop |
| GM mode | A seat's sheet draws the sheet's renderers, inert (Decision 256) | **Unchanged.** A seat with chrome shows Loadout's section and the TOL card read-only. Nothing new in `gm.js` |

**Which guards read a value this changes?** `tolLeft`'s callers (the rows above). `engine.test.mjs:1813` asserts the
Arcanist panel's `overMax` (still true). `engine.test.mjs:16129` finds Custom's TOL panel by `overMax` (still true). The
data-key guard (Decision 135, `engine.test.mjs`): every key this order adds must be read (§8 lists only keys this order
reads). The CH1 writer guard (§11 tightens it). `hostile.test.mjs`'s junk files (a `cyberware` junk case joins them).
**Where does each new line render?** Loadout's section and print's page. The TOL card and its twins, for an NCI holder.
**Where it doesn't:** Main has nothing new but the TOL card. No Chrome panel (CH3), no SAN move (CH2b).
**What text points at what this changes?** The Interpreter line (Ken's, untouched; noted for the voice pass).
`tolLeft`'s comment (`engine.js:5063`, "the tracker that declares `overMax: "cascade"`") and Trackers' comment
(`sheet.js:2053`) say `tol`. The `archPanels` comment gains the NCI's panel. `renderShLoadout`'s comment ("a Cyborg's
Installed Cybernetics") gains the section.

## 6. Read first

- `CLAUDE.md`: constraints 6, 7, 8 and 10, *Versions* (the character and game-data rows), *Change tiers*, *Decisions*.
- `docs/SCHEMA.md` §3 (the character shape, which gains `cyberware`) and §4: Decisions **68**, **135**, **152**,
  **172**, **173**, **214**, **256**, **277**, **282**, **290**, **340**, **346**.
- `private/crb/0470_Cybernetics.md`: *Categories*, *Body Locations*, the *NCI Tiers* table, *Integration*, *Where the
  Work Gets Done*, *How to Read an Entry*.
- `src/engine/engine.js`: `newCharacter`, `migrate`, `archPanels`, `tolLeft`, `keepCurrentTOL`, `classification`,
  `specializationIds`, `addCustomLoadout`, `randomChars`.
- `src/ui/sheet.js`: `renderShLoadout`, `gearRowsHtml`, `renderShTrackers`' tracker loop, the print builder's Loadout
  page and `pArchetypePage`. `src/ui/shared.js`: `FEATURES`, `featureOn`, `askFirst`. `src/ui/wizard.js`: the
  `[data-lock]` handler.

## 7. Out of scope

- **No SAN.** Max SAN doesn't read `sanCost` yet; that's CH2b (CHQ51).
- **No running chrome.** No Chrome panel, no toggles, no draw, no Overdraw, no `trackers.chrome`: CH3.
- **No Integration countdown.** `integrating` is set at install and shown. A logged session and a Downtime check take it
  down in CH3.
- **No EMS, Aux, System Failure or EM pulse**: CH4. Firewall and NSB are shown, never rolled.
- **No catalog, no Buy** (CHQ49): CH6. A row with a catalog `id` is kept and shown as missing (§8).
- **No grants from parts.** A part's bonus reaching stats and Skills is CH3's.
- **No glossary rows** for NCI, Frame or Integration (CH1's carried-over miss). Help's words come with CH3's panel.
- **No edit to the Enforcer's Interpreter text** or any CRB-quoted line. 0412's rewrite is Ken's.
- **No change to the Cyborg** (CHQ12, Decision 277), to `gm.js`, or to `tools/sample-table.mjs` (only its output is
  regenerated).
- **No wizard step** (W194).

## 8. The shapes

**Game data** (only keys this order reads):

```js
// classifications[]: two new keys each
{ "id": "mortal", …, "chrome": "all", "chromeNote": "" }
{ "id": "supernatural", …, "chrome": "none", "chromeNote": "Supernatural bodies don't take chrome." }
{ "id": "magical-being", …, "chrome": "none", "chromeNote": "A magical being's body doesn't take chrome." }   // Custom's all rides over it (CHQ44)
{ "id": "other", …, "chrome": "all", "chromeNote": "" }
// archetypes: arcanist { "chrome": "unpowered", "chromeNote": "An NCI would cut your channel to the Aether: mechanical and single-use chrome only." }
//             custom   { "chrome": "all" }
// specialization forge-fang { "chrome": "none", "chromeNote": "Your chrome is your powers. They're on Character." }
// specialization enforcer   { "issues": [{ "category": "nci", "class": "class-i" }] }
// disadvantage cyber-allergy { "chrome": "none", "chromeNote": "Cyber Allergy: your body rejects all cybernetics." }

"nciClasses": [   // 0470's table; ids immutable
  { "id": "class-i",   "name": "Class I",   "models": "Commercial / Duty-Issue",        "ems": 1, "aux": 1, "firewall": 1, "nsb": 5,  "sanCost": 2, "cost": 1000 },
  { "id": "class-ii",  "name": "Class II",  "models": "Raptor Z4",                      "ems": 2, "aux": 2, "firewall": 2, "nsb": 10, "sanCost": 2, "cost": 2500 },
  { "id": "class-iii", "name": "Class III", "models": "Xenith DS, KoreSpark Series III", "ems": 3, "aux": 3, "firewall": 3, "nsb": 15, "sanCost": 3, "cost": 5500 },
  { "id": "class-iv",  "name": "Class IV",  "models": "Whitehawk G7, Slipstream X5",    "ems": 4, "aux": 4, "firewall": 4, "nsb": 20, "sanCost": 3, "cost": 8500 },
  { "id": "class-v",   "name": "Class V",   "models": "MinMax Turbo, X-127 Viper",      "ems": 5, "aux": 5, "firewall": 5, "nsb": 25, "sanCost": 4, "cost": 11000 }
],
"cyberwareRules": {
  "categories": [ { "id": "implant", "name": "Implant", "window": 1 }, { "id": "upgrade", "name": "Upgrade", "window": 1 },
                  { "id": "frame", "name": "Replacement (Frame)", "window": 2, "givesSlots": true },
                  { "id": "mod", "name": "Mod", "window": 1, "inFrame": true }, { "id": "feature", "name": "Feature", "window": 1, "inFrame": true } ],
  "nciWindow": 2,
  "locations": [ { "id": "head", "name": "Head" }, { "id": "torso", "name": "Torso" },
                 { "id": "arm", "name": "Arm", "sided": true }, { "id": "hand", "name": "Hand", "sided": true },
                 { "id": "leg", "name": "Leg", "sided": true }, { "id": "foot", "name": "Foot", "sided": true },
                 { "id": "full", "name": "Full System" } ],
  "chopshop": { "window": 1, "discountHint": "20–30%" },
  "tolPanel": { "id": "tol-spent", "type": "tracker", "title": "Tolerance", "max": "TOL", "tol": true,
                "note": "Your chrome runs on it. Exhaustion lowers it.", "atMax": "Exhausted." }
}
```

The table's numbers are pinned against the mirror by a test that reads `0470_Cybernetics.md`'s *NCI Tiers* table
(*How exact to be*: a list the order writes by hand is checked by script).

**The character** (schema N):

```js
cyberware: [   // one row per installed part; the NCI is a row too
  { rid: "CY-XXXXXXXX",            // own id, "CY-" + 8 of randomChars, unique in the list
    custom: true,                  // CH2a writes only custom rows; a catalog row is { rid, id, …choices } (CH6)
    category: "implant"|"upgrade"|"frame"|"mod"|"feature",
    name: "Arm blade",             // 1–80 chars
    location: "arm", side: "left"|"right"|null,   // side only for a sided location; a Mod's are its Frame's
    frame: null | "CY-…",          // a Mod or Feature: the Frame it sits in
    energy: 0,                     // whole, 0–99; above 0 and not singleUse = powered
    draws: "sustained"|"use",
    modSlots: 0,                   // whole, 0–9: a Frame gives them, a Mod or Feature needs them (at least 1)
    sanCost: null | 0–20,          // the cost as rolled or listed (CHQ51); null = not typed
    restorative: false, singleUse: false,
    price: null | whole ≥ 0,       // what was paid, after a discount (CHQ49)
    shop: null | { name: "Doc Ruiz", chopshop: true, discount: 25 },   // name ≤ 80; discount whole 0–100
    integrating: 0,                // sessions left; set at install (§2, CHQ46), counted down from CH3
    issued: false,                 // the Interpreter's NCI (CHQ45)
    notes: "" },                   // ≤ 2000 chars
  { rid, custom: true, category: "nci", class: "class-i", price, shop, integrating, issued, notes }
]
```

**`migrate()`** (the step for schema N): `cyberware` that isn't an array becomes `[]`. A row that isn't a plain object is
dropped. A custom row with no name or an unknown category is dropped. A catalog row (`id`, no `custom`) is kept as is.
Every number is coerced and clamped as above. A missing or duplicate `rid` gets a new one. A `frame` that names no
Frame row becomes `null`, so the Mod stays installed, "not in a Frame". A second NCI row is kept (readers use the
first, and Loadout says "A body takes one NCI" on the rest). Nothing is computed into a row. A file from before N gets
`cyberware: []`.

**The engine:**

```js
Engine.chromeAllowed(ch)
  // → { level: "all"|"unpowered"|"none", why: "" | <the chromeNote that set or narrowed it> }
  // Total: anything unreadable is { level:"all", why:"" } for a character with no archetype, else what it can read.
Engine.nci(ch)
  // → null (no NCI row, or chromeAllowed isn't "all": then { off: true, why } instead of null when a row exists)
  // → { rid, id, name, models, ems, aux, firewall, nsb, sanCost, cost, integrating, half, issued, price, shop }
  //   numbers halved, rounded up, while integrating > 0 (CHQ47); `half` says so
Engine.cyberware(ch)
  // → { allowed, nci, rows: [ { rid, name, category, categoryName, location, locationName, side, frame, frameName,
  //       energy, draws, powered, modSlots, slotsUsed, sanCost, restorative, singleUse, price, shop, integrating,
  //       issued, notes, missing?, dead?: "Needs an NCI to run." } ], byLocation: [ { id, name, rows } ], extraNci: [rid] }
Engine.installCyberware(ch, row)      // → { ok:true, rid, name } | { ok:false, why }
Engine.editCyberware(ch, rid, patch)  // the same checks; category and frame can't change → { ok, name } | { ok:false, why }
Engine.removeCyberware(ch, rid)       // a Frame takes its Mods → { ok:true, removed:[names] } | { ok:false, why }
Engine.issuedCyberware(ch)            // what the specialization issues that isn't installed → [ { category, class, name } ]
Engine.installIssued(ch)              // installs those, issued and integrated → { ok, installed:[names] }
```

- **Install's checks**, in order, each with its `why`: `chromeAllowed` isn't `none`; a name; a known category and
  location; a side for a sided location, none otherwise; an NCI needs `all` and no NCI yet ("A body takes one NCI.");
  a powered part needs a working NCI ("A powered part needs an NCI. Install one first, or make it single-use."); a Mod
  or Feature needs a Frame with as many free slots as it needs ("That Frame has 1 Mod Slot free."). `integrating` is
  set by the engine (category's window, `nciWindow` for an NCI, + `chopshop.window` at a chopshop; 0 for an unpowered
  part and for an issued one). Install never trusts a caller's `rid` or `integrating`.
- **Edit** runs the same checks on the merged row. It can't shrink a Frame's slots below what's in them. On the NCI it
  changes `class` (CHQ48): Integration starts over and `issued` goes false.
- **Remove** of a Frame removes its Mods and Features in the same call. Remove of the NCI is allowed (CHQ50).
- **Total** (constraint 8): every reader returns a result for `{}`, `null`, a character `migrate()` can produce, and a
  hostile row. Every writer returns `{ ok:false, why }` on bad input and never throws.

## 9. The UI

**Loadout › Cybernetics** (switch on), after Gear and before any `table` panel:

- **When `chromeAllowed` is `none`:** the section heading and one line, the `why`. Nothing to install. Rows already
  installed (a file, or a trait taken after) still list, each with **Remove**.
- **The NCI card**, first, when there is one: "Class I NCI" and its models; EMS, Aux, Firewall, NSB (+5%); "Integrating:
  half strength, 2 sessions left" while it integrates; "Issued by your Interpreter" when issued; price and where the
  work was done otherwise. **Change class** and **Remove**. An Arcanist's NCI from a file reads, in place of the
  numbers, the `why` ("An NCI would cut your channel to the Aether…") with **Remove**.
- **Parts by location**, in `cyberwareRules.locations`' order, a location shown only when it has rows. A Frame lists its
  Mods and Features under it, with "2 of 4 Mod Slots used". A row reads its name, then category · location (side) ·
  Energy n, sustained or per use (or "passive" at 0) · SAN n · where the work was done; "Integrating: 1 session left,
  double Energy" while it integrates; "Needs an NCI to run" when powered without one. **Edit** and **Remove**.
- **Buttons:** **Install an NCI** (with `all` and no NCI), **Add your own part** (unless `none`), **Install your
  Interpreter's NCI** (when `issuedCyberware` has one).
- **Install an NCI** opens a dialog: the five classes as choices, each with its numbers, SAN cost and price; where the
  work was done (a clinic, or a chopshop with its name and discount, the field hinting "20–30%"); the price paid (filled
  from the class and the discount, editable). **Install**.
- **Add your own part** opens a dialog with every field of §8's row: Name, Category, Location (and Side when sided), or
  for a Mod or Feature, the Frame it goes in (only Frames with a free slot; none, and the choice says "Install a Frame
  first"); Energy; Sustained or Per use; Mod Slots ("gives" for a Frame, "needs" for a Mod or Feature, hidden otherwise);
  SAN cost; Restorative; Single-use; Price; where the work was done; Notes. **Install** is refused in place with the
  engine's `why` and keeps what was typed. **Edit** opens the same dialog filled, with **Save**.

**Where things land:**

| Press | Writes | Focus after | Log |
|---|---|---|---|
| Install (part dialog) | `installCyberware` | The new row's **Edit**; the dialog closes | "Installed Arm blade (left arm)" |
| Install (NCI dialog) | `installCyberware` with the class | The NCI card's **Change class** | "Installed a Class II NCI" |
| Save (edit) | `editCyberware` | The row's **Edit** | "Edited Arm blade" |
| Change class → Install | `editCyberware` on the NCI | **Change class** | "Upgraded the NCI to Class III" |
| Remove (a part with nothing in it) | `removeCyberware` | The next row's **Edit**, else **Add your own part** | "Removed Arm blade" |
| Remove (a Frame with Mods, or the NCI with powered parts) | after a confirm that names what goes or stops (`askFirst`) | As above | "Removed Cyber arm and 2 Mods" / "Removed the NCI" |
| Install your Interpreter's NCI | `installIssued` | The NCI card's **Change class** | "Installed your Interpreter's Class I NCI" |
| Lock, an Enforcer (switch on) | `installIssued` inside the lock | As today | None of its own: it's part of the locked character |

Each is one `commit()` and one Undo. The dialogs follow the existing modal's focus rules (Escape closes and returns focus
to the button that opened it).

**The TOL card for an NCI holder:** CH1's card, pill, popover and Trackers block, unchanged, reading
`cyberwareRules.tolPanel`'s title, note and `atMax`. No Cast a spell, no Ask your patron, no Cascade.

**Print:** a "Cybernetics" page after Loadout for a character with an NCI or any part (CHQ52): the NCI's line (class,
EMS, Aux, Firewall, NSB, integrating), then one table of parts (Part, Category, Location, Energy, SAN, Notes),
Frames' Mods indented under them. No page on the blank sheet or for a character with none.

**At 375px** the section and both dialogs don't overflow sideways (document `scrollWidth` = `clientWidth`).

**Copy** (drafted; **marked for a voice pass** before merge):
- Section: **Cybernetics**. Empty: "Nothing installed."
- The `chromeNote`s in §8.
- NCI card: "Integrating: half strength, n session(s) left"; "Issued by your Interpreter".
- Rows: "passive", "sustained", "per use"; "Integrating: n session(s) left, double Energy"; "Needs an NCI to run";
  "n of m Mod Slots used"; "Not in a Frame".
- Buttons: **Install an NCI**, **Add your own part**, **Install your Interpreter's NCI**, **Change class**.
- Refusals: §8's `why`s.
- The NCI's TOL panel: note "Your chrome runs on it. Exhaustion lowers it.", `atMax` "Exhausted." (no rate stated:
  CH1's carried-over miss).
- Every line with a number reads it from the row or the data: "double Energy" is 0470's rule for any powered part in
  its window, and no line names a session count it didn't compute.

No flag ids, no "TBD", no build state (constraint 9).

## 10. Worked examples, as named tests

Write these first and show each failing on `main` (or say why it already passes).

1. **`tests/engine.test.mjs`: "CH2a: who may take chrome, and why"**. Over every archetype and specialization in the
   data (not a list written here): a Professional `all`; an Arcanist `unpowered` with its note; a Vampire and a
   Werewolf `none` with Supernatural's note; a Forge Fang `none` with its own note; a Custom naming Supernatural `all`;
   any of them with Cyber Allergy `none` with its note.
2. **`tests/engine.test.mjs`: "CH2a: a body takes one NCI, from 0470's table, halved while it integrates"**. A
   Professional installs `class-ii` at a clinic: `integrating` 2, `nci(ch)` reads EMS 1, Aux 1, Firewall 1, NSB 5
   (half of 2, 2, 2, 10, rounded up) and `half: true`. With `integrating` set to 0 by hand: 2, 2, 2, 10. A second NCI is
   refused ("A body takes one NCI."). At a chopshop, `integrating` is 3. The table's numbers match the mirror's
   *NCI Tiers* table, read from `private/crb/0470_Cybernetics.md`.
3. **`tests/engine.test.mjs`: "CH2a: a powered part needs an NCI; an Arcanist carries only mechanical and single-use"**.
   A Professional with no NCI: a passive implant installs (`integrating` 0); an Energy 2 arm blade is refused with its
   `why`; the same blade marked single-use installs. With an NCI, the blade installs with `integrating` 1. An Arcanist:
   the passive implant and the single-use part install; the NCI and the powered blade are refused with the Arcanist's
   note.
4. **`tests/engine.test.mjs`: "CH2a: Frames hold Mods in their slots, and take them out with them"**. A left-arm Frame
   with 4 slots; a Mod needing 3 goes in; a Mod needing 2 is refused ("That Frame has 1 Mod Slot free."); a Mod needing 1
   goes in, and both read the Frame's location and side. Shrinking the Frame to 3 slots is refused. Removing the Frame
   returns `removed` with all three names and leaves `cyberware` empty.
5. **`tests/engine.test.mjs`: "CH2a: an NCI gives TOL's tracker, with no Cascade"**. A Professional's `tolLeft` is
   `null` before and `{ panelId:"tol-spent", … }` after an NCI. `gainExhaustion(ch, 2)` moves the same count. The
   panel has no `overMax`. A Custom with Uses magic and an NCI has one `tol` panel (its own, with `overMax`). Removing the
   NCI makes `tolLeft` `null` again, and the count stays stored.
6. **`tests/engine.test.mjs`: "CH2a: the Enforcer's Interpreter issues a Class I NCI, once"**. An Enforcer:
   `issuedCyberware` lists one; `installIssued` installs it with `issued: true`, `integrating` 0 and no price;
   `issuedCyberware` is then empty, and a second `installIssued` installs nothing. After Change class to `class-ii`,
   `issued` is false and `integrating` 2. A Professional who isn't an Enforcer is issued nothing.
7. **`tests/smoke-sheet-play-loadout.test.mjs`: "CH2a: Loadout installs chrome, one Undo each"**. With `?chrome=on`
   (the harness's storage key), a Professional: Install an NCI (Class I) → the card shows its numbers halved and
   "2 sessions left"; Add your own part: a left-arm Frame with 4 slots → a Mod in it; each is one audit entry with
   §9's labels; Undo after each puts it back. Removing the Frame asks first, names the Mod, and removes both.
8. **`tests/smoke-sheet-play-loadout.test.mjs`: "CH2a: a body that can't take chrome says why"**. A Vampire: the
   section shows Supernatural's note and no Install buttons. An Arcanist: no Install an NCI, Add your own part present;
   a file with an NCI row shows its card with the note in place of numbers and Remove. A Professional with Cyber Allergy
   and an implant: the note, the row and its Remove.
9. **`tests/smoke-sheet-play-loadout.test.mjs`: "CH2a: switched off, nothing of chrome shows"**. Without the switch: no
   Cybernetics section, no Install buttons, no print page, and an Enforcer locks with `cyberware` empty. A file carrying
   rows keeps them through a save untouched.
10. **`tests/smoke-sheet-strip.test.mjs`: "CH2a: an NCI holder works TOL on the card, the pill, the popover and
    Trackers"**. A Professional with an NCI: Main's card, the strip's pill, the popover (Gain Exhaustion, Rest, no Cast a
    spell) and Trackers' Tolerance block with **Gain Exhaustion**, not the generic − and +. Past zero, no Cascade panel
    and no Aberrations section.
11. **`tests/smoke-sheet-play-loadout.test.mjs`: "CH2a: an Enforcer isn't offered Spellcasting on written-in gear"**.
    An Enforcer with its NCI opens a written-in gear row: no Spellcasting line. A caster still gets one (AE4's test
    stands).
12. **`tests/smoke-sheet-archetypes-cards.test.mjs`: "CH2a: print gives chrome a page of its own"**. A character with
    an NCI and two parts: a "Cybernetics" page between Loadout and Archetype with the NCI's line and both parts, a Mod
    under its Frame. The blank sheet and a character with none have four pages, as before.
13. **`tests/smoke-roster.test.mjs`: "CH2a: an Enforcer locked with the switch on carries its NCI"** (the file that
    already presses `[data-lock]`): the wizard's Lock with the switch on gives a Class I, issued; with it off, none.

## 11. Tests beyond the examples

- **Totality:** every reader and writer of §8 on `{}`, `null`, `undefined`, a number, a Professional, a Vampire, a
  Werewolf, and a character with a hostile `cyberware`. Readers return; writers return `{ ok:false, why }`.
- **Hostile** (`hostile.test.mjs`): `cyberware` as a string, an object, an array of junk (numbers, `null`, rows with a
  negative Energy, `"lots"` slots, a 10,000-char name, a duplicate `rid`, a Mod naming a missing Frame, three NCIs, an
  unknown category, a `__proto__` key). Every number out of `migrate()` is a number in range; nothing throws; a Mod with
  a missing Frame is kept with `frame: null`. An Arcanist file with an NCI: `nci(ch)` is `{ off:true, why }` and
  `tolLeft` is `null`.
- **Round trip** (constraint 8): `cyberware` survives `migrate(buildExport(ch))` unchanged, and a file from schema 0.40
  gains `[]`.
- **Undo** writes only inside the character (Decision 124): an install undone leaves `cyberware` as it was.
- **"Nothing else moves":** before touching the engine, snapshot every computed output over every archetype,
  specialization and trait on `main` in a scratch worktree (CH1's reviewer's `snap.mjs` is a fine start: `derived`,
  `tolLeft`, `casting`, `aberrationState`, `castingPool`, `archPanels`, `validate`), and diff the branch. Expected:
  nothing, since no character in it holds chrome. Then add an NCI to each and check only `tolLeft` and `archPanels`
  move.
- **The writer guard, tightened:** CH1's guard finds `adjustPanelTracker` calls by argument name. Rewrite it to read
  `engine.js` for every `adjustPanelTracker(` call outside `gainExhaustion`, `restHours` and its own definition, and
  refuse any whose panel argument isn't `panel.id` of a `panel = sfrTrackerPanel(ch)` (today's four: `engine.js:2092`,
  `5553`, `5606`, `5639`). A new caller has to be named in the guard on purpose. Mutation-test it
  twice: CH1's (put `applyCast`'s old write back) and a new one (`adjustPanelTracker(ch, tolLeft(ch).panelId, 1)` in
  `installCyberware`).
- **The gate in the engine, not the button:** mutation-test example 3 by removing the powered-needs-NCI check from
  `installCyberware` (the button's hiding isn't a second path: the engine test calls the engine). And example 1 by making
  a trait's `chrome` widen instead of narrow.
- **The Trackers gate:** mutation-test example 10 by putting `p.overMax==="cascade"` back at `sheet.js:2055`. The NCI
  holder's block must fall to the generic − and + and the test fail.
- **Voice** (`voice.test.mjs`): render Loadout and print for a Professional with chrome, a Vampire, an Arcanist and an
  Enforcer: no flag id, no "TBD", no "CHQ", no decision number.
- **The data-key guard** (Decision 135) passes with every new key read.

## 12. Steps

1. `git submodule update --init private`, then `npm run test:fast`.
2. Take the "nothing else moves" snapshot on `main` (§11), in a scratch worktree with its own `npm ci`.
3. Write §10's examples; show them failing on `main`.
4. Data: `nciClasses`, `cyberwareRules`, the `chrome` keys and notes, the `tol` keys on both TOL panels, the Enforcer's
   `issues`; game-data bump. `npm run test:fast`.
5. Engine: `newCharacter`, the `migrate()` step and schema N, `chromeAllowed`, `nci`, `cyberware`, the writers,
   `issuedCyberware`, `installIssued`; `tolLeft` and `archPanels` (N+1). Update the schema literals and regenerate the
   sample (`node tools/sample-table.mjs`). `npm run test:fast`.
6. UI: `FEATURES.chrome` (`shared.js`); Loadout's section and dialogs and the print page (`sheet.js`); the Trackers
   gate and `gearRowsHtml`'s `casts` (`sheet.js`); Lock's call (`wizard.js`). `npm run test:fast && npm run test:sheet &&
   npm run test:wizard`.
7. The rest of §10 and §11, the expected breaks (§13). `npm run test:sheet && npm run test:table` (a seat's sheet
   draws Loadout).
8. Decisions N and N+1, the mark on 340, INDEX, SCHEMA §3's character shape, `changelog-pending.md`, STATE, the plan's
   CH2a row, the log, `shipped.md`.
9. Dev preview (`shadows-dev-preview`, `?chrome=on`): a Professional (NCI, a Frame with two Mods, a removal), an
   Enforcer through Lock, a Vampire, an Arcanist, and the TOL card past zero for the NCI holder, at desktop and 375px.
   Then without the switch: none of it. `npm run phone-check` on `main` and on the branch (the same 18 frames, §header).
10. `npm run verify`, in **one foreground call**; quote its exit code and `# fail` line in the PR.

## 13. Stop and ask

**Stop and ask the conductor** if:
- Any test outside the expected list breaks for a reason the order doesn't cover.
- The sample table changes in anything but `cyberware: []` and the schema stamp.
- `phone-check` reports a frame differing that `main` doesn't, with the switch off.
- A `chrome` rule would need an archetype id in code (Decision 135).
- Something other than `gainExhaustion` and `restHours` would write the TOL count (CH1's rule).
- The data-key guard refuses a key this order needs, and reading it would mean showing something §9 doesn't.
- The CRB mirror's NCI table disagrees with §8's.

**Expected breaks (not stops; update them in the same change):** the 39 `"0.40"` schema literals (`engine.test.mjs`,
`hostile.test.mjs`, `smoke-sheet-play-hits.test.mjs`); `samples/dead-air.shadows-table.json`, regenerated; the
game-data version literals the bump moves; any test that lists `FEATURES`' keys; a docs test pinning SCHEMA §3's
character shape.

## 14. Close-out

Follow the `close-the-session` skill for **Rule or shape**, with the switch off:
- Decisions N and N+1 with their INDEX lines, and the mark on 340.
- **No app bump, no `CHANGELOG.md` line** (CHQ42). Instead, `docs/plans/cybernetics/changelog-pending.md`, new, in
  player voice, for chrome's launch:
  "- **Install chrome.** Loadout's new Cybernetics section installs an NCI from Class I to Class V, and parts of your
  own on the body, Frames with their Mods in their slots. If your body can't take chrome, it says why. An Enforcer
  starts with their Interpreter's Class I NCI. Running an NCI gives you TOL's card, as a caster has."
  If a docs test refuses an unknown root or plans file, stop and ask.
- Game-data bump; character schema N; SCHEMA §3.
- STATE rewritten where it names CH2a; the plan's CH2a row marked built; a log entry; a `shipped.md` row ("switched
  off").
- **PR title:** `CH2a: Chrome on the body, switched off (Decisions N, N+1)`.
- **PR body:** the template's sections, plus **The strings, as they render** (for the voice pass), **Where the order
  didn't fit** (empty is fine), and the phone-check comparison with `main`.

**Review checklist:**
- With `?chrome=on` in the browser: install an NCI and a Frame with Mods, edit one, remove the Frame (its Mods go
  too), undo each. Also at 375px, and on a seat's sheet in GM mode (read-only, Decision 256).
- Without the switch, nothing of chrome on any tab, in print, or at Lock.
- A Vampire, a Forge Fang, an Arcanist and a Cyber Allergy holder each say why, and the engine refuses their installs
  (call it, not only the button).
- An NCI holder's Trackers block draws **Gain Exhaustion**, not − and +; past zero, no Cascade.
- An Enforcer isn't offered Spellcasting on written-in gear.
- The tightened writer guard fails on both mutations.
- `migrate()` on §11's hostile file: every number in range, nothing thrown.
- The sample table's diff is only `cyberware: []` and the schema stamp.
- The "nothing else moves" diff is empty for characters without chrome.
- No app version moved; game data and schema did.

## 15. Handing it over

The two prompts in `WORK-ORDERS.md` with this order's path, `docs/plans/cybernetics/CH2a-chrome-on-the-body.md`, and
these traps:
- **Trackers' gate is `overMax`.** Change it to the `tol` panel or the NCI holder gets CH1's old − and + back.
- **`gearRowsHtml` reads `tolLeft` as "casts".** An Enforcer would be offered Spellcasting.
- **`archPanels` must never return two `tol` panels.** A Custom with Uses magic and an NCI keeps its own.
- **The switch lives in the UI, the gate in the engine.** The engine refuses an install whatever the switch says; the
  switch only hides. Lock reads the switch in `wizard.js` and calls the engine.
- **Don't edit the Enforcer's Interpreter text or any CRB-quoted line.** 0412's rewrite is Ken's.
- **Only add data keys this order reads.** Removal's 25%, the System Failure table and Aux's rules are later sessions'.
- **The schema bump regenerates the sample.** Run `node tools/sample-table.mjs`; its diff is only the new field and the
  stamp.
- **New UI helpers go in `sheet.js`** (Loadout, print), `shared.js` (the switch) and `wizard.js` (Lock). Nothing in `gm.js`.
