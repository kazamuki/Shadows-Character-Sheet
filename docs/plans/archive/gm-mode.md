# Plan — GM mode: the table, its cast and its city (W29)

**Closed 2026-11-07, kept as history** (Ken). Built through S21 and launched in 0.57.0 (Decision 260). What was left was re-vetted with Ken and moved to a short plan of its own, [`../gm-mode-next.md`](gm-mode-next.md): its sessions, Scott's to-dos and the open GQs (GQ5, GQ7, GQ22). The dispatch (S2, S4, handouts) is W146, built only if it's needed. The orders table and the built orders stay in [`gm-mode/`](gm-mode/README.md).

**Status:** proposed 2026-10-02 and taken to Scott and Deighton first, since
they are the GMs who'd use it; **approved a session at a time** since S1's
order (2026-10-02). What's built and what's next is the orders table in
[`gm-mode/README.md`](gm-mode/README.md). Nothing here is a decision until the session that builds
it numbers it in `SCHEMA.md` §4. Its open questions are `GQ`_n_ (§9), each
with the default the build takes if nobody answers first.
**Revised 2026-10-02, the same day:** Scott answered the GM questionnaire and
sent *Threat Codex v2*. His answers reorder the sessions (§6) and add three
records (threads, interactions, the award log). §1a has his answers and what
each one changed. **Deighton answered on 2026-10-09** (the questionnaire and a
follow-up); §1a has those too.
**Wanted by:** no date. Scope is the whole of W29's file-based stage, plus
the GM toolkit on top of it. Live sync (W29 stages 2–3) is out of scope and
gets its own plan when this one is built (§8).
**Sources:** W29 (`WISHLIST.md`); the GM Workshop, Parts I–VI (`private/crb/2000`–`2530`);
the World of Shadows (`1000`–`1300`); Scott's *Threat Codex — Intro + Human*
(front matter, 42 entries, 29 encounter groups, the drone reference, the
Trait Glossary v3 and the Trait Library); Scott's *Threat Codex v2* (WIP,
2026-10-02: the front matter rewritten, Orders folded in, the NPC roster
moved in); Scott's *Threat Codex Expansion* (proposed 2026-09-29, approved by 2026-10-22,
mirrored as `APPROVED_Threat_Codex_Expansion`);
Scott's questionnaire answers (§1a); Ken's *Origin Matrix* page; Decisions 48,
49, 68, 115, 118, 124, 128, 135, 137, 139, 141, 150, 153.
**Tier:** *Rule or shape*, many times over. A second kind of saved file (the
table), a third (the dispatch), a character-schema bump (CRANK reputation and
the inbox), a new top-level mode, and new data. Each session below names its
own decisions.

---

## 1. What it's for

The user is the **GM**. A GM runs a **table**: a campaign with **players**
seated at it, and each player runs **one or more characters** (a main and a
backup, a retired one, a troupe). The GM wants to:

- **see the table at a glance**: a spread of cards, one per character,
  grouped by player, each opening that character's sheet;
- **get the sheets in** without asking anyone for numbers;
- **act on them**: award IP and Çredits, note a hit, leave a note, and have
  the change **reach the player**;
- **run the city**: a cast of NPCs who persist, threats built from the Codex
  or from scratch, the places the crew has been, the factions moving behind
  them, and the GM's own notes;
- **run the session**: who came, what happened, what it paid, what's next.

The Workshop already describes how a GM does all of this on paper. Most of
this plan is putting Scott's worksheets, roles and tables on screen, not
inventing a GM toolkit.

**Not in scope.** Live sync (§8); maps, tokens, a virtual tabletop; dice
rolling for players (they roll real dice); voice or video; accounts.

## 1a. What the GMs told us

Scott's answers to the questionnaire, 2026-10-02, summarized. Deighton's
follow, below his.

| Asked | Scott | What it changes |
|---|---|---|
| What do you run with now? Where? | Paper with electronic references. In person; players have phones and tablets | GQ2 answered. Files between sessions are enough to start. The GM is probably on a tablet too: everything in an encounter has to work by touch (Decision 165's phone rules apply) |
| How do you prep? What do you wish was done? | Reread last session for threads still open, check them against the campaign's long plan. **Wants a to-do list from last session** | **Threads** become a record (§4g), and opening a table lands on **Next session**: the open threads, last session's seed, and clocks near full |
| Where do you look for an NPC in a hurry? | **A roster with affiliations**, so it isn't "Bob the Goblin" thirty times | The cast (S8) and the Codex (S9) move to the front of the order. Affiliation is the cast record's `factions`, filterable |
| What do you need on a PC mid-session? | **Health, Awareness and Conditions** | The card spread leads with those three. But Health and Conditions change mid-fight and the card is a snapshot from the last export (GQ19) |
| What do you track in a fight? What do you lose? | Turn order, enemy health, conditions, rounds. **Loses Conditions most** | The encounter tracker (S10) is built around Conditions: each with its duration, ticked at Reset, and its rule a tap away (139) |
| What do you look up most? | **Conditions and enemy stats** | The same two. The Codex rolodex and the Conditions reference are the GM screen's first two panels |
| How do you keep an improvised NPC? | A tracker at the end of the session | Quick-add mid-session (a name and a line), and closing a session asks "anyone new?" |
| What do you hand out? How is it recorded? | IP and **a Milestone Point**; sometimes Çredits and gear when it's plot. Players track their own, **but there should be a log of what each person got** | GQ8 answered: one Milestone Point a session, which the sheet already gives from its session log. **The award log** is the GM's record, per session and per character (§4g). It doesn't need the dispatch to exist (GQ20) |
| What do you write after a session? | What happened, threads resolved, threads started, threads still open | The Campaign Journal's six parts stay, but its threads are records, so "still open" is computed rather than copied forward |
| What do you track across the campaign? What do you forget? | **Who the crew has dealt with, what was shared, who was killed or wronged.** Forgets what info went to whom, and **what the current quest is** | **Interactions** become a record (§4e): who, which session, what kind (shared, learned, helped, wronged, killed, owes), and what. The current quest is the thread marked **current** |
| One tool tomorrow? | **A roster of enemies to quickly reference** | Confirms the reorder |

**The 50,000-foot reading.** The plan as first written was ordered by
engineering risk: storage, the dispatch and the read-only sheet first,
because everything else sits on them. Scott's answers say the value is
almost all at the other end: **NPCs, enemies, Conditions in a fight, and a
memory of the campaign.** None of that needs a seated character, a dispatch
or a read-only sheet. So the order flips (§6): the table file first, then the
cast and the Codex, then the fight, then sessions and threads, and the
character-facing machinery last. The risky shapes still get settled; they
just stop gating the part Scott asked for.

**What he didn't ask for** is worth saying too: nothing about getting the
players' sheets in, or sending them changes. At an in-person table the
players are across the table with their phones, and he says the award out
loud. The dispatch is still the right shape if a table goes remote (§8), but
it is no longer early work (GQ20).

**Deighton's answers, 2026-10-09**, summarized: the questionnaire, then a
follow-up that asked about what his first answers left open.

| Asked | Deighton | What it changes |
|---|---|---|
| What do you run with now? Where? | Paper, OneNote, docs, Discord and Foundry, some or all of them; **Obsidian** for his notes. In person and online; online, the players keep their own sheets in Discord | GQ2: both, so a remote table is real, not hypothetical. Still files first: his players manage their own sheets |
| How do you prep? What do you wish was done? | Get the character sheets in order and start, or vanish into research and writing. Wants **enough of the setting to make anything up on the spot** | The setting as a **reference to improvise from**: S6's places, read and searched, more than a record of where the crew went |
| Where do you look for an NPC in a hurry? | **His head**: he makes them up | Quick-add (a name and a line, S8a) is his whole use of the cast; the Codex rolodex is Scott's |
| What do you need on a PC mid-session? | Nothing he doesn't have at the start; the rest comes out in play | GQ19: no live view needed. S3b's card spread drops further |
| What do you track in a fight? What do you lose? | Loosely. **Wave initiative**: the players' side, then the enemies'. He notes damage, Conditions and kills as the players act, then runs the enemies. Clocks only with a big or unruly table | 0530 allows it ("as individuals or as sides, in waves"); the encounter tracker only orders individuals by Combat Sense. A by-sides turn is a gap (§6 S10) |
| What do you look up most? | **Skills, Powers and Equipment**: a skill's base and its roll, a power's SFR cost and effect, and whether a character has a piece of gear. Mostly on the player's sheet, else the CRB | GQ29: putting them on the Reference "wouldn't take away anything". Most of it is a character's own sheet, which a GM sees only at the table |
| How do you keep an improvised NPC? | Memory, and sometimes a player writes it down; he asks them afterwards and adds what he needs | **W85**, the secretary: a line jotted from any tab, if it's "fast and easy to use", on whatever device is nearest |
| What do you hand out? How is it recorded? | IP, at what feels right, which comes to **5 an hour plus bonus points for coolness**. **No Milestone Points from him**: the players record those by playing. Players write everything down | Matches 206's 5 an hour, typed over for a bonus. GQ8: the sheet's session log already gives the Milestone Point, so the award log's Milestone column is a record, not an award |
| What do you write after a session? | As much as he can remember, "like a police report", **as an outline of bulleted lists** | GQ27: one box per journal part suits him if the other five can stay empty. Obsidian and an outline suggest a Markdown copy of a session |
| What do you track across the campaign? What do you forget? | Nothing between sessions: **the world is frozen until the players play**. Forgets the small details first, names above all, then, as time passes, the plot and why anyone was doing anything | S7's factions and clocks have no customer in him. **W85**: a search over the whole table, for the names first |
| One tool tomorrow? | **A secretary**, to keep track of the details | W85 |
| CRANK (GQ7, GQ28) | **Doesn't know it**: "something you guys joked about a long while back"; never used it | GQ7 and GQ28 can't be answered by him as asked. CRANK is in the CRB (0300, 0450, 0460, 0550, 1100, the Workshop) and on the sheet (169); whether it stays is Ken and Deighton's, not this plan's |

**The 50,000-foot reading, with both.** Scott preps, tracks and wants
records; Deighton improvises, tracks little and wants a memory he doesn't
have to keep. They agree on the parts already built (the cast's quick-add,
turn order, an award log the players copy themselves, files over a live
view) and on what wasn't asked for (getting sheets in, sending changes). They
differ on what comes next: Scott's is enemies and Conditions, which are
built; Deighton's is **finding a detail again**, which isn't. So W85's
search and jot are worth more to the second GM than anything left in §6,
and S7's factions and clocks are worth less than the plan assumed. Places
stay (S6), as a setting to read and search, not a log to keep.

## 2. What the books already decide

| The GM needs | The book's answer | Where |
|---|---|---|
| An NPC model | **One record.** "An enemy is an NPC who decided a line was crossed." Every NPC has an **NPC Role** (who they are), an optional **Enemy Role** (how they fight), an **Origin** (what formed them), and a goal, a resource and a **Line** | `223`; Codex front matter |
| How much to stat an NPC | **Partial** (stats, a few skills) for the disposable; **full** for anyone who persists or adapts; a partial block is finished between sessions if the NPC turns out to matter | `223` *When to Fully Stat an NPC* |
| The stat block | Ten stats (TOL and WILL derived, as floors), Health as HP and Health Levels, armor from Gear, skills as **totals**, gear, traits, GM note, If Pushed | Codex *How to Read an Entry* |
| Threat weight | Tiers T1–T4, each with stat ranges and a trait budget; Apex is never pre-built | Codex *Tier Reference* |
| Origins | Seven mortal origins, each a stat modifier set applied **at construction** | Codex *Origin Reference*; v2 unchanged |
| NPC Roles | **Nine** in v2: Civilian, Contact, Operator, Specialist, Authority, Power Broker, Wild Card, **Patron** (no longer "in review") and Nemesis | Codex v2 *NPC Roles* |
| Enemy Roles and tier | Eight roles, and v2's table **gives each role a tier**: Grunt T1; Sneak, Brute, Artillery T2; Controller, Enforcer, Elite T3; Apex T4. An entry still prints both (GQ16) | Codex v2 *Enemy Roles*, *Tiers* |
| NPC armor | Roll PROT + RES ("1d4+2") **or use the average, 5** (GQ18) | Codex v2 *Reading the Enemy Matrix* |
| Pre-built threats | 42 entries, 29 encounter groups, two drones, ~100 named traits in three kinds (Universal, Origin, Signature) | Codex Parts B–C |
| Named NPCs | Eleven roster NPCs (Bob and NPC-01 to 10), **moved into the Codex** in v2, in *Motivation · Resources · Their Line · stats · skills · If Pushed* form, each with a **Push Profile**: the Codex entry or encounter group they become when pushed, or none | Codex v2 *NPC Roster* (was `2000` Part VI) |
| Supernatural threats | **In the Codex, approved** (GQ17, 2026-10-10): seven Orders (Undead, Vampiric, Therianthropic, Fae, Spirit, Elemental, Beast) beside Origin; **Bound** (Origin modifiers, one Order trait instead of Order's), **Changed** (both), **Other** (Order only); a +1 both give becomes +1 and an Order trait; −1s cap at −1, a −2 is reviewed by hand; a bodiless Changed takes only Origin's mental and social modifiers | Codex v2 *Origins and Orders* |
| Environmental threats | **Approved** (the Expansion, mirrored 2026-10-22): three new fields, named lieutenants, Site Profiles with tracks and clocks. **The fifteen profiles are Scott's draft, not approved** (S12b builds them anyway, SQ0; the pack's `contentVersion` names the draft) | Expansion proposal; `Threat_Codex_Site_Profiles.md` |
| Places | Territory → Zone → District → Neighborhood; six Territories with Zones, Supernatural Sites, Business Interests and Factions; eleven places beyond the city | `1000`, `1100` |
| Powers | Five corporations, the Unseen Court and its houses, the Chrome Berets, the Goblin Market | `1200` |
| GM notes | Four worksheets: **Session 0 Shared Overlap**, **Encounter Design**, **Campaign Journal** (six parts a session), **Faction Tracker** (tipping points, a Hostile↔Allied stance) | `220`, `224`, `227`, `2000` *Tracking* |
| Ending a session | About **5 IP an hour, to players present only**; write the consequence log | `2260`, `2420` |
| An absent player | Their character took a **CRANK job off-screen**: Çredits from the lower half of their tier's range, no rep | `2420`, `2000` *CRANK* |
| Milestone pacing | A 5-session micro-arc is a Minor Milestone cycle; a 10-session arc a Major | `2400` |
| Work | **CRANK**: a five-column d10 job generator, and a **personal reputation** with five tiers and payouts | `2625` *CRANK and Bank* (revised 2026-10-22; §4i) |
| Turn order | Order of Engagement by Combat Sense, ties rerolled; Reset closes the round (bleeding, fire, durations) | `0530` |

**Checked against the engine, 2026-10-02** (a script over the Codex, not a read):

- **Health is right on all 42 entries**: BOD Health Levels at 5 HP, as `0300`
  and the engine compute it. Bob's 16 was a typo (Ken, 2026-10-02); NPCs use
  the players' rule.
- **The stat bonus table matches** `statRules.modifiers` exactly (3 → −1 … 10 → +4).
- **WILL is above its formula on 34 of 42 entries.** The Codex allows it ("calculated
  values are the floor"). So above the formula is the norm, not the exception,
  and a stat block **stores** TOL and WILL and the engine checks the floor.
- **TOL is above its formula on two** (08 Corporate Sniper, 10 Tactical
  Analyst), and the Codex's note covers only WILL (GQ6).
- **The v2 roster breaks the floor both ways** (checked 2026-10-02, the
  engine's TOL = 1 + INT/BOD/COOL and WILL = 1 + BOD/INT/EMP over its eleven
  blocks): TOL is **below** its formula on seven (Chen, the Archivist, Kira,
  Threadbare, the Warden, Juno, the Patron), by up to four; WILL is below on
  one (Marta) and above on four. So "a stored value with a derived floor"
  holds for the 42 entries and fails for the roster (GQ6).
- **Bob has his own block and also says "use Entry 05 for Bob's stats"** when
  pushed (GQ15). The other ten keep their block and push into an entry or a
  group, which the cast record's `ifPushed.links` already models.
- **Eleven gear items aren't in the Gear tables** (the Codex's own ⚠ list:
  Leather Jacket, Denim Jacket, Road Warrior's Jacket, Layered Street Clothes,
  four rifles and weapons, two drones and their controllers). Gear on an NPC
  is therefore text first, catalog reference second (§4e).
- **The Origin Matrix page predates the Codex.** Its origins are Street,
  Syndicate, Corporate, **Elite**, Tech, Rogue, Occult, with the old deck's
  modifiers; the Codex has **Agency** and different modifiers. The Codex wins.
  The page's 7 × 8 grids of concept names (Corner resident, Block fixer, …)
  aren't in the Codex at all (GQ5).

## 3. The rules this plan keeps

1. **The player owns the character.** The GM never edits a sheet. Everything
   the GM does to a character is a **dispatch**: a note or a proposed change
   the player accepts or declines on their own sheet, where an accepted one
   becomes an ordinary undoable action (Decisions 48–49). Two people editing
   one file is the merge problem this avoids. `2260` agrees: players track IP
   on their own sheets.
2. **The transport is swappable.** A dispatch is a shape; today it travels as
   a file, later through a service (§8). Nothing in the GM mode knows which.
3. **The GM's material never enters the character schema.** NPCs, notes,
   places and journals live in a **table file** with its own gate.
4. **Same app, a second mode.** The GM view is mostly the engine, the data and
   the sheet renderer. A GM is often also a player.
5. **Every hard constraint holds.** `file://`, no network (137), no modules,
   the engine without a DOM, ids immutable, inputs stored, the engine total,
   untrusted files (124), and maintainer content never rendering: the
   Codex's ⚠ gear flags, "in review" notes and footers are `flagNote`, never copy.
6. **Traits are text.** The engine never automates a trait ("+1 to attack when
   three Toughs…"). It shows them, at the right moment, for the GM to apply.
   The same call Decision 153 made for a custom archetype's powers.
7. **Content is data.** A new Codex entry, Order, trait or Zone is a data edit
   with zero app changes (Decision 135's rule, both directions).

## 4. The shape

### 4a. Where it lives

Home gets a second door, **Run a table**, beside the roster. A table opens
into its own shell with its own tabs (§4b). The player's sheet is untouched
except for the inbox and CRANK rep (§5).

**Storage.** One key per table, `shadows.table.v1.<tableId>`, the roster's
pattern (141): no index key, one entry per table, its own `changed`/`exported`
marker so Home can say which table has work no file holds. A seated
character's copy lives **inside the table**, never in the GM's own roster:
the roster is keyed by TAG, and a GM who also plays would collide with
their own character.

**Size.** `localStorage` is about 5 MB a site. A table holding six
characters with long audit trails, a cast of sixty and a year of journals
could approach it. So the table file is the save, not the browser (141's
caution, louder), and S3 measures a realistic table before going on (GQ9).

### 4b. The GM's tabs

| Tab | What it holds | Session |
|---|---|---|
| **Table** | The card spread: one card per seated character, grouped by player | S3 |
| **Sessions** | The session list; each session's attendance, IP, journal, dispatches | S5 |
| **Cast** | Every NPC, from a line of text to a full stat block | S8 |
| **Threats** | The Codex rolodex and the builder | S9 |
| **Encounter** | The running fight | S10 |
| **City** | Places, factions and the powers, with the crew's history in each | S6–S7 |
| **Work** | CRANK jobs and the generator | S11 |
| **Notes** | The Session 0 worksheet, freeform notes | S5 |

**As built (S3b, Decision 255): a Players tab second, after Sessions (a Crew tab would collide with the Cast tab's Crew view, 179).** **(S5a, Decision 204; S13a, Decision 207; S14, Decision 208 adds Find and Jot to the header):** the table's tabs are Sessions, Cast, City (S6, Decisions 242–243), Threats, Encounters, Reference, Notes; Sessions is first, and a new table opens on it.

The tab list is a design sketch for S3; the order and grouping are Scott's
and Deighton's call (GQ1).

### 4c. The table file

`.shadows-table.json`, gated by `migrateTable()` exactly as `migrate()` gates
a character: every number a number, every id a string, nothing executed,
nothing outside the table written. Its own `meta.tableSchemaVersion`, a fifth
version with its own trigger (the table file's shape changes), which needs
adding to `CLAUDE.md`'s versions table.

```
table: {
  meta:      { id, name, tableSchemaVersion, created, updated },
  settings:  { statPointMethod, powerLevel, tone, lines, veils, … },   // Session 0
  players:   [ { id, name, seats: [ { tag, status, names } ] } ],   // built (Decision 254); copies: [ { tag, importedAt, character } ] beside it
  cast:      [ CastMember ],            // §4e
  places:    [ PlaceRecord ],           // §4f, the crew's history, not the gazetteer
  factions:  [ FactionRecord ],         // §4f
  sessions:  [ SessionRecord ],         // §4g
  encounters:[ EncounterRecord ],       // §4h
  jobs:      [ JobRecord ],             // §4i
  clocks:    [ Clock ],                 // shared by factions, sites and jobs
  notes:     [ Note ],                  // freeform, linkable
  dispatches:[ Dispatch ]               // everything sent, and what came back
}
```

A seat's `status` is `active`, `benched`, `retired` or `dead`, so a player's
backup and fallen characters stay at the table without crowding the spread.
`character` is the last imported copy, read-only, run through `migrate()`.

**Links.** A record links another by `{ kind, id }` (a cast member's
`places`, a journal's "Who was affected?"). A link to something deleted
renders as its last-known name, struck through, never an error (constraint 8).

### 4d. The dispatch

```
dispatch: { id, tableId, tableName, to: TAG, created, items: [
  { id, kind: "note",       text },
  { id, kind: "ip",         amount, reason },
  { id, kind: "credits",    amount, reason },
  { id, kind: "crankRep",   amount, reason },
  { id, kind: "luck" | "san" | "damage" | "condition" | "gear", … },
  { id, kind: "handout",    title, text }
] }
```

- **To the player:** a `.shadows-dispatch.json` file, one per character or
  one per table holding many (GQ3). The player imports it on Home or the
  sheet, and the sheet's **From your GM** inbox lists each item with
  **Accept** and **Decline**. An accepted item runs through the same engine
  action the sheet's own control does (`ip` is the IP award, `damage` is Take
  a hit, through armor), so a dispatch adds no second rules path. Its audit
  entry carries the dispatch item's id.
- **Back to the GM:** the player's next export. On re-import the table reads
  the audit for item ids and marks each item **applied**, **declined** or
  **pending**. Nobody reports anything by hand.
- **A dispatch is untrusted** (124): `migrateDispatch()` checks every item;
  an unknown `kind` is shown as a note, never applied. A dispatch can only
  ever propose what the sheet's own controls could do.
- **The inbox is not a backdoor.** It never writes a field the sheet has no
  control for, and a declined item leaves no trace but its audit line.

### 4e. The cast member, and the stat block

One record, from a name on a napkin to an Apex (§2's first row):

```
CastMember: {
  id, name, flavor, description,
  origin?, order?,                   // origin absent for "Various" (the Patron); order once S12 builds it (GQ17 approved)
  npcRoles: [ ],                     // "Civilian / Wild Card" is two; nine in v2
  enemyRole?, tier?,                 // absent until they'd fight
  motivation, resources, line,       // "every NPC has a goal, a resource, and a line"
  rules?, resolution?, vulnerabilities?,   // the Expansion's fields; text
  block?: StatBlock,                 // absent, partial or full
  ifPushed: { text, links: [ ] },    // to a Codex entry, an EG, another cast member
  from?,                             // "built from Entry 05": { kind: "entry", pack, id, name }, built in S9a (182)
  places: [link], factions: [link],  // where they turn up, who they answer to
  status: "alive" | "dead" | "missing" | "gone",
  firstMet?: sessionId, gmNote, history: [ { session, text } ]   // not built in S8b (SQ1): the interactions are a member's history until S5 or S10 writes this
}

Interaction: {                       // Scott: "what info was shared with who"
  id, session, cast: [link],         // who the crew dealt with
  crew: [seat or name],              // which characters were there
  kind: "shared" | "learned" | "helped" | "wronged" | "killed" | "owes" | "owed",
  text, threads: [link]
}

StatBlock: {
  stats: { BOD, REF, MOB, INT, TECH, COOL, MAG, EMP, TOL, WILL },  // null allowed (a drone's INT)
  skills: [ { id or name, total } ],     // totals, as the Codex prints them
  armor: [ catalogRef | { custom text } ],
  gear:  [ catalogRef | { custom text } ],
  traits:[ traitRef  | { name, kind, text } ],
  overrides: { dodge?, hpPerLevel?, healthLevels? }   // drones, the Expansion's spirits
}
```

- **Derived, never stored:** Health Levels and HP from BOD (the players'
  rule) and the stat bonuses. **TOL and WILL are stored as authored.** The
  first draft said the engine warns under a floor; the v2 roster is under
  TOL's formula on seven of eleven, so a warning would fire on Scott's own
  NPCs. The engine shows the formula's value beside the stored one and says
  nothing more until GQ6 is answered.
- **Interactions are the campaign's memory** (§1a). They're written from the
  session (quick, mid-play or at close), and read from either end: a cast
  member's card lists everything the crew told them, learned from them, owes
  them or did to them; the crew's view lists who knows what. "Killed" sets
  the cast member's status. **Affiliation** is `factions`, and the Cast tab
  filters by it, by origin and by role ("a roster with affiliations").
- **Skills are totals.** The Codex prints a total, not a rank, so the block
  stores the total and nothing derives it. A skill named in the data's
  catalog links to its description; one that isn't stays text.
- **A partial block is just a block with blanks.** "Finish the stat block"
  is filling them in, and the record says which fields are blank, not which
  tier of completeness it's in.
- **Remember** is built into this: the record already persists. A fought copy
  of a cast member (§4h) that survives writes its damage and a history line
  back. A codex entry dropped into a fight as "Street Tough ×3" isn't in the
  cast at all until the GM presses **Keep** on one.
- **A villain can be a full character**, built in the wizard (a Custom
  archetype if need be, Decision 153) and seated on the GM's own side, read
  and played through the real sheet. The cast record then links the TAG.

### 4f. The city

**The gazetteer is data** (`1100`, `1200`, `1300`): Territories and their Zones,
Supernatural Sites, Business Interests and Factions; the powers; Beyond NYTE
City; the five environmental kinds. Each entry an id, a name, its Territory
(and Zone, where `1100` gives one), its kind, and **one line** of summary. Not
the chapter's prose. A player's file carries this data too, and the full
text is the book's job (GQ10).

**The crew's city is the table's:** a `PlaceRecord` links a gazetteer id or
names a custom place at any level (a District or Neighborhood is always
typed in; the book names Territories and Zones), and keeps when the crew was
there, what happened, the cast met there, and the environmental kind if it
has one. A `FactionRecord` is the **Faction Tracker** worksheet verbatim:
name, type, territory, key NPCs (cast links), what they want, resources and
reach, tipping points for and against the crew, a stance on the Hostile↔Allied
line, and notes. A gazetteer faction (Eclipse, the Volkov Group) seeds one.

**Clocks** are one primitive (segments, filled, a label, what fills it), used
by a faction's escalation, a Site Profile's Drift (once approved), a job's
deadline and the Encounter Design worksheet's escalation.
**As built (S7, Decision 245; on places, S12b, Decision 251):** `clocks` is one record with an `on` owner link (a faction, or a place from S12b), a name, 2 to 12 segments (4 by default), `filled`, what advances it and what happens when it fills. The app never advances one.

### 4g. Sessions

A `SessionRecord` holds a date, a number, **attendance** (which seats were
present; a typed name before seats exist), **hours**, the **Campaign
Journal**'s six parts, each a text field with links where the worksheet asks
"who": what happened, consequences and fallout, new threads, faction and city
impact, the close reflection, and the seed for next session; its
interactions; and **the award log**: what each character got (IP, the
Milestone Point, Çredits, gear, CRANK rep), each line with a reason. The
award log is the GM's record whether or not a dispatch carries it (GQ20).

**Threads** are their own record, because Scott's whole prep is threads:

```
Thread: { id, title, status: "open" | "resolved" | "dropped", current?: true,
          opened: sessionId, closed?: sessionId, links: [link], notes }
```

One open thread can be **current** ("what the current quest is"). A
journal's "new threads" creates them; closing a session asks which open ones
moved, resolved or dropped. **Next session**, the table's landing page, is
then computed, never typed: the current thread, every other open thread
oldest first, last session's seed, clocks one or two segments from full, and
anyone met last session who has no stat block yet.

**Closing a session** is one sheet the GM reads before anything is sent:

1. Attendance and hours → **IP**: 5 an hour to each character present
   (`2260`), editable before it goes.
2. Each absent character → an optional **off-screen CRANK job**: Çredits
   rolled in the lower half of their tier's payout range (`2420`).
3. **The Milestone Point:** one to each character present. The sheet already
   gives one per session in its log (`milestonePointsPerSession`), so this
   is a line in the award log, not a new rule (GQ8, answered).
4. The micro-arc counter: the 5th and 10th sessions remind the GM a Minor or
   Major Milestone cycle has turned (`2400`).
5. Threads: which moved, which resolved, which dropped, which is current.
6. **Anyone new?** Improvised NPCs quick-added during play get their line
   (goal, resource, Line) or stay a name.
7. The award log is written. **A dispatch per character** is offered once
   S2 exists, never required. Nothing is sent without the GM seeing it.

The **Session 0 Shared Overlap** worksheet (shared location, contact,
dependency, recent event) is the table's first note, and its answers can
become a place, a cast member and a clock in one press each.

### 4h. Encounters

The record is an **encounter of no type** (188): the book's social, environmental and combat encounters "aren't separate modes", so a negotiation that turns into a firefight is one record.

The **Encounter Design worksheet** (basics, NPCs, environment and hazards,
objectives beyond "defeat the enemy", escalation, finding an out, hooks, GM
prompts, when momentum stalls) is the encounter's prep half. **As built (S10f,
Decision 252):** it is **The plan** on the encounter's page, the worksheet and
nothing more (244's rule): typed fields, adversaries as free rows, the six
objectives as toggles, the book's printed lists drawn and never stored, and no
Type (188 stands). The running half:

- **Participants:** player characters, cast members, Codex entries ×n (each
  copy its own damage track), and encounter groups unpacked into their parts.
  A PC is a seat once seats exist (S3b) and **a typed name before then**, so
  the tracker doesn't wait on the character-facing half.
- **A PC's row shows Health, Awareness and Conditions** (Scott's three).
  Awareness comes from the snapshot and doesn't move in a fight. Health and
  Conditions do, so the row keeps **the GM's own scratch copy**, seeded from
  the snapshot when there is one and changed as players call out hits. It is
  never written back to anyone's sheet. This reverses the first draft's "never
  a second copy of their HP": at an in-person table the GM is tracking it
  anyway, on paper (GQ19).
- **Conditions are the centre of the tracker**, because they are what Scott
  loses. Each Condition on a row carries its source, its duration in rounds
  or "until saved", and its rule a tap away (the tip, 139). **Reset** lists
  every Condition that ticks, ends or asks for a save that round, row by row,
  before the next round starts. Nothing ends silently.
- **Order of Engagement:** each participant's Combat Sense total, rolled or
  entered; ties flagged for a reroll (`0530`).
- **The round:** a pointer, then **Reset**'s checklist: one Fast Action each,
  bleeding, burning, durations, saves (`0530`).
- **Damage to NPCs** runs the engine's own pipeline: damage through armor,
  Health Levels, Pain Levels, Conditions (Decisions 95–100). The engine gets
  an NPC adapter, not a second pipeline.
- **Traits as reminders**, shown on the active participant's row, and a
  trait with a trigger ("at their last Health Level") lights when its
  trigger's state is visible to the engine.
- **Damage to a player character** is the player's to apply on their own
  sheet; the GM's row is the scratch copy above. Once S2 exists, a hit can
  also be queued as a dispatch line, which is the record for a remote table.
- **Ending it:** survivors among Codex copies can be kept as cast members;
  cast members write a history line; the session journal gets a line.

### 4i. Work

**The CRANK generator** is the five d10 columns (job, client, target,
location, complication), rolled or picked, as data. A `JobRecord` is a
generated or written contract with a client (a cast link, or text), a tier,
a payout, a status (posted, taken, done, failed, abandoned) and the crew on
it. As `2625` was revised for the 2026-10-22 mirror:

- **The payout is the job's, not each operator's**, and the crew splits it
  however the crew splits things. So closing a job proposes one payout to
  the crew, and the GM (or the crew) says who takes what. It's never the full
  payout to each character.
- **Rep is each character's own**: everyone who sees a job through gets
  **+1 rep**. Failing costs nothing. **Abandoning mid-job costs −2**, except
  that walking away from a client who broke the contract first isn't
  abandonment and costs nothing. So *abandoned* needs a way to say which,
  perhaps a status of its own (S11's order decides).
- **The posting's tier is set by the money behind it**, and the **client**
  column does most of the scaling: the same job type reads differently for
  a small business owner and a megacorp. **QUORUM** curates every feed, which
  at the table means the GM chooses what each character sees. There's no
  board for players to browse.

All of it reaches a character as a dispatch (S2).

## 5. The player's side

Only three things change on a player's sheet, and only the first is visible
without a GM:

1. **CRANK reputation** (Ken, 2026-10-02: it goes on the sheet). A stored
   number on the character with a ledger like Çredits', and the tier derived
   from data (`crankTiers`: Novice 0, Competent 5, Skilled 12, Expert 20,
   Legendary 30, with each tier's payout range). Shown beside Çredits; raised
   and lowered with a reason, undoable. Distinct from the **Reputation**
   Advantage, which is a different thing and keeps its name (GQ7 asks
   whether either should say so).
   *Tier:* Rule or shape: a schema bump, a `migrate()` step seeding 0, a
   decision, a game-data bump (`crankTiers` is data a character observes).
2. **The inbox.** Import a dispatch; accept or decline each item.
3. **The audit carries a dispatch id** on an accepted item, so a GM's
   re-import can tell what landed.

Everything else about the player's sheet is untouched. A player who never
meets a GM mode sees one new number.

## 6. What ships when: the sessions

**Each session is built from a work order** in [`gm-mode/`](gm-mode/README.md),
drafted from `main` once the last one has merged, approved by Ken, and built and
reviewed in the three-session loop ([`../WORK-ORDERS.md`](../WORK-ORDERS.md)). The
README's table lists every order. Each session is one batch, merged **switched off**
(`FEATURES.gm`, Decision 173) until the launch (Decision 260, app 0.57.0), and leaves the app openable.
Since the launch a session ships visible, with its changelog lines and an app bump.

**How to read the ids.** An S-number names a piece of the plan, not its place in
line: the first draft (2026-10-02) numbered them by risk, and Scott's answers (§1a)
reordered the work around the cast, the Codex and the fight. The numbers stayed,
because the log, the ledger and §9 cite them. A session too big for one batch split
into letters (S8a, S8b), and work found along the way took the next free number
(S14–S16). So read the two tables below, not the numbers.

The Codex never ships in the app (GQ10): S9 built the pack a GM slots in, and the
Codex pack itself is built from `private/`.

### Built

In the order they merged. Each merged switched off until the launch (Decision 260, app 0.57.0), but S1, which shipped on its own.

| Session | What a GM got | Decisions | PR |
|---|---|---|---|
| S1 | CRANK reputation on the player's sheet (on for everyone since Decision 239) | 169 | #111 |
| S3a | The table file: new, open, export, import, its own gate and `migrateTable()` | 170–173 | #113 |
| S8a | The cast: a record per NPC, the stat block, the Cast tab | 174–176 | #115 |
| S8b | Who knows what: interactions, affiliations, the crew's view | 177–179 | #117 |
| S9a | Packs: a file a GM slots in, and the Threats tab | 180–182 | #119 |
| S9b | The builder: a cast member's page reads the pack | 183–185 | #121 |
| S9c | The real Codex pack, built from the mirror with an id ledger | 186–187 | #123 |
| S10a | Encounters: who's in it, whose turn, Conditions, Reset | 188–190 | #126 |
| S10b | The hit: armor, Shock, At Zero and Dying for a row | 191–192 | #128 |
| S10c | The encounter's end: Keep, the fight written to the cast | 193 | #130 |
| S5a | Sessions and threads, the Journal, Next session | 203–204 | #138 |
| S5b | The close-out: IP, the Milestone Point, the award log | 205–206 | #141 |
| S13a | The Reference tab: the rules a GM looks up, on one page | 207 | #144 |
| S14 | The secretary: Find over the whole table, and Jot (W85) | 208 | #146 |
| S10d | Wave Initiative: sides in turn, best Combat Sense first | 210 | #149 |
| S10e | Add to a fight from anywhere; the Codex inside an encounter | 211 | #151 |
| S15 | The table's memory: an activity log, with undo (W83) | 212 | #153 |
| S16 | A line reads as a sentence, and a fight's line leads to its fight (W79, W82) | 241 | #234 |
| S6 | The gazetteer and the crew's places: the City tab, and a line's Where | 242–243 | #236 |
| S7 | Factions and clocks: the Faction Tracker per faction, and clocks on it | 244–245 | #240 |
| S12b | Site Profiles: the Codex's profiles in the pack, a crew's place takes one with its track, Exposure and clocks (Rule or shape; pack schema 0.3, table schema 0.16) | 250–251 | #261 |
| S10f | An encounter's plan (the Encounter Design worksheet), its clocks, a Surprise or Ambush opening, and Delay (Rule or shape; table schema 0.17) | 252–253 | #266 |
| S3b | Seats: players, their characters as copies, import, the card spread and Answers to (Rule or shape; table schema 0.18) | 254–255 | #268 |
| S3c | The read-only sheet: a seat's copy drawn by the sheet's own renderers, every control inert ([order](gm-mode/S3c-read-only-sheet.md)) | 256 | #270 |
| S3d | A PC row named for a seat takes the whole hit on a copy of its character, never written back ([order](gm-mode/S3d-seat-in-a-fight.md)) | 257 | #274 |
| S18 | The Layout pass: a table's own frame, a measure for every page, Back in a bar (W80, W77; [order](gm-mode/S18-layout-pass.md)). Home's empty rail stays open on W80 | 258 | #276 |
| S19 | Shortcuts: F opens Find and J opens Jot, never while typing; ⋮ → Keys turns them off (W139; [order](gm-mode/S19-shortcuts.md)). More keys stay on W139 | 259 | #278 |
| Launch | GM mode on for everyone, with its launch notes in `CHANGELOG.md` (app 0.57.0). Ken called it ready with Scott's sign-off | 260 | #279 |

### The built sessions, as first drafted

What each built session was planned as, with what it became. The work orders and the decisions are what was built; these are kept for their reasons.

#### S0 — This plan (Docs)

The CRB mirror gains `1000`–`1300`, `2000`–`2530`, the Codex and the proposal,
all in the private `private/crb/` (Decision 167, GQ12). This plan, its questions, W29 pointing here, and a
page for Scott and Deighton that leads with §9.
**Done when:** Ken approves the shape, and Scott and Deighton have answered
or defaulted every *They* question in §9.

#### S1 — CRANK reputation on the sheet

**Built 2026-10-05** (Decision 169, app 0.37.0; PR open). The bullets below are the plan as written; the work order and the decision are what was built. GQ11 and GQ14 answered as built; GQ7 stays open.

- **Data:** `crankTiers` (five rows, rep thresholds, payout ranges). Bumps
  `gamedataVersion`.
- **Schema:** `trackers.crank: { rep: 0, ledger: [] }`, the Çredits shape;
  `migrate()` seeds and clamps it (a hostile file's `"rep": "lots"` is 0).
- **Engine:** `Engine.crank(ch)` → `{ rep, tier, next }`, total.
- **Sheet:** a card beside Çredits on Main: the tier name and the rep,
  with a tip (139) explaining tiers; Raise and Lower take a reason.
- **Print:** a line in the front page's resource row, if there's room
  (Decision 96 says it's full — GQ11).
- **Decision:** one, *CRANK reputation is a tracked resource on the
  character*. **Tests:** migrate round-trip, the hostile file, tier
  boundaries pinned against `2000`'s table.
- **Can ship to main on its own** (§7).

#### S3a — The table file

**Built 2026-10-05** (Decisions 170–173, table schema 0.1, switched off; PR #113). The bullets below are the plan as written; the work order and the decisions are what was built.

Settles storage and the file, which everything after it needs.

- **Run a table** on Home; new, open, export, import, remove, with the
  roster's unexported marker.
- **Decisions:** the table file and `migrateTable()`; the storage key; the
  table-schema version (and `CLAUDE.md`'s versions table). **Tests:** hostile
  table files.

#### S3b — Seats and the card spread

**Built (Decisions 254–255, table schema 0.18, switched off); the read-only sheet is S3c and a PC row on a seat's copy is S3d (SQ0).** What follows is the plan as drafted.

The character-facing half, and the plan's main engineering cost (the
read-only sheet). Moved late on 2026-10-02 because nothing Scott asked for
waits on it.

- Players and seats; import a character onto a seat (drop several files at
  once); a newer copy of the same TAG updates the seat; an older one asks.
- **The card spread:** one card per active seat, grouped by player. **Health,
  Awareness and Conditions first** (Scott's three), then name,
  archetype, TAG, Pain, SAN, Luck, Çredits, IP
  unspent, CRANK tier, and **how old the copy is** ("as of Tuesday's
  export"). Benched, retired and dead seats fold below.
- **The read-only sheet:** the real renderers, with no flag (S3c, Decision
  256): the page draws a fresh clone of the copy, no sheet binder runs on it,
  and every control but a reader is disabled or read-only. This was the main
  engineering cost of the plan, and it measured cheap (GQ13).
- **Measure storage:** build a realistic table (six characters, long audits)
  and record its size in the log.
- **Decisions:** seats outside the roster. **Tests:** a character imported
  twice; the read-only sheet has no reachable write. A typed-name PC from S5
  or S10 can be **claimed** by a seat, so its history carries over. **A PC row
  claimed by a seat takes the whole hit on a copy of the seated character, never
  written back (191).**

#### S5 — Sessions

**Split (S5a, SQ1).** **S5a is built** (Decisions 203–204, switched off): sessions, the Campaign Journal, threads and Next session. **S5b is built** (Decisions 205–206, switched off): the close-out sheet and the award log; the Session 0 worksheet goes later. S5a stored `hours` and `present`; the close-out is what reads them.

- The session list; attendance by typed name (by seat once S3b exists); hours.
- **Threads** and **Next session**, the table's landing page (§4g): Scott's
  "to-do list from last session", computed.
- **Interactions** written from the session, mid-play or at close.
- **Close the session** (§4g): IP at 5 an hour to those present, the
  Milestone Point, the absent's off-screen job, the arc counter, threads,
  anyone new, and **the award log**.
- The **Campaign Journal** per session; the **Session 0 Shared Overlap**
  worksheet as the table's first note.
- **Decisions:** the close-out rule as built (present only, 5 an hour as a
  default the GM edits, one Milestone Point a session); threads as records.

#### S6 — The gazetteer and the crew's places

**Built** (Decisions 242–243, table schema 0.14, switched off; `plans/gm-mode/S6-gazetteer-places.md`, #236; SQ1–SQ10 on their
defaults). The setting chapters' places, factions and powers are `gazetteer` in the players' data file; a table's **City** tab,
after Cast, reads and searches them and keeps the crew's own places; a line says where it happened (**Where**), and a place's page lists
its lines and who was met there, read from the lines.

- **Data:** `gazetteer` from `1100`, `1200`, `1300`, with one-line summaries
  written for it and voice-passed. Ids are permanent.
- A place picker: Territory → Zone, then a typed District and Neighborhood;
  custom places; the five environmental kinds as tags.
- The crew's places: visited when, what happened, who was met there.
- **Decisions:** the gazetteer's shape, and whether GM data shares the
  players' data file or has its own (GQ10). A second data file is a change
  to constraint 4's script order, so it's a decision either way.

#### S7 — Factions and clocks

**Built** (Decisions 244–245, table schema 0.15, switched off; `plans/gm-mode/S7-factions-clocks.md`; SQ0–SQ11 on their
defaults). The Faction Tracker is a record (`factions`), a third **City** view, **Factions**, with a page per faction: type, Territory,
key NPCs as cast links, tipping points, a five-step stance, attention, and the clocks it owns. Nothing is derived; affiliations stay text.
A key NPC's member removed keeps their name; a faction removed takes its clocks, and one undo restores both.

The bullets below are the plan as written.

- The **Faction Tracker** as a record; gazetteer factions seed one.
- The stance line, tipping points, key NPCs as cast links (stubs until S8).
- **Clocks**, shared, on factions first.

#### S8 — The cast (split: S8a and S8b built)

**S8a (built, Decisions 174–176, switched off):**

- The cast record and the stat block (§4e), partial or full, and
  **quick-add**: a name and a line, mid-session, one press.
- The engine's NPC reader: `Engine.npc(block)` → Health Levels, HP, bonuses,
  TOL and WILL beside their formulas. Total, like every reader.
- **The NPC roster**, now in the Codex (Bob, Splice, Chen, the Archivist,
  Kira, Marta, Threadbare, the Warden, Juno, Marcus, the Patron) as
  **examples to copy**, not as cast: a GM's cast starts empty. Confidential
  like the rest of the Codex, so it ships in S9's Codex pack; S8 tests
  against a synthetic roster.
- Status (alive, dead, missing, out of the picture).
- **Decisions:** the cast record; the stat block; *NPC TOL and WILL are
  stored as authored* (a deliberate exception to constraint 7's letter,
  because the Codex authors them), with whatever GQ6 says about the formula.

**S8b (built, Decisions 177–179, switched off; [order](gm-mode/S08b-interactions.md)):** **interactions**
(§4e) on a member's page, dated until S5's sessions; the crew's view (*Who
knows what*); and affiliations as text until S7 makes them links, with one
Affiliation filter (origin and role stay in the search). **History** moves
to a later session: S5 or S10, whichever first writes it (Ken, 2026-10-05).

**Moved to S10:** **Keep** and **Promote** (a fought copy into the cast),
with the fight they come from. **Keep and Promote are one verb, Keep** (S10c, Decision 193).

#### S9 — The Threat Codex as a pack (split: S9a, S9b and S9c, all built)

**Split 2026-10-05 (Ken, SQ1 of the [S9a order](gm-mode/S09a-pack.md)):**
**S9a** is the pack file, its gate, storage and import, and a **Threats** tab
whose **Use** copies an entry into the cast; **S9b** is the builder and
matching the cast's text to the pack; **S9c** is the real Codex pack, built
in `private/`. The rolodex is a tab, not an `openCatalog` kind: that picker
is the character's, in `sheet.js`.

GQ10 is answered: the Codex isn't in the app's data. It's a **pack**, built
from `private/` and slotted in by the GM (W62 is how it should feel). S9
builds the pack shape, its gate, its storage key and the import, tests them
against a synthetic pack, and builds the real Codex pack in `private/`.


- **Data:** origins (seven), NPC roles (nine, Patron included: GQ4
  answered by v2), enemy roles (eight, each with v2's tier), tiers (four), entries (42), encounter groups (29),
  traits (the glossary), the drone reference. Gear as text, one line per item
  (the ⚠ marks stripped: S9c's fix round).
- **The rolodex:** browse by origin, role and tier, as a **Threats** tab of
  the table (S9a, Decision 182: not `openCatalog`, which is the character's);
  a card per entry; **Use** copies it into the cast (S9a) or into a fight (S10).
- **The builder (S9b, built; Decisions 183–185):** the cast member's page,
  reading the pack by name: origin, NPC roles, enemy role and tier offered
  from the pack (lists, and toggles for roles), origin modifiers **shown**
  beside each stat and never applied (a block stores what the book prints, and
  a Use copy already has them), the tier's guidance **the book's words, never
  a warning** (the book's own entries break its tier table: GQ21), the trait
  count by kind, and traits picked from the glossary or written.
- **The Codex pack (S9c, built; Decisions 186–187):** `npm run codex-pack` builds
  `private/gm/threat-codex.shadows-pack.json` from the mirror: 42 threats, the
  11 roster people, 29 groups, the 114-trait glossary, seven origins, nine NPC
  roles, eight enemy roles and four tiers, with the Stat Audit's numbers and an
  id ledger that survives the book's renumbering. Apostrophes fold in name
  matching. The drone reference and the Trait Library are not in it (S10, S13).
- **The matrix:** the Origin × Role concept grid, if GQ5 makes it canon,
  with **Pull from the city**.
- **Decisions:** the Codex's data shape; that GM content bumps no
  `gamedataVersion` (no character can observe it, Decision 68) but has its
  own content version.

#### S10 — The encounter tracker

**Split (Ken, 2026-10-07).** **S10a is built** (`gm-mode/S10a-encounter.md`, Decisions 188–190): the encounter record, rows from the cast, the Codex and typed names, Order of Engagement, the round, Conditions with a source and rounds on every row, Reset's checklist, damage as HP on a row shown with Health Levels and Pain, ending an encounter, and Use's two verbs. **S10b** is next: a hit through the engine's pipeline (armor, Shock, Massive Damage) with an NPC adapter and armor numbers (GQ18), At Zero and Dying for NPCs, traits as reminders with their triggers, Keep and Promote at an encounter's end, a cast member's history line. The worksheet, an encounter's clocks, Surprise, Ambush and Delay were built in S10f (Decisions 252–253). The list below is the whole of S10, as drafted.

**S10b is built** (`gm-mode/S10b-hit.md`, Decisions 191–192, table schema 0.6, switched off): a hit on a row through the sheet's own pipeline, an NPC's on a stand-in wearing the Gear catalog's piece with static PROT, a PC's after their armor, Shock, At Zero and Dying's Death Mark offered and none forced, and the active row's traits a tap away. **S10c** is the encounter's end: Keep and Promote, the history line, the end-of-encounter wear roll, and anything Scott's use of S10a and S10b turns up. **Carried over from S10b's review:** the Codex pack builder should strip flag references (the Thrall's armor line reads "— see Entry 24 flag; civilian clothing" on the GM's screen) from armor lines, the way S9c stripped the ⚠ marks.

**S10c is built** (`gm-mode/S10c-encounter-end.md`, Decision 193, table schema 0.7, switched off): End on a running encounter opens a wrap-up. A cast member's fight is written as an interaction of a new kind, *fought* (*killed* when the GM sets them dead), with the crew's names; a Codex copy worth keeping is Kept into the cast; the players are told the wear die. Wounds and NPC wear don't carry (GQ26). S10 is done: the worksheet, an encounter's clocks, Surprise, Ambush and Delay followed in S10f (Decisions 252–253).

- The Encounter Design worksheet; participants (PCs by typed name until
  S3b); Order of Engagement; rounds and Reset; NPC damage through the
  engine's pipeline; **Conditions with durations on every row, PCs
  included, and Reset's list of what ticks or ends** (§4h); traits as
  reminders; the GM's scratch Health for PCs; ending it.
- **Built for a tablet at the table** (§1a): every control a tap, the active
  row and the round always on screen.
- Encounter groups unpack into their entries.
- **Decision:** the NPC adapter onto the damage pipeline, and what it
  doesn't model (traits).
- **Use's verb.** S9a's **Use** copies an entry into the cast; S10 adds a
  copy into a fight. Design both buttons together here (S9b's SQ7), so one
  word doesn't lead two places.
- **Still open: turns by side** (Deighton, §1a). 0530 lets the Order of
  Engagement run "as individuals or as sides, in waves"; S10a orders
  individuals only. Deighton runs the players' side, then the enemies'. A
  by-sides turn on an encounter is a session of its own, or a Fix on S10a's
  turn, when it's picked up. **Built as S10d** ([order](gm-mode/S10d-sides.md), Decision 210, table schema 0.11, switched off): one at a time or **Wave Initiative**, per encounter; sides in order of their best Combat Sense, as many as the fight has; a cast member can fight with the crew. **Built as S10e** ([order](gm-mode/S10e-add-to-fight.md), Decision 211, no schema bump, switched off): **Add to <encounter>** is always on a cast member's, an entry's and a group's page and on every Threats card, going to the encounter open, else the running one, else the newest planned, else a new one; a card's **Add to cast** stays on the list; an encounter's **From the Codex** searches entries and groups.

**S10f is built** (Decisions 252–253, table schema 0.17, switched off; `plans/gm-mode/S10f-encounter-plan.md`; SQ0–SQ9 on
their defaults). An encounter carries the Encounter Design worksheet as **The plan**, owns clocks as a faction and a place do, can
open with a Surprise or an Ambush by one of its sides (Next passes an Ambush's defenders in round 1; the +1, the +3 and Difficulty 10
are shown on the rows, never applied), and a row on its turn can Delay until a typed trigger. A delay counts as acted; Act now gives
the turn back; Reset lists a delay never triggered. S10 is done.

#### S14 — The secretary (W85)

**Built** (Decision 208, table schema 0.10, switched off; `plans/gm-mode/S14-secretary.md`). From Deighton's answers (§1a): his one
tool is "a secretary", and what he loses is the small detail, names first. A table's header gains **Find**, one search over the
cast, sessions, interactions, threads, notes and encounters, and **Jot**, a line kept as a note with the session dated today.
Packs and the Reference keep their own searches; a session copied out as Markdown for Obsidian is W86.

#### S15 — The table's memory (W83)

**Built** (Decision 212, table schema 0.12, switched off; `plans/gm-mode/S15-table-undo.md`, #153): every change to a
table is one entry in an activity log, undone last first, with a toast on each press and Activity in the menu.

#### S16 — A line reads as a sentence (W79, W82)

**Built** (Decision 241, table schema 0.13, switched off; `plans/gm-mode/S16-interaction-sentence.md`, #234; SQ1–SQ8 on
their defaults). Every line between the crew and the cast reads as one sentence, crew first (*Scott told Bob “the lake
is on fire” on 10/8/2026*), in all three lists; a member's page shows sentences with Edit; a fight's line links to its
encounter instead of naming it in its text, and Back returns to where the tap came from. Table schema 0.13.

### Still to build

Ken picks the next one when the last has merged; the order below is a suggestion,
not a queue. What Scott's use of the table turns up can reorder it.

| Session | What | Tier | Waits on | Status |
|---|---|---|---|---|
| S12a | Supernatural Orders: the seven Orders and their modifiers in the builder | Content | Nothing (GQ17 approved 2026-10-10). **Source:** the Orders table with its Profile and Formation columns is in Scott's `WIP_Threat_Codex_v2` only, not yet in `2610`; the pre-flight asks Scott which to build from | No order yet |
| S13b | Printing a cast member, an encounter, a session's journal (W84) | Fix + content | Nothing | No order yet |
| S17 | The Codex's Shared Rules and card format: a swarm takes at most 1 from a single-target attack; an NPC parries with the weapon's skill plus its Parry; social checks against Difficulty 15, and the Free, Fast and full Action, as a Reference panel; and each entry's Tag line, Role line and Hook on its Threats card | Content + shape | **Scott**: these are in `WIP_Threat_Codex_v2` only. When the entries in `2612` move to v2's format, the pack builder follows first (a Fix in `private/`, the size of Y0's), then this. GQ22's trait names ride with it | Waiting on Scott |
| WILL | An NPC's TOL and WILL (175 reopened): TOL the formula with an override where an entry means it; **WILL a floor**, so a value below the formula (Marta's) is an error the builder shows (GQ6, Scott 2026-11-03) | Rule or shape | Nothing | No order yet. **Suggested next** |
| Wounds | A cast member carries their wounds into the next fight; the GM says how much heals between fights, and back-to-back fights heal nothing (GQ26, Scott 2026-11-03; supersedes 193) | Rule or shape (table schema) | Nothing | No order yet |
| Off-screen pay | An off-screen job pays the bottom of its tier's range, and Legendary can't be taken off-screen (GQ28, Scott 2026-11-03; changes 206 and `offScreenMax`) | Rule or shape | Nothing | No order yet. Small; could ride with F37 below or with Wounds |
| CRANK rep | Rep stops at 0 (F37, Scott 2026-11-03: closes the flag), and the Reputation Advantage sets starting rep as `0432` says (GQ7) | Rule or shape (player sheet, app bump) | Reading `0432` for GQ7's how | No order yet |
| Reference+ | Skills, Powers and Equipment as Reference panels beside the thirteen (GQ29, Scott 2026-11-03, as Deighton asked) | Content + shape | Nothing | No order yet |
| S2 | The dispatch and the inbox (a player sees one) | Rule or shape | **Not planned:** GQ20 (Scott, Deighton) says hand entry works. Built only if it drifts | Shelved |
| S4 | GM writes: the dispatch composer and reconciliation | Rule or shape | S2, S3b | Shelved with S2 |
| S11 | CRANK work: the generator and the jobs board (`2625` revised) | Content + shape | S5 built. Scott ticked `2625` sent (2026-11-03): confirm it's in `private/`. The payout goes in the award log, not a dispatch (GQ20) | No order yet |
| Notes | The Notes tab, given its own order: tags, categories, and notes grouped or filtered by the session they were taken in (already a soft tag, Decision 208), alongside Jot and Find (W140) | Rule or shape | Nothing | No order yet |
| S20 | Wave Initiative by one roll a side: whoever is closest to the danger rolls Combat Sense for their side, the higher side goes first, rolled again at the Reset (GQ30, answered by Deighton's Q34; 210's *Revisit if*) | Rule or shape (table schema 0.19, app minor) | Nothing | **Built 2026-10-31** (Decision 261; SQ1–SQ5 all Default): [order](gm-mode/S20-wave-rolls.md) |
| S21 | The crew as buttons: one per active seat in an encounter's Add section and a session's Who was there, then Add a player for any other name; a seat already in a fight is disabled, a seat in Who was there toggles (Ken, 2026-10-31) | Rule or shape (app minor) | Nothing | **Built 2026-10-31** (Decision 262; SQ1–SQ4 all Default): [order](gm-mode/S21-crew-buttons.md) |

**How the screen behaves in play** (a critique's 41 findings: the encounter row, a Tonight strip, records that open to read, the design system, more keys) is its own plan, [`gm-at-the-table.md`](gm-at-the-table.md), sessions U1–U5 (proposed 2026-11-05). It reopens 176 and 208 in part, and adds no record.

S12's split into S12a and S12b, and the names S10f and S17, are this table's
(2026-10-23), so each piece can be picked on its own. *What's left, session by session*, below, describes
each open session as first drafted, with the splits noted where they happened.

**The first point a GM got real value** was after S10: a table holding a
cast, the Codex to pull from, and a fight that keeps its Conditions. Scott has
had it since v0.37.0 with `?gm=on`, and his use of it reorders what's left.

### What's left, session by session

The open sessions of the *Still to build* table, as drafted. S12 and S13 are half built; each says which half is left. S17, Notes and anything added since are described in their row.

#### S2 — The dispatch and the inbox

- `migrateDispatch()`, the item kinds, and `Engine.applyDispatchItem(ch, item)`,
  which calls the existing actions and returns `{ ok, change }` or a refusal.
- The inbox: on Home ("From your GM — 3 waiting for Nyx") and on the sheet.
  Each item with Accept and Decline; Accept is a `commit()`, undoable.
- The audit entry gains `dispatch: <itemId>`, so S4 can reconcile.
- **Tested without a GM mode:** hand-written dispatch fixtures, including a
  hostile one (an unknown kind, a negative amount, a 10 MB note).
- **Decisions:** the dispatch file and its gate; the inbox rule (*a dispatch
  only proposes what the sheet's own controls can do*). Schema bump for the
  audit field, if `migrate()` needs to know it.

#### S4 — GM writes

- A note on a seat: private (stays in the table) or to the player (a dispatch).
- The dispatch composer: one character or the whole table; the item kinds
  from S2; a preview of what the player will see; **Export dispatches**.
- **Reconciliation** on re-import: each sent item applied, declined or
  pending, shown on the card and in the session it came from.

#### S11 — CRANK work

*Split 2026-11-18: S11a, the generator, is built (Decision 297); S11b, the jobs board, has no order (`plans/archive/gm-mode-next.md`).*

- The generator's five columns as data; roll or pick; a job record; the
  jobs board; closing a job proposes one payout to split and each
  character's rep (§4i, as `2625` was revised 2026-10-22). **Not by dispatch** since GQ20
  (2026-11-03): the payout is an award-log line each player enters, as the close-out's are.
  The board is the GM's: what each character sees is the GM's choice
  (QUORUM's, in the fiction), not a list the players browse.

#### S12 — Supernatural Orders and Site Profiles

**The Orders are unblocked: GQ17 was approved 2026-10-10** (Ken). The Site
Profiles half still waits on S7's clocks (the Expansion itself is approved, 2026-10-22), so S12
may split: the Orders first (S9 is built), Site Profiles after S7. Its
pre-flight checks the mirror's Codex for the "proposed" heading gone and the
modifiers as approved before anything is copied. The shape is already there
(`order`, `rules`, `resolution`, `vulnerabilities`, `overrides`, clocks), so
this should be content: the seven Orders and their modifiers, the
Bound/Changed/Other rule in the builder (its overlap and cap rules are
arithmetic the builder can do, and a −2 it flags for the GM, as v2 says), the ~28 entries, the lieutenants as
roster examples, the Site Profiles on places with their tracks and clocks. If
it turns out to need code, that's a finding about S8 and S9's shape.

**S12b is built** (Decisions 250–251, pack schema 0.3, table schema 0.16, switched off;
`plans/gm-mode/S12b-site-profiles.md`; SQ0–SQ9 on their defaults). The Threat Codex pack carries Scott's fifteen Site
Profiles as a `sites` section (a draft, not approved; the pack's `contentVersion` says so), and a crew's place takes one:
its page draws the profile live from the pack, and the place keeps only the link, a levels track's level, and each
character's Exposure. The profile's clock is copied onto the place, which owns clocks like a faction. S12a (the Orders) is not built.


#### S13 — The GM screen

The reference tips (139) gathered on one screen, **Conditions and the
Codex first** (what Scott looks up most), then defenses, default TN and TH,
Pain Levels, the tier table. Handouts (a dispatch kind).
Printing a cast member, an encounter, a session's journal.

**Split (S13a, SQ4).** **S13a is built** (Decision 207, switched off): the Reference tab. Handouts wait on S2; printing is **S13b** (W84).

## 7. How the branch works

**Replaced by Decision 173 (2026-10-05).** There is no long branch: each session
merges to `main` like any batch, behind `FEATURES.gm` (off), and releases go
on as usual. What follows is the plan as first written, kept for its reasons.

Ken asked for one branch for the whole feature. That works, with two rules:

- **Sync `main` in at the start of every session.** Main keeps moving (the
  0.36 release, W59, the CRB catch-up), and this branch touches `shared.js`,
  `sheet.js` and `app.js` everywhere. A month of drift is a week of conflicts.
- **The branch passes `npm run verify` at the end of every session**, like
  main has to, so any session can start from it.

**One exception worth taking:** S1 (CRANK rep) is a complete player feature
with no GM dependency. It could go to main and ship on its own, which also
tests the schema bump on real players before the table depends on it (GQ14).

**Merging early.** The Home door appears in S3a, and the app has no feature
switch to hide a half-built mode (and the app doesn't narrate its build
state, constraint 9). So the branch merges at a point where what's there is
finished. **The default is now after S10** (cast, Codex, the fight), since
that's what Scott asked for, and his use of it is the best guide to the
rest. The Codex reaches him as a pack either way.

## 8. Later: live sync (W29 stages 2–3)

Out of scope here. When this plan is built, the dispatch and the table file
are exactly what a service would carry: a seat subscribes to a character's
latest snapshot, a dispatch is posted instead of saved. W29's API sketch
still fits. The questions it needs (who hosts and pays, how long data is
kept, consent) are Ken's, and only worth asking once a table has been run
from files and somebody wants it live (GQ2). **Ken asked them on
2026-10-28:** the plan is [`accounts-and-sync.md`](accounts-and-sync.md)
(W138, sessions N1–N6), built after this one is done.

## 9. Questions

**Scott's open items: his questions are answered (2026-11-03).** The page Ken made him on 2026-10-31
(https://claude.ai/artifact/1sj7mJkrphnur7LKh48cdr) took his answers to 17 of its 23 cards. They are recorded in the rows
below in his words, and the ones outside this table (F37, the print plan's PQs, the Cantrips' TN) where they live. Two he
left blank: **GQ15** stands at its default, which is live; **GQ22** keeps the names as printed, and goes with S17 below,
since that's when the entries are rewritten anyway.

**What's left for Scott is only things to do.** He doesn't need to reopen the page: he tells Ken when one is done, and
the session that hears it ticks it here.

| To do | Unblocks | Done |
|---|---|---|
| Move the Orders table, with its Profile and Formation columns, from `WIP_Threat_Codex_v2` into the mirrored `2610` | S12a | |
| Bring the entries in `2612` into v2's format (Tag, Role and Hook lines, the Shared Rules section); fix GQ22's eight trait names while he's there, or say they stay | S17 | |
| Approve the fifteen Site Profiles, or say what changes (2026-11-03: **not yet**; the pack keeps its draft label) | the label comes off | |
| Send the revised `2625` | S11 | **Ticked on the page 2026-11-03**; check it's in `private/` before S11's pre-flight |
| Send Cerulean Nights (the font file) and his artwork: the wordmark with its text outlined, the LUCK glyph, the silhouettes | the print restyle (PQ1, PQ2) | |
| Revise the Book of Known Spells to TN 7 on Watchword, Sure Grip, Everlight and Hearthstone (his words; the app already uses 7) | nothing in the app | |
| Run a session on the live version and say what got in the way | reorders *Still to build* | |
| Origins, spheres and implements: the four-way talk with Deighton, Bill and Ken | the Arcanist's Origins leaving `draft`; not blocking | |

Each has the default the build takes if nobody answers. **They** = Scott and
Deighton.

| # | Question | For | Default |
|---|---|---|---|
| GQ1 | Which tabs, in what order? Is anything in §4b missing or not worth it? | They | **Scott, 2026-10-02:** the cast, the Codex and the fight matter most, and threads and interactions are missing (§1a; both added). Order still open; default §4b with **Next session** as the landing page. **Deighton, 2026-10-09:** asked for no tab; the detail he loses is the gap (W85). **Scott, 2026-11-03:** keep the order. Closed |
| GQ2 | Do you run in person, online or both, and do players have devices at the table? Is files between sessions enough, or is a live view the point? | They | **Scott, 2026-10-02:** in person; players on phones and tablets; GM on paper with electronic references. Files are enough to start; live sync is a later plan. **Deighton, 2026-10-09:** both in person and online (Discord, players keep their own sheets), so remote is real; files still first |
| GQ3 | One dispatch file per character, or one per table that each player's sheet reads its own part of? | Ken | One per table: one file to drop in a chat channel |
| GQ4 | Is **Patron** an NPC Role? The Codex says "in review"; the Workshop's roster uses it | Scott | **Answered by Codex v2:** yes. Nine roles, Nemesis included |
| GQ5 | Is the Origin Matrix's 7 × 8 concept grid canon, and with which origins? (The page has Elite and the old modifiers; the Codex has Agency) | Scott | Not in the app until it's in the Codex |
| GQ6 | Entries 08 and 10 have TOL above the formula, and **the v2 roster has TOL below it on seven of eleven** (Chen, the Archivist, Kira, Threadbare, the Warden, Juno, the Patron) and WILL below on one (Marta). Is an NPC's TOL and WILL the formula, a floor, or simply authored? | Scott | Authored: stored as printed, with the formula's value shown beside it and no warning. **Answered 2026-10-06 (Ken, from Scott's Stat Audit):** TOL is the formula, with an override where an entry means it (the Wight's is 0). The audit reads WILL as a floor (above allowed, below an error). This reopens 175: a session of its own after S9b (S9b's SQ9). **Scott, 2026-11-03: WILL is a floor. Built in S24 (Decision 293).** Above the formula is fine; below it is a mistake (Marta's). Closed: the TOL/WILL session (175 reopened) is unblocked |
| GQ7 | CRANK reputation and the **Reputation** Advantage share a word. Should either say how they differ? | Deighton | **Ken, 2026-10-02: open, and bigger than wording.** The team wants to discuss the Reputation Advantage setting a character's starting CRANK rep, or something like it. Until then S1 keeps CRANK's copy clean: no mention of the Advantage. **Deighton, 2026-10-09:** doesn't know CRANK, so the question goes back to Ken and Deighton together (§1a). **Scott, 2026-11-03:** yes, the Advantage sets starting rep, "Per the Reputation Advantage in 0432". The how is `0432`'s; read it before proposing. A player-sheet change (169's *Revisit if*). **Built (S25, Decision 296, app 0.73.0).** |
| GQ8 | Milestone cycles (5 and 10 sessions): does the GM award them, or does the sheet already handle it? | Deighton | **Scott, 2026-10-02:** he awards a Milestone Point each session, which the sheet already gives from its session log. The award log records it; the 5- and 10-session cycles stay a reminder. **Deighton, 2026-10-09:** he gives none; the players record a Milestone Point by playing. Same result: the sheet gives it, the award log only records it |
| GQ9 | If a table outgrows browser storage, is "the table file is the save" acceptable, or does it need to fit? | Ken | Acceptable, with the unexported marker |
| GQ10 | Does the GM's content (the Codex, the gazetteer) ship in the one file every player gets, or in a separate GM build? | Ken | **Answered 2026-10-02 (Ken): one app, and the Codex is a pack the GM slots in.** The GM mode's code ships to everyone, empty; the Codex, the roster and CRANK's tables are a `.shadows-pack.json` built from `private/` and handed to a GM, imported once, checked like any untrusted file (124). Core player content stays free in the sheet, Vampire and Werewolf included. The repo stays public, as a matter of trust. How expansions hook in, and what stays private when they do, waits for the first expansion. Replaces the two-build proposal: two builds meant two version histories and a GM file to re-hand on every release. Needs a numbered decision when S9 builds it |
| GQ11 | CRANK rep on the printed sheet, when the front page is full (Decision 96)? | Ken | **Ken, 2026-10-02: the front page.** Its third field row has two of four places free |
| GQ12 | **This repo is public.** Where do the CRB mirror and the Codex live? | Ken | **Answered 2026-10-02:** a private repo, mounted at `private/` (Decision 167). Whether the Codex ships is GQ10 |
| GQ13 | If the read-only sheet turns out expensive, is a summary card plus the printed sheet enough for a GM to read a character? | Ken | Build the real read-only sheet — **built (S3c, Decision 256)** |
| GQ14 | Ship S1 (CRANK rep) to main on its own, or keep it on the branch? | Ken | **Built 2026-10-05:** shipped on its own (PR #111) |
| GQ15 | Bob has his own stat block and also says to use Entry 05's when he's pushed. When a roster NPC turns hostile, do they fight with their own block or their Push Profile's entry? | Scott | The Push Profile's entry; their own block is for social scenes. The cast record keeps both. **2026-11-03:** Scott left it blank on his page; the default stands, as it's live. Closed |
| GQ16 | v2's Enemy Roles table gives each role a tier (Brute is T2), and an entry prints both. Can an entry's tier differ from its role's, a T3 Brute? | Scott | Yes: tier is stored, and the builder notes when it differs from the role's usual. **Scott, 2026-11-03:** yes, with the note. Closed |
| GQ17 | The Orders are in the Codex now, under a "proposed modifier" heading. Are they approved? | Scott | **Answered 2026-10-10 (Ken): approved.** The Orders and the Bound/Changed/Other rules are S12's to build; until then the builder offers Origin only |
| GQ18 | NPC armor is "PROT + RES (1d4+2), or the average (5)". 1d4+2 averages 4.5; is the 5 rounded up on purpose? And is this the players' armor rule simplified for the GM, or its own NPC rule? It touches the RES question in F23 and F25 | Deighton | **Answered 2026-10-07 (Ken, SQ2):** 053 says enemy armor is static and doesn't roll; the static number is the PROT die's average rounded up, plus RES. The Codex's "(5)" is the 1d4 + 2 piece's (Leather and Denim Jacket), not a rule for every NPC (191) |
| GQ19 | Scott needs Health, Awareness and Conditions on the PCs mid-session, but the GM's copy is a snapshot from the last export. Is the GM keeping a scratch copy as players call out hits enough, or is this where live sync earns its place? | They | A scratch copy in the encounter tracker, never written back; live sync stays §8. **Deighton, 2026-10-09:** needs nothing on a PC mid-session. **S3d (Decision 257):** a claimed row reads the copy and takes the whole hit, never written back |
| GQ20 | At an in-person table where the GM says the award aloud, is the award log enough, or do players want a dispatch to import? | They | The award log first (S5); the dispatch (S2, S4) after Scott has used the table, and only if hand entry drifts. **Deighton, 2026-10-09:** players write their own; he says it. **Scott, 2026-11-03:** hand entry is fine; saying it aloud works. Closed: the dispatch (S2, S4) isn't built unless that changes, and S11's payout goes in the award log, not a dispatch |
| GQ21 | The Tier table against the entries: on Scott's Stat Audit (2026-10-03), 14 of 17 human Tier 3 entries and all 18 supernatural Tier 3 drafts have a stat outside the table's band ("All stats 5–8; 2–3 exceptional at 8–9"); by the mirror, one Tier 1 entry has a Signature ("no Signatures") and 10 of 17 Tier 3 entries have three or four ("1–2"). The supernatural copy treats the trait budget as binding. Is the table a guide, or are the entries off it? | Scott | **Answered 2026-10-06 (Ken):** a general guide, where to start looking for the power you want; the GM overrides it as the story needs. The builder shows it as the book's words and never warns (S9b, 183–184) |
| GQ23 | Do NPCs take Pain Levels as players do? The Codex prints their Health Levels, and traits like Scar Tissue assume pain slows them. | Scott | Default: yes, shown on the encounter's row by the players' rule and applied by the GM (S10a shows it and applies nothing; 189). Not an F-flag: no player rule changes. **Scott, 2026-11-03:** yes, as players do. Closed |
| GQ24 | Do NPCs make the At Zero check, or drop at zero? | Scott | Default: offered, never forced; the GM leaves it unanswered to drop them (192). **Scott, 2026-11-03:** offered, never forced. Closed |
| GQ25 | Should a trait carry a trigger the app can light, "at their last Health Level", as a field in the pack? | Scott | Default: no; traits are text, shown on the active row (192). **Scott, 2026-11-03:** text is fine. Closed |
| GQ26 | Does a cast member carry their wounds into the next fight? | Scott | Default: no; the wrap-up's line says how they ended, the next fight starts them unhurt, and S5's downtime is where healing would live (193). **Scott, 2026-11-03: wounds carry.** "Wounds carry and would have to be healed — naturally or otherwise. GM can determine how much they heal between fights, but if jumping from one fight right to another without any downtime, they would still be injured." Reverses the default: a session of its own (Rule or shape, 193 superseded). **Built in S24 (Decision 294).** |
| GQ27 | The Campaign Journal's prompts (2270): one box per part with the prompts as hints, or a box per prompt? | Scott | Default: one per part; S5a built six boxes with the prompts under each label. **Deighton, 2026-10-09:** writes one outline of bulleted lists, so the parts he skips must stay empty without asking |
| GQ28 | Legendary's CRANK pay has no top. What should an off-screen Legendary job pay? | Deighton | Default: 10,000–15,000, editable (`offScreenMax` in the data); S5b's close-out shows it as the range (206). **Deighton, 2026-10-09:** doesn't know CRANK (GQ7). **Scott, 2026-11-03:** "Off-screen jobs always pay the lowest of the range. Legendary shouldn't be done off-screen." Wider than the question: every tier's off-screen pay is its floor, and Legendary has none. Changes 206 and `offScreenMax`. **Built (S25, Decision 295, app 0.73.0).** |
| GQ29 | What's in your reference, and in what order? | Scott | Default: the thirteen panels as built, Conditions and the Codex first; the order is a data edit (`gmReference.panels`, 207). **Deighton, 2026-10-09:** looks up Skills, Powers and Equipment most; adding them "wouldn't take away anything". **Scott, 2026-11-03:** add Skills, Powers and Equipment. The thirteen stay; three panels join them, which are new kinds of panel, not only a data edit |
| GQ22 | Eight trait names on entries aren't in the glossary under that name. The Pointman's *Controlled Violence*, *Clear the Room* and *Take the Hit* have no glossary row. *Ghost Roads* (the Drifter) and *Terrain Native* (the Wraith) are the glossary's *Know the Gaps* under entry names. The Architect's and the Converted's last "trait" are design notes set in bold (*Interface (17) / Programming (17)*, *TOL 7 / WILL 5*). *Sanctified Rosary — if carried* carries a condition in its name; the glossary's row is *Sanctified Rosary*. The Codex pack keeps each as printed. Which is right? Also: the entries print *Handgun*, *Rifle* and *SMG*; the game's skills are *Handguns*, *Rifles* and *SMGs*. The pack matches the plural by one letter | Scott | **Open** (S9c, 186). Each stays as the book prints it until he answers; the builder's trait count reads them as *written*, which is true. **2026-11-03:** left blank on his page, so it moves to his S17 to-do (above): the entries are rewritten then anyway |
| GQ30 | Running the Order of Engagement "as sides, in waves" (`0530`): does the side holding the best Combat Sense go first, then the next best? The book doesn't say, nor the order within a side. | Deighton | Default (Ken's reading, SQ2 of S10d): yes, the best result's side first, a tie between sides rerolled; within a side, whoever the GM taps (210). **Deighton, 2026-10-10** (`reference/rulings-2026-10-10.md` Q34): one roll a side, by the player closest to the danger and by the enemy; the higher side acts first, in whatever order its players work out, then it flips; the best roll leads each wave, and whether it's rolled again depends on the fight (Ken). So a side's order comes from one roll, not the best of everyone's: S10d's ordering is worth a look against this before GM mode ships. **Ken, 2026-10-31:** S20 builds it. **Built (S20, Decision 261)** |
